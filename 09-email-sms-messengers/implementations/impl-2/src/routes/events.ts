/**
 * POST /events — track behavioral events across providers
 * Routes to Customer.io (GLOBAL) or Mindbox (RU) based on subscriber geo_market
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { customerIo } from "../clients/customer-io.js";
import { mindbox } from "../clients/mindbox.js";
import { logger } from "../lib/logger.js";

const EventSchema = z.object({
  subscriber_id: z.string().min(1),
  event: z.string().min(1),
  data: z.record(z.unknown()).optional(),
  timestamp: z.string().datetime().optional(),
});

export async function eventsRoutes(app: FastifyInstance): Promise<void> {
  app.post<{ Body: unknown }>("/events", async (req, reply) => {
    const parsed = EventSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Invalid payload", details: parsed.error.flatten() });
    }

    const { subscriber_id, event, data } = parsed.data;

    // Look up subscriber geo_market from DB
    const row = await pool.query<{ geo_market: string }>(
      "SELECT geo_market FROM subscribers WHERE external_id = $1",
      [subscriber_id]
    );

    if (row.rowCount === 0) {
      return reply.code(404).send({ error: "Subscriber not found" });
    }

    const geoMarket = row.rows[0].geo_market;

    // Persist event locally
    await pool.query(
      `INSERT INTO events (subscriber_id, event_name, event_data, created_at)
       VALUES ($1, $2, $3, NOW())`,
      [subscriber_id, event, JSON.stringify(data ?? {})]
    );

    // Fan-out to provider
    if (geoMarket === "GLOBAL") {
      await customerIo.track_event({
        customerId: subscriber_id,
        name: event,
        data: data as Record<string, unknown> | undefined,
      });
    } else {
      // Mindbox uses operation names — map common events to operations
      const operation = eventToMindboxOperation(event);
      await mindbox.trackEvent(subscriber_id, operation, { event, data: data ?? {} });
    }

    logger.info({ subscriber_id, event, geoMarket }, "event:tracked");
    return reply.code(200).send({ ok: true });
  });
}

function eventToMindboxOperation(event: string): string {
  const map: Record<string, string> = {
    "cart.viewed": "Website.ViewedCart",
    "cart.abandoned": "Website.AbandonedCart",
    "order.completed": "Website.CompletedOrder",
    "product.viewed": "Website.ViewedProduct",
  };
  return map[event] ?? "Website.CustomEvent";
}
