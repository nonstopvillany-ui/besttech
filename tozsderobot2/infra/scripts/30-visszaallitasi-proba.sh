#!/usr/bin/env bash
# Visszaállítási próba: a legutóbbi mentést egy ideiglenes PostgreSQL-konténerbe tölti, és ellenőrzi.
# Az éles adatbázist NEM érinti. Havonta futtatandó; az eredményt rögzítsd hibajegyként/jelentésként.
set -euo pipefail
TMP=$(mktemp -d)
trap 'docker rm -f tr2-restore-test >/dev/null 2>&1 || true; rm -rf -- "$TMP"' EXIT
restic restore latest --tag tr2 --target "$TMP"
DUMP=$(find "$TMP" -name 'tr2-*.dump' | sort | tail -1)
docker run -d --name tr2-restore-test -e POSTGRES_PASSWORD=probe -e POSTGRES_USER=tr2 -e POSTGRES_DB=tr2 postgres:16 >/dev/null
for _ in $(seq 1 30); do docker exec tr2-restore-test pg_isready -U tr2 >/dev/null 2>&1 && break; sleep 2; done
docker cp "$DUMP" tr2-restore-test:/tmp/r.dump
docker exec tr2-restore-test pg_restore -U tr2 -d tr2 /tmp/r.dump
docker exec tr2-restore-test psql -U tr2 -d tr2 -c "SELECT count(*) AS feladatok FROM dev_tasks;" \
  -c "SELECT count(*) AS auditbejegyzesek FROM audit_log;"
echo "Visszaállítási próba SIKERES: $DUMP"
echo "Az auditlánc ellenőrzéséhez: TR_DATABASE_URL=... python -m app.cli verify-audit"
