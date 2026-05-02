import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { Pool } from "pg";
import Redis from "ioredis";
import { Queue } from "bullmq";

import { config } from "./config.js";
import { logger } from "./lib/logger.js";

import { registerHealthRoutes } from "./routes/health.js";
import { registerLocationRoutes } from "./routes/locations.js";
import { registerReviewRoutes } from "./routes/reviews.js";
import { registerReplyRoutes } from "./routes/replies.js";
import { registerRequestRoutes } from "./routes/requests.js";
import { registerAlertRoutes } from "./routes/alerts.js";
import { registerCaseStudyRoutes } from "./routes/case-studies.js";

import { startReviewIngestWorker, scheduleIngestJobs } from "./workers/review-ingest.worker.js";
import { startReplyDrafterWorker } from "./workers/reply-drafter.worker.js";
import { startReplyPublisherWorker } from "./workers/reply-publisher.worker.js";
import { startRequestDispatcherWorker } from "./workers/request-dispatcher.worker.js";
import { startAlertTriggerWorker } from "./workers/alert-trigger.worker.js";

async function main() {
  // ── Database ──────────────────────────────────────────────────
  const db = new Pool({ connectionString: config.DATABASE_URL });
  await db.query("SELECT 1"); // Verify connectivity
  logger.info("PostgreSQL connected");

  // ── Redis ─────────────────────────────────────────────────────
  const redis = new Redis(config.REDIS_URL, { maxRetriesPerRequest: null });
  redis.on("error", (err) => logger.error({ err }, "Redis error"));
  logger.info("Redis connected");

  // ── BullMQ Queues ─────────────────────────────────────────────
  const ingestQueue = new Queue("review-ingest", { connection: redis });
  const draftQueue  = new Queue("reply-drafter", { connection: redis });
  const publishQueue = new Queue("reply-publisher", { connection: redis });
  const dispatchQueue = new Queue("request-dispatcher", { connection: redis });
  const alertQueue  = new Queue("alert-trigger", { connection: redis });

  // ── Workers ───────────────────────────────────────────────────
  startReviewIngestWorker(db, redis, alertQueue);
  startReplyDrafterWorker(db, redis, publishQueue);
  startReplyPublisherWorker(db, redis);
  startRequestDispatcherWorker(db, redis);
  startAlertTriggerWorker(db, redis);

  // Schedule hourly ingest for all active locations
  await scheduleIngestJobs(db, ingestQueue);

  // ── ФЗ-152 PII cleanup scheduler (daily) ─────────────────────
  await ingestQueue.add(
    "pii-cleanup",
    {},
    {
      repeat: { cron: "0 3 * * *" }, // 03:00 daily
      jobId: "pii-cleanup-daily",
    }
  );

  // ── Fastify HTTP ──────────────────────────────────────────────
  const app = Fastify({ logger: false });
  await app.register(cors, { origin: true });
  await app.register(helmet, { contentSecurityPolicy: false });

  // Error handler
  app.setErrorHandler((err, _req, reply) => {
    logger.error({ err }, "Unhandled route error");
    return reply.status(500).send({ error: "Internal server error" });
  });

  // Routes
  registerHealthRoutes(app, db, redis);
  registerLocationRoutes(app, db);
  registerReviewRoutes(app, db);
  registerReplyRoutes(app, db, publishQueue);
  registerRequestRoutes(app, db, dispatchQueue);
  registerAlertRoutes(app, db);
  registerCaseStudyRoutes(app, db);

  // Start
  await app.listen({ port: config.PORT, host: "0.0.0.0" });
  logger.info({ port: config.PORT }, "Reputation Hub API started");

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info({ signal }, "Shutting down...");
    await app.close();
    await db.end();
    redis.disconnect();
    process.exit(0);
  };
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT",  () => shutdown("SIGINT"));
}

main().catch((err) => {
  console.error("Fatal startup error:", err);
  process.exit(1);
});
