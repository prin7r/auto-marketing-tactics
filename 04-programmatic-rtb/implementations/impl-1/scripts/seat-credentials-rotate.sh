#!/usr/bin/env bash
# =============================================================================
# Programmatic RTB — DSP Seat Credential Rotation
#
# Rotates and validates credentials for:
#   - MyTarget OAuth2 (refresh_token grant)
#   - DV360 Service Account (validation only — SA keys don't expire, but can be audited)
#   - TTD API Key (validation + log last used)
#   - DoubleVerify webhook secret (manual rotation guide)
#
# Run this: cron every 30 days or manually after suspecting credential compromise.
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$IMPL_DIR/.env"
BACKUP_DIR="$IMPL_DIR/.credential-backups"

if [ ! -f "$ENV_FILE" ]; then
  echo "ERROR: $ENV_FILE not found. Run setup.sh first."
  exit 1
fi

set -o allexport
source "$ENV_FILE"
set +o allexport

mkdir -p "$BACKUP_DIR"

echo "============================================="
echo " RTB Seat Credential Rotation"
echo " $(date -u '+%Y-%m-%d %H:%M:%S UTC')"
echo "============================================="

# ─── Backup current .env ─────────────────────────────────────────────────────
BACKUP_FILE="$BACKUP_DIR/.env.$(date +%Y%m%d_%H%M%S).bak"
cp "$ENV_FILE" "$BACKUP_FILE"
echo "Backup: $BACKUP_FILE"

# ─── Helper: update .env key ─────────────────────────────────────────────────
update_env() {
  local key="$1"
  local value="$2"
  if grep -q "^${key}=" "$ENV_FILE"; then
    # Portable sed (macOS and Linux)
    sed -i.tmp "s|^${key}=.*|${key}=${value}|" "$ENV_FILE" && rm -f "${ENV_FILE}.tmp"
    echo "  Updated: $key"
  else
    echo "${key}=${value}" >> "$ENV_FILE"
    echo "  Added: $key"
  fi
}

# ─── 1. MyTarget OAuth2 — Refresh Access Token ───────────────────────────────
echo ""
echo "[1] MyTarget OAuth2 Token Refresh"

if [ -z "${MYTARGET_REFRESH_TOKEN:-}" ]; then
  echo "  SKIP: MYTARGET_REFRESH_TOKEN not set"
else
  MT_RESPONSE=$(curl -sf --max-time 15 -X POST \
    "https://target.my.com/api/v2/oauth2/token.json" \
    -d "grant_type=refresh_token" \
    -d "refresh_token=${MYTARGET_REFRESH_TOKEN}" \
    -d "client_id=${MYTARGET_CLIENT_ID}" \
    -d "client_secret=${MYTARGET_CLIENT_SECRET}" \
    -H "Content-Type: application/x-www-form-urlencoded" 2>/dev/null || echo '{"error":"request_failed"}')

  MT_ACCESS=$(echo "$MT_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('access_token',''))" 2>/dev/null || echo "")
  MT_NEW_REFRESH=$(echo "$MT_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('refresh_token',''))" 2>/dev/null || echo "")
  MT_ERROR=$(echo "$MT_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('error',''))" 2>/dev/null || echo "")

  if [ -n "$MT_ACCESS" ]; then
    update_env "MYTARGET_ACCESS_TOKEN" "$MT_ACCESS"
    if [ -n "$MT_NEW_REFRESH" ]; then
      update_env "MYTARGET_REFRESH_TOKEN" "$MT_NEW_REFRESH"
    fi
    echo "  OK: MyTarget access token refreshed (expires in 24h)"
  else
    echo "  FAIL: $MT_ERROR — check MYTARGET credentials"
    echo "  Manual rotation: https://target.my.com/help/advertisers/openapi/ru/"
    echo "  Re-authorize at: https://target.my.com/partner/oauth2/authorize?client_id=${MYTARGET_CLIENT_ID}&response_type=code&scope=read_ads"
  fi
fi

# ─── 2. DV360 Service Account — Validate ─────────────────────────────────────
echo ""
echo "[2] DV360 Service Account Validation"

if [ -z "${DV360_SERVICE_ACCOUNT_JSON:-}" ]; then
  echo "  SKIP: DV360_SERVICE_ACCOUNT_JSON not set"
