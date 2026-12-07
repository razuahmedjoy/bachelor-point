#!/usr/bin/env bash
# Nightly database backup, kept for 14 days in ~/apps/bachelor-point/backups.
#   (crontab -l 2>/dev/null; echo "30 3 * * * $HOME/apps/bachelor-point/backup.sh >> $HOME/apps/bachelor-point/backups/backup.log 2>&1") | crontab -
set -euo pipefail
APP="$HOME/apps/bachelor-point"
mkdir -p "$APP/backups"
URL="$(grep -E '^DATABASE_URL=' "$APP/shared/.env" | cut -d= -f2-)"
file="$APP/backups/db-$(date +%Y%m%d-%H%M%S).sql.gz"
pg_dump --no-owner "$URL" | gzip > "$file"
find "$APP/backups" -name 'db-*.sql.gz' -mtime +14 -delete
echo "$(date -Is) saved $file"
