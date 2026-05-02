import type { FastifyInstance } from "fastify";
import { getPool } from "../lib/db.js";
import IORedis from "ioredis";
import { config } from "../config.js";

export async function healthRoutes(app: FastifyInstance) {
  app.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    try {
      await getPool().query("SELECT 1");
      checks.postgres = "ok";
    } catch {
      checks.postgres = "error";
    }

    try {
      const redis = new IORedis(config.REDIS_URL, { lazyConnect: true, connectTimeout: 3000 });
      await redis.connect();
      await redis.ping();
      await redis.quit();
      checks.redis = "ok";
    } catch {
      checks.redis = "error";
    }

    const allOk = Object.values(checks).every((v) => v === "ok");

    return reply.code(allOk ? 200 : 503).send({
      status: allOk ? "ok" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    });
  });
}
