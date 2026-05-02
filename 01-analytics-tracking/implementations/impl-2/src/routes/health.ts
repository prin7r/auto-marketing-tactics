import type { FastifyInstance } from "fastify";
import { Pool } from "pg";
import Redis from "ioredis";
import { createLogger } from "../lib/logger.js";

const log = createLogger("health-route");

interface HealthStatus {
  status: "ok" | "degraded" | "down";
  uptime: number;
  timestamp: string;
  checks: {
    database: "ok" | "error";
    redis: "ok" | "error";
    ga4: "ok" | "unconfigured";
    metrica: "ok" | "unconfigured";
  };
}

export async function healthRoutes(
  app: FastifyInstance,
  opts: { db: Pool; redis: Redis }
): Promise<void> {
  // Shallow liveness probe — for load balancers
  app.get("/health", async (_req, reply) => {
    return reply.status(200).send({ status: "ok", pid: process.pid });
  });

  // Deep readiness probe — checks all dependencies
  app.get("/ready", async (_req, reply) => {
    const { db, redis } = opts;
    const checks: HealthStatus["checks"] = {
      database: "ok",
      redis: "ok",
      ga4: "ok",
      metrica: "ok",
    };

    // Check PostgreSQL
    try {
      const client = await db.connect();
      await client.query("SELECT 1");
      client.release();
    } catch (err) {
      log.warn({ err }, "[HEALTH] Postgres check failed");
      checks.database = "error";
    }

    // Check Redis
    try {
      await redis.ping();
    } catch (err) {
      log.warn({ err }, "[HEALTH] Redis check failed");
      checks.redis = "error";
    }

    // Check GA4 credentials presence
    const { cfg } = await import("../config.js");
    if (!cfg.GA4_SERVICE_ACCOUNT_JSON || !cfg.GA4_PROPERTY_ID) {
      checks.ga4 = "unconfigured";
    }

    if (!cfg.YANDEX_OAUTH_TOKEN || !cfg.YANDEX_COUNTER_ID) {
      checks.metrica = "unconfigured";
    }

    const hasErrors = Object.values(checks).includes("error");
    const hasUnconfigured = Object.values(checks).includes("unconfigured");

    const overallStatus: HealthStatus["status"] = hasErrors
      ? "down"
      : hasUnconfigured
      ? "degraded"
      : "ok";

    const body: HealthStatus = {
      status: overallStatus,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      checks,
    };

    return reply.status(overallStatus === "down" ? 503 : 200).send(body);
  });
}
