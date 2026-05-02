#!/usr/bin/env bash
# health-check.sh
# Verifies that all services are running and API credentials are functional.
# Safe to run at any time — read-only checks only, no mutations.

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_DIR/.env"

# ─── Colors ───────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

PASS=0
WARN=0
FAIL=0

ok()   { echo -e "${GREEN}[PASS]${NC} $*"; PASS=$((PASS + 1)); }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; WARN=$((WARN + 1)); }
fail() { echo -e "${RED}[FAIL]${NC} $*"; FAIL=$((FAIL + 1)); }

# Load .env
if [[ -f "$ENV_FILE" ]]; then
  set -a
  source "$ENV_FILE"
  set +a
else
  fail ".env not found — run setup.sh first"
  exit 1
fi

echo ""
echo "================================================="
echo "  PPC Dual-Stack Health Check"
echo "  $(date)"
echo "================================================="
echo ""

# ─── 1. Docker containers ────────────────────────────────────────────────────
echo "--- Docker Services ---"
cd "$PROJECT_DIR"

for SERVICE in n8n postgres redis grafana; do
  STATUS=$(docker compose ps --status running "$SERVICE" 2>/dev/null | grep -c "$SERVICE" || true)
  if [[ "$STATUS" -ge 1 ]]; then
    ok "Docker: $SERVICE is running"
  else
    fail "Docker: $SERVICE is NOT running (run: docker compose up -d $SERVICE)"
  fi
done

# ─── 2. n8n HTTP health ───────────────────────────────────────────────────────
echo ""
echo "--- n8n ---"
N8N_URL="http://localhost:${N8N_PORT:-5678}"
if curl -sf "$N8N_URL/healthz" &>/dev/null; then
  ok "n8n HTTP: $N8N_URL/healthz responds OK"
else
  fail "n8n HTTP: $N8N_URL/healthz not responding"
fi

# ─── 3. PostgreSQL connectivity ───────────────────────────────────────────────
echo ""
echo "--- PostgreSQL ---"
PG_CONTAINER=$(docker compose ps -q postgres 2>/dev/null || echo "")
if [[ -n "$PG_CONTAINER" ]]; then
  if docker exec "$PG_CONTAINER" pg_isready -U "${POSTGRES_USER:-postgres}" &>/dev/null; then
    ok "PostgreSQL: accepting connections"
    # Check schema tables exist
    TABLE_COUNT=$(docker exec "$PG_CONTAINER" psql -U "${POSTGRES_USER:-postgres}" -d "${POSTGRES_DB:-ppcdb}" -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null || echo "0")
    if [[ "$TABLE_COUNT" -gt 0 ]]; then
      ok "PostgreSQL: schema loaded ($TABLE_COUNT tables)"
    else
      warn "PostgreSQL: no tables found — schema may not have been applied"
    fi
  else
    fail "PostgreSQL: not ready"
  fi
else
  fail "PostgreSQL container not found"
fi

# ─── 4. Grafana ───────────────────────────────────────────────────────────────
echo ""
echo "--- Grafana ---"
if curl -sf "http://localhost:3000/api/health" &>/dev/null; then
  ok "Grafana: http://localhost:3000 responds OK"
else
  warn "Grafana: not responding (may still be starting)"
fi

# ─── 5. Google Ads API auth ───────────────────────────────────────────────────
echo ""
echo "--- Google Ads API ---"
if [[ -z "${GOOGLE_ADS_DEVELOPER_TOKEN:-}" || "${GOOGLE_ADS_DEVELOPER_TOKEN}" == *REPLACE* ]]; then
  warn "Google Ads: GOOGLE_ADS_DEVELOPER_TOKEN not set"
