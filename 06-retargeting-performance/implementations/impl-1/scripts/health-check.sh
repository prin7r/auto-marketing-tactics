#!/usr/bin/env bash
# =============================================================================
# Retargeting Performance Pipeline — Health Check Script
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
ok()    { echo -e "${GREEN}[OK]${NC}     $1"; }
fail()  { echo -e "${RED}[FAIL]${NC}   $1"; FAILURES=$((FAILURES+1)); }
warn()  { echo -e "${YELLOW}[WARN]${NC}   $1"; }
info()  { echo -e "${BLUE}[INFO]${NC}   $1"; }

FAILURES=0

[[ -f "$IMPL_DIR/.env" ]] && { set -a; source "$IMPL_DIR/.env"; set +a; }

echo ""
echo "======================================================================"
echo "  Retargeting Performance — Health Check"
echo "  $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo "======================================================================"
echo ""

# ─── Docker containers ────────────────────────────────────────────────────────
echo "--- Docker Containers ---"
CONTAINERS=(retargeting-n8n retargeting-postgres retargeting-redis retargeting-clickhouse retargeting-grafana)
for c in "${CONTAINERS[@]}"; do
  STATUS=$(docker inspect --format='{{.State.Status}}' "$c" 2>/dev/null || echo "not_found")
  if [[ "$STATUS" == "running" ]]; then
    ok "$c: running"
  else
    fail "$c: $STATUS"
  fi
done
echo ""

# ─── PostgreSQL ───────────────────────────────────────────────────────────────
echo "--- PostgreSQL ---"
if docker exec retargeting-postgres pg_isready -U postgres -q 2>/dev/null; then
  ok "PostgreSQL: accepting connections"
  # Check tables exist
  TABLE_COUNT=$(docker exec retargeting-postgres psql -U postgres -d retargetdb -tAq \
    -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null || echo "0")
  info "Tables in public schema: $TABLE_COUNT"
  # Recent postbacks count
  PB_COUNT=$(docker exec retargeting-postgres psql -U postgres -d retargetdb -tAq \
    -c "SELECT COUNT(*) FROM postbacks WHERE received_at > NOW() - INTERVAL '24 hours'" 2>/dev/null || echo "N/A")
  info "Postbacks (last 24h): $PB_COUNT"
  # Recent conversions
  CV_COUNT=$(docker exec retargeting-postgres psql -U postgres -d retargetdb -tAq \
    -c "SELECT COUNT(*) FROM conversions WHERE approved_at > NOW() - INTERVAL '24 hours'" 2>/dev/null || echo "N/A")
  info "Approved conversions (last 24h): $CV_COUNT"
  # Fraud flags
  FF_COUNT=$(docker exec retargeting-postgres psql -U postgres -d retargetdb -tAq \
    -c "SELECT COUNT(*) FROM fraud_flags WHERE created_at > NOW() - INTERVAL '24 hours'" 2>/dev/null || echo "N/A")
  info "Fraud flags (last 24h): $FF_COUNT"
else
  fail "PostgreSQL: not ready"
fi
echo ""

# ─── ClickHouse ───────────────────────────────────────────────────────────────
echo "--- ClickHouse ---"
if docker exec retargeting-clickhouse clickhouse-client --query "SELECT 1" >/dev/null 2>&1; then
  ok "ClickHouse: accepting queries"
  CLICK_COUNT=$(docker exec retargeting-clickhouse clickhouse-client \
    --query "SELECT COUNT() FROM retargeting.clicks WHERE event_time > now() - INTERVAL 24 HOUR" 2>/dev/null || echo "N/A")
  info "Clicks logged (last 24h): $CLICK_COUNT"
  IMP_COUNT=$(docker exec retargeting-clickhouse clickhouse-client \
    --query "SELECT COUNT() FROM retargeting.impressions WHERE event_time > now() - INTERVAL 24 HOUR" 2>/dev/null || echo "N/A")
  info "Impressions logged (last 24h): $IMP_COUNT"
