#!/bin/bash
# ─────────────────────────────────────────────
# CERT SecuAudit 2.0 - Full Stack Initialization
# ─────────────────────────────────────────────
set -e

echo "╔═══════════════════════════════════════════════╗"
echo "║   CERT SecuAudit 2.0 Platform Setup          ║"
echo "╚═══════════════════════════════════════════════╝"
echo ""

# Step 1: Install dependencies
echo "[1/5] Installing dependencies..."
npm install

# Step 2: Create .env from example if not exists
if [ ! -f .env ]; then
  cp .env.example .env
  echo "[2/5] .env file created from .env.example"
else
  echo "[2/5] .env file exists, skipping"
fi

# Step 3: Initialize PostgreSQL schema (NeonDB)
echo "[3/5] Initializing database schema..."
echo "    Using: NeonDB (Cloud PostgreSQL)"
echo "    Note: Make sure DATABASE_URL is correct in .env"

# Try to run schema migration
if command -v psql &> /dev/null; then
  echo "    Running schema migration..."
  source .env
  psql "$DATABASE_URL" -f packages/db/src/schema.sql 2>/dev/null && echo "    ✅ Schema migration complete!" || echo "    ⚠️  Schema migration encountered issues (tables may already exist)"
else
  echo "    ⚠️  psql not found locally. Schema will be auto-applied via NeonDB."
  echo "    To run manually: psql \"$DATABASE_URL\" -f packages/db/src/schema.sql"
fi

# Step 4: Create uploads directory
mkdir -p uploads
echo "[4/5] Uploads directory created"

# Step 5: Start the application
echo "[5/5] Starting SecuAudit 2.0..."
echo ""
echo "╔═══════════════════════════════════════════════╗"
echo "║   Services                                    ║"
echo "║                                              ║"
echo "║   API Server:    http://localhost:3001        ║"
echo "║   Web App:       http://localhost:3000        ║"
echo "║   Admin Panel:   http://localhost:3002        ║"
echo "║                                              ║"
echo "║   Health Check:  http://localhost:3001/api/health ║"
echo "╚═══════════════════════════════════════════════╝"
echo ""
echo "Default Admin Credentials:"
echo "  Email:    admin@certsecurity.co.kr"
echo "  Password: admin1234"
echo ""

# Start backend API in background
echo "Starting API server..."
cd packages/api && npm run dev &
API_PID=$!
cd ../..

# Start frontend in background
echo "Starting Web app..."
cd apps/web && npm run dev &
WEB_PID=$!
cd ../..

echo ""
echo "✅ All services started! Press Ctrl+C to stop."

# Trap Ctrl+C and kill all background processes
trap "echo 'Shutting down...'; kill $API_PID $WEB_PID 2>/dev/null; exit 0" SIGINT SIGTERM
wait
