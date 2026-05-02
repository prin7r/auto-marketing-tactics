import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { triggerSync, listSyncs } from "../clients/hightouch.js";
import { triggerJob } from "../clients/dbt-cloud.js";
import { logger } from "../lib/logger.js";

const TriggerSyncSchema = z.object({
  /**
   * Hightouch sync ID(s) to trigger after dbt run.
   * If omitted, triggers the dbt job only.
   */
  syncIds: z.array(z.string()).optional(),
  /** dbt Cloud job ID override (defaults to DBT_CLOUD_JOB_ID env). */
  jobId: z.string().optional(),
  cause: z.string().default("manual-api-trigger"),
});

type TriggerSyncBody = z.infer<typeof TriggerSyncSchema>;

export async function syncRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /sync/trigger
   *
   * Pipeline:
   * 1. Trigger dbt Cloud job (transforms Snowflake raw → staging → marts)
   * 2. Optionally trigger Hightouch reverse-ETL syncs
   *    (warehouse marts → HubSpot / amoCRM segments)
   *
   * The dbt run is triggered fire-and-forget; completion is handled by
   * dbt-orchestrator.worker.ts which polls and then fires Hightouch.
   */
  app.post<{ Body: TriggerSyncBody }>("/sync/trigger", async (req, reply) => {
    const body = TriggerSyncSchema.parse(req.body);

    // Trigger dbt Cloud
    const dbtRun = await triggerJob(body.jobId, body.cause);
    logger.info({ runId: dbtRun.id }, "dbt Cloud job triggered via /sync/trigger");

    // Optionally kick Hightouch syncs immediately (if syncIds provided)
    const hightouchRuns = [];
    if (body.syncIds?.length) {
      for (const syncId of body.syncIds) {
        const run = await triggerSync(syncId);
        hightouchRuns.push({ syncId, runId: run.id, status: run.status });
      }
    }

    return reply.send({
      ok: true,
      dbt: { runId: dbtRun.id, status: dbtRun.status_humanized },
      hightouch: hightouchRuns,
    });
  });

  /** GET /sync/list — list available Hightouch syncs */
  app.get("/sync/list", async (_req, reply) => {
    const syncs = await listSyncs();
    return reply.send({ data: syncs });
  });
}
