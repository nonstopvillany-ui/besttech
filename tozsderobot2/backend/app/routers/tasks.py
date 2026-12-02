"""Fejlesztési feladatok API."""
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import ai_gateway, policy
from ..audit import audit
from ..db import SessionLocal, get_db
from ..deps import Principal, require_owner, require_scope
from ..models import AiAnalysis, Approval, DevTask, Job, TaskEvent, TestReport
from ..models import TaskStatus as S
from ..schemas import (
    AnalysisOut,
    ApplyAnalysisIn,
    ApprovalOut,
    ApproveIn,
    EventOut,
    JobOut,
    TaskDetailOut,
    TaskIn,
    TaskOut,
    TaskPatch,
)
from ..security import spec_hash
from ..services import (
    ServiceError,
    apply_spec,
    approve_deploy,
    approve_execution,
    cancel_queued,
    request_deploy,
    update_task,
)
from ..workflow import STATUS_LABELS_HU, TransitionError, event, transition

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


def _out(t: DevTask) -> TaskOut:
    o = TaskOut.model_validate(t)
    o.status_label = STATUS_LABELS_HU[S(t.status)]
    return o


def _get(db: Session, task_id: int) -> DevTask:
    t = db.get(DevTask, task_id)
    if t is None:
        raise HTTPException(404, "A feladat nem található.")
    return t


def _guard(fn):
    try:
        return fn()
    except (ServiceError, TransitionError) as e:
        raise HTTPException(400, str(e)) from e


@router.get("", response_model=list[TaskOut])
def list_tasks(status: str | None = Query(default=None), db: Session = Depends(get_db),
               p: Principal = Depends(require_scope("tasks:read"))):
    q = select(DevTask).order_by(DevTask.id.desc())
    if status:
        q = q.where(DevTask.status.in_(status.split(",")))
    return [_out(t) for t in db.execute(q).scalars()]


@router.post("", response_model=TaskOut, status_code=201)
def create_task(data: TaskIn, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    t = DevTask(created_by=p.user.id, status=S.DRAFT, allowed_paths=[], spec_version=1)
    apply_spec(t, data.model_dump())
    db.add(t)
    db.flush()
    db.add(TaskEvent(task_id=t.id, to_status=S.DRAFT, actor=p.name, note="Feladat létrehozva"))
    audit(db, p.name, "task.create", "task", t.id, {"title": t.title, "risk": t.risk_level})
    db.commit()
    return _out(t)


@router.get("/{task_id}", response_model=TaskDetailOut)
def get_task(task_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_scope("tasks:read"))):
    t = _get(db, task_id)
    pol = policy.get_policy(db)
    eff = policy.required_risk(t.risk_level, t.allowed_paths or [])
    base = _out(t).model_dump()
    return TaskDetailOut(
        **base,
        events=[EventOut.model_validate(e) for e in db.execute(
            select(TaskEvent).where(TaskEvent.task_id == t.id).order_by(TaskEvent.id)).scalars()],
        analyses=[AnalysisOut.model_validate(a) for a in db.execute(
            select(AiAnalysis).where(AiAnalysis.task_id == t.id).order_by(AiAnalysis.id.desc())).scalars()],
        approvals=[ApprovalOut.model_validate(a) for a in db.execute(
            select(Approval).where(Approval.task_id == t.id).order_by(Approval.id.desc())).scalars()],
        jobs=[JobOut.model_validate(j) for j in db.execute(
            select(Job).where(Job.task_id == t.id).order_by(Job.id.desc())).scalars()],
        effective_risk=eff, auto_executable=eff in pol["auto_execute_levels"], spec_hash=spec_hash(t),
    )


