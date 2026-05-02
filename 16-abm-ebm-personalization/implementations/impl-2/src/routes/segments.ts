import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import { pushAccountsToSegment } from "../clients/terminus.js";
import { logger } from "../lib/logger.js";

export type AbmTier = "tier1" | "tier2" | "tier3" | "lal";

const CreateSegmentSchema = z.object({
  /** ABM tier classification */
  tier: z.enum(["tier1", "tier2", "tier3", "lal"]),
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  /**
   * List of account domains belonging to this segment.
   * e.g. ["acme.com", "bigcorp.io"]
   */
  domains: z.array(z.string().min(1)).min(1),
  /** Push segment to Terminus for ad co-targeting */
  syncToTerminus: z.boolean().default(true),
  /** ICP scoring criteria stored as JSON for reference */
  criteria: z.record(z.unknown()).optional(),
});

type CreateSegmentBody = z.infer<typeof CreateSegmentSchema>;

export async function segmentRoutes(
  app: FastifyInstance,
  opts: { db: Pool }
): Promise<void> {
  /**
   * POST /segments
   * Creates or updates an ABM segment (Tier1/Tier2/Tier3/LAL),
   * stores domain memberships, and optionally syncs to Terminus for ad targeting.
   */
  app.post<{ Body: CreateSegmentBody }>("/segments", async (req, reply) => {
    const parsed = CreateSegmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const body = parsed.data;

    // Upsert segment record
    const segRow = await opts.db.query<{ id: string }>(
      `INSERT INTO segments (name, tier, description, criteria_json)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (name) DO UPDATE
         SET tier = EXCLUDED.tier,
             description = EXCLUDED.description,
             criteria_json = EXCLUDED.criteria_json,
             updated_at = NOW()
       RETURNING id`,
      [
        body.name,
        body.tier,
        body.description ?? null,
        body.criteria ? JSON.stringify(body.criteria) : null,
      ]
    );
    const segmentId = segRow.rows[0].id;

    // Bulk upsert domain memberships
    for (const domain of body.domains) {
      await opts.db.query(
        `INSERT INTO segment_memberships (segment_id, account_domain, tier, active)
         VALUES ($1, $2, $3, TRUE)
         ON CONFLICT (segment_id, account_domain) DO UPDATE
           SET tier = EXCLUDED.tier,
               active = TRUE,
               updated_at = NOW()`,
        [segmentId, domain, body.tier]
      );
    }

    logger.info(
      { segmentId, tier: body.tier, count: body.domains.length },
      "[SEGMENTS] segment created/updated"
    );

    // Sync to Terminus for co-targeting
    let terminusSegmentId: string | undefined;
    if (body.syncToTerminus) {
      try {
        const t = await pushAccountsToSegment(body.name, body.domains);
        terminusSegmentId = t.segmentId;
      } catch (err) {
        logger.warn({ err }, "[SEGMENTS] Terminus sync failed — continuing");
      }
    }

    return reply.code(201).send({
      id: segmentId,
      tier: body.tier,
      domainsAdded: body.domains.length,
      terminusSegmentId,
    });
  });

  /**
   * GET /segments
   * List all segments with domain counts.
   */
  app.get("/segments", async (_req, reply) => {
    const rows = await opts.db.query(
      `SELECT s.id, s.name, s.tier, s.description, s.created_at,
              COUNT(sm.account_domain)::int AS domain_count
       FROM segments s
       LEFT JOIN segment_memberships sm ON sm.segment_id = s.id AND sm.active = TRUE
       GROUP BY s.id
       ORDER BY s.tier ASC, s.created_at DESC`
    );
    return reply.send({ segments: rows.rows });
  });

  /**
   * GET /segments/:id/members
   * List all domain members of a segment.
   */
  app.get<{ Params: { id: string } }>(
    "/segments/:id/members",
    async (req, reply) => {
      const { id } = req.params;
      const rows = await opts.db.query(
        `SELECT account_domain, tier, active, created_at, updated_at
         FROM segment_memberships
         WHERE segment_id = $1
         ORDER BY account_domain ASC`,
        [id]
      );
      return reply.send({ members: rows.rows });
    }
  );
}
