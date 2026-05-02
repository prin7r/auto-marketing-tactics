import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { Pool } from "pg";
import Redis from "ioredis";
import { getConfig } from "./config.js";
import { logger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { partnersRoutes } from "./routes/partners.js";
import { linksRoutes } from "./routes/links.js";
import { conversionsRoutes } from "./routes/conversions.js";
import { commissionsRoutes } from "./routes/commissions.js";
import { taxRoutes } from "./routes/tax.js";

async function buildApp() {
  const config = getConfig();

  const db = new Pool({
    connectionString: config.DATABASE_URL,
    max: 20,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  const redis = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableReadyCheck: true,
  });

  const app = Fastify({
    logger: false, // using pino directly
    trustProxy: true,
  });

  // ── Plugins ──────────────────────────────────────────────────────────────────
  await app.register(helmet, { crossOriginResourcePolicy: { policy: "cross-origin" } });
  await app.register(cors, { origin: true, credentials: true });
  await app.register(rateLimit, {
    global: true,
    max: 500,
    timeWindow: "1 minute",
    redis,
  });

  // ── Error handler ─────────────────────────────────────────────────────────────
  app.setErrorHandler((err, req, reply) => {
    logger.error({ err, url: req.url, method: req.method }, "[APP] unhandled error");
    if (err.statusCode) {
      return reply.code(err.statusCode).send({ error: err.message });
    }
    return reply.code(500).send({ error: "Internal server error" });
  });

  // ── Routes ────────────────────────────────────────────────────────────────────
  await app.register((fastify, _, done) => {
    healthRoutes(fastify, { db, redis });
    done();
  });

  await app.register(
    (fastify, _, done) => {
      partnersRoutes(fastify, { db });
      linksRoutes(fastify, { db, redis });
      conversionsRoutes(fastify, { db, redis });
      commissionsRoutes(fastify, { db, redis });
      taxRoutes(fastify, { db });
      done();
    },
    { prefix: "/api/v1" }
  );

  // Note: /l/:code redirect is served under /api/v1/l/:code by linksRoutes above.
  // SHORT_LINK_DOMAIN should be set to the server URL (or CDN) so the full path resolves.
  // If a bare-domain short-link service (no /api/v1 prefix) is needed, configure
  // a reverse-proxy rewrite: /l/* → /api/v1/l/*

  return { app, db, redis };
}

async function main() {
  const config = getConfig();
  const { app, db, redis } = await buildApp();

  await app.listen({ port: config.PORT, host: config.HOST });
  logger.info({ port: config.PORT }, "[APP] server started");

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "[APP] shutting down");
    await app.close();
    await db.end();
    redis.disconnect();
    process.exit(0);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  logger.fatal({ err }, "[APP] fatal startup error");
  process.exit(1);
});
