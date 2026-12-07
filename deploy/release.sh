#!/usr/bin/env bash
# Rolls out one API image on the server. Run by the deploy pipeline over SSH:
#   ./release.sh ghcr.io/razuahmedjoy/bachelor-point-api:sha-abc1234
# Steps: pull → migrate → ensure the admin account → swap the API → wait until
# /ready answers. If the new API doesn't become ready, the previous image is
# restored. (Write migrations so the previous release still runs on the new
# schema: add columns first, drop them a release later.)
set -euo pipefail

NEW_IMAGE="${1:?usage: release.sh <image>}"
cd "$(dirname "$0")"
COMPOSE=(docker compose -f docker-compose.prod.yml --env-file .env)

[ -f .env ] || { echo "Missing $(pwd)/.env (copy .env.example and fill it in)"; exit 1; }
PREV_IMAGE="$(grep -E '^API_IMAGE=' .env | cut -d= -f2- || true)"

set_image() {
  if grep -qE '^API_IMAGE=' .env; then sed -i "s|^API_IMAGE=.*|API_IMAGE=$1|" .env; else echo "API_IMAGE=$1" >> .env; fi
}

wait_ready() {
  for _ in $(seq 1 30); do
    if "${COMPOSE[@]}" exec -T api node -e "fetch('http://127.0.0.1:4000/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))" 2>/dev/null; then
      return 0
    fi
    sleep 2
  done
  return 1
}

# Every compose call below uses the new image (the env var wins over .env).
export API_IMAGE="$NEW_IMAGE"

echo "▸ Pulling $NEW_IMAGE"
[ "${SKIP_PULL:-0}" = 1 ] || "${COMPOSE[@]}" pull api

echo "▸ Starting database, Redis and proxy"
"${COMPOSE[@]}" up -d --wait db redis
"${COMPOSE[@]}" up -d caddy

echo "▸ Running migrations"
"${COMPOSE[@]}" run --rm --no-deps api \
  node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js

echo "▸ Ensuring the admin account"
"${COMPOSE[@]}" run --rm --no-deps api node dist/database/seeds/seed.js

echo "▸ Switching the API to the new image"
set_image "$NEW_IMAGE"
"${COMPOSE[@]}" up -d --no-deps api

if wait_ready; then
  echo "✓ Released $NEW_IMAGE"
  docker image prune -f --filter "until=168h" >/dev/null || true
  exit 0
fi

echo "✗ The new API did not become ready. Last logs:"
"${COMPOSE[@]}" logs --tail 80 api || true
if [ -n "$PREV_IMAGE" ] && [ "$PREV_IMAGE" != "$NEW_IMAGE" ]; then
  echo "▸ Rolling back to $PREV_IMAGE"
  set_image "$PREV_IMAGE"
  export API_IMAGE="$PREV_IMAGE"
  "${COMPOSE[@]}" up -d --no-deps api
  wait_ready && echo "✓ Rolled back to $PREV_IMAGE" || echo "✗ Rollback also failed: check the server"
fi
exit 1
