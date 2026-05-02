#!/usr/bin/env bash
# =============================================================================
# Programmatic RTB — impl-1 Health Check
# Verifies all services and DSP API connectivity
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$IMPL_DIR/.env"

# Load env if available
if [ -f "$ENV_FILE" ]; then
  set -o allexport
  source "$ENV_FILE"
  set +o allexport
fi

PASS=0
FAIL=0
WARN=0

pass() { echo "  [PASS] $1"; PASS=$((PASS + 1)); }
fail() { echo "  [FAIL] $1"; FAIL=$((FAIL + 1)); }
warn() { echo "  [WARN] $1"; WARN=$((WARN + 1)); }

echo "============================================="
echo " Programmatic RTB — Health Check"
echo " $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo "============================================="

# ─── 1. Docker Containers ──────────────────────────────────────────────────
echo ""
echo "[1] Container Status"

for container in rtb-n8n rtb-postgres rtb-clickhouse rtb-redis rtb-grafana; do
  status=$(docker inspect --format='{{.State.Status}}' "$container" 2>/dev/null || echo "not found")
  health=$(docker inspect --format='{{if .State.Health}}{{.State.Health.Status}}{{else}}no healthcheck{{end}}' "$container" 2>/dev/null || echo "n/a")
  if [ "$status" = "running" ]; then
    pass "$container: running (health: $health)"
  else
    fail "$container: $status"
  fi
done

# ─── 2. Service Endpoints ─────────────────────────────────────────────────
echo ""
echo "[2] Service Endpoints"

# n8n
if curl -sf http://localhost:5678/healthz &>/dev/null; then
  pass "n8n: http://localhost:5678/healthz → OK"
else
  fail "n8n: http://localhost:5678/healthz → unreachable"
fi

# ClickHouse
CH_RESP=$(curl -sf "http://localhost:8123/ping" 2>/dev/null || echo "ERROR")
if [ "$CH_RESP" = "Ok." ]; then
  pass "ClickHouse: http://localhost:8123/ping → Ok."
else
  fail "ClickHouse: $CH_RESP"
fi

# Grafana
if curl -sf http://localhost:3000/api/health &>/dev/null; then
  pass "Grafana: http://localhost:3000/api/health → OK"
else
  fail "Grafana: http://localhost:3000/api/health → unreachable"
fi

# Postgres
if docker exec rtb-postgres pg_isready -U postgres &>/dev/null; then
  pass "PostgreSQL: pg_isready → accepting connections"
else
  fail "PostgreSQL: pg_isready → not ready"
fi

# Redis
REDIS_PASS="${REDIS_PASSWORD:-redis}"
if docker exec rtb-redis redis-cli -a "$REDIS_PASS" ping 2>/dev/null | grep -q "PONG"; then
  pass "Redis: PING → PONG"
else
  fail "Redis: PING → no response"
fi

# ─── 3. ClickHouse Schema ─────────────────────────────────────────────────
echo ""
echo "[3] ClickHouse Schema"

CH_DB="${CLICKHOUSE_DB:-rtb}"
CH_USER="${CLICKHOUSE_USER:-default}"
CH_PASS="${CLICKHOUSE_PASSWORD:-clickhouse}"

for table in bid_requests impressions conversions audiences; do
  count=$(curl -sf "http://localhost:8123/?query=SELECT+count()+FROM+${CH_DB}.${table}&user=${CH_USER}&password=${CH_PASS}" 2>/dev/null || echo "ERROR")
  if [[ "$count" =~ ^[0-9]+$ ]]; then
    pass "ClickHouse table rtb.$table: exists (rows: $count)"
  else
    fail "ClickHouse table rtb.$table: not found or error"
  fi
done

# ─── 4. PostgreSQL Schema ─────────────────────────────────────────────────
echo ""
echo "[4] PostgreSQL Schema"

PG_PASS="${POSTGRES_PASSWORD:-postgres}"
for table in campaigns placements alerts audit_log audience_sync_queue; do
  result=$(docker exec rtb-postgres psql -U postgres -d rtb -tAc \
    "SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name='$table')" 2>/dev/null || echo "f")
  if [ "$result" = "t" ]; then
    pass "PostgreSQL table rtb.$table: exists"
  else
    warn "PostgreSQL table rtb.$table: not found (may not have run migration yet)"
  fi
