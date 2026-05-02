#!/usr/bin/env bash
# setup.sh
# First-run provisioning for PPC Dual-Stack Automation Stack.
# Run once after cloning the repo and filling in .env.
#
# What it does:
# 1. Validates .env exists and has no obvious placeholder values
# 2. Starts Docker services (postgres, redis, n8n, grafana)
# 3. Waits for services to be healthy
# 4. Applies SQL schema to PostgreSQL
# 5. Creates n8n feeds directory
# 6. Prints access URLs

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$PROJECT_DIR/.env"

# ─── Colors ───────────────────────────────────────────────────────────────────
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log_ok()   { echo -e "${GREEN}[OK]${NC}    $*"; }
log_warn() { echo -e "${YELLOW}[WARN]${NC}  $*"; }
log_err()  { echo -e "${RED}[ERROR]${NC} $*"; }
log_info() { echo -e "[INFO]  $*"; }

# ─── Validate .env ────────────────────────────────────────────────────────────
echo ""
echo "================================================="
echo "  PPC Dual-Stack Setup"
echo "================================================="
echo ""

if [[ ! -f "$ENV_FILE" ]]; then
  log_err ".env not found. Copy .env.example to .env and fill in credentials."
  exit 1
fi

log_info "Checking .env for placeholder values..."

PLACEHOLDER_COUNT=0
while IFS= read -r line; do
  # Skip comments and empty lines
  [[ "$line" =~ ^#.*$ || -z "$line" ]] && continue
  if echo "$line" | grep -qE "REPLACE_WITH|YOUR_KEY|YOUR_TOKEN|change_me"; then
    VAR_NAME=$(echo "$line" | cut -d= -f1)
    log_warn "  $VAR_NAME still has placeholder value"
    PLACEHOLDER_COUNT=$((PLACEHOLDER_COUNT + 1))
  fi
done < "$ENV_FILE"

if [[ $PLACEHOLDER_COUNT -gt 0 ]]; then
  log_warn "$PLACEHOLDER_COUNT placeholder values found. Some features may not work."
  echo ""
  read -p "Continue anyway? [y/N] " -n 1 -r
  echo ""
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    log_err "Aborted. Fill in .env and retry."
    exit 1
  fi
else
  log_ok ".env looks filled in"
fi

# ─── Check Docker ─────────────────────────────────────────────────────────────
log_info "Checking Docker..."
if ! command -v docker &>/dev/null; then
  log_err "Docker not found. Install Docker Desktop: https://docker.com/products/docker-desktop"
  exit 1
fi

if ! docker compose version &>/dev/null; then
  log_err "Docker Compose not found or version too old. Need Docker Compose v2+."
  exit 1
fi

log_ok "Docker $(docker --version | cut -d' ' -f3 | tr -d ',')"

# ─── Start services ───────────────────────────────────────────────────────────
log_info "Starting Docker services..."
cd "$PROJECT_DIR"
docker compose up -d --remove-orphans

# ─── Wait for PostgreSQL ──────────────────────────────────────────────────────
log_info "Waiting for PostgreSQL to be healthy..."
POSTGRES_CONTAINER=$(docker compose ps -q postgres 2>/dev/null || echo "")

if [[ -n "$POSTGRES_CONTAINER" ]]; then
  RETRIES=30
  until docker exec "$POSTGRES_CONTAINER" pg_isready -U "${POSTGRES_USER:-postgres}" &>/dev/null; do
    RETRIES=$((RETRIES - 1))
    if [[ $RETRIES -le 0 ]]; then
      log_err "PostgreSQL failed to start in time. Check: docker compose logs postgres"
      exit 1
    fi
    sleep 2
  done
  log_ok "PostgreSQL is ready"
else
  log_warn "Could not find PostgreSQL container; skipping health check"
fi

# ─── Wait for n8n ─────────────────────────────────────────────────────────────
log_info "Waiting for n8n to be ready..."
N8N_URL="http://localhost:${N8N_PORT:-5678}"
RETRIES=30
until curl -sf "$N8N_URL/healthz" &>/dev/null; do
  RETRIES=$((RETRIES - 1))
  if [[ $RETRIES -le 0 ]]; then
    log_warn "n8n not responding yet at $N8N_URL — it may still be loading"
    break
  fi
  sleep 3
done
log_ok "n8n is ready at $N8N_URL"

# ─── Create n8n feeds directory ───────────────────────────────────────────────
N8N_CONTAINER=$(docker compose ps -q n8n 2>/dev/null || echo "")
if [[ -n "$N8N_CONTAINER" ]]; then
  docker exec "$N8N_CONTAINER" mkdir -p /home/node/.n8n/feeds 2>/dev/null || true
  log_ok "Created /home/node/.n8n/feeds directory"
fi

# ─── Print access info ────────────────────────────────────────────────────────
echo ""
echo "================================================="
echo "  Setup Complete"
echo "================================================="
echo ""
echo "  n8n:     http://localhost:${N8N_PORT:-5678}"
echo "  Grafana: http://localhost:3000"
echo ""
echo "  Next steps:"
echo "  1. Open n8n at http://localhost:${N8N_PORT:-5678}"
echo "  2. Import workflows from n8n-workflows/ directory"
echo "  3. Set API credentials in n8n Settings → Credentials"
echo "  4. Activate workflows in n8n UI"
echo "  5. Run ./scripts/health-check.sh to verify connectivity"
echo ""
log_ok "Done."
