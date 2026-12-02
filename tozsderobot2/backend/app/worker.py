"""Végrehajtási sor feldolgozója (külön folyamatban/konténerben fut, a webes API-tól függetlenül).

Indítás: python -m app.worker
"""
import logging
import os
import socket
import time

from sqlalchemy import select
from sqlalchemy.orm import Session

from . import ai_gateway, policy
from .audit import audit
from .config import get_settings
from .db import SessionLocal
from .executor import ExecutionRequest, ExecutionResult, Executor, get_executor
from .models import AiAnalysis, AiUsage, DevTask, Incident, Job, TestReport, utcnow
from .models import TaskStatus as S
from .services import ApprovalInvalid, verify_approval_for_run
from .workflow import transition

log = logging.getLogger("tr2.worker")
WORKER_ID = f"{socket.gethostname()}-{os.getpid()}"
ACTOR = "worker"


def claim_next(db: Session) -> Job | None:
    q = select(Job).where(Job.status == "queued").order_by(Job.id).limit(1)
    if db.get_bind().dialect.name == "postgresql":
        q = q.with_for_update(skip_locked=True)
    job = db.execute(q).scalar_one_or_none()
    if job is None:
        db.rollback()
        return None
    job.status = "running"
    job.worker_id = WORKER_ID
    job.started_at = utcnow()
    db.commit()
    return job


def _fail(db: Session, job: Job, task: DevTask, msg: str, incident: bool = True) -> None:
    job.status = "failed"
    job.error = (job.error + "\n" + msg).strip()
    job.finished_at = utcnow()
    if task.status in (S.RUNNING, S.TESTING):
        transition(db, task, S.FAILED, ACTOR, msg[:500])
    elif task.status == S.QUEUED:
        transition(db, task, S.RUNNING, ACTOR, "Indítás")
        transition(db, task, S.FAILED, ACTOR, msg[:500])
    if incident:
        db.add(Incident(title=f"Sikertelen AI-fejlesztés: #{task.id} {task.title}"[:200], description=msg,
                        severity="medium", source="worker", task_id=task.id))
    audit(db, ACTOR, "job.failed", "job", job.id, {"task_id": task.id, "error": msg[:1000]})
    db.commit()


