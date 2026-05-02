#!/usr/bin/env bash
# erid-for-promo-posts.sh — Generate eRID tokens for Russian promotional posts
#
# Context:
#   Russian Federal Law FZ-38 ("On Advertising") since September 2023 requires
#   all paid promotional content in Russia to include an eRID (Electronic Register
#   of Internet Advertising) token. Organic/editorial content does NOT require eRID.
#
# eRID sources:
#   - ОРД Яндекс (ord.yandex.ru) — most common, works for most advertisers
#   - ОРД МТС, ОРД VK, ОРД Первый ОРД — alternatives
#
# Usage:
#   ./scripts/erid-for-promo-posts.sh \
#     --title "Мой экспертный пост о B2B продажах" \
#     --platform telegram \
#     --type social \
#     --advertiser-name "ИП Иванов Иван Иванович"
#
# Supported platforms: telegram, vk, vc_ru, habr, linkedin, twitter
# Content types: social (пост), article (статья), video (видео)
#
# Note: eRID is NOT required for:
#   - Non-paid editorial content
#   - Personal blog posts with no commercial intent
#   - Content that doesn't promote products/services for payment
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

source "$PROJECT_DIR/.env" 2>/dev/null || true

log()  { echo "[ERID] $*"; }
warn() { echo "[ERID][WARN] $*" >&2; }
die()  { echo "[ERID][ERROR] $*" >&2; exit 1; }

# ─── Parse args ───────────────────────────────────────────────────────────────
TITLE=""
PLATFORM="telegram"
CONTENT_TYPE="social"
ADVERTISER_NAME="${ORD_ADVERTISER_NAME:-}"
DRY_RUN=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --title)         TITLE="$2"; shift 2 ;;
    --platform)      PLATFORM="$2"; shift 2 ;;
    --type)          CONTENT_TYPE="$2"; shift 2 ;;
    --advertiser-name) ADVERTISER_NAME="$2"; shift 2 ;;
    --dry-run)       DRY_RUN="1"; shift ;;
    *) warn "Unknown arg: $1"; shift ;;
  esac
done

[[ -z "$TITLE" ]] && die "--title is required"
[[ -z "$ADVERTISER_NAME" ]] && die "--advertiser-name is required (or set ORD_ADVERTISER_NAME in .env)"

# ─── Validate credentials ─────────────────────────────────────────────────────
if [[ -z "${ORD_API_KEY:-}" ]]; then
  warn "ORD_API_KEY not set in .env"
  warn "Register at: https://ord.yandex.ru/"
  warn ""
  warn "MANUAL FALLBACK: Generate eRID at https://ord.yandex.ru/lk/"
  warn "  1. Log in with Яндекс ID"
  warn "  2. Create advertiser (ИП/ООО data)"
  warn "  3. Create creative (type: social/article)"
  warn "  4. Copy eRID token → add to post as: #erid XXXXX or 'Реклама. Erid: XXXXX'"
  exit 0
fi

# ─── Map platform to ОРД platform codes ──────────────────────────────────────
declare -A PLATFORM_CODES=(
  ["telegram"]="telegram"
  ["vk"]="vk"
  ["vc_ru"]="other"
  ["habr"]="other"
  ["linkedin"]="other"
  ["twitter"]="other"
  ["instagram"]="instagram"
)

ORD_PLATFORM="${PLATFORM_CODES[$PLATFORM]:-other}"

# ─── Map content type ─────────────────────────────────────────────────────────
declare -A TYPE_CODES=(
  ["social"]="targetedAd"
  ["article"]="nativeAd"
  ["video"]="videoAd"
)

ORD_TYPE="${TYPE_CODES[$CONTENT_TYPE]:-targetedAd}"

log "Generating eRID token..."
log "  Title:      $TITLE"
log "  Platform:   $PLATFORM ($ORD_PLATFORM)"
log "  Type:       $CONTENT_TYPE ($ORD_TYPE)"
log "  Advertiser: $ADVERTISER_NAME"
log "  API:        ${ORD_API_URL:-https://api.ord.yandex.ru/v1}"

