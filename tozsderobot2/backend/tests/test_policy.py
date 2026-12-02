from app import policy


def test_required_risk_from_paths():
    assert policy.required_risk("low", ["docs/**"]) == "low"
    assert policy.required_risk("low", ["backend/app/routers/**"]) == "medium"
    assert policy.required_risk("low", ["backend/alembic/versions/**"]) == "high"
    assert policy.required_risk("low", ["backend/app/risk/**"]) == "critical"
    assert policy.required_risk("low", []) == "high"  # bárhová írhat → magas


def test_declared_cannot_be_lowered():
    assert policy.required_risk("high", ["docs/**"]) == "high"


def test_normalize_never_automates_critical():
    p = policy.normalize_policy({"auto_execute_levels": ["low", "critical"], "require_deploy_approval": False})
    assert p["auto_execute_levels"] == ["low"]
    assert p["require_deploy_approval"] is True


def test_changed_files_violations():
    v = policy.check_changed_files(["docs/a.md"], ["docs/**"], "low")
    assert v == []
    v = policy.check_changed_files(["backend/app/main.py"], ["docs/**"], "low")
    assert any("kívüli" in x for x in v)
    v = policy.check_changed_files([".env"], [], "high")
    assert any("Tiltott" in x for x in v)
    v = policy.check_changed_files(["backend/app/trading/engine.py"], ["backend/**"], "high")
    assert any("critical" in x for x in v)
