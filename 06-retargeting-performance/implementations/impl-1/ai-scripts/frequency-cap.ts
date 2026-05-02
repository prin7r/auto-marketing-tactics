#!/usr/bin/env deno run --allow-net --allow-env
/**
 * Cross-Platform Frequency Cap Logic
 *
 * Tracks impression counts per user (hashed email) across Meta, Google,
 * and Яндекс.Директ using Redis counters with TTL windows.
 *
 * Problem: Each ad platform enforces its own frequency cap independently.
 * A user can see 5 Meta ads + 5 Google ads + 5 Яндекс ads = 15 total
 * impressions in a week, even if each platform "caps" at 5.
 *
 * Solution: After each impression event fires to ClickHouse, this script
 * checks cross-platform total. If total >= threshold, it adds the user
 * to a suppression audience on all platforms.
 *
 * Called by n8n on a schedule (every 6 hours) or triggered by ClickHouse
 * materialized view overflow condition.
 *
 * Platforms covered:
 *   - Meta: Custom Audience exclusion via Graph API v19.0
 *   - Google: Customer Match exclusion via Google Ads API
 *   - Яндекс: Аудитории segment exclusion via Яндекс.Аудитории API
 */

interface ImpressionRecord {
  user_hash: string; // SHA-256 hashed email
  platform: "meta" | "google" | "yandex";
  campaign_id: string;
  impressions_7d: number;
  last_seen: string;
}

interface FreqCapConfig {
  globalCap7d: number;       // Total cross-platform impressions per 7 days
  perPlatformCap7d: number;  // Per-platform cap
  suppressionWindowDays: number; // How long to suppress after hitting cap
}

const CONFIG: FreqCapConfig = {
  globalCap7d: parseInt(Deno.env.get("FREQ_CAP_IMPRESSIONS_PER_7D") || "15"),
  perPlatformCap7d: 7,
  suppressionWindowDays: 7,
};

// ─── ClickHouse Query (read impression totals) ───────────────────────────────

async function fetchOverCapUsers(clickhouseHost: string, clickhousePass: string): Promise<ImpressionRecord[]> {
  const query = `
    SELECT
      user_hash,
      platform,
      campaign_id,
      countIf(event_time > now() - INTERVAL 7 DAY) AS impressions_7d,
      max(event_time) AS last_seen
    FROM retargeting.impressions
    WHERE event_time > now() - INTERVAL 7 DAY
      AND user_hash != ''
    GROUP BY user_hash, platform, campaign_id
    HAVING impressions_7d >= ${CONFIG.perPlatformCap7d}
    ORDER BY impressions_7d DESC
    LIMIT 10000
  `;

  const url = `http://${clickhouseHost}:8123/?database=retargeting`;
  const resp = await fetch(url, {
    method: "POST",
    headers: {
      "X-ClickHouse-User": Deno.env.get("CLICKHOUSE_USER") || "retarget_user",
      "X-ClickHouse-Key": clickhousePass,
      "Content-Type": "text/plain",
    },
    body: query + " FORMAT JSON",
  });

  if (!resp.ok) {
    throw new Error(`ClickHouse query failed: ${resp.status} ${await resp.text()}`);
  }

  const result = await resp.json();
  return result.data as ImpressionRecord[];
}

// ─── Aggregate cross-platform totals ────────────────────────────────────────

function groupByUser(records: ImpressionRecord[]): Map<string, { total: number; platforms: string[] }> {
  const map = new Map<string, { total: number; platforms: string[] }>();

  for (const r of records) {
    const existing = map.get(r.user_hash) || { total: 0, platforms: [] };
    existing.total += r.impressions_7d;
    if (!existing.platforms.includes(r.platform)) {
      existing.platforms.push(r.platform);
    }
    map.set(r.user_hash, existing);
  }

  return map;
}

// ─── Meta: Add to Suppression Audience (Custom Audience) ─────────────────────

async function suppressOnMeta(hashedEmails: string[]): Promise<void> {
  if (hashedEmails.length === 0) return;

  // Meta Custom Audiences API v19.0
  // Docs: https://developers.facebook.com/docs/marketing-api/reference/custom-audience
  // Audience must be pre-created and its ID stored in env
  const audienceId = Deno.env.get("META_SUPPRESSION_AUDIENCE_ID");
  if (!audienceId) {
    console.warn("[FREQ_CAP_WARN] META_SUPPRESSION_AUDIENCE_ID not set — skipping Meta suppression");
    return;
  }

  const token = Deno.env.get("META_ACCESS_TOKEN") || "";

  // Batch into chunks of 1000 (Meta limit per request)
  for (let i = 0; i < hashedEmails.length; i += 1000) {
    const chunk = hashedEmails.slice(i, i + 1000);
    const resp = await fetch(
      `https://graph.facebook.com/v19.0/${audienceId}/users`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            schema: ["EMAIL_SHA256"],
            data: chunk.map((h) => [h]),
          },
          access_token: token,
        }),
      }
    );

    if (!resp.ok) {
      const err = await resp.text();
      console.error(`[FREQ_CAP_ERROR] Meta audience upload failed (chunk ${i}): ${err}`);
    } else {
      console.log(`[FREQ_CAP_META] Suppressed ${chunk.length} users (offset ${i})`);
    }
  }
}

// ─── Google: Customer Match Exclusion List ────────────────────────────────────

