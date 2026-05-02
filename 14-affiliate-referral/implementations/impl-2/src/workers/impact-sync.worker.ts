import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { ImpactClient } from "../clients/impact.js";
import { logger } from "../lib/logger.js";

export const IMPACT_SYNC_QUEUE = "impact-sync";

export interface ImpactSyncJobData {
  startDate: string; // YYYY-MM-DD
  endDate: string;
}

async function processImpactSync(job: Job<ImpactSyncJobData>, db: Pool): Promise<void> {
  const client = new ImpactClient();
  const { startDate, endDate } = job.data;

  logger.info({ startDate, endDate }, "[IMPACT_SYNC] starting daily sync");

  // Pull actions (conversions)
  const actions = await client.getActions(startDate, endDate);
  logger.info({ count: actions.length }, "[IMPACT_SYNC] fetched actions");

  let inserted = 0;
  let skipped = 0;

  for (const action of actions) {
    try {
      const result = await db.query(
        `INSERT INTO conversions
           (partner_id, click_id, network, order_id, amount_cents, currency,
            event_type, status, fraud_score, fraud_flags, event_at, external_id)
         SELECT p.id, $2, 'impact', $3, $4, $5, 'sale', 'approved', 0, '[]', $6, $7
         FROM partners p WHERE p.impact_id = $1
         ON CONFLICT (network, external_id) DO NOTHING`,
        [
          action.MediaPartnerId,
          action.ClickId ?? `impact_${action.ActionTrackerId}`,
          action.ActionTrackerId,
          Math.round(action.Amount * 100),
          action.Currency,
          new Date(action.EventDate),
          action.ActionTrackerId,
        ]
      );
      if ((result.rowCount ?? 0) > 0) inserted++;
      else skipped++;
    } catch (err) {
      logger.warn({ err, actionId: action.ActionTrackerId }, "[IMPACT_SYNC] action insert failed");
    }
  }

  logger.info({ inserted, skipped, startDate, endDate }, "[IMPACT_SYNC] sync complete");
}

export function createImpactSyncWorker(db: Pool, redis: Redis): Worker<ImpactSyncJobData> {
  return new Worker<ImpactSyncJobData>(
    IMPACT_SYNC_QUEUE,
    async (job) => processImpactSync(job, db),
    {
      connection: redis,
      concurrency: 1,
    }
  );
}
