#!/usr/bin/env bash
# CRM Orchestration + BI — ФЗ-152 / GDPR Subject Data Export & Deletion
#
# Usage:
#   ./gdpr-152fz-export.sh --email user@example.com [--delete] [--output /tmp/export]
#
# This script:
#   1. Collects all personal data for the subject from Postgres
#   2. Exports to a structured JSON file
#   3. Optionally deletes (right to erasure — ст.21 ФЗ-152, Art.17 GDPR)
#   4. Logs the request to the audit trail
#
# ФЗ-152 compliance notes:
#   - Request response SLA: 10 calendar days (ч.4 ст.20 ФЗ-152)
#   - Erasure SLA: 30 days (ч.2 ст.21 ФЗ-152) or 1 month (GDPR Art.12)
#   - Operator must maintain record of processing activities (Art.30 GDPR)
#   - RU: уведомить Роскомнадзор в течение 10 дней после обработки запроса

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

source "$IMPL_DIR/.env" 2>/dev/null || true

# ── Parse args ─────────────────────────────────────────────────────────────────
EMAIL=""
DELETE_DATA=false
OUTPUT_DIR="${TMPDIR:-/tmp}/crm-152fz-export-$(date +%s)"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --email)    EMAIL="$2";        shift 2 ;;
    --delete)   DELETE_DATA=true;  shift   ;;
    --output)   OUTPUT_DIR="$2";   shift 2 ;;
    *)          echo "Unknown arg: $1"; exit 1 ;;
  esac
done

if [[ -z "$EMAIL" ]]; then
  echo "Usage: $0 --email user@example.com [--delete] [--output /path/to/dir]"
  exit 1
fi

EMAIL_LOWER=$(echo "$EMAIL" | tr '[:upper:]' '[:lower:]' | xargs)
REQUEST_ID="DSAR-$(date +%Y%m%d-%H%M%S)-$(echo $EMAIL_LOWER | md5sum | head -c 8)"
REQUEST_TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

mkdir -p "$OUTPUT_DIR"
LOG_FILE="$OUTPUT_DIR/audit-log.txt"

log() { echo "[$(date -u +"%Y-%m-%dT%H:%M:%SZ")] $*" | tee -a "$LOG_FILE"; }

log "=== ФЗ-152/GDPR Data Subject Access Request ==="
log "Request ID: $REQUEST_ID"
log "Subject email: $EMAIL_LOWER"
log "Delete requested: $DELETE_DATA"
log "Output: $OUTPUT_DIR"

# ── Helper: run Postgres query ─────────────────────────────────────────────────
pg_query() {
  docker exec crm-postgres psql -U postgres -d crmdb -t -A -c "$1" 2>/dev/null
}

pg_query_json() {
  docker exec crm-postgres psql -U postgres -d crmdb -t -A -c \
    "SELECT row_to_json(t) FROM ($1) t;" 2>/dev/null
}

# ── 1. Collect data ────────────────────────────────────────────────────────────
log "Step 1: Collecting personal data from Postgres..."

EXPORT_FILE="$OUTPUT_DIR/personal-data-export.json"

# Main leads table
LEADS=$(pg_query "SELECT id, external_id, source, email, phone, inn, company_name, name, market, score, tier, status, created_at, updated_at FROM leads WHERE LOWER(email) = '$EMAIL_LOWER';" || echo "")

# Events table
EVENTS=$(pg_query "SELECT id, event_type, properties, created_at FROM events WHERE LOWER(email) = '$EMAIL_LOWER' ORDER BY created_at DESC LIMIT 200;" || echo "")

# CRM sync log
SYNC_LOG=$(pg_query "SELECT crm_type, crm_id, synced_at FROM crm_sync_log WHERE LOWER(email) = '$EMAIL_LOWER';" || echo "")

# Dedup log (may reference this subject's lead IDs)
LEAD_IDS=$(pg_query "SELECT id FROM leads WHERE LOWER(email) = '$EMAIL_LOWER';" || echo "")

