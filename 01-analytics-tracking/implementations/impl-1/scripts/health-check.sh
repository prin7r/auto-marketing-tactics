#!/usr/bin/env bash
# =============================================================================
# scripts/health-check.sh — Hit each service /health endpoint and report status
# Usage: ./scripts/health-check.sh [--json]
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

JSON_OUTPUT=false
[[ "${1:-}" == "--json" ]] && JSON_OUTPUT=true

# Load env
if [ -f "${ROOT_DIR}/.env" ]; then
  set -a
  # shellcheck source=../.env
  source "${ROOT_DIR}/.env"
  set +a
fi

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

N8N_HOST="${N8N_HOST:-localhost}"
N8N_PORT="${N8N_PORT:-5678}"
GRAFANA_PORT=3000
CH_HTTP_PORT=8123
PG_USER="${POSTGRES_USER:-analytics}"
REDIS_PASS="${REDIS_PASSWORD:-}"

declare -A RESULTS=()
OVERALL_OK=true

check_http() {
  local name="$1"
  local url="$2"
  local expected_code="${3:-200}"
  local http_code
  http_code=$(curl -so /dev/null -w "%{http_code}" --connect-timeout 5 --max-time 10 "${url}" 2>/dev/null || echo "000")
  if [ "${http_code}" -eq "${expected_code}" ] 2>/dev/null; then
    RESULTS["${name}"]="ok"
    if ! ${JSON_OUTPUT}; then
      echo -e "${GREEN}✓${NC} ${name}: HTTP ${http_code} @ ${url}"
    fi
  else
    RESULTS["${name}"]="fail (HTTP ${http_code})"
    OVERALL_OK=false
    if ! ${JSON_OUTPUT}; then
      echo -e "${RED}✗${NC} ${name}: HTTP ${http_code} @ ${url}"
    fi
  fi
}

check_cmd() {
  local name="$1"
  shift
  if "$@" &>/dev/null; then
    RESULTS["${name}"]="ok"
    if ! ${JSON_OUTPUT}; then
      echo -e "${GREEN}✓${NC} ${name}: OK"
    fi
  else
    RESULTS["${name}"]="fail"
    OVERALL_OK=false
    if ! ${JSON_OUTPUT}; then
      echo -e "${RED}✗${NC} ${name}: FAILED"
    fi
  fi
}

check_ch_query() {
  local name="$1"
  local query="$2"
  local result
  result=$(curl -sf \
    -u "${CLICKHOUSE_USER:-analytics}:${CLICKHOUSE_PASSWORD:-}" \
    "http://localhost:${CH_HTTP_PORT}/?query=$(python3 -c "import urllib.parse; print(urllib.parse.quote('${query}'))" 2>/dev/null || echo "${query}")" \
    2>/dev/null || echo "error")
  if [[ "${result}" != "error" && "${result}" != "" ]]; then
    RESULTS["${name}"]="ok (${result})"
    if ! ${JSON_OUTPUT}; then
      echo -e "${GREEN}✓${NC} ${name}: ${result}"
    fi
  else
    RESULTS["${name}"]="fail"
    OVERALL_OK=false
    if ! ${JSON_OUTPUT}; then
      echo -e "${RED}✗${NC} ${name}: FAILED"
    fi
  fi
}

echo -e "\n${YELLOW}=== Analytics Pipeline Health Check ===${NC}"
echo "Timestamp: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo ""

# n8n
check_http "n8n" "http://localhost:${N8N_PORT}/healthz"

# ClickHouse HTTP
check_http "clickhouse_http" "http://localhost:${CH_HTTP_PORT}/ping"

# ClickHouse DB query
check_ch_query "clickhouse_events_table" "SELECT count() FROM ${CLICKHOUSE_DB:-analytics}.events FORMAT TabSeparated"

# PostgreSQL
check_cmd "postgres" docker exec analytics-postgres pg_isready -U "${PG_USER}"

# Redis
if [ -n "${REDIS_PASS}" ]; then
  check_cmd "redis" docker exec analytics-redis redis-cli -a "${REDIS_PASS}" ping
else
  check_cmd "redis" docker exec analytics-redis redis-cli ping
fi

# Grafana
check_http "grafana" "http://localhost:${GRAFANA_PORT}/api/health"

# n8n workflows active
check_http "n8n_workflows" "http://${N8N_BASIC_AUTH_USER:-admin}:${N8N_BASIC_AUTH_PASSWORD:-}@localhost:${N8N_PORT}/api/v1/workflows" 200

echo ""

# External APIs (connectivity check only)
echo -e "${YELLOW}--- External API Reachability ---${NC}"
check_http "ga4_mp_endpoint" "https://www.google-analytics.com/mp/collect" 400  # 400 = reachable, needs params
check_http "ym_endpoint" "https://mc.yandex.ru/watch/1" 0 || true  # YM returns various codes
check_http "anthropic_api" "https://api.anthropic.com" 301  # redirect = reachable

echo ""

# ClickHouse row counts
echo -e "${YELLOW}--- Data Volume ---${NC}"
CH_BASE="http://localhost:${CH_HTTP_PORT}/"
for table in events sessions conversions; do
  cnt=$(curl -sf \
    -u "${CLICKHOUSE_USER:-analytics}:${CLICKHOUSE_PASSWORD:-}" \
    "${CH_BASE}?query=SELECT+count()+FROM+${CLICKHOUSE_DB:-analytics}.${table}+FORMAT+TabSeparated" \
    2>/dev/null || echo "?")
  echo -e "  ${table}: ${cnt} rows"
done

echo ""

# Summary
if ${JSON_OUTPUT}; then
  echo "{"
  echo "  \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\","
  echo "  \"overall\": \"$( ${OVERALL_OK} && echo ok || echo fail )\","
  echo "  \"services\": {"
  first=true
  for key in "${!RESULTS[@]}"; do
    ${first} || echo ","
    echo -n "    \"${key}\": \"${RESULTS[$key]}\""
    first=false
  done
  echo ""
  echo "  }"
  echo "}"
else
  if ${OVERALL_OK}; then
    echo -e "${GREEN}=== All checks passed ===${NC}"
  else
    echo -e "${RED}=== Some checks FAILED — investigate above ${NC}"
    exit 1
  fi
fi
