/**
 * Reply Publisher Worker — approved replies published via native platform API.
 */
import { Worker, type Job } from "bullmq";
import type { Pool } from "pg";
import type Redis from "ioredis";
import { logger } from "../lib/logger.js";
import { postReply as gbpPostReply } from "../clients/gbp.js";
import { postReply as yandexPostReply } from "../clients/yandex-maps.js";
import { postReply as dgisPostReply } from "../clients/dgis.js";
import { postReply as tpPostReply } from "../clients/trustpilot.js";
import { postReply as birdeyePostReply } from "../clients/birdeye.js";

export interface PublishJobData {
  replyId: string;
}

async function publishToPlaftorm(
  platform: string,
  externalId: string,
  replyText: string,
  db: Pool
): Promise<void> {
  if (platform === "gbp") {
    // externalId is the full review resource name for GBP
    await gbpPostReply(externalId, replyText);
    return;
  }

  if (platform === "yandex_maps") {
    // Need businessId from location
    const r = await db.query(
      `SELECT l.yandex_business_id FROM reviews rv
       JOIN locations l ON l.id = rv.location_id
       WHERE rv.external_id = $1 AND rv.platform = 'yandex_maps'`,
      [externalId]
    );
    const bizId = r.rows[0]?.yandex_business_id as string;
    if (!bizId) throw new Error("yandex_business_id not configured for location");
    await yandexPostReply(bizId, externalId, replyText);
    return;
  }

  if (platform === "dgis") {
    const r = await db.query(
      `SELECT l.dgis_object_id FROM reviews rv
       JOIN locations l ON l.id = rv.location_id
       WHERE rv.external_id = $1 AND rv.platform = 'dgis'`,
      [externalId]
    );
    const objectId = r.rows[0]?.dgis_object_id as string;
    if (!objectId) throw new Error("dgis_object_id not configured for location");
    await dgisPostReply(objectId, externalId, replyText);
    return;
  }

  if (platform === "trustpilot") {
    await tpPostReply(externalId, replyText);
    return;
  }

  if (platform.startsWith("birdeye_")) {
    const r = await db.query(
      `SELECT l.birdeye_business_id FROM reviews rv
       JOIN locations l ON l.id = rv.location_id
       WHERE rv.external_id = $1`,
      [externalId]
    );
    const bizId = r.rows[0]?.birdeye_business_id as string;
    if (!bizId) throw new Error("birdeye_business_id not configured for location");
    await birdeyePostReply(externalId, replyText, bizId);
    return;
  }

  // G2, Otzovik — no official reply API available
  logger.warn({ platform, externalId }, "[PUBLISH] Platform does not support programmatic reply, skipping publish");
}

export function startReplyPublisherWorker(db: Pool, redis: Redis): Worker {
  const worker = new Worker<PublishJobData>(
    "reply-publisher",
    async (job: Job<PublishJobData>) => {
      const { replyId } = job.data;

      const result = await db.query(
        `SELECT rp.*, rv.external_id, rv.platform
         FROM replies rp JOIN reviews rv ON rv.id = rp.review_id
         WHERE rp.id = $1`,
        [replyId]
      );

      if (!result.rows.length) {
        logger.warn({ replyId }, "[PUBLISH] Reply not found");
        return;
      }

      const row = result.rows[0] as {
        id: string; final_text: string; status: string;
        external_id: string; platform: string;
      };

      if (row.status !== "approved") {
        logger.warn({ replyId, status: row.status }, "[PUBLISH] Reply not in approved state, skipping");
        return;
      }

      try {
        await publishToPlaftorm(row.platform, row.external_id, row.final_text, db);

        await db.query(
          `UPDATE replies SET status = 'published', published_at = NOW(), updated_at = NOW() WHERE id = $1`,
          [replyId]
        );
        await db.query(
          `UPDATE reviews SET has_platform_reply = TRUE, updated_at = NOW()
           WHERE external_id = $1 AND platform = $2`,
          [row.external_id, row.platform]
        );

        logger.info({ replyId, platform: row.platform }, "[PUBLISH] Reply published successfully");
      } catch (err) {
        await db.query(
          `UPDATE replies SET status = 'failed', publish_error = $1, updated_at = NOW() WHERE id = $2`,
          [(err as Error).message, replyId]
        );
        throw err; // Let BullMQ retry
      }
    },
    { connection: redis, concurrency: 3 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[PUBLISH] Reply publisher job failed");
  });

  return worker;
}
