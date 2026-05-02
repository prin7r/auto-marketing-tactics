#!/usr/bin/env bash
set -euo pipefail

# sitemap-diff.sh — Daily sitemap diff alerter
# Compares current sitemap against previous snapshot and reports added/removed URLs.
# Run daily via cron: 0 7 * * * /path/to/sitemap-diff.sh
#
# Requires: curl, xmllint (libxml2-utils), diff
# Optional: SLACK_BOT_TOKEN + SLACK_SEO_TECH_CHANNEL env vars for Slack alerts

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
IMPL_DIR="$(dirname "$SCRIPT_DIR")"

# Load env if available
if [[ -f "$IMPL_DIR/.env" ]]; then
  set -a
  # shellcheck disable=SC1091
  source "$IMPL_DIR/.env"
  set +a
fi

TARGET_DOMAIN="${TARGET_DOMAIN:-https://example.com}"
TARGET_DOMAIN_RU="${TARGET_DOMAIN_RU:-}"
SLACK_BOT_TOKEN="${SLACK_BOT_TOKEN:-}"
SLACK_CHANNEL="${SLACK_SEO_TECH_CHANNEL:-#seo-tech}"
SNAPSHOT_DIR="${SITEMAP_SNAPSHOT_DIR:-/tmp/seo-sitemap-snapshots}"
DATE_TODAY=$(date +%Y-%m-%d)
DATE_YESTERDAY=$(date -d "yesterday" +%Y-%m-%d 2>/dev/null || date -v-1d +%Y-%m-%d)

mkdir -p "$SNAPSHOT_DIR"

log()  { echo "[sitemap-diff] $*"; }
warn() { echo "[sitemap-diff][WARN] $*" >&2; }

fetch_sitemap_urls() {
  local domain="$1"
  local domain_slug
  domain_slug=$(echo "$domain" | tr -dc 'a-zA-Z0-9-')

  local sitemap_url="${domain}/sitemap.xml"
  local out_file="$SNAPSHOT_DIR/${domain_slug}-${DATE_TODAY}.txt"
  local tmp_xml="$SNAPSHOT_DIR/${domain_slug}-raw.xml"

  log "Fetching sitemap: $sitemap_url"

  # Fetch main sitemap (may be a sitemap index)
  if ! curl -sf --max-time 30 -L "$sitemap_url" -o "$tmp_xml"; then
    warn "Failed to fetch $sitemap_url"
    return 1
  fi

  # Detect sitemap index vs regular sitemap
  if xmllint --xpath "//sitemapindex" "$tmp_xml" >/dev/null 2>&1; then
    log "Sitemap index detected — expanding child sitemaps..."
    # Extract child sitemap URLs
    local child_urls
    child_urls=$(xmllint --xpath "//sitemapindex/sitemap/loc/text()" "$tmp_xml" 2>/dev/null || true)

    > "$out_file"
    while IFS= read -r child_url; do
      [[ -z "$child_url" ]] && continue
      local child_tmp="$SNAPSHOT_DIR/child-raw.xml"
      if curl -sf --max-time 30 -L "$child_url" -o "$child_tmp"; then
        xmllint --xpath "//urlset/url/loc/text()" "$child_tmp" 2>/dev/null | tr ' ' '\n' >> "$out_file" || true
      fi
    done <<< "$child_urls"
  else
    # Regular sitemap
    xmllint --xpath "//urlset/url/loc/text()" "$tmp_xml" 2>/dev/null | tr ' ' '\n' > "$out_file" || true
  fi

  sort -u "$out_file" -o "$out_file"
  local count
  count=$(wc -l < "$out_file")
  log "Fetched $count unique URLs for $domain -> $out_file"
}

diff_snapshots() {
  local domain="$1"
  local domain_slug
  domain_slug=$(echo "$domain" | tr -dc 'a-zA-Z0-9-')

  local today_file="$SNAPSHOT_DIR/${domain_slug}-${DATE_TODAY}.txt"
  local yesterday_file="$SNAPSHOT_DIR/${domain_slug}-${DATE_YESTERDAY}.txt"

  if [[ ! -f "$yesterday_file" ]]; then
    log "No yesterday snapshot for $domain — skipping diff (first run)"
    return 0
  fi

  local added removed
  added=$(comm -23 <(sort "$today_file") <(sort "$yesterday_file"))
  removed=$(comm -13 <(sort "$today_file") <(sort "$yesterday_file"))

  local added_count removed_count
  added_count=$(echo "$added" | grep -c . || true)
  removed_count=$(echo "$removed" | grep -c . || true)

  if [[ "$added_count" -eq 0 && "$removed_count" -eq 0 ]]; then
    log "No sitemap changes for $domain"
    return 0
  fi

  log "Sitemap diff for $domain: +${added_count} added, -${removed_count} removed"

  # Compose alert message
  local msg="*Sitemap Diff — $domain — $DATE_TODAY*\n"
  msg+="  :white_check_mark: Added: ${added_count} URLs\n"
  msg+="  :x: Removed: ${removed_count} URLs\n"

  if [[ "$added_count" -gt 0 ]]; then
    msg+="\n*Added (first 10):*\n"
    while IFS= read -r url; do
      msg+="  • $url\n"
    done <<< "$(echo "$added" | head -10)"
    [[ "$added_count" -gt 10 ]] && msg+="  ... and $((added_count - 10)) more\n"
  fi

  if [[ "$removed_count" -gt 0 ]]; then
    msg+="\n*Removed (first 10):*\n"
    while IFS= read -r url; do
      msg+="  • $url\n"
    done <<< "$(echo "$removed" | head -10)"
    [[ "$removed_count" -gt 10 ]] && msg+="  ... and $((removed_count - 10)) more\n"
  fi

  echo -e "$msg"

  # Slack notification
  if [[ -n "$SLACK_BOT_TOKEN" ]]; then
    curl -s -X POST "https://slack.com/api/chat.postMessage" \
      -H "Authorization: Bearer $SLACK_BOT_TOKEN" \
      -H "Content-Type: application/json" \
      -d "{\"channel\": \"$SLACK_CHANNEL\", \"text\": $(echo -e "$msg" | jq -Rs .)}" \
      >/dev/null \
      && log "Slack alert sent" \
      || warn "Slack alert failed"
  fi

  # Write diff to file for audit
  {
    echo "=== Sitemap Diff: $domain | $DATE_TODAY ==="
    echo "--- Added ---"
    echo "$added"
    echo "--- Removed ---"
    echo "$removed"
  } > "$SNAPSHOT_DIR/${domain_slug}-diff-${DATE_TODAY}.txt"
}

cleanup_old_snapshots() {
  # Keep last 30 days of snapshots
  find "$SNAPSHOT_DIR" -name "*.txt" -mtime +30 -delete 2>/dev/null || true
  log "Cleaned up snapshots older than 30 days"
}

# ── Main ─────────────────────────────────────────────────────────────────────

log "Starting sitemap diff for $DATE_TODAY"

fetch_sitemap_urls "$TARGET_DOMAIN"
diff_snapshots "$TARGET_DOMAIN"

if [[ -n "$TARGET_DOMAIN_RU" ]]; then
  fetch_sitemap_urls "$TARGET_DOMAIN_RU"
  diff_snapshots "$TARGET_DOMAIN_RU"
fi

cleanup_old_snapshots
log "Done."
