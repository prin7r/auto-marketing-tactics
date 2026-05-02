#!/usr/bin/env bash
# =============================================================================
# SMM AI Content Factory — Setup Script
# Starts infrastructure, initializes database, imports n8n workflows
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

echo "═══════════════════════════════════════════════════"
echo "  SMM AI Content Factory — Setup"
echo "═══════════════════════════════════════════════════"

# ── 1. Check prerequisites ───────────────────────────────────────────────────
echo ""
echo "[1/6] Checking prerequisites..."

for cmd in docker docker-compose curl jq; do
  if ! command -v "$cmd" &>/dev/null; then
    echo "  ✗ Missing: $cmd — install it and rerun"
    exit 1
  fi
  echo "  ✓ $cmd found"
done

# ── 2. Check .env file ────────────────────────────────────────────────────────
echo ""
echo "[2/6] Checking .env file..."

if [[ ! -f "$IMPL_DIR/.env" ]]; then
  echo "  .env not found — copying from .env.example"
  cp "$IMPL_DIR/.env.example" "$IMPL_DIR/.env"
  echo "  ✓ Created .env — EDIT IT NOW before continuing!"
  echo ""
  echo "  Required keys to fill in before proceeding:"
  echo "    ANTHROPIC_API_KEY"
  echo "    AYRSHARE_API_KEY"
  echo "    VK_ACCESS_TOKEN + VK_GROUP_ID"
  echo "    TELEGRAM_BOT_TOKEN + TELEGRAM_CHANNEL_ID"
  echo "    SHOPIFY_STORE_URL + SHOPIFY_ACCESS_TOKEN"
  echo "    POSTGRES_PASSWORD"
  echo "    N8N_BASIC_AUTH_PASSWORD"
  echo "    N8N_ENCRYPTION_KEY (32 random chars)"
  echo ""
  read -r -p "  Press ENTER when .env is filled, or Ctrl+C to exit..."
fi

# shellcheck disable=SC1090
source "$IMPL_DIR/.env"

if [[ "${ANTHROPIC_API_KEY:-}" == "sk-ant-api03-REPLACE_ME" ]] || [[ -z "${ANTHROPIC_API_KEY:-}" ]]; then
  echo "  ✗ ANTHROPIC_API_KEY is not set in .env"
  exit 1
fi
echo "  ✓ .env loaded"

# ── 3. Start Docker services ──────────────────────────────────────────────────
echo ""
echo "[3/6] Starting Docker services..."
cd "$IMPL_DIR"

docker compose up -d postgres redis playwright

echo "  Waiting for Postgres to be healthy..."
for i in $(seq 1 30); do
  if docker exec smm-postgres pg_isready -U postgres &>/dev/null; then
    echo "  ✓ Postgres ready"
    break
  fi
  if [[ $i -eq 30 ]]; then
    echo "  ✗ Postgres did not become healthy in 30 seconds"
    exit 1
  fi
  sleep 1
done

echo "  Waiting for Redis..."
for i in $(seq 1 15); do
  if docker exec smm-redis redis-cli ping &>/dev/null; then
    echo "  ✓ Redis ready"
    break
  fi
  sleep 1
done

# ── 4. Initialize database ────────────────────────────────────────────────────
echo ""
echo "[4/6] Initializing database..."

if docker exec -i smm-postgres psql -U postgres -d smmdb -c '\dt' 2>/dev/null | grep -q "posts"; then
  echo "  ✓ Database already initialized (posts table exists)"
else
  echo "  Applying schema..."
  docker exec -i smm-postgres psql -U postgres -d smmdb < "$IMPL_DIR/sql/001-schema.sql"
  echo "  Applying views..."
  docker exec -i smm-postgres psql -U postgres -d smmdb < "$IMPL_DIR/sql/002-views.sql"
  echo "  ✓ Database initialized"
fi

# ── 5. Start n8n ──────────────────────────────────────────────────────────────
echo ""
echo "[5/6] Starting n8n..."
docker compose up -d n8n grafana

echo "  Waiting for n8n to be ready..."
N8N_URL="http://localhost:${N8N_PORT:-5678}"
for i in $(seq 1 60); do
  if curl -s "$N8N_URL/healthz" | grep -q "ok"; then
    echo "  ✓ n8n ready at $N8N_URL"
    break
  fi
  if [[ $i -eq 60 ]]; then
    echo "  ✗ n8n did not start in 60 seconds"
    docker compose logs n8n | tail -20
    exit 1
  fi
  sleep 1
done

# ── 6. Print next steps ───────────────────────────────────────────────────────
echo ""
echo "[6/6] Setup complete!"
echo ""
echo "═══════════════════════════════════════════════════"
echo "  NEXT STEPS"
echo "═══════════════════════════════════════════════════"
echo ""
echo "1. Open n8n at: $N8N_URL"
echo "   Login: ${N8N_BASIC_AUTH_USER:-admin} / (your N8N_BASIC_AUTH_PASSWORD)"
echo ""
echo "2. Import workflows in order:"
echo "   Workflows → Import from file"
echo "   - n8n-workflows/workflow-1-cross-post.json"
echo "   - n8n-workflows/workflow-2-social-commerce-sync.json"
echo "   - n8n-workflows/workflow-3-unified-inbox.json"
echo ""
echo "3. In each workflow, update credentials:"
echo "   - Anthropic API key"
echo "   - SMM PostgreSQL (host: postgres, db: smmdb)"
echo "   - Platform tokens (Ayrshare, VK, Telegram, etc.)"
echo ""
echo "4. Configure Shopify webhook:"
echo "   Shopify Admin → Settings → Notifications → Webhooks"
echo "   URL: https://YOUR_N8N_PUBLIC_URL/webhook/shopify-product"
echo "   Events: product/create, product/update, product/delete"
echo ""
echo "5. Configure platform webhooks:"
echo "   ./scripts/health-check.sh  (verify all connections)"
echo ""
echo "6. Register ERID operator (RF market):"
echo "   ./scripts/erid-register-smm.sh --setup"
echo ""
echo "7. Open Grafana at: http://localhost:3001"
echo "   Login: ${GRAFANA_ADMIN_USER:-admin} / (your GRAFANA_ADMIN_PASSWORD)"
echo ""
echo "RF COMPLIANCE REMINDER:"
echo "  MARKET_MODE=${MARKET_MODE:-dual}"
echo "  Meta (Instagram/Facebook) integrations blocked in RU mode"
echo "  ERID required for all paid VK/Telegram placements"
echo ""
