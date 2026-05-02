#!/usr/bin/env bash
# warmup-domain.sh — Email domain warm-up schedule runner
# Sends progressively larger volumes to the engaged segment daily.
# Uses Postmark or Unisender depending on geo_market target.
#
# Usage:
#   bash scripts/warmup-domain.sh --domain yourdomain.com --daily-limit 500 --esp postmark
#   bash scripts/warmup-domain.sh --domain yourdomain.ru --daily-limit 1000 --esp unisender --market RU
#
# Category: 09-email-sms-messengers | impl-1 | April 2026
set -euo pipefail

IMPL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()   { echo -e "${GREEN}[WARMUP]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARMUP][WARN]${NC} $*"; }
error() { echo -e "${RED}[WARMUP][ERROR]${NC} $*" >&2; }

# ─── Parse arguments ───────────────────────────────────────────────────────
DOMAIN=""
DAILY_LIMIT=500
ESP="postmark"
MARKET="GLOBAL"
DRY_RUN=false

while [[ $# -gt 0 ]]; do
  case $1 in
    --domain)       DOMAIN="$2";       shift 2 ;;
    --daily-limit)  DAILY_LIMIT="$2";  shift 2 ;;
    --esp)          ESP="$2";          shift 2 ;;
    --market)       MARKET="$2";       shift 2 ;;
    --dry-run)      DRY_RUN=true;      shift ;;
    *) error "Unknown argument: $1"; exit 1 ;;
  esac
done

if [ -z "$DOMAIN" ]; then
  error "Usage: bash warmup-domain.sh --domain yourdomain.com [--daily-limit 500] [--esp postmark] [--market GLOBAL] [--dry-run]"
  exit 1
fi

source "${IMPL_DIR}/.env" 2>/dev/null || true

log "Domain Warm-Up Script"
log "Domain: ${DOMAIN}"
log "Starting daily limit: ${DAILY_LIMIT}/day"
log "ESP: ${ESP} | Market: ${MARKET}"
log "Dry run: ${DRY_RUN}"
echo ""

# ─── Gmail Feb 2024 compliance check first ─────────────────────────────────
log "Running deliverability gate before warm-up..."
if ! ${DRY_RUN} && command -v npx &>/dev/null; then
  GATE=$(npx ts-node "${IMPL_DIR}/ai-scripts/deliverability-gate.ts" --domain "${DOMAIN}" --esp "${ESP}" 2>&1) || {
    error "Deliverability gate FAILED. Fix issues before starting warm-up."
    echo "$GATE"
    exit 1
  }
  log "Deliverability gate: PASSED"
else
  warn "Dry run mode — skipping deliverability gate"
fi

# ─── Warm-up schedule (Gmail/Yahoo Feb 2024 best practices) ───────────────
# Always start small; never send to cold list from day 1
declare -a SCHEDULE=(
  "1:500"
  "2:1000"
  "3:2000"
  "4:4000"
  "5:7000"
  "6:10000"
  "7:15000"
  "8:20000"
  "9:30000"
  "10:40000"
  "11:60000"
  "12:80000"
  "13:100000"
  "14:150000"
)

log ""
log "=== 14-Day Warm-Up Schedule for ${DOMAIN} ==="
log ""
printf "%-6s %-12s %-20s %-30s\n" "Day" "Volume/Day" "Segment" "Notes"
printf "%-6s %-12s %-20s %-30s\n" "---" "----------" "-------" "-----"
for entry in "${SCHEDULE[@]}"; do
  day="${entry%%:*}"
  vol="${entry##*:}"

  if   [ "$day" -le 2 ];  then segment="opened <30 days"
  elif [ "$day" -le 4 ];  then segment="opened <60 days"
  elif [ "$day" -le 7 ];  then segment="opened <90 days"
  elif [ "$day" -le 10 ]; then segment="engaged <180 days"
  else                         segment="full active list"
  fi

  if   [ "$day" -eq 1 ]; then note="Start here — most engaged only"
  elif [ "$day" -le 3 ]; then note="Monitor Postmaster daily"
  elif [ "$day" -eq 7 ]; then note="Check complaint rate (<0.08%)"
  elif [ "$day" -eq 14 ]; then note="Scale by 50%/wk after this"
  else                        note=""
  fi

  printf "%-6s %-12s %-20s %-30s\n" "${day}" "${vol}" "${segment}" "${note}"
done

