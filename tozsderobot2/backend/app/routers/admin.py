"""Végrehajtási sor, kiadások, hibajegyek, költségek, audit, szabályzat, szolgáltatásfiókok, áttekintés."""
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .. import policy
from ..ai_gateway import month_spend, month_start
from ..audit import audit, verify_chain
from ..config import get_settings
from ..db import get_db
from ..deps import ROLE_SCOPES, Principal, require_owner, require_scope
from ..models import AiUsage, ApiToken, AuditLog, DevTask, Incident, Job, Release, TestReport, User, utcnow
from ..schemas import (
    AuditOut,
    IncidentIn,
    IncidentOut,
    IncidentPatch,
    JobDetailOut,
    JobOut,
    PolicyIn,
    ReleaseIn,
    ReleaseOut,
    ServiceTokenIn,
    TestReportOut,
)
from ..security import new_token, token_hash
from ..services import ServiceError, check_step_up
from ..workflow import STATUS_LABELS_HU

router = APIRouter(prefix="/api", tags=["admin"])


def _step_up(db: Session, p: Principal, code: str) -> None:
    try:
        check_step_up(db, p.user, code)
    except ServiceError as e:
        raise HTTPException(400, str(e)) from e


# --- végrehajtási sor ---------------------------------------------------------
@router.get("/jobs", response_model=list[JobOut])
def list_jobs(limit: int = 100, db: Session = Depends(get_db), p: Principal = Depends(require_scope("tasks:read"))):
    return db.execute(select(Job).order_by(Job.id.desc()).limit(min(limit, 500))).scalars().all()


@router.get("/jobs/{job_id}", response_model=JobDetailOut)
def get_job(job_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_scope("tasks:read"))):
    j = db.get(Job, job_id)
    if j is None:
        raise HTTPException(404, "A futás nem található.")
    out = JobDetailOut.model_validate(j)
    out.tests = [TestReportOut.model_validate(t) for t in
                 db.execute(select(TestReport).where(TestReport.job_id == j.id)).scalars()]
    return out


