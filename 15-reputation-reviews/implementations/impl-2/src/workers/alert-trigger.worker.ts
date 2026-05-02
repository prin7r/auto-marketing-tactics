/**
 * Alert Trigger Worker — webhook to Slack/Telegram on 1-star or negative spike.
 * Triggered by review-ingest worker after each new review.
 */
import { Worker, type Job } from "bullmq";
import type { Pool } from "pg";
import type Redis from "ioredis";
import axios from "axios";
import { logger } from "../lib/logger.js";
import { config } from "../config.js";

export interface AlertCheckJobData {
  reviewId: string;
  platform: string;
}

const SPIKE_WINDOW_HOURS = 24;
const SPIKE_THRESHOLD = 3; // 3+ negative reviews in 24h = spike

async function notifySlack(message: string): Promise<void> {
  if (!config.SLACK_WEBHOOK_URL) return;
  await axios.post(config.SLACK_WEBHOOK_URL, { text: message });
}

async function notifyTelegram(message: string): Promise<void> {
  if (!config.TELEGRAM_BOT_TOKEN || !config.TELEGRAM_CHAT_ID) return;
  await axios.post(
    `https://api.telegram.org/bot${config.TELEGRAM_BOT_TOKEN}/sendMessage`,
    { chat_id: config.TELEGRAM_CHAT_ID, text: message, parse_mode: "Markdown" }
  );
}

async function notify(message: string): Promise<void> {
  await Promise.allSettled([notifySlack(message), notifyTelegram(message)]);
}

export function startAlertTriggerWorker(db: Pool, redis: Redis): Worker {
  const worker = new Worker<AlertCheckJobData>(
    "alert-trigger",
    async (job: Job<AlertCheckJobData>) => {
      const { reviewId } = job.data;

      const reviewResult = await db.query(
        `SELECT r.*, l.name AS location_name
         FROM reviews r JOIN locations l ON l.id = r.location_id
         WHERE r.id = $1`,
        [reviewId]
      );

      if (!reviewResult.rows.length) return;

      const rev = reviewResult.rows[0] as {
        id: string; rating: number; text: string; platform: string;
        sentiment_label: string; location_id: string; location_name: string;
        is_alerted: boolean;
      };

      if (rev.is_alerted) return;

      const alerts: Array<{ type: string; severity: string; message: string }> = [];

      // Rule 1: 1-star review
      if (rev.rating === 1) {
        alerts.push({
          type: "one_star",
          severity: "critical",
          message: `1-star review on ${rev.platform} at ${rev.location_name}: "${rev.text.slice(0, 100)}..."`,
        });
      }

      // Rule 2: 2-star negative review
      if (rev.rating === 2 && rev.sentiment_label === "negative") {
        alerts.push({
          type: "one_star", // reuse type, but it's 2-star
          severity: "high",
          message: `2-star negative review on ${rev.platform} at ${rev.location_name}`,
        });
      }

      // Rule 3: Sentiment spike — N+ negative reviews in 24h for this location
      const spikeResult = await db.query<{ count: string }>(
        `SELECT COUNT(*) as count FROM reviews
         WHERE location_id = $1
           AND sentiment_label = 'negative'
           AND ingested_at > NOW() - INTERVAL '${SPIKE_WINDOW_HOURS} hours'`,
        [rev.location_id]
      );
      const negCount = parseInt(spikeResult.rows[0].count, 10);
      if (negCount >= SPIKE_THRESHOLD) {
        // Only alert if not already alerted recently
        const recentSpike = await db.query(
          `SELECT id FROM alerts
           WHERE location_id = $1 AND alert_type = 'sentiment_drop'
             AND created_at > NOW() - INTERVAL '4 hours'`,
          [rev.location_id]
        );
        if (!recentSpike.rows.length) {
          alerts.push({
            type: "sentiment_drop",
            severity: "high",
            message: `Sentiment spike: ${negCount} negative reviews in last ${SPIKE_WINDOW_HOURS}h at ${rev.location_name}`,
          });
        }
      }

      // Insert alerts and notify
      for (const alert of alerts) {
        await db.query(
          `INSERT INTO alerts (location_id, review_id, alert_type, severity, message, notified_at)
           VALUES ($1, $2, $3, $4, $5, NOW())`,
          [rev.location_id, rev.id, alert.type, alert.severity, alert.message]
        );

        const emoji = alert.severity === "critical" ? "🚨" : "⚠️";
        await notify(`${emoji} *Reputation Alert* [${alert.severity.toUpperCase()}]\n${alert.message}`);
        logger.warn({ locationId: rev.location_id, alertType: alert.type }, "[ALERT] Alert triggered");
      }

      if (alerts.length) {
        await db.query("UPDATE reviews SET is_alerted = TRUE WHERE id = $1", [rev.id]);
      }
    },
    { connection: redis, concurrency: 10 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[ALERT] Alert trigger job failed");
  });

  return worker;
}
