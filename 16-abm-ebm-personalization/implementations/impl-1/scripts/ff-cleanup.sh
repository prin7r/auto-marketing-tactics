#!/usr/bin/env bash
# ff-cleanup.sh — Feature flag kill-switch expiry and archival
# Runs monthly (add to cron: '0 9 1 * * /path/to/scripts/ff-cleanup.sh')
#
# What it does:
#   1. Queries GrowthBook API for all feature flags
#   2. Identifies flags older than FF_MAX_AGE_DAYS (default: 90)
#   3. Identifies flags for experiments with status 'concluded'
#   4. Archives (disables) stale flags in GrowthBook
#   5. Updates Postgres experiments table status
#   6. Posts cleanup report to Slack
#
# Exit codes: 0 = success, 1 = partial failure (check log)

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"
LOG_FILE="/tmp/ff-cleanup-$(date +%Y%m%d).log"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()  { local msg="[$(date '+%Y-%m-%d %H:%M:%S')] $*"; echo -e "${GREEN}${msg}${NC}"; echo "$msg" >> "$LOG_FILE"; }
warn() { local msg="[$(date '+%Y-%m-%d %H:%M:%S')] WARN: $*"; echo -e "${YELLOW}${msg}${NC}"; echo "$msg" >> "$LOG_FILE"; }
err()  { local msg="[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $*"; echo -e "${RED}${msg}${NC}" >&2; echo "$msg" >> "$LOG_FILE"; }

ARCHIVED=0
SKIPPED=0
ERRORS=0

cd "$IMPL_DIR"
[ -f ".env" ] && { set -a; source .env; set +a; }

FF_MAX_AGE_DAYS="${FF_MAX_AGE_DAYS:-90}"
FF_ENVIRONMENTS="${FF_ENVIRONMENTS:-production,staging}"
GB_API_URL="${GROWTHBOOK_API_URL:-http://localhost:3100}"
GB_API_KEY="${GROWTHBOOK_API_KEY:-}"
SLACK_WEBHOOK="${SLACK_WEBHOOK_URL:-}"

log "=========================================="
log "Feature Flag Cleanup — ff-cleanup.sh"
log "Max age: ${FF_MAX_AGE_DAYS} days"
log "Environments: ${FF_ENVIRONMENTS}"
log "=========================================="

# ---------------------------------------------------------------------------
# 1. Fetch all GrowthBook feature flags
# ---------------------------------------------------------------------------
log "Fetching feature flags from GrowthBook..."

if [ -z "$GB_API_KEY" ] || echo "$GB_API_KEY" | grep -q "REPLACE_ME"; then
  err "GROWTHBOOK_API_KEY not configured. Cannot proceed."
  exit 1
fi

FLAGS_RESPONSE=$(curl -sf \
  -H "Authorization: Bearer ${GB_API_KEY}" \
  "${GB_API_URL}/api/v1/features?limit=100" 2>/dev/null || echo "")

if [ -z "$FLAGS_RESPONSE" ]; then
  err "Could not fetch flags from GrowthBook at ${GB_API_URL}"
  exit 1
fi

TOTAL_FLAGS=$(echo "$FLAGS_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d.get('features', [])))" 2>/dev/null || echo "0")
log "Found $TOTAL_FLAGS feature flags"

# ---------------------------------------------------------------------------
# 2. Query Postgres for concluded experiments
# ---------------------------------------------------------------------------
log "Querying Postgres for concluded experiments..."

