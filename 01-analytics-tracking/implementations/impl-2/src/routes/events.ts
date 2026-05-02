/**
 * POST /events — server-side event ingestion endpoint.
 *
 * Accepts events from sGTM, backend services, or any HTTP client.
 * Fans out to:
 *   - GA4 Measurement Protocol (if credentials configured)
 *   - Яндекс.Метрика Hits API (counter pixel endpoint)
 *   - PostgreSQL `events` table (always)
 *   - Redis dedup set (1h TTL, prevents double-counting)
 */

import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import type Redis from "ioredis";
import { sendMeasurementProtocolEvent } from "../clients/ga4.js";
import { createLogger } from "../lib/logger.js";

const log = createLogger("events-route");

const EventSchema = z.object({
  /** Stable anonymous client identifier (cookie or device ID) */
  client_id: z.string().min(1).max(256),
  /** GA4 / Metrica event name, snake_case */
  event_name: z.string().min(1).max(128).regex(/^[a-z_][a-z0-9_]*$/),
  /** Arbitrary event parameters */
  params: z.record(z.unknown()).default({}),
  /** Optional: market the event originated from — used for routing */
  market: z.enum(["ru", "global", "unknown"]).default("unknown"),
  /** Optional: session identifier */
  session_id: z.string().optional(),
  /** Optional: page URL */
  url: z.string().url().optional(),
  /** Optional: timestamp override (ISO 8601); defaults to server time */
  timestamp: z.string().datetime().optional(),
});

type EventBody = z.infer<typeof EventSchema>;

const DEDUP_TTL_SECONDS = 3600; // 1 hour

async function isDuplicate(
  redis: Redis,
  clientId: string,
  eventName: string,
  timestamp: string
): Promise<boolean> {
  const key = `dedup:${clientId}:${eventName}:${timestamp.slice(0, 16)}`; // minute-level granularity
  const result = await redis.set(key, "1", "EX", DEDUP_TTL_SECONDS, "NX");
  return result === null; // null means key already existed → duplicate
}

async function storeEvent(
  db: Pool,
  body: EventBody,
  serverTs: string
): Promise<void> {
  await db.query(
    `INSERT INTO events
       (client_id, event_name, params, market, session_id, url, event_time, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
     ON CONFLICT DO NOTHING`,
    [
      body.client_id,
      body.event_name,
      JSON.stringify(body.params),
      body.market,
      body.session_id ?? null,
      body.url ?? null,
      body.timestamp ?? serverTs,
    ]
  );
}

async function forwardToMetrica(
  clientId: string,
  eventName: string,
  counterId: string
): Promise<void> {
  // Yandex Metrica Hits API — goal reach via server-side pixel
  const { default: axios } = await import("axios");
  const url = `https://mc.yandex.ru/watch/${counterId}`;
  await axios
    .get(url, {
      params: {
        "browser-info": `ar:1;et:reachGoal;gt:${eventName}`,
        wmode: "2",
        "client-id": clientId,
      },
      timeout: 3_000,
    })
    .catch((err: Error) => {
      log.warn(
        { err: err.message, eventName },
        "[EVENTS_ROUTE] Metrica pixel forward failed (non-fatal)"
      );
    });
}

export async function eventsRoutes(
  app: FastifyInstance,
  opts: { db: Pool; redis: Redis; yandexCounterId: string }
): Promise<void> {
  app.post(
    "/events",
    async (req: FastifyRequest, reply: FastifyReply) => {
      const parsed = EventSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: "Validation failed",
          issues: parsed.error.issues,
        });
      }

      const body = parsed.data;
      const serverTs = new Date().toISOString();

      // Dedup check (best-effort — don't fail on Redis errors)
      let duplicate = false;
      try {
        duplicate = await isDuplicate(
          opts.redis,
          body.client_id,
          body.event_name,
          body.timestamp ?? serverTs
        );
      } catch (err) {
        log.warn({ err }, "[EVENTS_ROUTE] Redis dedup check failed, proceeding");
      }

      if (duplicate) {
        log.debug(
          { clientId: body.client_id, eventName: body.event_name },
          "[EVENTS_ROUTE] Duplicate event dropped"
        );
        return reply.status(202).send({ status: "duplicate_dropped" });
      }

      // Store in DB
      try {
        await storeEvent(opts.db, body, serverTs);
      } catch (err) {
        log.error({ err }, "[EVENTS_ROUTE] DB insert failed");
        return reply.status(500).send({ error: "Storage failure" });
      }

      // Fan out (fire-and-forget to avoid blocking response)
      const fanOuts: Promise<unknown>[] = [];

      if (body.market !== "ru") {
        fanOuts.push(
          sendMeasurementProtocolEvent(
            body.client_id,
            body.event_name,
            body.params as Record<string, unknown>
          )
        );
      }

      if (body.market !== "global") {
        fanOuts.push(
          forwardToMetrica(
            body.client_id,
            body.event_name,
            opts.yandexCounterId
          )
        );
      }

      // Non-blocking fan-out
      Promise.allSettled(fanOuts).then((results) => {
        for (const r of results) {
          if (r.status === "rejected") {
            log.warn({ reason: r.reason }, "[EVENTS_ROUTE] Fan-out error");
          }
        }
      });

      return reply.status(202).send({ status: "accepted" });
    }
  );
}
