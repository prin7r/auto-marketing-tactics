#!/usr/bin/env bash
# =============================================================================
# setup.sh — Full-stack affiliate system bootstrap
# Usage: ./scripts/setup.sh [--skip-network-checks]
# =============================================================================
set -euo pipefail

# ---------------------------------------------------------------------------
# Trap: print context on any failure
# ---------------------------------------------------------------------------
_on_error() {
  local exit_code=$?
  local line_no=$1
  echo ""
  echo "[SETUP][ERROR] Script failed at line ${line_no} with exit code ${exit_code}" >&2
  echo "[SETUP][ERROR] Last command: ${BASH_COMMAND}" >&2
  exit "${exit_code}"
}
trap '_on_error ${LINENO}' ERR

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "${SCRIPT_DIR}")"
ENV_FILE="${ROOT_DIR}/.env"

log()  { echo "[SETUP][$(date '+%H:%M:%S')] $*"; }
ok()   { echo "[SETUP][OK]  $*"; }
warn() { echo "[SETUP][WARN] $*" >&2; }
die()  { echo "[SETUP][FATAL] $*" >&2; exit 1; }

SKIP_NETWORK_CHECKS=false
for arg in "$@"; do
  [[ "${arg}" == "--skip-network-checks" ]] && SKIP_NETWORK_CHECKS=true
done

# ---------------------------------------------------------------------------
# 1. Pre-flight: verify required tools
# ---------------------------------------------------------------------------
log "Checking required tools..."
for tool in docker docker-compose curl psql; do
  if ! command -v "${tool}" &>/dev/null; then
    # docker compose v2 plugin replaces docker-compose binary
    if [[ "${tool}" == "docker-compose" ]]; then
      if docker compose version &>/dev/null 2>&1; then
        ok "  docker compose (plugin) found"
        COMPOSE_CMD="docker compose"
        continue
      fi
    fi
    die "Required tool not found: ${tool}. Please install it first."
  fi
  ok "  ${tool} found"
done
: "${COMPOSE_CMD:=docker-compose}"

# ---------------------------------------------------------------------------
# 2. Load environment
# ---------------------------------------------------------------------------
if [[ ! -f "${ENV_FILE}" ]]; then
  if [[ -f "${ROOT_DIR}/.env.example" ]]; then
    log ".env not found — copying .env.example to .env"
    cp "${ROOT_DIR}/.env.example" "${ENV_FILE}"
    warn "Please edit ${ENV_FILE} and fill in all required secrets before re-running."
    warn "At minimum set: POSTGRES_PASSWORD, N8N_ENCRYPTION_KEY, IMPACT_ACCOUNT_SID, ADMITAD_CLIENT_ID"
    exit 1
  else
    die ".env and .env.example both missing in ${ROOT_DIR}"
  fi
fi

log "Loading environment from ${ENV_FILE}"
# Export without overriding shell env so callers can override
set -a
# shellcheck disable=SC1090
source "${ENV_FILE}"
set +a

# ---------------------------------------------------------------------------
# 3. Validate critical env vars
# ---------------------------------------------------------------------------
log "Validating required environment variables..."
REQUIRED_VARS=(
  POSTGRES_USER POSTGRES_PASSWORD POSTGRES_DB DATABASE_URL
  N8N_ENCRYPTION_KEY N8N_BASIC_AUTH_USER N8N_BASIC_AUTH_PASSWORD
)
missing=()
for var in "${REQUIRED_VARS[@]}"; do
  if [[ -z "${!var:-}" ]]; then
    missing+=("${var}")
  fi
