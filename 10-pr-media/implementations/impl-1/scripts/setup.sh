#!/usr/bin/env bash
# setup.sh — First-run bootstrapper for PR Stack impl-1
# Usage: ./scripts/setup.sh [--reset]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
RESET=${1:-}

echo "═══════════════════════════════════════════════════════════"
echo "  PR Stack impl-1 — Setup"
echo "  Blueprint: V12 AI-Augmented PR + V11 RU Influencer ERID"
echo "═══════════════════════════════════════════════════════════"
echo ""

# ─── Pre-flight checks ─────────────────────────────────────────────────────────

echo "▶ Checking prerequisites..."

if ! command -v docker &> /dev/null; then
  echo "  ✗ Docker not found. Install from https://docs.docker.com/get-docker/"
  exit 1
fi

if ! command -v docker compose &> /dev/null && ! docker compose version &> /dev/null 2>&1; then
  echo "  ✗ Docker Compose not found. Install Docker Desktop or docker-compose-plugin"
  exit 1
fi

echo "  ✓ Docker: $(docker --version)"
echo "  ✓ Docker Compose: $(docker compose version 2>/dev/null || echo 'available')"

# ─── .env check ────────────────────────────────────────────────────────────────

if [ ! -f "$ROOT_DIR/.env" ]; then
  echo ""
  echo "  ✗ .env file not found!"
  echo "  Creating from .env.example..."
  cp "$ROOT_DIR/.env.example" "$ROOT_DIR/.env"
  echo "  ⚠ IMPORTANT: Edit $ROOT_DIR/.env and fill in your API keys before continuing"
  echo "  Required at minimum:"
  echo "    - POSTGRES_PASSWORD"
  echo "    - REDIS_PASSWORD"
  echo "    - N8N_BASIC_AUTH_PASSWORD"
  echo "    - N8N_ENCRYPTION_KEY  (run: openssl rand -hex 32)"
  echo "    - ANTHROPIC_API_KEY"
  echo ""
  read -p "  Press ENTER when .env is configured, or Ctrl+C to abort..."
fi

# Validate critical secrets
source "$ROOT_DIR/.env"
MISSING=()
[ -z "${POSTGRES_PASSWORD:-}" ] && MISSING+=("POSTGRES_PASSWORD")
[ -z "${REDIS_PASSWORD:-}" ] && MISSING+=("REDIS_PASSWORD")
[ -z "${N8N_ENCRYPTION_KEY:-}" ] && MISSING+=("N8N_ENCRYPTION_KEY")
[ -z "${ANTHROPIC_API_KEY:-}" ] && MISSING+=("ANTHROPIC_API_KEY")

