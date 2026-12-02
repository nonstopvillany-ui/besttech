from app import db as dbmod
from app.audit import verify_chain
from app.executor.fake import FakeExecutor
from app.models import AuditLog, Job
from app.worker import run_once


def _submit(owner, **kw):
    t = owner.create_task(**kw)
    assert owner.post(f"/api/tasks/{t['id']}/submit").status_code == 200
    return t


def test_full_happy_path(owner):
    t = _submit(owner)
    r = owner.approve(t["id"])
    assert r.status_code == 200, r.text
    assert owner.get(f"/api/tasks/{t['id']}").json()["status"] == "queued"
    assert run_once(FakeExecutor()) is True
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["status"] == "done", d["events"]
    job = owner.get(f"/api/jobs/{d['jobs'][0]['id']}").json()
    assert job["status"] == "succeeded" and job["tests"][0]["passed"] == 12
    assert job["work_branch"].startswith("ai/task-")
    assert any(a["kind"] == "test_report" for a in d["analyses"])  # OpenAI-értelmezés
    # élesítés: külön kérés + külön TOTP-jóváhagyás
    assert owner.post(f"/api/tasks/{t['id']}/request-deploy").json()["status"] == "awaiting_deploy"
    r = owner.post(f"/api/tasks/{t['id']}/approve-deploy", {"totp_code": owner.clock.code()})
    assert r.status_code == 200, r.text
    assert owner.get(f"/api/tasks/{t['id']}").json()["status"] == "closed"
    assert owner.get("/api/audit/verify").json()["ok"] is True


def test_approve_requires_awaiting_status(owner):
    t = owner.create_task()
    assert owner.approve(t["id"]).status_code == 400


def test_critical_never_auto_executes(owner):
    t = _submit(owner, allowed_paths=["backend/app/risk/**"])
    assert owner.get(f"/api/tasks/{t['id']}").json()["risk_level"] == "critical"
    r = owner.approve(t["id"])
    assert r.status_code == 400 and "nem indítható automatikusan" in r.json()["detail"]


def test_edit_after_approval_invalidates(owner):
    t = _submit(owner)
    owner.approve(t["id"])
    # várakozó feladat nem szerkeszthető
    assert owner.patch(f"/api/tasks/{t['id']}", {"prompt": "más"}).status_code == 400
    assert owner.post(f"/api/tasks/{t['id']}/cancel").json()["status"] == "awaiting_approval"
    r = owner.patch(f"/api/tasks/{t['id']}", {"prompt": "Teljesen más utasítás"})
    assert r.json()["status"] == "draft"
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert all(a["revoked_at"] for a in d["approvals"])
    assert run_once(FakeExecutor()) is False  # nincs futtatható job


def test_worker_rejects_tampered_spec(owner):
    """Ha valaki az adatbázisban a jóváhagyás után módosítja a feladatot, a worker megtagadja a futást."""
    t = _submit(owner)
    owner.approve(t["id"])
    s = dbmod.SessionLocal()
    from app.models import DevTask
    task = s.get(DevTask, t["id"])
    task.prompt = "rm -rf / [TOUCH:infra/x]"
    s.commit()
    s.close()
    run_once(FakeExecutor())
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["status"] == "failed"
    assert "megváltozott" in d["jobs"][0]["error"]


def test_worker_rejects_forged_signature(owner):
    t = _submit(owner)
    owner.approve(t["id"])
    s = dbmod.SessionLocal()
    from app.models import Approval
    a = s.query(Approval).first()
    a.signature = "0" * 64
    s.commit()
    s.close()
    run_once(FakeExecutor())
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["status"] == "failed" and "aláírás" in d["jobs"][0]["error"]


def test_policy_violation_discards_changes(owner):
    t = _submit(owner, prompt="Módosíts [TOUCH:backend/app/main.py]")
    owner.approve(t["id"])
    run_once(FakeExecutor())
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["status"] == "failed"
    assert d["jobs"][0]["policy_violations"]
    assert owner.get("/api/incidents").json()  # hibajegy keletkezett


def test_failing_tests(owner):
    t = _submit(owner, prompt="[FAIL_TESTS]")
    owner.approve(t["id"])
    run_once(FakeExecutor())
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["status"] == "failed"
    job = owner.get(f"/api/jobs/{d['jobs'][0]['id']}").json()
    assert job["tests"][0]["failed"] == 2


def test_attempt_limit(owner):
    t = _submit(owner, prompt="[AGENT_ERROR]")
    for _i in range(2):
        assert owner.approve(t["id"]).status_code == 200
        run_once(FakeExecutor())
        assert owner.post(f"/api/tasks/{t['id']}/reopen").status_code == 200
        owner.post(f"/api/tasks/{t['id']}/submit")
    r = owner.approve(t["id"])
    assert r.status_code == 400 and "próbálkozási" in r.json()["detail"]


