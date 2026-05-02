import type { FastifyPluginAsync } from "fastify";
import { getPool } from "../db.js";
import { getRedis } from "../redis.js";

export const healthRoutes: FastifyPluginAsync = async (app) => {
  app.get("/", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    // Check PostgreSQL
    try {
      const pool = getPool();
      await pool.query("SELECT 1");
      checks.postgres = "ok";
    } catch {
      checks.postgres = "error";
    }

    // Check Redis
    try {
      const redis = getRedis();
      await redis.ping();
      checks.redis = "ok";
    } catch {
      checks.redis = "error";
    }

    const healthy = Object.values(checks).every((v) => v === "ok");
    reply.status(healthy ? 200 : 503).send({
      status: healthy ? "ok" : "degraded",
      checks,
      timestamp: new Date().toISOString(),
    });
  });
};
