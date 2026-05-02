#!/usr/bin/env bash
# csv-upload-linkedin.sh — Upload Matched Audience CSV to LinkedIn Marketing API v2
# LinkedIn docs: https://learn.microsoft.com/en-us/linkedin/marketing/integrations/matched-audiences
# Audience types: COMPANY (domain list) or EMAIL (hashed email list)
#
# Usage:
#   ./scripts/csv-upload-linkedin.sh --tier=hot [--account-id=urn:li:sponsoredAccount:123]
#   ./scripts/csv-upload-linkedin.sh --file=/path/to/accounts.csv [--type=COMPANY]
#   ./scripts/csv-upload-linkedin.sh --list                     # list existing audiences
#
# Requirements: curl, jq, psql (for Postgres export)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

if [[ -f "$ROOT_DIR/.env" ]]; then
  # shellcheck disable=SC1091
  source "$ROOT_DIR/.env"
fi

TIER=""
FILE=""
AUDIENCE_TYPE="COMPANY"
LIST_ONLY=false

for arg in "$@"; do
  case "$arg" in
    --tier=*)       TIER="${arg#*=}" ;;
    --file=*)       FILE="${arg#*=}" ;;
    --type=*)       AUDIENCE_TYPE="${arg#*=}" ;;
    --account-id=*) LINKEDIN_AD_ACCOUNT_ID="${arg#*=}" ;;
    --list)         LIST_ONLY=true ;;
  esac
done

LI_TOKEN="${LINKEDIN_ACCESS_TOKEN:-}"
LI_ACCOUNT="${LINKEDIN_AD_ACCOUNT_ID:-}"
LI_SEGMENT_ID="${LINKEDIN_ABM_SEGMENT_ID:-}"

if [[ -z "$LI_TOKEN" || "$LI_TOKEN" == *"REPLACE_ME"* ]]; then
  echo "ERROR: LINKEDIN_ACCESS_TOKEN not configured in .env"
  exit 1
fi

# ── List existing matched audiences ───────────────────────────────────────
if [[ "$LIST_ONLY" == "true" ]]; then
  echo "Fetching LinkedIn Matched Audiences for account: $LI_ACCOUNT"
  curl -sf \
    -H "Authorization: Bearer $LI_TOKEN" \
    -H "LinkedIn-Version: 202401" \
    -H "X-Restli-Protocol-Version: 2.0.0" \
    "https://api.linkedin.com/rest/dmpSegments?account=${LI_ACCOUNT}&q=account" | jq '.elements[] | {id: .id, name: .name, audienceCount: .audienceCount, status: .status}'
  exit 0
fi

# ── Export from Postgres if --tier provided ────────────────────────────────
TMPFILE=""
if [[ -n "$TIER" ]]; then
  TIER_UPPER=$(echo "$TIER" | tr '[:lower:]' '[:upper:]')
  echo "Exporting $TIER_UPPER accounts from Postgres..."

  TMPFILE=$(mktemp /tmp/abm-linkedin-XXXXXX.csv)

  docker exec abm-postgres psql -U postgres -d abmdb -t -A -F',' \
    -c "SELECT domain FROM accounts WHERE tier = '$TIER_UPPER' AND domain IS NOT NULL ORDER BY composite_score DESC" \
    > "$TMPFILE"

  # LinkedIn requires companyWebsiteDomain column header
  HEADER_FILE=$(mktemp /tmp/abm-linkedin-header-XXXXXX.csv)
  echo "companyWebsiteDomain" > "$HEADER_FILE"
  cat "$HEADER_FILE" "$TMPFILE" > "${TMPFILE}.final"
  mv "${TMPFILE}.final" "$TMPFILE"
  rm -f "$HEADER_FILE"

  ROW_COUNT=$(wc -l < "$TMPFILE")
  echo "  Exported $((ROW_COUNT - 1)) domains to $TMPFILE"

  # LinkedIn requires minimum 300 matched records for segment to activate
  if [[ $((ROW_COUNT - 1)) -lt 300 ]]; then
    echo "WARNING: LinkedIn requires >= 300 rows for audience matching. You have $((ROW_COUNT - 1))."
    echo "         Upload will succeed but audience may not activate until minimum is reached."
  fi

  FILE="$TMPFILE"
fi

if [[ -z "$FILE" ]]; then
  echo "ERROR: Provide --tier=hot|warm or --file=/path/to/file.csv"
  exit 1
fi

if [[ ! -f "$FILE" ]]; then
  echo "ERROR: File not found: $FILE"
  exit 1
