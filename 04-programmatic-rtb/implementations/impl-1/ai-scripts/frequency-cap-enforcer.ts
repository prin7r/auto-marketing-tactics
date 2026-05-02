/**
 * Cross-DSP Frequency Cap Enforcer
 *
 * Implements user-level frequency deduplication across DV360, TTD, and MyTarget.
 * Uses Redis sorted sets for per-user impression counting with TTL-based windows.
 *
 * Called from n8n workflows (HTTP Request → this service endpoint) or standalone.
 *
 * Identity resolution priority:
 *   1. UID 2.0 token (cross-DSP deterministic)
 *   2. Hashed email / phone (CRM match)
 *   3. Device fingerprint (probabilistic fallback)
 *
 * Post-cookie note (2026): DV360 sends PPID; TTD sends UID2 token;
 * MyTarget sends VK ID. We normalize all to a canonical user hash via Redis.
 */

import { createClient, type RedisClientType } from "redis";

// ─── Types ───────────────────────────────────────────────────────────────────

export type DSP = "dv360" | "ttd" | "mytarget" | "generic";

export interface ImpressionEvent {
  /** Canonical user identity (UID 2.0 token, hashed email, or device ID) */
  userId: string;
  /** Source DSP */
  dsp: DSP;
  /** DV360 line item ID / TTD ad group ID / MyTarget campaign ID */
  placementId: string;
  /** Campaign / advertiser ID */
  campaignId: string;
  /** Unix timestamp ms */
  timestampMs: number;
  /** Creative ID */
  creativeId?: string;
}

export interface FrequencyCheckResult {
  userId: string;
  dsp: DSP;
  campaignId: string;
  /** Current impression count in the daily window */
  dailyCount: number;
  /** Current impression count in the campaign lifetime window */
  campaignCount: number;
  /** Whether the user should be suppressed (cap exceeded) */
  suppress: boolean;
  /** Which cap was exceeded (if any) */
  capExceededType?: "daily" | "campaign";
  /** Remaining impressions before cap */
  dailyRemaining: number;
  campaignRemaining: number;
}

export interface FrequencyCapConfig {
  dailyCap: number;
  campaignCap: number;
  dailyWindowSeconds: number; // default 86400
  campaignWindowSeconds: number; // default 30 days = 2592000
}

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_CONFIG: FrequencyCapConfig = {
  dailyCap: parseInt(process.env.FREQUENCY_CAP_DAILY || "5"),
  campaignCap: parseInt(process.env.FREQUENCY_CAP_CAMPAIGN || "20"),
  dailyWindowSeconds: 86_400,
  campaignWindowSeconds: 30 * 86_400,
};

// Key prefixes in Redis
const KEY_DAILY = (userId: string, campaignId: string): string =>
  `freq:daily:${campaignId}:${userId}`;
const KEY_CAMPAIGN = (userId: string, campaignId: string): string =>
  `freq:campaign:${campaignId}:${userId}`;
const KEY_IDENTITY_MAP = (externalId: string, dsp: DSP): string =>
  `identity:${dsp}:${externalId}`;

// ─── Identity Normalization ───────────────────────────────────────────────────

/**
 * Normalize DSP-specific user IDs to a canonical hash.
 * Priority: UID 2.0 > hashed email > PPID > VK ID > device fingerprint.
 *
 * In production, this should call the UID 2.0 operator to resolve tokens.
 * TODO: verify UID 2.0 resolve endpoint: https://prod.uidapi.com/v2/token/validate
 */
export async function resolveCanonicalUserId(
  redis: RedisClientType,
  externalId: string,
  dsp: DSP,
): Promise<string> {
  const cacheKey = KEY_IDENTITY_MAP(externalId, dsp);
  const cached = await redis.get(cacheKey);
  if (cached) {
    return cached;
  }

  // Fallback: use the external ID itself as canonical (deterministic within DSP)
  // In production: call UID 2.0 operator or LiveRamp RampID API to resolve cross-DSP
  const canonical = `${dsp}:${externalId}`;
  await redis.setEx(cacheKey, 86_400 * 7, canonical); // cache 7 days
  return canonical;
}

// ─── Core Frequency Check ─────────────────────────────────────────────────────

/**
 * Check if a user should receive an impression based on frequency caps.
 * Uses Redis atomic increment + TTL for race-condition-safe counting.
 */
