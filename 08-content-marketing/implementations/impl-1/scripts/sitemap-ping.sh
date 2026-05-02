#!/usr/bin/env bash
# sitemap-ping.sh — Ping search engines after new content is published
# Notifies Google, Yandex, and Bing of updated sitemaps.
# Usage: ./scripts/sitemap-ping.sh [--sitemap-url https://yourdomain.com/sitemap.xml]
#
# Can be called manually or triggered from n8n after Ghost publishes a post.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

# Load .env
if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  source "$ROOT_DIR/.env"
  set +a
fi

# Override sitemap URL from CLI arg if provided
SITEMAP_URL="${SITEMAP_URL:-}"
for arg in "$@"; do
  case "$arg" in
    --sitemap-url=*) SITEMAP_URL="${arg#*=}" ;;
    --sitemap-url) shift; SITEMAP_URL="$1" ;;
  esac
done

if [[ -z "$SITEMAP_URL" ]]; then
  # Try to derive from Ghost public URL
  GHOST_URL="${GHOST_PUBLIC_URL:-}"
  if [[ -n "$GHOST_URL" ]]; then
    SITEMAP_URL="${GHOST_URL%/}/sitemap.xml"
  else
    echo "ERROR: SITEMAP_URL not set. Set it in .env or pass --sitemap-url"
    exit 1
  fi
fi

ENCODED_SITEMAP=$(python3 -c "import urllib.parse; print(urllib.parse.quote('$SITEMAP_URL', safe=''))" 2>/dev/null \
  || echo "$SITEMAP_URL" | sed 's/:/%3A/g; s|/|%2F|g; s/?/%3F/g; s/=/%3D/g')

echo ""
echo "═══════════════════════════════════════════════════"
echo "  Sitemap Ping"
echo "  Sitemap: $SITEMAP_URL"
echo "  Time: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
echo "═══════════════════════════════════════════════════"
echo ""

PASS=0
FAIL=0

ping_engine() {
  local name="$1"
  local ping_url="$2"

  local http_code
  http_code=$(curl -sf -o /dev/null -w "%{http_code}" --max-time 10 "$ping_url" 2>/dev/null) || http_code="000"

  if [[ "$http_code" =~ ^2[0-9][0-9]$ ]]; then
    echo "  ✅ $name — HTTP $http_code"
    PASS=$((PASS + 1))
  elif [[ "$http_code" == "000" ]]; then
    echo "  ⚠  $name — Timeout or connection refused"
    FAIL=$((FAIL + 1))
  else
    echo "  ❌ $name — HTTP $http_code"
    FAIL=$((FAIL + 1))
  fi
}

# ─── Google ───────────────────────────────────────────────────────────────────
# Google uses the Search Console API; direct ping is deprecated but still works as signal
ping_engine "Google Search" \
  "https://www.google.com/ping?sitemap=${ENCODED_SITEMAP}"

# ─── Yandex (РУ) ─────────────────────────────────────────────────────────────
# Яндекс.Вебмастер sitemap ping endpoint
ping_engine "Яндекс.Поиск" \
  "https://webmaster.yandex.ru/wmconsole/ping?sitemap=${ENCODED_SITEMAP}"

# ─── Bing / IndexNow ─────────────────────────────────────────────────────────
# Bing uses IndexNow for real-time indexing; sitemap ping as fallback
ping_engine "Bing Sitemap" \
  "https://www.bing.com/ping?sitemap=${ENCODED_SITEMAP}"

# ─── IndexNow (Bing + Yandex modern protocol) ────────────────────────────────
# IndexNow allows submitting specific URLs; here we ping the sitemap as the URL
INDEXNOW_KEY="${INDEXNOW_KEY:-}"
if [[ -n "$INDEXNOW_KEY" ]]; then
  ping_engine "IndexNow (Bing)" \
    "https://api.indexnow.org/indexnow?url=${ENCODED_SITEMAP}&key=${INDEXNOW_KEY}"
  ping_engine "IndexNow (Яндекс)" \
    "https://yandex.com/indexnow?url=${ENCODED_SITEMAP}&key=${INDEXNOW_KEY}"
else
  echo "  ⏭  IndexNow — INDEXNOW_KEY not set, skipping"
fi

# ─── Ghost sitemap variants ───────────────────────────────────────────────────
# Ghost generates multiple sitemaps; ping each
GHOST_URL="${GHOST_PUBLIC_URL:-}"
if [[ -n "$GHOST_URL" ]]; then
  GHOST_BASE="${GHOST_URL%/}"
  for sub_sitemap in "sitemap-posts.xml" "sitemap-pages.xml" "sitemap-authors.xml" "sitemap-tags.xml"; do
    SUB_URL="${GHOST_BASE}/${sub_sitemap}"
    SUB_ENC=$(python3 -c "import urllib.parse; print(urllib.parse.quote('$SUB_URL', safe=''))" 2>/dev/null || echo "$SUB_URL")
    ping_engine "Google ← ${sub_sitemap}" \
      "https://www.google.com/ping?sitemap=${SUB_ENC}"
  done
fi

# ─── Log to PostgreSQL audit_log ─────────────────────────────────────────────
PG_CONN="${PG_CONNECTION_STRING:-}"
if [[ -n "$PG_CONN" ]] && command -v psql &>/dev/null; then
  psql "$PG_CONN" -c "INSERT INTO audit_log (event_type, event_data, created_at) VALUES ('sitemap_ping', '{\"sitemap\": \"${SITEMAP_URL}\", \"pass\": ${PASS}, \"fail\": ${FAIL}}', NOW())" 2>/dev/null || true
fi

echo ""
echo "─────────────────────────────────────────────────"
echo "  PASS: $PASS   FAIL: $FAIL"
echo "═══════════════════════════════════════════════════"

[[ $FAIL -eq 0 ]] && exit 0 || exit 1
