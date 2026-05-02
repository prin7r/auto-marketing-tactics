#!/usr/bin/env bash
set -euo pipefail

# health-check.sh — Verify all SEO impl-1 services and API connections

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

if [[ -f "$IMPL_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$IMPL_DIR/.env"
  set +a
fi

N8N_URL="http://localhost:${N8N_PORT:-5678}"
N8N_USER="${N8N_BASIC_AUTH_USER:-admin}"
N8N_PASS="${N8N_BASIC_AUTH_PASSWORD:-}"
PG_USER="${POSTGRES_USER:-postgres}"
PG_DB="${POSTGRES_DB:-seodb}"

PASS=0
FAIL=0
WARN_COUNT=0

pass()  { echo "  [PASS] $*"; ((PASS++)); }
fail()  { echo "  [FAIL] $*"; ((FAIL++)); }
warn()  { echo "  [WARN] $*"; ((WARN_COUNT++)); }
header(){ echo ""; echo "=== $* ==="; }

# ── Docker services ───────────────────────────────────────────────────────────

header "Docker Services"

for service in seo-n8n seo-postgres seo-redis seo-lighthouse seo-chrome; do
  status=$(docker inspect --format='{{.State.Health.Status}}' "$service" 2>/dev/null || echo "not_found")
  case "$status" in
    healthy)   pass "$service: healthy" ;;
    running)   warn "$service: running (no healthcheck)" ;;
    not_found) fail "$service: container not found" ;;
    *)         fail "$service: $status" ;;
  esac
done

# ── n8n API ───────────────────────────────────────────────────────────────────

header "n8n API"

n8n_health=$(curl -sf -u "${N8N_USER}:${N8N_PASS}" "${N8N_URL}/healthz" 2>/dev/null || echo "")
if [[ -n "$n8n_health" ]]; then
  pass "n8n /healthz: OK"
else
  fail "n8n /healthz: unreachable at $N8N_URL"
fi

workflow_count=$(curl -sf -u "${N8N_USER}:${N8N_PASS}" "${N8N_URL}/api/v1/workflows" 2>/dev/null \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('data',[])))" 2>/dev/null || echo "0")
if [[ "$workflow_count" -ge 3 ]]; then
  pass "n8n workflows: $workflow_count loaded"
else
  warn "n8n workflows: only $workflow_count found (expected ≥3)"
fi

# ── PostgreSQL ────────────────────────────────────────────────────────────────

header "PostgreSQL"

if docker compose -f "$IMPL_DIR/docker-compose.yml" exec -T postgres \
  pg_isready -U "$PG_USER" >/dev/null 2>&1; then
  pass "Postgres: pg_isready OK"
else
  fail "Postgres: not ready"
fi

# Check tables exist
tables=$(docker compose -f "$IMPL_DIR/docker-compose.yml" exec -T postgres \
  psql -U "$PG_USER" -d "$PG_DB" -tAc \
  "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null || echo "0")
if [[ "${tables:-0}" -ge 6 ]]; then
  pass "Postgres tables: $tables public tables"
else
  fail "Postgres tables: only $tables tables (run migrations?)"
fi

# ── Redis ─────────────────────────────────────────────────────────────────────

header "Redis"

redis_pong=$(docker compose -f "$IMPL_DIR/docker-compose.yml" exec -T redis \
  redis-cli ping 2>/dev/null || echo "")
if [[ "$redis_pong" == "PONG" ]]; then
  pass "Redis: PONG"
else
  fail "Redis: no response"
fi

# ── External APIs (non-destructive checks) ────────────────────────────────────

header "External APIs"

# Anthropic
if [[ -n "${ANTHROPIC_API_KEY:-}" && "${ANTHROPIC_API_KEY}" != "sk-ant-api03-REPLACE_ME" ]]; then
  http_status=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "x-api-key: ${ANTHROPIC_API_KEY}" \
    -H "anthropic-version: 2023-06-01" \
    "https://api.anthropic.com/v1/models" 2>/dev/null || echo "000")
  if [[ "$http_status" == "200" ]]; then
    pass "Anthropic API: OK"
  else
    fail "Anthropic API: HTTP $http_status"
  fi
else
  warn "Anthropic API: key not configured"
fi

# OpenAI
if [[ -n "${OPENAI_API_KEY:-}" && "${OPENAI_API_KEY}" != "sk-REPLACE_ME" ]]; then
  http_status=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${OPENAI_API_KEY}" \
    "https://api.openai.com/v1/models" 2>/dev/null || echo "000")
  if [[ "$http_status" == "200" ]]; then
    pass "OpenAI API: OK"
  else
    fail "OpenAI API: HTTP $http_status"
  fi
else
  warn "OpenAI API: key not configured"
fi

# Ahrefs
if [[ -n "${AHREFS_API_KEY:-}" && "${AHREFS_API_KEY}" != "REPLACE_ME_AHREFS_TOKEN" ]]; then
  http_status=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${AHREFS_API_KEY}" \
    "https://api.ahrefs.com/v3/account-usage" 2>/dev/null || echo "000")
  if [[ "$http_status" == "200" ]]; then
    pass "Ahrefs API v3: OK"
  else
    warn "Ahrefs API v3: HTTP $http_status (verify key + endpoint)"
  fi
else
  warn "Ahrefs API: key not configured"
fi

# Yandex Webmaster
if [[ -n "${YANDEX_WEBMASTER_TOKEN:-}" && "${YANDEX_WEBMASTER_TOKEN}" != "REPLACE_ME"* ]]; then
  http_status=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: OAuth ${YANDEX_WEBMASTER_TOKEN}" \
    "https://api.webmaster.yandex.net/v4/user" 2>/dev/null || echo "000")
  if [[ "$http_status" == "200" ]]; then
    pass "Яндекс.Вебмастер API: OK"
  else
    warn "Яндекс.Вебмастер API: HTTP $http_status"
  fi
else
  warn "Яндекс.Вебмастер: token not configured"
fi

# Slack
if [[ -n "${SLACK_BOT_TOKEN:-}" && "${SLACK_BOT_TOKEN}" != "xoxb-REPLACE_ME" ]]; then
  http_status=$(curl -s -o /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer ${SLACK_BOT_TOKEN}" \
    "https://slack.com/api/auth.test" 2>/dev/null || echo "000")
  if [[ "$http_status" == "200" ]]; then
    pass "Slack API: OK"
  else
    fail "Slack API: HTTP $http_status"
  fi
else
  warn "Slack: token not configured"
fi

# ── Summary ───────────────────────────────────────────────────────────────────

echo ""
echo "========================================"
echo "Health Check Summary"
echo "  PASS:  $PASS"
echo "  WARN:  $WARN_COUNT"
echo "  FAIL:  $FAIL"
echo "========================================"

if [[ $FAIL -gt 0 ]]; then
  echo "STATUS: DEGRADED ($FAIL failures)"
  exit 1
elif [[ $WARN_COUNT -gt 0 ]]; then
  echo "STATUS: PARTIAL (warnings present — configure missing keys)"
  exit 0
else
  echo "STATUS: HEALTHY"
  exit 0
fi
