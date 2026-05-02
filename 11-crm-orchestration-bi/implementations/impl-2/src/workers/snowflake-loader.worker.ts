/**
 * snowflake-loader.worker
 *
 * Batches rows from RAW.CONTACTS_STAGE and RAW.DEALS_STAGE,
 * then calls Snowflake COPY INTO to bulk-load them into the raw tables.
 *
 * BullMQ queue: "snowflake-loader"
 * Jobs:
 *   - { table: "contacts" | "deals" }
 */

import { Worker, Queue, type Job } from "bullmq";
import IORedis from "ioredis";
import { executeQuery } from "../clients/snowflake.js";
import { DWH } from "../lib/dwh-schema.js";
import { logger } from "../lib/logger.js";

export interface LoaderJobData {
  table: "contacts" | "deals";
}

export const LOADER_QUEUE = "snowflake-loader";

export function createLoaderQueue(redis: IORedis): Queue<LoaderJobData> {
  return new Queue<LoaderJobData>(LOADER_QUEUE, { connection: redis });
}

/**
 * Build the COPY INTO SQL for batch moving stage rows into the target table.
 * Stage rows are INSERT'd directly (no internal stage file); we use
 * a CTAS pattern to merge-insert new rows not yet in the target.
 */
export function buildCopyIntoBatch(
  stageTable: string,
  targetTable: string
): string {
  return `
    INSERT INTO ${targetTable}
    SELECT s.*
    FROM ${stageTable} s
    LEFT JOIN ${targetTable} t
      ON t.INGESTED_AT = s.INGESTED_AT
      AND t.RAW_PAYLOAD = s.RAW_PAYLOAD
    WHERE t.INGESTED_AT IS NULL
  `.trim();
}

async function loadTable(table: LoaderJobData["table"]): Promise<void> {
  const [stageTable, targetTable] =
    table === "contacts"
      ? [DWH.raw.contactsStage, DWH.raw.hubspotContacts]
      : [DWH.raw.dealsStage, DWH.raw.hubspotDeals];

  const sql = buildCopyIntoBatch(stageTable, targetTable);
  const result = await executeQuery<{ "number of rows inserted": number }>(sql);
  const inserted = result[0]?.["number of rows inserted"] ?? 0;

  logger.info({ table, targetTable, inserted }, "[SNOWFLAKE_LOADER] Batch loaded");

  // Truncate stage after successful load
  await executeQuery(`DELETE FROM ${stageTable} WHERE INGESTED_AT < DATEADD(hour, -1, CURRENT_TIMESTAMP())`);
}

export function startLoaderWorker(redis: IORedis): Worker<LoaderJobData> {
  const worker = new Worker<LoaderJobData>(
    LOADER_QUEUE,
    async (job: Job<LoaderJobData>) => {
      await loadTable(job.data.table);
    },
    { connection: redis, concurrency: 2 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[SNOWFLAKE_LOADER] Job failed");
  });

  logger.info("[SNOWFLAKE_LOADER] Worker started");
  return worker;
}