# --- kiadások ------------------------------------------------------------------
@router.get("/releases", response_model=list[ReleaseOut])
def list_releases(db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    return db.execute(select(Release).order_by(Release.id.desc())).scalars().all()


@router.post("/releases", response_model=ReleaseOut, status_code=201)
def create_release(data: ReleaseIn, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    if db.execute(select(Release).where(Release.version == data.version)).scalar_one_or_none():
        raise HTTPException(400, "Ez a verziószám már létezik.")
    r = Release(**data.model_dump(), created_by=p.user.id)
    db.add(r)
    db.flush()
    audit(db, p.name, "release.create", "release", r.id, {"version": r.version})
    db.commit()
    return r


@router.post("/releases/{rid}/publish", response_model=ReleaseOut)
def publish_release(rid: int, data: dict, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    r = db.get(Release, rid)
    if r is None or r.status != "draft":
        raise HTTPException(400, "Csak piszkozat kiadás tehető közzé.")
    _step_up(db, p, str(data.get("totp_code", "")))
    r.status, r.released_at = "released", utcnow()
    audit(db, p.name, "release.publish", "release", r.id, {"version": r.version, "tasks": r.task_ids})
    db.commit()
    return r


# --- hibajegyek ----------------------------------------------------------------
@router.get("/incidents", response_model=list[IncidentOut])
def list_incidents(db: Session = Depends(get_db), p: Principal = Depends(require_scope("system:read"))):
    return db.execute(select(Incident).order_by(Incident.id.desc()).limit(500)).scalars().all()


@router.post("/incidents", response_model=IncidentOut, status_code=201)
def create_incident(data: IncidentIn, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    i = Incident(**data.model_dump(), source="manual")
    db.add(i)
    db.flush()
    audit(db, p.name, "incident.create", "incident", i.id)
    db.commit()
    return i


@router.patch("/incidents/{iid}", response_model=IncidentOut)
def patch_incident(iid: int, data: IncidentPatch, db: Session = Depends(get_db),
                   p: Principal = Depends(require_owner)):
    i = db.get(Incident, iid)
    if i is None:
        raise HTTPException(404, "A hibajegy nem található.")
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(i, k, v)
    if i.status == "resolved" and not i.resolved_at:
        i.resolved_at = utcnow()
    audit(db, p.name, "incident.update", "incident", i.id, data.model_dump(exclude_unset=True))
    db.commit()
    return i


# --- költségek -----------------------------------------------------------------
@router.get("/costs/summary")
def costs_summary(db: Session = Depends(get_db), p: Principal = Depends(require_scope("system:read"))):
    s = get_settings()
    start = month_start()
    by_provider = db.execute(
        select(AiUsage.provider, func.count(AiUsage.id), func.coalesce(func.sum(AiUsage.cost_usd), 0.0),
               func.coalesce(func.sum(AiUsage.prompt_tokens + AiUsage.completion_tokens), 0))
        .where(AiUsage.ts >= start).group_by(AiUsage.provider)).all()
    recent = db.execute(select(AiUsage).order_by(AiUsage.id.desc()).limit(50)).scalars().all()
    spent = month_spend(db)
    return {
        "month_start": start, "budget_usd": s.ai_monthly_budget_usd, "spent_usd": round(spent, 4),
        "remaining_usd": round(max(0.0, s.ai_monthly_budget_usd - spent), 4),
        "by_provider": [{"provider": r[0], "calls": r[1], "cost_usd": round(float(r[2]), 4), "tokens": int(r[3])}
                        for r in by_provider],
        "recent": [{"id": u.id, "ts": u.ts, "provider": u.provider, "model": u.model, "purpose": u.purpose,
                    "tokens": u.prompt_tokens + u.completion_tokens, "cost_usd": u.cost_usd, "success": u.success,
                    "error": u.error[:300], "task_id": u.task_id} for u in recent],
    }


# --- audit -----------------------------------------------------------------------
@router.get("/audit", response_model=list[AuditOut])
def list_audit(limit: int = 200, action: str | None = None, db: Session = Depends(get_db),
               p: Principal = Depends(require_owner)):
    q = select(AuditLog).order_by(AuditLog.id.desc()).limit(min(limit, 1000))
    if action:
        q = q.where(AuditLog.action.startswith(action))
    return db.execute(q).scalars().all()


@router.get("/audit/verify")
def audit_verify(db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    return verify_chain(db)


# --- jóváhagyási szabályzat ------------------------------------------------------------
@router.get("/policy")
def get_policy(db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    return {"policy": policy.get_policy(db),
            "protected_rules": [{"pattern": a, "min_risk": b} for a, b in policy.PROTECTED_RULES],
            "forbidden_paths": policy.FORBIDDEN_PATHS}


@router.put("/policy")
def put_policy(data: PolicyIn, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    _step_up(db, p, data.totp_code)
    new = policy.set_policy(db, data.model_dump(exclude={"totp_code"}))
    audit(db, p.name, "policy.update", "policy", "approval_policy", new)
    db.commit()
    return {"policy": new}


# --- szolgáltatásfiókok ------------------------------------------------------------------
@router.get("/service-tokens")
def list_tokens(db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    return [{"id": t.id, "name": t.name, "username": t.user.username, "role": t.user.role, "scopes": t.scopes,
             "created_at": t.created_at, "expires_at": t.expires_at, "last_used": t.last_used, "revoked": t.revoked}
            for t in db.execute(select(ApiToken).order_by(ApiToken.id.desc())).scalars()]


@router.post("/service-tokens", status_code=201)
def create_token(data: ServiceTokenIn, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    allowed = ROLE_SCOPES.get(data.role, set())
    bad = set(data.scopes) - allowed
    if bad:
        raise HTTPException(400, f"A(z) {data.role} szerepkör nem kaphatja meg: {', '.join(sorted(bad))}")
    _step_up(db, p, data.totp_code)
    user = db.execute(select(User).where(User.username == data.username)).scalar_one_or_none()
    if user is None:
        user = User(username=data.username, display_name=data.name, role=data.role)
        db.add(user)
        db.flush()
    elif user.role != data.role:
        raise HTTPException(400, "Ez a felhasználónév már más szerepkörrel létezik.")
    raw = "tr2_" + new_token()
    t = ApiToken(user_id=user.id, name=data.name, token_hash=token_hash(raw), scopes=sorted(data.scopes),
                 expires_at=utcnow() + timedelta(days=data.expires_days))
    db.add(t)
    db.flush()
    audit(db, p.name, "token.create", "token", t.id, {"user": user.username, "scopes": t.scopes})
    db.commit()
    return {"id": t.id, "token": raw, "note": "A token csak most látható – tárold biztonságos titokkezelőben."}


@router.delete("/service-tokens/{tid}")
def revoke_token(tid: int, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    t = db.get(ApiToken, tid)
    if t is None:
        raise HTTPException(404, "Nem található.")
    t.revoked = True
    audit(db, p.name, "token.revoke", "token", t.id)
    db.commit()
    return {"ok": True}


# --- áttekintés / rendszerállapot -----------------------------------------------------------
@router.get("/overview")
def overview(db: Session = Depends(get_db), p: Principal = Depends(require_scope("system:read"))):
    counts = dict(db.execute(select(DevTask.status, func.count(DevTask.id)).group_by(DevTask.status)).all())
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:  # noqa: BLE001
        db_ok = False
    s = get_settings()
    return {
        "db_ok": db_ok,
        "env": s.env,
        "executor_mode": s.executor_mode,
        "ai_gateway_mode": s.ai_gateway_mode,
        "paper_only": True,
        "tasks_by_status": [{"status": k, "label": STATUS_LABELS_HU.get(k, k), "count": counts.get(k, 0)}
                            for k in STATUS_LABELS_HU],
        "queue_length": db.execute(select(func.count(Job.id)).where(Job.status == "queued")).scalar_one(),
        "running_jobs": db.execute(select(func.count(Job.id)).where(Job.status.in_(["running", "testing"])))
        .scalar_one(),
        "open_incidents": db.execute(select(func.count(Incident.id)).where(Incident.status != "resolved"))
        .scalar_one(),
        "ai_spent_usd": round(month_spend(db), 4),
        "ai_budget_usd": s.ai_monthly_budget_usd,
        "recent_audit": [{"ts": a.ts, "actor": a.actor, "action": a.action, "entity": f"{a.entity_type} {a.entity_id}"}
                         for a in db.execute(select(AuditLog).order_by(AuditLog.id.desc()).limit(10)).scalars()],
    }
