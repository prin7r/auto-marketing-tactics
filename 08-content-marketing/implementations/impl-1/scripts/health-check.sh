#!/usr/bin/env bash
# health-check.sh — Verify all services in the AI Content Factory are healthy
# Usage: ./scripts/health-check.sh [--json]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
JSON_MODE=0
[[ "${1:-}" == "--json" ]] && JSON_MODE=1

source "$ROOT_DIR/.env" 2>/dev/null || true

PASS=0
FAIL=0
declare -a RESULTS=()

check() {
  local name="$1"
  local cmd="$2"
  local expected="${3:-}"

  local output
  if output=$(eval "$cmd" 2>&1); then
    if [[ -n "$expected" ]] && ! echo "$output" | grep -q "$expected"; then
      FAIL=$((FAIL + 1))
      RESULTS+=("FAIL|$name|Expected '$expected' not found in output")
    else
      PASS=$((PASS + 1))
      RESULTS+=("PASS|$name|$output")
    fi
  else
    FAIL=$((FAIL + 1))
    RESULTS+=("FAIL|$name|Command failed: $output")
  fi
}

# ─── Docker container health ─────────────────────────────────────────────────

check "n8n container" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' ps n8n --format json 2>/dev/null | python3 -c \"import sys,json; d=json.load(sys.stdin); print(d.get('Health','unknown'))\"" \
  "healthy"

check "postgres container" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' ps postgres --format json 2>/dev/null | python3 -c \"import sys,json; d=json.load(sys.stdin); print(d.get('Health','unknown'))\"" \
  "healthy"

check "redis container" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' ps redis --format json 2>/dev/null | python3 -c \"import sys,json; d=json.load(sys.stdin); print(d.get('Health','unknown'))\"" \
  "healthy"

check "ghost container" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' ps ghost --format json 2>/dev/null | python3 -c \"import sys,json; d=json.load(sys.stdin); print(d.get('Health','unknown'))\"" \
  "healthy"

check "grafana container" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' ps grafana --format json 2>/dev/null | python3 -c \"import sys,json; d=json.load(sys.stdin); print(d.get('Health','unknown'))\"" \
  "healthy"

# ─── HTTP endpoint checks ─────────────────────────────────────────────────────

check "n8n API" \
  "curl -sf -o /dev/null -w '%{http_code}' http://localhost:5678/healthz" \
  "200"

check "Ghost API" \
  "curl -sf -o /dev/null -w '%{http_code}' http://localhost:2368/ghost/api/admin/site/" \
  "200"

check "Grafana API" \
  "curl -sf -o /dev/null -w '%{http_code}' http://localhost:3000/api/health" \
  "200"

# ─── PostgreSQL connectivity ──────────────────────────────────────────────────

check "postgres connection" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' exec -T postgres pg_isready -U '${POSTGRES_USER:-content}' -d '${POSTGRES_DB:-contentdb}'" \
  "accepting connections"

check "briefs table exists" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' exec -T postgres psql -U '${POSTGRES_USER:-content}' -d '${POSTGRES_DB:-contentdb}' -tAc \"SELECT to_regclass('public.briefs')\"" \
  "briefs"

check "publications table exists" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' exec -T postgres psql -U '${POSTGRES_USER:-content}' -d '${POSTGRES_DB:-contentdb}' -tAc \"SELECT to_regclass('public.publications')\"" \
  "publications"

check "ugc_reviews table exists" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' exec -T postgres psql -U '${POSTGRES_USER:-content}' -d '${POSTGRES_DB:-contentdb}' -tAc \"SELECT to_regclass('public.ugc_reviews')\"" \
  "ugc_reviews"

check "distributions table exists" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' exec -T postgres psql -U '${POSTGRES_USER:-content}' -d '${POSTGRES_DB:-contentdb}' -tAc \"SELECT to_regclass('public.distributions')\"" \
  "distributions"

# ─── Redis connectivity ───────────────────────────────────────────────────────

check "redis ping" \
  "docker compose -f '$ROOT_DIR/docker-compose.yml' exec -T redis redis-cli -a '${REDIS_PASSWORD:-}' ping 2>/dev/null" \
  "PONG"

# ─── External API key checks (non-intrusive — just check key format) ──────────

check_key() {
  local name="$1"
  local value="${!2:-}"
  local prefix="${3:-}"
  if [[ -z "$value" ]]; then
    FAIL=$((FAIL + 1))
    RESULTS+=("FAIL|API key: $name|Not set")
  elif [[ -n "$prefix" ]] && [[ "$value" != ${prefix}* ]]; then
    FAIL=$((FAIL + 1))
    RESULTS+=("WARN|API key: $name|Set but unexpected format (expected prefix: $prefix)")
  else
    PASS=$((PASS + 1))
    RESULTS+=("PASS|API key: $name|Set (${value:0:8}...)")
  fi
}

check_key "Anthropic" "ANTHROPIC_API_KEY" "sk-ant"
check_key "OpenAI (embeddings)" "OPENAI_API_KEY" "sk-"
check_key "Ghost Admin API" "GHOST_ADMIN_API_KEY" ""

# ─── Output ───────────────────────────────────────────────────────────────────

TOTAL=$((PASS + FAIL))

if [[ $JSON_MODE -eq 1 ]]; then
  echo "{"
  echo "  \"pass\": $PASS,"
  echo "  \"fail\": $FAIL,"
  echo "  \"total\": $TOTAL,"
  echo "  \"timestamp\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\","
  echo "  \"checks\": ["
  for i in "${!RESULTS[@]}"; do
    IFS='|' read -r status name detail <<< "${RESULTS[$i]}"
    comma=$( [[ $i -lt $((${#RESULTS[@]} - 1)) ]] && echo "," || echo "" )
    echo "    {\"status\": \"$status\", \"name\": \"$name\", \"detail\": \"$(echo "$detail" | head -c 100 | sed 's/"/\\"/g')\"}$comma"
  done
  echo "  ]"
  echo "}"
else
  echo ""
  echo "═══════════════════════════════════════════════════"
  echo "  AI Content Factory — Health Check"
  echo "  $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "═══════════════════════════════════════════════════"
  for result in "${RESULTS[@]}"; do
    IFS='|' read -r status name detail <<< "$result"
    if [[ "$status" == "PASS" ]]; then
      printf "  ✅ %-40s %s\n" "$name" "${detail:0:50}"
    else
      printf "  ❌ %-40s %s\n" "$name" "${detail:0:80}"
    fi
  done
  echo "───────────────────────────────────────────────────"
  echo "  PASS: $PASS / $TOTAL   FAIL: $FAIL / $TOTAL"
  echo "═══════════════════════════════════════════════════"
fi

[[ $FAIL -eq 0 ]] && exit 0 || exit 1