[[ -n "$DRY_RUN" ]] && { log "[DRY RUN] Would call ОРД API. Exiting."; exit 0; }

# ─── Step 1: Get advertiser ID (or create) ────────────────────────────────────
log "Fetching advertiser..."
ADV_RESP=$(curl -sf --max-time 10 \
  -X GET \
  -H "Authorization: Bearer ${ORD_API_KEY}" \
  -H "Content-Type: application/json" \
  "${ORD_API_URL:-https://api.ord.yandex.ru/v1}/advertisers?inn=${ORD_ADVERTISER_INN:-}" \
  2>/dev/null) || { warn "ОРД API unreachable — using manual flow"; exit 0; }

ADVERTISER_ID=$(echo "$ADV_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('advertisers',[]); print(items[0]['id'] if items else '')" 2>/dev/null || echo "")

if [[ -z "$ADVERTISER_ID" ]]; then
  log "Creating advertiser in ОРД..."
  CREATE_ADV=$(curl -sf --max-time 10 \
    -X POST \
    -H "Authorization: Bearer ${ORD_API_KEY}" \
    -H "Content-Type: application/json" \
    -d "{\"name\": \"${ADVERTISER_NAME}\", \"inn\": \"${ORD_ADVERTISER_INN:-}\", \"legalForm\": \"ip\"}" \
    "${ORD_API_URL:-https://api.ord.yandex.ru/v1}/advertisers" \
    2>/dev/null) || die "Failed to create advertiser"
  ADVERTISER_ID=$(echo "$CREATE_ADV" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null || echo "")
fi

[[ -z "$ADVERTISER_ID" ]] && die "Could not get/create advertiser ID"
log "Advertiser ID: $ADVERTISER_ID"

# ─── Step 2: Create creative + get eRID ──────────────────────────────────────
log "Creating creative and registering ad..."
CREATIVE_RESP=$(curl -sf --max-time 10 \
  -X POST \
  -H "Authorization: Bearer ${ORD_API_KEY}" \
  -H "Content-Type: application/json" \
  -d "{
    \"advertiserId\": \"${ADVERTISER_ID}\",
    \"name\": \"${TITLE:0:100}\",
    \"adType\": \"${ORD_TYPE}\",
    \"platforms\": [\"${ORD_PLATFORM}\"],
    \"mediaType\": \"text\"
  }" \
  "${ORD_API_URL:-https://api.ord.yandex.ru/v1}/creatives" \
  2>/dev/null) || die "Failed to create creative"

ERID=$(echo "$CREATIVE_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('erid','') or d.get('token',''))" 2>/dev/null || echo "")
CREATIVE_ID=$(echo "$CREATIVE_RESP" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null || echo "")

if [[ -z "$ERID" ]]; then
  warn "No eRID in response. Raw: $(echo "$CREATIVE_RESP" | head -c 300)"
  warn "Check ОРД dashboard: https://ord.yandex.ru/lk/"
  exit 1
fi

# ─── Output ───────────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  eRID Token Generated Successfully"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  eRID:        $ERID"
echo "  Creative ID: $CREATIVE_ID"
echo "  Advertiser:  $ADVERTISER_NAME ($ADVERTISER_ID)"
echo ""
echo "  Add to your promotional post (choose format):"
echo ""
echo "  Telegram/VK:  Реклама. erid: $ERID"
echo "  LinkedIn/X:   #ad | eRID: $ERID"
echo "  VC.ru/Habr:   <p><small>Реклама. erid: $ERID</small></p>"
echo ""
echo "  Full hashtag variant: #реклама #erid${ERID}"
echo ""
echo "  Legal note: Add eRID to EVERY paid post on this creative."
echo "  Organic posts (no payment) do NOT need eRID."
echo ""

# ─── Save to log ──────────────────────────────────────────────────────────────
LOG_FILE="$PROJECT_DIR/erid-tokens.log"
echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) | $ERID | $PLATFORM | $CONTENT_TYPE | $TITLE" >> "$LOG_FILE"
log "Saved to $LOG_FILE"
