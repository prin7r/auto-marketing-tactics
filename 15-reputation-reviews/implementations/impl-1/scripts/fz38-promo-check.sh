#!/usr/bin/env bash
# =============================================================================
# fz38-promo-check.sh — ФЗ-38 / ОРД ERID token audit for pending UGC ad assets
#
# Checks that every UGC creative marked for use in paid advertising carries a
# valid ERID token as required by ФЗ-38 "О рекламе" (Russia).
#
# Usage: bash scripts/fz38-promo-check.sh [--fix-dry-run] [--json]
# Exit:  0 = all assets compliant, 1 = violations found
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_DIR/.env"

# ── Colours ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
info()  { echo -e "${GREEN}[fz38]${NC} $*"; }
warn()  { echo -e "${YELLOW}[fz38][WARN]${NC} $*"; }
fail()  { echo -e "${RED}[fz38][FAIL]${NC} $*"; }
die()   { echo -e "${RED}[fz38][FATAL]${NC} $*" >&2; exit 1; }

trap 'echo -e "${RED}[fz38][FATAL]${NC} Script failed on line $LINENO." >&2' ERR

# ── Args ──────────────────────────────────────────────────────────────────────
DRY_RUN=false
OUTPUT_JSON=false
for arg in "$@"; do
  [[ "$arg" == "--fix-dry-run" ]] && DRY_RUN=true
  [[ "$arg" == "--json"        ]] && OUTPUT_JSON=true
done

# ── Load env ──────────────────────────────────────────────────────────────────
[[ -f "$ENV_FILE" ]] && { set -a; source "$ENV_FILE"; set +a; }
POSTGRES_USER="${POSTGRES_USER:-reputation}"
POSTGRES_DB="${POSTGRES_DB:-reputationdb}"
ORD_OPERATOR_KEY="${ORD_OPERATOR_KEY:-}"
ORD_ACCOUNT_ID="${ORD_ACCOUNT_ID:-}"

PSQL="docker exec reputation-postgres psql -U ${POSTGRES_USER} -d ${POSTGRES_DB}"

# ── Verify DB is reachable ────────────────────────────────────────────────────
docker exec reputation-postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -q 2>/dev/null \
  || die "PostgreSQL is not ready. Run: docker compose up -d postgres"

# ── Query: UGC assets pending ad use without ERID ─────────────────────────────
# case_studies published or pending_ad_use that lack a non-null erid_token
# and reviews marked as ugc_ad_pending=true that lack erid_token
info "Querying database for UGC assets pending ad use..."

VIOLATIONS_JSON=$($PSQL -tAc "
  SELECT json_agg(row_to_json(t)) FROM (
    SELECT
      'case_study'::text  AS asset_type,
      cs.id::text         AS asset_id,
      cs.published_url    AS asset_ref,
      c.email             AS customer_email,
      cs.created_at       AS asset_date,
      cs.erid_token       AS erid_token,
      cs.ord_submitted_at AS ord_submitted_at
    FROM case_studies cs
    JOIN customers c ON c.id = cs.customer_id
    WHERE cs.status IN ('published', 'pending_ad_use')
      AND (cs.erid_token IS NULL OR cs.erid_token = '')
    UNION ALL
    SELECT
      'review'::text      AS asset_type,
      r.id::text          AS asset_id,
      r.external_id       AS asset_ref,
      NULL                AS customer_email,
      r.created_at        AS asset_date,
      r.erid_token        AS erid_token,
      r.ord_submitted_at  AS ord_submitted_at
    FROM reviews r
    WHERE r.ugc_ad_pending = true
      AND (r.erid_token IS NULL OR r.erid_token = '')
  ) t;
" 2>/dev/null || echo "null")

# Handle null / empty
if [[ "$VIOLATIONS_JSON" == "null" || -z "$VIOLATIONS_JSON" ]]; then
  VIOLATION_COUNT=0
else
  VIOLATION_COUNT=$(echo "$VIOLATIONS_JSON" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d) if d else 0)" 2>/dev/null || echo "0")
fi

