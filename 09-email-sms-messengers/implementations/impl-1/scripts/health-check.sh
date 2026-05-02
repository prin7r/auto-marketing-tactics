#!/usr/bin/env bash
# health-check.sh — Check all impl-1 services health
# Category 09 · Growth Tier · April 2026
set -euo pipefail

IMPL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

PASS=0
FAIL=0
WARN=0

check_ok()   { echo -e "${GREEN}[HEALTH][PASS]${NC} $*"; PASS=$((PASS+1)); }
check_fail() { echo -e "${RED}[HEALTH][FAIL]${NC} $*"; FAIL=$((FAIL+1)); }
check_warn() { echo -e "${YELLOW}[HEALTH][WARN]${NC} $*"; WARN=$((WARN+1)); }

source "${IMPL_DIR}/.env" 2>/dev/null || true

echo ""
echo "=== impl-1 Health Check ==="
echo "$(date -u '+%Y-%m-%d %Human:%M:%S UTC')"
echo ""

# ─── Docker containers ─────────────────────────────────────────────────────
echo "--- Docker Services ---"

check_container() {
  local name="$1"
  local status
  status=$(docker inspect -f '{{.State.Status}}' "$name" 2>/dev/null || echo "not_found")
  if [ "$status" = "running" ]; then
    check_ok "Container $name is running"
  elif [ "$status" = "not_found" ]; then
    check_fail "Container $name not found — run 'bash scripts/setup.sh'"
  else
    check_fail "Container $name status: $status"
  fi
}

check_container "impl1_postgres"
check_container "impl1_redis"
check_container "impl1_n8n"
check_container "impl1_grafana"
check_container "impl1_prometheus"

# ─── HTTP endpoints ────────────────────────────────────────────────────────
echo ""
echo "--- HTTP Endpoints ---"

check_http() {
  local name="$1"
  local url="$2"
  local expected_status="${3:-200}"
  local status
  status=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 5 "$url" 2>/dev/null || echo "error")
  if [ "$status" = "$expected_status" ] || [ "$status" = "302" ] || [ "$status" = "301" ]; then
    check_ok "$name: HTTP $status at $url"
  elif [ "$status" = "401" ]; then
    check_ok "$name: HTTP 401 (auth required, service is up) at $url"
  else
    check_fail "$name: HTTP $status at $url (expected $expected_status)"
  fi
}

check_http "n8n UI"        "http://localhost:5678"
check_http "Grafana UI"    "http://localhost:3000"
check_http "Prometheus"    "http://localhost:9090/-/healthy"

# ─── PostgreSQL connectivity ───────────────────────────────────────────────
echo ""
echo "--- Database ---"

if docker exec impl1_postgres pg_isready -U "${POSTGRES_USER:-impl1}" &>/dev/null 2>&1; then
  check_ok "PostgreSQL is accepting connections"
else
  check_fail "PostgreSQL is not ready"
fi

# Check required tables exist
TABLES_OK=true
for table in contacts sequences messages deliveries suppressions erid_tokens audit_log; do
  result=$(docker exec impl1_postgres psql -U "${POSTGRES_USER:-impl1}" -d "${POSTGRES_DB:-impl1_n8n}" \
    -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_name='$table'" 2>/dev/null | tr -d ' ')
  if [ "$result" = "1" ]; then
    : # table exists
  else
    TABLES_OK=false
    check_fail "Postgres table '$table' missing — run SQL migrations"
  fi
done
[ "$TABLES_OK" = true ] && check_ok "All required Postgres tables exist"

# ─── Redis connectivity ────────────────────────────────────────────────────
echo ""
echo "--- Cache ---"

REDIS_PONG=$(docker exec impl1_redis redis-cli -a "${REDIS_PASSWORD:-changeme}" ping 2>/dev/null || echo "error")
if [ "$REDIS_PONG" = "PONG" ]; then
  check_ok "Redis is responding (PONG)"
else
  check_fail "Redis not responding: $REDIS_PONG"
fi

# ─── Environment variables ─────────────────────────────────────────────────
echo ""
echo "--- API Key Configuration ---"

check_env_set() {
  local key="$1"
  local label="${2:-$1}"
  local value="${!key:-}"
  if [ -z "$value" ] || [[ "$value" == *"CHANGE_ME"* ]]; then
    check_warn "$label not configured (set in .env)"
  else
    check_ok "$label is configured"
  fi
}

check_env_set "ANTHROPIC_API_KEY"     "Anthropic (Claude claude-haiku-4-5 personalization)"
check_env_set "POSTMARK_SERVER_TOKEN" "Postmark (transactional email)"
check_env_set "CUSTOMERIO_API_KEY"    "Customer.io (lifecycle automation)"
check_env_set "UNISENDER_API_KEY"     "Unisender (RU email)"
check_env_set "SMSRU_API_ID"          "SMS.ru (RU SMS)"
check_env_set "TWILIO_ACCOUNT_SID"    "Twilio (global SMS + WhatsApp)"
check_env_set "WAZZUP_API_KEY"        "Wazzup24 (RU WhatsApp/Telegram)"
check_env_set "TELEGRAM_BOT_TOKEN"    "Telegram Bot"
check_env_set "VK_ORD_API_KEY"        "VK ОРД (ERID compliance)"

# ─── Deliverability pre-check ──────────────────────────────────────────────
echo ""
echo "--- Deliverability ---"

APP_DOMAIN="${APP_DOMAIN:-}"
if [ -z "$APP_DOMAIN" ] || [[ "$APP_DOMAIN" == *"yoursite"* ]]; then
  check_warn "APP_DOMAIN not set — skipping DNS/DKIM/DMARC check. Set APP_DOMAIN in .env"
else
  if command -v npx &>/dev/null && [ -f "${IMPL_DIR}/node_modules/.bin/ts-node" ]; then
    GATE_RESULT=$(npx ts-node "${IMPL_DIR}/ai-scripts/deliverability-gate.ts" --domain "${APP_DOMAIN}" 2>&1 | tail -1)
    if echo "$GATE_RESULT" | grep -q "GATE PASSED"; then
      check_ok "Deliverability gate: PASSED for ${APP_DOMAIN}"
    else
      check_warn "Deliverability gate: issues found for ${APP_DOMAIN} — run the full check"
    fi
  else
    check_warn "Deliverability gate: ts-node not installed — run 'bash scripts/setup.sh' first"
  fi
fi

# ─── Summary ───────────────────────────────────────────────────────────────
echo ""
echo "=== Summary ==="
echo -e "${GREEN}PASS: $PASS${NC} | ${RED}FAIL: $FAIL${NC} | ${YELLOW}WARN: $WARN${NC}"
echo ""

if [ "$FAIL" -gt 0 ]; then
  echo -e "${RED}Health check FAILED — $FAIL issue(s) require attention.${NC}"
  exit 1
elif [ "$WARN" -gt 0 ]; then
  echo -e "${YELLOW}Health check PASSED with $WARN warning(s) — configure missing API keys.${NC}"
  exit 0
else
  echo -e "${GREEN}Health check PASSED — all systems operational.${NC}"
  exit 0
fi
