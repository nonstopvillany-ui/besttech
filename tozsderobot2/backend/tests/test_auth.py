from app import db as dbmod
from app.models import User
from tests.conftest import OWNER_PW, Owner


def test_health(client):
    assert client.get("/api/health").json()["paper_only"] is True


def test_login_requires_mfa(client, clock):
    r = client.post("/api/auth/login", json={"username": "tulaj", "password": OWNER_PW})
    assert r.json()["mfa_required"] is True
    csrf = r.json()["csrf_token"]
    # MFA előtt semmilyen tulajdonosi művelet nem engedélyezett
    r = client.post("/api/tasks", json={"title": "abc"}, headers={"X-CSRF-Token": csrf})
    assert r.status_code == 403
    assert client.get("/api/auth/me").json()["mfa_verified"] is False


def test_wrong_password_and_lockout(client, clock):
    for _ in range(5):
        assert client.post("/api/auth/login", json={"username": "tulaj", "password": "rossz"}).status_code == 401
    r = client.post("/api/auth/login", json={"username": "tulaj", "password": OWNER_PW})
    assert r.status_code == 429


def test_unknown_user(client):
    assert client.post("/api/auth/login", json={"username": "nincs", "password": "x"}).status_code == 401


def test_wrong_totp(client, clock):
    r = client.post("/api/auth/login", json={"username": "tulaj", "password": OWNER_PW})
    r = client.post("/api/auth/mfa/verify", json={"code": "000000"}, headers={"X-CSRF-Token": r.json()["csrf_token"]})
    assert r.status_code == 401


def test_totp_replay_rejected(client, clock):
    o = Owner(client, clock).login()
    code = clock.code()
    t = o.create_task()
    o.post(f"/api/tasks/{t['id']}/submit")
    assert o.approve(t["id"], code).status_code == 200
    t2 = o.create_task(title="Második")
    o.post(f"/api/tasks/{t2['id']}/submit")
    r = o.approve(t2["id"], code)  # ugyanaz a kód másodszor
    assert r.status_code == 400 and "felhasznált" in r.json()["detail"]


def test_csrf_required(owner):
    r = owner.c.post("/api/tasks", json={"title": "csrf nélkül"})
    assert r.status_code == 403


def test_logout(owner):
    assert owner.post("/api/auth/logout").status_code == 200
    assert owner.get("/api/auth/me").status_code == 401


def test_mfa_enrollment(client, clock, app_db):
    import pyotp
    s = dbmod.SessionLocal()
    from app.security import hash_password
    s.query(User).delete()
    s.add(User(username="uj", role="owner", password_hash=hash_password(OWNER_PW)))
    s.commit()
    r = client.post("/api/auth/login", json={"username": "uj", "password": OWNER_PW})
    assert r.json()["mfa_setup_required"] is True
    csrf = r.json()["csrf_token"]
    setup = client.get("/api/auth/mfa/setup").json()
    assert "<svg" in setup["qr_svg"]
    clock.t += 30
    r = client.post("/api/auth/mfa/enable", json={"code": pyotp.TOTP(setup["secret"]).at(clock.t)},
                    headers={"X-CSRF-Token": csrf})
    assert r.status_code == 200
    assert client.get("/api/auth/me").json()["mfa_verified"] is True


def test_mfa_bruteforce_blocked_across_sessions(client, clock):
    from fastapi.testclient import TestClient

    from app.main import create_app
    # Két párhuzamos, jelszóval belépett (MFA előtti) munkamenet
    others = []
    for _ in range(2):
        c = TestClient(create_app())
        r = c.post("/api/auth/login", json={"username": "tulaj", "password": OWNER_PW})
        others.append((c, r.json()["csrf_token"]))
    c1, csrf1 = others[0]
    for _ in range(5):
        c1.post("/api/auth/mfa/verify", json={"code": "000000"}, headers={"X-CSRF-Token": csrf1})
    c2, csrf2 = others[1]
    r = c2.post("/api/auth/mfa/verify", json={"code": clock.code()}, headers={"X-CSRF-Token": csrf2})
    assert r.status_code == 429