echo ""
log "Compliance rules during warm-up:"
log "  1. NEVER send to non-opted-in contacts during warm-up"
log "  2. Check Google Postmaster Tools DAILY at https://postmaster.google.com"
log "  3. Stop if bounce rate > 2% or spam rate > 0.08%"
log "  4. All emails must include List-Unsubscribe-Post header (Gmail Feb 2024)"
log "  5. SPF + DKIM + DMARC must be verified before Day 1"
log ""

# ─── Get current warm-up day from Postgres ────────────────────────────────
WARMUP_DAY=1

if ! ${DRY_RUN}; then
  WARMUP_DAY=$(docker exec impl1_postgres psql \
    -U "${POSTGRES_USER:-impl1}" \
    -d "${POSTGRES_DB:-impl1_n8n}" \
    -t -c "SELECT COALESCE(warmup_day, 1) FROM (SELECT MAX(day) as warmup_day FROM audit_log WHERE action='warmup_send' AND metadata->>'domain'='${DOMAIN}') t" \
    2>/dev/null | tr -d ' ' || echo "1")
  WARMUP_DAY="${WARMUP_DAY:-1}"
fi

log "Current warm-up day: ${WARMUP_DAY}"

# Get today's target volume
TARGET_VOL=$DAILY_LIMIT
for entry in "${SCHEDULE[@]}"; do
  if [ "${entry%%:*}" -eq "$WARMUP_DAY" ]; then
    TARGET_VOL="${entry##*:}"
    break
  fi
done

# Cap at the configured daily limit
TARGET_VOL=$(( TARGET_VOL < DAILY_LIMIT ? TARGET_VOL : DAILY_LIMIT ))

log "Today's send target: ${TARGET_VOL} emails to engaged segment"

# ─── Trigger warm-up send via n8n webhook ─────────────────────────────────
N8N_WEBHOOK="${N8N_WEBHOOK_URL:-http://localhost:5678}"
WARMUP_PAYLOAD=$(cat <<JSON
{
  "action": "warmup_send",
  "domain": "${DOMAIN}",
  "esp": "${ESP}",
  "market": "${MARKET}",
  "day": ${WARMUP_DAY},
  "target_volume": ${TARGET_VOL},
  "segment": "engaged_${WARMUP_DAY <= 2 ? '30' : WARMUP_DAY <= 4 ? '60' : '90'}_days"
}
JSON
)

if ${DRY_RUN}; then
  warn "DRY RUN — would POST to n8n:"
  echo "$WARMUP_PAYLOAD"
else
  log "Triggering warm-up send via n8n..."
  HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
    -X POST \
    -H "Content-Type: application/json" \
    -d "$WARMUP_PAYLOAD" \
    "${N8N_WEBHOOK}/webhook/warmup-send" 2>/dev/null || echo "0")

  if [ "$HTTP_STATUS" = "200" ] || [ "$HTTP_STATUS" = "202" ]; then
    log "Warm-up send triggered successfully (HTTP ${HTTP_STATUS})"
  else
    warn "n8n webhook returned HTTP ${HTTP_STATUS} — verify warmup workflow is imported and active"
  fi

  # Log to Postgres
  docker exec impl1_postgres psql \
    -U "${POSTGRES_USER:-impl1}" \
    -d "${POSTGRES_DB:-impl1_n8n}" \
    -c "INSERT INTO audit_log (action, entity_type, entity_id, metadata) VALUES ('warmup_send', 'domain', '${DOMAIN}', '{\"day\":${WARMUP_DAY},\"target\":${TARGET_VOL},\"esp\":\"${ESP}\"}')" \
    2>/dev/null || warn "Could not log to audit_log"
fi

echo ""
log "=== Post-Send Checklist ==="
log "  [ ] Check Google Postmaster Tools: https://postmaster.google.com"
log "  [ ] Bounce rate < 2% (stop if higher)"
log "  [ ] Spam rate < 0.08% (stop if higher)"
log "  [ ] Open rate > 15% (good signal; below 10% = segment quality issue)"
if [ "$MARKET" = "RU" ]; then
  log "  [ ] Yandex.Mail Postmaster: https://postmaster.yandex.ru"
  log "  [ ] Mail.ru Postmaster: https://postmaster.mail.ru"
fi
echo ""
log "Run again tomorrow: bash scripts/warmup-domain.sh --domain ${DOMAIN} --esp ${ESP} --market ${MARKET}"
