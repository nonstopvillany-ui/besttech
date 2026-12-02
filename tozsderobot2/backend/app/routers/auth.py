"""Tulajdonosi bejelentkezés: jelszó + kötelező TOTP-alapú többtényezős hitelesítés."""
from datetime import timedelta

import segno
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..audit import audit
from ..config import get_settings
from ..db import get_db
from ..deps import SESSION_COOKIE, Principal, get_principal, require_owner
from ..models import Role, User, UserSession, utcnow
from ..schemas import ChangePasswordIn, LoginIn, MeOut, TotpIn
from ..security import (
    aware,
    decrypt,
    encrypt,
    hash_password,
    new_token,
    new_totp_secret,
    password_problems,
    token_hash,
    totp_uri,
    verify_password,
    verify_totp,
)
from ..services import ServiceError, check_step_up

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Állandó idejű válaszhoz: nem létező felhasználónál is lefut egy hash-ellenőrzés.
_DUMMY_HASH = hash_password("dummy-Password-123")


def _set_cookie(resp: Response, raw: str) -> None:
    s = get_settings()
    resp.set_cookie(SESSION_COOKIE, raw, httponly=True, secure=s.cookie_secure, samesite="strict",
                    max_age=s.session_ttl_minutes * 60, path="/")


def _new_session(db: Session, user: User, request: Request, mfa_verified: bool) -> tuple[str, UserSession]:
    raw = new_token()
    s = UserSession(id=token_hash(raw), user_id=user.id, csrf_token=new_token(24), mfa_verified=mfa_verified,
                    expires_at=utcnow() + timedelta(minutes=get_settings().session_ttl_minutes),
                    ip=(request.client.host if request.client else "")[:64],
                    user_agent=request.headers.get("user-agent", "")[:255])
    db.add(s)
    return raw, s


def _me(p: Principal) -> MeOut:
    return MeOut(username=p.user.username, display_name=p.user.display_name, role=p.user.role,
                 mfa_enabled=p.user.mfa_enabled, mfa_verified=bool(p.session and p.session.mfa_verified),
                 csrf_token=p.session.csrf_token if p.session else None)


@router.post("/login")
def login(data: LoginIn, request: Request, response: Response, db: Session = Depends(get_db)):
    st = get_settings()
    user = db.execute(select(User).where(User.username == data.username)).scalar_one_or_none()
    generic = HTTPException(401, "Hibás felhasználónév vagy jelszó.")
    if user is None or user.role != Role.OWNER or not user.is_active:
        verify_password(_DUMMY_HASH, data.password)
        audit(db, data.username[:64], "auth.login_failed", "user", "", {"reason": "unknown"})
        db.commit()
        raise generic
    if user.locked_until and aware(user.locked_until) > utcnow():
        raise HTTPException(429, "A fiók átmenetileg zárolva a sikertelen próbálkozások miatt.")
    if not verify_password(user.password_hash, data.password):
        user.failed_logins += 1
        if user.failed_logins >= st.max_failed_logins:
            user.locked_until = utcnow() + timedelta(minutes=st.lockout_minutes)
            user.failed_logins = 0
        audit(db, user.username, "auth.login_failed", "user", user.id, {"reason": "password"})
        db.commit()
        raise generic
    user.failed_logins = 0
    raw, s = _new_session(db, user, request, mfa_verified=False)
    audit(db, user.username, "auth.password_ok", "user", user.id, {"ip": s.ip})
    db.commit()
    _set_cookie(response, raw)
    return {"mfa_required": user.mfa_enabled, "mfa_setup_required": not user.mfa_enabled,
            "csrf_token": s.csrf_token}