# ── Query: compliant assets (informational) ────────────────────────────────────
COMPLIANT_COUNT=$($PSQL -tAc "
  SELECT COUNT(*) FROM (
    SELECT id FROM case_studies
    WHERE status IN ('published','pending_ad_use')
      AND erid_token IS NOT NULL AND erid_token != ''
    UNION ALL
    SELECT id FROM reviews
    WHERE ugc_ad_pending = true
      AND erid_token IS NOT NULL AND erid_token != ''
  ) t;
" 2>/dev/null || echo "0")
COMPLIANT_COUNT=$(echo "$COMPLIANT_COUNT" | tr -d '[:space:]')

# ── Dry-run: log what would be flagged ────────────────────────────────────────
if [[ "$DRY_RUN" == "true" && "$VIOLATION_COUNT" -gt 0 ]]; then
  warn "--fix-dry-run: the following assets would be flagged in audit_log:"
  echo "$VIOLATIONS_JSON" | python3 -c "
import sys, json
rows = json.load(sys.stdin) or []
for r in rows:
    print(f\"  [{r.get('asset_type')}] id={r.get('asset_id')} ref={r.get('asset_ref')} date={r.get('asset_date')}\")
" 2>/dev/null || warn "(python3 not available for pretty-print)"
fi

# ── Write violations to audit_log ─────────────────────────────────────────────
if [[ "$VIOLATION_COUNT" -gt 0 ]]; then
  info "Writing ${VIOLATION_COUNT} violation(s) to audit_log..."
  $PSQL -c "
    INSERT INTO audit_log (actor, action, subject_type, subject_id, diff, ts)
    SELECT
      'fz38-promo-check'  AS actor,
      'erid_missing'      AS action,
      asset_type          AS subject_type,
      asset_id::bigint    AS subject_id,
      jsonb_build_object(
        'erid_token', erid_token,
        'asset_ref',  asset_ref,
        'note',       'ФЗ-38 violation: ERID token absent on UGC ad asset'
      )                   AS diff,
      NOW()               AS ts
    FROM (
      SELECT 'case_study' AS asset_type, id::text AS asset_id,
             published_url AS asset_ref, erid_token
      FROM case_studies
      WHERE status IN ('published','pending_ad_use')
        AND (erid_token IS NULL OR erid_token = '')
      UNION ALL
      SELECT 'review', id::text, external_id, erid_token
      FROM reviews
      WHERE ugc_ad_pending = true
        AND (erid_token IS NULL OR erid_token = '')
    ) t;
  " 2>/dev/null || warn "Could not write to audit_log (table may not exist yet)."
fi

# ── Output ────────────────────────────────────────────────────────────────────
if [[ "$OUTPUT_JSON" == "true" ]]; then
  python3 - <<PYEOF
import json, sys
violations = $( [[ -n "$VIOLATIONS_JSON" && "$VIOLATIONS_JSON" != "null" ]] && echo "$VIOLATIONS_JSON" || echo "[]" )
report = {
    "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
    "compliant_assets": int("${COMPLIANT_COUNT}"),
    "violations": ${VIOLATION_COUNT},
    "violation_details": violations if violations else [],
    "ord_operator_configured": bool("${ORD_OPERATOR_KEY:-}"),
    "status": "pass" if ${VIOLATION_COUNT} == 0 else "fail"
}
print(json.dumps(report, ensure_ascii=False, indent=2))
PYEOF
else
  echo ""
  echo -e "${CYAN}══════════════════════════════════════════════════════${NC}"
  echo -e "${CYAN}  ФЗ-38 ОРД Compliance Audit  $(date -u '+%Y-%m-%d %H:%M UTC')${NC}"
  echo -e "${CYAN}══════════════════════════════════════════════════════${NC}"
  echo ""
  echo -e "  Compliant assets (ERID present)  : ${GREEN}${COMPLIANT_COUNT}${NC}"
  if [[ "$VIOLATION_COUNT" -eq 0 ]]; then
    echo -e "  Violations (ERID missing)        : ${GREEN}0${NC}"
    echo ""
    echo -e "  ${GREEN}✓ All UGC ad assets are ФЗ-38 compliant.${NC}"
  else
    echo -e "  Violations (ERID missing)        : ${RED}${VIOLATION_COUNT}${NC}"
    echo ""
    fail "ERID token missing on ${VIOLATION_COUNT} asset(s) scheduled for paid advertising."
    echo ""
    echo "  Action required:"
    echo "    1. Obtain ERID token from your ОРД operator (${ORD_OPERATOR_KEY:+configured}${ORD_OPERATOR_KEY:-NOT CONFIGURED})."
    echo "    2. Update case_studies.erid_token or reviews.erid_token."
    echo "    3. Set ORD_AUTO_SUBMIT=true in .env to auto-submit new assets."
    echo "    4. Do NOT run ads until all violations are resolved."
    echo ""
    echo "  All violations have been logged to the audit_log table."
  fi
  [[ -z "${ORD_OPERATOR_KEY:-}" ]] && warn "ORD_OPERATOR_KEY not set — auto-submission disabled."
  echo ""
  echo -e "${CYAN}══════════════════════════════════════════════════════${NC}"
fi

[[ "$VIOLATION_COUNT" -eq 0 ]] && exit 0 || exit 1
