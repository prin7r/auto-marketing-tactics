#!/usr/bin/env bash
# =============================================================================
# tax-export-1099-ndfl.sh — Annual affiliate payout tax report exporter
# Produces:
#   - One CSV per US partner → IRS 1099-NEC format (>= $600 USD threshold)
#   - One aggregate CSV for Russian partners → 6-НДФЛ summary format
# Usage: ./scripts/tax-export-1099-ndfl.sh --year=YYYY [--output-dir=PATH]
# =============================================================================
set -euo pipefail

_on_error() {
  local exit_code=$?
  echo "[TAX_EXPORT][ERROR] Failed at line ${BASH_LINENO[0]}: ${BASH_COMMAND}" >&2
  exit "${exit_code}"
}
trap '_on_error' ERR

# ---------------------------------------------------------------------------
# Defaults + args
# ---------------------------------------------------------------------------
YEAR=$(date '+%Y')
OUTPUT_DIR=""

for arg in "$@"; do
  case "${arg}" in
    --year=*)    YEAR="${arg#*=}" ;;
    --output-dir=*) OUTPUT_DIR="${arg#*=}" ;;
    *) echo "[TAX_EXPORT][WARN] Unknown argument: ${arg}" >&2 ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "${SCRIPT_DIR}")"
ENV_FILE="${ROOT_DIR}/.env"

log()  { echo "[TAX_EXPORT][$(date '+%H:%M:%S')] $*"; }
ok()   { echo "[TAX_EXPORT][OK] $*"; }
warn() { echo "[TAX_EXPORT][WARN] $*" >&2; }
die()  { echo "[TAX_EXPORT][FATAL] $*" >&2; exit 1; }

