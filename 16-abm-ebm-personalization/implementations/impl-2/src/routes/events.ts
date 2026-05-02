import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { track, identify } from "../clients/rudderstack.js";
import { logger } from "../lib/logger.js";

const TrackEventSchema = z.object({
  type: z.enum(["track", "identify", "page"]),
  userId: z.string().optional(),
  anonymousId: z.string().optional(),
  event: z.string().optional(),
  name: z.string().optional(),
  properties: z.record(z.unknown()).optional(),
  traits: z.record(z.unknown()).optional(),
  context: z
    .object({
      ip: z.string().optional(),
      userAgent: z.string().optional(),
      page: z.record(z.unknown()).optional(),
    })
    .optional(),
  /** DNT forwarded from browser */
  dnt: z.string().optional(),
  /** Opt-out flag from consent management platform */
  optOut: z.boolean().optional(),
}).refine((d) => d.userId || d.anonymousId, {
  message: "Either userId or anonymousId is required",
});

type TrackEventBody = z.infer<typeof TrackEventSchema>;

export async function eventRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /events
   * Forwards events to RudderStack data pipeline → warehouse.
   * Respects DNT and opt-out flags per GDPR / CCPA.
   */
  app.post<{ Body: TrackEventBody }>("/events", async (req, reply) => {
    const parsed = TrackEventSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const body = parsed.data;

    // Respect Do-Not-Track
    const dntHeader = req.headers["dnt"];
    if (
      body.dnt === "1" ||
      body.dnt === "true" ||
      dntHeader === "1" ||
      body.optOut
    ) {
      logger.debug({ type: body.type }, "[EVENTS] DNT/opt-out — event dropped");
      return reply.send({ accepted: false, reason: "opt_out" });
    }

    if (body.type === "identify") {
      if (!body.userId) {
        return reply.code(400).send({ error: "userId required for identify" });
      }
      identify({
        userId: body.userId,
        anonymousId: body.anonymousId,
        traits: body.traits,
        context: body.context,
      });
    } else if (body.type === "track" || body.type === "page") {
      const eventName = body.event ?? (body.type === "page" ? "Page Viewed" : "Unknown Event");
      track({
        userId: body.userId,
        anonymousId: body.anonymousId,
        event: eventName,
        properties: {
          ...body.properties,
          ...(body.name ? { page_name: body.name } : {}),
        },
        context: body.context,
      });
    }

    logger.debug({ type: body.type, event: body.event }, "[EVENTS] forwarded to RudderStack");
    return reply.send({ accepted: true });
  });
}
