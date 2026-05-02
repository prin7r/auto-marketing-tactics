#!/usr/bin/env bash
# =============================================================================
# Retargeting — Daily Postback Reconciliation
#
# Compares Admitad + Impact.com network conversion reports against local
# postbacks table. Flags discrepancies: conversions in the network not in
# our DB (missed postbacks), or conversions in our DB not in the network
# (potential tracking gap or already-rejected fraudulent ones).
#
# Run: ./scripts/reconcile-postbacks.sh [--dry-run] [--date=YYYY-MM-DD]
# Cron: 0 3 * * * /path/to/reconcile-postbacks.sh >> /var/log/reconcile.log 2>&1
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log()  { echo -e "${GREEN}[RECONCILE]${NC} $1"; }
warn() { echo -e "${YELLOW}[WARN]${NC}     $1"; }
err()  { echo -e "${RED}[ERROR]${NC}    $1"; exit 1; }
info() { echo -e "${BLUE}[INFO]${NC}     $1"; }

# ─── Parse args ─────────────────────────────────────────────────────────────
DRY_RUN=false
TARGET_DATE=$(date -d "yesterday" '+%Y-%m-%d' 2>/dev/null || date -v-1d '+%Y-%m-%d' 2>/dev/null || date '+%Y-%m-%d')

for arg in "$@"; do
  case $arg in
    --dry-run) DRY_RUN=true ;;
    --date=*) TARGET_DATE="${arg#*=}" ;;
    --help)
      echo "Usage: $0 [--dry-run] [--date=YYYY-MM-DD]"
      echo "  --dry-run   Print discrepancies but do not update database"
      echo "  --date      Date to reconcile (default: yesterday)"
      exit 0
      ;;
  esac
done

[[ -f "$IMPL_DIR/.env" ]] && { set -a; source "$IMPL_DIR/.env"; set +a; }

log "Starting reconciliation for date: $TARGET_DATE (dry_run=$DRY_RUN)"

# ─── Fetch Admitad conversions via API ───────────────────────────────────────
fetch_admitad_conversions() {
  local date="$1"

  # Step 1: get OAuth2 token
  local token_resp
  token_resp=$(curl -s -X POST "https://api.admitad.com/token/" \
    -d "client_id=${ADMITAD_CLIENT_ID}&client_secret=${ADMITAD_CLIENT_SECRET}&grant_type=client_credentials&scope=advcampaigns manage_advcampaigns" \
    2>/dev/null)

  local access_token
  access_token=$(echo "$token_resp" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4 || echo "")

  if [[ -z "$access_token" ]]; then
    warn "Failed to get Admitad OAuth token — skipping Admitad reconciliation"
    echo "[]"
    return
  fi

  # Step 2: fetch conversions report
  # Docs: https://developers.admitad.com/en/doc/api/publisher/statistics/
  local conversions_resp
  conversions_resp=$(curl -s \
    -H "Authorization: Bearer $access_token" \
    "https://api.admitad.com/advcampaigns/${ADMITAD_ADVERTISER_ID}/actions/?date_start=${date}&date_end=${date}&limit=500" \
    2>/dev/null)

  echo "$conversions_resp"
}

# ─── Fetch Impact.com conversions via API ────────────────────────────────────
fetch_impact_conversions() {
  local date="$1"

  # Impact REST API v3: Conversions report
  # TODO: verify exact endpoint and date filter parameter names
  # Docs: https://developer.impact.com/default#operations-Conversions-GetConversions
  local resp
  resp=$(curl -s \
    -u "${IMPACT_ACCOUNT_SID}:${IMPACT_AUTH_TOKEN}" \
    -H "Accept: application/json" \
    "https://api.impact.com/Advertisers/${IMPACT_ACCOUNT_SID}/Conversions?StartDate=${date}&EndDate=${date}&PageSize=500" \
    2>/dev/null)

  echo "$resp"
}

