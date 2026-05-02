#!/usr/bin/env bash
# setup.sh — One-command setup for impl-1 n8n-first email/SMS/messengers stack
# Category 09 · Growth Tier · April 2026
set -euo pipefail

IMPL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BOLD='\033[1m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()   { echo -e "${GREEN}[SETUP]${NC} $*"; }
warn()  { echo -e "${YELLOW}[SETUP][WARN]${NC} $*"; }
error() { echo -e "${RED}[SETUP][ERROR]${NC} $*" >&2; }

log "impl-1: n8n-first Email/SMS/Messengers stack setup"
log "Working directory: ${IMPL_DIR}"

# ─── Prerequisites check ───────────────────────────────────────────────────
log "Checking prerequisites..."

check_cmd() {
  if ! command -v "$1" &>/dev/null; then
    error "$1 is not installed. $2"
    exit 1
  fi
}

check_cmd docker     "Install from https://docs.docker.com/get-docker/"
check_cmd docker     ""
# Check compose (v2 plugin or standalone)
if docker compose version &>/dev/null 2>&1; then
  COMPOSE="docker compose"
elif command -v docker-compose &>/dev/null; then
  COMPOSE="docker-compose"
else
  error "Docker Compose not found. Install Docker Desktop or 'apt install docker-compose-plugin'"
  exit 1
fi
log "Docker Compose: ${COMPOSE}"

check_cmd node "Install from https://nodejs.org (v18+)"
NODE_VER=$(node --version | cut -d. -f1 | tr -d v)
if [ "$NODE_VER" -lt 18 ]; then
  error "Node.js 18+ required (found $(node --version))"
  exit 1
fi

# ─── .env setup ────────────────────────────────────────────────────────────
if [ ! -f "${IMPL_DIR}/.env" ]; then
  log "Creating .env from .env.example..."
  cp "${IMPL_DIR}/.env.example" "${IMPL_DIR}/.env"
  warn ".env created — you MUST fill in API keys before running workflows."
  warn "Edit: ${IMPL_DIR}/.env"
else
  log ".env already exists — skipping copy."
fi

# Check for critical missing keys
source "${IMPL_DIR}/.env" 2>/dev/null || true

MISSING_KEYS=()
[ -z "${POSTGRES_PASSWORD:-}" ]        && MISSING_KEYS+=("POSTGRES_PASSWORD")
[ -z "${REDIS_PASSWORD:-}" ]           && MISSING_KEYS+=("REDIS_PASSWORD")
[ -z "${N8N_ENCRYPTION_KEY:-}" ]       && MISSING_KEYS+=("N8N_ENCRYPTION_KEY")
[ -z "${N8N_BASIC_AUTH_PASSWORD:-}" ]  && MISSING_KEYS+=("N8N_BASIC_AUTH_PASSWORD")

if [ "${#MISSING_KEYS[@]}" -gt 0 ]; then
  warn "The following REQUIRED keys are not set in .env:"
  for k in "${MISSING_KEYS[@]}"; do
    warn "  → $k"
  done
  warn "Set them before running 'docker compose up -d'"
fi

# ─── Create auxiliary config dirs ──────────────────────────────────────────
log "Creating Grafana and Prometheus config directories..."
mkdir -p "${IMPL_DIR}/grafana/dashboards"
mkdir -p "${IMPL_DIR}/grafana/datasources"
mkdir -p "${IMPL_DIR}/prometheus"

# Prometheus config (minimal)
if [ ! -f "${IMPL_DIR}/prometheus/prometheus.yml" ]; then
  cat > "${IMPL_DIR}/prometheus/prometheus.yml" << 'PROM_EOF'
global:
  scrape_interval: 30s
  evaluation_interval: 30s

scrape_configs:
  - job_name: 'n8n'
    static_configs:
      - targets: ['n8n:5678']
    metrics_path: /metrics

  - job_name: 'postgres_exporter'
    static_configs:
      - targets: ['postgres:5432']
PROM_EOF
  log "Created prometheus/prometheus.yml"
fi

# Grafana datasource for PostgreSQL
if [ ! -f "${IMPL_DIR}/grafana/datasources/postgres.yml" ]; then
  cat > "${IMPL_DIR}/grafana/datasources/postgres.yml" << 'GF_EOF'