fi

echo "Uploading to LinkedIn Matched Audience..."
echo "  File: $FILE"
echo "  Account: $LI_ACCOUNT"
echo "  Audience type: $AUDIENCE_TYPE"

# ── Step 1: Create or verify DMP segment ──────────────────────────────────
if [[ -z "$LI_SEGMENT_ID" ]]; then
  echo "Creating new DMP segment..."
  SEGMENT_NAME="ABM-Intent-$(date +%Y%m)"
  CREATE_RESPONSE=$(curl -sf -X POST \
    -H "Authorization: Bearer $LI_TOKEN" \
    -H "LinkedIn-Version: 202401" \
    -H "X-Restli-Protocol-Version: 2.0.0" \
    -H "Content-Type: application/json" \
    "https://api.linkedin.com/rest/dmpSegments" \
    -d "{
      \"account\": \"$LI_ACCOUNT\",
      \"name\": \"$SEGMENT_NAME\",
      \"type\": \"$AUDIENCE_TYPE\",
      \"destinations\": [{ \"destination\": \"LINKEDIN\" }]
    }")

  LI_SEGMENT_ID=$(echo "$CREATE_RESPONSE" | jq -r '.id // empty')
  if [[ -z "$LI_SEGMENT_ID" ]]; then
    echo "ERROR: Failed to create DMP segment"
    echo "Response: $CREATE_RESPONSE"
    exit 1
  fi
  echo "  Created segment: $LI_SEGMENT_ID"
  echo "  TIP: Set LINKEDIN_ABM_SEGMENT_ID=$LI_SEGMENT_ID in .env to reuse this segment"
fi

# ── Step 2: Register upload URL ───────────────────────────────────────────
echo "Registering file upload..."
REGISTER_RESPONSE=$(curl -sf -X POST \
  -H "Authorization: Bearer $LI_TOKEN" \
  -H "LinkedIn-Version: 202401" \
  -H "X-Restli-Protocol-Version: 2.0.0" \
  -H "Content-Type: application/json" \
  "https://api.linkedin.com/rest/dmpSegments/${LI_SEGMENT_ID}/uploadRequests" \
  -d "{}")

UPLOAD_URL=$(echo "$REGISTER_RESPONSE" | jq -r '.uploadUrl // empty')
UPLOAD_TOKEN=$(echo "$REGISTER_RESPONSE" | jq -r '.uploadToken // empty')

if [[ -z "$UPLOAD_URL" ]]; then
  echo "ERROR: Failed to get upload URL"
  echo "Response: $REGISTER_RESPONSE"
  # TODO: verify — uploadRequests endpoint may differ in 2026 API version
  echo "NOTE: TODO: verify uploadRequests endpoint shape in LinkedIn API 2026"
  exit 1
fi

# ── Step 3: Upload CSV to presigned URL ───────────────────────────────────
echo "Uploading CSV..."
HTTP_CODE=$(curl -sf -o /dev/null -w "%{http_code}" -X PUT \
  -H "Content-Type: text/csv" \
  --data-binary "@$FILE" \
  "$UPLOAD_URL")

if [[ "$HTTP_CODE" != "200" && "$HTTP_CODE" != "201" && "$HTTP_CODE" != "204" ]]; then
  echo "ERROR: CSV upload failed (HTTP $HTTP_CODE)"
  exit 1
fi
echo "  Upload successful (HTTP $HTTP_CODE)"

# ── Step 4: Confirm upload ────────────────────────────────────────────────
echo "Confirming upload..."
curl -sf -X POST \
  -H "Authorization: Bearer $LI_TOKEN" \
  -H "LinkedIn-Version: 202401" \
  -H "X-Restli-Protocol-Version: 2.0.0" \
  -H "Content-Type: application/json" \
  "https://api.linkedin.com/rest/dmpSegments/${LI_SEGMENT_ID}/uploadRequests/${UPLOAD_TOKEN}/upload" \
  -d "{}" || true

# ── Cleanup ────────────────────────────────────────────────────────────────
if [[ -n "$TMPFILE" && -f "$TMPFILE" ]]; then
  rm -f "$TMPFILE"
fi

echo ""
echo "==================================================================="
echo "  Upload complete!"
echo "  Segment ID: $LI_SEGMENT_ID"
echo "  Note: LinkedIn takes 24-48h to match and activate the audience."
echo "        Minimum match threshold: ~300 accounts."
echo "        Check status in LinkedIn Campaign Manager → Audiences."
echo "==================================================================="
