#!/usr/bin/env bash
# setup.sh — One-command setup for ABM / EBM / Personalization stack
# Requires: Docker, Docker Compose v2+, openssl
# Target: Hetzner CX32 (Ubuntu 22.04 / Debian 12) or any Linux VPS

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()  { echo -e "${GREEN}[SETUP]${NC} $*"; }
warn() { echo -e "${YELLOW}[WARN]${NC} $*"; }
err()  { echo -e "${RED}[ERROR]${NC} $*" >&2; }

# ---------------------------------------------------------------------------
# 1. Prerequisites check
# ---------------------------------------------------------------------------
log "Checking prerequisites..."

command -v docker >/dev/null 2>&1 || { err "docker is not installed."; exit 1; }
command -v docker compose version >/dev/null 2>&1 || { err "Docker Compose v2 required."; exit 1; }
command -v openssl >/dev/null 2>&1 || { err "openssl is required."; exit 1; }

DOCKER_VERSION=$(docker --version | grep -oP '\d+\.\d+' | head -1)
log "Docker version: $DOCKER_VERSION"

# ---------------------------------------------------------------------------
# 2. .env setup
# ---------------------------------------------------------------------------
cd "$IMPL_DIR"

if [ ! -f ".env" ]; then
  log "Creating .env from .env.example..."
  cp .env.example .env

  # Auto-generate random secrets
  N8N_ENCRYPTION_KEY=$(openssl rand -hex 16)
  POSTGRES_PASSWORD=$(openssl rand -hex 16)
  REDIS_PASSWORD=$(openssl rand -hex 12)
  GB_SECRET_KEY=$(openssl rand -hex 32)
  GB_ENCRYPTION_KEY=$(openssl rand -hex 16)
  METABASE_PASSWORD=$(openssl rand -hex 12)

  sed -i "s/REPLACE_ME_32CHAR_RANDOM_STRING/$N8N_ENCRYPTION_KEY/" .env
  sed -i "s/REPLACE_ME_PG_PASSWORD/$POSTGRES_PASSWORD/" .env
  sed -i "s/REPLACE_ME_REDIS_PASSWORD/$REDIS_PASSWORD/" .env
  sed -i "s/REPLACE_ME_GB_SECRET_KEY/$GB_SECRET_KEY/" .env
  sed -i "s/REPLACE_ME_GB_ENCRYPTION_KEY/$GB_ENCRYPTION_KEY/" .env
  sed -i "s/REPLACE_ME_METABASE_PASSWORD/$METABASE_PASSWORD/" .env

  warn ".env created with auto-generated credentials."
  warn "You MUST fill in the following before going live:"
  warn "  HUBSPOT_ACCESS_TOKEN, LINKEDIN_ACCESS_TOKEN, CLEARBIT_API_KEY"
  warn "  STATSIG_SERVER_SDK_KEY, STATSIG_CONSOLE_API_KEY"
  warn "  MUTINY_API_KEY, ANTHROPIC_API_KEY, SLACK_WEBHOOK_URL"
else
  log ".env already exists — skipping generation."
fi

# Load env
set -a; source .env; set +a

# ---------------------------------------------------------------------------
# 3. Create mutiny-stub-config directory (used by mutiny-stub service in dev mode)
# ---------------------------------------------------------------------------
mkdir -p mutiny-stub-config
if [ ! -f "mutiny-stub-config/default.conf" ]; then
  cat > mutiny-stub-config/default.conf << 'NGINX_CONF'
server {
    listen 80;
    location /api/v1/segments/ {
        return 200 '{"status":"activated","stub":true}';
        add_header Content-Type application/json;
    }
    location /health {
        return 200 '{"status":"ok"}';
        add_header Content-Type application/json;
    }
}
NGINX_CONF
  log "Created Mutiny stub nginx config."
fi

# ---------------------------------------------------------------------------
# 4. Pull images
# ---------------------------------------------------------------------------
log "Pulling Docker images (this may take a few minutes)..."
docker compose pull --quiet

# ---------------------------------------------------------------------------
# 5. Start core services (Postgres + Redis first)
# ---------------------------------------------------------------------------
log "Starting Postgres and Redis..."
docker compose up -d postgres redis

log "Waiting for Postgres to be healthy..."
RETRIES=30
until docker compose exec -T postgres pg_isready -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" >/dev/null 2>&1; do
  RETRIES=$((RETRIES - 1))
  if [ "$RETRIES" -eq 0 ]; then
    err "Postgres did not become healthy in time."
    docker compose logs postgres | tail -20
    exit 1
  fi
  sleep 2
done
log "Postgres is healthy."

# ---------------------------------------------------------------------------
# 6. Apply schema
# ---------------------------------------------------------------------------
log "Applying database schema..."
docker compose exec -T postgres psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" \
  < sql/001-schema.sql && log "Schema applied."
docker compose exec -T postgres psql -U "${POSTGRES_USER:-abm}" -d "${POSTGRES_DB:-abmdb}" \
  < sql/002-views.sql && log "Views applied."

# ---------------------------------------------------------------------------
# 7. Start remaining services
# ---------------------------------------------------------------------------
log "Starting all services..."
docker compose up -d

# ---------------------------------------------------------------------------
# 8. Wait for n8n
# ---------------------------------------------------------------------------
log "Waiting for n8n to start (up to 60s)..."
N8N_URL="http://localhost:${N8N_PORT:-5678}"
for i in $(seq 1 30); do
  if curl -sf "${N8N_URL}/healthz" >/dev/null 2>&1; then
    log "n8n is up at ${N8N_URL}"
    break
  fi
  sleep 2
done

# ---------------------------------------------------------------------------
# 9. Wait for GrowthBook
# ---------------------------------------------------------------------------
log "Waiting for GrowthBook (up to 60s)..."
GB_URL="http://localhost:3100"
for i in $(seq 1 30); do
  if curl -sf "${GB_URL}/" >/dev/null 2>&1; then
    log "GrowthBook is up at ${GB_URL}"
    break
  fi
  sleep 2
done

# ---------------------------------------------------------------------------
# 10. Summary
# ---------------------------------------------------------------------------
echo ""
log "============================================================"
log " ABM Stack setup complete!"
log "============================================================"
echo ""
echo "  n8n:         ${WEBHOOK_URL:-http://localhost:5678}"
echo "  GrowthBook:  http://$(hostname -I | awk '{print $1}'):3100"
echo "  Metabase:    http://$(hostname -I | awk '{print $1}'):3000"
echo ""
echo "  n8n admin:   ${N8N_BASIC_AUTH_USER:-admin} / (check .env)"
echo ""
warn "Next steps:"
warn "  1. Import n8n workflows from n8n-workflows/ via n8n UI"
warn "  2. Fill in HUBSPOT_ACCESS_TOKEN, LINKEDIN_*, CLEARBIT_*, STATSIG_*, MUTINY_*, ANTHROPIC_API_KEY in .env"
warn "  3. Run: docker compose restart n8n n8n-worker"
warn "  4. Run: ./scripts/health-check.sh"
warn "  5. Add to cron: '0 9 1 * * /path/to/scripts/ff-cleanup.sh' for monthly flag cleanup"
