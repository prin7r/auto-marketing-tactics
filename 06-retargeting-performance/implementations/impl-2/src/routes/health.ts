import { FastifyPluginAsync } from "fastify";
import { getPool } from "../lib/db.js";
import { getRedis } from "../lib/queue.js";

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    // DB check
    try {
      await getPool().query("SELECT 1");
      checks["postgres"] = "ok";
    } catch {
      checks["postgres"] = "error";
    }

    // Redis check
    try {
      await getRedis().ping();
      checks["redis"] = "ok";
    } catch {
      checks["redis"] = "error";
    }

    const healthy = Object.values(checks).every((v) => v === "ok");
    return reply.status(healthy ? 200 : 503).send({ status: healthy ? "ok" : "degraded", checks });
  });
};
