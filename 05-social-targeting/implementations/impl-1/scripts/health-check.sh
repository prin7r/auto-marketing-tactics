#!/usr/bin/env bash
# health-check.sh — Verify all Social Targeting impl-1 services and integrations
# Checks: Docker services, pixel fires, API credentials, ERID tokens

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

# Load .env if present
if [ -f "$IMPL_DIR/.env" ]; then
  set -a
  source "$IMPL_DIR/.env"
  set +a
fi

DOCKER_COMPOSE="docker compose"
if command -v docker-compose &>/dev/null; then
  DOCKER_COMPOSE="docker-compose"
fi

PASS=0
FAIL=0
WARN=0

ok() { echo "  [OK]  $1"; PASS=$((PASS + 1)); }
fail() { echo "  [FAIL] $1"; FAIL=$((FAIL + 1)); }
warn() { echo "  [WARN] $1"; WARN=$((WARN + 1)); }

echo ""
echo "── Service Health ──────────────────────────────────────────────"

# ── Docker containers ─────────────────────────────────────────────────────────
for svc in social_targeting_postgres social_targeting_redis social_targeting_n8n social_targeting_grafana; do
  if $DOCKER_COMPOSE ps "$svc" 2>/dev/null | grep -q "Up"; then
    ok "Docker: $svc running"
  else
    fail "Docker: $svc not running — run: docker compose up -d"
  fi
done

# ── n8n health ────────────────────────────────────────────────────────────────
if curl -sf "http://localhost:5678/healthz" &>/dev/null; then
  ok "n8n: responding at :5678"
else
  fail "n8n: not responding at :5678"
fi

# ── Grafana health ────────────────────────────────────────────────────────────
if curl -sf "http://localhost:3000/api/health" &>/dev/null; then
  ok "Grafana: responding at :3000"
else
  warn "Grafana: not responding at :3000 (non-critical)"
fi

# ── PostgreSQL ────────────────────────────────────────────────────────────────
echo ""
echo "── Database Health ────────────────────────────────────────────"

if $DOCKER_COMPOSE exec -T postgres pg_isready -U "${POSTGRES_USER:-cosmos}" -d "${POSTGRES_DB:-social_targeting}" &>/dev/null; then
  ok "PostgreSQL: healthy"

  # Check tables exist
  TABLES=$(docker exec social_targeting_postgres psql -U "${POSTGRES_USER:-cosmos}" -d "${POSTGRES_DB:-social_targeting}" -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null || echo "0")
  if [ "$TABLES" -gt 0 ]; then
    ok "PostgreSQL: $TABLES tables found"
  else
    warn "PostgreSQL: no tables found — run schema migration"
  fi

  # Check for active ERID tokens expiring soon (within 7 days)
  EXPIRING=$(docker exec social_targeting_postgres psql -U "${POSTGRES_USER:-cosmos}" -d "${POSTGRES_DB:-social_targeting}" -tAc "SELECT COUNT(*) FROM erid_tokens WHERE status='active' AND last_reported_at < NOW() - INTERVAL '25 days';" 2>/dev/null || echo "?")
  if [ "$EXPIRING" != "?" ] && [ "$EXPIRING" -gt 0 ]; then
    warn "ERID: $EXPIRING tokens may need monthly impression report — run erid-batch-register.sh"
  fi
else
  fail "PostgreSQL: not healthy"
fi

# ── Redis ─────────────────────────────────────────────────────────────────────
if docker exec social_targeting_redis redis-cli -a "${REDIS_PASSWORD:-}" ping &>/dev/null 2>&1; then
  ok "Redis: healthy"
else
  warn "Redis: ping failed (check REDIS_PASSWORD)"
fi

echo ""
echo "── API Credential Checks ──────────────────────────────────────"

# ── Meta API ──────────────────────────────────────────────────────────────────
if [ -n "${META_ACCESS_TOKEN:-}" ]; then
  META_RESPONSE=$(curl -sf "https://graph.facebook.com/v19.0/me?access_token=${META_ACCESS_TOKEN}" 2>/dev/null || echo "error")
  if echo "$META_RESPONSE" | grep -q '"id"'; then
    ok "Meta API: access token valid"
  else
    fail "Meta API: access token invalid or expired"
  fi
