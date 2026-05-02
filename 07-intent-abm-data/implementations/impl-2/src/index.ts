import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { pool, closePool } from "./db.js";
import { redis, closeRedis } from "./redis.js";
import { healthRoutes } from "./routes/health.js";
import { accountRoutes } from "./routes/accounts.js";
import { peopleRoutes } from "./routes/people.js";
import { intentRoutes } from "./routes/intent.js";
import { scoringRoutes } from "./routes/scoring.js";
import { identityRoutes } from "./routes/identity.js";
import { startCognismEnrichWorker } from "./workers/cognism-enrich.worker.js";
import { startBomboraSurgeWorker } from "./workers/bombora-surge.worker.js";
import { startSixsenseScoringWorker } from "./workers/sixsense-account-scoring.worker.js";
import { startApolloContactFinderWorker } from "./workers/apollo-contact-finder.worker.js";
import { startIcpScorerWorker } from "./workers/icp-scorer.worker.js";
import {
  enrichAccountQueue,
  bomboraSurgeQueue,
  sixsenseScoringQueue,
} from "./queues.js";

// ─── Fastify setup ────────────────────────────────────────────────────────────

const app = Fastify({
  loggerInstance: logger,
  trustProxy: true,
  requestIdHeader: "x-request-id",
});

await app.register(helmet, {
  contentSecurityPolicy: false, // API — no HTML served
});

await app.register(cors, {
  origin: config.NODE_ENV === "production" ? false : true,
});

await app.register(rateLimit, {
  max: 200,
  timeWindow: "1 minute",
  keyGenerator: (req) => req.headers["x-api-key"] as string ?? req.ip,
});

// ─── Routes ───────────────────────────────────────────────────────────────────

await app.register(healthRoutes);
await app.register(accountRoutes);
await app.register(peopleRoutes);
await app.register(intentRoutes);
await app.register(scoringRoutes);
await app.register(identityRoutes);

// ─── Error handler ────────────────────────────────────────────────────────────

app.setErrorHandler((error, req, reply) => {
  logger.error({ error: error.message, url: req.url }, "[APP] Unhandled error");
  reply.status(error.statusCode ?? 500).send({
    error: error.statusCode && error.statusCode < 500 ? error.message : "Internal server error",
  });
});

// ─── Workers ─────────────────────────────────────────────────────────────────

const workers = [
  startCognismEnrichWorker(),
  startBomboraSurgeWorker(),
  startSixsenseScoringWorker(),
  startApolloContactFinderWorker(),
  startIcpScorerWorker(),
];

// ─── Cron-based repeat jobs ───────────────────────────────────────────────────

await bomboraSurgeQueue.add("daily-surge", {}, {
  repeat: { pattern: config.BOMBORA_CRON },
  jobId: "bombora-daily-cron",
});

await sixsenseScoringQueue.add("daily-sync", {}, {
  repeat: { pattern: config.SIXSENSE_CRON },
  jobId: "sixsense-daily-cron",
});

logger.info({ bombora: config.BOMBORA_CRON, sixsense: config.SIXSENSE_CRON }, "[APP] Cron jobs scheduled");

// ─── Boot ─────────────────────────────────────────────────────────────────────

// Verify DB connection on startup
await pool.query("SELECT 1");
logger.info("[APP] Database connection verified");

// Verify Redis
await redis.ping();
logger.info("[APP] Redis connection verified");

await app.listen({ port: config.PORT, host: "0.0.0.0" });
logger.info({ port: config.PORT }, "[APP] Server started");

// ─── Graceful shutdown ────────────────────────────────────────────────────────

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "[APP] Graceful shutdown initiated");

  await Promise.allSettled([
    app.close(),
    ...workers.map((w) => w.close()),
    closePool(),
    closeRedis(),
  ]);

  logger.info("[APP] Shutdown complete");
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("uncaughtException", (err) => {
  logger.fatal({ error: err.message }, "[APP] Uncaught exception — shutting down");
  shutdown("uncaughtException");
});
