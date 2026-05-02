/**
 * GET  /unsubscribe?token=...  — CAN-SPAM / GDPR / ФЗ-152 one-click unsubscribe
 * POST /unsubscribe             — RFC 8058 List-Unsubscribe-Post (Gmail one-click)
 *
 * Token is HMAC-signed (no DB lookup needed for verification).
 * Marks subscriber in DB and syncs unsubscribe to each provider.
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { customerIo } from "../clients/customer-io.js";
import { unisender } from "../clients/unisender.js";
import { mindbox, type MindboxSubscription } from "../clients/mindbox.js";
import { verifyUnsubscribeToken } from "../lib/unsubscribe-token.js";
import { logger } from "../lib/logger.js";

const UnsubPostSchema = z.object({
  "List-Unsubscribe": z.literal("One-Click"),
});

async function processUnsubscribe(token: string, ip: string): Promise<{ ok: boolean; error?: string }> {
  const payload = verifyUnsubscribeToken(token);
  if (!payload) {
    return { ok: false, error: "Invalid or tampered token" };
  }

  const { subscriberId, channel } = payload;

  const row = await pool.query<{ external_id: string; email: string | null; geo_market: string }>(
    "SELECT external_id, email, geo_market FROM subscribers WHERE external_id = $1",
    [subscriberId]
  );

  if (row.rowCount === 0) {
    return { ok: false, error: "Subscriber not found" };
  }

  const sub = row.rows[0];

  // Mark in DB
  await pool.query(
    `INSERT INTO unsubscribes (subscriber_id, channel, unsubscribed_at, ip, created_at)
     VALUES ($1, $2, NOW(), $3, NOW())
     ON CONFLICT (subscriber_id, channel) DO NOTHING`,
    [subscriberId, channel, ip]
  );

  await pool.query(
    "UPDATE subscribers SET unsubscribed_at = NOW() WHERE external_id = $1 AND unsubscribed_at IS NULL",
    [subscriberId]
  );

  // Sync to ESPs
  const tasks: Promise<unknown>[] = [];

  if (sub.geo_market === "GLOBAL" && sub.email) {
    // Customer.io: delete or suppress
    tasks.push(customerIo.deleteCustomer(subscriberId));
  }

  if (sub.geo_market === "RU") {
    if (sub.email) tasks.push(unisender.unsubscribe(sub.email));

    const subs: MindboxSubscription[] = [
      { pointOfContact: "Email", isSubscribed: false },
      { pointOfContact: "Sms", isSubscribed: false },
    ];
    tasks.push(mindbox.setSubscription(subscriberId, subs));
  }

  await Promise.allSettled(tasks);

  logger.info({ subscriberId, channel, geoMarket: sub.geo_market, ip }, "unsubscribe:processed");
  return { ok: true };
}

export async function unsubscribeRoutes(app: FastifyInstance): Promise<void> {
  // GET: browser-based one-click (redirect to confirmation page)
  app.get<{ Querystring: { token?: string } }>("/unsubscribe", async (req, reply) => {
    const { token } = req.query;
    if (!token) {
      return reply.code(400).send("Missing token");
    }

    const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "unknown");
    const result = await processUnsubscribe(token, ip);

    if (!result.ok) {
      return reply.code(400).send(result.error ?? "Invalid request");
    }

    // Redirect to a confirmation page (or return HTML)
    return reply
      .code(200)
      .type("text/html")
      .send("<html><body><h1>Вы успешно отписаны. You have been unsubscribed.</h1></body></html>");
  });

  // POST: RFC 8058 List-Unsubscribe-Post (Gmail native button)
  app.post<{ Querystring: { token?: string }; Body: unknown }>("/unsubscribe", async (req, reply) => {
    const { token } = req.query;
    if (!token) return reply.code(400).send("Missing token");

    // Validate body contains List-Unsubscribe=One-Click per RFC 8058
    const bodyParsed = UnsubPostSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      return reply.code(400).send("Invalid List-Unsubscribe-Post body");
    }

    const ip = String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress ?? "unknown");
    const result = await processUnsubscribe(token, ip);

    return reply.code(result.ok ? 200 : 400).send(result);
  });
}
