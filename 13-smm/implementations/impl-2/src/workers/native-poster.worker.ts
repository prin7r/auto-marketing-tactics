/**
 * Native Poster Worker
 * Handles platforms Ayrshare doesn't support well:
 * VK (wall posts, stories), Telegram (channels), TikTok (raw chunked upload),
 * YouTube Shorts (googleapis)
 */
import { Worker, type Job } from "bullmq";
import axios from "axios";
import { config } from "../config.js";
import { wallPost } from "../clients/vk.js";
import {
  sendMessage,
  sendPhoto,
  sendVideo,
} from "../clients/telegram.js";
import { uploadVideoFromBuffer } from "../clients/tiktok.js";
import { uploadShort } from "../clients/youtube-shorts.js";
import { getPool } from "../lib/db.js";
import { logger } from "../lib/logger.js";

export type NativePlatform = "vk" | "telegram" | "tiktok_native" | "youtube";

export interface NativePostJob {
  postId: string;
  platform: NativePlatform;
  text: string;
  mediaUrl?: string;
  videoUrl?: string;
  isReel?: boolean;
  isStory?: boolean;
  ytTitle?: string;
  tiktokTitle?: string;
  scheduledEpoch?: number;
}

async function handleVk(job: NativePostJob): Promise<number> {
  if (job.mediaUrl) {
    // For real uploads, use VK photo upload server — here we use URL attachment
    return wallPost(job.text, [`photo${job.mediaUrl}`], job.scheduledEpoch);
  }
  return wallPost(job.text, undefined, job.scheduledEpoch);
}

async function handleTelegram(job: NativePostJob): Promise<number> {
  if (job.videoUrl) {
    const msg = await sendVideo(job.videoUrl, job.text);
    return msg.message_id;
  }
  if (job.mediaUrl) {
    const msg = await sendPhoto(job.mediaUrl, job.text);
    return msg.message_id;
  }
  const msg = await sendMessage(job.text);
  return msg.message_id;
}

async function handleTikTok(job: NativePostJob): Promise<string> {
  if (!job.videoUrl) throw new Error("TikTok native post requires videoUrl");

  logger.debug(
    { postId: job.postId },
    "[NATIVE_WORKER] Downloading video for TikTok native upload"
  );

  const response = await axios.get(job.videoUrl, {
    responseType: "arraybuffer",
    timeout: 120_000,
  });

  const buffer = Buffer.from(response.data as ArrayBuffer);
  const publishId = await uploadVideoFromBuffer(
    buffer,
    job.tiktokTitle ?? job.text.slice(0, 150)
  );

  return publishId;
}

async function handleYouTube(job: NativePostJob): Promise<string> {
  if (!job.videoUrl) throw new Error("YouTube Shorts requires videoUrl");

  const videoId = await uploadShort({
    videoUrl: job.videoUrl,
    title: job.ytTitle ?? job.text.slice(0, 100),
    description: job.text,
  });

  return videoId;
}

export function startNativePosterWorker() {
  const worker = new Worker<NativePostJob>(
    "native-post",
    async (job: Job<NativePostJob>) => {
      const { platform, postId } = job.data;

      logger.info(
        { jobId: job.id, postId, platform },
        "[NATIVE_WORKER] Publishing to native platform"
      );

      let platformPostId: string | number;

      switch (platform) {
        case "vk":
          platformPostId = await handleVk(job.data);
          break;
        case "telegram":
          platformPostId = await handleTelegram(job.data);
          break;
        case "tiktok_native":
          platformPostId = await handleTikTok(job.data);
          break;
        case "youtube":
          platformPostId = await handleYouTube(job.data);
          break;
        default:
          throw new Error(`Unknown native platform: ${platform as string}`);
      }

      const pool = getPool();
      await pool.query(
        `INSERT INTO posts_platform_ids (post_id, platform, platform_post_id, created_at)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (post_id, platform) DO UPDATE SET platform_post_id = EXCLUDED.platform_post_id`,
        [postId, platform, String(platformPostId)]
      );

      logger.info(
        { postId, platform, platformPostId },
        "[NATIVE_WORKER] Post published"
      );

      return { platform, platformPostId };
    },
    {
      connection: {
        host: new URL(config.REDIS_URL).hostname,
        port: Number(new URL(config.REDIS_URL).port) || 6379,
      },
      concurrency: 3,
    }
  );

  worker.on("failed", (job, err) => {
    logger.error(
      { jobId: job?.id, err: err.message },
      "[NATIVE_WORKER] Job failed"
    );
  });

  return worker;
}
