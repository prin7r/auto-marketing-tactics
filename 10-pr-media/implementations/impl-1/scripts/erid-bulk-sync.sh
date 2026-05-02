#!/usr/bin/env bash
# erid-bulk-sync.sh — Sync past campaigns to ОРД ERID registration
# Used when importing existing campaigns that lack ERID tokens.
# Also generates ЕРИР reporting reminders for campaigns nearing 30-day deadline.
#
# Usage:
#   ./scripts/erid-bulk-sync.sh [--dry-run] [--days=30] [--platform=mts|vk]
#   --dry-run    Show what would be registered without calling ОРД API
#   --days=N     Sync campaigns from last N days (default: 30)
#   --platform   ОРД platform (default: mts)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# Load .env
if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  source "$ROOT_DIR/.env"
  set +a
fi

DRY_RUN=false
DAYS=30
PLATFORM="mts"

for arg in "$@"; do
  case $arg in
    --dry-run) DRY_RUN=true ;;
    --days=*) DAYS="${arg#*=}" ;;
    --platform=*) PLATFORM="${arg#*=}" ;;
  esac
done

echo "═══════════════════════════════════════════════════════════"
echo "  ERID Bulk Sync — ФЗ-38 Compliance Catch-up"
echo "  Platform: $PLATFORM ОРД"
echo "  Lookback: $DAYS days"
echo "  Mode: $([ "$DRY_RUN" = true ] && echo 'DRY RUN' || echo 'LIVE')"
echo "═══════════════════════════════════════════════════════════"
echo ""

# ─── Validate ОРД credentials ─────────────────────────────────────────────────

if ! $DRY_RUN; then
  if [ "$PLATFORM" = "mts" ]; then
    if [ -z "${ORD_MTS_CLIENT_ID:-}" ] || [ -z "${ORD_MTS_CLIENT_SECRET:-}" ]; then
      echo "✗ ORD_MTS_CLIENT_ID and ORD_MTS_CLIENT_SECRET must be set"
      echo "  Register at https://ord.mts.ru and add credentials to .env"
      exit 1
    fi
  fi
fi

# ─── Step 1: Find campaigns without ERID ─────────────────────────────────────

echo "▶ Querying campaigns without ERID (last $DAYS days)..."

