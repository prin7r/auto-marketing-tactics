import { FastifyInstance } from "fastify";
import { getDb } from "../lib/db.js";
import { CLAUDE_MODEL } from "../clients/anthropic.js";

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async (_req, reply) => {
    const checks: Record<string, "ok" | "error"> = {};

    // PostgreSQL
    try {
      const db = await getDb();
      await db.query("SELECT 1");
      checks.postgres = "ok";
    } catch {
      checks.postgres = "error";
    }

    const allOk = Object.values(checks).every((v) => v === "ok");

    return reply.status(allOk ? 200 : 503).send({
      status: allOk ? "ok" : "degraded",
      checks,
      model: CLAUDE_MODEL,
      ts: new Date().toISOString(),
    });
  });
}