cat > "$EXPORT_FILE" << JSONEOF
{
  "requestId": "$REQUEST_ID",
  "requestedAt": "$REQUEST_TIMESTAMP",
  "subjectEmail": "$EMAIL_LOWER",
  "exportedAt": "$(date -u +"%Y-%m-%dT%H:%M:%SZ")",
  "dataController": {
    "company": "${COMPANY_NAME:-Your Company}",
    "website": "${COMPANY_WEBSITE:-}",
    "inn": "${COMPANY_INN:-}"
  },
  "legalBasis": {
    "ru": "Федеральный закон №152-ФЗ «О персональных данных», ст.14-21",
    "eu": "GDPR Articles 13-22 (Right of access, rectification, erasure)"
  },
  "dataCategories": {
    "identifiers": ["email", "phone", "inn"],
    "professional": ["company_name", "job_title", "industry"],
    "behavioral": ["score", "tier", "status", "source"],
    "technical": ["created_at", "updated_at", "external_id"]
  },
  "retentionPolicy": {
    "activeCustomers": "Duration of contract + 5 years (ФЗ-152 + tax law)",
    "prospects": "3 years from last interaction",
    "deletionProcedure": "Anonymise in warehouse; hard delete from transactional DB"
  },
  "thirdPartyProcessors": [
    { "name": "Clearbit",  "purpose": "Enrichment", "location": "US", "dpa": "https://clearbit.com/dpa" },
    { "name": "HubSpot",   "purpose": "CRM",        "location": "US/EU", "dpa": "https://legal.hubspot.com/dpa" },
    { "name": "amoCRM",    "purpose": "CRM",        "location": "RU",    "dpa": "https://www.amocrm.ru/legal/personal_data" },
    { "name": "Airbyte",   "purpose": "ETL",        "location": "Self-hosted" },
    { "name": "Metabase",  "purpose": "BI",         "location": "Self-hosted" }
  ],
  "personalData": {
    "leads": $(pg_query_json "SELECT id, external_id, source, LOWER(email) as email, phone, inn, company_name, name, market, score, tier, status, created_at::text, updated_at::text FROM leads WHERE LOWER(email) = '$EMAIL_LOWER'" || echo "null"),
    "events_count": $(pg_query "SELECT COUNT(*) FROM events WHERE LOWER(email) = '$EMAIL_LOWER';" || echo "0"),
    "crm_sync_records": $(pg_query_json "SELECT crm_type, crm_id, synced_at::text FROM crm_sync_log WHERE LOWER(email) = '$EMAIL_LOWER'" || echo "null")
  }
}
JSONEOF

log "Export written to: $EXPORT_FILE"
log "File size: $(wc -c < "$EXPORT_FILE") bytes"

# ── 2. Erasure (if requested) ──────────────────────────────────────────────────
if [[ "$DELETE_DATA" == "true" ]]; then
  log "Step 2: ERASURE requested — anonymising personal data..."

  ANON_EMAIL="deleted-$(echo $EMAIL_LOWER | md5sum | head -c 12)@anon.invalid"
  ANON_TIMESTAMP=$(date -u +"%Y-%m-%dT%H:%M:%SZ")

  # Anonymise in leads (keep record for audit, null out PII)
  pg_query "UPDATE leads SET
    email = '$ANON_EMAIL',
    phone = NULL,
    inn = NULL,
    name = 'DELETED',
    company_name = 'DELETED',
    enrichment_data = NULL,
    raw_payload = NULL,
    status = 'erased',
    updated_at = NOW()
  WHERE LOWER(email) = '$EMAIL_LOWER';" || log "WARN: leads anonymisation may have failed"

  # Delete events
  DELETED_EVENTS=$(pg_query "DELETE FROM events WHERE LOWER(email) = '$EMAIL_LOWER' RETURNING id;" | wc -l || echo "0")
  log "Deleted $DELETED_EVENTS events"

  # Audit log for erasure
  pg_query "INSERT INTO dsar_audit_log (request_id, subject_email, request_type, processed_at, processor)
  VALUES ('$REQUEST_ID', '$EMAIL_LOWER', 'erasure', NOW(), 'gdpr-152fz-export.sh');" \
    || log "WARN: Could not write to dsar_audit_log (table may not exist yet)"

  log "Erasure complete. Original email replaced with: $ANON_EMAIL"
  log "NOTE: Also manually delete from HubSpot, amoCRM, Bitrix24, Clearbit if applicable."
  log "NOTE (ФЗ-152): Уведомить Роскомнадзор в течение 10 дней (ч.3 ст.21 ФЗ-152)."
else
  log "Step 2: Erasure not requested — skipping."
  # Still log the access request
  pg_query "INSERT INTO dsar_audit_log (request_id, subject_email, request_type, processed_at, processor)
  VALUES ('$REQUEST_ID', '$EMAIL_LOWER', 'access', NOW(), 'gdpr-152fz-export.sh');" \
    || log "WARN: Could not write to dsar_audit_log"
fi

# ── 3. Summary ─────────────────────────────────────────────────────────────────
echo ""
log "=== Request $REQUEST_ID Complete ==="
log "Export: $EXPORT_FILE"
log "Audit log: $LOG_FILE"
echo ""
echo "ФЗ-152 compliance:"
echo "  - SLA for access response: 10 calendar days from request date"
echo "  - SLA for erasure: 30 days from erasure request"
echo "  - Send export to subject at: $EMAIL_LOWER"
echo "  - Log this request in your Роскомнадзор notification registry"
echo ""
echo "Next steps if DELETE was run:"
echo "  1. Verify amoCRM: DELETE https://${AMOCRM_SUBDOMAIN:-}.amocrm.ru/api/v4/contacts/{id}"
echo "  2. Verify HubSpot: DELETE https://api.hubapi.com/crm/v3/objects/contacts/{id}"
echo "  3. Request Clearbit data deletion: privacy@clearbit.com"
echo "  4. Notify Роскомнадзор if required (repeated/systematic violations)"
