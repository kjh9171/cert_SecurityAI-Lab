#!/bin/sh
set -e

echo "[entrypoint] Starting container..."

if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] Applying Prisma schema..."
  # Retry a few times to wait for DB readiness
  i=0
  until npx prisma migrate deploy 2>/dev/null || npx prisma db push --skip-generate; do
    i=$((i+1))
    if [ "$i" -ge 30 ]; then
      echo "[entrypoint] prisma schema apply failed after retries" >&2
      exit 1
    fi
    echo "[entrypoint] DB not ready yet, retrying in 2s... ($i/30)"
    sleep 2
  done
else
  echo "[entrypoint] DATABASE_URL not set, skipping prisma schema apply"
fi

if [ "${RUN_SEEDS:-false}" = "true" ]; then
  echo "[entrypoint] RUN_SEEDS=true (seed scripts must be available in image/runtime context)"
fi

echo "[entrypoint] Launching: $*"
exec "$@"
