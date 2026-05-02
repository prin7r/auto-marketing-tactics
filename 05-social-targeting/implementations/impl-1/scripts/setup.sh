#!/usr/bin/env bash
# setup.sh — Bootstrap Social Targeting impl-1 stack
# One-command setup: validates .env, starts Docker services, applies DB schema

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

echo "[SETUP] Social Targeting impl-1 — Bootstrap"
echo "[SETUP] Working directory: $IMPL_DIR"

# ── Pre-flight: check dependencies ───────────────────────────────────────────
check_dependency() {
  if ! command -v "$1" &>/dev/null; then
    echo "[SETUP] ERROR: '$1' not found. Please install it first."
    exit 1
  fi
}

check_dependency docker
check_dependency "docker-compose" 2>/dev/null || check_dependency "docker"

DOCKER_COMPOSE="docker compose"
if command -v docker-compose &>/dev/null; then
  DOCKER_COMPOSE="docker-compose"
fi

# ── Validate .env ─────────────────────────────────────────────────────────────
if [ ! -f "$IMPL_DIR/.env" ]; then
  echo "[SETUP] .env not found. Copying from .env.example ..."
  cp "$IMPL_DIR/.env.example" "$IMPL_DIR/.env"
  echo "[SETUP] ⚠  Fill in $IMPL_DIR/.env before proceeding."
  echo "[SETUP] Required fields: POSTGRES_PASSWORD, REDIS_PASSWORD, N8N_PASSWORD, META_ACCESS_TOKEN, VK_SERVICE_KEY"
  exit 1
fi

# Check required secrets are not placeholder values
source "$IMPL_DIR/.env"

REQUIRED_VARS=(
  "POSTGRES_PASSWORD"
  "REDIS_PASSWORD"
  "N8N_PASSWORD"
)

for var in "${REQUIRED_VARS[@]}"; do
  val="${!var:-}"
  if [ -z "$val" ] || [[ "$val" == *"changeme"* ]]; then
    echo "[SETUP] ERROR: $var is not set or still has placeholder value in .env"
    exit 1
  fi
done

echo "[SETUP] .env validation passed"

# ── Create directories ────────────────────────────────────────────────────────
mkdir -p "$IMPL_DIR/n8n-workflows"
mkdir -p "$IMPL_DIR/ai-scripts"
mkdir -p "$IMPL_DIR/scripts"
mkdir -p "$IMPL_DIR/sql"

# ── Start services ────────────────────────────────────────────────────────────
echo "[SETUP] Starting Docker services ..."
cd "$IMPL_DIR"
$DOCKER_COMPOSE up -d --build

# ── Wait for PostgreSQL ───────────────────────────────────────────────────────
echo "[SETUP] Waiting for PostgreSQL to be healthy ..."
MAX_WAIT=60
ELAPSED=0
while ! $DOCKER_COMPOSE exec -T postgres pg_isready -U "${POSTGRES_USER:-cosmos}" -d "${POSTGRES_DB:-social_targeting}" &>/dev/null; do
  if [ "$ELAPSED" -ge "$MAX_WAIT" ]; then
    echo "[SETUP] ERROR: PostgreSQL did not become healthy within ${MAX_WAIT}s"
    exit 1
  fi
  sleep 2
  ELAPSED=$((ELAPSED + 2))
done
echo "[SETUP] PostgreSQL ready"

# ── Apply DB schema ───────────────────────────────────────────────────────────
echo "[SETUP] Applying database schema ..."
$DOCKER_COMPOSE exec -T postgres psql \
  -U "${POSTGRES_USER:-cosmos}" \
  -d "${POSTGRES_DB:-social_targeting}" \
  -f /docker-entrypoint-initdb.d/001-schema.sql \
  2>&1 | grep -v "^$" || true

$DOCKER_COMPOSE exec -T postgres psql \
  -U "${POSTGRES_USER:-cosmos}" \
  -d "${POSTGRES_DB:-social_targeting}" \
  -f /docker-entrypoint-initdb.d/002-views.sql \
  2>&1 | grep -v "^$" || true

echo "[SETUP] Schema applied"

# ── Wait for n8n ─────────────────────────────────────────────────────────────
echo "[SETUP] Waiting for n8n to start ..."
N8N_URL="http://localhost:5678"
MAX_WAIT=120
ELAPSED=0
while ! curl -sf "$N8N_URL/healthz" &>/dev/null; do
  if [ "$ELAPSED" -ge "$MAX_WAIT" ]; then
    echo "[SETUP] WARNING: n8n did not respond within ${MAX_WAIT}s — may still be starting"
    break
  fi
  sleep 3
  ELAPSED=$((ELAPSED + 3))
done
echo "[SETUP] n8n available at $N8N_URL"

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo "[SETUP] ✓ Stack is running"
echo ""
echo "  n8n UI:           http://localhost:5678"
echo "  Grafana:          http://localhost:3000"
echo "  PostgreSQL:       localhost:5432 (db: ${POSTGRES_DB:-social_targeting})"
echo ""
echo "Next steps:"
echo "  1. Import n8n workflows from ./n8n-workflows/*.json"
echo "  2. Configure n8n credentials for Meta API, VK API, PostgreSQL"
echo "  3. Register Shopify webhook pointing to n8n webhook URL"
echo "  4. Run: ./scripts/health-check.sh"
echo ""
echo "ERID compliance:"
echo "  Before any RU ad campaign: POST to n8n webhook /erid-register with creative data"
echo "  Monthly: run ./scripts/erid-batch-register.sh"
