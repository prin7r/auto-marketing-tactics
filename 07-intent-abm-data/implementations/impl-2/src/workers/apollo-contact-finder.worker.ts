/**
 * Apollo Contact Finder Worker
 *
 * Queue: apollo-contacts
 * Trigger: POST /people/find when cache miss
 *
 * For each job:
 *   1. Check Apollo daily credit budget — abort if exhausted
 *   2. Search Apollo for contacts matching criteria
 *   3. Store results in `people` table
 *   4. Fallback to Clearbit Prospector if Apollo returns empty
 *
 * GDPR: Only B2B email addresses stored. EU contacts preferred from Cognism.
 * Apollo used for US/APAC and tech stack data only.
 */

import { Worker, type Job } from "bullmq";
import { redis } from "../redis.js";
import { pool } from "../db.js";
import { getApolloClient, getCreditStatus } from "../clients/apollo.js";
import { getClearbitClient } from "../clients/clearbit.js";
import { logger } from "../lib/logger.js";

interface ContactFinderJob {
  domain: string;
  job_titles?: string[];
  seniorities?: string[];
  departments?: string[];
  limit: number;
  use_apollo_fallback: boolean;
}

export function startApolloContactFinderWorker(): Worker {
  const worker = new Worker<ContactFinderJob>(
    "apollo-contacts",
    async (job: Job<ContactFinderJob>) => {
      const { domain, job_titles, seniorities, departments, limit } = job.data;

      // Credit guard
      const credits = getCreditStatus();
      if (credits.remaining < 5) {
        logger.warn(
          { remaining: credits.remaining, domain },
          "[APOLLO_WORKER] Skipping — daily credit budget exhausted"
        );
        return;
      }

      // Get account ID
      const accountResult = await pool.query(`SELECT id FROM accounts WHERE domain = $1`, [domain]);
      if (!accountResult.rows[0]) {
        logger.warn({ domain }, "[APOLLO_WORKER] Account not found — cannot store contacts");
        return;
      }
      const accountId = accountResult.rows[0].id;

      const apollo = getApolloClient();

      const people = await apollo.searchPeople(
        {
          domain,
          person_titles: job_titles,
          person_seniorities: seniorities,
          contact_email_status: ["verified", "likely_to_engage"],
          per_page: limit,
        },
        true // reveal emails (costs credits)
      );

      let contactsStored = 0;

      for (const person of people) {
        if (!person.email || person.email_status === "do_not_email") continue;

        await pool.query(
          `INSERT INTO people (account_id, email, first_name, last_name, title, seniority,
                               department, linkedin_url, source, do_not_contact, enriched_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'apollo', false, NOW())
           ON CONFLICT (account_id, email) DO UPDATE SET
             title = COALESCE(EXCLUDED.title, people.title),
             seniority = COALESCE(EXCLUDED.seniority, people.seniority),
             department = COALESCE(EXCLUDED.department, people.department),
             linkedin_url = COALESCE(EXCLUDED.linkedin_url, people.linkedin_url),
             enriched_at = NOW()`,
          [
            accountId,
            person.email,
            person.first_name,
            person.last_name,
            person.title,
            person.seniority,
            person.departments?.[0] ?? null,
            person.linkedin_url,
          ]
        );
        contactsStored++;
      }

      // Fallback: Clearbit Prospector if Apollo returned nothing
      if (contactsStored === 0 && job.data.use_apollo_fallback) {
        logger.debug({ domain }, "[APOLLO_WORKER] Apollo empty — trying Clearbit Prospector fallback");
        const clearbit = getClearbitClient();
        const prospects = await clearbit.findProspects({
          domain,
          role: seniorities?.[0],
          title: job_titles?.[0],
          limit,
        });

        for (const prospect of prospects) {
          if (!prospect.email || !prospect.verified) continue;
          await pool.query(
            `INSERT INTO people (account_id, email, first_name, last_name, title, seniority,
                                 linkedin_url, source, do_not_contact, enriched_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 'clearbit', false, NOW())
             ON CONFLICT (account_id, email) DO NOTHING`,
            [
              accountId,
              prospect.email,
              prospect.name.givenName,
              prospect.name.familyName,
              prospect.title,
              prospect.seniority,
              prospect.linkedin,
            ]
          );
          contactsStored++;
        }
      }

      logger.info({ domain, stored: contactsStored }, "[APOLLO_WORKER] Contacts stored");
    },
    {
      connection: redis,
      concurrency: 3,
      limiter: { max: 50, duration: 60_000 }, // Apollo: 50 req/min
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, error: err.message }, "[APOLLO_WORKER] Job failed");
  });

  logger.info("[APOLLO_WORKER] Worker started");
  return worker;
}
