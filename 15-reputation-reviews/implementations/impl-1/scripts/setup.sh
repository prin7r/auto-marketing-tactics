#!/usr/bin/env bash
# =============================================================================
# setup.sh — One-shot bootstrap for the Dual-Market Reputation Hub
# Usage: bash scripts/setup.sh [--skip-connectivity]
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_DIR/.env"

# ── Colours ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; NC='\033[0m'
info()    { echo -e "${GREEN}[setup]${NC} $*"; }
warn()    { echo -e "${YELLOW}[setup][WARN]${NC} $*"; }
die()     { echo -e "${RED}[setup][FATAL]${NC} $*" >&2; exit 1; }

# ── Trap ──────────────────────────────────────────────────────────────────────
trap 'echo -e "${RED}[setup][FATAL]${NC} Setup failed on line $LINENO." >&2' ERR

# ── Args ──────────────────────────────────────────────────────────────────────
SKIP_CONNECTIVITY=false
for arg in "$@"; do
  [[ "$arg" == "--skip-connectivity" ]] && SKIP_CONNECTIVITY=true
done

# ── Pre-flight: .env exists ───────────────────────────────────────────────────
[[ -f "$ENV_FILE" ]] || die ".env not found. Copy .env.example to .env and fill required values."

# shellcheck source=/dev/null
set -a; source "$ENV_FILE"; set +a

# ── Required env vars ─────────────────────────────────────────────────────────
REQUIRED_VARS=(
  POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB
  REDIS_PASSWORD
  N8N_ENCRYPTION_KEY N8N_BASIC_AUTH_PASSWORD
  ANTHROPIC_API_KEY
)
MISSING=()
for v in "${REQUIRED_VARS[@]}"; do
  [[ -z "${!v:-}" ]] && MISSING+=("$v")
