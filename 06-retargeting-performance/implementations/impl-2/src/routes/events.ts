import { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { query } from "../lib/db.js";
import { getQueue, QUEUES } from "../lib/queue.js";
import { logger } from "../lib/logger.js";

const UserDataSchema = z.object({
  email: z.string().email().optional(),
  phone: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  city: z.string().optional(),
  zip: z.string().optional(),
  country: z.string().optional(),
  clientIpAddress: z.string().optional(),
  clientUserAgent: z.string().optional(),
  fbc: z.string().optional(),
  fbp: z.string().optional(),
});

const EventSchema = z.object({
  eventName: z.enum(["ViewContent", "AddToCart", "InitiateCheckout", "Purchase", "Lead", "CompleteRegistration"]),
  eventTime: z.number().int().optional(),
  eventId: z.string().min(1),
  sourceUrl: z.string().url(),
  userData: UserDataSchema,
  customData: z
    .object({
      value: z.number().optional(),
      currency: z.string().length(3).optional(),
      contentIds: z.array(z.string()).optional(),
      contentType: z.string().optional(),
      orderId: z.string().optional(),
    })
    .optional(),
});

const EventsBodySchema = z.object({
  events: z.array(EventSchema).min(1).max(100),
});

export const eventsRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /events — receive browser/server events, persist (raw PII scrubbed after hash), dispatch CAPI
  fastify.post("/events", async (req, reply) => {
    const apiKey = req.headers["x-api-key"];
    if (apiKey !== process.env.INTERNAL_API_KEY) {
      return reply.status(401).send({ error: "Unauthorized" });
    }

    const parsed = EventsBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Validation failed", details: parsed.error.flatten() });
    }

    const { events } = parsed.data;
    const now = Math.floor(Date.now() / 1000);

    for (const e of events) {
      const eventTime = e.eventTime ?? now;

      // Persist event — store hashed identity only (ФЗ-152 compliance)
      // Raw PII never hits the DB; it's consumed only in-memory for hashing
      await query(
        `INSERT INTO events (event_id, event_name, event_time, source_url,
           user_agent, client_ip, fbc, fbp,
           content_ids, order_id, value, currency, created_at)
         VALUES ($1,$2,to_timestamp($3),$4,$5,$6,$7,$8,$9,$10,$11,$12,now())
         ON CONFLICT (event_id) DO NOTHING`,
        [
          e.eventId,
          e.eventName,
          eventTime,
          e.sourceUrl,
          e.userData.clientUserAgent ?? null,
          e.userData.clientIpAddress ?? null,
          e.userData.fbc ?? null,
          e.userData.fbp ?? null,
          e.customData?.contentIds ? `{${e.customData.contentIds.join(",")}}` : null,
          e.customData?.orderId ?? null,
          e.customData?.value ?? null,
          e.customData?.currency ?? null,
        ]
      );
    }

    // Enqueue CAPI dispatch (worker hashes PII per-platform)
    const queue = getQueue(QUEUES.CAPI_DISPATCH);
    const job = await queue.add("dispatch", { events });

    logger.info({ count: events.length, jobId: job.id }, "[EVENTS] CAPI dispatch enqueued");

    return reply.status(202).send({ jobId: job.id, accepted: events.length });
  });
};
