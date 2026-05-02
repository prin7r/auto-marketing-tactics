#!/usr/bin/env bash
# =============================================================================
# health-check.sh — Container + DB + workflow health reporter
# Usage: bash scripts/health-check.sh [--json]
# Exit: 0 = all green, 1 = one or more checks failed
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_DIR/.env"

trap 'echo "[health-check][FATAL] Script failed on line $LINENO." >&2' ERR

# ── Args ──────────────────────────────────────────────────────────────────────
OUTPUT_JSON=false
for arg in "$@"; do
  [[ "$arg" == "--json" ]] && OUTPUT_JSON=true
done

# ── Load env (optional — fallback to defaults) ────────────────────────────────
if [[ -f "$ENV_FILE" ]]; then
  set -a; source "$ENV_FILE"; set +a
fi
POSTGRES_USER="${POSTGRES_USER:-reputation}"
POSTGRES_DB="${POSTGRES_DB:-reputationdb}"
REDIS_PASSWORD="${REDIS_PASSWORD:-}"
N8N_BASIC_AUTH_USER="${N8N_BASIC_AUTH_USER:-admin}"
N8N_BASIC_AUTH_PASSWORD="${N8N_BASIC_AUTH_PASSWORD:-}"

# ── Result accumulator ────────────────────────────────────────────────────────
declare -A RESULTS
OVERALL=0

record() {
  local key="$1" status="$2" detail="${3:-}"
  RESULTS["$key"]="${status}|${detail}"
  [[ "$status" != "ok" ]] && OVERALL=1
}

# ── 1. Container health ───────────────────────────────────────────────────────
check_container() {
  local name="$1"
  local state
  state=$(docker inspect --format='{{.State.Health.Status}}' "$name" 2>/dev/null || echo "missing")
  case "$state" in
    healthy)   record "container.$name" "ok" "healthy" ;;
    missing)   record "container.$name" "fail" "not found" ;;
    *)         record "container.$name" "warn" "$state" ;;
  esac
}

check_container "reputation-n8n"
check_container "reputation-postgres"
check_container "reputation-redis"
check_container "reputation-grafana"

# Playwright has no healthcheck — just check running
PW_STATE=$(docker inspect --format='{{.State.Status}}' "reputation-playwright" 2>/dev/null || echo "missing")
if [[ "$PW_STATE" == "running" ]]; then
  record "container.reputation-playwright" "ok" "running (no healthcheck)"
else
  record "container.reputation-playwright" "warn" "$PW_STATE"
fi

# ── 2. HTTP endpoint checks ───────────────────────────────────────────────────
check_http() {
  local key="$1" url="$2"; shift 2
  local curl_args=(-sf -o /dev/null -w "%{http_code}" --max-time 8 "$@")
  local code
  code=$(curl "${curl_args[@]}" "$url" 2>/dev/null || echo "000")
  if [[ "$code" =~ ^(200|204)$ ]]; then
    record "$key" "ok" "HTTP $code"
  else
    record "$key" "fail" "HTTP $code"
  fi
}

check_http "endpoint.n8n.healthz" "http://localhost:5678/healthz" \
  -u "${N8N_BASIC_AUTH_USER}:${N8N_BASIC_AUTH_PASSWORD}"
check_http "endpoint.grafana.health" "http://localhost:3000/api/health"
check_http "endpoint.playwright" "http://localhost:3001" \
  --request POST --data '{"url":"about:blank"}' --header "Content-Type: application/json" || true
# Playwright returns 500 for about:blank — check it is reachable at all
PW_REACHABLE=$(curl -sf -o /dev/null -w "%{http_code}" --max-time 5 \
  -X POST -d '{"url":"about:blank"}' -H "Content-Type: application/json" \
  "http://localhost:3001" 2>/dev/null || echo "000")
if [[ "$PW_REACHABLE" =~ ^(200|429|500)$ ]]; then
  record "endpoint.playwright" "ok" "reachable (HTTP $PW_REACHABLE)"
else
  record "endpoint.playwright" "fail" "unreachable (HTTP $PW_REACHABLE)"
fi

# ── 3. PostgreSQL table checks ────────────────────────────────────────────────
PSQL_EXEC="docker exec reputation-postgres psql -U ${POSTGRES_USER} -d ${POSTGRES_DB} -tAc"
REQUIRED_TABLES=(reviews responses customers case_studies tickets audit_log)
for tbl in "${REQUIRED_TABLES[@]}"; do
  EXISTS=$($PSQL_EXEC "SELECT COUNT(*) FROM information_schema.tables WHERE table_name='${tbl}';" \
    2>/dev/null || echo "0")
  if [[ "$EXISTS" == "1" ]]; then
    ROWCOUNT=$($PSQL_EXEC "SELECT COUNT(*) FROM ${tbl};" 2>/dev/null || echo "?")
    record "postgres.table.${tbl}" "ok" "${ROWCOUNT} rows"
  else
    record "postgres.table.${tbl}" "fail" "table missing"
  fi
