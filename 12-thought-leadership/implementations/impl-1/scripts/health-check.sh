#!/usr/bin/env bash
# health-check.sh — Verify all TL Repurpose Engine services are healthy
# Usage: ./scripts/health-check.sh [--verbose]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
VERBOSE="${1:-}"

# Colors
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'

PASS=0; FAIL=0; WARN=0

ok()   { echo -e "${GREEN}[OK]${NC}   $*"; PASS=$((PASS+1)); }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; WARN=$((WARN+1)); }
fail() { echo -e "${RED}[FAIL]${NC} $*"; FAIL=$((FAIL+1)); }
info() { [[ "$VERBOSE" == "--verbose" ]] && echo "       $*" || true; }

# Load env
source "$PROJECT_DIR/.env" 2>/dev/null || true
COMPOSE_CMD="docker compose"
docker compose version >/dev/null 2>&1 || COMPOSE_CMD="docker-compose"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  TL Repurpose Engine — Health Check"
echo "  $(date)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# ─── Docker containers ────────────────────────────────────────────────────────
echo "── Containers ────────────────────────────────────────────────"
for svc in tl-n8n tl-postgres tl-redis tl-ghost tl-grafana; do
  STATE=$(docker inspect --format='{{.State.Health.Status}}' "$svc" 2>/dev/null || echo "not_found")
  RUNNING=$(docker inspect --format='{{.State.Running}}' "$svc" 2>/dev/null || echo "false")
  if [[ "$RUNNING" == "true" && ("$STATE" == "healthy" || "$STATE" == "none") ]]; then
    ok "$svc (running)"
    info "  health: $STATE"
  elif [[ "$RUNNING" == "true" && "$STATE" == "starting" ]]; then
    warn "$svc (still starting — health check pending)"
  elif [[ "$STATE" == "not_found" ]]; then
    fail "$svc (container not found — run ./scripts/setup.sh)"
  else
    fail "$svc (state=$STATE, running=$RUNNING)"
  fi
done

# ─── HTTP endpoints ───────────────────────────────────────────────────────────
echo ""
echo "── HTTP Endpoints ────────────────────────────────────────────"

# n8n
if curl -sf --max-time 5 "http://localhost:5678/healthz" >/dev/null 2>&1; then
  ok "n8n health endpoint (http://localhost:5678/healthz)"
else
  fail "n8n not responding at http://localhost:5678/healthz"
fi

# Ghost
GHOST_STATUS=$(curl -so /dev/null -w "%{http_code}" --max-time 10 "http://localhost:2368/ghost/api/admin/site/" 2>/dev/null)
if [[ "$GHOST_STATUS" == "200" ]]; then
  ok "Ghost Admin API (http://localhost:2368)"
elif [[ "$GHOST_STATUS" == "401" ]]; then
  ok "Ghost Admin API (http://localhost:2368) — needs auth (expected)"
else
  fail "Ghost API returned HTTP $GHOST_STATUS"
fi

# Grafana
if curl -sf --max-time 5 "http://localhost:3000/api/health" >/dev/null 2>&1; then
  ok "Grafana (http://localhost:3000)"
else
  fail "Grafana not responding at http://localhost:3000/api/health"
fi

# ─── PostgreSQL ───────────────────────────────────────────────────────────────
echo ""
echo "── Database ──────────────────────────────────────────────────"
if $COMPOSE_CMD exec -T postgres pg_isready -U "${POSTGRES_USER:-tl}" -d "${POSTGRES_DB:-tldb}" >/dev/null 2>&1; then
  ok "PostgreSQL (pg_isready OK)"
else
  fail "PostgreSQL not ready"
fi

# Table check
TABLES=$($COMPOSE_CMD exec -T postgres psql -U "${POSTGRES_USER:-tl}" -d "${POSTGRES_DB:-tldb}" \
  -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null | tr -d ' ')
if [[ "${TABLES:-0}" -ge 4 ]]; then
  ok "Database schema (${TABLES} tables found)"
