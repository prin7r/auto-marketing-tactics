import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifyHelmet from "@fastify/helmet";
import IORedis from "ioredis";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";

// Routes
import { healthRoutes } from "./routes/health.js";
import { contactRoutes } from "./routes/contacts.js";
import { dealRoutes } from "./routes/deals.js";
import { syncRoutes } from "./routes/sync.js";
import { queryRoutes } from "./routes/queries.js";
import { dashboardRoutes } from "./routes/dashboards.js";

// Workers
import { startIngestWorker } from "./workers/crm-ingest.worker.js";
import { startLoaderWorker } from "./workers/snowflake-loader.worker.js";
import { startHightouchWorker } from "./workers/hightouch-trigger.worker.js";
import { startDbtOrchestratorWorker } from "./workers/dbt-orchestrator.worker.js";
import { startChurnWorker } from "./workers/churn-predictor.worker.js";

async function main() {
  // ── Redis ────────────────────────────────────────────────────────────────
  const redis = new IORedis(config.REDIS_URL, { maxRetriesPerRequest: null });

  // ── BullMQ Workers ───────────────────────────────────────────────────────
  startIngestWorker(redis);
  startLoaderWorker(redis);
  startHightouchWorker(redis);
  startDbtOrchestratorWorker(redis);
  startChurnWorker(redis);

  // ── Fastify ──────────────────────────────────────────────────────────────
  const app = Fastify({
    logger: logger as Parameters<typeof Fastify>[0]["logger"],
    trustProxy: true,
  });

  await app.register(fastifyHelmet);
  await app.register(fastifyCors, {
    origin: config.NODE_ENV === "production" ? false : true,
  });

  // Register routes
  await app.register(healthRoutes);
  await app.register(contactRoutes);
  await app.register(dealRoutes);
  await app.register(syncRoutes);
  await app.register(queryRoutes);
  await app.register(dashboardRoutes);

  // Webhook ingest endpoints (raw body forwarded to BullMQ)
  const { createIngestQueue } = await import("./workers/crm-ingest.worker.js");
  const ingestQueue = createIngestQueue(redis);

  app.post<{ Body: unknown[] }>("/webhooks/hubspot", async (req, reply) => {
    await ingestQueue.add("hubspot-webhook", {
      type: "hubspot-webhook",
      payload: req.body ?? [],
    });
    return reply.code(200).send({ ok: true });
  });

  app.post<{ Body: unknown }>("/webhooks/amocrm", async (req, reply) => {
    await ingestQueue.add("amocrm-webhook", {
      type: "amocrm-webhook",
      payload: req.body,
    });
    return reply.code(200).send({ ok: true });
  });

  app.post<{ Body: unknown }>("/webhooks/bitrix24", async (req, reply) => {
    await ingestQueue.add("bitrix24-webhook", {
      type: "bitrix24-webhook",
      payload: req.body,
    });
    return reply.code(200).send({ ok: true });
  });

  // ── Start ────────────────────────────────────────────────────────────────
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  logger.info({ port: config.PORT }, "Server listening");
}

main().catch((err) => {
  logger.fatal({ err }, "Fatal startup error");
  process.exit(1);
});