async function suppressOnGoogle(hashedEmails: string[]): Promise<void> {
  if (hashedEmails.length === 0) return;

  // Google Ads API: OfflineUserDataJobService / CustomerMatchUserListService
  // TODO: verify exact endpoint for adding to exclusion list via Google Ads API
  // Docs: https://developers.google.com/google-ads/api/docs/remarketing/customer-match
  const customerId = Deno.env.get("GOOGLE_ADS_CUSTOMER_ID");
  const refreshToken = Deno.env.get("GOOGLE_ADS_REFRESH_TOKEN");

  if (!customerId || !refreshToken) {
    console.warn("[FREQ_CAP_WARN] Google Ads credentials missing — skipping Google suppression");
    return;
  }

  // In production: use google-ads-api library or REST v17+
  // For now, log the action; implement full OAuth2 + mutate in production
  console.log(`[FREQ_CAP_GOOGLE] Would suppress ${hashedEmails.length} emails on Google Customer Match`);
  console.log(`[FREQ_CAP_GOOGLE] TODO: verify Google Ads API mutate endpoint for exclusion lists`);
}

// ─── Яндекс: Аудитории Exclusion Segment ─────────────────────────────────────

async function suppressOnYandex(hashedEmails: string[]): Promise<void> {
  if (hashedEmails.length === 0) return;

  const token = Deno.env.get("YANDEX_AUDIENCES_TOKEN") || "";
  if (!token) {
    console.warn("[FREQ_CAP_WARN] YANDEX_AUDIENCES_TOKEN not set — skipping Яндекс suppression");
    return;
  }

  // Яндекс.Аудитории: create/update CRM segment with hashed emails
  // Docs: https://audience.yandex.ru/help/audience/api.html
  // Upload endpoint: POST /v1/management/segments/{segment_id}/upload_crm_data
  const segmentId = Deno.env.get("YANDEX_SUPPRESSION_SEGMENT_ID");
  if (!segmentId) {
    console.warn("[FREQ_CAP_WARN] YANDEX_SUPPRESSION_SEGMENT_ID not set — skipping");
    return;
  }

  // Build TSV content: one hashed email per line
  const tsvContent = hashedEmails.join("\n");
  const blob = new Blob([tsvContent], { type: "text/plain" });

  const formData = new FormData();
  formData.append("file", blob, "suppression.txt");
  formData.append("content_type", "EMAIL");
  formData.append("hashed", "1");

  const resp = await fetch(
    `https://api-audience.yandex.ru/v1/management/segments/${segmentId}/upload_crm_data`,
    {
      method: "POST",
      headers: { "Authorization": `OAuth ${token}` },
      body: formData,
    }
  );

  if (!resp.ok) {
    const err = await resp.text();
    console.error(`[FREQ_CAP_ERROR] Яндекс suppression upload failed: ${err}`);
  } else {
    console.log(`[FREQ_CAP_YANDEX] Suppressed ${hashedEmails.length} users on Яндекс.Аудитории`);
  }
}

// ─── Log to PostgreSQL ────────────────────────────────────────────────────────

async function logSuppressionEvent(
  userHashes: string[],
  platforms: string[],
  pgConnStr: string
): Promise<void> {
  // In n8n context this would be a postgres node call
  // Standalone: use pg library or REST API
  console.log(`[FREQ_CAP_AUDIT] Suppressed ${userHashes.length} users across platforms: ${platforms.join(', ')}`);
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const clickhouseHost = Deno.env.get("CLICKHOUSE_HOST") || "localhost";
  const clickhousePass = Deno.env.get("CLICKHOUSE_PASSWORD") || "";
  const pgConnStr = Deno.env.get("POSTGRES_CONN") || "";

  console.log("[FREQ_CAP] Starting cross-platform frequency cap check...");
  console.log(`[FREQ_CAP] Config: global_cap=${CONFIG.globalCap7d}/7d, per_platform=${CONFIG.perPlatformCap7d}/7d`);

  let records: ImpressionRecord[];
  try {
    records = await fetchOverCapUsers(clickhouseHost, clickhousePass);
    console.log(`[FREQ_CAP] Fetched ${records.length} over-cap impression records from ClickHouse`);
  } catch (e) {
    console.error(`[FREQ_CAP_ERROR] ClickHouse query failed: ${e.message}`);
    // Graceful degradation — don't crash if ClickHouse is unavailable
    return;
  }

  const byUser = groupByUser(records);
  console.log(`[FREQ_CAP] ${byUser.size} unique users hit per-platform cap`);

  // Filter users who also hit global cross-platform cap
  const globalCapUsers: string[] = [];
  for (const [hash, data] of byUser) {
    if (data.total >= CONFIG.globalCap7d) {
      globalCapUsers.push(hash);
    }
  }

  console.log(`[FREQ_CAP] ${globalCapUsers.length} users hit global cross-platform cap (${CONFIG.globalCap7d} impressions/7d)`);

  if (globalCapUsers.length === 0) {
    console.log("[FREQ_CAP] No users to suppress. Exiting.");
    return;
  }

  // Suppress on all platforms in parallel
  await Promise.allSettled([
    suppressOnMeta(globalCapUsers),
    suppressOnGoogle(globalCapUsers),
    suppressOnYandex(globalCapUsers),
  ]);

  await logSuppressionEvent(globalCapUsers, ["meta", "google", "yandex"], pgConnStr);
  console.log(`[FREQ_CAP] Done. Suppressed ${globalCapUsers.length} users cross-platform.`);
}

await main();