# ---------------------------------------------------------------------------
# Load env
# ---------------------------------------------------------------------------
if [[ -f "${ENV_FILE}" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

POSTGRES_USER="${POSTGRES_USER:-affiliate}"
POSTGRES_DB="${POSTGRES_DB:-affiliate_db}"
POSTGRES_PASSWORD="${POSTGRES_PASSWORD:-changeme}"
PG_URI="postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:5432/${POSTGRES_DB}"

# ---------------------------------------------------------------------------
# Output directory
# ---------------------------------------------------------------------------
if [[ -z "${OUTPUT_DIR}" ]]; then
  OUTPUT_DIR="${ROOT_DIR}/exports/tax/${YEAR}"
fi
mkdir -p "${OUTPUT_DIR}"
log "Output directory: ${OUTPUT_DIR}"

# ---------------------------------------------------------------------------
# Postgres helper
# ---------------------------------------------------------------------------
pg() {
  PGPASSWORD="${POSTGRES_PASSWORD}" psql "${PG_URI}" -v ON_ERROR_STOP=1 "$@"
}

pg_csv() {
  local sql="$1"
  local outfile="$2"
  PGPASSWORD="${POSTGRES_PASSWORD}" psql "${PG_URI}" -v ON_ERROR_STOP=1 \
    -c "COPY (${sql}) TO STDOUT WITH (FORMAT CSV, HEADER TRUE);" \
    > "${outfile}"
}

# ---------------------------------------------------------------------------
# Verify year is sane
# ---------------------------------------------------------------------------
if ! [[ "${YEAR}" =~ ^[0-9]{4}$ ]]; then
  die "Invalid year: ${YEAR}"
fi

log "Exporting tax data for year ${YEAR}"

# ---------------------------------------------------------------------------
# 1. US 1099-NEC — one file per partner earning >= $600 USD
# ---------------------------------------------------------------------------
log "Generating US 1099-NEC reports (threshold: \$600 USD)..."

# Fetch list of qualifying US partners
PARTNER_LIST_FILE="${OUTPUT_DIR}/_us_partners_${YEAR}.tmp.csv"

pg_csv "
  SELECT
    p.id            AS partner_id,
    p.name          AS recipient_name,
    p.email         AS recipient_email,
    p.tax_id_hashed AS ein_ssn_hashed,
    COALESCE(SUM(py.total), 0)::numeric(18,2) AS total_paid_usd
  FROM partners p
  JOIN payouts py ON py.partner_id = p.id
  WHERE p.tax_country = 'US'
    AND py.currency    = 'USD'
    AND py.status      = 'paid'
    AND py.period_start >= '${YEAR}-01-01'
    AND py.period_start <  '${YEAR + 1}-01-01'
  GROUP BY p.id, p.name, p.email, p.tax_id_hashed
  HAVING COALESCE(SUM(py.total), 0) >= 600
  ORDER BY total_paid_usd DESC
" "${PARTNER_LIST_FILE}"

PARTNER_COUNT=$(tail -n +2 "${PARTNER_LIST_FILE}" | wc -l | tr -d ' ')
log "  Qualifying US partners: ${PARTNER_COUNT}"

if (( PARTNER_COUNT == 0 )); then
  warn "No US partners met the \$600 1099-NEC threshold for ${YEAR}"
else
  # For each partner generate an individual 1099-NEC CSV
  while IFS=',' read -r partner_id recipient_name recipient_email ein_hashed total_paid; do
    # Skip CSV header row
    [[ "${partner_id}" == "partner_id" ]] && continue

    SAFE_NAME=$(echo "${recipient_name}" | tr -cd '[:alnum:]_-' | head -c 40)
    OUTFILE="${OUTPUT_DIR}/1099-NEC_${YEAR}_${SAFE_NAME}_${partner_id}.csv"

    pg_csv "
      SELECT
        '1099-NEC'                         AS form_type,
        '${YEAR}'                          AS tax_year,
        p.name                             AS recipient_name,
        p.email                            AS recipient_email,
        p.tax_id_hashed                    AS recipient_tin_hashed,
        p.country                          AS recipient_country,
        py.period_start::date              AS period_start,
        py.period_end::date                AS period_end,
        py.total::numeric(18,2)            AS amount_usd,
        py.currency,
        py.status,
        py.stripe_transfer_id              AS payment_reference,
        py.created_at::date                AS paid_date
      FROM partners p
      JOIN payouts py ON py.partner_id = p.id
      WHERE p.id = '${partner_id}'
        AND py.currency    = 'USD'
        AND py.status      = 'paid'
        AND py.period_start >= '${YEAR}-01-01'
        AND py.period_start <  '$((YEAR + 1))-01-01'
      ORDER BY py.period_start
    " "${OUTFILE}"

    ok "  Written: $(basename "${OUTFILE}") (total: \$${total_paid})"
  done < "${PARTNER_LIST_FILE}"
fi

rm -f "${PARTNER_LIST_FILE}"

# ---------------------------------------------------------------------------
# 2. Russian 6-НДФЛ aggregate — all RU partners, YooKassa payouts
# ---------------------------------------------------------------------------
log "Generating 6-НДФЛ aggregate report for RU partners..."
NDFL_FILE="${OUTPUT_DIR}/6-NDFL_${YEAR}_aggregate.csv"

pg_csv "
  SELECT
    '6-НДФЛ'                                   AS форма,
    '${YEAR}'                                  AS налоговый_период,
    p.name                                     AS фио_партнёра,
    p.email                                    AS email,
    p.tax_id_hashed                            AS инн_хэш,
    py.period_start::date                      AS период_начало,
    py.period_end::date                        AS период_конец,
    py.total::numeric(18,2)                    AS сумма_рублей,
    py.currency,
    ROUND(py.total * 0.13, 2)::numeric(18,2)   AS ндфл_13_процентов,
    py.yookassa_payment_id                     AS ид_транзакции,
    py.status                                  AS статус,
    py.created_at::date                        AS дата_выплаты
  FROM partners p
  JOIN payouts py ON py.partner_id = p.id
  WHERE p.tax_country = 'RU'
    AND py.currency    = 'RUB'
    AND py.status      = 'paid'
    AND py.period_start >= '${YEAR}-01-01'
    AND py.period_start <  '$((YEAR + 1))-01-01'
  ORDER BY p.name, py.period_start
" "${NDFL_FILE}"

RU_COUNT=$(tail -n +2 "${NDFL_FILE}" | wc -l | tr -d ' ')
log "  RU payout rows: ${RU_COUNT}"
ok "Written: $(basename "${NDFL_FILE}")"

# ---------------------------------------------------------------------------
# 3. Full yearly payout dump (all jurisdictions, all currencies)
# ---------------------------------------------------------------------------
log "Generating full yearly payout dump..."
FULL_DUMP="${OUTPUT_DIR}/payouts_full_${YEAR}.csv"

pg_csv "
  SELECT
    p.id                AS partner_id,
    p.name              AS partner_name,
    p.email             AS partner_email,
    p.country           AS country,
    p.tax_country       AS tax_country,
    p.payment_method,
    py.period_start::date,
    py.period_end::date,
    py.total::numeric(18,2),
    py.currency,
    py.status,
    py.stripe_transfer_id,
    py.yookassa_payment_id,
    py.created_at::date AS paid_date
  FROM partners p
  JOIN payouts py ON py.partner_id = p.id
  WHERE py.period_start >= '${YEAR}-01-01'
    AND py.period_start <  '$((YEAR + 1))-01-01'
  ORDER BY py.created_at
" "${FULL_DUMP}"

FULL_COUNT=$(tail -n +2 "${FULL_DUMP}" | wc -l | tr -d ' ')
ok "Written: $(basename "${FULL_DUMP}") (${FULL_COUNT} rows)"

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo ""
log "=============================="
ok "Tax export complete for ${YEAR}"
log "  Output dir : ${OUTPUT_DIR}"
log "  US 1099-NEC: ${PARTNER_COUNT} files"
log "  6-НДФЛ rows: ${RU_COUNT}"
log "  Full dump  : ${FULL_COUNT} rows"
log "=============================="
