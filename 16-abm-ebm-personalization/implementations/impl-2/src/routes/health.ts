import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import type { Redis } from "ioredis";

export async function healthRoutes(
  app: FastifyInstance,
  opts: { db: Pool; redis: Redis }
): Promise<void> {
  app.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "fail"> = {
      server: "ok",
      db: "fail",
      redis: "fail",
    };

    try {
      await opts.db.query("SELECT 1");
      checks.db = "ok";
    } catch {
      // db check failed
    }

    try {
      await opts.redis.ping();
      checks.redis = "ok";
    } catch {
      // redis check failed
    }

    const allOk = Object.values(checks).every((v) => v === "ok");
    reply.code(allOk ? 200 : 503).send({
      status: allOk ? "healthy" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    });
  });
}
