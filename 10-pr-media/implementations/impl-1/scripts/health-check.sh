#!/usr/bin/env bash
# health-check.sh — Service + external API liveness verification
# Usage: ./scripts/health-check.sh [--apis-only] [--services-only]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# Load .env
if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  source "$ROOT_DIR/.env"
  set +a
fi

CHECK_APIS=true
CHECK_SERVICES=true
if [ "${1:-}" = "--apis-only" ]; then CHECK_SERVICES=false; fi
if [ "${1:-}" = "--services-only" ]; then CHECK_APIS=false; fi

PASS=0
FAIL=0
WARN=0

pass() { echo "  ✓ $1"; PASS=$((PASS+1)); }
fail() { echo "  ✗ $1"; FAIL=$((FAIL+1)); }
warn() { echo "  ⚠ $1"; WARN=$((WARN+1)); }

echo "═══════════════════════════════════════════════════════════"
echo "  PR Stack impl-1 — Health Check"
echo "  $(date)"
echo "═══════════════════════════════════════════════════════════"

# ─── Docker Services ──────────────────────────────────────────────────────────

if $CHECK_SERVICES; then
  echo ""
  echo "▶ Docker Services"

  # PostgreSQL
  if docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
      pg_isready -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" &>/dev/null; then
    pass "PostgreSQL (postgres:5432)"
  else
    fail "PostgreSQL unreachable"
  fi

  # Redis
  if docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T redis \
      redis-cli -a "${REDIS_PASSWORD:-}" ping &>/dev/null; then
    pass "Redis (redis:6379)"
  else
    fail "Redis unreachable"
  fi

  # n8n
  if curl -sf "http://localhost:5678/healthz" &>/dev/null; then
    pass "n8n (localhost:5678)"
  else
    fail "n8n unreachable — check: docker compose logs n8n"
  fi

  # Chrome
  if curl -sf "http://localhost:3000/json/version" \
      -H "Authorization: Bearer ${CHROME_TOKEN:-}" &>/dev/null; then
    pass "Chrome/browserless (localhost:3000)"
  else
    warn "Chrome unreachable (optional for scraping)"
  fi

  # Grafana
  if curl -sf "http://localhost:3001/api/health" &>/dev/null; then
    pass "Grafana (localhost:3001)"
  else
    warn "Grafana unreachable (optional for dashboards)"
  fi

  # PostgreSQL table check
  TABLES=$(docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
    psql -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" -t -c \
    "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';" \
    2>/dev/null | tr -d '[:space:]' || echo "0")

  if [ "$TABLES" -ge "7" ]; then
    pass "PostgreSQL schema ($TABLES tables found)"
  else
    warn "PostgreSQL schema incomplete ($TABLES tables, expected 7+). Run: ./scripts/setup.sh"
  fi
fi

# ─── External API Health ──────────────────────────────────────────────────────

if $CHECK_APIS; then
  echo ""
  echo "▶ External APIs"

  # Anthropic
  if [ -n "${ANTHROPIC_API_KEY:-}" ]; then
    ANTHROPIC_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      -X POST "https://api.anthropic.com/v1/messages" \
      -H "x-api-key: $ANTHROPIC_API_KEY" \
      -H "anthropic-version: 2023-06-01" \
      -H "Content-Type: application/json" \
      -d '{"model":"claude-haiku-4-5","max_tokens":1,"messages":[{"role":"user","content":"ping"}]}' \
      2>/dev/null || echo "000")
    if [ "$ANTHROPIC_STATUS" = "200" ]; then
      pass "Anthropic API (claude-haiku-4-5)"
    elif [ "$ANTHROPIC_STATUS" = "529" ]; then
      warn "Anthropic API overloaded (529) — temporary"
    else
      fail "Anthropic API (HTTP $ANTHROPIC_STATUS)"
    fi
  else
    fail "ANTHROPIC_API_KEY not set — required"
  fi

  # Brand24
  if [ -n "${BRAND24_API_KEY:-}" ]; then
    B24_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      "https://api.brand24.com/v3/keywords" \
      -H "Authorization: Bearer $BRAND24_API_KEY" 2>/dev/null || echo "000")
    if [ "$B24_STATUS" = "200" ] || [ "$B24_STATUS" = "401" ]; then
      # 401 means key exists but invalid — still an API response
      [ "$B24_STATUS" = "200" ] && pass "Brand24 API" || warn "Brand24 API key invalid (401)"
    else
      fail "Brand24 API unreachable (HTTP $B24_STATUS)"
    fi
  else
    warn "BRAND24_API_KEY not set (primary monitoring tool)"
  fi

  # HubSpot
  if [ -n "${HUBSPOT_API_KEY:-}" ]; then
    HS_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      "https://api.hubapi.com/crm/v3/pipelines/tickets" \
      -H "Authorization: Bearer $HUBSPOT_API_KEY" 2>/dev/null || echo "000")
    if [ "$HS_STATUS" = "200" ]; then
      pass "HubSpot API"
    else
      warn "HubSpot API (HTTP $HS_STATUS)"
    fi
  else
    warn "HUBSPOT_API_KEY not set (CRM ticket creation)"
  fi

  # Slack
  if [ -n "${SLACK_BOT_TOKEN:-}" ]; then
    SLACK_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      "https://slack.com/api/auth.test" \
      -H "Authorization: Bearer $SLACK_BOT_TOKEN" 2>/dev/null || echo "000")
    if [ "$SLACK_STATUS" = "200" ]; then
      pass "Slack API"
    else
      warn "Slack API (HTTP $SLACK_STATUS)"
    fi
  else
    warn "SLACK_BOT_TOKEN not set"
  fi

  # Muck Rack
  if [ -n "${MUCK_RACK_API_KEY:-}" ]; then
    MR_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      "https://api.muckrack.com/v2/me" \
      -H "Authorization: Bearer $MUCK_RACK_API_KEY" 2>/dev/null || echo "000")
    if [ "$MR_STATUS" = "200" ]; then
      pass "Muck Rack API"
    else
      warn "Muck Rack API (HTTP $MR_STATUS) — paid tool"
    fi
  else
    warn "MUCK_RACK_API_KEY not set (journalist database — paid, $299/mo)"
  fi

  # МТС ОРД (ERID)
  if [ -n "${ORD_MTS_CLIENT_ID:-}" ] && [ -n "${ORD_MTS_CLIENT_SECRET:-}" ]; then
    ORD_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      -X POST "${ORD_MTS_BASE_URL:-https://api.ord.mts.ru/v1}/oauth/token" \
      -d "grant_type=client_credentials&client_id=${ORD_MTS_CLIENT_ID}&client_secret=${ORD_MTS_CLIENT_SECRET}" \
      2>/dev/null || echo "000")
    if [ "$ORD_STATUS" = "200" ]; then
      pass "МТС ОРД API (ERID registration)"
    else
      warn "МТС ОРД API (HTTP $ORD_STATUS) — check credentials at ord.mts.ru"
    fi
  else
    warn "ОРД credentials not set — ERID registration unavailable (ФЗ-38 compliance gap)"
  fi

  # Notion
  if [ -n "${NOTION_API_KEY:-}" ]; then
    NOTION_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
      "https://api.notion.com/v1/users/me" \
      -H "Authorization: Bearer $NOTION_API_KEY" \
      -H "Notion-Version: 2022-06-28" 2>/dev/null || echo "000")
    if [ "$NOTION_STATUS" = "200" ]; then
      pass "Notion API"
    else
      warn "Notion API (HTTP $NOTION_STATUS)"
    fi
  else
    warn "NOTION_API_KEY not set (weekly digest storage)"
  fi
