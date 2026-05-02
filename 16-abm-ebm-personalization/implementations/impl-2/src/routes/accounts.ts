import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import type { Queue } from "bullmq";
import { revealByIP } from "../clients/clearbit.js";
import { getAccountByDomain } from "../clients/demandbase.js";
import { identify, group } from "../clients/rudderstack.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const IdentifySchema = z.object({
  /**
   * Visitor IP address.
   * GDPR / ФЗ-152: treated as PII. It is hashed immediately and NEVER stored raw.
   * Only the resolved company data is persisted, with a DATA_RETENTION_DAYS TTL.
   */
  ip: z.string().ip(),
  anonymousId: z.string().min(1),
  /** Optional user agent for enrichment */
  userAgent: z.string().optional(),
  /** Forward DNT header value */
  dnt: z.string().optional(),
});

type IdentifyBody = z.infer<typeof IdentifySchema>;

export async function accountRoutes(
  app: FastifyInstance,
  opts: { db: Pool; identityQueue: Queue }
): Promise<void> {
  /**
   * POST /accounts/identify
   * Reverse-IP lookup via Clearbit Reveal + Demandbase enrichment.
   *
   * Privacy:
   * - Raw IP is hashed before any storage/logging (ФЗ-152 compliance).
   * - Result is stored with expires_at = NOW() + DATA_RETENTION_DAYS.
   * - Opt-out header (DNT: 1) causes immediate return without enrichment.
   */
  app.post<{ Body: IdentifyBody }>("/accounts/identify", async (req, reply) => {
    const parsed = IdentifySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const body = parsed.data;

    // Respect Do-Not-Track
    const dnt = body.dnt ?? req.headers["dnt"];
    if (config.RESPECT_DNT && (dnt === "1" || dnt === "true")) {
      logger.debug({ anonymousId: body.anonymousId }, "[ACCOUNTS] DNT — skipping identification");
      return reply.send({ identified: false, reason: "dnt" });
    }

    // Clearbit Reveal (IP → company)
    const reveal = await revealByIP(body.ip);

    if (!reveal.company) {
      logger.debug(
        { ipHash: reveal.ipHash },
        "[ACCOUNTS] no Clearbit match — queuing async enrichment"
      );
      // Queue for async Demandbase enrichment attempt
      await opts.identityQueue.add(
        "enrich-unknown",
        { anonymousId: body.anonymousId, ipHash: reveal.ipHash },
        { attempts: 3, backoff: { type: "exponential", delay: 5000 } }
      );
      return reply.send({ identified: false, reason: "no_match" });
    }

    const domain = reveal.company.domain;

    // Demandbase for buying stage + intent score
    let buyingStage: string | undefined;
    let intentScore: number | undefined;
    try {
      const dbAccount = await getAccountByDomain(domain);
      buyingStage = dbAccount?.buyingStage;
      intentScore = dbAccount?.intentScore;
    } catch (err) {
      logger.warn({ err, domain }, "[ACCOUNTS] Demandbase enrichment failed");
    }

    // Persist to account_identifications
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + config.DATA_RETENTION_DAYS);

    try {
      await opts.db.query(
        `INSERT INTO account_identifications
           (anonymous_id, ip_hash, company_name, domain, industry,
            employee_range, country, buying_stage, intent_score, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (anonymous_id)
         DO UPDATE SET
           ip_hash = EXCLUDED.ip_hash,
           company_name = EXCLUDED.company_name,
           domain = EXCLUDED.domain,
           industry = EXCLUDED.industry,
           employee_range = EXCLUDED.employee_range,
           country = EXCLUDED.country,
           buying_stage = EXCLUDED.buying_stage,
           intent_score = EXCLUDED.intent_score,
           expires_at = EXCLUDED.expires_at,
           updated_at = NOW()`,
        [
          body.anonymousId,
          reveal.ipHash,
          reveal.company.name,
          domain,
          reveal.company.industry ?? null,
          reveal.company.employeesRange ?? null,
          reveal.company.country ?? null,
          buyingStage ?? null,
          intentScore ?? null,
          expiresAt.toISOString(),
        ]
      );
    } catch (err) {
      logger.warn({ err }, "[ACCOUNTS] DB insert failed");
    }

    // Forward to RudderStack CDP
    identify({
      userId: body.anonymousId,
      traits: {
        company: reveal.company.name,
        domain,
        industry: reveal.company.industry,
        country: reveal.company.country,
      },
    });
    group({
      userId: body.anonymousId,
      groupId: domain,
      traits: {
        name: reveal.company.name,
        industry: reveal.company.industry,
        employeesRange: reveal.company.employeesRange,
        buyingStage,
        intentScore,
      },
    });

    logger.info(
      { anonymousId: body.anonymousId, domain },
      "[ACCOUNTS] account identified"
    );

    return reply.send({
      identified: true,
      company: {
        name: reveal.company.name,
        domain,
        industry: reveal.company.industry,
        country: reveal.company.country,
      },
      buyingStage,
    });
  });

  /**
   * GET /accounts/:domain
   * Look up stored identification for a domain.
   */
  app.get<{ Params: { domain: string } }>(
    "/accounts/:domain",
    async (req, reply) => {
      const { domain } = req.params;
      const row = await opts.db.query(
        `SELECT company_name, domain, industry, employee_range, country,
                buying_stage, intent_score, created_at, expires_at
         FROM account_identifications
         WHERE domain = $1 AND expires_at > NOW()
         ORDER BY updated_at DESC LIMIT 1`,
        [domain]
      );
      if (row.rows.length === 0) {
        return reply.code(404).send({ error: "Account not found or expired" });
      }
      return reply.send({ account: row.rows[0] });
    }
  );
}
