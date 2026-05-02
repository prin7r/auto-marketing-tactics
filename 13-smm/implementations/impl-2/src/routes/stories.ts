/**
 * POST /stories — post to IG Story + TG Story + VK Story
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getPool } from "../lib/db.js";
import { getQueue, QUEUE_AYRSHARE, QUEUE_NATIVE } from "../lib/queue.js";
import { logger } from "../lib/logger.js";

const storyBodySchema = z.object({
  mediaUrl: z.string().url(),
  isVideo: z.boolean().default(false),
  platforms: z
    .array(z.enum(["instagram", "telegram", "vk"]))
    .min(1)
    .default(["instagram", "telegram", "vk"]),
  caption: z.string().max(500).default(""),
});

export async function storiesRoutes(app: FastifyInstance) {
  app.post("/stories", async (request, reply) => {
    const body = storyBodySchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ error: body.error.flatten() });
    }

    const { mediaUrl, isVideo, platforms, caption } = body.data;

    const storyId = randomUUID();
    const pool = getPool();

    await pool.query(
      `INSERT INTO stories (id, media_url, is_video, platforms, caption, status, created_at)
       VALUES ($1, $2, $3, $4, $5, 'queued', NOW())`,
      [storyId, mediaUrl, isVideo, JSON.stringify(platforms), caption]
    );

    // Instagram Story via Ayrshare
    if (platforms.includes("instagram")) {
      await getQueue(QUEUE_AYRSHARE).add("story", {
        postId: storyId,
        text: caption,
        mediaUrls: [mediaUrl],
        platforms: ["instagram"],
        isStory: true,
      });
    }

    // Telegram Story (sent as media to channel)
    if (platforms.includes("telegram")) {
      await getQueue(QUEUE_NATIVE).add("story", {
        postId: storyId,
        platform: "telegram",
        text: caption,
        ...(isVideo ? { videoUrl: mediaUrl } : { mediaUrl }),
        isStory: true,
      });
    }

    // VK Story via native upload
    if (platforms.includes("vk")) {
      await getQueue(QUEUE_NATIVE).add("story", {
        postId: storyId,
        platform: "vk",
        text: "",
        ...(isVideo ? { videoUrl: mediaUrl } : { mediaUrl }),
        isStory: true,
      });
    }

    logger.info({ storyId, platforms }, "[STORIES_ROUTE] Story queued");

    return reply.code(202).send({ storyId, status: "queued", platforms });
  });
}