fi

# ─── ERID Compliance Audit ────────────────────────────────────────────────────

echo ""
echo "▶ ERID Compliance Audit"

if $CHECK_SERVICES; then
  # Check for campaigns missing ERID in last 30 days
  MISSING_ERID=$(docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
    psql -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" -t -c \
    "SELECT COUNT(*) FROM campaigns WHERE status='published' AND erid_token IS NULL AND created_at >= NOW() - INTERVAL '30 days';" \
    2>/dev/null | tr -d '[:space:]' || echo "ERR")

  if [ "$MISSING_ERID" = "ERR" ]; then
    warn "Could not check ERID compliance (DB unreachable)"
  elif [ "$MISSING_ERID" = "0" ]; then
    pass "ERID compliance: 0 campaigns missing ERID in last 30 days"
  else
    fail "ERID COMPLIANCE VIOLATION: $MISSING_ERID campaign(s) published without ERID! Fine exposure: ₽$(($MISSING_ERID * 100000))–₽$(($MISSING_ERID * 500000))"
  fi

  # Check for overdue ЕРИР reports
  OVERDUE_ERIR=$(docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
    psql -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" -t -c \
    "SELECT COUNT(*) FROM campaigns WHERE status='published' AND erir_due_date < NOW() AND erir_filed_at IS NULL;" \
    2>/dev/null | tr -d '[:space:]' || echo "ERR")

  if [ "$OVERDUE_ERIR" = "ERR" ]; then
    warn "Could not check ЕРИР overdue status"
  elif [ "$OVERDUE_ERIR" = "0" ]; then
    pass "ЕРИР reports: no overdue reports"
  else
    fail "OVERDUE ЕРИР: $OVERDUE_ERIR campaign(s) past 30-day reporting deadline! File at https://erir.fed.ru"
  fi
fi

# ─── Summary ──────────────────────────────────────────────────────────────────

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  Health Check Summary"
echo "  ✓ Pass: $PASS  ✗ Fail: $FAIL  ⚠ Warn: $WARN"
echo "═══════════════════════════════════════════════════════════"

if [ $FAIL -gt 0 ]; then
  echo ""
  echo "  ACTION REQUIRED: $FAIL check(s) failed"
  echo "  Run docker compose logs <service> to investigate"
  exit 1
fi

echo ""
echo "  All critical checks passed."
