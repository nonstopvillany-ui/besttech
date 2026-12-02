"""Üzleti logika: feladatkezelés, hitelesített jóváhagyás, sorba állítás."""
import re
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import policy
from .audit import audit
from .config import get_settings
from .models import Approval, DevTask, Job, Role, User, utcnow
from .models import TaskStatus as S
from .security import aware, decrypt, sign_approval, spec_hash, verify_approval_signature, verify_totp
from .workflow import EDITABLE, TransitionError, event, transition


class ServiceError(ValueError):
    pass


def slugify(s: str) -> str:
    table = str.maketrans("áéíóöőúüűÁÉÍÓÖŐÚÜŰ", "aeiooouuuAEIOOOUUU")
    return re.sub(r"[^a-z0-9]+", "-", s.translate(table).lower()).strip("-")[:40] or "feladat"


def normalize_paths(paths: list[str]) -> list[str]:
    out = []
    for p in paths or []:
        p = p.strip().lstrip("/")
        if not p or ".." in p.split("/"):
            continue
        out.append(p)
    return sorted(set(out))


def apply_spec(task: DevTask, data: dict) -> bool:
    """Specifikáció-mezők frissítése. A kockázati szint nem lehet alacsonyabb a szabályzat szerintinél."""
    before = spec_hash(task) if task.id else None
    for f in ("title", "description", "prompt", "acceptance_criteria", "base_branch"):
        if f in data and data[f] is not None:
            setattr(task, f, data[f])
    if "allowed_paths" in data and data["allowed_paths"] is not None:
        task.allowed_paths = normalize_paths(data["allowed_paths"])
    declared = data.get("risk_level") or task.risk_level
    task.risk_level = policy.required_risk(declared, task.allowed_paths or [])
    changed = before is None or before != spec_hash(task)
    if changed and task.id:
        task.spec_version += 1
    return changed


def revoke_open_approvals(db: Session, task: DevTask, reason: str) -> int:
    n = 0
    for a in db.execute(select(Approval).where(Approval.task_id == task.id, Approval.revoked_at.is_(None),
                                               Approval.consumed_at.is_(None))).scalars():
        a.revoked_at = utcnow()
        a.comment = (a.comment + f" | Visszavonva: {reason}").strip(" |")
        n += 1
    return n


def update_task(db: Session, task: DevTask, data: dict, actor: str) -> DevTask:
    if task.status not in EDITABLE:
        raise ServiceError("Ebben az állapotban a feladat nem szerkeszthető (előbb vond vissza a sorból).")
    if apply_spec(task, data):
        if revoke_open_approvals(db, task, "a specifikáció megváltozott"):
            event(db, task, actor, "A specifikáció módosult – a korábbi jóváhagyás érvénytelenné vált.")
        if task.status in (S.APPROVED, S.AWAITING_APPROVAL, S.DONE, S.FAILED):
            transition(db, task, S.DRAFT, actor, "Specifikáció módosítva")
        audit(db, actor, "task.update", "task", task.id, {"spec_version": task.spec_version})
    return task


def _monthly_runs(db: Session) -> int:
    start = utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    return db.execute(select(func.count(Job.id)).where(Job.queued_at >= start)).scalar_one()


def _attempts(db: Session, task: DevTask) -> int:
    return db.execute(select(func.count(Job.id)).where(Job.task_id == task.id,
                                                       Job.status != "cancelled")).scalar_one()


def check_step_up(db: Session, user: User, code: str) -> None:
    """Művelet-szintű újrahitelesítés friss TOTP-kóddal (a bejelentkezés önmagában nem elég)."""
    if not user.mfa_enabled or not user.totp_secret_enc:
        raise ServiceError("Az MFA nincs beállítva.")
    step = verify_totp(decrypt(user.totp_secret_enc), code, user.last_totp_step)
    if step is None:
        raise ServiceError("Érvénytelen vagy már felhasznált hitelesítő kód.")
    user.last_totp_step = step


def approve_execution(db: Session, task: DevTask, owner: User, totp_code: str, comment: str = "") -> Job:
    """Tulajdonosi végrehajtási jóváhagyás + automatikus sorba állítás."""
    if owner.role != Role.OWNER:
        raise ServiceError("Csak a tulajdonos hagyhat jóvá.")
    if task.status != S.AWAITING_APPROVAL:
        raise ServiceError("A feladat nem jóváhagyásra váró állapotban van.")
    if not task.prompt.strip():
        raise ServiceError("Üres Claude Code-utasítással nem hagyható jóvá a feladat.")
    pol = policy.get_policy(db)
    level = policy.required_risk(task.risk_level, task.allowed_paths or [])
    if level != task.risk_level:
        raise ServiceError("A kockázati szint elavult – mentsd újra a feladatot.")
    if level not in pol["auto_execute_levels"]:
        raise ServiceError(f"'{level}' kockázati szintű feladat a jóváhagyási szabályzat szerint nem "
                           "indítható automatikusan; kézi fejlesztés és felülvizsgálat szükséges.")
    if _attempts(db, task) >= pol["max_attempts"]:
        raise ServiceError("Elérted a feladatonkénti próbálkozási korlátot.")
    if _monthly_runs(db) >= pol["monthly_run_limit"]:
        raise ServiceError("Elérted a havi Claude Code-futáskeretet.")
    check_step_up(db, owner, totp_code)

    expires = (utcnow() + timedelta(hours=get_settings().approval_valid_hours)).replace(microsecond=0)
    h = spec_hash(task)
    a = Approval(task_id=task.id, kind="execute", spec_hash=h, approver_id=owner.id, expires_at=expires,
                 signature=sign_approval(task.id, "execute", h, owner.id, expires), comment=comment)
    db.add(a)
    db.flush()
    transition(db, task, S.APPROVED, owner.username, f"Jóváhagyva (#{a.id}) {comment}".strip())
    task.work_branch = f"ai/task-{task.id}-{slugify(task.title)}"
    job = Job(task_id=task.id, approval_id=a.id, status="queued")
    db.add(job)
    db.flush()
    transition(db, task, S.QUEUED, "rendszer", f"Végrehajtási sorba állítva (job #{job.id})")
    audit(db, owner.username, "task.approve_execute", "task", task.id,
          {"approval_id": a.id, "spec_hash": h, "risk": level, "job_id": job.id})
    return job


