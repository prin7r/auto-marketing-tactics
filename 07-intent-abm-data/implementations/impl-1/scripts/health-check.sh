#!/usr/bin/env bash
# health-check.sh — Verify all service connections + API credentials
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

if [[ -f "$ROOT_DIR/.env" ]]; then
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
fi

PASS=0
FAIL=0
SKIP=0

check() {
  local name="$1"
  local cmd="$2"
  if eval "$cmd" &>/dev/null; then
    echo "  PASS: $name"
    PASS=$((PASS + 1))
  else
    echo "  FAIL: $name"
    FAIL=$((FAIL + 1))
  fi
}

skip() {
  local name="$1"
  local reason="$2"
  echo "  SKIP: $name ($reason)"
  SKIP=$((SKIP + 1))
}

echo "==================================================================="
echo "  ABM Pipeline Health Check"
echo "  $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo "==================================================================="

# ── Docker services ────────────────────────────────────────────────────────
echo ""
echo "[ Docker Services ]"
check "n8n running" "docker exec abm-n8n wget -qO- http://localhost:5678/healthz"
check "Postgres running" "docker exec abm-postgres pg_isready -U postgres -d abmdb"
check "Redis running" "docker exec abm-redis redis-cli ping | grep -q PONG"

# ── Database connectivity ──────────────────────────────────────────────────
echo ""
echo "[ Database ]"
if docker exec abm-postgres psql -U postgres -d abmdb -c "\dt" &>/dev/null; then
  TABLE_COUNT=$(docker exec abm-postgres psql -U postgres -d abmdb -t -c "SELECT count(*) FROM information_schema.tables WHERE table_schema='public';" 2>/dev/null | tr -d ' ')
  echo "  PASS: Postgres tables accessible (${TABLE_COUNT:-?} tables)"
  PASS=$((PASS + 1))
else
  echo "  FAIL: Postgres tables not accessible — run scripts/setup.sh first"
  FAIL=$((FAIL + 1))
fi

ACCOUNT_COUNT=$(docker exec abm-postgres psql -U postgres -d abmdb -t -c "SELECT count(*) FROM accounts;" 2>/dev/null | tr -d ' ' || echo "0")
echo "  INFO: Accounts in DB: ${ACCOUNT_COUNT:-0}"

# ── External APIs ──────────────────────────────────────────────────────────
echo ""
echo "[ External APIs ]"

# Anthropic
if [[ -n "${ANTHROPIC_API_KEY:-}" && "${ANTHROPIC_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "Anthropic API" "curl -sf -H 'x-api-key: $ANTHROPIC_API_KEY' -H 'anthropic-version: 2023-06-01' https://api.anthropic.com/v1/models | grep -q 'claude'"
else
  skip "Anthropic API" "ANTHROPIC_API_KEY not set"
fi

# OpenAI
if [[ -n "${OPENAI_API_KEY:-}" && "${OPENAI_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "OpenAI API" "curl -sf -H 'Authorization: Bearer $OPENAI_API_KEY' https://api.openai.com/v1/models | grep -q 'text-embedding'"
else
  skip "OpenAI API" "OPENAI_API_KEY not set"
fi

# Cognism
if [[ -n "${COGNISM_API_KEY:-}" && "${COGNISM_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "Cognism API" "curl -sf -H 'Authorization: Bearer $COGNISM_API_KEY' ${COGNISM_API_BASE:-https://api.cognism.com/v1}/ping | grep -q 'ok'"
else
  skip "Cognism API" "COGNISM_API_KEY not set"
fi

# Apollo
if [[ -n "${APOLLO_API_KEY:-}" && "${APOLLO_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "Apollo API" "curl -sf -X POST ${APOLLO_API_BASE:-https://api.apollo.io/v1}/auth/health -H 'Content-Type: application/json' -d '{\"api_key\":\"$APOLLO_API_KEY\"}' | grep -q 'success'"
else
  skip "Apollo API" "APOLLO_API_KEY not set"
fi

# Clearbit
if [[ -n "${CLEARBIT_API_KEY:-}" && "${CLEARBIT_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "Clearbit API" "curl -sf -H 'Authorization: Bearer $CLEARBIT_API_KEY' 'https://person.clearbit.com/v2/people/find?email=alex@clearbit.com' | grep -q 'id'"
else
  skip "Clearbit API" "CLEARBIT_API_KEY not set"
fi

# HubSpot
if [[ -n "${HUBSPOT_ACCESS_TOKEN:-}" && "${HUBSPOT_ACCESS_TOKEN}" != *"REPLACE_ME"* ]]; then
  check "HubSpot API" "curl -sf -H 'Authorization: Bearer $HUBSPOT_ACCESS_TOKEN' https://api.hubapi.com/crm/v3/objects/companies?limit=1 | grep -q 'results'"
else
  skip "HubSpot API" "HUBSPOT_ACCESS_TOKEN not set"
fi

# 6sense
if [[ -n "${SIXSENSE_API_KEY:-}" && "${SIXSENSE_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "6sense API" "curl -sf -H 'Authorization: Bearer $SIXSENSE_API_KEY' ${SIXSENSE_API_BASE:-https://epsilon.6sense.com/v3}/health | grep -q 'ok'"
else
  skip "6sense API" "SIXSENSE_API_KEY not set"
fi

# Slack
if [[ -n "${SLACK_BOT_TOKEN:-}" && "${SLACK_BOT_TOKEN}" != *"REPLACE_ME"* ]]; then
  check "Slack API" "curl -sf -H 'Authorization: Bearer $SLACK_BOT_TOKEN' https://slack.com/api/auth.test | grep -q '\"ok\":true'"
else
  skip "Slack API" "SLACK_BOT_TOKEN not set"
fi

# Sendoso
if [[ -n "${SENDOSO_API_KEY:-}" && "${SENDOSO_API_KEY}" != *"REPLACE_ME"* ]]; then
  check "Sendoso API" "curl -sf -H 'Authorization: Bearer $SENDOSO_API_KEY' ${SENDOSO_API_BASE:-https://app.sendoso.com/api/v1}/account | grep -q 'id'"
else
  skip "Sendoso API" "SENDOSO_API_KEY not set"
fi

# LinkedIn
if [[ -n "${LINKEDIN_ACCESS_TOKEN:-}" && "${LINKEDIN_ACCESS_TOKEN}" != *"REPLACE_ME"* ]]; then
  check "LinkedIn Marketing API" "curl -sf -H 'Authorization: Bearer $LINKEDIN_ACCESS_TOKEN' 'https://api.linkedin.com/v2/me' | grep -q 'id'"
else
  skip "LinkedIn Marketing API" "LINKEDIN_ACCESS_TOKEN not set"
fi

# ── Summary ────────────────────────────────────────────────────────────────
echo ""
echo "==================================================================="
echo "  Results: PASS=$PASS | FAIL=$FAIL | SKIP=$SKIP"
if [[ $FAIL -eq 0 ]]; then
  echo "  Status: HEALTHY"
else
  echo "  Status: DEGRADED ($FAIL checks failed)"
fi
echo "==================================================================="
exit $FAIL
