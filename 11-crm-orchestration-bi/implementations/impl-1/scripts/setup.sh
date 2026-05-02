#!/usr/bin/env bash
# CRM Orchestration + BI — impl-1 Setup Script
# Run once to bootstrap the full stack
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

echo "=== CRM Orchestration + BI — impl-1 Setup ==="
echo "Dir: $IMPL_DIR"
echo ""

# ── 1. Check prerequisites ─────────────────────────────────────────────────────
echo "1/7 Checking prerequisites..."

for cmd in docker docker-compose curl; do
  if ! command -v "$cmd" &>/dev/null; then
    echo "ERROR: $cmd not found. Please install it first."
    exit 1
  fi
done

DOCKER_VERSION=$(docker --version | grep -oP '\d+\.\d+' | head -1)
echo "  Docker: $DOCKER_VERSION — OK"

# ── 2. Copy .env if missing ────────────────────────────────────────────────────
echo "2/7 Checking .env..."
if [[ ! -f "$IMPL_DIR/.env" ]]; then
  cp "$IMPL_DIR/.env.example" "$IMPL_DIR/.env"
  echo "  .env created from .env.example — PLEASE FILL IN ALL REPLACE_ME VALUES"
  echo "  Edit: $IMPL_DIR/.env"
  echo ""
  read -p "  Press Enter after editing .env to continue, or Ctrl+C to abort..." || true
else
  echo "  .env already exists — OK"
fi

# ── 3. Validate critical env vars ─────────────────────────────────────────────
echo "3/7 Validating required env vars..."
source "$IMPL_DIR/.env" 2>/dev/null || true

REQUIRED_VARS=(
  N8N_BASIC_AUTH_PASSWORD
  N8N_ENCRYPTION_KEY
  POSTGRES_PASSWORD
)

MISSING=()
for var in "${REQUIRED_VARS[@]}"; do
  val="${!var:-}"
  if [[ -z "$val" || "$val" == *"REPLACE_ME"* ]]; then
    MISSING+=("$var")
  fi
done

if [[ ${#MISSING[@]} -gt 0 ]]; then
  echo "  ERROR: Missing or placeholder values in .env:"
  for v in "${MISSING[@]}"; do echo "    - $v"; done
  exit 1
fi
echo "  Critical vars OK"

# ── 4. Create postgres multi-db init script ────────────────────────────────────
echo "4/7 Creating Postgres multi-DB init script..."
mkdir -p "$IMPL_DIR/scripts"
cat > "$IMPL_DIR/scripts/pg-init-multi-db.sh" << 'EOF'
#!/bin/bash
set -e
# Create multiple databases for the same Postgres instance
for db in crmdb n8n airbyte metabase; do
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<EOSQL
    SELECT 'CREATE DATABASE $db'
    WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$db')\gexec
EOSQL
done
EOF
chmod +x "$IMPL_DIR/scripts/pg-init-multi-db.sh"
echo "  pg-init-multi-db.sh created"

# ── 5. Pull Docker images ──────────────────────────────────────────────────────
echo "5/7 Pulling Docker images (this may take a few minutes)..."
cd "$IMPL_DIR"
docker compose pull --quiet n8n postgres redis metabase 2>&1 | tail -5
echo "  Images pulled OK"

# ── 6. Start core services ─────────────────────────────────────────────────────
echo "6/7 Starting core services (n8n, postgres, redis, metabase)..."
cd "$IMPL_DIR"
docker compose up -d postgres redis
echo "  Waiting for Postgres to be healthy..."
for i in $(seq 1 20); do
  if docker compose exec -T postgres pg_isready -U postgres &>/dev/null; then
    echo "  Postgres ready after ${i}s"
    break
  fi
  sleep 1
done

docker compose up -d n8n n8n-worker metabase
echo "  All core services started"

# ── 7. Import n8n workflows ────────────────────────────────────────────────────
echo "7/7 Importing n8n workflows..."
echo "  Waiting for n8n to start (up to 60s)..."
for i in $(seq 1 60); do
  if curl -sf -u "${N8N_BASIC_AUTH_USER:-admin}:${N8N_BASIC_AUTH_PASSWORD}" \
      http://localhost:5678/healthz &>/dev/null; then
    echo "  n8n ready after ${i}s"
    break
  fi
  sleep 1
done

for wf in "$IMPL_DIR"/n8n-workflows/*.json; do
  wf_name=$(basename "$wf")
  if docker compose exec -T n8n n8n import:workflow --input="/workflows/$wf_name" 2>&1 | grep -q "Done"; then
    echo "  Imported: $wf_name"
  else
    echo "  WARN: Failed to import $wf_name — import manually via n8n UI"
  fi
done

echo ""
echo "=== Setup Complete ==="
echo ""
echo "  n8n:      http://localhost:5678  (user: ${N8N_BASIC_AUTH_USER:-admin})"
echo "  Metabase: http://localhost:3000"
echo "  Postgres: localhost:5432 / crmdb"
echo ""
echo "  Airbyte (optional): docker compose --profile airbyte up -d"
echo "  dbt      (optional): docker compose --profile dbt run dbt run"
echo ""
echo "  Health check: ./scripts/health-check.sh"
echo "  ФЗ-152 export: ./scripts/gdpr-152fz-export.sh --email user@example.com"
