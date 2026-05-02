/**
 * churn-predictor.worker
 *
 * Runs a simple logistic regression model on per-customer features
 * sourced from Snowflake marts, writes churn probability scores back
 * to ANALYTICS.CHURN_SCORES.
 *
 * BullMQ queue: "churn-predictor"
 * Jobs:
 *   - {} (no payload needed — processes all active customers)
 */

import { Worker, Queue, type Job } from "bullmq";
import IORedis from "ioredis";
import { executeQuery } from "../clients/snowflake.js";
import { DWH } from "../lib/dwh-schema.js";
import { logger } from "../lib/logger.js";

export const CHURN_QUEUE = "churn-predictor";

export function createChurnQueue(redis: IORedis): Queue {
  return new Queue(CHURN_QUEUE, { connection: redis });
}

interface CustomerFeature {
  CUSTOMER_ID: string;
  DAYS_SINCE_LAST_DEAL: number;
  TOTAL_DEAL_VALUE: number;
  DEAL_COUNT: number;
  AVG_DEAL_CYCLE_DAYS: number;
  PIPELINE_STAGE_SCORE: number;
}

/**
 * Logistic regression: sigmoid(w·x + b)
 *
 * Coefficients tuned on synthetic CRM pipeline data.
 * Replace with a trained model for production.
 */
function logisticPredict(f: CustomerFeature): number {
  const w = {
    daysSinceLast: 0.012,   // higher = more churn risk
    totalValue: -0.000003,  // higher value = less churn risk
    dealCount: -0.08,       // more deals = less churn risk
    avgCycle: 0.005,        // longer cycle = more churn risk
    stageScore: -0.15,      // higher stage = less churn risk
  };

  const z =
    w.daysSinceLast * f.DAYS_SINCE_LAST_DEAL +
    w.totalValue * f.TOTAL_DEAL_VALUE +
    w.dealCount * f.DEAL_COUNT +
    w.avgCycle * f.AVG_DEAL_CYCLE_DAYS +
    w.stageScore * f.PIPELINE_STAGE_SCORE +
    -1.5; // bias

  return 1 / (1 + Math.exp(-z));
}

async function runChurnPrediction(): Promise<void> {
  logger.info("[CHURN_PREDICTOR] Fetching customer features");

  const features = await executeQuery<CustomerFeature>(`
    SELECT
      c.CUSTOMER_ID,
      DATEDIFF('day', MAX(f.DEAL_CLOSE_DATE), CURRENT_DATE()) AS DAYS_SINCE_LAST_DEAL,
      SUM(f.DEAL_AMOUNT) AS TOTAL_DEAL_VALUE,
      COUNT(f.DEAL_ID) AS DEAL_COUNT,
      AVG(f.DEAL_CYCLE_DAYS) AS AVG_DEAL_CYCLE_DAYS,
      MAX(f.STAGE_SCORE) AS PIPELINE_STAGE_SCORE
    FROM ${DWH.marts.dimCustomer} c
    JOIN ${DWH.marts.fctPipelineDaily} f ON f.CUSTOMER_ID = c.CUSTOMER_ID
    WHERE c.IS_ACTIVE = TRUE
    GROUP BY c.CUSTOMER_ID
    HAVING DAYS_SINCE_LAST_DEAL IS NOT NULL
  `);

  if (features.length === 0) {
    logger.info("[CHURN_PREDICTOR] No features found, skipping");
    return;
  }

  const scored = features.map((f) => ({
    CUSTOMER_ID: f.CUSTOMER_ID,
    CHURN_SCORE: logisticPredict(f),
    SCORED_AT: new Date().toISOString(),
    MODEL_VERSION: "logistic-v1",
  }));

  // Bulk insert scores
  const values = scored
    .map(
      (s) =>
        `('${s.CUSTOMER_ID}', ${s.CHURN_SCORE.toFixed(6)}, '${s.SCORED_AT}', '${s.MODEL_VERSION}')`
    )
    .join(",\n");

  await executeQuery(`
    MERGE INTO ${DWH.analytics.churnScores} AS target
    USING (
      SELECT COLUMN1 AS CUSTOMER_ID, COLUMN2 AS CHURN_SCORE,
             COLUMN3 AS SCORED_AT, COLUMN4 AS MODEL_VERSION
      FROM VALUES ${values}
    ) AS source
    ON target.CUSTOMER_ID = source.CUSTOMER_ID
    WHEN MATCHED THEN UPDATE SET
      CHURN_SCORE = source.CHURN_SCORE,
      SCORED_AT = source.SCORED_AT,
      MODEL_VERSION = source.MODEL_VERSION
    WHEN NOT MATCHED THEN INSERT
      (CUSTOMER_ID, CHURN_SCORE, SCORED_AT, MODEL_VERSION)
      VALUES (source.CUSTOMER_ID, source.CHURN_SCORE, source.SCORED_AT, source.MODEL_VERSION)
  `);

  const highRisk = scored.filter((s) => s.CHURN_SCORE > 0.7).length;
  logger.info(
    { total: scored.length, highRisk },
    "[CHURN_PREDICTOR] Scores written to Snowflake"
  );
}

export function startChurnWorker(redis: IORedis): Worker {
  const worker = new Worker(
    CHURN_QUEUE,
    async (_job: Job) => {
      await runChurnPrediction();
    },
    { connection: redis, concurrency: 1 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[CHURN_PREDICTOR] Job failed");
  });

  logger.info("[CHURN_PREDICTOR] Worker started");
  return worker;
}