def process_job(db: Session, job: Job, executor: Executor) -> None:
    task = db.get(DevTask, job.task_id)
    try:
        approval = verify_approval_for_run(db, job, task)
    except ApprovalInvalid as e:
        _fail(db, job, task, f"Jóváhagyás-ellenőrzés sikertelen, futás megtagadva: {e}")
        return
    approval.consumed_at = utcnow()
    job.work_branch = f"{task.work_branch}-job{job.id}"
    transition(db, task, S.RUNNING, ACTOR, f"Claude Code-futás indul (job #{job.id})")
    audit(db, ACTOR, "job.start", "job", job.id, {"task_id": task.id, "approval_id": approval.id})
    db.commit()

    req = ExecutionRequest(task_id=task.id, job_id=job.id, title=task.title, prompt=task.prompt,
                           acceptance_criteria=task.acceptance_criteria, allowed_paths=task.allowed_paths or [],
                           base_branch=task.base_branch, work_branch=job.work_branch, risk_level=task.risk_level)
    result = ExecutionResult(success=False)
    try:
        result = executor.prepare_and_run_agent(req)
        job.changed_files = result.changed_files
        job.diff_stat, job.diff_excerpt = result.diff_stat, result.diff_excerpt
        job.agent_output, job.report, job.cost_usd = result.agent_output, result.report, result.cost_usd
        if result.cost_usd:
            db.add(AiUsage(provider="claude_code", model="claude-code", purpose="dev_task",
                           cost_usd=result.cost_usd, task_id=task.id))
        if not result.success:
            executor.finalize(req, result, publish=False)
            _fail(db, job, task, result.error or "Az ügynök futása sikertelen.")
            return

        violations = policy.check_changed_files(result.changed_files, task.allowed_paths or [], task.risk_level)
        job.policy_violations = violations
        if violations:
            executor.finalize(req, result, publish=False)
            _fail(db, job, task, "Szabálysértés – a módosítás elvetve:\n" + "\n".join(violations))
            return

        job.status = "testing"
        transition(db, task, S.TESTING, ACTOR, "Automatikus tesztek futnak")
        db.commit()
        tr = executor.run_tests(req, result)
        db.add(TestReport(job_id=job.id, success=tr.success, passed=tr.passed, failed=tr.failed,
                          skipped=tr.skipped, errors=tr.errors, duration_s=tr.duration_s, command=tr.command,
                          output=tr.output[-60000:]))
        executor.finalize(req, result, publish=tr.success)
        job.commit_sha = result.commit_sha
        if not tr.success:
            _fail(db, job, task, f"A tesztek sikertelenek ({tr.failed} hibás, {tr.errors} hiba).")
            _analyze(db, task, job, tr.output)
            return
        job.status = "succeeded"
        job.finished_at = utcnow()
        transition(db, task, S.DONE, ACTOR, f"Elkészült – ág: {job.work_branch}, commit: {job.commit_sha[:10]}")
        audit(db, ACTOR, "job.succeeded", "job", job.id,
              {"task_id": task.id, "commit": job.commit_sha, "files": len(job.changed_files)})
        db.commit()
        _analyze(db, task, job, tr.output)
    except Exception as e:  # noqa: BLE001 – a worker nem állhat le egy hibás feladat miatt
        log.exception("Váratlan hiba a job #%s feldolgozásakor", job.id)
        db.rollback()
        job = db.get(Job, job.id)
        task = db.get(DevTask, job.task_id)
        try:
            executor.finalize(req, result, publish=False)
        except Exception:  # noqa: BLE001
            log.exception("Takarítási hiba")
        _fail(db, job, task, f"Váratlan hiba: {type(e).__name__}: {e}")


def _analyze(db: Session, task: DevTask, job: Job, test_output: str) -> None:
    """Best-effort OpenAI-értelmezés a tesztjelentésről; hibája nem befolyásolja a futás eredményét."""
    try:
        out, cost, model = ai_gateway.analyze_job(db, task, job, test_output)
        db.add(AiAnalysis(task_id=task.id, kind="test_report", model=model, output={**out, "job_id": job.id},
                          cost_usd=cost))
        db.commit()
    except Exception as e:  # noqa: BLE001
        db.rollback()
        log.warning("Tesztjelentés-elemzés kihagyva: %s", e)


def recover_stale(db: Session) -> int:
    """Worker-újraindítás után: a beragadt (túl régóta futó) jobokat sikertelennek jelöli."""
    from datetime import timedelta

    from .security import aware
    limit = utcnow() - timedelta(seconds=get_settings().runner_timeout_s * 2)
    n = 0
    for job in db.execute(select(Job).where(Job.status.in_(["running", "testing"]))).scalars().all():
        if job.started_at and aware(job.started_at) < limit:
            _fail(db, job, db.get(DevTask, job.task_id), "A futás beragadt (worker-újraindítás vagy időtúllépés).")
            n += 1
    return n


def run_once(executor: Executor | None = None) -> bool:
    executor = executor or get_executor()
    db = SessionLocal()
    try:
        job = claim_next(db)
        if job is None:
            return False
        process_job(db, job, executor)
        return True
    finally:
        db.close()


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    s = get_settings()
    executor = get_executor()
    log.info("Worker indul (%s, végrehajtó: %s)", WORKER_ID, s.executor_mode)
    with SessionLocal() as db:
        if n := recover_stale(db):
            log.warning("%d beragadt futás sikertelennek jelölve", n)
    while True:
        try:
            if not run_once(executor):
                time.sleep(s.worker_poll_seconds)
        except Exception:  # noqa: BLE001
            log.exception("Worker-ciklus hiba")
            time.sleep(s.worker_poll_seconds * 3)


if __name__ == "__main__":
    main()