else
  warn "Meta API: META_ACCESS_TOKEN not set"
fi

# ── VK API ────────────────────────────────────────────────────────────────────
if [ -n "${VK_SERVICE_KEY:-}" ]; then
  VK_RESPONSE=$(curl -sf "https://api.vk.com/method/ads.getAccounts?access_token=${VK_SERVICE_KEY}&v=5.199" 2>/dev/null || echo "error")
  if echo "$VK_RESPONSE" | grep -q '"response"'; then
    ok "VK API: service key valid"
  else
    fail "VK API: service key invalid — check VK_SERVICE_KEY"
  fi
else
  warn "VK API: VK_SERVICE_KEY not set"
fi

# ── TargetHunter API ──────────────────────────────────────────────────────────
if [ -n "${TARGETHUNTER_TOKEN:-}" ]; then
  TH_RESPONSE=$(curl -sf "https://api.targethunter.ru/v2/user/info?token=${TARGETHUNTER_TOKEN}" 2>/dev/null || echo "error")
  if echo "$TH_RESPONSE" | grep -q '"data"'; then
    ok "TargetHunter: token valid"
  else
    warn "TargetHunter: token check failed — verify TARGETHUNTER_TOKEN"
  fi
else
  warn "TargetHunter: TARGETHUNTER_TOKEN not set (needed for VK audience building)"
fi

# ── Tgstat API ────────────────────────────────────────────────────────────────
if [ -n "${TGSTAT_TOKEN:-}" ]; then
  TGS_RESPONSE=$(curl -sf "https://api.tgstat.ru/auth/test?token=${TGSTAT_TOKEN}" 2>/dev/null || echo "error")
  if echo "$TGS_RESPONSE" | grep -q '"ok"'; then
    ok "Tgstat: token valid"
  else
    warn "Tgstat: token check failed — verify TGSTAT_TOKEN"
  fi
else
  warn "Tgstat: TGSTAT_TOKEN not set (needed for Telegram channel analytics)"
fi

# ── VK ОРД ────────────────────────────────────────────────────────────────────
if [ -n "${VK_ORD_TOKEN:-}" ]; then
  # TODO: verify VK ОРД health/ping endpoint
  ok "VK ОРД: token present (endpoint verification TODO)"
else
  warn "VK ОРД: VK_ORD_TOKEN not set — ERID compliance will fail for RU campaigns"
fi

# ── Shopify webhook ───────────────────────────────────────────────────────────
echo ""
echo "── Webhook Configuration ──────────────────────────────────────"

if [ -n "${SHOPIFY_ACCESS_TOKEN:-}" ] && [ -n "${SHOPIFY_SHOP_URL:-}" ]; then
  SHOP_HOST=$(echo "${SHOPIFY_SHOP_URL}" | sed 's|https://||')
  HOOKS=$(curl -sf "https://${SHOP_HOST}/admin/api/2025-01/webhooks.json" \
    -H "X-Shopify-Access-Token: ${SHOPIFY_ACCESS_TOKEN}" 2>/dev/null || echo "error")
  if echo "$HOOKS" | grep -q '"webhooks"'; then
    N8N_HOOK=$(echo "$HOOKS" | grep -c "shopify-webhook" || echo "0")
    if [ "$N8N_HOOK" -gt 0 ]; then
      ok "Shopify: n8n webhook registered"
    else
      warn "Shopify: n8n webhook not found — register in Shopify Admin → Notifications"
      echo "         URL: http://YOUR_SERVER:5678/webhook/shopify-webhook"
    fi
  else
    warn "Shopify: cannot verify webhooks (check SHOPIFY_ACCESS_TOKEN)"
  fi
else
  warn "Shopify: credentials not configured"
fi

echo ""
echo "── Summary ────────────────────────────────────────────────────"
echo "  Passed: $PASS  |  Warnings: $WARN  |  Failed: $FAIL"
echo ""

if [ "$FAIL" -gt 0 ]; then
  echo "  ⚠  Action required: fix $FAIL failed checks before running campaigns"
  exit 1
elif [ "$WARN" -gt 0 ]; then
  echo "  ℹ  $WARN warnings — review before RU campaign launch (ERID required)"
  exit 0
else
  echo "  ✓ All checks passed"
  exit 0
fi
