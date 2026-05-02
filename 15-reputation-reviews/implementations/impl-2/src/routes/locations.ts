import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { logger } from "../lib/logger.js";

const CreateLocationSchema = z.object({
  name: z.string().min(1).max(200),
  brand_voice: z.string().default("Professional and friendly"),
  city: z.string().optional(),
  country_code: z.string().length(2).default("RU"),
  timezone: z.string().default("Europe/Moscow"),
  gbp_location_name: z.string().optional(),
  yandex_business_id: z.string().optional(),
  dgis_object_id: z.string().optional(),
  trustpilot_business_unit: z.string().optional(),
  g2_product_id: z.string().optional(),
  birdeye_business_id: z.string().optional(),
  otzovik_product_slug: z.string().optional(),
});

const UpdateLocationSchema = CreateLocationSchema.partial();

export function registerLocationRoutes(app: FastifyInstance, db: Pool): void {
  // POST /locations — create a location and link all platform IDs
  app.post<{ Body: z.infer<typeof CreateLocationSchema> }>("/locations", async (req, reply) => {
    const parsed = CreateLocationSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const d = parsed.data;
    const result = await db.query<{ id: string }>(
      `INSERT INTO locations (
        name, brand_voice, city, country_code, timezone,
        gbp_location_name, yandex_business_id, dgis_object_id,
        trustpilot_business_unit, g2_product_id, birdeye_business_id, otzovik_product_slug
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
      [
        d.name, d.brand_voice, d.city ?? null, d.country_code, d.timezone,
        d.gbp_location_name ?? null, d.yandex_business_id ?? null, d.dgis_object_id ?? null,
        d.trustpilot_business_unit ?? null, d.g2_product_id ?? null,
        d.birdeye_business_id ?? null, d.otzovik_product_slug ?? null,
      ]
    );

    const location = await db.query("SELECT * FROM locations WHERE id = $1", [result.rows[0].id]);
    logger.info({ id: result.rows[0].id, name: d.name }, "Location created");
    return reply.status(201).send(location.rows[0]);
  });

  // GET /locations — list all active locations
  app.get("/locations", async (_req, reply) => {
    const result = await db.query("SELECT * FROM locations WHERE is_active = TRUE ORDER BY name");
    return reply.send({ data: result.rows, total: result.rowCount });
  });

  // GET /locations/:id
  app.get<{ Params: { id: string } }>("/locations/:id", async (req, reply) => {
    const result = await db.query("SELECT * FROM locations WHERE id = $1", [req.params.id]);
    if (!result.rows.length) return reply.status(404).send({ error: "Location not found" });
    return reply.send(result.rows[0]);
  });

  // PATCH /locations/:id
  app.patch<{ Params: { id: string }; Body: z.infer<typeof UpdateLocationSchema> }>(
    "/locations/:id",
    async (req, reply) => {
      const parsed = UpdateLocationSchema.safeParse(req.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

      const updates = parsed.data;
      const fields = Object.keys(updates);
      if (!fields.length) return reply.status(400).send({ error: "No fields to update" });

      const setClauses = fields.map((k, i) => `"${k}" = $${i + 2}`).join(", ");
      const values = [...fields.map(k => (updates as Record<string, unknown>)[k]), req.params.id];

      await db.query(
        `UPDATE locations SET ${setClauses}, updated_at = NOW() WHERE id = $1`,
        [req.params.id, ...values.slice(0, -1)]
      );

      const updated = await db.query("SELECT * FROM locations WHERE id = $1", [req.params.id]);
      if (!updated.rows.length) return reply.status(404).send({ error: "Location not found" });
      return reply.send(updated.rows[0]);
    }
  );
}
