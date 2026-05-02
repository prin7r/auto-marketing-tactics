#!/usr/bin/env bash
# erid-batch-register.sh — Batch ERID registration and monthly impression reporting
#
# Usage:
#   ./scripts/erid-batch-register.sh register   — register all pending creatives with ОРД
#   ./scripts/erid-batch-register.sh report      — submit monthly impression report to ОРД
#   ./scripts/erid-batch-register.sh status      — show current ERID token status
#
# ФЗ-38 compliance: All RU ad materials require ERID token from ОРД.
# Fine for non-compliance: up to ₽500 000 per material.
# Monthly impression reports must be submitted by 30th of following month.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

# Load .env
if [ -f "$IMPL_DIR/.env" ]; then
  set -a
  source "$IMPL_DIR/.env"
  set +a
fi

COMMAND="${1:-status}"
REPORT_DATE="${2:-$(date -d 'last month' '+%Y-%m' 2>/dev/null || date -v -1m '+%Y-%m')}"  # previous month

PG_CMD="docker exec social_targeting_postgres psql -U ${POSTGRES_USER:-cosmos} -d ${POSTGRES_DB:-social_targeting}"
ORD_BASE="https://ord.vk.com/api/v1"  # TODO: verify from VK ОРД docs

# ── Helpers ───────────────────────────────────────────────────────────────────
pg_query() {
  docker exec social_targeting_postgres psql \
    -U "${POSTGRES_USER:-cosmos}" \
    -d "${POSTGRES_DB:-social_targeting}" \
    -tAc "$1" 2>/dev/null
}

ord_request() {
  local method="$1"
  local path="$2"
  local body="${3:-}"

  if [ "$method" = "GET" ]; then
    curl -sf \
      -H "Authorization: Bearer ${VK_ORD_TOKEN}" \
      -H "Content-Type: application/json" \
      "${ORD_BASE}${path}"
  else
    curl -sf \
      -X "$method" \
      -H "Authorization: Bearer ${VK_ORD_TOKEN}" \
      -H "Content-Type: application/json" \
      -d "$body" \
      "${ORD_BASE}${path}"
  fi
}

# ── STATUS command ─────────────────────────────────────────────────────────────
if [ "$COMMAND" = "status" ]; then
  echo ""
  echo "── ERID Token Status ──────────────────────────────────────────"

  TOTAL=$(pg_query "SELECT COUNT(*) FROM erid_tokens;" || echo "0")
  ACTIVE=$(pg_query "SELECT COUNT(*) FROM erid_tokens WHERE status='active';" || echo "0")
  PENDING=$(pg_query "SELECT COUNT(*) FROM erid_tokens WHERE status='pending';" || echo "0")
  UNREPORTED=$(pg_query "SELECT COUNT(*) FROM erid_tokens WHERE status='active' AND (last_reported_at IS NULL OR last_reported_at < DATE_TRUNC('month', NOW()));" || echo "0")

  echo "  Total tokens:     $TOTAL"
  echo "  Active:           $ACTIVE"
  echo "  Pending:          $PENDING"
  echo "  Unreported (this month): $UNREPORTED"

  if [ "$UNREPORTED" -gt 0 ]; then
    echo ""
    echo "  ⚠  $UNREPORTED tokens need monthly impression report"
    echo "  Run: ./scripts/erid-batch-register.sh report"
  fi

  echo ""
  echo "── Recent ERID Tokens ─────────────────────────────────────────"
  pg_query "SELECT creative_id, platform, erid_token, status, registered_at::date FROM erid_tokens ORDER BY registered_at DESC LIMIT 10;" | \
    column -t -s "|" 2>/dev/null || true

  echo ""
  exit 0
fi

