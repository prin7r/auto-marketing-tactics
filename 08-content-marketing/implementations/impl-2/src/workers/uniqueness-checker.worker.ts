import { Worker, type Job } from "bullmq";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";
import { getTextRuClient } from "../clients/text-ru.js";
import { getDb } from "../db.js";

const log = getLogger("uniqueness-checker.worker");

export const UNIQUENESS_QUEUE = "uniqueness-checker";

export interface UniquenessJobData {
  reviewId: string;
  draftId: string;
  content: string;
}

export function startUniquenessCheckerWorker(): Worker {
  const cfg = getConfig();

  const worker = new Worker<UniquenessJobData>(
    UNIQUENESS_QUEUE,
    async (job: Job<UniquenessJobData>) => {
      const { reviewId, draftId, content } = job.data;
      log.info({ reviewId, draftId }, "uniqueness check started");

      const db = getDb();

      if (!cfg.TEXTRU_KEY) {
        log.warn({ reviewId }, "TEXTRU_KEY not set — skipping uniqueness check");
        await db.query(
          `UPDATE reviews SET uniqueness_score = NULL, status = 'pending_approval', updated_at = NOW() WHERE id = $1`,
          [reviewId],
        );
        return { reviewId, skipped: true };
      }

      const client = getTextRuClient();

      // Text.ru async flow: submit → poll
      const result = await client.check(content);

      await db.query(
        `UPDATE reviews
         SET uniqueness_score = $1,
             uniqueness_detail = $2,
             status = CASE WHEN $1 >= 80 THEN 'pending_approval' ELSE 'failed_uniqueness' END,
             updated_at = NOW()
         WHERE id = $3`,
        [result.unique, JSON.stringify(result.result_json), reviewId],
      );

      log.info({ reviewId, unique: result.unique }, "uniqueness check complete");
      return { reviewId, unique: result.unique };
    },
    {
      connection: { url: cfg.REDIS_URL },
      concurrency: 2,
    },
  );

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "uniqueness check job failed");
  });

  return worker;
}
