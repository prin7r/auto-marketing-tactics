import Fastify from "fastify";
import fastifyCors from "@fastify/cors";
import fastifyHelmet from "@fastify/helmet";
import fastifyRateLimit from "@fastify/rate-limit";
import { Pool } from "pg";
import { Redis } from "ioredis";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { initStatsig, shutdownStatsig } from "./clients/statsig.js";
import { healthRoutes } from "./routes/health.js";
import { experimentRoutes } from "./routes/experiments.js";
import { flagRoutes } from "./routes/flags.js";
import { personalizationRoutes } from "./routes/personalization.js";
import { accountRoutes } from "./routes/accounts.js";
import { eventRoutes } from "./routes/events.js";
import { segmentRoutes } from "./routes/segments.js";
import {
  createIdentityQueue,
} from "./workers/identity-resolver.worker.js";

async function bootstrap(): Promise<void> {
  const db = new Pool({
    connectionString: config.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  const redis = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
  });

  await redis.connect();
  logger.info("[BOOT] Redis connected");

  // Verify DB connection
  await db.query("SELECT 1");
  logger.info("[BOOT] PostgreSQL connected");

  // Initialize Statsig SDK
  await initStatsig();

  // BullMQ queues
  const identityQueue = createIdentityQueue(redis);

  const app = Fastify({
    logger: false, // using pino directly
    trustProxy: true,
  });

  // Plugins
  await app.register(fastifyHelmet, {
    contentSecurityPolicy: false, // API — no HTML content
  });
  await app.register(fastifyCors, {
    origin: config.NODE_ENV === "production" ? false : true,
  });
  await app.register(fastifyRateLimit, {
    global: true,
    max: 300,
    timeWindow: "1 minute",
    redis,
  });

  // Request logging middleware
  app.addHook("onRequest", async (req) => {
    logger.debug({ method: req.method, url: req.url }, "[HTTP] incoming request");
  });

  // Routes
  await app.register(healthRoutes, { db, redis });
  await app.register(experimentRoutes, { db });
  await app.register(flagRoutes, { db });
  await app.register(personalizationRoutes, { db });
  await app.register(accountRoutes, { db, identityQueue });
  await app.register(eventRoutes);
  await app.register(segmentRoutes, { db });

  // Graceful shutdown
  const shutdown = async (signal: string): Promise<void> => {
    logger.info({ signal }, "[SHUTDOWN] shutting down");
    await app.close();
    await shutdownStatsig();
    await db.end();
    await redis.quit();
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  await app.listen({ port: config.APP_PORT, host: config.APP_HOST });
  logger.info({ port: config.APP_PORT }, "[BOOT] server listening");
}

bootstrap().catch((err) => {
  logger.error(err, "[BOOT] fatal startup error");
  process.exit(1);
});
