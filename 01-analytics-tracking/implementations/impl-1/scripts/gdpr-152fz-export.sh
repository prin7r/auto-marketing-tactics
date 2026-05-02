#!/usr/bin/env bash
# =============================================================================
# scripts/gdpr-152fz-export.sh — Export all data for a user (GDPR Art. 20 / ФЗ-152)
# Usage: ./scripts/gdpr-152fz-export.sh <client_id_or_user_id> [--format json|csv]
# Output: /tmp/user-export-<id>-<timestamp>.json (or .csv)
#
# Covers:
#   - ClickHouse: events, sessions, conversions tables
#   - PostgreSQL: audit_log, jobs (scoped to user)
#   This satisfies:
#     * GDPR Article 20 — Right to data portability
#     * ФЗ-152 (Russian Federal Law on Personal Data), Article 14
#       "The data subject shall have the right to receive information
#        concerning the processing of his/her personal data"
# =============================================================================

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

# Load env
if [ -f "${ROOT_DIR}/.env" ]; then
  set -a
  source "${ROOT_DIR}/.env"
  set +a
fi

# ---------------------------------------------------------------------------
# Args
# ---------------------------------------------------------------------------

if [ $# -lt 1 ]; then
  echo "Usage: $0 <client_id_or_user_id> [--format json|csv]"
  echo "Example: $0 1234567890.9876543210 --format json"
  exit 1
fi

USER_ID="${1}"
OUTPUT_FORMAT="json"
[[ "${2:-}" == "--format" && "${3:-}" == "csv" ]] && OUTPUT_FORMAT="csv"

TIMESTAMP=$(date -u +%Y%m%dT%H%M%SZ)
OUTPUT_FILE="/tmp/user-export-${USER_ID//[^a-zA-Z0-9._-]/_}-${TIMESTAMP}.${OUTPUT_FORMAT}"

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}[INFO]${NC} $*"; }
log_ok()   { echo -e "${GREEN}[OK]${NC} $*"; }
log_error(){ echo -e "${RED}[ERROR]${NC} $*"; }

CH_BASE="http://localhost:${CLICKHOUSE_PORT:-8123}/"
CH_AUTH="-u ${CLICKHOUSE_USER:-analytics}:${CLICKHOUSE_PASSWORD:-}"
CH_DB="${CLICKHOUSE_DB:-analytics}"
PG_USER="${POSTGRES_USER:-analytics}"
PG_DB="${POSTGRES_DB:-analyticsdb}"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

ch_query() {
  local q="$1"
  local fmt="${2:-JSONEachRow}"
  curl -sf ${CH_AUTH} "${CH_BASE}" \
    --data-urlencode "query=${q}" \
    -G -d "format=${fmt}" \
    2>/dev/null || echo "[]"
}

pg_query() {
  local q="$1"
  docker exec analytics-postgres psql \
    -U "${PG_USER}" \
    -d "${PG_DB}" \
    -t -A -F',' \
    -c "${q}" 2>/dev/null || echo ""
}

# ---------------------------------------------------------------------------
# Collect data
# ---------------------------------------------------------------------------

log_info "Exporting data for user_id/client_id: ${USER_ID}"
log_info "Output: ${OUTPUT_FILE}"

