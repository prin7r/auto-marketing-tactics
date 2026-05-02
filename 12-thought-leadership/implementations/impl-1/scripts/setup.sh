#!/usr/bin/env bash
# setup.sh — One-command infrastructure bootstrap for TL Repurpose Engine
# Usage: ./scripts/setup.sh [--dry-run]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DRY_RUN="${1:-}"

log()  { echo "[SETUP] $*"; }
warn() { echo "[SETUP][WARN] $*" >&2; }
die()  { echo "[SETUP][ERROR] $*" >&2; exit 1; }

# ─── Preflight ────────────────────────────────────────────────────────────────
log "Checking prerequisites..."

command -v docker >/dev/null 2>&1  || die "docker not found — install Docker Desktop"
command -v docker-compose >/dev/null 2>&1 || \
  docker compose version >/dev/null 2>&1  || die "docker-compose not found"

COMPOSE_CMD="docker compose"
docker compose version >/dev/null 2>&1 || COMPOSE_CMD="docker-compose"

# ─── .env check ───────────────────────────────────────────────────────────────
if [[ ! -f "$PROJECT_DIR/.env" ]]; then
  if [[ -f "$PROJECT_DIR/.env.example" ]]; then
    warn ".env not found — copying .env.example to .env"
    cp "$PROJECT_DIR/.env.example" "$PROJECT_DIR/.env"
    warn "IMPORTANT: Edit $PROJECT_DIR/.env and fill in all API keys before continuing"
    warn "Required: ANTHROPIC_API_KEY, POSTGRES_PASSWORD, REDIS_PASSWORD, N8N_ENCRYPTION_KEY"
    echo ""
    echo "  nano $PROJECT_DIR/.env"
    echo ""
    exit 1
  else
    die ".env and .env.example both missing"
  fi
fi

# ─── Validate required env vars ───────────────────────────────────────────────
log "Validating .env..."
source "$PROJECT_DIR/.env" 2>/dev/null || true

REQUIRED_VARS=(
  "ANTHROPIC_API_KEY"
  "POSTGRES_PASSWORD"
  "REDIS_PASSWORD"
  "N8N_ENCRYPTION_KEY"
  "N8N_BASIC_AUTH_PASSWORD"
)

MISSING=()
for var in "${REQUIRED_VARS[@]}"; do
  val="${!var:-}"
  if [[ -z "$val" || "$val" == *"change_me"* || "$val" == *"generate_"* ]]; then
    MISSING+=("$var")
  fi
done

if [[ ${#MISSING[@]} -gt 0 ]]; then
  warn "Missing or placeholder values in .env:"
  for v in "${MISSING[@]}"; do warn "  - $v"; done
  die "Fill in all required values before running setup"
fi

log "Required env vars OK"

# ─── Dry run exit ─────────────────────────────────────────────────────────────
[[ "$DRY_RUN" == "--dry-run" ]] && { log "Dry run complete — no changes made"; exit 0; }

# ─── Create data directories ──────────────────────────────────────────────────
log "Creating data directories..."
mkdir -p "$PROJECT_DIR"/{n8n_data,postgres_data,redis_data,ghost_content,ghost_mysql_data,grafana_data}

# ─── Pull images ──────────────────────────────────────────────────────────────
log "Pulling Docker images (this may take a few minutes)..."
cd "$PROJECT_DIR"
$COMPOSE_CMD pull

# ─── Start infrastructure ─────────────────────────────────────────────────────
log "Starting services..."
$COMPOSE_CMD up -d

# ─── Wait for Postgres ────────────────────────────────────────────────────────
log "Waiting for PostgreSQL to be ready..."
MAX_WAIT=60
COUNT=0
until $COMPOSE_CMD exec -T postgres pg_isready -U "${POSTGRES_USER:-tl}" -d "${POSTGRES_DB:-tldb}" >/dev/null 2>&1; do
  COUNT=$((COUNT + 1))
  [[ $COUNT -ge $MAX_WAIT ]] && die "PostgreSQL did not become ready in ${MAX_WAIT}s"
  sleep 1
done
log "PostgreSQL ready"

# ─── Wait for n8n ─────────────────────────────────────────────────────────────
log "Waiting for n8n to be ready..."
COUNT=0
until curl -sf "http://localhost:5678/healthz" >/dev/null 2>&1; do
  COUNT=$((COUNT + 1))
  [[ $COUNT -ge 90 ]] && die "n8n did not become ready in 90s"
  sleep 2
done
log "n8n ready at http://localhost:5678"

# ─── Wait for Ghost ───────────────────────────────────────────────────────────
log "Waiting for Ghost CMS to be ready..."
COUNT=0
until curl -sf "http://localhost:2368/ghost/api/admin/site/" >/dev/null 2>&1; do
  COUNT=$((COUNT + 1))
  [[ $COUNT -ge 120 ]] && { warn "Ghost not ready after 120s — may still be initializing. Check: docker logs tl-ghost"; break; }
  sleep 2
done
log "Ghost ready at http://localhost:2368"

# ─── Verify DB schema applied ─────────────────────────────────────────────────
log "Verifying database schema..."
TABLES=$($COMPOSE_CMD exec -T postgres psql -U "${POSTGRES_USER:-tl}" -d "${POSTGRES_DB:-tldb}" -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public'" 2>/dev/null | tr -d ' ')

if [[ "${TABLES:-0}" -lt 4 ]]; then
  log "Applying database schema manually..."
  $COMPOSE_CMD exec -T postgres psql -U "${POSTGRES_USER:-tl}" -d "${POSTGRES_DB:-tldb}" \
    < "$PROJECT_DIR/sql/001-schema.sql"
  $COMPOSE_CMD exec -T postgres psql -U "${POSTGRES_USER:-tl}" -d "${POSTGRES_DB:-tldb}" \
    < "$PROJECT_DIR/sql/002-views.sql"
  log "Schema applied"
else
  log "Schema already applied ($TABLES tables found)"
fi

# ─── Print summary ────────────────────────────────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  TL Repurpose Engine — Setup Complete"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "  n8n:     http://localhost:5678  (${N8N_BASIC_AUTH_USER:-admin} / your password)"
echo "  Ghost:   http://localhost:2368"
echo "  Grafana: http://localhost:3000  (admin / your password)"
echo ""
echo "  Next steps:"
echo "  1. Open n8n → Workflows → Import from File"
echo "     - n8n-workflows/workflow-1-podcast-to-all.json"
echo "     - n8n-workflows/workflow-2-webinar-funnel.json"
echo "     - n8n-workflows/workflow-3-evergreen-republisher.json"
echo ""
echo "  2. Configure Ghost webhook:"
echo "     Ghost Admin → Integrations → Add custom integration → Add webhook"
echo "     Event: post.published  URL: http://localhost:5678/webhook/ghost-publish-tl"
echo ""
echo "  3. Configure Zoom webhook (Zoom Marketplace app):"
echo "     Event: webinar.registration_created  URL: .../webhook/zoom-webinar-reg"
echo ""
echo "  4. Run health check: ./scripts/health-check.sh"
echo ""
