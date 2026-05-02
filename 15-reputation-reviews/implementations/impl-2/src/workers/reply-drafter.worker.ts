/**
 * Reply Drafter Worker — Claude generates reply; queues for human approval.
 * Triggered by review-ingest worker for reviews without a reply.
 */
import { Worker, Queue, type Job } from "bullmq";
import type { Pool } from "pg";
import type Redis from "ioredis";
import { logger } from "../lib/logger.js";
import { draftReply } from "../clients/anthropic.js";

export interface DraftJobData {
  reviewId: string;
}

export function startReplyDrafterWorker(db: Pool, redis: Redis, publishQueue: Queue): Worker {
  const worker = new Worker<DraftJobData>(
    "reply-drafter",
    async (job: Job<DraftJobData>) => {
      const { reviewId } = job.data;

      // Fetch review + location
      const result = await db.query(
        `SELECT r.*, l.name AS location_name, l.brand_voice
         FROM reviews r JOIN locations l ON l.id = r.location_id
         WHERE r.id = $1`,
        [reviewId]
      );

      if (!result.rows.length) {
        logger.warn({ reviewId }, "[DRAFT] Review not found, skipping");
        return;
      }

      const rev = result.rows[0] as {
        id: string; text: string; rating: number; platform: string;
        lang: string; location_name: string; brand_voice: string;
        has_platform_reply: boolean;
      };

      if (rev.has_platform_reply) {
        logger.debug({ reviewId }, "[DRAFT] Review already has platform reply, skipping");
        return;
      }

      // Check if a draft already exists
      const existing = await db.query(
        "SELECT id FROM replies WHERE review_id = $1 AND status IN ('draft','approved','published') LIMIT 1",
        [reviewId]
      );
      if (existing.rows.length) {
        logger.debug({ reviewId }, "[DRAFT] Draft already exists, skipping");
        return;
      }

      const draftText = await draftReply({
        reviewText: rev.text,
        rating: rev.rating,
        platform: rev.platform,
        locationName: rev.location_name,
        brandVoice: rev.brand_voice,
        language: (rev.lang as "ru" | "en" | "mixed") || "mixed",
      });

      await db.query(
        `INSERT INTO replies (review_id, draft_text, status, drafted_by)
         VALUES ($1, $2, 'draft', 'claude-sonnet-4-6')`,
        [reviewId, draftText]
      );

      logger.info({ reviewId }, "[DRAFT] Reply draft created, awaiting human approval");
    },
    { connection: redis, concurrency: 5 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[DRAFT] Reply drafter job failed");
  });

  return worker;
}