@router.post("/mfa/verify")
def mfa_verify(data: TotpIn, request: Request, response: Response, p: Principal = Depends(get_principal),
               db: Session = Depends(get_db)):
    if p.session is None or not p.user.mfa_enabled:
        raise HTTPException(400, "Az MFA nincs beállítva.")
    if p.user.locked_until and aware(p.user.locked_until) > utcnow():
        p.session.revoked = True
        db.commit()
        raise HTTPException(429, "A fiók átmenetileg zárolva a sikertelen próbálkozások miatt.")
    step = verify_totp(decrypt(p.user.totp_secret_enc), data.code, p.user.last_totp_step)
    if step is None:
        p.user.failed_logins += 1
        if p.user.failed_logins >= get_settings().max_failed_logins:
            p.user.locked_until = utcnow() + timedelta(minutes=get_settings().lockout_minutes)
            p.session.revoked = True
        audit(db, p.name, "auth.mfa_failed", "user", p.user.id)
        db.commit()
        raise HTTPException(401, "Érvénytelen hitelesítő kód.")
    p.user.last_totp_step = step
    p.user.failed_logins = 0
    # Munkamenet-azonosító cseréje MFA után (session fixation ellen)
    p.session.revoked = True
    raw, s = _new_session(db, p.user, request, mfa_verified=True)
    audit(db, p.name, "auth.login", "user", p.user.id, {"ip": s.ip})
    db.commit()
    _set_cookie(response, raw)
    return {"ok": True, "csrf_token": s.csrf_token}


@router.get("/mfa/setup")
def mfa_setup(p: Principal = Depends(get_principal), db: Session = Depends(get_db)):
    if p.session is None or p.user.mfa_enabled:
        raise HTTPException(400, "Az MFA már be van állítva.")
    secret = new_totp_secret()
    p.user.totp_secret_enc = encrypt(secret)
    db.commit()
    uri = totp_uri(secret, p.user.username)
    return {"otpauth_uri": uri, "secret": secret, "qr_svg": segno.make(uri, error="m").svg_inline(scale=5)}


@router.post("/mfa/enable")
def mfa_enable(data: TotpIn, request: Request, response: Response, p: Principal = Depends(get_principal),
               db: Session = Depends(get_db)):
    if p.session is None or p.user.mfa_enabled or not p.user.totp_secret_enc:
        raise HTTPException(400, "Előbb kérj új MFA-beállítást.")
    step = verify_totp(decrypt(p.user.totp_secret_enc), data.code, p.user.last_totp_step)
    if step is None:
        raise HTTPException(401, "Érvénytelen hitelesítő kód.")
    p.user.last_totp_step = step
    p.user.mfa_enabled = True
    p.session.revoked = True
    raw, s = _new_session(db, p.user, request, mfa_verified=True)
    audit(db, p.name, "auth.mfa_enabled", "user", p.user.id)
    db.commit()
    _set_cookie(response, raw)
    return {"ok": True, "csrf_token": s.csrf_token}


@router.post("/logout")
def logout(response: Response, p: Principal = Depends(get_principal), db: Session = Depends(get_db)):
    if p.session:
        p.session.revoked = True
        audit(db, p.name, "auth.logout", "user", p.user.id)
        db.commit()
    response.delete_cookie(SESSION_COOKIE, path="/")
    return {"ok": True}


@router.get("/me", response_model=MeOut)
def me(p: Principal = Depends(get_principal)):
    return _me(p)


@router.post("/password")
def change_password(data: ChangePasswordIn, p: Principal = Depends(require_owner), db: Session = Depends(get_db)):
    if not verify_password(p.user.password_hash, data.current_password):
        raise HTTPException(400, "A jelenlegi jelszó hibás.")
    if problems := password_problems(data.new_password):
        raise HTTPException(400, " ".join(problems))
    try:
        check_step_up(db, p.user, data.totp_code)
    except ServiceError as e:
        raise HTTPException(400, str(e)) from e
    p.user.password_hash = hash_password(data.new_password)
    # Minden más munkamenet visszavonása
    for s in db.execute(select(UserSession).where(UserSession.user_id == p.user.id,
                                                  UserSession.id != p.session.id)).scalars():
        s.revoked = True
    audit(db, p.name, "auth.password_changed", "user", p.user.id)
    db.commit()
    return {"ok": True}
