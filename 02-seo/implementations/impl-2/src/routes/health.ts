import type { FastifyPluginAsync } from "fastify";
import { getPool } from "../lib/db.js";
import { getRedis } from "../lib/redis.js";
import { logger } from "../lib/logger.js";

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    try {
      await getPool().query("SELECT 1");
      checks["postgres"] = "ok";
    } catch (err) {
      logger.error({ err }, "[HEALTH] Postgres check failed");
      checks["postgres"] = "error";
    }

    try {
      await getRedis().ping();
      checks["redis"] = "ok";
    } catch (err) {
      logger.error({ err }, "[HEALTH] Redis check failed");
      checks["redis"] = "error";
    }

    const allOk = Object.values(checks).every((v) => v === "ok");

    return reply.code(allOk ? 200 : 503).send({
      status: allOk ? "ok" : "degraded",
      checks,
      ts: new Date().toISOString(),
    });
  });
};