if [ ${#MISSING[@]} -gt 0 ]; then
  echo ""
  echo "  ✗ Missing required .env variables:"
  for var in "${MISSING[@]}"; do
    echo "    - $var"
  done
  echo "  Edit $ROOT_DIR/.env and re-run setup.sh"
  exit 1
fi

echo "  ✓ .env configured (${#MISSING[@]} missing variables: 0)"

# ─── ERID / ОРД Pre-flight ─────────────────────────────────────────────────────

echo ""
echo "▶ ERID / ФЗ-38 Compliance Check..."

if [ -z "${ORD_MTS_CLIENT_ID:-}" ] || [ -z "${ORD_MTS_CLIENT_SECRET:-}" ]; then
  echo "  ⚠ МТС ОРД credentials not set (ORD_MTS_CLIENT_ID, ORD_MTS_CLIENT_SECRET)"
  echo "  Influencer campaigns CANNOT be published without ERID registration."
  echo "  Register at: https://ord.mts.ru (free, 1 business day)"
  echo "  Fine for non-compliance: ₽100,000–500,000 per unmarked post"
else
  echo "  ✓ МТС ОРД credentials configured"
fi

if [ -z "${ADVERTISER_INN:-}" ]; then
  echo "  ⚠ ADVERTISER_INN not set — required for ОРД registration"
else
  echo "  ✓ Advertiser INN configured: ${ADVERTISER_INN}"
fi

# ─── Reset option ─────────────────────────────────────────────────────────────

if [ "$RESET" = "--reset" ]; then
  echo ""
  echo "▶ --reset flag detected. Stopping and removing existing containers..."
  cd "$ROOT_DIR"
  docker compose down -v --remove-orphans || true
  echo "  ✓ Cleanup complete"
fi

# ─── Start services ───────────────────────────────────────────────────────────

echo ""
echo "▶ Starting Docker services..."
cd "$ROOT_DIR"

docker compose pull --quiet 2>/dev/null || true

docker compose up -d

echo ""
echo "▶ Waiting for services to be healthy..."

# Wait for PostgreSQL
echo -n "  Waiting for PostgreSQL..."
for i in $(seq 1 30); do
  if docker compose exec postgres pg_isready -U "${POSTGRES_USER:-pr_user}" -d "${POSTGRES_DB:-pr_db}" &>/dev/null; then
    echo " ✓ Ready"
    break
  fi
  echo -n "."
  sleep 2
  if [ $i -eq 30 ]; then
    echo " ✗ Timeout!"
    echo "  Run: docker compose logs postgres"
    exit 1
  fi
done

# Wait for Redis
echo -n "  Waiting for Redis..."
for i in $(seq 1 20); do
  if docker compose exec redis redis-cli -a "${REDIS_PASSWORD}" ping &>/dev/null; then
    echo " ✓ Ready"
    break
  fi
  echo -n "."
  sleep 2
  if [ $i -eq 20 ]; then
    echo " ✗ Timeout!"
    exit 1
  fi
done

# Wait for n8n
echo -n "  Waiting for n8n..."
for i in $(seq 1 40); do
  if curl -sf "http://localhost:5678/healthz" &>/dev/null; then
    echo " ✓ Ready"
    break
  fi
  echo -n "."
  sleep 3
  if [ $i -eq 40 ]; then
    echo " ✗ Timeout!"
    echo "  Run: docker compose logs n8n"
    exit 1
  fi
done

# ─── Apply SQL migrations ─────────────────────────────────────────────────────

echo ""
echo "▶ Applying database schema..."

docker compose exec -T postgres psql \
  -U "${POSTGRES_USER:-pr_user}" \
  -d "${POSTGRES_DB:-pr_db}" \
  -f /docker-entrypoint-initdb.d/001-schema.sql 2>/dev/null || \
docker compose exec -T postgres psql \
  -U "${POSTGRES_USER:-pr_user}" \
  -d "${POSTGRES_DB:-pr_db}" \
  -c "\i /sql/001-schema.sql" 2>/dev/null || echo "  ℹ Schema may already be applied (from initdb)"

echo "  ✓ Schema ready"

# ─── n8n workflow import hint ─────────────────────────────────────────────────

echo ""
echo "▶ n8n Workflows Setup..."
echo "  Import workflows manually via n8n UI:"
echo "  1. Open http://localhost:5678"
echo "  2. Settings → Workflows → Import from file"
echo "  3. Import each file from n8n-workflows/"
echo "     - workflow-1-mention-triage.json"
echo "     - workflow-2-influencer-erid-campaign.json"
echo "     - workflow-3-weekly-digest.json"
echo ""
echo "  Configure credentials in n8n for:"
echo "    - Anthropic (ANTHROPIC_API_KEY)"
echo "    - PostgreSQL (connection to postgres container)"
echo "    - Slack Bot Token"
echo "    - HubSpot API Key"
echo "    - Notion API Key"

# ─── Summary ──────────────────────────────────────────────────────────────────

echo ""
echo "═══════════════════════════════════════════════════════════"
echo "  ✅ Setup Complete!"
echo ""
echo "  Services:"
echo "    n8n UI          → http://localhost:5678"
echo "    Grafana         → http://localhost:3001"
echo "    Chrome (debug)  → http://localhost:3000"
echo "    PostgreSQL      → localhost:5432"
echo "    Redis           → localhost:6379"
echo ""
echo "  Next steps:"
echo "    1. Import n8n workflows (see instructions above)"
echo "    2. Configure Brand24 webhook → http://YOUR_IP:5678/webhook/brand-mention"
echo "    3. Register at ord.mts.ru if not done"
echo "    4. Run ./scripts/health-check.sh to verify all APIs"
echo "    5. Run ./scripts/erid-bulk-sync.sh for existing campaigns"
echo ""
echo "  ERID Compliance:"
echo "    ⚠ Register at https://ord.mts.ru BEFORE any paid influencer campaign"
echo "    Fine: ₽100,000–500,000 per unmarked post"
echo "═══════════════════════════════════════════════════════════"
