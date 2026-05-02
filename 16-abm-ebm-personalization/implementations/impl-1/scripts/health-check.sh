#!/usr/bin/env bash
# health-check.sh — Validates all ABM stack services are operational
# Exit codes: 0 = all healthy, 1 = one or more unhealthy

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ok()   { echo -e "${GREEN}[OK]${NC} $*"; }
fail() { echo -e "${RED}[FAIL]${NC} $*"; FAILURES=$((FAILURES + 1)); }
info() { echo -e "${BLUE}[INFO]${NC} $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }

FAILURES=0

cd "$IMPL_DIR"

# Load env if present
[ -f ".env" ] && { set -a; source .env; set +a; }

N8N_PORT="${N8N_PORT:-5678}"
GB_PORT="3100"
MB_PORT="3000"

echo ""
echo "=== ABM Stack Health Check ==="
echo ""

# ---------------------------------------------------------------------------
# Docker container status
# ---------------------------------------------------------------------------
info "Checking Docker containers..."

CONTAINERS=("abm-n8n" "abm-postgres" "abm-redis" "abm-growthbook" "abm-metabase" "abm-mongo")

for container in "${CONTAINERS[@]}"; do
  STATUS=$(docker inspect --format='{{.State.Status}}' "$container" 2>/dev/null || echo "not_found")
  HEALTH=$(docker inspect --format='{{.State.Health.Status}}' "$container" 2>/dev/null || echo "none")
  if [ "$STATUS" = "running" ]; then
    if [ "$HEALTH" = "none" ] || [ "$HEALTH" = "healthy" ]; then
      ok "Container $container: running"
    elif [ "$HEALTH" = "starting" ]; then
      warn "Container $container: running (health check starting)"
    else
      fail "Container $container: running but health=$HEALTH"
    fi
  else
    fail "Container $container: $STATUS"
  fi
done

echo ""

# ---------------------------------------------------------------------------
# n8n
# ---------------------------------------------------------------------------
info "Checking n8n..."
N8N_HEALTH=$(curl -sf "http://localhost:${N8N_PORT}/healthz" 2>/dev/null || echo "")
if [ -n "$N8N_HEALTH" ]; then
  ok "n8n is responding at :${N8N_PORT}"
  # Check webhook endpoint is reachable
  WH_TEST=$(curl -sf -o /dev/null -w "%{http_code}" \
    -X POST "http://localhost:${N8N_PORT}/webhook/abm-tier-cadence" \
    -H "Content-Type: application/json" \
    -d '{"test":true}' 2>/dev/null || echo "000")
  if [ "$WH_TEST" = "200" ] || [ "$WH_TEST" = "400" ] || [ "$WH_TEST" = "404" ]; then
    ok "n8n webhook endpoint reachable (HTTP $WH_TEST)"
  else
    warn "n8n webhook returned HTTP $WH_TEST — workflows may not be imported yet"
  fi
else
  fail "n8n not responding at :${N8N_PORT}"
fi

echo ""

# ---------------------------------------------------------------------------
# Postgres
# ---------------------------------------------------------------------------
info "Checking Postgres..."
PG_READY=$(docker exec abm-postgres pg_isready -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" 2>/dev/null || echo "")
if echo "$PG_READY" | grep -q "accepting connections"; then
  ok "Postgres accepting connections"
  # Check schema tables exist
  TABLES=$(docker exec -e PGPASSWORD="${POSTGRES_PASSWORD:-}" abm-postgres \
    psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" -t -c \
    "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null | tr -d ' ')
  if [ -n "$TABLES" ] && [ "$TABLES" -ge 6 ]; then
    ok "Postgres schema: $TABLES tables present (expected ≥6)"
  elif [ -n "$TABLES" ]; then
    warn "Postgres schema: only $TABLES tables — schema may not be applied (run: docker exec abm-postgres psql ... < sql/001-schema.sql)"
  else
    warn "Postgres schema: could not check table count"
  fi
else
  fail "Postgres not ready"
fi

echo ""

# ---------------------------------------------------------------------------
# Redis
# ---------------------------------------------------------------------------
info "Checking Redis..."
REDIS_PONG=$(docker exec abm-redis redis-cli -a "${REDIS_PASSWORD:-}" ping 2>/dev/null || echo "")
if [ "$REDIS_PONG" = "PONG" ]; then
  ok "Redis responding to PING"
  REDIS_KEYS=$(docker exec abm-redis redis-cli -a "${REDIS_PASSWORD:-}" dbsize 2>/dev/null || echo "0")
  info "Redis key count: $REDIS_KEYS"
else
  fail "Redis not responding (got: $REDIS_PONG)"
fi

echo ""

# ---------------------------------------------------------------------------
# GrowthBook
# ---------------------------------------------------------------------------
info "Checking GrowthBook..."
GB_RESP=$(curl -sf -o /dev/null -w "%{http_code}" "http://localhost:${GB_PORT}/" 2>/dev/null || echo "000")
if [ "$GB_RESP" = "200" ] || [ "$GB_RESP" = "302" ]; then
  ok "GrowthBook responding at :${GB_PORT} (HTTP $GB_RESP)"
else
  fail "GrowthBook not responding (HTTP $GB_RESP)"
fi

echo ""

# ---------------------------------------------------------------------------
# Metabase
# ---------------------------------------------------------------------------
info "Checking Metabase..."
MB_RESP=$(curl -sf -o /dev/null -w "%{http_code}" "http://localhost:${MB_PORT}/api/health" 2>/dev/null || echo "000")
if [ "$MB_RESP" = "200" ]; then
  ok "Metabase API healthy at :${MB_PORT}"
elif [ "$MB_RESP" = "503" ]; then
  warn "Metabase starting up (HTTP 503) — wait ~2 minutes"
else
  fail "Metabase not responding (HTTP $MB_RESP)"
fi

echo ""

# ---------------------------------------------------------------------------
# API key presence checks (not values, just non-empty)
# ---------------------------------------------------------------------------
info "Checking API key presence in .env..."

declare -A REQUIRED_KEYS=(
  ["ANTHROPIC_API_KEY"]="Anthropic (variant-generator)"
  ["HUBSPOT_ACCESS_TOKEN"]="HubSpot ABM"
  ["CLEARBIT_API_KEY"]="Clearbit Reveal"
  ["STATSIG_SERVER_SDK_KEY"]="Statsig experiments"
  ["SLACK_WEBHOOK_URL"]="Slack alerts"
)

for key in "${!REQUIRED_KEYS[@]}"; do
  val="${!key:-}"
  if [ -z "$val" ] || echo "$val" | grep -q "REPLACE_ME"; then
    warn "Missing or unset: $key (${REQUIRED_KEYS[$key]})"
  else
    ok "$key is set"
  fi
done

declare -A OPTIONAL_KEYS=(
  ["MUTINY_API_KEY"]="Mutiny personalization (optional)"
  ["SENDOSO_API_KEY"]="Sendoso direct mail (optional)"
  ["LINKEDIN_ACCESS_TOKEN"]="LinkedIn Matched Audiences (optional)"
)

for key in "${!OPTIONAL_KEYS[@]}"; do
  val="${!key:-}"
  if [ -z "$val" ] || echo "$val" | grep -q "REPLACE_ME"; then
    info "Optional not set: $key (${OPTIONAL_KEYS[$key]})"
  else
    ok "$key is set"
  fi
done

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo ""
echo "=== Health Check Summary ==="
if [ "$FAILURES" -eq 0 ]; then
  echo -e "${GREEN}All checks passed.${NC}"
  exit 0
else
  echo -e "${RED}$FAILURES check(s) failed.${NC} Review output above."
  exit 1
fi
