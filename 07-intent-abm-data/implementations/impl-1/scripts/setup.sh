#!/usr/bin/env bash
# setup.sh — Full ABM pipeline setup: Docker + DB + credential check
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "==================================================================="
echo "  Intent ABM Pipeline — Setup"
echo "  Variant 8: Cognism + Apollo Enrichment-First (Mid-Market)"
echo "==================================================================="

# ── 1. Check .env ──────────────────────────────────────────────────────────
if [[ ! -f "$ROOT_DIR/.env" ]]; then
  echo "ERROR: .env not found. Copy .env.example first:"
  echo "  cp .env.example .env && nano .env"
  exit 1
fi

# shellcheck disable=SC1091
source "$ROOT_DIR/.env"

echo ""
echo "Step 1: Checking required environment variables..."
REQUIRED_VARS=(
  ANTHROPIC_API_KEY
  OPENAI_API_KEY
  COGNISM_API_KEY
  APOLLO_API_KEY
  CLEARBIT_API_KEY
  HUBSPOT_ACCESS_TOKEN
  SLACK_BOT_TOKEN
  N8N_BASIC_AUTH_PASSWORD
  N8N_ENCRYPTION_KEY
  POSTGRES_PASSWORD
)

MISSING=0
for var in "${REQUIRED_VARS[@]}"; do
  if [[ -z "${!var:-}" || "${!var}" == *"REPLACE_ME"* ]]; then
    echo "  MISSING: $var"
    MISSING=$((MISSING + 1))
  else
    echo "  OK: $var"
  fi
done

OPTIONAL_VARS=(SIXSENSE_API_KEY BOMBORA_API_KEY LEADFEEDER_API_KEY OUTREACH_ACCESS_TOKEN SENDOSO_API_KEY LINKEDIN_ACCESS_TOKEN)
echo ""
echo "Optional variables (skipping if empty):"
for var in "${OPTIONAL_VARS[@]}"; do
  if [[ -z "${!var:-}" || "${!var}" == *"REPLACE_ME"* ]]; then
    echo "  SKIP: $var (not configured)"
  else
    echo "  OK: $var"
  fi
done

if [[ $MISSING -gt 0 ]]; then
  echo ""
  echo "ERROR: $MISSING required variables missing. Fill in .env and re-run."
  exit 1
fi

# ── 2. Check Docker ────────────────────────────────────────────────────────
echo ""
echo "Step 2: Checking Docker..."
if ! command -v docker &>/dev/null; then
  echo "ERROR: Docker not found. Install from https://docs.docker.com/get-docker/"
  exit 1
fi

DOCKER_VERSION=$(docker --version)
echo "  OK: $DOCKER_VERSION"

# ── 3. Start containers ────────────────────────────────────────────────────
echo ""
echo "Step 3: Starting containers (n8n + postgres + redis)..."
cd "$ROOT_DIR"
docker compose up -d n8n postgres redis

echo "  Waiting for Postgres to be healthy..."
MAX_WAIT=60
WAITED=0
while ! docker exec abm-postgres pg_isready -U postgres -d abmdb &>/dev/null; do
  sleep 2
  WAITED=$((WAITED + 2))
  if [[ $WAITED -ge $MAX_WAIT ]]; then
    echo "ERROR: Postgres did not become healthy in ${MAX_WAIT}s"
    docker logs abm-postgres --tail=20
    exit 1
  fi
done
echo "  OK: Postgres healthy"

echo "  Waiting for n8n to be healthy..."
WAITED=0
while ! curl -sf http://localhost:5678/healthz &>/dev/null; do
  sleep 3
  WAITED=$((WAITED + 3))
  if [[ $WAITED -ge 90 ]]; then
    echo "ERROR: n8n did not start in 90s"
    docker logs abm-n8n --tail=20
    exit 1
  fi
done
echo "  OK: n8n healthy"

# ── 4. Initialize DB ───────────────────────────────────────────────────────
echo ""
echo "Step 4: Initializing database schema..."
docker exec -i abm-postgres psql -U postgres -d abmdb < "$ROOT_DIR/sql/001-schema.sql"
echo "  OK: Schema applied"
docker exec -i abm-postgres psql -U postgres -d abmdb < "$ROOT_DIR/sql/002-views.sql"
echo "  OK: Views applied"

# ── 5. Print access URLs ───────────────────────────────────────────────────
echo ""
echo "==================================================================="
echo "  Setup complete!"
echo ""
echo "  Services:"
echo "    n8n:      http://localhost:5678  (user: admin)"
echo "    Postgres: localhost:5432 (db: abmdb, user: postgres)"
echo "    Redis:    localhost:6379"
echo ""
echo "  Next steps:"
echo "    1. Open n8n → import workflows from n8n-workflows/"
echo "    2. Run ICP embedding init:"
echo "       deno run --allow-env --allow-net ai-scripts/icp-embedder.ts --init"
echo "    3. Import Metabase (optional):"
echo "       docker compose --profile bi up -d metabase"
echo "    4. Manually trigger Workflow 1 in n8n to test intent pull"
echo "==================================================================="