done
if [[ ${#MISSING[@]} -gt 0 ]]; then
  die "Missing required env vars: ${MISSING[*]}"
fi

# ── 1. Start containers ───────────────────────────────────────────────────────
info "Starting Docker Compose stack..."
cd "$PROJECT_DIR"
docker compose up -d --remove-orphans
info "Containers started."

# ── 2. Wait for PostgreSQL ────────────────────────────────────────────────────
info "Waiting for PostgreSQL to be ready..."
RETRIES=30
until docker exec reputation-postgres pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -q 2>/dev/null; do
  RETRIES=$((RETRIES - 1))
  [[ $RETRIES -le 0 ]] && die "PostgreSQL did not become ready in time."
  echo -n "."
  sleep 2
done
echo ""
info "PostgreSQL is ready."

# ── 3. Apply SQL migrations ───────────────────────────────────────────────────
info "Applying SQL migrations..."
PSQL="docker exec -i reputation-postgres psql -U ${POSTGRES_USER} -d ${POSTGRES_DB}"

# Check if schema already applied (idempotent)
TABLE_EXISTS=$(docker exec reputation-postgres psql -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -tAc \
  "SELECT COUNT(*) FROM information_schema.tables WHERE table_name='reviews';" 2>/dev/null || echo "0")

if [[ "$TABLE_EXISTS" == "1" ]]; then
  warn "Schema already exists — skipping migration (idempotent)."
else
  info "Applying 001-schema.sql..."
  $PSQL < "$PROJECT_DIR/sql/001-schema.sql"
  info "Applying 002-views.sql..."
  $PSQL < "$PROJECT_DIR/sql/002-views.sql"
  info "Migrations applied."
fi

# ── 4. Wait for n8n ──────────────────────────────────────────────────────────
info "Waiting for n8n to become healthy..."
N8N_RETRIES=60
until curl -sf -u "${N8N_BASIC_AUTH_USER:-admin}:${N8N_BASIC_AUTH_PASSWORD}" \
    "http://localhost:5678/healthz" > /dev/null 2>&1; do
  N8N_RETRIES=$((N8N_RETRIES - 1))
  [[ $N8N_RETRIES -le 0 ]] && die "n8n did not become healthy in time."
  echo -n "."
  sleep 3
done
echo ""
info "n8n is healthy."

# ── 5. Import n8n workflows via CLI ──────────────────────────────────────────
info "Importing n8n workflows..."
WORKFLOW_FILES=(
  "n8n-workflows/workflow-1-review-request.json"
  "n8n-workflows/workflow-2-response-triage.json"
  "n8n-workflows/workflow-3-case-study-gen.json"
)
for wf in "${WORKFLOW_FILES[@]}"; do
  WF_PATH="$PROJECT_DIR/$wf"
  if [[ -f "$WF_PATH" ]]; then
    info "  Importing $wf..."
    docker exec reputation-n8n n8n import:workflow --input="/host/${wf}" 2>/dev/null || \
      docker exec reputation-n8n sh -c \
        "n8n import:workflow --input=/home/node/.n8n/$(basename "$wf")" 2>/dev/null || \
      warn "  Could not auto-import $wf — import manually via UI at http://localhost:5678"
  else
    warn "  $wf not found — skipping."
  fi
done

# ── 6. Install Playwright browsers ───────────────────────────────────────────
info "Installing Playwright Chromium in scraper container..."
docker exec reputation-playwright npx playwright install chromium --with-deps 2>/dev/null || \
  warn "Playwright browser install skipped (may already be present in image)."

# ── 7. Connectivity checks ────────────────────────────────────────────────────
if [[ "$SKIP_CONNECTIVITY" == "true" ]]; then
  warn "Skipping connectivity checks (--skip-connectivity)."
else
  info "Verifying external API connectivity..."

  check_url() {
    local label="$1" url="$2" header="${3:-}"
    local http_args=(-sf -o /dev/null -w "%{http_code}" --max-time 10)
    [[ -n "$header" ]] && http_args+=(-H "$header")
    local code
    code=$(curl "${http_args[@]}" "$url" 2>/dev/null || echo "000")
    if [[ "$code" =~ ^(200|201|400|401|403|404|429)$ ]]; then
      info "  [OK $code] $label"
    else
      warn "  [FAIL $code] $label — check credentials / network"
    fi
  }

  # Trustpilot
  [[ -n "${TRUSTPILOT_API_KEY:-}" ]] && \
    check_url "Trustpilot API" \
      "https://api.trustpilot.com/v1/business-units/${TRUSTPILOT_BUSINESS_UNIT_ID:-test}" \
      "apikey: ${TRUSTPILOT_API_KEY}"

  # Google Business Profile
  [[ -n "${GBP_ACCESS_TOKEN:-}" ]] && \
    check_url "GBP API" \
      "https://mybusinessaccountmanagement.googleapis.com/v1/accounts" \
      "Authorization: Bearer ${GBP_ACCESS_TOKEN}"

  # Yotpo
  [[ -n "${YOTPO_APP_KEY:-}" ]] && \
    check_url "Yotpo API" \
      "https://api.yotpo.com/core/v3/stores/${YOTPO_APP_KEY:-test}/reviews?count=1"

  # Яндекс.Бизнес
  [[ -n "${YANDEX_BUSINESS_OAUTH_TOKEN:-}" ]] && \
    check_url "Яндекс.Бизнес API" \
      "https://api.business.yandex.net/v2/companies/${YANDEX_BUSINESS_COMPANY_ID:-test}/reviews" \
      "Authorization: OAuth ${YANDEX_BUSINESS_OAUTH_TOKEN}"

  # Anthropic (sentinel call)
  [[ -n "${ANTHROPIC_API_KEY:-}" ]] && \
    check_url "Anthropic API" \
      "https://api.anthropic.com/v1/models" \
      "x-api-key: ${ANTHROPIC_API_KEY}"
fi

# ── 8. Summary ────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}══════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}  Reputation Hub setup complete.${NC}"
echo -e "${GREEN}══════════════════════════════════════════════════════${NC}"
echo ""
echo "  n8n UI      → http://localhost:5678"
echo "  Grafana     → http://localhost:3000"
echo "  Playwright  → http://localhost:3001"
echo "  Postgres    → localhost:5432 (db: ${POSTGRES_DB})"
echo ""
echo "Next steps:"
echo "  1. Manually activate workflows in n8n UI if auto-import failed."
echo "  2. Run: bash scripts/health-check.sh"
echo "  3. Run: bash scripts/fz38-promo-check.sh"
echo ""
