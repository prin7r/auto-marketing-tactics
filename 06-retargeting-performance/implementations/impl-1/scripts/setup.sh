#!/usr/bin/env bash
# =============================================================================
# Retargeting Performance Pipeline — Full Setup Script
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
log()  { echo -e "${GREEN}[SETUP]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC}  $1"; }
err()  { echo -e "${RED}[ERROR]${NC} $1"; exit 1; }

# ─── Prerequisites check ─────────────────────────────────────────────────────
log "Checking prerequisites..."
command -v docker >/dev/null 2>&1 || err "docker is required but not installed"
command -v docker-compose >/dev/null 2>&1 || command -v docker >/dev/null 2>&1 || err "docker compose is required"

# ─── Environment file ────────────────────────────────────────────────────────
if [[ ! -f "$IMPL_DIR/.env" ]]; then
  if [[ -f "$IMPL_DIR/.env.example" ]]; then
    cp "$IMPL_DIR/.env.example" "$IMPL_DIR/.env"
    warn ".env not found — copied from .env.example. Edit it before proceeding."
    warn "Run: nano $IMPL_DIR/.env"
    exit 1
  else
    err ".env.example not found"
  fi
fi

# Source env for validation
set -a; source "$IMPL_DIR/.env"; set +a

# Validate critical variables
REQUIRED_VARS=(
  POSTGRES_PASSWORD N8N_BASIC_AUTH_PASSWORD N8N_ENCRYPTION_KEY
  SHOPIFY_STORE_DOMAIN SHOPIFY_ACCESS_TOKEN
  META_ACCESS_TOKEN META_PIXEL_ID
  GOOGLE_ADS_DEVELOPER_TOKEN GOOGLE_MERCHANT_ID
  YANDEX_DIRECT_TOKEN
  ADMITAD_CLIENT_ID ADMITAD_CLIENT_SECRET
  CLICKHOUSE_PASSWORD
)
MISSING=()
for var in "${REQUIRED_VARS[@]}"; do
  val="${!var:-}"
  if [[ -z "$val" || "$val" == *"REPLACE_ME"* ]]; then
    MISSING+=("$var")
  fi
done
if [[ ${#MISSING[@]} -gt 0 ]]; then
  warn "Missing or placeholder values in .env:"
  for v in "${MISSING[@]}"; do
    echo "  - $v"
  done
  warn "Fill in .env before continuing. Some services may fail to start."
fi

# ─── Start infrastructure ────────────────────────────────────────────────────
log "Starting Docker services..."
cd "$IMPL_DIR"
docker compose pull --quiet 2>/dev/null || true
docker compose up -d --remove-orphans

# ─── Wait for PostgreSQL ──────────────────────────────────────────────────────
log "Waiting for PostgreSQL to be healthy..."
RETRIES=30
while [[ $RETRIES -gt 0 ]]; do
  if docker exec retargeting-postgres pg_isready -U postgres -q 2>/dev/null; then
    log "PostgreSQL ready."
    break
  fi
  RETRIES=$((RETRIES - 1))
  sleep 2
done
[[ $RETRIES -eq 0 ]] && err "PostgreSQL did not become ready in time"

# ─── Wait for ClickHouse ──────────────────────────────────────────────────────
log "Waiting for ClickHouse to be healthy..."
RETRIES=30
while [[ $RETRIES -gt 0 ]]; do
  if docker exec retargeting-clickhouse clickhouse-client --query "SELECT 1" >/dev/null 2>&1; then
    log "ClickHouse ready."
    break
  fi
  RETRIES=$((RETRIES - 1))
  sleep 2
done
[[ $RETRIES -eq 0 ]] && warn "ClickHouse did not become ready — check logs: docker logs retargeting-clickhouse"

# ─── Initialize PostgreSQL schema ────────────────────────────────────────────
log "Running PostgreSQL schema migrations..."
docker exec -i retargeting-postgres psql -U postgres -d retargetdb < "$IMPL_DIR/sql/001-schema.sql" && \
  log "Schema applied." || warn "Schema may already exist or had errors — check manually"

docker exec -i retargeting-postgres psql -U postgres -d retargetdb < "$IMPL_DIR/sql/002-views.sql" && \
  log "Views applied." || warn "Views may already exist"

# ─── Initialize ClickHouse schema ────────────────────────────────────────────
log "Applying ClickHouse schema..."
CH_SCHEMA=$(awk '/^-- CLICKHOUSE START/,/^-- CLICKHOUSE END/' "$IMPL_DIR/sql/001-schema.sql" | grep -v '^--')
if [[ -n "$CH_SCHEMA" ]]; then
  echo "$CH_SCHEMA" | docker exec -i retargeting-clickhouse clickhouse-client --multiline && \
    log "ClickHouse schema applied." || warn "ClickHouse schema may already exist"
else
  warn "No ClickHouse schema block found in 001-schema.sql"
fi

# ─── Wait for n8n ────────────────────────────────────────────────────────────
log "Waiting for n8n to be accessible..."
N8N_URL="${WEBHOOK_URL:-http://localhost:5678}"
RETRIES=20
while [[ $RETRIES -gt 0 ]]; do
  if curl -s -f "${N8N_URL}/healthz" >/dev/null 2>&1; then
    log "n8n ready at $N8N_URL"
    break
  fi
  RETRIES=$((RETRIES - 1))
  sleep 3
done
[[ $RETRIES -eq 0 ]] && warn "n8n not responding — check docker logs retargeting-n8n"

# ─── Final status ────────────────────────────────────────────────────────────
echo ""
log "========================================================="
log " Setup complete!"
log "========================================================="
log " n8n:        ${WEBHOOK_URL:-http://localhost:5678}"
log " Grafana:    ${GRAFANA_ROOT_URL:-http://localhost:3000}"
log " Postgres:   localhost:5432 (db: retargetdb)"
log " ClickHouse: localhost:8123"
log " Tracker:    http://localhost:8090"
echo ""
log "Next steps:"
log "  1. Open n8n and import workflows from n8n-workflows/"
log "  2. Configure Shopify webhooks (see README.md)"
log "  3. Set up Admitad postback URL (see README.md)"
log "  4. Run health check: ./scripts/health-check.sh"
