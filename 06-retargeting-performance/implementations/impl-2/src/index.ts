import Fastify from "fastify";
import sensible from "@fastify/sensible";
import { env } from "./config.js";
import { logger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { catalogRoutes } from "./routes/catalog.js";
import { eventsRoutes } from "./routes/events.js";
import { audiencesRoutes } from "./routes/audiences.js";
import { feedsRoutes } from "./routes/feeds.js";

async function bootstrap() {
  const app = Fastify({
    loggerInstance: logger,
    disableRequestLogging: env.NODE_ENV === "production",
  });

  await app.register(sensible);

  await app.register(healthRoutes);
  await app.register(catalogRoutes);
  await app.register(eventsRoutes);
  await app.register(audiencesRoutes);
  await app.register(feedsRoutes);

  // Admitad postback webhook (server-to-server, no auth — verified by HMAC)
  app.post<{
    Querystring: {
      click_id: string;
      order_id: string;
      amount: string;
      currency: string;
      status: string;
      signature: string;
    };
  }>("/webhooks/admitad-postback", async (req, reply) => {
    const { click_id, order_id, amount, currency, status, signature } = req.query;
    const { verifyPostbackSignature } = await import("./clients/admitad.js");
    const valid = verifyPostbackSignature({
      clickId: click_id,
      orderId: order_id,
      amount,
      currency,
      status: status as "pending" | "approved" | "declined",
      timestamp: Date.now(),
      signature,
    });
    if (!valid) {
      logger.warn({ click_id, order_id }, "[POSTBACK] invalid signature");
      return reply.status(403).send({ error: "Invalid signature" });
    }

    const { query } = await import("./lib/db.js");
    await query(
      `INSERT INTO cpa_postbacks (click_id, order_id, network, amount, status, flagged, received_at)
       VALUES ($1, $2, 'admitad', $3, $4, false, now())
       ON CONFLICT (click_id) DO UPDATE SET status=$4`,
      [click_id, order_id, parseFloat(amount), status]
    );

    logger.info({ click_id, order_id, status }, "[POSTBACK] admitad postback recorded");
    return reply.send({ ok: true });
  });

  try {
    await app.listen({ port: env.PORT, host: "0.0.0.0" });
    logger.info({ port: env.PORT }, "[SERVER] listening");
  } catch (err) {
    logger.fatal({ err }, "[SERVER] failed to start");
    process.exit(1);
  }

  process.on("SIGTERM", async () => {
    logger.info("[SERVER] SIGTERM, shutting down");
    await app.close();
    process.exit(0);
  });
}

bootstrap();
