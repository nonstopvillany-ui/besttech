#!/usr/bin/env bash
# Napi mentés: PostgreSQL-dump + konfiguráció → titkosított restic-tároló a szervertől KÜLÖN helyen.
# Szükséges környezeti változók (pl. /etc/tozsderobot2/backup.env, 600-as jogosultsággal):
#   RESTIC_REPOSITORY (pl. sftp:backup@nas:/tr2 vagy s3:...), RESTIC_PASSWORD_FILE
# Cron: 30 2 * * * root /opt/tozsderobot2/infra/scripts/20-mentes.sh >> /var/log/tr2-backup.log 2>&1
set -euo pipefail
cd "$(dirname "$0")/../.."
STAMP=$(date +%F-%H%M)
TMP=$(mktemp -d)
trap 'rm -rf -- "$TMP"' EXIT
docker compose exec -T db pg_dump -U tr2 -Fc tr2 > "$TMP/tr2-$STAMP.dump"
docker compose exec -T db pg_dump -U tr2 -Fc litellm > "$TMP/litellm-$STAMP.dump"
cp docker-compose.yml .env infra/litellm/config.yaml "$TMP/"
restic backup --tag tr2 "$TMP"
restic forget --tag tr2 --keep-daily 14 --keep-weekly 8 --keep-monthly 12 --prune
echo "$(date -Is) mentés kész: $STAMP"
