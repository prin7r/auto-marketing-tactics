/**
 * 6sense Account Scoring Worker
 *
 * Queue: sixsense-scoring
 * Schedule: cron via SIXSENSE_CRON env (default: daily 02:30 UTC)
 *
 * On each run:
 *   1. Fetch all configured 6sense segment accounts
 *   2. Update accounts with buying-stage + intent score from 6sense
 *   3. Upsert intent_scores with 6sense source data
 *   4. Merge with Bombora scores for unified intent view
 */

import { Worker, type Job } from "bullmq";
import { QueueScheduler } from "bullmq";
import { redis } from "../redis.js";
import { pool } from "../db.js";
import { getSixsenseClient } from "../clients/sixsense.js";
import { logger } from "../lib/logger.js";
import { icpScorerQueue } from "../queues.js";
import { config } from "../config.js";

export function startSixsenseScoringWorker(): Worker {
  new QueueScheduler("sixsense-scoring", { connection: redis });

  const worker = new Worker<Record<string, never>>(
    "sixsense-scoring",
    async (_job: Job) => {
      const sixsense = getSixsenseClient();
      const segmentIds = config.SIXSENSE_SEGMENT_IDS.split(",").map((s) => s.trim()).filter(Boolean);

      if (segmentIds.length === 0) {
        logger.warn("[6SENSE_WORKER] No SIXSENSE_SEGMENT_IDS configured");
        return;
      }

      logger.info({ segments: segmentIds.length }, "[6SENSE_WORKER] Fetching segment accounts");

      const accountsToRescore: string[] = [];

      for (const segmentId of segmentIds) {
        const accounts = await sixsense.getSegmentAccounts(segmentId, 2000);

        for (const account of accounts) {
          const domain = account.domain.toLowerCase();

          // Upsert account with 6sense firmographics
          const accountResult = await pool.query(
            `INSERT INTO accounts (domain, name, country, industry, updated_at)
             VALUES ($1, $2, $3, $4, NOW())
             ON CONFLICT (domain) DO UPDATE SET
               name = COALESCE(EXCLUDED.name, accounts.name),
               country = COALESCE(EXCLUDED.country, accounts.country),
               industry = COALESCE(EXCLUDED.industry, accounts.industry),
               updated_at = NOW()
             RETURNING id`,
            [domain, account.company_name, account.country, account.industry]
          );

          const accountId = accountResult.rows[0]?.id;
          if (!accountId) continue;

          // Store 6sense intent topics as intent_scores
          for (const topic of account.intent_topics) {
            await pool.query(
              `INSERT INTO intent_topics (topic_id, topic_name, source, created_at)
               VALUES ($1, $1, '6sense', NOW())
               ON CONFLICT (topic_id) DO NOTHING`,
              [topic.topic]
            );

            await pool.query(
              `INSERT INTO intent_scores (account_id, topic_id, topic_name, surge_score, source, detected_at)
               VALUES ($1, $2, $2, $3, '6sense', NOW())
               ON CONFLICT (account_id, topic_id, source) DO UPDATE SET
                 surge_score = EXCLUDED.surge_score,
                 detected_at = NOW()`,
              [accountId, topic.topic, topic.intensity_score]
            );
          }

          // Store 6sense account-level intelligence
          await pool.query(
            `INSERT INTO sixsense_account_data
               (account_id, buying_stage, is_6qa, fit_score, intent_score, engagement_score,
                active_personas, synced_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
             ON CONFLICT (account_id) DO UPDATE SET
               buying_stage = EXCLUDED.buying_stage,
               is_6qa = EXCLUDED.is_6qa,
               fit_score = EXCLUDED.fit_score,
               intent_score = EXCLUDED.intent_score,
               engagement_score = EXCLUDED.engagement_score,
               active_personas = EXCLUDED.active_personas,
               synced_at = NOW()`,
            [
              accountId,
              account.buying_stage,
              account.is_6qa,
              account.fit_score,
              account.intent_score,
              account.engagement_score,
              account.active_personas ?? [],
            ]
          );

          accountsToRescore.push(domain);
        }
      }

      // Enqueue ICP rescoring for all updated accounts
      const uniqueDomains = [...new Set(accountsToRescore)];
      if (uniqueDomains.length > 0) {
        const scoreJobs = uniqueDomains.map((domain) => ({
          name: "score",
          data: { domain },
          opts: { jobId: `score:${domain}`, priority: 5 },
        }));
        await icpScorerQueue.addBulk(scoreJobs);
      }

      logger.info(
        { segments: segmentIds.length, accounts: accountsToRescore.length, rescoring: uniqueDomains.length },
        "[6SENSE_WORKER] Sync complete"
      );
    },
    {
      connection: redis,
      concurrency: 1,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, error: err.message }, "[6SENSE_WORKER] Job failed");
  });

  logger.info("[6SENSE_WORKER] Worker started");
  return worker;
}