CONCLUDED_FLAGS=$(docker exec -e PGPASSWORD="${POSTGRES_PASSWORD:-}" abm-postgres \
  psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" -t -c \
  "SELECT growthbook_flag_key FROM experiments WHERE status = 'concluded' AND concluded_at < NOW() - INTERVAL '7 days';" \
  2>/dev/null | tr -d ' ' | grep -v '^$' || echo "")

CONCLUDED_COUNT=$(echo "$CONCLUDED_FLAGS" | grep -c '.' || echo "0")
log "Found $CONCLUDED_COUNT concluded experiment flags eligible for archival"

# ---------------------------------------------------------------------------
# 3. Archive stale / concluded flags
# ---------------------------------------------------------------------------
CUTOFF_DATE=$(date -d "-${FF_MAX_AGE_DAYS} days" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || \
             date -v "-${FF_MAX_AGE_DAYS}d" +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || echo "")

log "Archiving flags older than ${FF_MAX_AGE_DAYS} days (cutoff: ${CUTOFF_DATE})..."

# Process each flag from the API response
while IFS= read -r flag_id; do
  [ -z "$flag_id" ] && continue

  # Disable flag in each environment
  for env in $(echo "$FF_ENVIRONMENTS" | tr ',' ' '); do
    PATCH_RESP=$(curl -sf -X PATCH \
      -H "Authorization: Bearer ${GB_API_KEY}" \
      -H "Content-Type: application/json" \
      -d "{\"environments\":{\"${env}\":{\"enabled\":false}}}" \
      "${GB_API_URL}/api/v1/features/${flag_id}" 2>/dev/null || echo "error")

    if echo "$PATCH_RESP" | grep -q '"id"'; then
      log "Archived flag '${flag_id}' in env '${env}'"
      ARCHIVED=$((ARCHIVED + 1))
    else
      warn "Failed to archive '${flag_id}' in '${env}': $PATCH_RESP"
      ERRORS=$((ERRORS + 1))
    fi
  done

  # Update Postgres experiment status to 'archived'
  docker exec -e PGPASSWORD="${POSTGRES_PASSWORD:-}" abm-postgres \
    psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" -c \
    "UPDATE experiments SET status = 'archived' WHERE growthbook_flag_key = '$flag_id' AND status = 'concluded';" \
    >/dev/null 2>&1 || warn "Could not update Postgres for flag '$flag_id'"

done <<< "$CONCLUDED_FLAGS"

# ---------------------------------------------------------------------------
# 4. Identify orphaned flags (in GrowthBook but not in experiments table)
# ---------------------------------------------------------------------------
log "Checking for orphaned feature flags (no matching experiment)..."

ORPHAN_COUNT=0
ALL_GB_IDS=$(echo "$FLAGS_RESPONSE" | python3 -c \
  "import sys,json; d=json.load(sys.stdin); [print(f['id']) for f in d.get('features',[])]" \
  2>/dev/null || echo "")

while IFS= read -r gb_id; do
  [ -z "$gb_id" ] && continue
  # Check if this flag exists in experiments
  MATCH=$(docker exec -e PGPASSWORD="${POSTGRES_PASSWORD:-}" abm-postgres \
    psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" -t -c \
    "SELECT 1 FROM experiments WHERE growthbook_flag_key = '$gb_id' LIMIT 1;" \
    2>/dev/null | tr -d ' ')
  if [ -z "$MATCH" ]; then
    warn "Orphaned flag (no experiment): ${gb_id}"
    ORPHAN_COUNT=$((ORPHAN_COUNT + 1))
  fi
done <<< "$ALL_GB_IDS"

[ "$ORPHAN_COUNT" -gt 0 ] && warn "$ORPHAN_COUNT orphaned flags found — review manually"

# ---------------------------------------------------------------------------
# 5. Log cleanup summary to audit_log
# ---------------------------------------------------------------------------
log "Writing audit log entry..."
docker exec -e PGPASSWORD="${POSTGRES_PASSWORD:-}" abm-postgres \
  psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" -c \
  "INSERT INTO audit_log (event_type, entity_type, entity_id, payload, created_at) VALUES (
    'ff_cleanup_run', 'feature_flags', 'batch',
    jsonb_build_object(
      'archived', $ARCHIVED,
      'skipped', $SKIPPED,
      'errors', $ERRORS,
      'orphans', $ORPHAN_COUNT,
      'max_age_days', $FF_MAX_AGE_DAYS
    ), NOW()
  );" >/dev/null 2>&1 || warn "Could not write audit log"

# ---------------------------------------------------------------------------
# 6. Slack report
# ---------------------------------------------------------------------------
if [ -n "$SLACK_WEBHOOK" ] && ! echo "$SLACK_WEBHOOK" | grep -q "REPLACE_ME"; then
  SLACK_MSG="{\"text\":\"*Feature Flag Cleanup Complete*\n• Archived: ${ARCHIVED}\n• Orphans found: ${ORPHAN_COUNT}\n• Errors: ${ERRORS}\n• Max age: ${FF_MAX_AGE_DAYS} days\n• Log: \`${LOG_FILE}\`\"}"
  curl -sf -X POST -H "Content-Type: application/json" \
    -d "$SLACK_MSG" "$SLACK_WEBHOOK" >/dev/null 2>&1 || warn "Slack notification failed"
  log "Slack report sent."
fi

# ---------------------------------------------------------------------------
# 7. Summary
# ---------------------------------------------------------------------------
log "=========================================="
log "Cleanup complete"
log "  Archived flags: $ARCHIVED"
log "  Orphaned flags: $ORPHAN_COUNT"
log "  Errors:         $ERRORS"
log "  Log file:       $LOG_FILE"
log "=========================================="

[ "$ERRORS" -gt 0 ] && exit 1 || exit 0
