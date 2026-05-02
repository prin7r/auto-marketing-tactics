import { FastifyInstance } from "fastify";
import { Pool } from "pg";
import Redis from "ioredis";

export async function healthRoutes(
  app: FastifyInstance,
  deps: { db: Pool; redis: Redis }
): Promise<void> {
  app.get("/health", async (_, reply) => {
    let dbOk = false;
    let redisOk = false;

    try {
      await deps.db.query("SELECT 1");
      dbOk = true;
    } catch {
      // intentional
    }

    try {
      await deps.redis.ping();
      redisOk = true;
    } catch {
      // intentional
    }

    const status = dbOk && redisOk ? 200 : 503;
    return reply.code(status).send({
      status: status === 200 ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      checks: { database: dbOk, redis: redisOk },
    });
  });

  app.get("/health/ready", async (_, reply) => {
    return reply.send({ ready: true });
  });
}
