#!/usr/bin/env bash
# setup.sh — First-time setup for AI Content Factory
# Run once: ./scripts/setup.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

echo "═══════════════════════════════════════════════════"
echo "  AI Content Factory — Setup"
echo "═══════════════════════════════════════════════════"

# ─── 0. Prerequisites check ──────────────────────────────────────────────────

echo ""
echo "[1/6] Checking prerequisites..."

MISSING=0

if ! command -v docker &>/dev/null; then
  echo "  ERROR: docker not found. Install Docker Desktop: https://docs.docker.com/get-docker/"
  MISSING=1
fi

if ! command -v docker compose &>/dev/null && ! docker compose version &>/dev/null 2>&1; then
  echo "  ERROR: docker compose not found. Upgrade Docker Desktop to include Compose v2."
  MISSING=1
fi

if [[ $MISSING -eq 1 ]]; then
  echo "  Install missing prerequisites and re-run setup."
  exit 1
fi

echo "  Docker: $(docker --version | head -1)"
echo "  Docker Compose: $(docker compose version | head -1)"

# ─── 1. .env check ───────────────────────────────────────────────────────────

echo ""
echo "[2/6] Checking .env file..."

if [[ ! -f "$ROOT_DIR/.env" ]]; then
  echo "  .env not found — copying .env.example..."
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  echo ""
  echo "  ⚠ IMPORTANT: Edit $ROOT_DIR/.env and fill in your API keys before continuing."
  echo "  Required minimum: ANTHROPIC_API_KEY, POSTGRES_PASSWORD, REDIS_PASSWORD,"
  echo "  N8N_BASIC_AUTH_PASSWORD, N8N_ENCRYPTION_KEY, GHOST_DB_PASSWORD, MYSQL_ROOT_PASSWORD"
  echo ""
  read -r -p "  Press Enter to continue after editing .env (or Ctrl+C to abort)..."
fi

# Validate critical keys
source "$ROOT_DIR/.env" 2>/dev/null || true

CRITICAL_MISSING=0

check_var() {
  local varname="$1"
  local value="${!varname:-}"
  if [[ -z "$value" || "$value" == "change_me"* || "$value" == "generate"* || "$value" == "sk-ant-api03-..." || "$value" == "sk-proj-..." ]]; then
    echo "  MISSING/PLACEHOLDER: $varname"
    CRITICAL_MISSING=1
  fi
}

check_var ANTHROPIC_API_KEY
check_var POSTGRES_PASSWORD
check_var REDIS_PASSWORD
check_var N8N_BASIC_AUTH_PASSWORD
check_var N8N_ENCRYPTION_KEY
check_var GHOST_DB_PASSWORD
check_var MYSQL_ROOT_PASSWORD

if [[ $CRITICAL_MISSING -eq 1 ]]; then
  echo ""
  echo "  Fill in the above variables in .env and re-run."
  exit 1
fi

echo "  .env looks good."

# ─── 2. Generate encryption keys if needed ────────────────────────────────────

echo ""
echo "[3/6] Infrastructure startup..."

cd "$ROOT_DIR"

# Pull images first (can take a few minutes)
echo "  Pulling Docker images..."
docker compose pull 2>&1 | grep -E "Pull|pulled|up to date|image" || true

# Start services
echo "  Starting services (n8n + postgres + redis + ghost + grafana)..."
docker compose up -d

# ─── 3. Wait for health ────────────────────────────────────────────────────────

echo ""
echo "[4/6] Waiting for services to be healthy..."

wait_for() {
  local service="$1"
  local max_wait="${2:-120}"
  local elapsed=0

  echo -n "  Waiting for $service"
  while [[ $elapsed -lt $max_wait ]]; do
    local status
    status=$(docker compose ps "$service" --format json 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('Health','unknown'))" 2>/dev/null || echo "unknown")
    if [[ "$status" == "healthy" ]]; then
      echo " ✓"
      return 0
    fi
    echo -n "."
    sleep 3
    elapsed=$((elapsed + 3))
  done
  echo " TIMEOUT (check: docker compose ps $service)"
  return 1
}

wait_for postgres 60
wait_for redis 30
wait_for ghost-mysql 60
wait_for ghost 120
wait_for n8n 90
wait_for grafana 60

# ─── 4. Database initialization ──────────────────────────────────────────────

echo ""
echo "[5/6] Verifying database schema..."

source "$ROOT_DIR/.env" 2>/dev/null || true

# SQL files are auto-run by docker-entrypoint-initdb.d — verify tables exist
TABLE_CHECK=$(docker compose exec -T postgres psql \
  -U "${POSTGRES_USER:-content}" \
  -d "${POSTGRES_DB:-contentdb}" \
  -c "\dt" 2>&1) || true

if echo "$TABLE_CHECK" | grep -q "briefs"; then
  echo "  Database schema: OK (tables present)"
else
  echo "  Running schema manually..."
  docker compose exec -T postgres psql \
    -U "${POSTGRES_USER:-content}" \
    -d "${POSTGRES_DB:-contentdb}" \
    -f /dev/stdin < "$ROOT_DIR/sql/001-schema.sql" 2>&1 | tail -5
  docker compose exec -T postgres psql \
    -U "${POSTGRES_USER:-content}" \
    -d "${POSTGRES_DB:-contentdb}" \
    -f /dev/stdin < "$ROOT_DIR/sql/002-views.sql" 2>&1 | tail -5
fi

# ─── 5. Summary ────────────────────────────────────────────────────────────────

echo ""
echo "[6/6] Setup complete!"
echo ""
echo "═══════════════════════════════════════════════════"
echo "  Services running:"
echo "  n8n:     http://localhost:5678"
echo "  Ghost:   http://localhost:2368"
echo "  Grafana: http://localhost:3000"
echo ""
echo "  Next steps:"
echo "  1. Open n8n at http://localhost:5678"
echo "     Import workflows from n8n-workflows/*.json"
echo "  2. Configure Ghost at http://localhost:2368/ghost"
echo "     Set up Admin API integration for webhooks"
echo "  3. Run health check: ./scripts/health-check.sh"
echo "═══════════════════════════════════════════════════"
