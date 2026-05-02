#!/usr/bin/env bash
# CRM Orchestration + BI — Health Check
# Checks all services + CRM API connectivity
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

source "$IMPL_DIR/.env" 2>/dev/null || true

OK=0; WARN=0; FAIL=0
GREEN="\033[0;32m"; YELLOW="\033[1;33m"; RED="\033[0;31m"; NC="\033[0m"

check_ok()   { echo -e "  ${GREEN}OK${NC}  $1"; ((OK++));   }
check_warn() { echo -e "  ${YELLOW}WARN${NC} $1"; ((WARN++)); }
check_fail() { echo -e "  ${RED}FAIL${NC} $1"; ((FAIL++)); }

echo "=== CRM Orchestration + BI — Health Check ==="
echo ""

# ── Docker services ────────────────────────────────────────────────────────────
echo "--- Docker Services ---"
for svc in crm-postgres crm-redis crm-n8n crm-metabase; do
  status=$(docker inspect --format='{{.State.Status}}' "$svc" 2>/dev/null || echo "not_found")
  health=$(docker inspect --format='{{.State.Health.Status}}' "$svc" 2>/dev/null || echo "")
  if [[ "$status" == "running" ]]; then
    if [[ "$health" == "healthy" || -z "$health" ]]; then
      check_ok "$svc: running"
    else
      check_warn "$svc: running but health=$health"
    fi
  else
    check_fail "$svc: $status"
  fi
done

# ── Postgres connectivity ──────────────────────────────────────────────────────
echo ""
echo "--- Postgres ---"
if docker exec crm-postgres pg_isready -U postgres &>/dev/null; then
  check_ok "postgres: accepting connections"
else
  check_fail "postgres: not ready"
fi

# Check databases exist
for db in crmdb n8n; do
  if docker exec crm-postgres psql -U postgres -lqt 2>/dev/null | cut -d'|' -f1 | grep -qw "$db"; then
    check_ok "database '$db' exists"
  else
    check_warn "database '$db' missing — run setup.sh"
  fi
done

# ── n8n API ────────────────────────────────────────────────────────────────────
echo ""
echo "--- n8n ---"
if curl -sf -u "${N8N_BASIC_AUTH_USER:-admin}:${N8N_BASIC_AUTH_PASSWORD:-}" \
    http://localhost:5678/healthz &>/dev/null; then
  check_ok "n8n: /healthz responding"
else
  check_fail "n8n: not reachable at localhost:5678"
fi

# Check workflows imported
WF_COUNT=$(curl -sf -u "${N8N_BASIC_AUTH_USER:-admin}:${N8N_BASIC_AUTH_PASSWORD:-}" \
  "http://localhost:5678/api/v1/workflows" 2>/dev/null | python3 -c "import sys,json; print(len(json.load(sys.stdin).get('data',[])))" 2>/dev/null || echo "0")
if [[ "$WF_COUNT" -ge 3 ]]; then
  check_ok "n8n: $WF_COUNT workflows imported"
elif [[ "$WF_COUNT" -ge 1 ]]; then
  check_warn "n8n: only $WF_COUNT/3 workflows imported"
else
  check_warn "n8n: 0 workflows — run setup.sh or import manually"
fi

# ── Metabase ───────────────────────────────────────────────────────────────────
echo ""
echo "--- Metabase ---"
MB_STATUS=$(curl -sf http://localhost:3000/api/health 2>/dev/null | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('status','unknown'))" 2>/dev/null || echo "unreachable")
if [[ "$MB_STATUS" == "ok" ]]; then
  check_ok "metabase: healthy"
else
  check_warn "metabase: $MB_STATUS"
fi

# ── External API checks ────────────────────────────────────────────────────────
echo ""
echo "--- External APIs ---"

# HubSpot
if [[ -n "${HUBSPOT_ACCESS_TOKEN:-}" && "${HUBSPOT_ACCESS_TOKEN}" != *"REPLACE_ME"* ]]; then
  HS_CODE=$(curl -so /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $HUBSPOT_ACCESS_TOKEN" \
    "https://api.hubapi.com/crm/v3/objects/contacts?limit=1" 2>/dev/null || echo "0")
  if [[ "$HS_CODE" == "200" ]]; then
    check_ok "HubSpot v3 API: authenticated"
  else
    check_fail "HubSpot v3 API: HTTP $HS_CODE (check HUBSPOT_ACCESS_TOKEN)"
  fi
else
  check_warn "HubSpot: token not configured"
fi

# amoCRM
if [[ -n "${AMOCRM_ACCESS_TOKEN:-}" && "${AMOCRM_ACCESS_TOKEN}" != *"REPLACE_ME"* ]]; then
  AMO_CODE=$(curl -so /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $AMOCRM_ACCESS_TOKEN" \
    "https://${AMOCRM_SUBDOMAIN:-mycompany}.amocrm.ru/api/v4/account" 2>/dev/null || echo "0")
  if [[ "$AMO_CODE" == "200" ]]; then
    check_ok "amoCRM v4 API: authenticated"
  else
    check_fail "amoCRM v4 API: HTTP $AMO_CODE"
  fi
else
  check_warn "amoCRM: token not configured"
fi

# Bitrix24
if [[ -n "${BITRIX24_WEBHOOK_INBOUND:-}" && "${BITRIX24_WEBHOOK_INBOUND}" != *"REPLACE_ME"* ]]; then
  B24_CODE=$(curl -so /dev/null -w "%{http_code}" \
    "${BITRIX24_WEBHOOK_INBOUND}app.info.json" 2>/dev/null || echo "0")
  if [[ "$B24_CODE" == "200" ]]; then
    check_ok "Bitrix24 webhook: responding"
  else
    check_fail "Bitrix24 webhook: HTTP $B24_CODE"
  fi
else
  check_warn "Bitrix24: webhook not configured"
fi

# Clearbit
if [[ -n "${CLEARBIT_API_KEY:-}" && "${CLEARBIT_API_KEY}" != *"REPLACE_ME"* ]]; then
  CB_CODE=$(curl -so /dev/null -w "%{http_code}" \
    -H "Authorization: Bearer $CLEARBIT_API_KEY" \
    "https://person.clearbit.com/v2/people/find?email=test@example.com" 2>/dev/null || echo "0")
  if [[ "$CB_CODE" == "200" || "$CB_CODE" == "404" ]]; then
    check_ok "Clearbit API: authenticated (HTTP $CB_CODE)"
  else
    check_warn "Clearbit API: HTTP $CB_CODE"
  fi
else
  check_warn "Clearbit: key not configured"
fi

# ── Summary ────────────────────────────────────────────────────────────────────
echo ""
echo "=== Summary: OK=$OK WARN=$WARN FAIL=$FAIL ==="
if [[ "$FAIL" -gt 0 ]]; then
  echo "  FAILED checks detected. See above."
  exit 1
elif [[ "$WARN" -gt 0 ]]; then
  echo "  Some warnings — stack is partially operational."
  exit 0
else
  echo "  All checks passed."
  exit 0
fi
