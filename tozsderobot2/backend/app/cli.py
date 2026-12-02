"""Parancssori eszközök. Használat:
  python -m app.cli init-db
  python -m app.cli create-owner <felhasználónév>
  python -m app.cli verify-audit
  python -m app.cli gen-keys
"""
import base64
import getpass
import os
import secrets
import sys

from sqlalchemy import select

from .audit import audit, verify_chain
from .db import Base, SessionLocal, get_engine
from .models import Role, User
from .security import hash_password, password_problems


def init_db() -> None:
    Base.metadata.create_all(get_engine())
    print("Adatbázis-táblák létrehozva (élesben használd az Alembic-migrációt: alembic upgrade head).")


def create_owner(username: str) -> None:
    db = SessionLocal()
    if db.execute(select(User).where(User.role == Role.OWNER)).first():
        sys.exit("Már létezik tulajdonosi fiók. Egy rendszerben egy tulajdonos van.")
    pw = os.environ.get("TR_OWNER_PASSWORD") or getpass.getpass("Jelszó: ")
    if problems := password_problems(pw):
        sys.exit(" ".join(problems))
    db.add(User(username=username, display_name=username, role=Role.OWNER, password_hash=hash_password(pw)))
    audit(db, "cli", "user.create_owner", "user", username)
    db.commit()
    print(f"Tulajdonos létrehozva: {username}. Az első bejelentkezéskor kötelező az MFA beállítása.")


def gen_keys() -> None:
    print("TR_SECRET_KEY=" + secrets.token_urlsafe(48))
    print("TR_APPROVAL_SIGNING_KEY=" + secrets.token_urlsafe(48))
    print("TR_FERNET_KEY=" + base64.urlsafe_b64encode(secrets.token_bytes(32)).decode())


def main(argv: list[str]) -> None:
    if not argv:
        sys.exit(__doc__)
    cmd = argv[0]
    if cmd == "init-db":
        init_db()
    elif cmd == "create-owner" and len(argv) == 2:
        create_owner(argv[1])
    elif cmd == "verify-audit":
        print(verify_chain(SessionLocal()))
    elif cmd == "gen-keys":
        gen_keys()
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main(sys.argv[1:])