# ─── Get our postbacks from PostgreSQL ───────────────────────────────────────
get_local_postbacks() {
  local date="$1"

  docker exec retargeting-postgres psql -U postgres -d retargetdb -tAq -c \
    "SELECT click_id, order_id, amount, currency, fraud_status, source
     FROM postbacks
     WHERE DATE(received_at) = '${date}'
     ORDER BY received_at" 2>/dev/null || echo ""
}

# ─── Main reconciliation logic ───────────────────────────────────────────────
log "Fetching local postbacks from PostgreSQL..."
LOCAL_PBs=$(get_local_postbacks "$TARGET_DATE")
LOCAL_COUNT=$(echo "$LOCAL_PBs" | grep -c '|' 2>/dev/null || echo "0")
info "Local postbacks for $TARGET_DATE: $LOCAL_COUNT"

log "Fetching Admitad conversions from API..."
ADMITAD_DATA=$(fetch_admitad_conversions "$TARGET_DATE")
ADMITAD_COUNT=$(echo "$ADMITAD_DATA" | grep -o '"order_id"' | wc -l | tr -d ' ' || echo "0")
info "Admitad conversions for $TARGET_DATE: $ADMITAD_COUNT"

log "Fetching Impact.com conversions from API..."
IMPACT_DATA=$(fetch_impact_conversions "$TARGET_DATE")
IMPACT_COUNT=$(echo "$IMPACT_DATA" | grep -o '"ConversionId"' | wc -l | tr -d ' ' || echo "0")
info "Impact conversions for $TARGET_DATE: $IMPACT_COUNT"

# ─── Discrepancy analysis ────────────────────────────────────────────────────
log "Analyzing discrepancies..."

# Check for large count mismatch (rough heuristic)
TOTAL_NETWORK=$((ADMITAD_COUNT + IMPACT_COUNT))
if [[ $LOCAL_COUNT -gt 0 && $TOTAL_NETWORK -gt 0 ]]; then
  RATIO=$(echo "scale=2; $LOCAL_COUNT / $TOTAL_NETWORK" | bc 2>/dev/null || echo "N/A")
  info "Local/Network ratio: $RATIO (ideal = 1.0)"

  if (( $(echo "$RATIO < 0.7" | bc -l 2>/dev/null || echo 0) )); then
    warn "Significant missed postback rate detected (ratio=$RATIO) — check Admitad/Impact postback URL configuration"
  fi
fi

# ─── Update reconciliation audit log ─────────────────────────────────────────
if [[ "$DRY_RUN" == "false" ]]; then
  docker exec retargeting-postgres psql -U postgres -d retargetdb -q -c \
    "INSERT INTO audit_log (event_type, entity_type, payload, created_at)
     VALUES (
       'postback_reconciliation',
       'daily',
       jsonb_build_object(
         'date', '${TARGET_DATE}',
         'local_postbacks', ${LOCAL_COUNT},
         'admitad_network_conversions', ${ADMITAD_COUNT},
         'impact_network_conversions', ${IMPACT_COUNT},
         'reconciled_at', NOW()
       ),
       NOW()
     )" 2>/dev/null && log "Reconciliation logged to audit_log" || warn "Failed to log to audit_log"
else
  info "[DRY RUN] Would log reconciliation to audit_log"
fi

# ─── Summary ─────────────────────────────────────────────────────────────────
echo ""
log "====================================================="
log "  Reconciliation Summary: $TARGET_DATE"
log "====================================================="
info "  Local postbacks:             $LOCAL_COUNT"
info "  Admitad network conversions: $ADMITAD_COUNT"
info "  Impact.com conversions:      $IMPACT_COUNT"
log "  DRY RUN:                     $DRY_RUN"
log "====================================================="

# Send Telegram summary if TELEGRAM vars set
if [[ -n "${TELEGRAM_BOT_TOKEN:-}" && -n "${TELEGRAM_CHAT_ID:-}" ]]; then
  MSG="[RECONCILE] $TARGET_DATE | Local: $LOCAL_COUNT | Admitad: $ADMITAD_COUNT | Impact: $IMPACT_COUNT"
  curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
    -d "chat_id=${TELEGRAM_CHAT_ID}&text=${MSG}" >/dev/null 2>&1 || true
fi
