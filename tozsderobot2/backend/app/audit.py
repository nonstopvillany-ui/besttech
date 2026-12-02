"""Hash-láncolt auditnapló. Minden bejegyzés tartalmazza az előző hash-t, így utólagos módosítás kimutatható."""
import hashlib
import json

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from .models import AuditLog, utcnow
from .security import aware

GENESIS = "0" * 64
_AUDIT_LOCK_ID = 7_202_602  # PostgreSQL advisory lock azonosító


def _compute(prev_hash: str, ts, actor, action, entity_type, entity_id, details) -> str:
    raw = json.dumps({
        "prev": prev_hash, "ts": aware(ts).isoformat(), "actor": actor, "action": action,
        "type": entity_type, "id": entity_id, "details": details,
    }, sort_keys=True, ensure_ascii=False, default=str)
    return hashlib.sha256(raw.encode()).hexdigest()


def audit(db: Session, actor: str, action: str, entity_type: str = "", entity_id="",
          details: dict | None = None) -> AuditLog:
    """Bejegyzést fűz a naplóhoz. A hívó felel a commitért (ugyanabban a tranzakcióban, mint a művelet)."""
    if db.get_bind().dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(:k)"), {"k": _AUDIT_LOCK_ID})
    last = db.execute(select(AuditLog).order_by(AuditLog.id.desc()).limit(1)).scalar_one_or_none()
    prev = last.hash if last else GENESIS
    ts = utcnow().replace(microsecond=0)
    details = json.loads(json.dumps(details or {}, default=str))
    entry = AuditLog(ts=ts, actor=actor, action=action, entity_type=entity_type, entity_id=str(entity_id),
                     details=details, prev_hash=prev,
                     hash=_compute(prev, ts, actor, action, entity_type, str(entity_id), details))
    db.add(entry)
    db.flush()
    return entry


def verify_chain(db: Session) -> dict:
    prev = GENESIS
    count = 0
    for e in db.execute(select(AuditLog).order_by(AuditLog.id)).scalars():
        expected = _compute(prev, e.ts, e.actor, e.action, e.entity_type, e.entity_id, e.details)
        if e.prev_hash != prev or e.hash != expected:
            return {"ok": False, "checked": count, "broken_at": e.id}
        prev = e.hash
        count += 1
    return {"ok": True, "checked": count, "broken_at": None}