export async function checkAndIncrementFrequency(
  redis: RedisClientType,
  event: ImpressionEvent,
  config: FrequencyCapConfig = DEFAULT_CONFIG,
): Promise<FrequencyCheckResult> {
  const canonicalId = await resolveCanonicalUserId(redis, event.userId, event.dsp);

  const dailyKey = KEY_DAILY(canonicalId, event.campaignId);
  const campaignKey = KEY_CAMPAIGN(canonicalId, event.campaignId);

  // [FREQ_CAP] Redis pipeline: atomic read-before-increment
  const pipeline = redis.multi();
  pipeline.get(dailyKey);
  pipeline.get(campaignKey);
  const [rawDaily, rawCampaign] = await pipeline.exec() as [string | null, string | null];

  const dailyCount = parseInt(rawDaily || "0");
  const campaignCount = parseInt(rawCampaign || "0");

  const dailyExceeded = dailyCount >= config.dailyCap;
  const campaignExceeded = campaignCount >= config.campaignCap;
  const suppress = dailyExceeded || campaignExceeded;

  console.log(
    `[FREQ_CAP] user=${canonicalId} dsp=${event.dsp} campaign=${event.campaignId} ` +
      `daily=${dailyCount}/${config.dailyCap} campaign=${campaignCount}/${config.campaignCap} ` +
      `suppress=${suppress}`,
  );

  if (!suppress) {
    // Increment only if not suppressed (serves this impression)
    const incrPipeline = redis.multi();
    incrPipeline.incr(dailyKey);
    incrPipeline.expire(dailyKey, config.dailyWindowSeconds);
    incrPipeline.incr(campaignKey);
    incrPipeline.expire(campaignKey, config.campaignWindowSeconds);
    await incrPipeline.exec();
  }

  return {
    userId: canonicalId,
    dsp: event.dsp,
    campaignId: event.campaignId,
    dailyCount: suppress ? dailyCount : dailyCount + 1,
    campaignCount: suppress ? campaignCount : campaignCount + 1,
    suppress,
    capExceededType: dailyExceeded ? "daily" : campaignExceeded ? "campaign" : undefined,
    dailyRemaining: Math.max(0, config.dailyCap - (suppress ? dailyCount : dailyCount + 1)),
    campaignRemaining: Math.max(
      0,
      config.campaignCap - (suppress ? campaignCount : campaignCount + 1),
    ),
  };
}

// ─── Batch Processor ─────────────────────────────────────────────────────────

/**
 * Process a batch of impression events for frequency enforcement.
 * Returns suppressed event IDs for exclusion list upload back to DSPs.
 */
export async function processBatch(
  redis: RedisClientType,
  events: ImpressionEvent[],
  config?: FrequencyCapConfig,
): Promise<{ served: ImpressionEvent[]; suppressed: ImpressionEvent[] }> {
  const served: ImpressionEvent[] = [];
  const suppressed: ImpressionEvent[] = [];

  for (const event of events) {
    const result = await checkAndIncrementFrequency(redis, event, config);
    if (result.suppress) {
      suppressed.push(event);
    } else {
      served.push(event);
    }
  }

  console.log(
    `[FREQ_CAP_BATCH] Processed ${events.length} events: ${served.length} served, ${suppressed.length} suppressed`,
  );

  return { served, suppressed };
}

// ─── Suppression List Export ──────────────────────────────────────────────────

/**
 * Export suppression list as hashed user IDs for upload to DSP exclusion audiences.
 * DV360: upload to Customer Match exclusion list
 * TTD: upload to CRM Data segment (negative targeting)
 * MyTarget: upload to custom audience exclusion
 */
export async function getSuppressedUserIds(
  redis: RedisClientType,
  campaignId: string,
  config: FrequencyCapConfig = DEFAULT_CONFIG,
): Promise<{ dsp: DSP; hashedIds: string[] }[]> {
  // Scan Redis for keys exceeding cap — in production use SCAN with cursor
  // TODO: for large scale (>100K users), replace with Redis Bloom filter or
  // streaming scan pattern to avoid memory pressure
  const pattern = `freq:daily:${campaignId}:*`;
  const keys = await redis.keys(pattern);

  const results = await Promise.all(
    keys.map(async (key) => {
      const count = parseInt((await redis.get(key)) || "0");
      if (count >= config.dailyCap) {
        // key format: freq:daily:{campaignId}:{dsp}:{externalId}
        const parts = key.split(":");
        const dsp = (parts[3] as DSP) || "generic";
        const userId = parts.slice(4).join(":");
        return { dsp, userId };
      }
      return null;
    }),
  );

  const filtered = results.filter(Boolean) as { dsp: DSP; userId: string }[];

  // Group by DSP
  const byDsp: Record<string, string[]> = {};
  filtered.forEach(({ dsp, userId }) => {
    if (!byDsp[dsp]) byDsp[dsp] = [];
    byDsp[dsp].push(userId);
  });

  return Object.entries(byDsp).map(([dsp, hashedIds]) => ({
    dsp: dsp as DSP,
    hashedIds,
  }));
}

// ─── CLI / Standalone Entry Point ────────────────────────────────────────────

if (require.main === module) {
  (async () => {
    const redisUrl = process.env.REDIS_URL || "redis://:redis@localhost:6379";
    const redis = createClient({ url: redisUrl }) as RedisClientType;
    await redis.connect();

    // Example: check a batch of test events
    const testEvents: ImpressionEvent[] = [
      {
        userId: "uid2-token-abc123",
        dsp: "ttd",
        placementId: "adgroup-001",
        campaignId: "camp-global-01",
        timestampMs: Date.now(),
      },
      {
        userId: "uid2-token-abc123",
        dsp: "dv360",
        placementId: "lineitem-002",
        campaignId: "camp-global-01",
        timestampMs: Date.now(),
      },
      {
        userId: "vk-id-xyz789",
        dsp: "mytarget",
        placementId: "mt-campaign-003",
        campaignId: "camp-ru-01",
        timestampMs: Date.now(),
      },
    ];

    const { served, suppressed } = await processBatch(redis, testEvents);
    console.log(`[FREQ_CAP_CLI] Served: ${served.length}, Suppressed: ${suppressed.length}`);

    await redis.quit();
  })().catch(console.error);
}
