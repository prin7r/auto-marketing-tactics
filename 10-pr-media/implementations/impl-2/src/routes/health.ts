import { FastifyInstance } from "fastify";
import { Pool } from "pg";
import Redis from "ioredis";

export async function healthRoutes(
  app: FastifyInstance,
  opts: { db: Pool; redis: Redis }
): Promise<void> {
  app.get("/health", async (_req, reply) => {
    const checks: Record<string, { ok: boolean; latencyMs?: number; error?: string }> = {};

    // DB check
    const dbStart = Date.now();
    try {
      await opts.db.query("SELECT 1");
      checks["db"] = { ok: true, latencyMs: Date.now() - dbStart };
    } catch (err) {
      checks["db"] = { ok: false, error: String(err) };
    }

    // Redis check
    const redisStart = Date.now();
    try {
      await opts.redis.ping();
      checks["redis"] = { ok: true, latencyMs: Date.now() - redisStart };
    } catch (err) {
      checks["redis"] = { ok: false, error: String(err) };
    }

    const allOk = Object.values(checks).every((c) => c.ok);

    return reply
      .status(allOk ? 200 : 503)
      .send({
        status: allOk ? "ok" : "degraded",
        timestamp: new Date().toISOString(),
        checks,
      });
  });

  app.get("/ready", async (_req, reply) => {
    return reply.status(200).send({ ready: true });
  });
}
