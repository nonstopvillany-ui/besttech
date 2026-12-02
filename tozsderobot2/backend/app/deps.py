"""Hitelesítés és jogosultság-ellenőrzés FastAPI-függőségekként."""
from dataclasses import dataclass
from datetime import timedelta

from fastapi import Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import get_settings
from .db import get_db
from .models import ApiToken, Role, User, UserSession, utcnow
from .security import aware, token_hash

SESSION_COOKIE = "tr2_session"
CSRF_HEADER = "X-CSRF-Token"

# Szolgáltatásfiók-jogosultságok (scope-ok). Jóváhagyási jogot egyik sem ad.
ROLE_SCOPES: dict[str, set[str]] = {
    Role.DEV_SERVICE: {"tasks:read", "jobs:execute"},
    Role.AI_ANALYST: {"tasks:read", "analysis:write"},
    Role.MONITORING: {"tasks:read", "system:read"},
    Role.TRADING_SIM: set(),
}


@dataclass
class Principal:
    user: User
    session: UserSession | None = None
    token: ApiToken | None = None

    @property
    def name(self) -> str:
        return self.user.username

    @property
    def is_owner(self) -> bool:
        return self.user.role == Role.OWNER and self.session is not None and self.session.mfa_verified

    def has_scope(self, scope: str) -> bool:
        if self.is_owner:
            return True
        if self.token is None:
            return False
        return scope in ROLE_SCOPES.get(self.user.role, set()) and scope in (self.token.scopes or [])


def _session_principal(request: Request, db: Session) -> Principal | None:
    raw = request.cookies.get(SESSION_COOKIE)
    if not raw:
        return None
    s = db.get(UserSession, token_hash(raw))
    if not s or s.revoked:
        return None
    now = utcnow()
    st = get_settings()
    if aware(s.expires_at) < now or aware(s.last_seen) + timedelta(minutes=st.session_idle_minutes) < now:
        s.revoked = True
        db.commit()
        return None
    if not s.user.is_active:
        return None
    # CSRF: minden állapotot módosító kérésnél kötelező a fejléc.
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get(CSRF_HEADER) != s.csrf_token:
        raise HTTPException(403, "Érvénytelen vagy hiányzó CSRF-token.")
    s.last_seen = now
    db.commit()
    return Principal(user=s.user, session=s)


def _token_principal(request: Request, db: Session) -> Principal | None:
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None
    t = db.execute(select(ApiToken).where(ApiToken.token_hash == token_hash(auth[7:].strip()))).scalar_one_or_none()
    if not t or t.revoked or not t.user.is_active:
        return None
    if t.expires_at and aware(t.expires_at) < utcnow():
        return None
    if t.user.role == Role.OWNER:  # tulajdonosi fiók API-tokennel nem használható
        return None
    t.last_used = utcnow()
    db.commit()
    return Principal(user=t.user, token=t)


def get_principal_optional(request: Request, db: Session = Depends(get_db)) -> Principal | None:
    return _token_principal(request, db) or _session_principal(request, db)


def get_principal(p: Principal | None = Depends(get_principal_optional)) -> Principal:
    if p is None:
        raise HTTPException(401, "Bejelentkezés szükséges.")
    return p


def require_owner(p: Principal = Depends(get_principal)) -> Principal:
    """Teljes, MFA-val megerősített tulajdonosi munkamenet."""
    if not p.is_owner:
        raise HTTPException(403, "Ehhez a művelethez MFA-val hitelesített tulajdonosi munkamenet szükséges.")
    return p


def require_scope(scope: str):
    def dep(p: Principal = Depends(get_principal)) -> Principal:
        if not p.has_scope(scope):
            raise HTTPException(403, f"Hiányzó jogosultság: {scope}")
        return p
    return dep
