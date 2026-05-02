import { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { query } from "../lib/db.js";
import { logger } from "../lib/logger.js";

const RetargetBodySchema = z.object({
  windowHours: z.number().int().min(1).max(720).default(24),
  minCartValue: z.number().nonnegative().default(0),
  catalogId: z.string().optional(),
  label: z.string().optional(),
});

export const audiencesRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /audiences/retarget — build cart-abandoner audience segment
  fastify.post("/audiences/retarget", async (req, reply) => {
    const apiKey = req.headers["x-api-key"];
    if (apiKey !== process.env.INTERNAL_API_KEY) {
      return reply.status(401).send({ error: "Unauthorized" });
    }

    const parsed = RetargetBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Validation failed", details: parsed.error.flatten() });
    }

    const { windowHours, minCartValue, catalogId, label } = parsed.data;

    // Identify abandoners: AddToCart within window, no subsequent Purchase
    const result = await query<{ event_id: string; fbc: string | null; fbp: string | null; content_ids: string[] | null }>(
      `SELECT e.event_id, e.fbc, e.fbp, e.content_ids
       FROM events e
       WHERE e.event_name = 'AddToCart'
         AND e.event_time >= now() - interval '1 hour' * $1
         AND ($3::numeric IS NULL OR e.value >= $3)
         AND NOT EXISTS (
           SELECT 1 FROM events p
           WHERE p.client_ip = e.client_ip
             AND p.event_name = 'Purchase'
             AND p.event_time >= e.event_time
         )`,
      [windowHours, catalogId ?? null, minCartValue > 0 ? minCartValue : null]
    );

    const segmentId = `abandon_${Date.now()}`;
    const audienceLabel = label ?? `cart-abandoners-${windowHours}h`;

    await query(
      `INSERT INTO audiences (segment_id, label, event_ids, created_at)
       VALUES ($1, $2, $3::text[], now())`,
      [segmentId, audienceLabel, result.rows.map((r) => r.event_id)]
    );

    logger.info({ segmentId, count: result.rows.length, windowHours }, "[AUDIENCES] segment built");

    return reply.status(201).send({
      segmentId,
      label: audienceLabel,
      abandonerCount: result.rows.length,
      windowHours,
    });
  });

  // GET /audiences — list segments
  fastify.get("/audiences", async (_req, reply) => {
    const result = await query(
      `SELECT segment_id, label, array_length(event_ids, 1) as size, created_at
       FROM audiences ORDER BY created_at DESC LIMIT 50`
    );
    return reply.send({ segments: result.rows });
  });
};
