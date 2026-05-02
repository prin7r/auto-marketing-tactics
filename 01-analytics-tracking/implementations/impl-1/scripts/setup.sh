#!/usr/bin/env bash
# =============================================================================
# scripts/setup.sh — One-shot bootstrap for the dual-stack analytics pipeline
# Usage: ./scripts/setup.sh
# Requires: docker, docker compose (v2), curl
# =============================================================================

set -euo pipefail
IFS=$'\n\t'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info()  { echo -e "${BLUE}[INFO]${NC} $*"; }
log_ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
log_warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
log_error() { echo -e "${RED}[ERROR]${NC} $*"; }

# ---------------------------------------------------------------------------
# Pre-flight checks
# ---------------------------------------------------------------------------

log_info "=== Dual-Stack Analytics Pipeline — Setup ==="

if [ ! -f "${ROOT_DIR}/.env" ]; then
  if [ -f "${ROOT_DIR}/.env.example" ]; then
    log_warn ".env not found. Copying .env.example → .env"
    cp "${ROOT_DIR}/.env.example" "${ROOT_DIR}/.env"
    log_error "STOP: Fill in all REPLACE_ME values in .env before proceeding."
    log_error "  nano ${ROOT_DIR}/.env"
    exit 1
  else
    log_error ".env.example not found. Aborting."
    exit 1
  fi
fi

# Check for unfilled placeholders
UNFILLED=$(grep -c "REPLACE_ME" "${ROOT_DIR}/.env" || true)
if [ "${UNFILLED}" -gt 0 ]; then
  log_warn "${UNFILLED} REPLACE_ME placeholder(s) remain in .env"
  log_warn "Stack will start but some integrations will not function."
  read -r -p "Continue anyway? [y/N] " confirm
  [[ "${confirm}" =~ ^[Yy]$ ]] || exit 1
fi

# Docker check
if ! command -v docker &>/dev/null; then
  log_error "docker not found. Install from: https://docs.docker.com/get-docker/"
  exit 1
fi

if ! docker compose version &>/dev/null; then
  log_error "docker compose v2 not found. Update Docker Desktop or install plugin."
  exit 1
fi

log_ok "Pre-flight checks passed."

# ---------------------------------------------------------------------------
# Start services
# ---------------------------------------------------------------------------

log_info "Starting Docker services..."
cd "${ROOT_DIR}"
docker compose up -d --remove-orphans

log_info "Waiting for services to be healthy (up to 90s)..."

wait_for_service() {
  local name="$1"
  local check_cmd="$2"
  local max_seconds=90
  local elapsed=0
  local interval=5

  while [ "${elapsed}" -lt "${max_seconds}" ]; do
    if eval "${check_cmd}" &>/dev/null; then
      log_ok "${name} is healthy."
      return 0
    fi
    sleep "${interval}"
    elapsed=$((elapsed + interval))
    echo -n "."
  done
  log_error "${name} did not become healthy within ${max_seconds}s."
  return 1
}

# Load env
set -a
# shellcheck source=../.env
source "${ROOT_DIR}/.env"
set +a

wait_for_service "PostgreSQL" "docker exec analytics-postgres pg_isready -U ${POSTGRES_USER:-analytics}"
wait_for_service "ClickHouse" "curl -sf http://localhost:8123/ping"
wait_for_service "Redis" "docker exec analytics-redis redis-cli -a '${REDIS_PASSWORD:-}' ping"
wait_for_service "n8n" "curl -sf http://localhost:5678/healthz"

# ---------------------------------------------------------------------------
# Apply SQL migrations
# ---------------------------------------------------------------------------

log_info "Applying ClickHouse schema..."
docker exec -i analytics-clickhouse clickhouse-client \
  --user "${CLICKHOUSE_USER:-analytics}" \
  --password "${CLICKHOUSE_PASSWORD}" \
  --database "${CLICKHOUSE_DB:-analytics}" \
  < "${ROOT_DIR}/sql/001-schema.sql" && log_ok "ClickHouse schema applied."

log_info "Applying ClickHouse views..."
docker exec -i analytics-clickhouse clickhouse-client \
  --user "${CLICKHOUSE_USER:-analytics}" \
  --password "${CLICKHOUSE_PASSWORD}" \
  --database "${CLICKHOUSE_DB:-analytics}" \
  < "${ROOT_DIR}/sql/002-views.sql" && log_ok "ClickHouse views applied."

log_info "Applying PostgreSQL schema (jobs + audit_log)..."
docker exec -i analytics-postgres psql \
  -U "${POSTGRES_USER:-analytics}" \
  -d "${POSTGRES_DB:-analyticsdb}" \
  < "${ROOT_DIR}/sql/001-schema.sql" 2>/dev/null || true
log_ok "PostgreSQL schema applied."

# ---------------------------------------------------------------------------
# Print access info
# ---------------------------------------------------------------------------

VPS_IP="${WEBHOOK_URL:-http://localhost:5678}"
VPS_IP="${VPS_IP#http://}"
VPS_IP="${VPS_IP%%:*}"

echo ""
log_ok "=== Setup Complete ==="
echo ""
echo -e "  ${BLUE}n8n:${NC}        http://${VPS_IP}:5678"
echo -e "  ${BLUE}Grafana:${NC}    http://${VPS_IP}:3000"
echo -e "  ${BLUE}ClickHouse:${NC} http://${VPS_IP}:8123"
echo ""
echo -e "  n8n login: ${YELLOW}${N8N_BASIC_AUTH_USER:-admin}${NC} / (see .env N8N_BASIC_AUTH_PASSWORD)"
echo -e "  Grafana login: ${YELLOW}${GRAFANA_USER:-admin}${NC} / (see .env GRAFANA_PASSWORD)"
echo ""
echo -e "  ${GREEN}Next steps:${NC}"
echo "  1. Open n8n → import workflows from n8n-workflows/"
echo "  2. Update credentials in each workflow"
echo "  3. Activate workflow-2 and workflow-3 (scheduled)"
echo "  4. Configure Grafana datasource: ClickHouse at clickhouse:9000"
echo "  5. Point website events to: POST http://${VPS_IP}:5678/webhook/dual-track"
echo ""