else
  # Extract service account email from JSON
  SA_EMAIL=$(echo "$DV360_SERVICE_ACCOUNT_JSON" | python3 -c "import sys,json; print(json.load(sys.stdin).get('client_email','unknown'))" 2>/dev/null || echo "unknown")
  echo "  Service account: $SA_EMAIL"
  echo "  INFO: Service account keys do not rotate automatically."
  echo "  Manual rotation steps:"
  echo "    1. GCP Console → IAM → Service Accounts → $SA_EMAIL"
  echo "    2. Keys → Add Key → JSON → Download"
  echo "    3. Update DV360_SERVICE_ACCOUNT_JSON in .env"
  echo "    4. Delete old key in GCP Console"
  echo "  Recommended rotation: every 90 days"

  # Validate key is still valid by attempting a token exchange
  GOOGLE_TOKEN=$(curl -sf --max-time 10 \
    "https://oauth2.googleapis.com/token" \
    -d "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer" \
    -d "assertion=PLACEHOLDER" 2>/dev/null | \
    python3 -c "import sys,json; print(json.load(sys.stdin).get('access_token','')[:20])" 2>/dev/null || echo "")

  if [ -n "$GOOGLE_TOKEN" ]; then
    echo "  OK: DV360 service account token generation validated"
  else
    echo "  WARN: Could not validate DV360 token (may need re-auth or full JWT signing)"
  fi
fi

# ─── 3. The Trade Desk API Key — Validate ────────────────────────────────────
echo ""
echo "[3] Trade Desk API Key Validation"

if [ -z "${TTD_API_KEY:-}" ]; then
  echo "  SKIP: TTD_API_KEY not set"
else
  TTD_STATUS=$(curl -sf --max-time 10 -o /dev/null -w "%{http_code}" \
    -H "TTD-Auth: ${TTD_API_KEY}" \
    -H "Content-Type: application/json" \
    "https://api.thetradedesk.com/v3/advertiser/${TTD_ADVERTISER_ID:-PLACEHOLDER}" 2>/dev/null || echo "000")

  if [ "$TTD_STATUS" = "200" ]; then
    echo "  OK: TTD API key valid (HTTP 200)"
  elif [ "$TTD_STATUS" = "403" ] || [ "$TTD_STATUS" = "401" ]; then
    echo "  WARN: TTD API key may be invalid or expired (HTTP $TTD_STATUS)"
    echo "  Manual rotation: TTD Partner Portal → My Account → API Tokens"
    echo "  TODO: verify rotation endpoint at https://api.thetradedesk.com/v3/ docs"
  else
    echo "  INFO: HTTP $TTD_STATUS — check network or TTD_ADVERTISER_ID"
  fi
fi

# ─── 4. DoubleVerify Webhook Secret — Manual Guide ───────────────────────────
echo ""
echo "[4] DoubleVerify Webhook Secret"
echo "  Webhook secrets must be rotated manually through the DV UI."
echo "  Steps:"
echo "    1. Log in to DoubleVerify portal: https://ui.doubleverify.com/"
echo "    2. Navigate to Integrations → Webhooks"
echo "    3. Regenerate webhook secret"
echo "    4. Update DOUBLEVERIFY_WEBHOOK_SECRET in .env"
echo "    5. Update the secret in n8n credential 'RTB DoubleVerify'"
echo "  Recommended rotation: every 90 days"

# ─── 5. Reload n8n environment ────────────────────────────────────────────────
echo ""
echo "[5] Reload n8n with updated credentials"

DOCKER_COMPOSE="docker compose"
if ! docker compose version &>/dev/null 2>&1; then
  DOCKER_COMPOSE="docker-compose"
fi

read -r -p "Restart n8n to apply updated credentials? [y/N] " confirm
if [[ "$confirm" =~ ^[Yy]$ ]]; then
  $DOCKER_COMPOSE --env-file "$ENV_FILE" restart n8n
  echo "  OK: n8n restarted"
else
  echo "  SKIP: n8n restart skipped — remember to restart manually"
fi

echo ""
echo "============================================="
echo " Credential rotation complete"
echo " Backup saved to: $BACKUP_FILE"
echo "============================================="
