import os

os.environ["TR_ENV"] = "test"
os.environ["TR_EXECUTOR_MODE"] = "fake"
os.environ["TR_AI_GATEWAY_MODE"] = "fake"

import pyotp  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import db as dbmod  # noqa: E402
from app import security  # noqa: E402
from app.config import get_settings  # noqa: E402
from app.models import Role, User  # noqa: E402
from app.security import encrypt, hash_password  # noqa: E402

OWNER_PW = "Tulajdonos-Jelszo-2026"
TOTP_SECRET = pyotp.random_base32()


class Clock:
    def __init__(self):
        self.t = 1_800_000_000.0

    def time(self):
        return self.t

    def code(self) -> str:
        """Új időlépésre lép, és visszaadja az érvényes TOTP-kódot (újrahasználás-védelem miatt)."""
        self.t += 30
        return pyotp.TOTP(TOTP_SECRET).at(self.t)


@pytest.fixture
def clock(monkeypatch):
    c = Clock()
    monkeypatch.setattr(security.time, "time", c.time)
    return c


@pytest.fixture
def app_db(tmp_path):
    get_settings.cache_clear()
    # TR_TEST_DATABASE_URL megadásával valódi PostgreSQL-en is futtatható (CI).
    dbmod.init_engine(os.environ.get("TR_TEST_DATABASE_URL") or f"sqlite:///{tmp_path}/test.db")
    dbmod.Base.metadata.drop_all(dbmod.get_engine())
    dbmod.Base.metadata.create_all(dbmod.get_engine())
    s = dbmod.SessionLocal()
    s.add(User(username="tulaj", display_name="Tulajdonos", role=Role.OWNER,
               password_hash=hash_password(OWNER_PW), totp_secret_enc=encrypt(TOTP_SECRET), mfa_enabled=True))
    s.commit()
    s.close()
    yield
    dbmod.get_engine().dispose()


@pytest.fixture
def client(app_db):
    from app.main import create_app
    return TestClient(create_app())


class Owner:
    def __init__(self, client: TestClient, clock: Clock):
        self.c, self.clock, self.csrf = client, clock, None

    def login(self):
        r = self.c.post("/api/auth/login", json={"username": "tulaj", "password": OWNER_PW})
        assert r.status_code == 200, r.text
        self.csrf = r.json()["csrf_token"]
        r = self.c.post("/api/auth/mfa/verify", json={"code": self.clock.code()}, headers=self.h())
        assert r.status_code == 200, r.text
        self.csrf = r.json()["csrf_token"]
        return self

    def h(self):
        return {"X-CSRF-Token": self.csrf or ""}

    def get(self, url, **kw):
        return self.c.get(url, **kw)

    def post(self, url, json=None):
        return self.c.post(url, json=json or {}, headers=self.h())

    def patch(self, url, json):
        return self.c.patch(url, json=json, headers=self.h())

    def put(self, url, json):
        return self.c.put(url, json=json, headers=self.h())

    def create_task(self, **kw):
        body = {"title": "Teszt feladat", "description": "Leírás", "prompt": "Csináld meg.",
                "acceptance_criteria": "- tesztek zöldek", "risk_level": "low",
                "allowed_paths": ["docs/**"], **kw}
        r = self.post("/api/tasks", body)
        assert r.status_code == 201, r.text
        return r.json()

    def approve(self, task_id, code=None):
        return self.post(f"/api/tasks/{task_id}/approve", {"totp_code": code or self.clock.code()})


@pytest.fixture
def owner(client, clock):
    return Owner(client, clock).login()
