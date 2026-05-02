import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import type Redis from "ioredis";

export function registerHealthRoutes(app: FastifyInstance, db: Pool, redis: Redis): void {
  app.get("/health", async (_req, reply) => {
    const checks = { db: false, redis: false };

    try {
      await db.query("SELECT 1");
      checks.db = true;
    } catch { /* handled by status */ }

    try {
      await redis.ping();
      checks.redis = true;
    } catch { /* handled by status */ }

    const healthy = checks.db && checks.redis;
    return reply.status(healthy ? 200 : 503).send({
      status: healthy ? "ok" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    });
  });
}
