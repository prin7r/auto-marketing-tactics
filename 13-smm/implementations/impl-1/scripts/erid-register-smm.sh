#!/usr/bin/env bash
# =============================================================================
# ERID Registration Script — ФЗ-347 / ОРД compliance
# Registers paid social media placements with authorized ОРД operators.
#
# Fines for missing ERID: ₽100,000–₽500,000 per violation per placement.
# Required since September 2023 for all paid promotional content on:
#   - VK (VKontakte)
#   - Telegram channels (paid/sponsored posts)
#   - Other Russian internet platforms
#
# Supported operators: VK ОРД (free), МТС Маркетолог (paid, cross-platform)
#
# Usage:
#   ./erid-register-smm.sh --setup        # Verify ОРД credentials
#   ./erid-register-smm.sh --register     # Register pending placements from DB
#   ./erid-register-smm.sh --backfill     # Retroactively register missing tokens
#   ./erid-register-smm.sh --test         # Test mode (dry run)
#   ./erid-register-smm.sh --list         # List registered tokens
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

# ── Load env ──────────────────────────────────────────────────────────────────
if [[ -f "$IMPL_DIR/.env" ]]; then
  # shellcheck disable=SC1090
  source "$IMPL_DIR/.env"
fi

MODE="${1:---register}"
DRY_RUN=false
[[ "$MODE" == "--test" ]] && DRY_RUN=true

POSTGRES_DSN="postgresql://postgres:${POSTGRES_PASSWORD:-postgres}@localhost:5432/smmdb"
ORD_OPERATOR="${ORD_OPERATOR:-vk}"

log() { echo "[ERID] $*"; }
log_dry() { echo "[ERID_DRY_RUN] $*"; }

# ── Validate ──────────────────────────────────────────────────────────────────

validate_config() {
  log "Validating ERID/ОРД configuration..."

  if [[ -z "${ADVERTISER_INN:-}" ]] || [[ "$ADVERTISER_INN" == "REPLACE_ME" ]]; then
    echo "  ✗ ADVERTISER_INN not set — required for ERID registration"
    exit 1
  fi
  log "  Advertiser INN: $ADVERTISER_INN"

  if [[ -z "${ADVERTISER_LEGAL_NAME:-}" ]]; then
    echo "  ✗ ADVERTISER_LEGAL_NAME not set"
    exit 1
  fi
  log "  Legal name: $ADVERTISER_LEGAL_NAME"

  case "$ORD_OPERATOR" in
    vk)
      if [[ -z "${ORD_VK_TOKEN:-}" ]] || [[ "$ORD_VK_TOKEN" == "REPLACE_ME" ]]; then
        echo "  ✗ ORD_VK_TOKEN not set"
        exit 1
      fi
      log "  ОРД operator: VK ОРД (free, via VK Реклама)"
      ;;
    mts)
      if [[ -z "${ORD_MTS_TOKEN:-}" ]] || [[ "$ORD_MTS_TOKEN" == "REPLACE_ME" ]]; then
        echo "  ✗ ORD_MTS_TOKEN not set"
        exit 1
      fi
      log "  ОРД operator: МТС Маркетолог"
      ;;
    *)
      echo "  ✗ Unknown ORD_OPERATOR: $ORD_OPERATOR (use 'vk' or 'mts')"
      exit 1
      ;;
  esac
  log "  Config valid ✓"
}

# ── VK ОРД registration ───────────────────────────────────────────────────────

register_via_vk_ord() {
  local placement_id="$1"
  local platform="$2"
  local post_url="$3"
  local advertiser_inn="$4"
  local contract_number="${ADVERTISER_CONTRACT_NUMBER:-UNKNOWN}"

  if [[ "$DRY_RUN" == "true" ]]; then
    log_dry "Would register via VK ОРД: placement=$placement_id platform=$platform url=$post_url"
    echo "ERID_DRY_RUN_TOKEN_${placement_id}"
    return 0
  fi

  # VK ОРД API v2 — register ad placement
  # Official docs: https://ads.vk.com/api/v2/docs#tag/ORD
  local payload
  payload=$(cat <<EOF
{
  "advertiser_inn": "$advertiser_inn",
  "contract_number": "$contract_number",
  "platform": "$platform",
  "placement_url": "$post_url",
  "placement_type": "social_post",
  "creative_type": "banner_with_text"
}
EOF
)

  local response
  response=$(curl -s -X POST \
    "https://ads.vk.com/api/v2/ord/placements" \
    -H "Authorization: Bearer ${ORD_VK_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$payload" 2>/dev/null)

  local token
  token=$(echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('erid',''))" 2>/dev/null || echo "")

  if [[ -z "$token" ]]; then
    log "  ✗ VK ОРД: no ERID returned for placement $placement_id"
    log "  Response: $response"
    echo ""
  else
    echo "$token"
  fi
}

# ── МТС Маркетолог ОРД registration ──────────────────────────────────────────