apiVersion: 1
datasources:
  - name: impl1-postgres
    type: postgres
    url: postgres:5432
    database: ${POSTGRES_DB:-impl1_n8n}
    user: ${POSTGRES_USER:-impl1}
    secureJsonData:
      password: ${POSTGRES_PASSWORD:-changeme}
    jsonData:
      sslmode: disable
      postgresVersion: 1600
    isDefault: true
GF_EOF
  log "Created grafana/datasources/postgres.yml"
fi

# ─── TypeScript dependencies ───────────────────────────────────────────────
if [ ! -f "${IMPL_DIR}/package.json" ]; then
  log "Initializing package.json for ai-scripts..."
  cat > "${IMPL_DIR}/package.json" << 'PKG_EOF'
{
  "name": "impl-1-email-sms-messengers",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "deliverability-gate": "ts-node ai-scripts/deliverability-gate.ts",
    "personalize": "ts-node ai-scripts/personalization.ts",
    "telegram-bot": "ts-node ai-scripts/telegram-bot.ts",
    "health-check": "bash scripts/health-check.sh"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "ts-node": "^10.9.0",
    "typescript": "^5.0.0"
  }
}
PKG_EOF
fi

if [ ! -f "${IMPL_DIR}/tsconfig.json" ]; then
  cat > "${IMPL_DIR}/tsconfig.json" << 'TS_EOF'
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "strict": true,
    "esModuleInterop": true,
    "outDir": "dist",
    "rootDir": ".",
    "skipLibCheck": true
  },
  "include": ["ai-scripts/**/*.ts"],
  "exclude": ["node_modules", "dist"]
}
TS_EOF
fi

log "Installing TypeScript dependencies..."
cd "${IMPL_DIR}" && npm install --silent

# ─── Pull Docker images ────────────────────────────────────────────────────
log "Pulling Docker images (this may take a few minutes)..."
${COMPOSE} -f "${IMPL_DIR}/docker-compose.yml" pull

# ─── Start core stack ──────────────────────────────────────────────────────
log "Starting core stack (postgres + redis)..."
${COMPOSE} -f "${IMPL_DIR}/docker-compose.yml" up -d postgres redis

log "Waiting for PostgreSQL to be ready..."
ATTEMPTS=0
until ${COMPOSE} -f "${IMPL_DIR}/docker-compose.yml" exec -T postgres pg_isready -U "${POSTGRES_USER:-impl1}" &>/dev/null; do
  ATTEMPTS=$((ATTEMPTS + 1))
  if [ "$ATTEMPTS" -gt 30 ]; then
    error "PostgreSQL did not become healthy in 60s"
    exit 1
  fi
  sleep 2
done
log "PostgreSQL is ready."

# SQL files are mounted into postgres initdb.d — they run on first init
# If already initialized, apply manually
log "Applying SQL schema (if needed)..."
${COMPOSE} -f "${IMPL_DIR}/docker-compose.yml" exec -T postgres psql \
  -U "${POSTGRES_USER:-impl1}" \
  -d "${POSTGRES_DB:-impl1_n8n}" \
  -f /docker-entrypoint-initdb.d/001-schema.sql 2>/dev/null || true

${COMPOSE} -f "${IMPL_DIR}/docker-compose.yml" exec -T postgres psql \
  -U "${POSTGRES_USER:-impl1}" \
  -d "${POSTGRES_DB:-impl1_n8n}" \
  -f /docker-entrypoint-initdb.d/002-views.sql 2>/dev/null || true

# ─── Start full stack ──────────────────────────────────────────────────────
log "Starting full stack (n8n, grafana, prometheus)..."
${COMPOSE} -f "${IMPL_DIR}/docker-compose.yml" up -d

log ""
log "${BOLD}Setup complete!${NC}"
log ""
log "Services:"
log "  n8n:        http://localhost:5678  (admin / see N8N_BASIC_AUTH_PASSWORD in .env)"
log "  Grafana:    http://localhost:3000  (admin / see GRAFANA_ADMIN_PASSWORD in .env)"
log "  Prometheus: http://localhost:9090"
log "  Postgres:   localhost:5433"
log ""
log "Next steps:"
log "  1. Open n8n at http://localhost:5678 and import workflows from n8n-workflows/"
log "  2. Run: bash scripts/health-check.sh"
log "  3. Run deliverability gate: npx ts-node ai-scripts/deliverability-gate.ts --domain yourdomain.com"
log "  4. Start domain warm-up: bash scripts/warmup-domain.sh --domain yourdomain.com"
log ""
log "For local dev with email capture: ${COMPOSE} --profile local up -d"
log "  Maildev UI: http://localhost:1080"
