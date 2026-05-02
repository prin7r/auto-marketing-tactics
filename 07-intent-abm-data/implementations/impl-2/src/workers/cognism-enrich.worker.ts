/**
 * Cognism Enrichment Worker
 *
 * Queue: cognism-enrich
 * Trigger: manual via POST /accounts/enrich + daily cron (BOMBORA_CRON env)
 *
 * For each pending domain:
 *   1. Fetch company firmographics from Cognism API v2
 *   2. Upsert into `accounts` table
 *   3. Store GDPR-verified contacts in `people` table
 *   4. Log enrichment event to `enrichment_log`
 *
 * GDPR: Honors do_not_call / do_not_email flags from Cognism response.
 * Skips domains with opt_out_at set.
 */

import { Worker, type Job } from "bullmq";
import { redis } from "../redis.js";
import { pool } from "../db.js";
import { getCognismClient } from "../clients/cognism.js";
import { logger } from "../lib/logger.js";
import { icpScorerQueue } from "../queues.js";

interface EnrichJob {
  domain: string;
}

export function startCognismEnrichWorker(): Worker {
  const worker = new Worker<EnrichJob>(
    "cognism-enrich",
    async (job: Job<EnrichJob>) => {
      const { domain } = job.data;

      // Skip opted-out domains
      const optOut = await pool.query(`SELECT opt_out_at FROM accounts WHERE domain = $1`, [domain]);
      if (optOut.rows[0]?.opt_out_at) {
        logger.info({ domain }, "[COGNISM_WORKER] Skipping opted-out domain");
        return;
      }

      const cognism = getCognismClient();
      const result = await cognism.enrichDomain(domain);

      const now = new Date().toISOString();

      if (!result.found || !result.company) {
        // Log not-found event
        await pool.query(
          `INSERT INTO enrichment_log (domain, source, status, error, enriched_at)
           VALUES ($1, 'cognism', 'not_found', $2, NOW())
           ON CONFLICT (domain, source) DO UPDATE SET status = 'not_found', error = $2, enriched_at = NOW()`,
          [domain, result.error ?? "not found in Cognism"]
        );
        return;
      }

      const co = result.company;

      // Upsert account
      const accountResult = await pool.query(
        `INSERT INTO accounts (domain, name, industry, employee_count, revenue_usd, country,
                               linkedin_url, technologies, founded_year, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
         ON CONFLICT (domain) DO UPDATE SET
           name = COALESCE(EXCLUDED.name, accounts.name),
           industry = COALESCE(EXCLUDED.industry, accounts.industry),
           employee_count = COALESCE(EXCLUDED.employee_count, accounts.employee_count),
           revenue_usd = COALESCE(EXCLUDED.revenue_usd, accounts.revenue_usd),
           country = COALESCE(EXCLUDED.country, accounts.country),
           linkedin_url = COALESCE(EXCLUDED.linkedin_url, accounts.linkedin_url),
           technologies = CASE WHEN array_length(EXCLUDED.technologies, 1) > 0
                          THEN EXCLUDED.technologies ELSE accounts.technologies END,
           founded_year = COALESCE(EXCLUDED.founded_year, accounts.founded_year),
           updated_at = NOW()
         RETURNING id`,
        [
          domain,
          co.name,
          co.industry,
          co.employee_count,
          co.revenue_usd,
          co.country,
          co.linkedin_url,
          co.technologies ?? [],
          co.founded_year,
        ]
      );

      const accountId = accountResult.rows[0]?.id;

      // Upsert contacts (GDPR-verified)
      if (accountId && result.contacts.length > 0) {
        for (const contact of result.contacts) {
          await pool.query(
            `INSERT INTO people (account_id, email, first_name, last_name, title, seniority,
                                  department, linkedin_url, phone, source, do_not_contact, enriched_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'cognism', $10, NOW())
             ON CONFLICT (account_id, email) DO UPDATE SET
               title = COALESCE(EXCLUDED.title, people.title),
               seniority = COALESCE(EXCLUDED.seniority, people.seniority),
               department = COALESCE(EXCLUDED.department, people.department),
               linkedin_url = COALESCE(EXCLUDED.linkedin_url, people.linkedin_url),
               phone = CASE WHEN EXCLUDED.do_not_contact THEN NULL ELSE COALESCE(EXCLUDED.phone, people.phone) END,
               do_not_contact = EXCLUDED.do_not_contact,
               enriched_at = NOW()`,
            [
              accountId,
              contact.email,
              contact.first_name,
              contact.last_name,
              contact.title,
              contact.seniority,
              contact.department,
              contact.linkedin_url,
              contact.do_not_call ? null : contact.phone, // don't store phone if DNC
              contact.do_not_call || contact.do_not_email,
            ]
          );
        }
      }

      // Log success
      await pool.query(
        `INSERT INTO enrichment_log (domain, source, status, records_found, enriched_at)
         VALUES ($1, 'cognism', 'success', $2, NOW())
         ON CONFLICT (domain, source) DO UPDATE SET status = 'success', records_found = $2, enriched_at = NOW()`,
        [domain, result.contacts.length]
      );

      // Enqueue ICP scoring after enrichment
      if (accountId) {
        await icpScorerQueue.add("score", { domain }, { jobId: `score:${domain}`, priority: 3 });
      }

      logger.info(
        { domain, contacts: result.contacts.length },
        "[COGNISM_WORKER] Enrichment complete"
      );
    },
    {
      connection: redis,
      concurrency: 5,
      limiter: { max: 100, duration: 60_000 }, // 100 jobs per minute (Cognism rate limit)
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, domain: job?.data.domain, error: err.message }, "[COGNISM_WORKER] Job failed");
  });

  worker.on("completed", (job) => {
    logger.debug({ jobId: job.id, domain: job.data.domain }, "[COGNISM_WORKER] Job completed");
  });

  logger.info("[COGNISM_WORKER] Worker started");
  return worker;
}
