"""Jóváhagyási határok és útvonal-szabályok (a 18/8. nyitott döntés technikai kerete).

A szabályzat a tulajdonos által szerkeszthető (settings_kv: "approval_policy"), de a beépített
minimum-szabályokat (PROTECTED_RULES) nem lehet gyengíteni.
"""
import fnmatch

from sqlalchemy.orm import Session

from .models import KeyValue, RiskLevel

RISK_ORDER = [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH, RiskLevel.CRITICAL]

# Útvonal-minták → minimális kockázati szint. Ha egy feladat engedélyezett útvonalai vagy
# a ténylegesen módosított fájlok ilyen mintára illeszkednek, a feladat kockázata legalább ennyi.
PROTECTED_RULES: list[tuple[str, str]] = [
    ("docs/**", RiskLevel.LOW),
    ("**/tests/**", RiskLevel.LOW),
    ("backend/alembic/**", RiskLevel.HIGH),
    ("backend/app/ml/**", RiskLevel.HIGH),
    ("backend/app/market_data/**", RiskLevel.HIGH),
    ("backend/app/risk/**", RiskLevel.CRITICAL),
    ("backend/app/trading/**", RiskLevel.CRITICAL),
    ("backend/app/security.py", RiskLevel.CRITICAL),
    ("backend/app/policy.py", RiskLevel.CRITICAL),
    ("backend/app/audit.py", RiskLevel.CRITICAL),
    ("backend/app/executor/**", RiskLevel.CRITICAL),
    ("infra/**", RiskLevel.CRITICAL),
    ("docker-compose*.yml", RiskLevel.CRITICAL),
    (".github/**", RiskLevel.CRITICAL),
]

# Ezekhez az AI-fejlesztő semmilyen jóváhagyással sem nyúlhat automatikusan.
FORBIDDEN_PATHS = [
    ".env", "**/.env", "**/*.pem", "**/*.key", "**/secrets/**", "infra/secrets/**",
]

DEFAULT_POLICY = {
    # Mely kockázati szinteken indítható Claude Code-futás tulajdonosi jóváhagyás után.
    # A "critical" szint soha nem automatizálható (lásd normalize_policy).
    "auto_execute_levels": ["low", "medium", "high"],
    # Egy feladatra futtatható Claude Code-próbálkozások maximális száma.
    "max_attempts": 2,
    # Havi Claude Code-futáskeret (darab).
    "monthly_run_limit": 200,
    # Mindig külön élesítési jóváhagyás kell (nem kapcsolható ki).
    "require_deploy_approval": True,
}


def rank(level: str) -> int:
    return RISK_ORDER.index(RiskLevel(level))


def max_level(*levels: str) -> str:
    return max(levels, key=rank)


def normalize_policy(p: dict) -> dict:
    out = {**DEFAULT_POLICY, **(p or {})}
    levels = [lvl for lvl in out.get("auto_execute_levels", []) if lvl in ("low", "medium", "high")]
    out["auto_execute_levels"] = sorted(set(levels), key=rank)
    out["max_attempts"] = max(1, min(int(out.get("max_attempts", 2)), 5))
    out["monthly_run_limit"] = max(0, int(out.get("monthly_run_limit", 200)))
    out["require_deploy_approval"] = True
    return out


def get_policy(db: Session) -> dict:
    kv = db.get(KeyValue, "approval_policy")
    return normalize_policy(kv.value if kv else {})


def set_policy(db: Session, p: dict) -> dict:
    p = normalize_policy(p)
    kv = db.get(KeyValue, "approval_policy")
    if kv:
        kv.value = p
    else:
        db.add(KeyValue(key="approval_policy", value=p))
    return p


def _match(path: str, pattern: str) -> bool:
    while path.startswith("./"):
        path = path[2:]
    path = path.lstrip("/")
    if fnmatch.fnmatch(path, pattern):
        return True
    # "**/x/**" minta illeszkedjen gyökérszinten is ("x/...")
    return bool(pattern.startswith("**/") and fnmatch.fnmatch(path, pattern[3:]))


def path_min_risk(path: str) -> str:
    level = RiskLevel.LOW
    matched = False
    for pattern, lvl in PROTECTED_RULES:
        if _match(path, pattern):
            matched = True
            level = max_level(level, lvl)
    return level if matched else RiskLevel.MEDIUM


def required_risk(declared: str, paths: list[str]) -> str:
    """A feladat tényleges kockázati szintje: a megadott és az útvonalakból számolt maximuma.

    Üres útvonallista = bárhová írhat → legalább 'high'.
    """
    level = declared
    if not paths:
        level = max_level(level, RiskLevel.HIGH)
    for p in paths:
        level = max_level(level, path_min_risk(p))
    return level


def is_forbidden(path: str) -> bool:
    return any(_match(path, pat) for pat in FORBIDDEN_PATHS)


def check_changed_files(changed: list[str], allowed: list[str], approved_level: str) -> list[str]:
    """A futás után ellenőrzi a módosított fájlokat. Szabálysértések listáját adja vissza."""
    violations = []
    for f in changed:
        if is_forbidden(f):
            violations.append(f"Tiltott fájl módosítva: {f}")
            continue
        if allowed and not any(_match(f, a) or f.startswith(a.rstrip("*").rstrip("/") + "/") or f == a
                               for a in allowed):
            violations.append(f"Az engedélyezett útvonalakon kívüli fájl: {f}")
        need = path_min_risk(f)
        if rank(need) > rank(approved_level):
            violations.append(f"A(z) {f} módosítása '{need}' szintű jóváhagyást igényel "
                              f"(jóváhagyva: '{approved_level}')")
    return violations
