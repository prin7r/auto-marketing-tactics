import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";

const AckSchema = z.object({
  acknowledged_by: z.string().min(1),
});

export function registerAlertRoutes(app: FastifyInstance, db: Pool): void {
  // GET /alerts — list unacknowledged + recent alerts
  app.get<{
    Querystring: {
      location_id?: string;
      acknowledged?: string;
      severity?: string;
      limit?: string;
    };
  }>("/alerts", async (req, reply) => {
    const { location_id, acknowledged, severity, limit = "50" } = req.query;
    const conds: string[] = [];
    const params: unknown[] = [];
    let p = 1;

    if (location_id)   { conds.push(`a.location_id = $${p++}`);    params.push(location_id); }
    if (severity)      { conds.push(`a.severity = $${p++}`);       params.push(severity); }
    if (acknowledged !== undefined) {
      conds.push(`a.is_acknowledged = $${p++}`);
      params.push(acknowledged === "true");
    } else {
      conds.push(`a.is_acknowledged = FALSE`);
    }

    params.push(parseInt(limit, 10));
    const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";

    const result = await db.query(
      `SELECT a.*, l.name AS location_name, r.rating AS review_rating, r.text AS review_text
       FROM alerts a
       JOIN locations l ON l.id = a.location_id
       LEFT JOIN reviews r ON r.id = a.review_id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT $${p}`,
      params
    );

    return reply.send({ data: result.rows, total: result.rowCount });
  });

  // GET /alerts/:id
  app.get<{ Params: { id: string } }>("/alerts/:id", async (req, reply) => {
    const result = await db.query(
      `SELECT a.*, l.name AS location_name
       FROM alerts a JOIN locations l ON l.id = a.location_id
       WHERE a.id = $1`,
      [req.params.id]
    );
    if (!result.rows.length) return reply.status(404).send({ error: "Alert not found" });
    return reply.send(result.rows[0]);
  });

  // PATCH /alerts/:id/acknowledge
  app.patch<{ Params: { id: string }; Body: z.infer<typeof AckSchema> }>(
    "/alerts/:id/acknowledge",
    async (req, reply) => {
      const parsed = AckSchema.safeParse(req.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const result = await db.query(
        `UPDATE alerts
         SET is_acknowledged = TRUE, acknowledged_by = $1, acknowledged_at = NOW()
         WHERE id = $2 RETURNING *`,
        [parsed.data.acknowledged_by, req.params.id]
      );
      if (!result.rows.length) return reply.status(404).send({ error: "Alert not found" });
      return reply.send(result.rows[0]);
    }
  );
}
