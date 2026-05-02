import type { FastifyInstance } from "fastify";
import { getDb } from "../db.js";
import { getRedis } from "../redis.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    // DB ping
    try {
      await getDb().query("SELECT 1");
      checks.postgres = "ok";
    } catch {
      checks.postgres = "error";
    }

    // Redis ping
    try {
      await getRedis().ping();
      checks.redis = "ok";
    } catch {
      checks.redis = "error";
    }

    const allOk = Object.values(checks).every((v) => v === "ok");
    return reply.status(allOk ? 200 : 503).send({
      status: allOk ? "ok" : "degraded",
      checks,
      ts: new Date().toISOString(),
    });
  });

  app.get("/health/ready", async (_req, reply) => {
    return reply.status(200).send({ status: "ready" });
  });
}
