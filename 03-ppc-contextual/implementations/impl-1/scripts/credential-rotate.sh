#!/usr/bin/env bash
# credential-rotate.sh
# OAuth token refresh helper for Google Ads and Яндекс.Директ.
# Run manually or schedule as cron: 0 3 * * * /path/to/credential-rotate.sh
#
# Google Ads tokens typically last 1 hour (access_token) but refresh_tokens are long-lived.
# Яндекс.Директ tokens last 1 year and can be refreshed with the refresh_token.
#
# This script:
# 1. Refreshes Google Ads OAuth access token (exchange refresh_token → new access_token)
# 2. Refreshes Яндекс.Директ access token
# 3. Updates .env in place (backup created first)
# 4. Reloads n8n environment variables (restart n8n-worker to pick up new tokens)
# 5. Sends Telegram alert on failure

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_DIR/.env"
BACKUP_FILE="$PROJECT_DIR/.env.backup.$(date +%Y%m%d_%H%M%S)"

# ─── Colors ───────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'
ok()   { echo -e "${GREEN}[OK]${NC}    $*"; }
fail() { echo -e "${RED}[ERROR]${NC} $*"; }

# ─── Load current .env ────────────────────────────────────────────────────────
if [[ ! -f "$ENV_FILE" ]]; then
  fail ".env not found"
  exit 1
fi

set -a
source "$ENV_FILE"
set +a

ERRORS=0

# ─── Telegram alert helper ────────────────────────────────────────────────────
send_telegram_alert() {
  local message="$1"
  if [[ -n "${TELEGRAM_BOT_TOKEN:-}" && -n "${TELEGRAM_CHAT_ID:-}" ]]; then
    curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage" \
      -d "chat_id=${TELEGRAM_CHAT_ID}&text=${message}&parse_mode=HTML" &>/dev/null || true
  fi
}

# ─── Update .env value ────────────────────────────────────────────────────────
update_env_value() {
  local key="$1"
  local value="$2"
  # Use sed to replace the value in .env
  sed -i.tmp "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
  rm -f "${ENV_FILE}.tmp"
}

echo ""
echo "================================================="
echo "  PPC Credential Rotation"
echo "  $(date)"
echo "================================================="

# Create backup
cp "$ENV_FILE" "$BACKUP_FILE"
ok "Backup created: $BACKUP_FILE"

# ─── 1. Google Ads — refresh access token ─────────────────────────────────────
echo ""
echo "--- Google Ads OAuth Refresh ---"
if [[ -n "${GOOGLE_ADS_CLIENT_ID:-}" && -n "${GOOGLE_ADS_CLIENT_SECRET:-}" && -n "${GOOGLE_ADS_REFRESH_TOKEN:-}" ]]; then
  GOOGLE_RESP=$(curl -s -X POST https://oauth2.googleapis.com/token \
    -d "client_id=${GOOGLE_ADS_CLIENT_ID}&client_secret=${GOOGLE_ADS_CLIENT_SECRET}&refresh_token=${GOOGLE_ADS_REFRESH_TOKEN}&grant_type=refresh_token")

  GOOGLE_ACCESS_TOKEN=$(echo "$GOOGLE_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('access_token',''))" 2>/dev/null || echo "")
  GOOGLE_ERROR=$(echo "$GOOGLE_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('error',''))" 2>/dev/null || echo "")

  if [[ -n "$GOOGLE_ACCESS_TOKEN" && "$GOOGLE_ACCESS_TOKEN" != "None" ]]; then
    ok "Google Ads: access token refreshed successfully"
    # Note: access token is ephemeral and used by workflows dynamically — no .env update needed
    # The refresh_token is long-lived and stays in .env unchanged
    # TODO: if you switch to SA-based auth, update service account key rotation here
  else
    fail "Google Ads: token refresh failed — $GOOGLE_ERROR"
    send_telegram_alert "⚠️ [CRED_ROTATE] Google Ads token refresh failed: $GOOGLE_ERROR"
    ERRORS=$((ERRORS + 1))
  fi
else
  echo "[SKIP] Google Ads credentials not configured"
fi

# ─── 2. Яндекс.Директ — refresh access token ──────────────────────────────────
echo ""
echo "--- Яндекс.Директ OAuth Refresh ---"
if [[ -n "${YANDEX_DIRECT_CLIENT_ID:-}" && -n "${YANDEX_DIRECT_CLIENT_SECRET:-}" && -n "${YANDEX_DIRECT_REFRESH_TOKEN:-}" ]]; then
  YD_RESP=$(curl -s -X POST https://oauth.yandex.ru/token \
    -H "Content-Type: application/x-www-form-urlencoded" \
    -d "grant_type=refresh_token&refresh_token=${YANDEX_DIRECT_REFRESH_TOKEN}&client_id=${YANDEX_DIRECT_CLIENT_ID}&client_secret=${YANDEX_DIRECT_CLIENT_SECRET}")

  YD_ACCESS_TOKEN=$(echo "$YD_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('access_token',''))" 2>/dev/null || echo "")
  YD_NEW_REFRESH=$(echo "$YD_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('refresh_token',''))" 2>/dev/null || echo "")
  YD_ERROR=$(echo "$YD_RESP" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('error',''))" 2>/dev/null || echo "")

  if [[ -n "$YD_ACCESS_TOKEN" && "$YD_ACCESS_TOKEN" != "None" ]]; then
    ok "Яндекс.Директ: access token refreshed successfully"
    update_env_value "YANDEX_DIRECT_TOKEN" "$YD_ACCESS_TOKEN"
    ok "Updated YANDEX_DIRECT_TOKEN in .env"

    if [[ -n "$YD_NEW_REFRESH" && "$YD_NEW_REFRESH" != "None" && "$YD_NEW_REFRESH" != "$YANDEX_DIRECT_REFRESH_TOKEN" ]]; then
      update_env_value "YANDEX_DIRECT_REFRESH_TOKEN" "$YD_NEW_REFRESH"
      ok "Updated YANDEX_DIRECT_REFRESH_TOKEN in .env"
    fi
  else
    fail "Яндекс.Директ: token refresh failed — $YD_ERROR"
    fail "If refresh_token expired (>1 year old), re-authorize manually via OAuth flow"
    send_telegram_alert "⚠️ [CRED_ROTATE] Яндекс.Директ token refresh failed: $YD_ERROR — manual re-auth required"
    ERRORS=$((ERRORS + 1))
  fi
else
  echo "[SKIP] Яндекс.Директ OAuth credentials not configured"
fi

# ─── 3. Reload n8n environment ────────────────────────────────────────────────
echo ""
echo "--- Reloading n8n ---"
cd "$PROJECT_DIR"
if docker compose ps --status running n8n &>/dev/null; then
  # Reload n8n-worker (picks up .env changes via docker compose up --force-recreate)
  # Note: n8n stores credentials encrypted in its DB, not from .env at runtime
  # The .env values are only used by Code nodes via $env.VAR_NAME
  docker compose up -d n8n-worker --force-recreate 2>/dev/null && ok "n8n-worker reloaded" || warn "n8n-worker reload failed"
fi

# ─── Summary ─────────────────────────────────────────────────────────────────
echo ""
echo "================================================="
if [[ $ERRORS -eq 0 ]]; then
  ok "Credential rotation complete — no errors"
  send_telegram_alert "✅ [CRED_ROTATE] OAuth tokens refreshed successfully $(date +%Y-%m-%d)"
else
  fail "Credential rotation completed with $ERRORS error(s)"
  fail "Check logs above and backup at: $BACKUP_FILE"
fi
echo "================================================="

exit $ERRORS
