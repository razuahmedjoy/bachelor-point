#!/usr/bin/env bash
# Activates one API build on the server. The deploy pipeline uploads
# releases/<id>.tgz (compiled dist/ + production node_modules) and runs:
#   ~/apps/bachelor-point/release.sh <id>
#
# Layout:  ~/apps/bachelor-point/
#            shared/.env        secrets (chmod 600), linked into each release
#            releases/<id>/     one folder per build, the last 5 are kept
#            current -> releases/<id>
#
# Steps: unpack → migrate → ensure the admin account → point `current` at the
# new build → restart under pm2 → wait for /ready. If it doesn't become ready,
# `current` goes back to the previous build. (Keep migrations backward
# compatible: add columns first, drop them a release later.)
set -euo pipefail

ID="${1:?usage: release.sh <release-id>}"
APP="$HOME/apps/bachelor-point"
REL="$APP/releases/$ID"
PORT="$(grep -E '^PORT=' "$APP/shared/.env" | cut -d= -f2 || echo 4200)"

export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh" >/dev/null
NODE="$(ls -1d "$NVM_DIR"/versions/node/v22.*/bin/node | sort -V | tail -1)"

wait_ready() {
  for _ in $(seq 1 30); do
    curl -fs -o /dev/null "http://127.0.0.1:$PORT/ready" && return 0
    sleep 2
  done
  return 1
}

restart() {
  pm2 startOrRestart "$APP/ecosystem.config.cjs" --update-env >/dev/null
}

echo "▸ Unpacking $ID"
if [ -f "$APP/releases/$ID.tgz" ]; then
  rm -rf "$REL" && mkdir -p "$REL"
  tar -xzf "$APP/releases/$ID.tgz" -C "$REL"
  rm -f "$APP/releases/$ID.tgz"
fi
[ -f "$REL/dist/main.js" ] || { echo "✗ $REL has no build"; exit 1; }
ln -sfn "$APP/shared/.env" "$REL/.env"

cd "$REL"
echo "▸ Running migrations"
if ! "$NODE" --env-file=.env node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js > migrate.log 2>&1; then
  grep -vE "^query:" migrate.log | tail -40
  echo "✗ Migrations failed; the running API was not touched"
  exit 1
fi
grep -E "migrations? (are|is|were|was)|No migrations" migrate.log || true

echo "▸ Ensuring the admin account"
"$NODE" --env-file=.env dist/database/seeds/seed.js

PREV="$(readlink "$APP/current" 2>/dev/null || true)"
echo "▸ Switching to $ID"
ln -sfn "$REL" "$APP/current.next" && mv -Tf "$APP/current.next" "$APP/current"
restart

if wait_ready; then
  pm2 save >/dev/null
  echo "✓ Released $ID"
  # Keep the five newest builds
  ls -1dt "$APP"/releases/*/ | tail -n +6 | xargs -r rm -rf
  exit 0
fi

echo "✗ The new API did not become ready. Last logs:"
pm2 logs bachelor-api --lines 60 --nostream || true
if [ -n "$PREV" ] && [ "$PREV" != "$REL" ] && [ -d "$PREV" ]; then
  echo "▸ Rolling back to $(basename "$PREV")"
  ln -sfn "$PREV" "$APP/current.next" && mv -Tf "$APP/current.next" "$APP/current"
  restart
  wait_ready && echo "✓ Rolled back to $(basename "$PREV")" || echo "✗ Rollback also failed: check pm2 logs bachelor-api"
fi
exit 1
