/**
 * Community Sync Worker
 * Pulls comments and DMs from all platforms into unified inbox_messages table.
 * Webhook data (IG, FB, TG, VK) is pushed in via routes — this worker handles
 * any polling fallback and normalizes incoming webhook payloads.
 */
import { Worker, type Job } from "bullmq";
import { config } from "../config.js";
import { getPool } from "../lib/db.js";
import { logger } from "../lib/logger.js";

export type CommunityPlatform =
  | "instagram"
  | "facebook"
  | "telegram"
  | "vk"
  | "tiktok";

export interface CommunityMessage {
  externalId: string;
  platform: CommunityPlatform;
  postId?: string;
  authorId: string;
  authorName: string;
  text: string;
  type: "comment" | "dm";
  publishedAt: string;
  parentExternalId?: string;
  rawPayload?: Record<string, unknown>;
}

export interface CommunitySyncJob {
  messages: CommunityMessage[];
}

export async function storeInboxMessages(
  messages: CommunityMessage[]
): Promise<number> {
  if (messages.length === 0) return 0;

  const pool = getPool();
  let inserted = 0;

  for (const msg of messages) {
    const result = await pool.query(
      `INSERT INTO inbox_messages
         (external_id, platform, post_id, author_id, author_name, text,
          message_type, published_at, parent_external_id, raw_payload)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (external_id) DO NOTHING`,
      [
        msg.externalId,
        msg.platform,
        msg.postId ?? null,
        msg.authorId,
        msg.authorName,
        msg.text,
        msg.type,
        msg.publishedAt,
        msg.parentExternalId ?? null,
        msg.rawPayload ? JSON.stringify(msg.rawPayload) : null,
      ]
    );
    if ((result.rowCount ?? 0) > 0) inserted++;
  }

  return inserted;
}

export function startCommunitySyncWorker() {
  const worker = new Worker<CommunitySyncJob>(
    "community-sync",
    async (job: Job<CommunitySyncJob>) => {
      logger.info(
        { jobId: job.id, count: job.data.messages.length },
        "[COMMUNITY_WORKER] Syncing inbox messages"
      );

      const inserted = await storeInboxMessages(job.data.messages);

      logger.info(
        { inserted },
        "[COMMUNITY_WORKER] Messages stored"
      );

      return { inserted };
    },
    {
      connection: {
        host: new URL(config.REDIS_URL).hostname,
        port: Number(new URL(config.REDIS_URL).port) || 6379,
      },
      concurrency: 2,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err: err.message },
      "[COMMUNITY_WORKER] Job failed"
    );
  });

  return worker;
}
