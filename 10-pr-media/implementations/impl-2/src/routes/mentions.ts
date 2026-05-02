import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";

const MentionQuerySchema = z.object({
  source: z.enum(["brand24", "youscan", "all"]).optional().default("all"),
  sentiment: z.enum(["positive", "neutral", "negative", "unknown", "all"]).optional().default("all"),
  crisis_only: z.coerce.boolean().optional().default(false),
  since: z.string().optional(),                        // ISO datetime
  until: z.string().optional(),
  platform: z.string().optional(),
  language: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export async function mentionRoutes(
  app: FastifyInstance,
  opts: { db: Pool }
): Promise<void> {
  /**
   * GET /mentions — merged Brand24 + YouScan stream with filters
   */
  app.get("/mentions", async (req, reply) => {
    const query = MentionQuerySchema.safeParse(req.query);
    if (!query.success) {
      return reply.status(400).send({ error: query.error.flatten() });
    }
    const q = query.data;

    const conditions: string[] = [];
    const params: unknown[] = [];
    let p = 1;

    if (q.source !== "all") {
      conditions.push(`source = $${p++}`);
      params.push(q.source);
    }
    if (q.sentiment !== "all") {
      conditions.push(`sentiment_label = $${p++}`);
      params.push(q.sentiment);
    }
    if (q.crisis_only) {
      conditions.push(`crisis_flagged = TRUE`);
    }
    if (q.since) {
      conditions.push(`published_at >= $${p++}`);
      params.push(new Date(q.since));
    }
    if (q.until) {
      conditions.push(`published_at <= $${p++}`);
      params.push(new Date(q.until));
    }
    if (q.platform) {
      conditions.push(`platform = $${p++}`);
      params.push(q.platform);
    }
    if (q.language) {
      conditions.push(`language = $${p++}`);
      params.push(q.language);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [rowsResult, countResult] = await Promise.all([
      opts.db.query(
        `SELECT id, source, url, text, author_name, platform, language, reach, interactions,
                sentiment_label, sentiment_score, ai_sentiment, ai_urgency, ai_topics, ai_summary,
                crisis_flagged, published_at, ingested_at
         FROM mentions ${where}
         ORDER BY published_at DESC
         LIMIT $${p} OFFSET $${p + 1}`,
        [...params, q.limit, q.offset]
      ),
      opts.db.query(
        `SELECT COUNT(*) AS total FROM mentions ${where}`,
        params
      ),
    ]);

    return reply.send({
      total: parseInt(countResult.rows[0]!.total as string, 10),
      limit: q.limit,
      offset: q.offset,
      items: rowsResult.rows,
    });
  });

  /**
   * GET /mentions/:id
   */
  app.get<{ Params: { id: string } }>("/mentions/:id", async (req, reply) => {
    const result = await opts.db.query(
      "SELECT * FROM mentions WHERE id = $1",
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return reply.status(404).send({ error: "mention not found" });
    }
    return reply.send(result.rows[0]);
  });

  /**
   * GET /mentions/stats/daily — daily rollup from view
   */
  app.get("/mentions/stats/daily", async (req, reply) => {
    const query = z
      .object({
        days: z.coerce.number().int().min(1).max(90).optional().default(30),
      })
      .safeParse(req.query);
    if (!query.success) return reply.status(400).send({ error: query.error.flatten() });

    const result = await opts.db.query(
      `SELECT * FROM v_mentions_daily WHERE day >= CURRENT_DATE - INTERVAL '${query.data.days} days' ORDER BY day DESC`
    );
    return reply.send(result.rows);
  });
}
