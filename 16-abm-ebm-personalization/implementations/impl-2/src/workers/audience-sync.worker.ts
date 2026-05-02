/**
 * Audience Sync Worker
 * Syncs ABM tier segments to Meta / LinkedIn / Google ad platforms
 * via Terminus (which maintains platform-specific audience APIs).
 * Runs on demand or scheduled via cron-triggered BullMQ jobs.
 */

import { Worker, Queue } from "bullmq";
import type { Job } from "bullmq";
import { Pool } from "pg";
import { Redis } from "ioredis";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import { pushAccountsToSegment } from "../clients/terminus.js";

export const AUDIENCE_SYNC_QUEUE_NAME = "audience-sync";

type AdPlatform = "linkedin" | "meta" | "google";

interface AudienceSyncJob {
  tier: "tier1" | "tier2" | "tier3" | "lal";
  segmentName: string;
  platforms: AdPlatform[];
}

async function processAudienceSync(
  job: Job<AudienceSyncJob>,
  db: Pool
): Promise<void> {
  const { tier, segmentName, platforms } = job.data;

  logger.info({ tier, segmentName, platforms }, "[AUDIENCE_SYNC] starting sync");

  // Fetch all active domain members for this tier
  const domainRows = await db.query<{ account_domain: string }>(
    `SELECT DISTINCT sm.account_domain
     FROM segment_memberships sm
     JOIN segments s ON s.id = sm.segment_id
     WHERE sm.tier = $1 AND sm.active = TRUE
     LIMIT 10000`,
    [tier]
  );

  const domains = domainRows.rows.map((r) => r.account_domain);

  if (domains.length === 0) {
    logger.info({ tier }, "[AUDIENCE_SYNC] no domains for tier — skipping");
    return;
  }

  // Push to Terminus (which handles the platform-specific ad APIs)
  for (const platform of platforms) {
    const platformSegmentName = `${segmentName}-${platform}`;
    try {
      const result = await pushAccountsToSegment(platformSegmentName, domains);
      logger.info(
        { tier, platform, count: domains.length, terminusSegmentId: result.segmentId },
        "[AUDIENCE_SYNC] segment pushed to Terminus"
      );

      // Record sync result in DB
      await db.query(
        `INSERT INTO audience_sync_log
           (tier, platform, segment_name, terminus_segment_id, domain_count, synced_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [tier, platform, platformSegmentName, result.segmentId, domains.length]
      );
    } catch (err) {
      logger.error({ err, tier, platform }, "[AUDIENCE_SYNC] platform sync failed");
    }
  }
}

export function createAudienceSyncQueue(
  redis: Redis
): Queue<AudienceSyncJob> {
  return new Queue<AudienceSyncJob>(AUDIENCE_SYNC_QUEUE_NAME, {
    connection: redis,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: "exponential", delay: 15_000 },
    },
  });
}

export async function startAudienceSyncWorker(): Promise<void> {
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  const db = new Pool({ connectionString: config.DATABASE_URL });

  const worker = new Worker<AudienceSyncJob>(
    AUDIENCE_SYNC_QUEUE_NAME,
    async (job) => processAudienceSync(job, db),
    {
      connection: redis,
      concurrency: config.WORKER_AUDIENCE_SYNC_CONCURRENCY,
    }
  );

  worker.on("completed", (job) => {
    logger.info({ jobId: job.id }, "[AUDIENCE_SYNC] sync job completed");
  });
  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[AUDIENCE_SYNC] sync job failed");
  });

  logger.info("[AUDIENCE_SYNC] worker started");

  process.on("SIGTERM", async () => {
    await worker.close();
    await db.end();
    redis.disconnect();
    process.exit(0);
  });
}

// Entry point
startAudienceSyncWorker().catch((err) => {
  logger.error(err, "[AUDIENCE_SYNC] fatal startup error");
  process.exit(1);
});
