#!/bin/sh
set -e

echo "[entrypoint] Starting container..."

if [ -n "$DATABASE_URL" ]; then
  echo "[entrypoint] Applying Prisma schema (db push)..."
  # Retry a few times to wait for DB readiness
  i=0
  until npx prisma db push --skip-generate; do
    i=$((i+1))
    if [ "$i" -ge 30 ]; then
      echo "[entrypoint] prisma db push failed after retries" >&2
      exit 1
    fi
    echo "[entrypoint] DB not ready yet, retrying in 2s... ($i/30)"
    sleep 2
  done
else
  echo "[entrypoint] DATABASE_URL not set, skipping prisma db push"
fi

if [ "${RUN_SEEDS:-false}" = "true" ]; then
  echo "[entrypoint] RUN_SEEDS=true (seed scripts must be available in image/runtime context)"
fi

echo "[entrypoint] Launching: $*"
exec "$@"
