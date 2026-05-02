#!/usr/bin/env bash
# =============================================================================
# SMM AI Content Factory — Health Check
# Verifies all services and API connections are operational
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

# ── Load env ──────────────────────────────────────────────────────────────────
if [[ -f "$IMPL_DIR/.env" ]]; then
  # shellcheck disable=SC1090
  source "$IMPL_DIR/.env"
fi

PASS=0
FAIL=0
WARN=0

pass() { echo "  ✓ $1"; ((PASS++)) || true; }
fail() { echo "  ✗ $1"; ((FAIL++)) || true; }
warn() { echo "  ~ $1"; ((WARN++)) || true; }

echo "═══════════════════════════════════════════════════"
echo "  SMM Health Check — $(date '+%Y-%m-%d %H:%M:%S')"
echo "  MARKET_MODE: ${MARKET_MODE:-dual}"
echo "═══════════════════════════════════════════════════"

# ── Docker Services ───────────────────────────────────────────────────────────
echo ""
echo "── Docker Services ─────────────────────────────────"

for container in smm-n8n smm-postgres smm-redis smm-playwright smm-grafana; do
  status=$(docker inspect --format='{{.State.Health.Status}}' "$container" 2>/dev/null || echo "missing")
  if [[ "$status" == "healthy" ]]; then
    pass "$container: healthy"
  elif [[ "$status" == "missing" ]]; then
    fail "$container: not found"
  else
    warn "$container: $status"
  fi
done

# ── n8n API ───────────────────────────────────────────────────────────────────
echo ""
echo "── n8n ─────────────────────────────────────────────"

N8N_URL="http://localhost:${N8N_PORT:-5678}"
if curl -s "$N8N_URL/healthz" | grep -q "ok"; then
  pass "n8n: responding at $N8N_URL"
else
  fail "n8n: not responding"
fi

# ── Postgres ──────────────────────────────────────────────────────────────────
echo ""
echo "── Postgres ─────────────────────────────────────────"

if docker exec smm-postgres psql -U postgres -d smmdb -c "SELECT 1" &>/dev/null; then
  pass "Postgres: connection ok"

  for table in posts comments_dms products_catalog influencer_deals erid_tokens audit_log; do
    if docker exec smm-postgres psql -U postgres -d smmdb -c "SELECT 1 FROM $table LIMIT 1" &>/dev/null; then
      pass "Table '$table': exists"
    else
      fail "Table '$table': missing — run sql/001-schema.sql"
    fi
  done
else
  fail "Postgres: cannot connect"
fi

# ── Anthropic API ─────────────────────────────────────────────────────────────
echo ""
echo "── Anthropic API ────────────────────────────────────"

if [[ -z "${ANTHROPIC_API_KEY:-}" ]] || [[ "$ANTHROPIC_API_KEY" == *"REPLACE_ME"* ]]; then
  fail "ANTHROPIC_API_KEY not set"
else
  resp=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "x-api-key: $ANTHROPIC_API_KEY" \
    -H "anthropic-version: 2023-06-01" \
    "https://api.anthropic.com/v1/models" 2>/dev/null || echo "000")
  if [[ "$resp" == "200" ]]; then
    pass "Anthropic API: authenticated"
  else
    fail "Anthropic API: HTTP $resp"
  fi
fi

# ── Ayrshare ──────────────────────────────────────────────────────────────────
echo ""
echo "── Ayrshare (Social Publishing) ─────────────────────"

if [[ -z "${AYRSHARE_API_KEY:-}" ]] || [[ "$AYRSHARE_API_KEY" == "REPLACE_ME" ]]; then
  fail "AYRSHARE_API_KEY not set"
else
  resp=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $AYRSHARE_API_KEY" \
    "https://app.ayrshare.com/api/user" 2>/dev/null || echo "000")
  if [[ "$resp" == "200" ]]; then
    pass "Ayrshare: authenticated"
  else
    fail "Ayrshare: HTTP $resp"
  fi
fi

# ── VK API ────────────────────────────────────────────────────────────────────
echo ""
echo "── VK API ───────────────────────────────────────────"

if [[ -z "${VK_ACCESS_TOKEN:-}" ]] || [[ "$VK_ACCESS_TOKEN" == "REPLACE_ME" ]]; then
  fail "VK_ACCESS_TOKEN not set"
