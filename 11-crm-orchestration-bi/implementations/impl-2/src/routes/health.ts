import type { FastifyInstance } from "fastify";
import { getSnowflakeConnection } from "../clients/snowflake.js";
import { logger } from "../lib/logger.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (_req, reply) => {
    return reply.send({
      status: "ok",
      uptime: process.uptime(),
      ts: new Date().toISOString(),
    });
  });

  app.get("/health/deep", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    // Snowflake
    try {
      await getSnowflakeConnection();
      checks.snowflake = "ok";
    } catch (err) {
      logger.warn({ err }, "Deep health: snowflake unavailable");
      checks.snowflake = "error";
    }

    const allOk = Object.values(checks).every((v) => v === "ok");
    return reply
      .code(allOk ? 200 : 503)
      .send({ status: allOk ? "ok" : "degraded", checks });
  });
}