else
  warn "Database schema may not be applied (found ${TABLES:-0} tables, expected ≥4)"
fi

# ─── API key validation ───────────────────────────────────────────────────────
echo ""
echo "── API Keys ──────────────────────────────────────────────────"

# Anthropic Claude
if [[ -n "${ANTHROPIC_API_KEY:-}" && "${ANTHROPIC_API_KEY}" != *"..."* ]]; then
  CLAUDE_TEST=$(curl -sf --max-time 10 -X POST \
    -H "x-api-key: $ANTHROPIC_API_KEY" \
    -H "anthropic-version: 2023-06-01" \
    -H "content-type: application/json" \
    -d '{"model":"claude-haiku-4-5","messages":[{"role":"user","content":"ping"}]}' \
    "https://api.anthropic.com/v1/messages" 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print('ok' if d.get('content') else 'error')" 2>/dev/null || echo "fail")
  if [[ "$CLAUDE_TEST" == "ok" ]]; then
    ok "Anthropic API key (Claude Haiku 4.5 ping OK)"
  else
    warn "Anthropic API key may be invalid (test call failed)"
  fi
else
  fail "ANTHROPIC_API_KEY not set or placeholder"
fi

# Ghost API key
if [[ -n "${GHOST_ADMIN_API_KEY:-}" ]]; then
  ok "Ghost Admin API key (set)"
else
  warn "GHOST_ADMIN_API_KEY not set — Ghost webhook distribution will fail"
fi

# Ayrshare
if [[ -n "${AYRSHARE_API_KEY:-}" ]]; then
  ok "Ayrshare API key (set)"
else
  warn "AYRSHARE_API_KEY not set — global social distribution disabled"
fi

# Telegram bot
if [[ -n "${TELEGRAM_BOT_TOKEN:-}" ]]; then
  TG_ME=$(curl -sf --max-time 5 "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getMe" 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('result',{}).get('username','fail'))" 2>/dev/null || echo "fail")
  if [[ "$TG_ME" != "fail" && "$TG_ME" != "" ]]; then
    ok "Telegram Bot (@${TG_ME})"
  else
    warn "Telegram bot token invalid or API unreachable"
  fi
else
  warn "TELEGRAM_BOT_TOKEN not set — RU Telegram distribution disabled"
fi

# Zoom
if [[ -n "${ZOOM_ACCOUNT_ID:-}" && -n "${ZOOM_CLIENT_ID:-}" && -n "${ZOOM_CLIENT_SECRET:-}" ]]; then
  ok "Zoom credentials (set)"
else
  warn "Zoom credentials not fully set — webinar funnel will be limited"
fi

# YandexGPT
if [[ -n "${YANDEX_GPT_API_KEY:-}" && -n "${YANDEX_GPT_FOLDER_ID:-}" ]]; then
  ok "YandexGPT 5 credentials (set)"
else
  warn "YandexGPT credentials not set — RU content adaptation will be skipped"
fi

# SendGrid
if [[ -n "${SENDGRID_API_KEY:-}" ]]; then
  ok "SendGrid API key (set)"
else
  warn "SENDGRID_API_KEY not set — webinar email sequences disabled"
fi

# ─── n8n workflows ────────────────────────────────────────────────────────────
echo ""
echo "── n8n Workflows ─────────────────────────────────────────────"
for wf in workflow-1-podcast-to-all workflow-2-webinar-funnel workflow-3-evergreen-republisher; do
  if [[ -f "$PROJECT_DIR/n8n-workflows/${wf}.json" ]]; then
    ok "Workflow file: ${wf}.json"
  else
    fail "Workflow file missing: ${wf}.json"
  fi
done
warn "Import workflows manually: n8n UI → Workflows → Import from File"

# ─── Summary ─────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo -e "  Summary: ${GREEN}${PASS} OK${NC}  ${YELLOW}${WARN} WARN${NC}  ${RED}${FAIL} FAIL${NC}"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

[[ $FAIL -gt 0 ]] && exit 1 || exit 0