done

# Check required views
REQUIRED_VIEWS=(v_nps_sentiment_by_product v_response_sla v_case_study_pipeline v_negative_review_spike v_review_by_geo_source)
for v in "${REQUIRED_VIEWS[@]}"; do
  VEXISTS=$($PSQL_EXEC "SELECT COUNT(*) FROM information_schema.views WHERE table_name='${v}';" \
    2>/dev/null || echo "0")
  # also check materialized views
  MVEXISTS=$($PSQL_EXEC "SELECT COUNT(*) FROM pg_matviews WHERE matviewname='${v}';" \
    2>/dev/null || echo "0")
  if [[ "$VEXISTS" == "1" || "$MVEXISTS" == "1" ]]; then
    record "postgres.view.${v}" "ok" "exists"
  else
    record "postgres.view.${v}" "fail" "missing"
  fi
done

# ── 4. Redis ping ─────────────────────────────────────────────────────────────
REDIS_PING=$(docker exec reputation-redis redis-cli -a "${REDIS_PASSWORD}" ping 2>/dev/null | tr -d '[:space:]' || echo "FAIL")
if [[ "$REDIS_PING" == "PONG" ]]; then
  record "redis.ping" "ok" "PONG"
else
  record "redis.ping" "fail" "$REDIS_PING"
fi

# ── 5. n8n active workflows ───────────────────────────────────────────────────
if [[ -n "${N8N_BASIC_AUTH_PASSWORD:-}" ]]; then
  WF_RESPONSE=$(curl -sf --max-time 8 \
    -u "${N8N_BASIC_AUTH_USER}:${N8N_BASIC_AUTH_PASSWORD}" \
    "http://localhost:5678/api/v1/workflows?active=true&limit=100" 2>/dev/null || echo "{}")
  ACTIVE_COUNT=$(echo "$WF_RESPONSE" | grep -o '"active":true' | wc -l | tr -d ' ')
  if [[ "$ACTIVE_COUNT" -ge 1 ]]; then
    record "n8n.active_workflows" "ok" "${ACTIVE_COUNT} active"
  else
    record "n8n.active_workflows" "warn" "0 active workflows (import + activate in UI)"
  fi
else
  record "n8n.active_workflows" "warn" "N8N_BASIC_AUTH_PASSWORD not set — skipping"
fi

# ── Output ────────────────────────────────────────────────────────────────────
if [[ "$OUTPUT_JSON" == "true" ]]; then
  # Build JSON output
  echo "{"
  echo "  \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\","
  echo "  \"overall\": \"$([ $OVERALL -eq 0 ] && echo ok || echo fail)\","
  echo "  \"checks\": {"
  FIRST=true
  for key in "${!RESULTS[@]}"; do
    IFS='|' read -r status detail <<< "${RESULTS[$key]}"
    [[ "$FIRST" == "true" ]] || echo ","
    printf '    "%s": {"status": "%s", "detail": "%s"}' "$key" "$status" "$detail"
    FIRST=false
  done
  echo ""
  echo "  }"
  echo "}"
else
  # Human-readable
  echo ""
  echo "══════════════════════════════════════════════════════"
  echo "  Reputation Hub — Health Check  $(date -u '+%Y-%m-%d %H:%M UTC')"
  echo "══════════════════════════════════════════════════════"
  for key in $(echo "${!RESULTS[@]}" | tr ' ' '\n' | sort); do
    IFS='|' read -r status detail <<< "${RESULTS[$key]}"
    case "$status" in
      ok)   icon="✓" color="\033[0;32m" ;;
      warn) icon="!" color="\033[1;33m" ;;
      *)    icon="✗" color="\033[0;31m" ;;
    esac
    printf "${color}  [%s] %-48s %s\033[0m\n" "$icon" "$key" "$detail"
  done
  echo "══════════════════════════════════════════════════════"
  if [[ $OVERALL -eq 0 ]]; then
    echo -e "\033[0;32m  All checks passed.\033[0m"
  else
    echo -e "\033[0;31m  One or more checks failed.\033[0m"
  fi
  echo ""
fi

exit $OVERALL
