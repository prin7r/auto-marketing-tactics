/**
 * People routes
 *
 * POST /people/find  — title/company → contact discovery (Cognism primary, Clearbit fallback)
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { logger } from "../lib/logger.js";
import { apolloContactQueue } from "../queues.js";

const FindPeopleSchema = z.object({
  domain: z.string().min(3).max(253),
  job_titles: z.array(z.string()).min(1).max(10).optional(),
  seniorities: z.array(z.enum(["c_suite", "vp", "director", "manager", "individual_contributor"])).optional(),
  departments: z.array(z.string()).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  /** If true, use Apollo fallback when Cognism returns no results */
  use_apollo_fallback: z.boolean().default(true),
});

export async function peopleRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /people/find
   * Searches for contacts at a company domain matching specified title/role criteria.
   * Returns cached results if fresh (< 7 days); otherwise enqueues async enrichment.
   *
   * GDPR: Only B2B roles returned. Personal email addresses never stored.
   * `do_not_contact` flag is always propagated from source data.
   */
  app.post("/people/find", async (req, reply) => {
    const body = FindPeopleSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { domain, job_titles, seniorities, departments, limit, use_apollo_fallback } = body.data;

    // Check for opt-out first
    const optOutCheck = await pool.query(`SELECT opt_out_at FROM accounts WHERE domain = $1`, [domain]);
    if (optOutCheck.rows[0]?.opt_out_at) {
      return reply.status(403).send({ error: "Domain has opted out of processing" });
    }

    // Return cached people (< 7 days old)
    const cached = await pool.query(
      `SELECT p.id, p.email, p.first_name, p.last_name, p.title, p.seniority,
              p.department, p.linkedin_url, p.source, p.do_not_contact, p.enriched_at
       FROM people p
       JOIN accounts a ON a.id = p.account_id
       WHERE a.domain = $1
         AND p.enriched_at >= NOW() - INTERVAL '7 days'
         AND p.do_not_contact = false
       ORDER BY p.enriched_at DESC
       LIMIT $2`,
      [domain, limit]
    );

    if (cached.rowCount && cached.rowCount > 0) {
      logger.debug({ domain, count: cached.rowCount }, "[PEOPLE] Cache hit");
      return reply.send({ domain, source: "cache", contacts: cached.rows });
    }

    // Enqueue async contact-find job
    const job = await apolloContactQueue.add(
      "find-contacts",
      { domain, job_titles, seniorities, departments, limit, use_apollo_fallback },
      { jobId: `contacts:${domain}:${Date.now()}`, removeOnComplete: 200 }
    );

    logger.info({ domain, jobId: job.id }, "[PEOPLE] Contact find job queued");

    return reply.status(202).send({
      domain,
      message: "Contact discovery queued. Results will be available via GET /accounts/:domain once complete.",
      job_id: job.id,
    });
  });

  /** GET /people/:domain — list known contacts for a domain */
  app.get<{ Params: { domain: string } }>("/people/:domain", async (req, reply) => {
    const domain = req.params.domain.toLowerCase();

    const result = await pool.query(
      `SELECT p.id, p.email, p.first_name, p.last_name, p.title, p.seniority,
              p.department, p.linkedin_url, p.source, p.enriched_at
       FROM people p
       JOIN accounts a ON a.id = p.account_id
       WHERE a.domain = $1 AND p.do_not_contact = false
       ORDER BY p.enriched_at DESC
       LIMIT 100`,
      [domain]
    );

    return reply.send({ domain, contacts: result.rows, total: result.rowCount });
  });
}