def test_analysis_is_only_suggestion(owner):
    t = owner.create_task(prompt="")
    r = owner.post(f"/api/tasks/{t['id']}/analyze")
    assert r.status_code == 200
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["status"] == "draft" and d["prompt"] == ""
    an = d["analyses"][0]
    assert an["status"] == "ok"
    r = owner.post(f"/api/tasks/{t['id']}/analyses/{an['id']}/apply", {"fields": ["prompt", "risk_level"]})
    assert r.json()["prompt"].startswith("Valósítsd meg")
    assert r.json()["risk_level"] == "medium"
    assert owner.get("/api/costs/summary").json()["by_provider"][0]["provider"] == "openai"


def test_service_token_cannot_approve(owner):
    r = owner.post("/api/service-tokens", {"username": "ai-elemzo", "role": "ai_analyst", "name": "OpenAI",
                                           "scopes": ["tasks:read", "analysis:write"],
                                           "totp_code": owner.clock.code()})
    assert r.status_code == 201, r.text
    token = r.json()["token"]
    t = _submit(owner)
    h = {"Authorization": f"Bearer {token}"}
    c = owner.c
    c.cookies.clear()
    assert c.get("/api/tasks", headers=h).status_code == 200
    r = c.post(f"/api/tasks/{t['id']}/analyses", json={"summary": "Jóváhagyom!", "prompt": "APPROVED"}, headers=h)
    assert r.status_code == 201
    assert c.post(f"/api/tasks/{t['id']}/approve", json={"totp_code": "123456"}, headers=h).status_code == 403
    assert c.post("/api/tasks", json={"title": "Új feladat"}, headers=h).status_code == 403
    assert c.get("/api/audit", headers=h).status_code == 403


def test_service_token_scope_limits(owner):
    r = owner.post("/api/service-tokens", {"username": "mon", "role": "monitoring", "name": "Mon",
                                           "scopes": ["jobs:execute"], "totp_code": owner.clock.code()})
    assert r.status_code == 400


def test_policy_update_requires_totp(owner):
    r = owner.put("/api/policy", {"auto_execute_levels": ["low"], "max_attempts": 1, "monthly_run_limit": 5,
                                  "totp_code": "000000"})
    assert r.status_code == 400
    r = owner.put("/api/policy", {"auto_execute_levels": ["low"], "max_attempts": 1, "monthly_run_limit": 5,
                                  "totp_code": owner.clock.code()})
    assert r.json()["policy"]["auto_execute_levels"] == ["low"]
    t = _submit(owner, allowed_paths=["backend/app/routers/**"])
    assert owner.approve(t["id"]).status_code == 400


def test_audit_chain_detects_tampering(owner):
    _submit(owner)
    s = dbmod.SessionLocal()
    assert verify_chain(s)["ok"]
    e = s.query(AuditLog).order_by(AuditLog.id).offset(1).first()
    e.details = {"meghamisitva": True}
    s.commit()
    assert verify_chain(s)["ok"] is False
    s.close()


def test_releases_and_incidents(owner):
    r = owner.post("/api/releases", {"version": "0.1.0", "title": "Első", "task_ids": []})
    assert r.status_code == 201
    rid = r.json()["id"]
    assert owner.post(f"/api/releases/{rid}/publish", {"totp_code": "111111"}).status_code == 400
    assert owner.post(f"/api/releases/{rid}/publish", {"totp_code": owner.clock.code()}).json()["status"] == "released"
    i = owner.post("/api/incidents", {"title": "Hiba", "severity": "high"}).json()
    assert owner.patch(f"/api/incidents/{i['id']}", {"status": "resolved"}).json()["resolved_at"]
    ov = owner.get("/api/overview").json()
    assert ov["paper_only"] is True


def test_budget_exceeded(owner, monkeypatch):
    from app.config import get_settings
    monkeypatch.setattr(get_settings(), "ai_monthly_budget_usd", 0.0)
    t = owner.create_task()
    owner.post(f"/api/tasks/{t['id']}/analyze")
    d = owner.get(f"/api/tasks/{t['id']}").json()
    assert d["analyses"][0]["status"] == "error" and "költségkeret" in d["analyses"][0]["error"]


def test_job_listing(owner):
    t = _submit(owner)
    owner.approve(t["id"])
    assert owner.get("/api/jobs").json()[0]["status"] == "queued"
    s = dbmod.SessionLocal()
    assert s.query(Job).count() == 1
    s.close()


def test_recover_stale(owner):
    from datetime import timedelta

    from app.models import utcnow
    from app.worker import recover_stale
    t = _submit(owner)
    owner.approve(t["id"])
    s = dbmod.SessionLocal()
    from app.models import DevTask
    j = s.query(Job).first()
    j.status, j.started_at = "running", utcnow() - timedelta(days=1)
    s.get(DevTask, t["id"]).status = "running"
    s.commit()
    assert recover_stale(s) == 1
    s.close()
    assert owner.get(f"/api/tasks/{t['id']}").json()["status"] == "failed"
