/**
 * Bombora Surge Worker
 *
 * Queue: bombora-surge
 * Schedule: cron via BOMBORA_CRON env (default: daily 02:00 UTC)
 *
 * On each run:
 *   1. Fetch all surging companies for configured topic IDs
 *   2. Upsert intent_scores records
 *   3. Compute topic velocity (7d + 30d moving average)
 *   4. Upsert intent_topic_velocity records
 *   5. Upsert account stubs for new domains (to be enriched by Cognism worker)
 */

import { Worker, type Job } from "bullmq";
import { QueueScheduler } from "bullmq";
import { redis } from "../redis.js";
import { pool } from "../db.js";
import { getBomboraClient } from "../clients/bombora.js";
import { logger } from "../lib/logger.js";
import { enrichAccountQueue } from "../queues.js";
import { config } from "../config.js";

export function startBomboraSurgeWorker(): Worker {
  // QueueScheduler enables cron-based repeat jobs
  new QueueScheduler("bombora-surge", { connection: redis });

  const worker = new Worker<Record<string, never>>(
    "bombora-surge",
    async (_job: Job) => {
      const bombora = getBomboraClient();
      const topicIds = config.BOMBORA_TOPIC_IDS.split(",").map((t) => t.trim()).filter(Boolean);

      if (topicIds.length === 0) {
        logger.warn("[BOMBORA_WORKER] No BOMBORA_TOPIC_IDS configured — skipping surge poll");
        return;
      }

      logger.info({ topicCount: topicIds.length }, "[BOMBORA_WORKER] Starting surge poll");

      // 1. Fetch surging companies
      const companies = await bombora.getSurgingCompanies({
        topicIds,
        minSurgeScore: 40,
        maxResults: 5000,
      });

      logger.info({ companies: companies.length }, "[BOMBORA_WORKER] Surge companies received");

      // 2. Compute topic velocity
      const velocities = await bombora.getTopicVelocity(topicIds);

      // 3. Upsert topic velocity
      for (const v of velocities) {
        await pool.query(
          `INSERT INTO intent_topic_velocity (topic_id, velocity_7d, velocity_30d, trend, account_count, computed_at)
           VALUES ($1, $2, $3, $4, $5, NOW())
           ON CONFLICT (topic_id) DO UPDATE SET
             velocity_7d = EXCLUDED.velocity_7d,
             velocity_30d = EXCLUDED.velocity_30d,
             trend = EXCLUDED.trend,
             account_count = EXCLUDED.account_count,
             computed_at = NOW()`,
          [v.topic_id, v.velocity_7d, v.velocity_30d, v.trend, v.account_count]
        );
      }

      // 4. Process each surging company
      const newDomains: string[] = [];

      for (const company of companies) {
        const domain = company.domain.toLowerCase();

        // Upsert account stub
        const accountResult = await pool.query(
          `INSERT INTO accounts (domain, name, country, updated_at)
           VALUES ($1, $2, $3, NOW())
           ON CONFLICT (domain) DO UPDATE SET
             name = COALESCE(EXCLUDED.name, accounts.name),
             country = COALESCE(EXCLUDED.country, accounts.country),
             updated_at = NOW()
           RETURNING id, created_at`,
          [domain, company.company_name, company.country]
        );

        const accountId = accountResult.rows[0]?.id;
        const isNew = accountResult.rows[0]?.created_at &&
          new Date(accountResult.rows[0].created_at).getTime() > Date.now() - 5000;

        if (isNew) newDomains.push(domain);

        if (!accountId) continue;

        // Upsert intent scores for each topic
        for (const topic of company.topics) {
          // Ensure topic exists in reference table
          await pool.query(
            `INSERT INTO intent_topics (topic_id, topic_name, source, created_at)
             VALUES ($1, $2, 'bombora', NOW())
             ON CONFLICT (topic_id) DO NOTHING`,
            [topic.topic_id, topic.topic_name]
          );

          await pool.query(
            `INSERT INTO intent_scores (account_id, topic_id, topic_name, surge_score, source, detected_at)
             VALUES ($1, $2, $3, $4, 'bombora', NOW())
             ON CONFLICT (account_id, topic_id, source) DO UPDATE SET
               surge_score = EXCLUDED.surge_score,
               detected_at = NOW()`,
            [accountId, topic.topic_id, topic.topic_name, topic.surge_score]
          );
        }
      }

      // 5. Enqueue Cognism enrichment for new domains
      if (newDomains.length > 0) {
        const enrichJobs = newDomains.map((domain) => ({
          name: "enrich",
          data: { domain },
          opts: { jobId: `enrich:${domain}`, priority: 7 },
        }));
        await enrichAccountQueue.addBulk(enrichJobs);
        logger.info({ count: newDomains.length }, "[BOMBORA_WORKER] New domains queued for enrichment");
      }

      logger.info(
        { surging: companies.length, new_domains: newDomains.length, velocities: velocities.length },
        "[BOMBORA_WORKER] Surge poll complete"
      );
    },
    {
      connection: redis,
      concurrency: 1, // Bombora pulls are sequential (one big batch)
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, error: err.message }, "[BOMBORA_WORKER] Job failed");
  });

  logger.info("[BOMBORA_WORKER] Worker started");
  return worker;
}
