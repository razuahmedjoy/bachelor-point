#!/usr/bin/env bash
# Nightly database backup, kept for 14 days. Install once on the server:
#   (crontab -l 2>/dev/null; echo "30 3 * * * $HOME/bachelor-point/backup.sh >> $HOME/bachelor-point/backups/backup.log 2>&1") | crontab -
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p backups
set -a; . ./.env; set +a
file="backups/db-$(date +%Y%m%d-%H%M%S).sql.gz"
docker compose -f docker-compose.prod.yml --env-file .env exec -T db \
  pg_dump -U "${POSTGRES_USER:-bachelor}" -d "${POSTGRES_DB:-bachelor_dhaka}" --no-owner | gzip > "$file"
find backups -name 'db-*.sql.gz' -mtime +14 -delete
echo "$(date -Is) saved $file"
