/**
 * Fastify bootstrap — analytics-tracking impl-2 main entry point.
 *
 * Starts:
 *   - HTTP server (Fastify v5) on PORT
 *   - BullMQ workers for GA4, Metrica, and unified rollup
 *   - Graceful shutdown on SIGTERM / SIGINT
 */

import Fastify from "fastify";
import cors from "@fastify/cors";
import { Pool } from "pg";
import IORedis from "ioredis";
import { cfg } from "./config.js";
import { createLogger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { eventsRoutes } from "./routes/events.js";
import { reportsRoutes } from "./routes/reports.js";
import { startGA4IngestWorker } from "./workers/ga4-ingest.worker.js";
import { startMetricaLogsWorker } from "./workers/metrica-logs.worker.js";
import { startUnifiedRollupWorker } from "./workers/unified-rollup.worker.js";
import type { Worker } from "bullmq";

const log = createLogger("app");

async function main(): Promise<void> {
  // ── Infrastructure clients ──────────────────────────────────────────────────
  const db = new Pool({
    connectionString: cfg.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  const redis = new IORedis(cfg.REDIS_URL, {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });

  db.on("error", (err) => log.error({ err }, "[APP] Postgres pool error"));
  redis.on("error", (err) => log.error({ err }, "[APP] Redis error"));

  // ── Test DB connectivity ────────────────────────────────────────────────────
  try {
    const client = await db.connect();
    await client.query("SELECT 1");
    client.release();
    log.info("[APP] PostgreSQL connected");
  } catch (err) {
    log.warn({ err }, "[APP] PostgreSQL not reachable on startup (will retry on requests)");
  }

  // ── Fastify setup ───────────────────────────────────────────────────────────
  const app = Fastify({
    logger: false, // We use pino directly
    trustProxy: true,
  });

  await app.register(cors, {
    origin: cfg.NODE_ENV === "production" ? false : true,
  });

  // Routes
  await app.register(healthRoutes, { db, redis });
  await app.register(eventsRoutes, {
    db,
    redis,
    yandexCounterId: cfg.YANDEX_COUNTER_ID,
  });
  await app.register(reportsRoutes, { db });

  // 404 handler
  app.setNotFoundHandler((_req, reply) => {
    reply.status(404).send({ error: "Not found" });
  });

  // Error handler
  app.setErrorHandler((err, _req, reply) => {
    log.error({ err }, "[APP] Unhandled route error");
    reply.status(500).send({ error: "Internal server error" });
  });

  // ── BullMQ Workers ──────────────────────────────────────────────────────────
  const workers: Worker[] = [
    startGA4IngestWorker(db, redis),
    startMetricaLogsWorker(db, redis),
    startUnifiedRollupWorker(db, redis),
  ];
  log.info("[APP] BullMQ workers started (%d)", workers.length);

  // ── Start server ────────────────────────────────────────────────────────────
  await app.listen({ port: cfg.PORT, host: "0.0.0.0" });
  log.info("[APP] Server listening on port %d", cfg.PORT);

  // ── Graceful shutdown ───────────────────────────────────────────────────────
  async function shutdown(signal: string): Promise<void> {
    log.info("[APP] Received %s, shutting down gracefully...", signal);

    await app.close();
    log.info("[APP] HTTP server closed");

    await Promise.all(workers.map((w) => w.close()));
    log.info("[APP] Workers closed");

    await redis.quit();
    await db.end();
    log.info("[APP] Connections closed");

    process.exit(0);
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err: Error) => {
  console.error("[APP] Fatal startup error:", err);
  process.exit(1);
});
