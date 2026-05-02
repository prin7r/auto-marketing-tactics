import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import pLimit from "p-limit";
import { ImpactClient } from "../clients/impact.js";
import { AdmitadClient } from "../clients/admitad.js";
import { PartnerStackClient } from "../clients/partnerstack.js";
import { logger } from "../lib/logger.js";

const CreatePartnerBody = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(255),
  market: z.enum(["global", "ru", "both"]).default("both"),
  /** W-9 TIN for US tax reporting */
  tin_us: z.string().optional(),
  /** ИНН for RU tax reporting */
  inn_ru: z.string().optional(),
  company_name: z.string().optional(),
  country: z.string().length(2).toUpperCase().optional(),
});

export async function partnersRoutes(
  app: FastifyInstance,
  deps: { db: Pool }
): Promise<void> {
  const impact = new ImpactClient();
  const admitad = new AdmitadClient();
  const partnerstack = new PartnerStackClient();

  /**
   * POST /partners — Create partner in Impact.com + Admitad + PartnerStack simultaneously.
   * Returns a unified partner record with all external IDs.
   */
  app.post<{ Body: z.infer<typeof CreatePartnerBody> }>("/partners", async (req, reply) => {
    const body = CreatePartnerBody.safeParse(req.body);
    if (!body.success) {
      return reply.code(400).send({ error: "Validation failed", details: body.error.flatten() });
    }
    const input = body.data;

    // Parallel creation with concurrency limit
    const limit = pLimit(3);
    const results: Record<string, string | null> = {
      impact_id: null,
      admitad_webmaster_id: null,
      partnerstack_key: null,
    };
    const errors: Record<string, string> = {};

    const tasks = [];

    if (input.market === "global" || input.market === "both") {
      tasks.push(
        limit(async () => {
          try {
            const p = await impact.createPartner({ email: input.email, name: input.name });
            results["impact_id"] = p.Id;
          } catch (err) {
            errors["impact"] = String(err instanceof Error ? err.message : err);
            logger.warn({ email: input.email }, "[PARTNERS_ROUTE] impact creation failed");
          }
        })
      );
      tasks.push(
        limit(async () => {
          try {
            const p = await partnerstack.createPartner({ email: input.email, name: input.name });
            results["partnerstack_key"] = p.key;
          } catch (err) {
            errors["partnerstack"] = String(err instanceof Error ? err.message : err);
            logger.warn({ email: input.email }, "[PARTNERS_ROUTE] partnerstack creation failed");
          }
        })
      );
    }

    if (input.market === "ru" || input.market === "both") {
      tasks.push(
        limit(async () => {
          // Admitad webmaster invite (publisher-side) — we record the association
          // Admitad advertiser API doesn't directly create webmaster accounts;
          // instead we record the partner and they self-register via invite link
          results["admitad_webmaster_id"] = `pending:${input.email}`;
        })
      );
    }

    await Promise.all(tasks);

    const client = await deps.db.connect();
    try {
      await client.query("BEGIN");
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO partners
           (email, name, market, tin_us, inn_ru, company_name, country,
            impact_id, admitad_webmaster_id, partnerstack_key, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'active')
         RETURNING id`,
        [
          input.email,
          input.name,
          input.market,
          input.tin_us ?? null,
          input.inn_ru ?? null,
          input.company_name ?? null,
          input.country ?? null,
          results["impact_id"],
          results["admitad_webmaster_id"],
          results["partnerstack_key"],
        ]
      );
      await client.query("COMMIT");

      const partnerId = rows[0]!.id;
      logger.info({ partnerId, email: input.email }, "[PARTNERS_ROUTE] partner created");

      return reply.code(201).send({
        id: partnerId,
        email: input.email,
        name: input.name,
        market: input.market,
        external_ids: results,
        warnings: Object.keys(errors).length > 0 ? errors : undefined,
      });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  /**
   * GET /partners/:id — Unified partner view across all networks.
   */
  app.get<{ Params: { id: string } }>("/partners/:id", async (req, reply) => {
    const { rows } = await deps.db.query(
      `SELECT p.*,
              COALESCE(SUM(c.amount_usd_cents), 0) AS lifetime_commissions_usd_cents,
              COUNT(DISTINCT cv.id) AS total_conversions
       FROM partners p
       LEFT JOIN commissions c ON c.partner_id = p.id AND c.status = 'approved'
       LEFT JOIN conversions cv ON cv.partner_id = p.id
       WHERE p.id = $1
       GROUP BY p.id`,
      [req.params.id]
    );
    if (rows.length === 0) {
      return reply.code(404).send({ error: "Partner not found" });
    }

    const partner = rows[0];
    const limit = pLimit(3);
    const externalData: Record<string, unknown> = {};

    const fetchTasks = [];
    if (partner.impact_id) {
      fetchTasks.push(
        limit(async () => {
          try {
            externalData["impact"] = await impact.getPartner(partner.impact_id);
          } catch {
            externalData["impact"] = { error: "unavailable" };
          }
        })
      );
    }
    if (partner.partnerstack_key) {
      fetchTasks.push(
        limit(async () => {
          try {
            externalData["partnerstack"] = await partnerstack.getPartner(partner.partnerstack_key);
          } catch {
            externalData["partnerstack"] = { error: "unavailable" };
          }
        })
      );
    }
    await Promise.all(fetchTasks);

    return reply.send({ ...partner, external: externalData });
  });

  /**
   * GET /partners — List all partners with pagination.
   */
  app.get<{ Querystring: { limit?: string; offset?: string; market?: string } }>(
    "/partners",
    async (req, reply) => {
      const limit = Math.min(Number(req.query.limit ?? 50), 250);
      const offset = Number(req.query.offset ?? 0);
      const market = req.query.market;

      const conditions = market ? ["market = $3"] : [];
      const params: Array<number | string> = [limit, offset];
      if (market) params.push(market);

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
      const { rows } = await deps.db.query(
        `SELECT id, email, name, market, status, created_at,
                impact_id, admitad_webmaster_id, partnerstack_key
         FROM partners ${whereClause}
         ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
        params
      );
      return reply.send({ data: rows, limit, offset });
    }
  );
}