# ── REGISTER command ──────────────────────────────────────────────────────────
if [ "$COMMAND" = "register" ]; then
  echo ""
  echo "── Batch ERID Registration ────────────────────────────────────"
  echo "  Checking for unregistered creatives ..."

  # Get campaigns without ERID tokens from campaigns table
  UNREGISTERED=$(pg_query "
    SELECT c.creative_id, c.campaign_name, c.platform
    FROM campaigns c
    LEFT JOIN erid_tokens e ON e.creative_id = c.creative_id
    WHERE c.platform IN ('vk', 'telegram', 'ok')
      AND c.status = 'active'
      AND e.id IS NULL
    LIMIT 50;
  " || echo "")

  if [ -z "$UNREGISTERED" ]; then
    echo "  All active RU campaigns have ERID tokens. Nothing to register."
    exit 0
  fi

  echo "  Found unregistered creatives:"
  echo "$UNREGISTERED"
  echo ""

  # Process each unregistered creative
  while IFS='|' read -r creative_id campaign_name platform; do
    creative_id=$(echo "$creative_id" | xargs)
    campaign_name=$(echo "$campaign_name" | xargs)
    platform=$(echo "$platform" | xargs)

    if [ -z "$creative_id" ]; then continue; fi

    echo "  Registering: $creative_id ($campaign_name) on $platform ..."

    # Call n8n ERID workflow webhook
    RESPONSE=$(curl -sf \
      -X POST \
      -H "Content-Type: application/json" \
      -d "{
        \"creative_id\": \"${creative_id}\",
        \"ad_name\": \"${campaign_name}\",
        \"ad_text\": \"TODO: fetch from campaigns table or pass explicitly\",
        \"platform\": \"${platform}\",
        \"advertiser_inn\": \"${ORD_INN}\"
      }" \
      "http://localhost:5678/webhook/erid-register" 2>/dev/null || echo "error")

    if echo "$RESPONSE" | grep -q '"status":"received"'; then
      echo "  ✓ Registration queued for $creative_id"
    else
      echo "  ✗ Registration failed for $creative_id: $RESPONSE"
    fi

    sleep 1  # Rate limiting
  done <<< "$UNREGISTERED"

  echo ""
  echo "  Registration batch complete. Check Slack/Telegram for ERID tokens."
  exit 0
fi

# ── REPORT command ────────────────────────────────────────────────────────────
if [ "$COMMAND" = "report" ]; then
  echo ""
  echo "── Monthly ОРД Impression Report — ${REPORT_DATE} ─────────────"
  echo "  ФЗ-38 requirement: report by 30th of following month"
  echo ""

  if [ -z "${VK_ORD_TOKEN:-}" ]; then
    echo "  ERROR: VK_ORD_TOKEN not set — cannot submit ОРД report"
    exit 1
  fi

  # Get tokens needing reporting for the period
  TOKENS=$(pg_query "
    SELECT erid_token, ord_creative_id, creative_id, platform,
           COALESCE(
             (SELECT SUM(impressions) FROM campaigns WHERE creative_id = e.creative_id
              AND created_at >= '${REPORT_DATE}-01'::date
              AND created_at < ('${REPORT_DATE}-01'::date + INTERVAL '1 month')),
             0
           ) as impressions
    FROM erid_tokens e
    WHERE status = 'active'
      AND (last_reported_at IS NULL
           OR last_reported_at < '${REPORT_DATE}-01'::date + INTERVAL '1 month')
    ORDER BY registered_at;
  " || echo "")

  if [ -z "$TOKENS" ]; then
    echo "  No tokens require reporting for ${REPORT_DATE}"
    exit 0
  fi

  REPORTED=0
  FAILED=0

  while IFS='|' read -r erid_token ord_creative_id creative_id platform impressions; do
    erid_token=$(echo "$erid_token" | xargs)
    ord_creative_id=$(echo "$ord_creative_id" | xargs)
    creative_id=$(echo "$creative_id" | xargs)
    impressions=$(echo "$impressions" | xargs)

    if [ -z "$erid_token" ]; then continue; fi

    echo "  Reporting: ERID=${erid_token} impressions=${impressions} ..."

    # Submit to VK ОРД
    # TODO: verify statistics endpoint from VK ОРД API docs
    RESPONSE=$(ord_request "POST" "/statistics" "{
      \"ord_creative_id\": \"${ord_creative_id}\",
      \"erid\": \"${erid_token}\",
      \"period\": \"${REPORT_DATE}\",
      \"impressions\": ${impressions}
    }" 2>/dev/null || echo "error")

    if echo "$RESPONSE" | grep -qE '"status":|"success":|"ok"'; then
      # Update last_reported_at in DB
      pg_query "UPDATE erid_tokens SET last_reported_at = NOW(), last_reported_impressions = ${impressions} WHERE erid_token = '${erid_token}';" > /dev/null
      echo "  ✓ Reported ${erid_token} (${impressions} impressions)"
      REPORTED=$((REPORTED + 1))
    else
      echo "  ✗ Failed ${erid_token}: $RESPONSE"
      FAILED=$((FAILED + 1))
    fi

    sleep 0.5  # Rate limiting
  done <<< "$TOKENS"

  echo ""
  echo "── Report Summary ─────────────────────────────────────────────"
  echo "  Period:   ${REPORT_DATE}"
  echo "  Reported: $REPORTED"
  echo "  Failed:   $FAILED"

  if [ "$FAILED" -gt 0 ]; then
    echo ""
    echo "  ⚠  $FAILED submissions failed — retry or contact ОРД support"
    exit 1
  else
    echo "  ✓ Monthly impression report submitted to ОРД"
  fi

  exit 0
fi

# ── Unknown command ───────────────────────────────────────────────────────────
echo "Usage: $0 {register|report|status} [YYYY-MM]"
echo ""
echo "  register         — register pending RU creatives with VK ОРД"
echo "  report [YYYY-MM] — submit monthly impression report (default: last month)"
echo "  status           — show current ERID token status"
exit 1
