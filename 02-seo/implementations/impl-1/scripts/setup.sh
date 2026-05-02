#!/usr/bin/env bash
set -euo pipefail

# setup.sh — Bootstrap SEO Dual-Stack RU+Global impl-1
# Run from the impl-1/ directory: ./scripts/setup.sh

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

log()  { echo "[setup] $*"; }
err()  { echo "[setup][ERROR] $*" >&2; exit 1; }
warn() { echo "[setup][WARN] $*" >&2; }

# ── 1. Preflight checks ─────────────────────────────────────────────────────

command -v docker >/dev/null 2>&1 || err "docker not found. Install Docker Desktop or Docker Engine."
docker compose version >/dev/null 2>&1 || err "docker compose (v2) not found."

if [[ ! -f "$IMPL_DIR/.env" ]]; then
  if [[ -f "$IMPL_DIR/.env.example" ]]; then
    warn ".env not found. Copying .env.example to .env — fill in real values before proceeding."
    cp "$IMPL_DIR/.env.example" "$IMPL_DIR/.env"
    err "Edit .env and re-run setup.sh"
  else
    err ".env not found and .env.example missing."
  fi
fi

# Load env
set -a
# shellcheck disable=SC1091
source "$IMPL_DIR/.env"
set +a

log "Using N8N_BASIC_AUTH_USER=${N8N_BASIC_AUTH_USER:-admin}"

# ── 2. Generate secrets if missing ──────────────────────────────────────────

if [[ "${N8N_ENCRYPTION_KEY:-REPLACE_ME_32CHAR_RANDOM_STRING}" == "REPLACE_ME"* ]]; then
  NEW_KEY=$(openssl rand -hex 16)
  sed -i.bak "s/N8N_ENCRYPTION_KEY=.*/N8N_ENCRYPTION_KEY=${NEW_KEY}/" "$IMPL_DIR/.env"
  log "Generated N8N_ENCRYPTION_KEY: ${NEW_KEY}"
fi

if [[ "${N8N_BASIC_AUTH_PASSWORD:-REPLACE_ME_STRONG_PASSWORD}" == "REPLACE_ME"* ]]; then
  NEW_PASS=$(openssl rand -base64 18 | tr -dc 'A-Za-z0-9' | head -c 20)
  sed -i.bak "s/N8N_BASIC_AUTH_PASSWORD=.*/N8N_BASIC_AUTH_PASSWORD=${NEW_PASS}/" "$IMPL_DIR/.env"
  log "Generated N8N_BASIC_AUTH_PASSWORD: ${NEW_PASS}"
fi

# ── 3. Start Docker services ─────────────────────────────────────────────────

log "Starting Docker services..."
cd "$IMPL_DIR"
docker compose up -d postgres redis

log "Waiting for Postgres to be ready..."
until docker compose exec -T postgres pg_isready -U "${POSTGRES_USER:-postgres}" >/dev/null 2>&1; do
  sleep 2
  echo -n "."
done
echo ""
log "Postgres ready."

# ── 4. Apply SQL migrations ──────────────────────────────────────────────────

log "Applying SQL migrations..."

docker compose exec -T postgres psql \
  -U "${POSTGRES_USER:-postgres}" \
  -d "${POSTGRES_DB:-seodb}" \
  -f /dev/stdin < "$IMPL_DIR/sql/001-schema.sql" \
  && log "001-schema.sql applied" \
  || warn "001-schema.sql may have already been applied (ignore if tables exist)"

docker compose exec -T postgres psql \
  -U "${POSTGRES_USER:-postgres}" \
  -d "${POSTGRES_DB:-seodb}" \
  -f /dev/stdin < "$IMPL_DIR/sql/002-views.sql" \
  && log "002-views.sql applied" \
  || warn "002-views.sql may have already been applied"

# ── 5. Start remaining services ──────────────────────────────────────────────

log "Starting n8n, lighthouse, chrome..."
docker compose up -d n8n n8n-worker lighthouse chrome

log "Waiting for n8n to be healthy..."
N8N_URL="http://localhost:${N8N_PORT:-5678}"
N8N_PASS="${N8N_BASIC_AUTH_PASSWORD:-}"
N8N_USER="${N8N_BASIC_AUTH_USER:-admin}"

for i in $(seq 1 30); do
  if curl -sf -u "${N8N_USER}:${N8N_PASS}" "${N8N_URL}/healthz" >/dev/null 2>&1; then
    log "n8n is up."
    break
  fi
  sleep 3
  echo -n "."
  if [[ $i -eq 30 ]]; then
    err "n8n did not become healthy after 90s. Check logs: docker compose logs n8n"
  fi
done
echo ""

# ── 6. Import n8n workflows ──────────────────────────────────────────────────

log "Importing n8n workflows..."

for workflow_file in "$IMPL_DIR/n8n-workflows/"*.json; do
  workflow_name=$(basename "$workflow_file" .json)
  http_status=$(curl -s -o /dev/null -w "%{http_code}" \
    -u "${N8N_USER}:${N8N_PASS}" \
    -X POST "${N8N_URL}/api/v1/workflows" \
    -H "Content-Type: application/json" \
    -d @"$workflow_file")

  if [[ "$http_status" == "200" || "$http_status" == "201" ]]; then
    log "Imported: $workflow_name"
  else
    warn "Failed to import $workflow_name (HTTP $http_status) — import manually via n8n UI"
  fi
done

# ── 7. Seed n8n credentials ───────────────────────────────────────────────────

log "Seeding n8n credentials (Postgres connection)..."

PG_CRED_PAYLOAD=$(cat <<EOF
{
  "name": "SEO PostgreSQL",
  "type": "postgres",
  "data": {
    "host": "postgres",
    "port": 5432,
    "database": "${POSTGRES_DB:-seodb}",
    "user": "${POSTGRES_USER:-postgres}",
    "password": "${POSTGRES_PASSWORD:-postgres}",
    "ssl": false
  }
}
EOF
)

curl -sf -u "${N8N_USER}:${N8N_PASS}" \
  -X POST "${N8N_URL}/api/v1/credentials" \
  -H "Content-Type: application/json" \
  -d "$PG_CRED_PAYLOAD" >/dev/null \
  && log "Postgres credential seeded" \
  || warn "Postgres credential seed failed — add manually in n8n UI"

# ── 8. Summary ────────────────────────────────────────────────────────────────

echo ""
log "=========================================="
log "Setup complete!"
log "n8n UI:        ${N8N_URL}"
log "n8n login:     ${N8N_USER} / (see .env)"
log "Lighthouse CI: http://localhost:9001"
log ""
log "Next steps:"
log "  1. Configure API credentials in n8n UI (Anthropic, Ahrefs, Slack, etc.)"
log "  2. Activate workflows in n8n"
log "  3. Run: ./scripts/health-check.sh"
log "  4. Test tech audit: trigger workflow-1 manually in n8n"
log "=========================================="
