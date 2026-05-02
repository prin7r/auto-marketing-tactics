#!/usr/bin/env bash
# =============================================================================
# health-check.sh — Affiliate stack health check; exits 0 if healthy, 1 if not
# Usage: ./scripts/health-check.sh [--json] [--quiet]
# Output: JSON report to stdout; human summary to stderr
# =============================================================================
set -euo pipefail

_on_error() {
  local exit_code=$?
  echo '{"status":"error","message":"health-check script itself failed","exit_code":'"${exit_code}"'}' >&1
  exit 1
}
trap '_on_error' ERR

# ---------------------------------------------------------------------------
# Args
# ---------------------------------------------------------------------------
JSON_OUTPUT=false
QUIET=false
for arg in "$@"; do
  [[ "${arg}" == "--json"  ]] && JSON_OUTPUT=true
  [[ "${arg}" == "--quiet" ]] && QUIET=true
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "${SCRIPT_DIR}")"
ENV_FILE="${ROOT_DIR}/.env"

log() { [[ "${QUIET}" == "false" ]] && echo "[HEALTH] $*" >&2 || true; }

# ---------------------------------------------------------------------------
# Load env (best-effort — don't abort if missing)
# ---------------------------------------------------------------------------
if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-affiliate}"
POSTGRES_DB="${POSTGRES_DB:-affiliate_db}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-changeme}"
N8N_HOST="${N8N_HOST:-localhost}"
N8N_PORT="${N8N_PORT:-5678}"
N8N_PROTOCOL="${N8N_PROTOCOL:-http}"
N8N_BASIC_AUTH_USER="${N8N_BASIC_AUTH_USER:-admin}"
N8N_BASIC_AUTH_PASSWORD="${N8N_BASIC_AUTH_PASSWORD:-changeme}"
GRAFANA_ADMIN_USER="${GRAFANA_ADMIN_USER:-admin}"
GRAFANA_ADMIN_PASSWORD="${GRAFANA_ADMIN_PASSWORD:-changeme}"

OVERALL_HEALTHY=true
REPORT_ITEMS=()

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
check_container() {
  local name="$1"
  local status
  status=$(docker inspect --format='{{.State.Status}}' "${name}" 2>/dev/null || echo "not_found")
  local health
  health=$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}n/a{{end}}' "${name}" 2>/dev/null || echo "unknown")
  local ok_flag="true"
  if [[ "${status}" != "running" ]]; then
    ok_flag="false"
    OVERALL_HEALTHY=false
  fi
  REPORT_ITEMS+=("{\"check\":\"container:${name}\",\"status\":\"${status}\",\"health\":\"${health}\",\"ok\":${ok_flag}}")
  log "Container ${name}: status=${status} health=${health}"
}

check_http() {
  local label="$1"
  local url="$2"
  local extra_curl_args=("${@:3}")
  local http_code
  http_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 8 "${extra_curl_args[@]}" "${url}" 2>/dev/null || echo "000")
  local ok_flag="false"
  local note=""
  if (( http_code >= 200 && http_code < 400 )); then
    ok_flag="true"
  elif (( http_code == 401 )); then
    # 401 means service is up but auth is needed — still healthy
    ok_flag="true"
    note="auth_required"
  else
    OVERALL_HEALTHY=false
    note="http_${http_code}"
  fi
  local item="{\"check\":\"http:${label}\",\"url\":\"${url}\",\"http_code\":${http_code},\"ok\":${ok_flag}"
  [[ -n "${note}" ]] && item+=",\"note\":\"${note}\""
  item+="}"
  REPORT_ITEMS+=("${item}")
  log "HTTP ${label}: ${http_code}"
}

