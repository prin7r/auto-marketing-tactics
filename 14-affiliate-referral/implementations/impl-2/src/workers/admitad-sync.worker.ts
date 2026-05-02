import { Worker, Job } from "bullmq";
import { Pool } from "pg";
import Redis from "ioredis";
import { AdmitadClient } from "../clients/admitad.js";
import { logger } from "../lib/logger.js";

export const ADMITAD_SYNC_QUEUE = "admitad-sync";

export interface AdmitadSyncJobData {
  startDate: string; // YYYY-MM-DD
  endDate: string;
}

async function processAdmitadSync(job: Job<AdmitadSyncJobData>, db: Pool): Promise<void> {
  const client = new AdmitadClient();
  const { startDate, endDate } = job.data;

  logger.info({ startDate, endDate }, "[ADMITAD_SYNC] starting daily sync");

  // Fetch actions (conversions/leads)
  let page = 1;
  let totalInserted = 0;
  let totalSkipped = 0;

  while (true) {
    const actions = await client.getActions(startDate, endDate, page);
    if (actions.length === 0) break;

    for (const action of actions) {
      try {
        const result = await db.query(
          `INSERT INTO conversions
             (partner_id, click_id, network, order_id, amount_cents, currency,
              event_type, status, fraud_score, fraud_flags, event_at, external_id)
           SELECT p.id, $2, 'admitad', $3, $4, $5, 'lead',
                  CASE WHEN $6 = 'approved' THEN 'approved' ELSE 'pending_review' END,
                  0, '[]', $7, $8
           FROM partners p WHERE p.admitad_webmaster_id = $1
           ON CONFLICT (network, external_id) DO UPDATE
             SET status = EXCLUDED.status
           RETURNING id`,
          [
            action.webmaster_id,
            action.click_id,
            action.id,
            Math.round(parseFloat(action.payment) * 100),
            "RUB",
            action.status,
            new Date(action.action_date),
            action.id,
          ]
        );
        if ((result.rowCount ?? 0) > 0) totalInserted++;
        else totalSkipped++;
      } catch (err) {
        logger.warn({ err, actionId: action.id }, "[ADMITAD_SYNC] action insert failed");
      }
    }

    if (actions.length < 500) break;
    page++;
  }

  // Fetch daily statistics
  const stats = await client.getStatistics(startDate, endDate);
  logger.info(
    { statsCount: stats.length, inserted: totalInserted, skipped: totalSkipped },
    "[ADMITAD_SYNC] sync complete"
  );

  // Upsert daily stats summary
  for (const stat of stats) {
    await db.query(
      `INSERT INTO network_daily_stats
         (network, date, leads_count, leads_amount_cents, clicks_count)
       VALUES ('admitad', $1, $2, $3, $4)
       ON CONFLICT (network, date) DO UPDATE
         SET leads_count = EXCLUDED.leads_count,
             leads_amount_cents = EXCLUDED.leads_amount_cents,
             clicks_count = EXCLUDED.clicks_count`,
      [
        stat.date,
        stat.leads_count,
        Math.round(parseFloat(stat.leads_sum) * 100),
        stat.clicks_count,
      ]
    ).catch((err) => logger.warn({ err }, "[ADMITAD_SYNC] stats upsert failed"));
  }
}

export function createAdmitadSyncWorker(db: Pool, redis: Redis): Worker<AdmitadSyncJobData> {
  return new Worker<AdmitadSyncJobData>(
    ADMITAD_SYNC_QUEUE,
    async (job) => processAdmitadSync(job, db),
    { connection: redis, concurrency: 1 }
  );
}