else
  # Test token refresh
  TOKEN_RESP=$(curl -s -X POST https://oauth2.googleapis.com/token \
    -d "client_id=${GOOGLE_ADS_CLIENT_ID}&client_secret=${GOOGLE_ADS_CLIENT_SECRET}&refresh_token=${GOOGLE_ADS_REFRESH_TOKEN}&grant_type=refresh_token" \
    2>/dev/null || echo "{}")
  ACCESS_TOKEN=$(echo "$TOKEN_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('access_token',''))" 2>/dev/null || echo "")
  if [[ -n "$ACCESS_TOKEN" && "$ACCESS_TOKEN" != "None" ]]; then
    ok "Google Ads: OAuth token refresh successful"
    # Quick API call to verify customer access
    API_RESP=$(curl -s -o /dev/null -w "%{http_code}" \
      -H "Authorization: Bearer $ACCESS_TOKEN" \
      -H "developer-token: ${GOOGLE_ADS_DEVELOPER_TOKEN}" \
      -H "Content-Type: application/json" \
      -X POST "https://googleads.googleapis.com/v16/customers/${GOOGLE_ADS_CUSTOMER_ID}/googleAds:search" \
      -d '{"query":"SELECT customer.id FROM customer LIMIT 1"}' 2>/dev/null || echo "000")
    if [[ "$API_RESP" == "200" ]]; then
      ok "Google Ads: API v16 accessible for customer ${GOOGLE_ADS_CUSTOMER_ID}"
    elif [[ "$API_RESP" == "403" ]]; then
      warn "Google Ads: API returned 403 — check developer token approval status"
    else
      warn "Google Ads: API returned HTTP $API_RESP — verify credentials"
    fi
  else
    ERROR=$(echo "$TOKEN_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('error_description','unknown'))" 2>/dev/null || echo "unknown")
    fail "Google Ads: OAuth token refresh failed — $ERROR"
  fi
fi

# ─── 6. Яндекс.Директ API auth ───────────────────────────────────────────────
echo ""
echo "--- Яндекс.Директ API ---"
if [[ -z "${YANDEX_DIRECT_TOKEN:-}" || "${YANDEX_DIRECT_TOKEN}" == *REPLACE* ]]; then
  warn "Яндекс.Директ: YANDEX_DIRECT_TOKEN not set"
else
  YD_RESP=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${YANDEX_DIRECT_TOKEN}" \
    -H "Client-Login: ${YANDEX_DIRECT_LOGIN:-}" \
    -H "Content-Type: application/json; charset=utf-8" \
    -X POST "https://api.direct.yandex.com/json/v5/campaigns" \
    -d '{"method":"get","params":{"SelectionCriteria":{},"FieldNames":["Id","Name"],"Page":{"Limit":1}}}' \
    2>/dev/null || echo "000")
  if [[ "$YD_RESP" == "200" ]]; then
    ok "Яндекс.Директ: API v5 accessible"
  elif [[ "$YD_RESP" == "401" ]]; then
    fail "Яндекс.Директ: API returned 401 — token expired or invalid"
  else
    warn "Яндекс.Директ: API returned HTTP $YD_RESP"
  fi
fi

# ─── 7. Anthropic API ────────────────────────────────────────────────────────
echo ""
echo "--- Anthropic API ---"
if [[ -z "${ANTHROPIC_API_KEY:-}" || "${ANTHROPIC_API_KEY}" == *REPLACE* ]]; then
  warn "Anthropic: ANTHROPIC_API_KEY not set"
else
  ANTHROPIC_RESP=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "x-api-key: ${ANTHROPIC_API_KEY}" \
    -H "anthropic-version: 2023-06-01" \
    -H "content-type: application/json" \
    -X POST "https://api.anthropic.com/v1/messages" \
    -d '{"model":"claude-haiku-4-5","messages":[{"role":"user","content":"ping"}],"max_tokens":5}' \
    2>/dev/null || echo "000")
  if [[ "$ANTHROPIC_RESP" == "200" ]]; then
    ok "Anthropic: API accessible (claude-haiku-4-5)"
  elif [[ "$ANTHROPIC_RESP" == "401" ]]; then
    fail "Anthropic: invalid API key"
  else
    warn "Anthropic: HTTP $ANTHROPIC_RESP — verify key"
  fi
fi

# ─── Summary ─────────────────────────────────────────────────────────────────
echo ""
echo "================================================="
echo "  Results: ${GREEN}${PASS} passed${NC} | ${YELLOW}${WARN} warnings${NC} | ${RED}${FAIL} failed${NC}"
echo "================================================="
echo ""

if [[ $FAIL -gt 0 ]]; then
  exit 1
fi
exit 0
