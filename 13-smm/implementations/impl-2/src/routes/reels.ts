/**
 * POST /reels — upload short video to TikTok + IG Reels + YT Shorts
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getPool } from "../lib/db.js";
import { getQueue, QUEUE_AYRSHARE, QUEUE_NATIVE } from "../lib/queue.js";
import { logger } from "../lib/logger.js";

const reelBodySchema = z.object({
  videoUrl: z.string().url(),
  caption: z.string().min(1).max(2200),
  platforms: z
    .array(z.enum(["tiktok", "instagram", "youtube"]))
    .min(1)
    .default(["tiktok", "instagram", "youtube"]),
  tiktokTitle: z.string().max(150).optional(),
  ytTitle: z.string().max(100).optional(),
  scheduledAt: z.string().datetime().optional(),
});

export async function reelsRoutes(app: FastifyInstance) {
  app.post("/reels", async (request, reply) => {
    const body = reelBodySchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ error: body.error.flatten() });
    }

    const { videoUrl, caption, platforms, tiktokTitle, ytTitle, scheduledAt } =
      body.data;

    const reelId = randomUUID();
    const pool = getPool();

    await pool.query(
      `INSERT INTO reels (id, video_url, caption, platforms, scheduled_at, status, created_at)
       VALUES ($1, $2, $3, $4, $5, 'queued', NOW())`,
      [reelId, videoUrl, caption, JSON.stringify(platforms), scheduledAt ?? null]
    );

    // IG Reels via Ayrshare
    if (platforms.includes("instagram")) {
      await getQueue(QUEUE_AYRSHARE).add("reel", {
        postId: reelId,
        text: caption,
        mediaUrls: [videoUrl],
        platforms: ["instagram"],
        scheduledAt,
        isReel: true,
      });
    }

    // TikTok native chunked upload
    if (platforms.includes("tiktok")) {
      await getQueue(QUEUE_NATIVE).add("reel", {
        postId: reelId,
        platform: "tiktok_native",
        text: caption,
        videoUrl,
        tiktokTitle: tiktokTitle ?? caption.slice(0, 150),
      });
    }

    // YouTube Shorts via googleapis
    if (platforms.includes("youtube")) {
      await getQueue(QUEUE_NATIVE).add("reel", {
        postId: reelId,
        platform: "youtube",
        text: caption,
        videoUrl,
        ytTitle: ytTitle ?? caption.slice(0, 100),
      });
    }

    logger.info({ reelId, platforms }, "[REELS_ROUTE] Reel queued");

    return reply.code(202).send({ reelId, status: "queued", platforms });
  });
}
