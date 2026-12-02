"""Kriptográfiai alapok: jelszó, TOTP (MFA), titkosítás, tokenek, jóváhagyás-aláírás."""
import base64
import hashlib
import hmac
import json
import secrets
import time
from datetime import UTC, datetime

import pyotp
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from cryptography.fernet import Fernet

from .config import get_settings

_ph = PasswordHasher()
_dev_fernet_key: bytes | None = None


def aware(dt: datetime | None) -> datetime | None:
    """SQLite naiv datetime-ot ad vissza – UTC-re normalizáljuk."""
    if dt is None:
        return None
    return dt if dt.tzinfo else dt.replace(tzinfo=UTC)


# --- jelszó ---------------------------------------------------------------
def hash_password(pw: str) -> str:
    return _ph.hash(pw)


def verify_password(pw_hash: str | None, pw: str) -> bool:
    if not pw_hash:
        return False
    try:
        return _ph.verify(pw_hash, pw)
    except (VerificationError, InvalidHashError):
        return False


def password_problems(pw: str) -> list[str]:
    p = []
    if len(pw) < 12:
        p.append("A jelszó legalább 12 karakter legyen.")
    if pw.lower() == pw or pw.upper() == pw or not any(c.isdigit() for c in pw):
        p.append("A jelszó tartalmazzon kis- és nagybetűt, valamint számot.")
    return p


# --- titkosítás -------------------------------------------------------------
def _fernet() -> Fernet:
    global _dev_fernet_key
    key = get_settings().fernet_key
    if key:
        return Fernet(key.encode())
    if _dev_fernet_key is None:  # csak fejlesztői módban – élesben a startup megtagadja
        _dev_fernet_key = base64.urlsafe_b64encode(
            hashlib.sha256(get_settings().secret_key.encode()).digest())
    return Fernet(_dev_fernet_key)


def encrypt(s: str) -> str:
    return _fernet().encrypt(s.encode()).decode()


def decrypt(s: str) -> str:
    return _fernet().decrypt(s.encode()).decode()


# --- TOTP -----------------------------------------------------------------
def new_totp_secret() -> str:
    return pyotp.random_base32()


def totp_uri(secret: str, username: str) -> str:
    return pyotp.TOTP(secret).provisioning_uri(name=username, issuer_name="TŐZSDEROBOT 2.0")


def verify_totp(secret: str, code: str, last_step: int, now: float | None = None) -> int | None:
    """Érvényes kód esetén visszaadja az időlépést (újrahasználás ellen tárolandó), különben None.

    ±1 időlépés eltérést enged; egy már felhasznált (vagy korábbi) időlépés kódját elutasítja.
    """
    code = (code or "").strip().replace(" ", "")
    if not code.isdigit() or len(code) != 6:
        return None
    now = time.time() if now is None else now
    totp = pyotp.TOTP(secret)
    current = int(now // totp.interval)
    for step in (current - 1, current, current + 1):
        if step <= last_step:
            continue
        if hmac.compare_digest(totp.generate_otp(step), code):
            return step
    return None


# --- tokenek --------------------------------------------------------------
def new_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


# --- feladat-specifikáció és jóváhagyás -----------------------------------
SPEC_FIELDS = ("title", "description", "prompt", "acceptance_criteria", "risk_level",
               "allowed_paths", "base_branch")


def spec_hash(task) -> str:
    """A végrehajtandó feladat kanonikus hash-e. Bármely mező változása érvényteleníti a jóváhagyást."""
    data = {f: getattr(task, f) for f in SPEC_FIELDS}
    data["id"] = task.id
    data["allowed_paths"] = sorted(data["allowed_paths"] or [])
    raw = json.dumps(data, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(raw.encode()).hexdigest()


def _approval_payload(task_id: int, kind: str, s_hash: str, approver_id: int, expires_at: datetime) -> bytes:
    exp = aware(expires_at).astimezone(UTC).replace(microsecond=0).isoformat()
    return f"v1|{task_id}|{kind}|{s_hash}|{approver_id}|{exp}".encode()


def sign_approval(task_id: int, kind: str, s_hash: str, approver_id: int, expires_at: datetime) -> str:
    key = get_settings().approval_signing_key.encode()
    return hmac.new(key, _approval_payload(task_id, kind, s_hash, approver_id, expires_at),
                    hashlib.sha256).hexdigest()


def verify_approval_signature(a) -> bool:
    expected = sign_approval(a.task_id, a.kind, a.spec_hash, a.approver_id, a.expires_at)
    return hmac.compare_digest(expected, a.signature)