else
  resp=$(curl -s "https://api.vk.com/method/account.getProfileInfo?access_token=$VK_ACCESS_TOKEN&v=5.199" 2>/dev/null)
  if echo "$resp" | grep -q '"id"'; then
    pass "VK API: authenticated"
  else
    fail "VK API: authentication failed — check token"
  fi
fi

# ── Telegram Bot ──────────────────────────────────────────────────────────────
echo ""
echo "── Telegram Bot ─────────────────────────────────────"

if [[ -z "${TELEGRAM_BOT_TOKEN:-}" ]] || [[ "$TELEGRAM_BOT_TOKEN" == "REPLACE_ME" ]]; then
  fail "TELEGRAM_BOT_TOKEN not set"
else
  resp=$(curl -s "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/getMe" 2>/dev/null)
  if echo "$resp" | grep -q '"ok":true'; then
    bot_name=$(echo "$resp" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['result']['username'])" 2>/dev/null || echo "unknown")
    pass "Telegram Bot: @$bot_name"
  else
    fail "Telegram Bot: authentication failed"
  fi
fi

# ── Meta (RF gate check) ──────────────────────────────────────────────────────
echo ""
echo "── Meta API (RF gate) ───────────────────────────────"

if [[ "${MARKET_MODE:-dual}" == "ru" ]]; then
  pass "Meta: SKIPPED (MARKET_MODE=ru — RF compliance, correct)"
elif [[ -z "${META_ACCESS_TOKEN:-}" ]] || [[ "$META_ACCESS_TOKEN" == "REPLACE_ME" ]]; then
  warn "Meta: META_ACCESS_TOKEN not set (set if targeting non-RF markets)"
else
  resp=$(curl -s -o /dev/null -w "%{http_code}" \
    "https://graph.facebook.com/v19.0/me?access_token=$META_ACCESS_TOKEN" 2>/dev/null || echo "000")
  if [[ "$resp" == "200" ]]; then
    pass "Meta Graph API: authenticated"
  else
    warn "Meta Graph API: HTTP $resp — check token"
  fi
fi

# ── Shopify ───────────────────────────────────────────────────────────────────
echo ""
echo "── Shopify ──────────────────────────────────────────"

if [[ -z "${SHOPIFY_STORE_URL:-}" ]] || [[ "$SHOPIFY_STORE_URL" == *"REPLACE_ME"* ]]; then
  fail "SHOPIFY_STORE_URL not set"
else
  resp=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "X-Shopify-Access-Token: ${SHOPIFY_ACCESS_TOKEN:-}" \
    "$SHOPIFY_STORE_URL/admin/api/${SHOPIFY_API_VERSION:-2024-10}/shop.json" 2>/dev/null || echo "000")
  if [[ "$resp" == "200" ]]; then
    pass "Shopify API: authenticated"
  else
    fail "Shopify API: HTTP $resp"
  fi
fi

# ── ERID / ОРД ────────────────────────────────────────────────────────────────
echo ""
echo "── ERID / ОРД (RF Ad Marking) ───────────────────────"

if [[ "${MARKET_MODE:-dual}" == "global" ]]; then
  warn "ERID: Not required (MARKET_MODE=global)"
elif [[ -z "${ADVERTISER_INN:-}" ]] || [[ "$ADVERTISER_INN" == "REPLACE_ME" ]]; then
  fail "ADVERTISER_INN not set — required for ERID registration"
elif [[ -z "${ORD_VK_TOKEN:-}" ]] && [[ -z "${ORD_MTS_TOKEN:-}" ]]; then
  fail "No ОРД operator token set (ORD_VK_TOKEN or ORD_MTS_TOKEN)"
else
  pass "ERID config: INN and ОРД token present"
fi

# ── HypeAuditor (influencer vetting) ─────────────────────────────────────────
echo ""
echo "── HypeAuditor ──────────────────────────────────────"

if [[ -z "${HYPEAUDITOR_API_KEY:-}" ]] || [[ "$HYPEAUDITOR_API_KEY" == "REPLACE_ME" ]]; then
  warn "HYPEAUDITOR_API_KEY not set — influencer vetter will use mock data"
else
  pass "HypeAuditor: API key present"
fi

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════"
echo "  SUMMARY: $PASS passed, $WARN warnings, $FAIL failed"
echo "═══════════════════════════════════════════════════"

if [[ $FAIL -gt 0 ]]; then
  echo ""
  echo "  Action required: fix $FAIL failing check(s) before running workflows"
  exit 1
else
  echo ""
  echo "  All critical checks passed — system ready"
fi