CAMPAIGNS_JSON=$(docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
  psql -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" \
  --csv -t -c \
  "SELECT campaign_id, influencer_handle, platform, product_name, campaign_budget_rub, campaign_start_date, campaign_end_date, created_at FROM campaigns WHERE erid_token IS NULL AND status IN ('pending_erid','published') AND created_at >= NOW() - INTERVAL '${DAYS} days' ORDER BY created_at;" \
  2>/dev/null || echo "")

if [ -z "$CAMPAIGNS_JSON" ]; then
  echo "  ✓ No campaigns without ERID found in the last $DAYS days"
else
  CAMPAIGN_COUNT=$(echo "$CAMPAIGNS_JSON" | grep -c ',' || echo "0")
  echo "  Found $CAMPAIGN_COUNT campaign(s) without ERID"

  if $DRY_RUN; then
    echo ""
    echo "DRY RUN — Campaigns that would be registered:"
    echo "$CAMPAIGNS_JSON"
  else
    echo ""
    echo "  ⚠ Processing these campaigns through ОРД ERID registration..."
    echo "  Fine exposure if unresolved: ₽100,000–500,000 per campaign"
    echo ""

    # Export for Deno script
    echo "$CAMPAIGNS_JSON" > /tmp/pr-campaigns-no-erid.csv

    # Call the Deno erid-register script for bulk processing
    if command -v deno &>/dev/null; then
      deno run --allow-net --allow-env --allow-read \
        "$ROOT_DIR/ai-scripts/erid-register.ts" \
        --bulk-sync=/tmp/pr-campaigns-no-erid.csv \
        --ord="$PLATFORM" \
        || echo "  ⚠ Bulk sync encountered errors — check /tmp/erid-sync-errors.json"
    else
      echo "  ⚠ Deno not installed — cannot auto-register. Process manually at ord.mts.ru"
      echo "  Campaign data saved to /tmp/pr-campaigns-no-erid.csv"
    fi
  fi
fi

# ─── Step 2: ЕРИР reporting reminders ────────────────────────────────────────

echo ""
echo "▶ Checking ЕРИР reporting deadlines (30-day window)..."

OVERDUE=$(docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
  psql -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" \
  --csv -t -c \
  "SELECT campaign_id, erid_token, platform, erir_due_date, (erir_due_date - NOW())::int AS days_remaining FROM campaigns WHERE status='published' AND erid_token IS NOT NULL AND erir_filed_at IS NULL AND erir_due_date IS NOT NULL ORDER BY erir_due_date;" \
  2>/dev/null || echo "")

if [ -z "$OVERDUE" ]; then
  echo "  ✓ No pending ЕРИР reports"
else
  echo ""
  echo "  ЕРИР reports pending (must file within 30 days of campaign end):"
  echo ""
  echo "$OVERDUE" | while IFS=',' read -r camp_id erid platform due_date days_remaining; do
    days_clean=$(echo "$days_remaining" | tr -d '"' | tr -d '[:space:]')
    if [ "${days_clean:-999}" -lt 0 ] 2>/dev/null; then
      echo "  ❌ OVERDUE: Campaign $camp_id — ERID $erid — Due: $due_date — ${days_clean} days past deadline"
    elif [ "${days_clean:-999}" -le 5 ] 2>/dev/null; then
      echo "  🔴 URGENT (${days_clean}d): Campaign $camp_id — ERID $erid — Due: $due_date"
    elif [ "${days_clean:-999}" -le 10 ] 2>/dev/null; then
      echo "  🟡 SOON (${days_clean}d): Campaign $camp_id — ERID $erid — Due: $due_date"
    else
      echo "  ✓ OK (${days_clean}d left): Campaign $camp_id — ERID $erid — Due: $due_date"
    fi
  done
  echo ""
  echo "  File ЕРИР reports at: https://erir.fed.ru"
  echo "  Required fields: ERID, campaign dates, actual reach, spend (₽)"
fi

# ─── Step 3: Compliance rate summary ─────────────────────────────────────────

echo ""
echo "▶ Overall ERID Compliance Summary..."

docker compose -f "$ROOT_DIR/docker-compose.yml" exec -T postgres \
  psql -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" \
  -c \
  "SELECT
    COUNT(*) AS total_campaigns,
    COUNT(*) FILTER (WHERE erid_token IS NOT NULL) AS with_erid,
    COUNT(*) FILTER (WHERE erid_token IS NULL) AS without_erid,
    ROUND(COUNT(*) FILTER (WHERE erid_token IS NOT NULL) * 100.0 / NULLIF(COUNT(*), 0), 1) AS compliance_rate_pct,
    COUNT(*) FILTER (WHERE erir_filed_at IS NOT NULL) AS erir_filed,
    COUNT(*) FILTER (WHERE erir_due_date < NOW() AND erir_filed_at IS NULL) AS erir_overdue
  FROM campaigns
  WHERE created_at >= NOW() - INTERVAL '90 days';" \
  2>/dev/null || echo "  (DB query failed)"

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  ERID Bulk Sync Complete"
echo "═══════════════════════════════════════════════════════════"
echo ""
echo "  Non-compliance fines (ФЗ-38, enforced by Роскомнадзор):"
echo "  ₽100,000–300,000 per post missing ERID"
echo "  ₽100,000–500,000 missing advertiser identification"
echo "  ₽200,000–500,000 failure to file ЕРИР report"
echo "  Up to ₽1,000,000 + activity suspension for repeated violations"
echo ""
echo "  Register ERID at: https://ord.mts.ru (free)"
echo "  File ЕРИР reports at: https://erir.fed.ru"