@router.patch("/{task_id}", response_model=TaskOut)
def patch_task(task_id: int, data: TaskPatch, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    t = _get(db, task_id)
    _guard(lambda: update_task(db, t, data.model_dump(exclude_unset=True), p.name))
    db.commit()
    return _out(t)


@router.post("/{task_id}/submit", response_model=TaskOut)
def submit(task_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    """Piszkozat → Jóváhagyásra vár."""
    t = _get(db, task_id)
    if not t.prompt.strip():
        raise HTTPException(400, "Előbb add meg (vagy generáltasd) a Claude Code-utasítást.")
    _guard(lambda: transition(db, t, S.AWAITING_APPROVAL, p.name, "Jóváhagyásra beküldve"))
    audit(db, p.name, "task.submit", "task", t.id, {"spec_hash": spec_hash(t)})
    db.commit()
    return _out(t)


def _run_analysis(task_id: int, actor: str) -> None:
    db = SessionLocal()
    try:
        t = db.get(DevTask, task_id)
        try:
            out, cost, model = ai_gateway.analyze_task(db, t)
            db.add(AiAnalysis(task_id=t.id, kind="task_spec", model=model, output=out, cost_usd=cost))
            note = "OpenAI-elemzés elkészült"
        except Exception as e:  # noqa: BLE001
            db.rollback()
            t = db.get(DevTask, task_id)
            db.add(AiAnalysis(task_id=t.id, kind="task_spec", status="error", error=str(e)[:2000]))
            note = f"OpenAI-elemzés sikertelen: {e}"[:500]
        if t.status == S.ANALYZING:
            transition(db, t, S.DRAFT, "ai-elemzo", note)
        else:
            event(db, t, "ai-elemzo", note)
        audit(db, actor, "task.analysis_done", "task", t.id, {"note": note})
        db.commit()
    finally:
        db.close()


@router.post("/{task_id}/analyze", response_model=TaskOut)
def analyze(task_id: int, bg: BackgroundTasks, db: Session = Depends(get_db),
            p: Principal = Depends(require_owner)):
    """OpenAI-elemzés indítása (háttérben). Az eredmény javaslat; alkalmazni külön kell."""
    t = _get(db, task_id)
    _guard(lambda: transition(db, t, S.ANALYZING, p.name, "OpenAI-elemzés kérve"))
    audit(db, p.name, "task.analyze", "task", t.id)
    db.commit()
    bg.add_task(_run_analysis, t.id, p.name)
    return _out(t)


@router.post("/{task_id}/analyses", response_model=AnalysisOut, status_code=201)
def submit_external_analysis(task_id: int, body: dict, db: Session = Depends(get_db),
                             p: Principal = Depends(require_scope("analysis:write"))):
    """Külső AI-elemző (szolgáltatásfiók) javaslatot küldhet. Ez SOHA nem jelent jóváhagyást."""
    t = _get(db, task_id)
    out = {k: body.get(k) for k in ("summary", "prompt", "acceptance_criteria", "suggested_risk",
                                     "suggested_paths", "risks", "questions") if k in body}
    a = AiAnalysis(task_id=t.id, kind="task_spec", model=f"külső:{p.name}", output=out)
    db.add(a)
    event(db, t, p.name, "Külső AI-javaslat érkezett (csak javaslat)")
    audit(db, p.name, "analysis.external", "task", t.id)
    db.commit()
    return AnalysisOut.model_validate(a)


@router.post("/{task_id}/analyses/{analysis_id}/apply", response_model=TaskOut)
def apply_analysis(task_id: int, analysis_id: int, data: ApplyAnalysisIn, db: Session = Depends(get_db),
                   p: Principal = Depends(require_owner)):
    t = _get(db, task_id)
    a = db.get(AiAnalysis, analysis_id)
    if a is None or a.task_id != t.id or a.status != "ok" or a.kind != "task_spec":
        raise HTTPException(404, "Az elemzés nem található.")
    patch = {}
    for f in data.fields:
        if f in ("prompt", "acceptance_criteria") and a.output.get(f):
            patch[f] = a.output[f]
        elif f == "risk_level" and a.output.get("suggested_risk"):
            patch["risk_level"] = a.output["suggested_risk"]  # apply_spec úgyis nem enged a minimum alá
        elif f == "allowed_paths" and a.output.get("suggested_paths"):
            patch["allowed_paths"] = a.output["suggested_paths"]
    _guard(lambda: update_task(db, t, patch, p.name))
    a.applied = True
    audit(db, p.name, "analysis.apply", "task", t.id, {"analysis_id": a.id, "fields": list(patch)})
    db.commit()
    return _out(t)


@router.post("/{task_id}/approve", response_model=JobOut)
def approve(task_id: int, data: ApproveIn, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    """Hitelesített tulajdonosi jóváhagyás (friss TOTP-kóddal) → automatikus sorba állítás."""
    t = _get(db, task_id)
    try:
        job = approve_execution(db, t, p.user, data.totp_code, data.comment)
    except (ServiceError, TransitionError) as e:
        db.rollback()
        audit(db, p.name, "task.approve_denied", "task", t.id, {"reason": str(e)})
        db.commit()
        raise HTTPException(400, str(e)) from e
    db.commit()
    return JobOut.model_validate(job)


@router.post("/{task_id}/cancel", response_model=TaskOut)
def cancel(task_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    t = _get(db, task_id)
    _guard(lambda: cancel_queued(db, t, p.name))
    db.commit()
    return _out(t)


@router.post("/{task_id}/request-deploy", response_model=TaskOut)
def req_deploy(task_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    t = _get(db, task_id)
    _guard(lambda: request_deploy(db, t, p.name))
    db.commit()
    return _out(t)


@router.post("/{task_id}/approve-deploy", response_model=ApprovalOut)
def deploy_approve(task_id: int, data: ApproveIn, db: Session = Depends(get_db),
                   p: Principal = Depends(require_owner)):
    t = _get(db, task_id)
    try:
        a = approve_deploy(db, t, p.user, data.totp_code, data.comment)
    except (ServiceError, TransitionError) as e:
        db.rollback()
        raise HTTPException(400, str(e)) from e
    db.commit()
    return ApprovalOut.model_validate(a)


@router.post("/{task_id}/close", response_model=TaskOut)
def close(task_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    t = _get(db, task_id)
    _guard(lambda: transition(db, t, S.CLOSED, p.name, "Lezárva"))
    audit(db, p.name, "task.close", "task", t.id)
    db.commit()
    return _out(t)


@router.post("/{task_id}/reopen", response_model=TaskOut)
def reopen(task_id: int, db: Session = Depends(get_db), p: Principal = Depends(require_owner)):
    """Sikertelen/elkészült feladat visszaállítása piszkozatba (új próbálkozáshoz)."""
    t = _get(db, task_id)
    _guard(lambda: transition(db, t, S.DRAFT, p.name, "Újranyitva"))
    audit(db, p.name, "task.reopen", "task", t.id)
    db.commit()
    return _out(t)


_ = TestReport  # (a jobs router használja)