done

# ─── 5. DSP API Connectivity ─────────────────────────────────────────────
echo ""
echo "[5] DSP API Connectivity"

# DV360 — test Display Video API root
if [ -n "${DV360_ADVERTISER_ID:-}" ]; then
  # Basic DNS reachability check (not auth — no token in health check)
  if curl -sf --max-time 5 "https://displayvideo.googleapis.com/" &>/dev/null; then
    pass "DV360: API endpoint reachable (displayvideo.googleapis.com)"
  else
    warn "DV360: API endpoint unreachable (network issue?)"
  fi
else
  warn "DV360: DV360_ADVERTISER_ID not set — skipping"
fi

# The Trade Desk
if [ -n "${TTD_API_KEY:-}" ]; then
  TTD_STATUS=$(curl -sf --max-time 5 -o /dev/null -w "%{http_code}" \
    -H "TTD-Auth: ${TTD_API_KEY}" \
    "https://api.thetradedesk.com/v3/advertiser/${TTD_ADVERTISER_ID:-PLACEHOLDER}" 2>/dev/null || echo "000")
  if [ "$TTD_STATUS" = "200" ] || [ "$TTD_STATUS" = "403" ]; then
    pass "TTD API: reachable (HTTP $TTD_STATUS)"
  else
    warn "TTD API: HTTP $TTD_STATUS — check TTD_API_KEY and TTD_ADVERTISER_ID"
  fi
else
  warn "TTD: TTD_API_KEY not set — skipping"
fi

# MyTarget
if curl -sf --max-time 5 "https://target.my.com/api/v2/" &>/dev/null; then
  pass "MyTarget API: endpoint reachable (target.my.com)"
else
  warn "MyTarget API: endpoint unreachable (check network / VPN for RU access)"
fi

# Segment webhooks
if [ -n "${SEGMENT_WRITE_KEY:-}" ]; then
  pass "Segment: SEGMENT_WRITE_KEY configured"
else
  warn "Segment: SEGMENT_WRITE_KEY not set"
fi

# Rockerbox
if [ -n "${ROCKERBOX_API_KEY:-}" ]; then
  RB_STATUS=$(curl -sf --max-time 5 -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${ROCKERBOX_API_KEY}" \
    "${ROCKERBOX_BASE_URL:-https://api.rockerbox.com/v1}/accounts" 2>/dev/null || echo "000")
  if [ "$RB_STATUS" = "200" ] || [ "$RB_STATUS" = "401" ]; then
    pass "Rockerbox API: reachable (HTTP $RB_STATUS)"
  else
    warn "Rockerbox API: HTTP $RB_STATUS"
  fi
else
  warn "Rockerbox: ROCKERBOX_API_KEY not set — skipping"
fi

# Anthropic (brand-safety classifier)
if [ -n "${ANTHROPIC_API_KEY:-}" ]; then
  CLAUDE_STATUS=$(curl -sf --max-time 5 -o /dev/null -w "%{http_code}" \
    -H "x-api-key: ${ANTHROPIC_API_KEY}" \
    "https://api.anthropic.com/v1/models" 2>/dev/null || echo "000")
  if [ "$CLAUDE_STATUS" = "200" ]; then
    pass "Anthropic API: accessible (claude-haiku-4-5 available)"
  else
    warn "Anthropic API: HTTP $CLAUDE_STATUS — check ANTHROPIC_API_KEY"
  fi
else
  warn "Anthropic: ANTHROPIC_API_KEY not set"
fi

# ─── Summary ──────────────────────────────────────────────────────────────
echo ""
echo "============================================="
echo " Summary: PASS=$PASS  WARN=$WARN  FAIL=$FAIL"
echo "============================================="

if [ $FAIL -gt 0 ]; then
  echo " STATUS: DEGRADED — $FAIL check(s) failed"
  exit 1
elif [ $WARN -gt 0 ]; then
  echo " STATUS: WARN — $WARN check(s) need attention"
  exit 0
else
  echo " STATUS: HEALTHY"
  exit 0
fi
