#!/usr/bin/env bash
# =============================================================================
# Programmatic RTB — impl-1 Setup Script
# Blueprint: V12 Performance-Programmatic Hybrid (DV360 + MyTarget + n8n)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

echo "============================================="
echo " Programmatic RTB — impl-1 Setup"
echo " Dir: $IMPL_DIR"
echo "============================================="

# ─── Step 1: Check dependencies ──────────────────────────────────────────────
echo ""
echo "[1/7] Checking dependencies..."

for cmd in docker docker-compose curl; do
  if ! command -v "$cmd" &>/dev/null; then
    echo "ERROR: '$cmd' is not installed. Please install it first."
    exit 1
  fi
done

DOCKER_COMPOSE="docker compose"
if ! docker compose version &>/dev/null 2>&1; then
  DOCKER_COMPOSE="docker-compose"
  if ! command -v docker-compose &>/dev/null; then
    echo "ERROR: Neither 'docker compose' nor 'docker-compose' is available."
    exit 1
  fi
fi

echo "OK: docker, $DOCKER_COMPOSE found"

# ─── Step 2: Copy .env ───────────────────────────────────────────────────────
echo ""
echo "[2/7] Setting up .env file..."

cd "$IMPL_DIR"

if [ -f ".env" ]; then
  echo "INFO: .env already exists — skipping copy. Edit it manually if needed."
else
  cp .env.example .env
  echo "OK: .env created from .env.example"
  echo ""
  echo "IMPORTANT: Edit .env with real credentials before proceeding:"
  echo "  - DV360_SERVICE_ACCOUNT_JSON"
  echo "  - TTD_API_KEY"
  echo "  - MYTARGET_CLIENT_ID / CLIENT_SECRET / REFRESH_TOKEN"
  echo "  - SEGMENT_WRITE_KEY / SEGMENT_WEBHOOK_SECRET"
  echo "  - ANTHROPIC_API_KEY"
  echo ""
  read -r -p "Have you filled in the required credentials in .env? [y/N] " confirm
  if [[ ! "$confirm" =~ ^[Yy]$ ]]; then
    echo "ABORT: Please edit .env first, then re-run setup.sh"
    exit 1
  fi
fi

# ─── Step 3: Create helper init script for multiple Postgres DBs ──────────────
echo ""
echo "[3/7] Creating PostgreSQL multi-DB init script..."

mkdir -p "$IMPL_DIR/scripts"
cat > "$IMPL_DIR/scripts/pg-init-multiple-dbs.sh" << 'PGINIT'
#!/usr/bin/env bash
# Creates additional databases at Postgres container startup
set -e
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
  SELECT 'CREATE DATABASE n8n' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'n8n')\gexec
  SELECT 'CREATE DATABASE rtb' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'rtb')\gexec
EOSQL
PGINIT
chmod +x "$IMPL_DIR/scripts/pg-init-multiple-dbs.sh"
echo "OK: pg-init-multiple-dbs.sh created"

# ─── Step 4: Pull Docker images ───────────────────────────────────────────────
echo ""
echo "[4/7] Pulling Docker images (may take a few minutes)..."

$DOCKER_COMPOSE --env-file .env pull --quiet
echo "OK: Images pulled"

# ─── Step 5: Start services ───────────────────────────────────────────────────
echo ""
echo "[5/7] Starting containers..."

$DOCKER_COMPOSE --env-file .env up -d
echo "OK: Containers started"

# ─── Step 6: Wait for services to be healthy ─────────────────────────────────
echo ""
echo "[6/7] Waiting for services to become healthy..."

wait_for_service() {
  local name="$1"
  local check_cmd="$2"
  local max_attempts=30
  local attempt=0
  while ! eval "$check_cmd" &>/dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [ $attempt -ge $max_attempts ]; then
      echo "ERROR: $name did not become healthy after ${max_attempts} attempts"
      $DOCKER_COMPOSE logs --tail=20 "$name" 2>/dev/null || true
      exit 1
    fi
    echo "  Waiting for $name... (${attempt}/${max_attempts})"
    sleep 3
  done
  echo "  OK: $name is healthy"
}

wait_for_service "postgres" "docker exec rtb-postgres pg_isready -U postgres"
wait_for_service "clickhouse" "curl -sf http://localhost:8123/ping"
wait_for_service "redis" "docker exec rtb-redis redis-cli -a \"\${REDIS_PASSWORD:-redis}\" ping"
wait_for_service "n8n" "curl -sf http://localhost:5678/healthz"

# ─── Step 7: Run SQL migrations ───────────────────────────────────────────────
echo ""
echo "[7/7] Running SQL migrations..."

# PostgreSQL migrations (init scripts run automatically on first start)
echo "  PostgreSQL: init scripts applied via docker-entrypoint-initdb.d"

# ClickHouse schema
if [ -f "$IMPL_DIR/sql/001-schema.sql" ]; then
  # Extract ClickHouse DDL only (sections marked -- [CLICKHOUSE])
  CH_SQL=$(grep -A 1000 '-- \[CLICKHOUSE\]' "$IMPL_DIR/sql/001-schema.sql" | \
           grep -B 1000 '-- \[/CLICKHOUSE\]' | \
           grep -v '-- \[' | grep -v '-- \]' || true)
  if [ -n "$CH_SQL" ]; then
    echo "$CH_SQL" | docker exec -i rtb-clickhouse \
      clickhouse-client --password "${CLICKHOUSE_PASSWORD:-clickhouse}" \
      --database rtb --multiquery 2>/dev/null && echo "  ClickHouse: schema applied" || echo "  ClickHouse: schema may already exist"
  fi
fi

echo ""
echo "============================================="
echo " Setup complete!"
echo "============================================="
echo ""
echo " Services:"
echo "  n8n:        http://localhost:5678"
echo "  Grafana:    http://localhost:3000"
echo "  ClickHouse: http://localhost:8123"
echo "  Postgres:   localhost:5432"
echo "  Redis:      localhost:6379"
echo ""
echo " Next steps:"
echo "  1. Open n8n at http://localhost:5678"
echo "  2. Import workflows from n8n-workflows/ directory"
echo "  3. Configure credentials (DV360, TTD, MyTarget, Segment, Rockerbox)"
echo "  4. Activate workflows"
echo "  5. Run ./scripts/health-check.sh to verify"
echo ""