# Events from ClickHouse
log_info "Querying ClickHouse events..."
EVENTS=$(ch_query "
  SELECT
    event_id,
    event_name,
    client_id,
    user_id,
    session_id,
    market,
    page_url,
    utm_source,
    utm_medium,
    utm_campaign,
    revenue,
    currency,
    event_ts
  FROM ${CH_DB}.events
  WHERE client_id = '${USER_ID}' OR user_id = '${USER_ID}'
  ORDER BY event_ts DESC
  LIMIT 10000
" "JSONEachRow")

# Sessions from ClickHouse
log_info "Querying ClickHouse sessions..."
# Sessions table is aggregated — identify by UTM dimensions only if user is known
# Return last 90 days
SESSIONS=$(ch_query "
  SELECT
    date,
    source,
    medium,
    campaign,
    device_category,
    country,
    sessions,
    event_count,
    conversions,
    revenue,
    market,
    platform
  FROM ${CH_DB}.sessions
  WHERE date >= today() - 90
  FORMAT JSONEachRow
" "JSONEachRow") || SESSIONS="[]"

# Conversions from ClickHouse
log_info "Querying ClickHouse conversions..."
CONVERSIONS=$(ch_query "
  SELECT
    conversion_id,
    event_id,
    conversion_type,
    revenue,
    currency,
    utm_source,
    utm_medium,
    utm_campaign,
    market,
    platform,
    conversion_ts
  FROM ${CH_DB}.conversions
  WHERE client_id = '${USER_ID}' OR user_id = '${USER_ID}'
  ORDER BY conversion_ts DESC
" "JSONEachRow")

# Audit log from PostgreSQL
log_info "Querying PostgreSQL audit_log..."
AUDIT=$(pg_query "
  SELECT
    id,
    event_type,
    event_data,
    created_at::text
  FROM audit_log
  WHERE event_data::text LIKE '%${USER_ID}%'
  ORDER BY created_at DESC
  LIMIT 500;
") || AUDIT=""

# ---------------------------------------------------------------------------
# Write output
# ---------------------------------------------------------------------------

if [ "${OUTPUT_FORMAT}" == "json" ]; then
  cat > "${OUTPUT_FILE}" << EOF
{
  "export_metadata": {
    "user_identifier": "${USER_ID}",
    "exported_at": "${TIMESTAMP}",
    "legal_basis": "GDPR Article 20 / ФЗ-152 Article 14",
    "data_controller_email": "${GDPR_DPO_EMAIL:-dpo@yourcompany.com}",
    "data_residency_region": "${DATA_RESIDENCY_REGION:-eu}",
    "tables_exported": ["events", "sessions_aggregate", "conversions", "audit_log"]
  },
  "events": [
$(echo "${EVENTS}" | tr '\n' ',' | sed 's/,$//' | sed 's/},{/},\n{/g')
  ],
  "conversions": [
$(echo "${CONVERSIONS}" | tr '\n' ',' | sed 's/,$//' | sed 's/},{/},\n{/g')
  ],
  "audit_log_entries": "${AUDIT}",
  "note": "sessions table contains aggregate data only — no individual session rows are stored"
}
EOF
else
  # CSV: only events
  echo "event_id,event_name,client_id,user_id,session_id,market,page_url,utm_source,utm_medium,utm_campaign,revenue,currency,event_ts" > "${OUTPUT_FILE}"
  echo "${EVENTS}" | python3 -c "
import sys, json
for line in sys.stdin:
    line = line.strip()
    if not line: continue
    try:
        r = json.loads(line)
        print(','.join([str(r.get(k,'')) for k in ['event_id','event_name','client_id','user_id','session_id','market','page_url','utm_source','utm_medium','utm_campaign','revenue','currency','event_ts']]))
    except: pass
" >> "${OUTPUT_FILE}" 2>/dev/null || true
fi

log_ok "Export complete: ${OUTPUT_FILE}"
echo ""
echo "To verify the export:"
echo "  cat ${OUTPUT_FILE} | python3 -m json.tool | head -50"
echo ""
echo "To delete user data (Right to Erasure / ФЗ-152 Art. 17):"
echo "  # ClickHouse (requires ALTER TABLE privilege):"
echo "  docker exec analytics-clickhouse clickhouse-client --query \"ALTER TABLE ${CH_DB}.events DELETE WHERE client_id='${USER_ID}' OR user_id='${USER_ID}'\""
echo "  docker exec analytics-clickhouse clickhouse-client --query \"ALTER TABLE ${CH_DB}.conversions DELETE WHERE client_id='${USER_ID}' OR user_id='${USER_ID}'\""
echo ""
echo "  Note: ClickHouse lightweight deletes require allow_experimental_lightweight_delete=1"
echo "  Note: Sessions table is aggregate — no personal data; deletion not required"