register_via_mts_ord() {
  local placement_id="$1"
  local platform="$2"
  local post_url="$3"
  local advertiser_inn="$4"

  if [[ "$DRY_RUN" == "true" ]]; then
    log_dry "Would register via МТС ОРД: placement=$placement_id platform=$platform url=$post_url"
    echo "ERID_DRY_RUN_TOKEN_${placement_id}"
    return 0
  fi

  local payload
  payload=$(cat <<EOF
{
  "advertiser": { "inn": "$advertiser_inn", "name": "${ADVERTISER_LEGAL_NAME:-}" },
  "placement": { "platform": "$platform", "url": "$post_url", "format": "post" },
  "contract": { "number": "${ADVERTISER_CONTRACT_NUMBER:-UNKNOWN}", "date": "$(date '+%Y-%m-%d')" }
}
EOF
)

  local response
  response=$(curl -s -X POST \
    "https://api.mts-marketing.ru/ord/v1/register" \
    -H "Authorization: Bearer ${ORD_MTS_TOKEN}" \
    -H "Content-Type: application/json" \
    -d "$payload" 2>/dev/null)

  echo "$response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('erid',''))" 2>/dev/null || echo ""
}

# ── DB helpers ────────────────────────────────────────────────────────────────

get_pending_placements() {
  docker exec smm-postgres psql -U postgres -d smmdb -t -A -F '|' -c \
    "SELECT id, platform, post_url, created_at FROM erid_tokens WHERE status = 'pending' ORDER BY created_at ASC LIMIT 50" \
    2>/dev/null
}

update_erid_token() {
  local token_id="$1"
  local erid_token="$2"
  local status="${3:-registered}"

  docker exec smm-postgres psql -U postgres -d smmdb -c \
    "UPDATE erid_tokens SET erid_token = '$erid_token', status = '$status', registered_at = NOW() WHERE id = '$token_id'" \
    >/dev/null 2>&1
}

# ── Main registration flow ────────────────────────────────────────────────────

run_registration() {
  log "Starting ERID registration (operator: $ORD_OPERATOR)..."
  validate_config

  local placements
  placements=$(get_pending_placements)

  if [[ -z "$placements" ]]; then
    log "No pending placements found"
    return 0
  fi

  local count=0
  local success=0
  local failed=0

  while IFS='|' read -r token_id platform post_url created_at; do
    ((count++)) || true
    log "Processing placement $token_id ($platform, $post_url)..."

    local erid_token=""
    case "$ORD_OPERATOR" in
      vk) erid_token=$(register_via_vk_ord "$token_id" "$platform" "$post_url" "$ADVERTISER_INN") ;;
      mts) erid_token=$(register_via_mts_ord "$token_id" "$platform" "$post_url" "$ADVERTISER_INN") ;;
    esac

    if [[ -n "$erid_token" ]]; then
      if [[ "$DRY_RUN" != "true" ]]; then
        update_erid_token "$token_id" "$erid_token" "registered"
      fi
      log "  ✓ ERID registered: $erid_token"
      ((success++)) || true
    else
      if [[ "$DRY_RUN" != "true" ]]; then
        update_erid_token "$token_id" "" "failed"
      fi
      log "  ✗ ERID registration failed for $token_id"
      ((failed++)) || true
    fi

    # Rate limit: VK ОРД allows 10 req/s
    sleep 0.1
  done <<< "$placements"

  log ""
  log "═══════════════════════════════════════"
  log "  ERID Registration Complete"
  log "  Total: $count | Success: $success | Failed: $failed"
  [[ "$DRY_RUN" == "true" ]] && log "  (DRY RUN — no actual registrations made)"
  log "═══════════════════════════════════════"
}

run_list() {
  log "Registered ERID tokens:"
  docker exec smm-postgres psql -U postgres -d smmdb -c \
    "SELECT id, platform, erid_token, status, registered_at FROM erid_tokens ORDER BY registered_at DESC LIMIT 20" \
    2>/dev/null
}

run_backfill() {
  log "Backfill mode: looking for posts without ERID tokens..."
  docker exec smm-postgres psql -U postgres -d smmdb -c \
    "INSERT INTO erid_tokens (post_id, platform, post_url, advertiser_inn, status, created_at)
     SELECT p.id, unnest(p.platforms) as platform, '', '${ADVERTISER_INN:-UNKNOWN}', 'pending', NOW()
     FROM posts p
     WHERE p.market IN ('ru', 'dual')
       AND p.status = 'published'
       AND p.id NOT IN (SELECT DISTINCT post_id FROM erid_tokens WHERE post_id IS NOT NULL)
       AND (p.platforms && ARRAY['vk','telegram'])" \
    >/dev/null 2>&1
  log "Backfill complete — run --register to process pending tokens"
}

# ── CLI dispatch ──────────────────────────────────────────────────────────────

case "$MODE" in
  --setup)   validate_config ;;
  --register) run_registration ;;
  --backfill) run_backfill && run_registration ;;
  --test)    run_registration ;;
  --list)    run_list ;;
  *)
    echo "Usage: $0 [--setup|--register|--backfill|--test|--list]"
    exit 1
    ;;
esac
