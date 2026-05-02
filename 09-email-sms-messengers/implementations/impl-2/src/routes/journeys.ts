/**
 * POST /journeys/trigger — triggers a Customer.io Journey (campaign) for a subscriber
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { customerIo } from "../clients/customer-io.js";
import { logger } from "../lib/logger.js";

const JourneyTriggerSchema = z.object({
  subscriber_id: z.string().min(1),
  campaign_id: z.string().min(1),
  data: z.record(z.unknown()).optional(),
});

export async function journeysRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: unknown }>("/journeys/trigger", async (req, reply) => {
    const parsed = JourneyTriggerSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid payload", details: parsed.error.flatten() });
    }

    const { subscriber_id, campaign_id, data } = parsed.data;

    // Verify subscriber exists and is on GLOBAL track
    const row = await pool.query<{ geo_market: string; unsubscribed_at: Date | null }>(
      "SELECT geo_market, unsubscribed_at FROM subscribers WHERE external_id = $1",
      [subscriber_id]
    );

    if (row.rowCount === 0) {
      return reply.code(404).send({ error: "Subscriber not found" });
    }

    if (row.rows[0].unsubscribed_at) {
      return reply.code(409).send({ error: "Subscriber is unsubscribed" });
    }

    if (row.rows[0].geo_market !== "GLOBAL") {
      return reply.code(422).send({
        error: "Journey trigger only available for GLOBAL geo_market. Use RU-track orchestration for RU subscribers.",
      });
    }

    await customerIo.triggerJourney({
      customerId: subscriber_id,
      campaignId: campaign_id,
      data: data as Record<string, unknown> | undefined,
    });

    logger.info({ subscriber_id, campaign_id }, "journey:triggered");
    return reply.code(202).send({ ok: true, subscriber_id, campaign_id });
  });
}
