import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { config } from "./config.js";
import { logger } from "./lib/logger.js";
import { healthRoutes } from "./routes/health.js";
import { auditRoutes } from "./routes/audit.js";
import { keywordsRoutes } from "./routes/keywords.js";
import { contentRoutes } from "./routes/content.js";
import { rankingsRoutes } from "./routes/rankings.js";
import { closePool } from "./lib/db.js";
import { closeRedis } from "./lib/redis.js";

const fastify = Fastify({
  logger: false, // using pino directly
  trustProxy: true,
});

// Plugins
await fastify.register(helmet, { global: true });
await fastify.register(cors, {
  origin: config.NODE_ENV === "production" ? false : true,
});

// Routes
await fastify.register(healthRoutes);
await fastify.register(auditRoutes);
await fastify.register(keywordsRoutes);
await fastify.register(contentRoutes);
await fastify.register(rankingsRoutes);

// Error handler
fastify.setErrorHandler((err, _req, reply) => {
  logger.error({ err }, "[API] Unhandled error");
  reply.code(err.statusCode ?? 500).send({
    error: config.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

// Graceful shutdown
async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "[APP] Shutting down");
  await fastify.close();
  await closePool();
  await closeRedis();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Start
try {
  await fastify.listen({ port: config.PORT, host: "0.0.0.0" });
  logger.info({ port: config.PORT }, "[APP] Server started");
} catch (err) {
  logger.fatal({ err }, "[APP] Failed to start server");
  process.exit(1);
}
