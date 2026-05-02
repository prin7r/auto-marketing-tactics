/**
 * Ayrshare Poster Worker
 * Handles batch posting to platforms supported by Ayrshare:
 * instagram, tiktok, facebook, linkedin, pinterest, youtube
 * Meta platforms are skipped when MARKET_MODE=ru.
 */
import { Worker, type Job } from "bullmq";
import { config, isMetaAllowed } from "../config.js";
import {
  ayrsharePost,
  type AyrshareNetwork,
  type AyrsharePostParams,
} from "../clients/ayrshare.js";
import { getPool } from "../lib/db.js";
import { logger } from "../lib/logger.js";

const META_PLATFORMS: AyrshareNetwork[] = ["instagram", "facebook"];

export interface AyrsharePostJob {
  postId: string;
  text: string;
  mediaUrls?: string[];
  platforms: AyrshareNetwork[];
  scheduledAt?: string;
  isReel?: boolean;
  isStory?: boolean;
}

export function startAyrsharePosterWorker() {
  const worker = new Worker<AyrsharePostJob>(
    "ayrshare-post",
    async (job: Job<AyrsharePostJob>) => {
      const { postId, text, mediaUrls, platforms, scheduledAt, isReel, isStory } =
        job.data;

      // Filter Meta platforms when running in RU market mode
      const allowedPlatforms = isMetaAllowed()
        ? platforms
        : platforms.filter((p) => !META_PLATFORMS.includes(p));

      if (allowedPlatforms.length === 0) {
        logger.warn(
          { postId },
          "[AYRSHARE_WORKER] All requested platforms blocked by MARKET_MODE=ru"
        );
        return { skipped: true };
      }

      logger.info(
        { jobId: job.id, postId, platforms: allowedPlatforms },
        "[AYRSHARE_WORKER] Posting via Ayrshare"
      );

      const params: AyrsharePostParams = {
        post: text,
        platforms: allowedPlatforms,
        ...(mediaUrls?.length ? { mediaUrls } : {}),
        ...(scheduledAt ? { scheduleDate: scheduledAt } : {}),
      };

      if (isReel && allowedPlatforms.includes("instagram")) {
        params.instagramOptions = { reels: true, shareToFeed: true } as AyrsharePostParams["instagramOptions"] & { shareToFeed?: boolean };
      }

      if (isStory && allowedPlatforms.includes("instagram")) {
        params.instagramOptions = { stories: true } as AyrsharePostParams["instagramOptions"];
      }

      const result = await ayrsharePost(params);

      const pool = getPool();
      await pool.query(
        `UPDATE posts
         SET ayrshare_id = $1, ayrshare_status = $2, updated_at = NOW()
         WHERE id = $3`,
        [result.id, result.status, postId]
      );

      if (result.errors?.length) {
        logger.warn(
          { errors: result.errors },
          "[AYRSHARE_WORKER] Some platforms had errors"
        );
      }

      return result;
    },
    {
      connection: {
        host: new URL(config.REDIS_URL).hostname,
        port: Number(new URL(config.REDIS_URL).port) || 6379,
      },
      concurrency: 5,
      limiter: { max: 10, duration: 1000 }, // 10 jobs/sec max
    }
  );

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err: err.message },
      "[AYRSHARE_WORKER] Job failed"
    );
  });

  return worker;
}