else
  fail "ClickHouse: not responding"
fi
echo ""

# ─── n8n ─────────────────────────────────────────────────────────────────────
echo "--- n8n Workflow Engine ---"
N8N_URL="${WEBHOOK_URL:-http://localhost:5678}"
if curl -s -f "${N8N_URL}/healthz" >/dev/null 2>&1; then
  ok "n8n: healthy at $N8N_URL"
  # Check webhook endpoints are reachable
  for endpoint in cart-abandoned admitad-postback impact-postback; do
    HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "${N8N_URL}/webhook-test/${endpoint}" 2>/dev/null || echo "000")
    if [[ "$HTTP_CODE" =~ ^[234] ]]; then
      ok "n8n webhook /${endpoint}: reachable (HTTP $HTTP_CODE)"
    else
      warn "n8n webhook /${endpoint}: HTTP $HTTP_CODE (may not be activated yet)"
    fi
  done
else
  fail "n8n: not responding at $N8N_URL"
fi
echo ""

# ─── Redis ────────────────────────────────────────────────────────────────────
echo "--- Redis ---"
if docker exec retargeting-redis redis-cli ping 2>/dev/null | grep -q "PONG"; then
  ok "Redis: PONG"
  REDIS_KEYS=$(docker exec retargeting-redis redis-cli dbsize 2>/dev/null || echo "N/A")
  info "Redis keys: $REDIS_KEYS"
else
  fail "Redis: not responding"
fi
echo ""

# ─── External API connectivity ────────────────────────────────────────────────
echo "--- External API Connectivity ---"
# Meta Graph API
if curl -s -f "https://graph.facebook.com/v19.0/me?access_token=${META_ACCESS_TOKEN:-dummy}" >/dev/null 2>&1; then
  ok "Meta Graph API: reachable"
else
  warn "Meta Graph API: unreachable or token invalid (check META_ACCESS_TOKEN)"
fi

# Google APIs
if curl -s -f "https://shoppingcontent.googleapis.com/" >/dev/null 2>&1; then
  ok "Google Merchant Content API: reachable"
else
  warn "Google APIs: unreachable (network issue?)"
fi

# Яндекс.Директ API
if curl -s -f "https://api.direct.yandex.com/live/version" >/dev/null 2>&1; then
  ok "Яндекс.Директ API: reachable"
else
  warn "Яндекс.Директ API: unreachable"
fi

# IPQS
if [[ -n "${IPQS_API_KEY:-}" && "${IPQS_API_KEY}" != *"REPLACE_ME"* ]]; then
  IPQS_RESP=$(curl -s "https://ipqualityscore.com/api/json/ip/${IPQS_API_KEY}/8.8.8.8" 2>/dev/null | grep -o '"success":[a-z]*' || echo "")
  if [[ "$IPQS_RESP" == *"true"* ]]; then
    ok "IPQS API: valid key"
  else
    warn "IPQS API: key may be invalid"
  fi
else
  warn "IPQS_API_KEY not configured"
fi
echo ""

# ─── Disk space ───────────────────────────────────────────────────────────────
echo "--- Disk Space ---"
CH_USAGE=$(docker exec retargeting-clickhouse df -h /var/lib/clickhouse 2>/dev/null | tail -1 | awk '{print $5}' || echo "N/A")
info "ClickHouse disk: $CH_USAGE used"
PG_SIZE=$(docker exec retargeting-postgres psql -U postgres -d retargetdb -tAq \
  -c "SELECT pg_size_pretty(pg_database_size('retargetdb'))" 2>/dev/null || echo "N/A")
info "PostgreSQL DB size: $PG_SIZE"
echo ""

# ─── Summary ─────────────────────────────────────────────────────────────────
echo "======================================================================"
if [[ $FAILURES -eq 0 ]]; then
  echo -e "${GREEN}  All checks passed!${NC}"
else
  echo -e "${RED}  $FAILURES check(s) failed — review above.${NC}"
fi
echo "======================================================================"

exit $FAILURES