class ApprovalInvalid(ServiceError):
    pass


def verify_approval_for_run(db: Session, job: Job, task: DevTask) -> Approval:
    """A worker minden futás előtt ellenőrzi a jóváhagyás hitelességét. Bármely eltérés → futás tiltva."""
    a = db.get(Approval, job.approval_id)
    if a is None or a.task_id != task.id or a.kind != "execute":
        raise ApprovalInvalid("Hiányzó vagy nem ehhez a feladathoz tartozó jóváhagyás.")
    if not verify_approval_signature(a):
        raise ApprovalInvalid("A jóváhagyás aláírása érvénytelen.")
    if a.revoked_at is not None:
        raise ApprovalInvalid("A jóváhagyást visszavonták.")
    if a.consumed_at is not None:
        raise ApprovalInvalid("A jóváhagyást már felhasználták.")
    if aware(a.expires_at) < utcnow():
        raise ApprovalInvalid("A jóváhagyás lejárt.")
    if a.spec_hash != spec_hash(task):
        raise ApprovalInvalid("A feladat a jóváhagyás óta megváltozott.")
    approver = db.get(User, a.approver_id)
    if approver is None or approver.role != Role.OWNER or not approver.is_active:
        raise ApprovalInvalid("A jóváhagyó nem aktív tulajdonos.")
    return a


def cancel_queued(db: Session, task: DevTask, actor: str) -> None:
    if task.status not in (S.QUEUED, S.APPROVED):
        raise ServiceError("Csak várakozó vagy jóváhagyott feladat vonható vissza.")
    for j in db.execute(select(Job).where(Job.task_id == task.id, Job.status == "queued")).scalars():
        j.status = "cancelled"
        j.finished_at = utcnow()
    revoke_open_approvals(db, task, "visszavonva a sorból")
    transition(db, task, S.AWAITING_APPROVAL, actor, "Visszavonva a végrehajtási sorból")
    audit(db, actor, "task.cancel", "task", task.id)


def request_deploy(db: Session, task: DevTask, actor: str) -> None:
    transition(db, task, S.AWAITING_DEPLOY, actor, "Élesítési kérelem")
    audit(db, actor, "task.request_deploy", "task", task.id)


def approve_deploy(db: Session, task: DevTask, owner: User, totp_code: str, comment: str = "") -> Approval:
    """Külön élesítési jóváhagyás. A 2. fázisban az összevonás (merge) PR-en keresztül, kézzel történik;
    a rendszer a hitelesített döntést rögzíti és aláírja."""
    if owner.role != Role.OWNER:
        raise ServiceError("Csak a tulajdonos hagyhat jóvá élesítést.")
    if task.status != S.AWAITING_DEPLOY:
        raise ServiceError("A feladat nem élesítésre vár.")
    last_ok = db.execute(select(Job).where(Job.task_id == task.id, Job.status == "succeeded")
                         .order_by(Job.id.desc()).limit(1)).scalar_one_or_none()
    if last_ok is None:
        raise ServiceError("Nincs sikeres futás, amely élesíthető lenne.")
    check_step_up(db, owner, totp_code)
    expires = (utcnow() + timedelta(days=7)).replace(microsecond=0)
    h = spec_hash(task)
    a = Approval(task_id=task.id, kind="deploy", spec_hash=h, approver_id=owner.id, expires_at=expires,
                 signature=sign_approval(task.id, "deploy", h, owner.id, expires),
                 comment=f"commit {last_ok.commit_sha} ág {last_ok.work_branch} {comment}".strip())
    db.add(a)
    db.flush()
    transition(db, task, S.CLOSED, owner.username, f"Élesítés jóváhagyva (#{a.id})")
    audit(db, owner.username, "task.approve_deploy", "task", task.id,
          {"approval_id": a.id, "commit": last_ok.commit_sha, "branch": last_ok.work_branch})
    return a


__all__ = ["ServiceError", "TransitionError", "apply_spec", "update_task", "approve_execution",
           "verify_approval_for_run", "cancel_queued", "request_deploy", "approve_deploy", "ApprovalInvalid"]
