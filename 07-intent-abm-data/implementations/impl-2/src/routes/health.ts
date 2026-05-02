import type { FastifyInstance } from "fastify";
import { pool } from "../db.js";
import { redis } from "../redis.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", { logLevel: "warn" }, async (_req, reply) => {
    const checks = await Promise.allSettled([
      pool.query("SELECT 1"),
      redis.ping(),
    ]);

    const db = checks[0]!.status === "fulfilled";
    const redisOk = checks[1]!.status === "fulfilled" && checks[1].value === "PONG";
    const healthy = db && redisOk;

    return reply.status(healthy ? 200 : 503).send({
      status: healthy ? "ok" : "degraded",
      checks: {
        postgres: db ? "ok" : "error",
        redis: redisOk ? "ok" : "error",
      },
      uptime_seconds: Math.floor(process.uptime()),
      version: process.env["npm_package_version"] ?? "unknown",
    });
  });

  app.get("/health/ready", { logLevel: "warn" }, async (_req, reply) => {
    try {
      await pool.query("SELECT 1");
      return reply.send({ ready: true });
    } catch {
      return reply.status(503).send({ ready: false });
    }
  });
}
