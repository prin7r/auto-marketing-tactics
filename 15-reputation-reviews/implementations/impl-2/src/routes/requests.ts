import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import type { Queue } from "bullmq";
import { z } from "zod";
import { logger } from "../lib/logger.js";

const InviteSchema = z.object({
  location_id: z.string().uuid(),
  customer_email: z.string().email().optional(),
  customer_phone: z.string().optional(),
  order_id: z.string().optional(),
  // Explicit platform target; if omitted, system picks highest-impact platform
  target_platform: z.enum(["gbp", "yandex_maps", "trustpilot", "g2"]).optional(),
  channel: z.enum(["email", "sms", "whatsapp"]).default("email"),
  delay_hours: z.number().min(1).max(168).default(72), // 3 days default
}).refine(d => d.customer_email || d.customer_phone, {
  message: "At least one of customer_email or customer_phone must be provided",
});

/** Pick highest-impact platform for a location based on existing review counts */
async function pickBestPlatform(
  locationId: string,
  db: Pool
): Promise<"gbp" | "yandex_maps" | "trustpilot" | "g2"> {
  const loc = await db.query(
    "SELECT * FROM locations WHERE id = $1",
    [locationId]
  );
  if (!loc.rows.length) return "gbp";

  const l = loc.rows[0] as {
    country_code: string;
    gbp_location_name: string | null;
    yandex_business_id: string | null;
    trustpilot_business_unit: string | null;
    g2_product_id: string | null;
  };

  // RU-primary → Yandex; others → GBP; B2B hint via G2 if configured
  if (l.country_code === "RU" && l.yandex_business_id) return "yandex_maps";
  if (l.g2_product_id) return "g2";
  if (l.trustpilot_business_unit) return "trustpilot";
  return "gbp";
}

export function registerRequestRoutes(
  app: FastifyInstance,
  db: Pool,
  dispatchQueue: Queue
): void {
  // POST /requests/invite — send post-purchase review request
  app.post<{ Body: z.infer<typeof InviteSchema> }>("/requests/invite", async (req, reply) => {
    const parsed = InviteSchema.safeParse(req.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });

    const d = parsed.data;

    const targetPlatform = d.target_platform ?? await pickBestPlatform(d.location_id, db);

    const result = await db.query<{ id: string }>(
      `INSERT INTO invitations (location_id, customer_email, customer_phone, order_id, target_platform, channel)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [
        d.location_id,
        d.customer_email ?? null,
        d.customer_phone ?? null,
        d.order_id ?? null,
        targetPlatform,
        d.channel,
      ]
    );

    const invitationId = result.rows[0].id;
    const delayMs = d.delay_hours * 3_600_000;

    await dispatchQueue.add(
      "send-review-request",
      { invitationId },
      { delay: delayMs, attempts: 2, backoff: { type: "exponential", delay: 30_000 } }
    );

    logger.info({ invitationId, targetPlatform, delayHours: d.delay_hours }, "Review invitation enqueued");
    return reply.status(201).send({
      invitation_id: invitationId,
      target_platform: targetPlatform,
      send_after: new Date(Date.now() + delayMs).toISOString(),
    });
  });

  // GET /requests/invitations — list with status
  app.get<{ Querystring: { location_id?: string; status?: string; limit?: string; offset?: string } }>(
    "/requests/invitations",
    async (req, reply) => {
      const { location_id, status, limit = "50", offset = "0" } = req.query;
      const conds: string[] = [];
      const params: unknown[] = [];
      let p = 1;
      if (location_id) { conds.push(`location_id = $${p++}`); params.push(location_id); }
      if (status)      { conds.push(`status = $${p++}`);      params.push(status); }
      params.push(parseInt(limit, 10), parseInt(offset, 10));
      const where = conds.length ? `WHERE ${conds.join(" AND ")}` : "";
      const result = await db.query(
        `SELECT * FROM invitations ${where} ORDER BY created_at DESC LIMIT $${p++} OFFSET $${p}`,
        params
      );
      return reply.send({ data: result.rows, total: result.rowCount });
    }
  );
}
