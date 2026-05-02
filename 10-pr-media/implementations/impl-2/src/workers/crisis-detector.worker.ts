/**
 * Crisis Detector Worker — alerts on negative-sentiment spike
 * Runs on BullMQ. Job: "detect-crisis"
 * Triggered after each mention-ingest batch.
 */

import { Worker, Job, Queue } from "bullmq";
import Redis from "ioredis";
import { Pool } from "pg";
import { getLogger } from "../lib/logger.js";
import { getConfig } from "../config.js";

const log = getLogger().child({ module: "worker:crisis-detector" });

export interface CrisisDetectJob {
  windowMinutes?: number;
  negativeThreshold?: number;
}

export function createCrisisDetectorWorker(opts: {
  redis: Redis;
  db: Pool;
  alertQueue?: Queue;
}): Worker {
  return new Worker<CrisisDetectJob>(
    "detect-crisis",
    async (job: Job<CrisisDetectJob>) => {
      const config = getConfig();
      const windowMinutes =
        job.data.windowMinutes ?? config.CRISIS_WINDOW_MINUTES;
      const threshold =
        job.data.negativeThreshold ?? config.CRISIS_NEGATIVE_SPIKE_THRESHOLD;

      const since = new Date(Date.now() - windowMinutes * 60 * 1000);

      // Count negative mentions in the window
      const result = await opts.db.query<{
        total: string;
        negative: string;
        negative_pct: string;
        max_reach: string;
      }>(
        `SELECT
           COUNT(*) AS total,
           COUNT(*) FILTER (WHERE sentiment_label = 'negative') AS negative,
           ROUND(
             100.0 * COUNT(*) FILTER (WHERE sentiment_label = 'negative') /
             NULLIF(COUNT(*), 0), 2
           ) AS negative_pct,
           MAX(reach) AS max_reach
         FROM mentions
         WHERE published_at >= $1`,
        [since]
      );

      const stats = result.rows[0]!;
      const negativePct = parseFloat(stats.negative_pct ?? "0");
      const negativeCount = parseInt(stats.negative, 10);

      log.debug(
        { windowMinutes, total: stats.total, negative: stats.negative, negativePct },
        "crisis check"
      );

      if (negativeCount >= threshold) {
        // Flag recent negative mentions
        await opts.db.query(
          `UPDATE mentions SET crisis_flagged = TRUE
           WHERE sentiment_label = 'negative'
             AND published_at >= $1
             AND crisis_flagged = FALSE`,
          [since]
        );

        const alert = {
          type: "crisis_spike" as const,
          severity: negativeCount >= threshold * 2 ? "critical" : "warning",
          title: `Negative mention spike: ${negativeCount} in ${windowMinutes} min (${negativePct}%)`,
          description: `${negativeCount} negative mentions detected in the last ${windowMinutes} minutes. ` +
            `Threshold: ${threshold}. Max reach: ${stats.max_reach}.`,
        };

        // Insert alert into DB
        await opts.db.query(
          `INSERT INTO alerts (alert_type, severity, title, description)
           VALUES ($1,$2,$3,$4)`,
          [alert.type, alert.severity, alert.title, alert.description]
        );

        // Push to alert queue if provided
        if (opts.alertQueue) {
          await opts.alertQueue.add("crisis-alert", alert, { priority: 1 });
        }

        log.warn(
          { negativeCount, threshold, severity: alert.severity },
          "CRISIS ALERT: negative mention spike detected"
        );

        return {
          crisisDetected: true,
          negativeCount,
          negativePct,
          severity: alert.severity,
        };
      }

      return { crisisDetected: false, negativeCount, negativePct };
    },
    {
      connection: opts.redis,
      concurrency: 1,
    }
  );
}
