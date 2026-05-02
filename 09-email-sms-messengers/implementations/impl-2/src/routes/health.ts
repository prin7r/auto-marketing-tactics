import type { FastifyInstance } from "fastify";
import { pool } from "../db.js";
import Redis from "ioredis";
import { env } from "../config.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  const redis = new Redis(env.REDIS_URL, { lazyConnect: true });

  app.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    try {
      await pool.query("SELECT 1");
      checks.postgres = "ok";
    } catch {
      checks.postgres = "error";
    }

    try {
      await redis.ping();
      checks.redis = "ok";
    } catch {
      checks.redis = "error";
    }

    const allOk = Object.values(checks).every((v) => v === "ok");
    return reply.code(allOk ? 200 : 503).send({
      status: allOk ? "ok" : "degraded",
      checks,
      ts: new Date().toISOString(),
    });
  });
}