check_pg_table() {
  local table="$1"
  local count
  count=$(PGPASSWORD="${POSTGRES_PASSWORD}" psql \
    "postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:5432/${POSTGRES_DB}" \
    -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public' AND table_name='${table}';" \
    2>/dev/null | tr -d ' \n' || echo "0")
  local ok_flag="false"
  [[ "${count}" == "1" ]] && ok_flag="true" || OVERALL_HEALTHY=false
  REPORT_ITEMS+=("{\"check\":\"pg_table:${table}\",\"exists\":${ok_flag},\"ok\":${ok_flag}}")
  log "PG table ${table}: exists=${ok_flag}"
}

check_n8n_workflows() {
  local n8n_url="${N8N_PROTOCOL}://${N8N_HOST}:${N8N_PORT}"
  local auth_header
  auth_header="$(printf '%s:%s' "${N8N_BASIC_AUTH_USER}" "${N8N_BASIC_AUTH_PASSWORD}" | base64)"
  local response http_code active_count
  response=$(curl -s -w "\n%{http_code}" \
    -H "Authorization: Basic ${auth_header}" \
    "${n8n_url}/api/v1/workflows?active=true&limit=50" \
    --max-time 10 2>/dev/null || echo '{}
000')
  http_code=$(echo "${response}" | tail -1)
  local body
  body=$(echo "${response}" | head -n -1)
  active_count=$(echo "${body}" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('data',[])))" 2>/dev/null || echo "0")
  local ok_flag="false"
  (( http_code >= 200 && http_code < 400 )) && ok_flag="true" || OVERALL_HEALTHY=false
  REPORT_ITEMS+=("{\"check\":\"n8n_active_workflows\",\"count\":${active_count},\"http_code\":${http_code},\"ok\":${ok_flag}}")
  log "n8n active workflows: ${active_count} (HTTP ${http_code})"
}

# ---------------------------------------------------------------------------
# Run checks
# ---------------------------------------------------------------------------
STARTED_AT=$(date -u '+%Y-%m-%dT%H:%M:%SZ')

log "=== Affiliate Stack Health Check ==="

# Container status
check_container "affiliate_postgres"
check_container "affiliate_redis"
check_container "affiliate_n8n"
check_container "affiliate_grafana"
check_container "affiliate_portal"

# HTTP endpoints
check_http "n8n_healthz" \
  "${N8N_PROTOCOL}://${N8N_HOST}:${N8N_PORT}/healthz" \
  -u "${N8N_BASIC_AUTH_USER}:${N8N_BASIC_AUTH_PASSWORD}"

check_http "grafana_api" \
  "http://localhost:3001/api/health" \
  -u "${GRAFANA_ADMIN_USER}:${GRAFANA_ADMIN_PASSWORD}"

check_http "partner_portal" "http://localhost:3000/health"

# Redis ping via docker exec
REDIS_PONG=$(docker exec affiliate_redis redis-cli ping 2>/dev/null || echo "FAIL")
REDIS_OK="false"
[[ "${REDIS_PONG}" == "PONG" ]] && REDIS_OK="true" || OVERALL_HEALTHY=false
REPORT_ITEMS+=("{\"check\":\"redis_ping\",\"response\":\"${REDIS_PONG}\",\"ok\":${REDIS_OK}}")
log "Redis ping: ${REDIS_PONG}"

# Postgres tables
for tbl in partners clicks conversions commissions payouts fraud_flags audit_log; do
  check_pg_table "${tbl}"
done

# n8n workflow count
check_n8n_workflows

# ---------------------------------------------------------------------------
# Build final JSON
# ---------------------------------------------------------------------------
FINISHED_AT=$(date -u '+%Y-%m-%dT%H:%M:%SZ')
OVERALL_STATUS=$( [[ "${OVERALL_HEALTHY}" == "true" ]] && echo "healthy" || echo "degraded" )

ITEMS_JSON=$(printf '%s\n' "${REPORT_ITEMS[@]}" | paste -sd ',' -)

REPORT="{
  \"status\": \"${OVERALL_STATUS}\",
  \"started_at\": \"${STARTED_AT}\",
  \"finished_at\": \"${FINISHED_AT}\",
  \"checks\": [${ITEMS_JSON}]
}"

if [[ "${JSON_OUTPUT}" == "true" ]] || [[ "${QUIET}" == "false" ]]; then
  echo "${REPORT}"
fi

log ""
log "Overall: ${OVERALL_STATUS}"

[[ "${OVERALL_HEALTHY}" == "true" ]] && exit 0 || exit 1