done
if [[ ${#missing[@]} -gt 0 ]]; then
  die "Missing required env vars: ${missing[*]}"
fi
ok "Environment variables look good"

# ---------------------------------------------------------------------------
# 4. Start Docker Compose services
# ---------------------------------------------------------------------------
log "Starting services with ${COMPOSE_CMD}..."
cd "${ROOT_DIR}"
${COMPOSE_CMD} up -d --remove-orphans
ok "docker-compose up -d completed"

# ---------------------------------------------------------------------------
# 5. Wait for Postgres to be healthy
# ---------------------------------------------------------------------------
log "Waiting for Postgres to become healthy..."
POSTGRES_TIMEOUT=60
elapsed=0
until docker exec affiliate_postgres \
      pg_isready -U "${POSTGRES_USER}" -d "${POSTGRES_DB}" -q 2>/dev/null; do
  if (( elapsed >= POSTGRES_TIMEOUT )); then
    die "Postgres did not become ready within ${POSTGRES_TIMEOUT}s"
  fi
  sleep 2
  (( elapsed += 2 ))
  echo -n "."
done
echo ""
ok "Postgres is ready (took ${elapsed}s)"

# ---------------------------------------------------------------------------
# 6. Wait for n8n to be healthy
# ---------------------------------------------------------------------------
log "Waiting for n8n to be reachable on port ${N8N_PORT:-5678}..."
N8N_URL="${N8N_PROTOCOL:-http}://${N8N_HOST:-localhost}:${N8N_PORT:-5678}"
N8N_TIMEOUT=90
elapsed=0
until curl -s -o /dev/null -w "%{http_code}" \
      -u "${N8N_BASIC_AUTH_USER}:${N8N_BASIC_AUTH_PASSWORD}" \
      "${N8N_URL}/healthz" 2>/dev/null | grep -qE "^(200|401)$"; do
  if (( elapsed >= N8N_TIMEOUT )); then
    die "n8n did not become ready within ${N8N_TIMEOUT}s"
  fi
  sleep 3
  (( elapsed += 3 ))
  echo -n "."
done
echo ""
ok "n8n is reachable at ${N8N_URL}"

# ---------------------------------------------------------------------------
# 7. Apply SQL migrations
# ---------------------------------------------------------------------------
log "Applying SQL migrations..."
PG_URI="${DATABASE_URL}"

apply_sql() {
  local file="$1"
  local label="$2"
  if [[ ! -f "${file}" ]]; then
    die "SQL file not found: ${file}"
  fi
  log "  Applying ${label}..."
  psql "${PG_URI}" -v ON_ERROR_STOP=1 -f "${file}" -q
  ok "  ${label} applied"
}

apply_sql "${ROOT_DIR}/sql/001-schema.sql" "001-schema.sql"
apply_sql "${ROOT_DIR}/sql/002-views.sql"  "002-views.sql"

# ---------------------------------------------------------------------------
# 8. Seed n8n credentials via CLI
# ---------------------------------------------------------------------------
log "Seeding n8n credentials (HTTP-based)..."

N8N_API="${N8N_URL}/api/v1"
N8N_AUTH_HEADER="Authorization: Basic $(printf '%s:%s' "${N8N_BASIC_AUTH_USER}" "${N8N_BASIC_AUTH_PASSWORD}" | base64)"

seed_n8n_credential() {
  local name="$1"
  local type="$2"
  local data_json="$3"

  # Check if already exists
  existing=$(curl -s -H "${N8N_AUTH_HEADER}" "${N8N_API}/credentials" | \
    python3 -c "import sys,json; items=json.load(sys.stdin).get('data',[]); print(next((i['id'] for i in items if i['name']==\"${name}\"),'')" 2>/dev/null || true)

  if [[ -n "${existing}" ]]; then
    ok "  Credential '${name}' already exists (id=${existing}), skipping"
    return
  fi

  curl -s -X POST "${N8N_API}/credentials" \
    -H "${N8N_AUTH_HEADER}" \
    -H "Content-Type: application/json" \
    -d "{\"name\":\"${name}\",\"type\":\"${type}\",\"data\":${data_json}}" \
    -o /dev/null -w "  Credential '${name}' created (HTTP %{http_code})\n"
}

# Seed Postgres connection
if [[ -n "${DATABASE_URL:-}" ]]; then
  seed_n8n_credential "affiliate-postgres" "postgres" \
    "{\"host\":\"postgres\",\"port\":5432,\"database\":\"${POSTGRES_DB}\",\"user\":\"${POSTGRES_USER}\",\"password\":\"${POSTGRES_PASSWORD}\",\"ssl\":false}"
fi

# Seed Stripe if configured
if [[ -n "${STRIPE_SECRET_KEY:-}" ]]; then
  seed_n8n_credential "stripe-affiliate" "stripeApi" \
    "{\"secretKey\":\"${STRIPE_SECRET_KEY}\"}"
fi

ok "n8n credential seeding complete"

# ---------------------------------------------------------------------------
# 9. Network reachability checks
# ---------------------------------------------------------------------------
if [[ "${SKIP_NETWORK_CHECKS}" == "false" ]]; then
  log "Checking external API reachability..."

  check_url() {
    local label="$1"
    local url="$2"
    local expected_min="$3"   # minimum HTTP status considered non-error
    local http_code
    http_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "${url}" || true)
    if (( http_code >= expected_min )); then
      ok "  ${label}: HTTP ${http_code}"
    else
      warn "  ${label}: HTTP ${http_code} — check credentials or network"
    fi
  }

  # Impact.com API: a 401 means the endpoint is reachable (credentials not configured yet is OK)
  if [[ -n "${IMPACT_ACCOUNT_SID:-}" ]] && [[ -n "${IMPACT_AUTH_TOKEN:-}" ]]; then
    IMPACT_URL="https://api.impact.com/Mediapartners/${IMPACT_ACCOUNT_SID}/Programs"
    http_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 \
      -u "${IMPACT_ACCOUNT_SID}:${IMPACT_AUTH_TOKEN}" "${IMPACT_URL}" || true)
    if (( http_code >= 200 && http_code < 500 )); then
      ok "  Impact.com API: HTTP ${http_code}"
    else
      warn "  Impact.com API: HTTP ${http_code} — verify IMPACT_ACCOUNT_SID + IMPACT_AUTH_TOKEN"
    fi
  else
    warn "  Impact.com credentials not set — skipping reachability check"
  fi

  # Admitad OAuth token endpoint
  if [[ -n "${ADMITAD_CLIENT_ID:-}" ]] && [[ -n "${ADMITAD_CLIENT_SECRET:-}" ]]; then
    http_code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 \
      -X POST "https://api.admitad.com/token/" \
      -d "grant_type=client_credentials&client_id=${ADMITAD_CLIENT_ID}&client_secret=${ADMITAD_CLIENT_SECRET}&scope=advcampaigns" || true)
    if (( http_code >= 200 && http_code < 500 )); then
      ok "  Admitad API: HTTP ${http_code}"
    else
      warn "  Admitad API: HTTP ${http_code} — verify ADMITAD_CLIENT_ID + ADMITAD_CLIENT_SECRET"
    fi
  else
    warn "  Admitad credentials not set — skipping reachability check"
  fi

  check_url "YooKassa" "https://api.yookassa.ru/v3/payments?limit=1" 200
else
  warn "Skipping network checks (--skip-network-checks)"
fi

# ---------------------------------------------------------------------------
# Done
# ---------------------------------------------------------------------------
echo ""
log "============================================================"
ok "Setup complete!"
log "  n8n:            ${N8N_URL}"
log "  Grafana:        http://localhost:3001  (admin / \${GRAFANA_ADMIN_PASSWORD})"
log "  Partner Portal: http://localhost:3000"
log "  Postgres:       localhost:5432 / db=${POSTGRES_DB}"
log "============================================================"
