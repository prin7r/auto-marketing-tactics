import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { PartnerStackClient } from "../clients/partnerstack.js";
import { logger } from "../lib/logger.js";

export const PARTNERSTACK_SYNC_QUEUE = "partnerstack-sync";

export interface PartnerStackSyncJobData {
  fullSync?: boolean;
}

async function processPartnerStackSync(job: Job<PartnerStackSyncJobData>, db: Pool): Promise<void> {
  const client = new PartnerStackClient();
  logger.info({ fullSync: job.data.fullSync }, "[PARTNERSTACK_SYNC] starting sync");

  // Sync partners
  let page = 1;
  let partnersSynced = 0;

  while (true) {
    const partners = await client.listPartners(page);
    if (partners.length === 0) break;

    for (const ps of partners) {
      await db.query(
        `UPDATE partners
         SET partnerstack_key = $1, status = CASE WHEN $2 = 'active' THEN 'active' ELSE status END
         WHERE email = $3 AND partnerstack_key IS NULL`,
        [ps.key, ps.status, ps.email]
      ).catch((err) => logger.debug({ err, email: ps.email }, "[PARTNERSTACK_SYNC] partner update skipped"));
      partnersSynced++;
    }

    if (partners.length < 250) break;
    page++;
  }

  // Sync rewards
  const rewards = await client.listRewards();
  let rewardsSynced = 0;

  for (const reward of rewards) {
    await db.query(
      `INSERT INTO network_rewards
         (network, external_id, partner_key, amount_cents, currency, status, description, external_created_at)
       SELECT 'partnerstack', $1, $2, $3, $4, $5, $6, $7
       WHERE NOT EXISTS (SELECT 1 FROM network_rewards WHERE network = 'partnerstack' AND external_id = $1)`,
      [
        reward.key,
        reward.partner_key,
        Math.round(reward.amount * 100),
        reward.currency,
        reward.status,
        reward.description,
        new Date(reward.created_at),
      ]
    ).catch((err) => logger.debug({ err, key: reward.key }, "[PARTNERSTACK_SYNC] reward insert skipped"));
    rewardsSynced++;
  }

  logger.info({ partnersSynced, rewardsSynced }, "[PARTNERSTACK_SYNC] sync complete");
}

export function createPartnerStackSyncWorker(db: Pool, redis: Redis): Worker<PartnerStackSyncJobData> {
  return new Worker<PartnerStackSyncJobData>(
    PARTNERSTACK_SYNC_QUEUE,
    async (job) => processPartnerStackSync(job, db),
    { connection: redis, concurrency: 1 }
  );
}
