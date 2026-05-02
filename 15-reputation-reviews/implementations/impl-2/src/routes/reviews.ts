import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";

export function registerReviewRoutes(app: FastifyInstance, db: Pool): void {
  // GET /reviews — unified feed with sentiment + priority ordering
  app.get<{
    Querystring: {
      location_id?: string;
      platform?: string;
      sentiment?: string;
      rating_max?: string;
      rating_min?: string;
      limit?: string;
      offset?: string;
      sort?: string;
    };
  }>("/reviews", async (req, reply) => {
    const {
      location_id,
      platform,
      sentiment,
      rating_max,
      rating_min,
      limit = "50",
      offset = "0",
      sort = "published_at",
    } = req.query;

    const conditions: string[] = [];
    const params: unknown[] = [];
    let p = 1;

    if (location_id) { conditions.push(`r.location_id = $${p++}`); params.push(location_id); }
    if (platform)    { conditions.push(`r.platform = $${p++}`);     params.push(platform); }
    if (sentiment)   { conditions.push(`r.sentiment_label = $${p++}`); params.push(sentiment); }
    if (rating_max)  { conditions.push(`r.rating <= $${p++}`);      params.push(parseInt(rating_max, 10)); }
    if (rating_min)  { conditions.push(`r.rating >= $${p++}`);      params.push(parseInt(rating_min, 10)); }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const orderBy = sort === "priority"
      ? "r.rating ASC, r.published_at DESC"
      : "r.published_at DESC";

    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const query = `
      SELECT
        r.*,
        l.name AS location_name,
        l.brand_voice,
        (SELECT COUNT(*) FROM replies rp WHERE rp.review_id = r.id AND rp.status = 'published') AS reply_count
      FROM reviews r
      JOIN locations l ON l.id = r.location_id
      ${where}
      ORDER BY ${orderBy}
      LIMIT $${p++} OFFSET $${p}
    `;

    const [result, countResult] = await Promise.all([
      db.query(query, params),
      db.query(
        `SELECT COUNT(*) AS total FROM reviews r ${where}`,
        params.slice(0, -2)
      ),
    ]);

    return reply.send({
      data: result.rows,
      total: parseInt(countResult.rows[0].total, 10),
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
    });
  });

  // GET /reviews/:id — single review with reply history
  app.get<{ Params: { id: string } }>("/reviews/:id", async (req, reply) => {
    const [reviewResult, repliesResult] = await Promise.all([
      db.query(
        `SELECT r.*, l.name AS location_name, l.brand_voice
         FROM reviews r JOIN locations l ON l.id = r.location_id
         WHERE r.id = $1`,
        [req.params.id]
      ),
      db.query(
        "SELECT * FROM replies WHERE review_id = $1 ORDER BY created_at DESC",
        [req.params.id]
      ),
    ]);

    if (!reviewResult.rows.length) return reply.status(404).send({ error: "Review not found" });

    return reply.send({
      ...reviewResult.rows[0],
      replies: repliesResult.rows,
    });
  });
}
