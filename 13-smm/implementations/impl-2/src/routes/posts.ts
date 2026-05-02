/**
 * POST /posts — fan-out a single post to multiple platforms
 * Uses Ayrshare for supported platforms, queues native jobs for VK/TG
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getPool } from "../lib/db.js";
import { getQueue, QUEUE_AYRSHARE, QUEUE_NATIVE, QUEUE_CAPTION } from "../lib/queue.js";
import type { AyrshareNetwork } from "../clients/ayrshare.js";
import type { NativePlatform } from "../workers/native-poster.worker.js";
import { logger } from "../lib/logger.js";

const AYRSHARE_PLATFORMS = new Set<string>([
  "instagram",
  "facebook",
  "linkedin",
  "pinterest",
  "youtube",
]);

const NATIVE_PLATFORM_MAP: Record<string, NativePlatform> = {
  vk: "vk",
  telegram: "telegram",
};

const postBodySchema = z.object({
  text: z.string().min(1).max(5000),
  imageUrl: z.string().url().optional(),
  videoUrl: z.string().url().optional(),
  platforms: z
    .array(
      z.enum([
        "instagram",
        "tiktok",
        "facebook",
        "vk",
        "telegram",
        "linkedin",
        "pinterest",
        "youtube",
      ])
    )
    .min(1),
  scheduledAt: z.string().datetime().optional(),
  marketMode: z.enum(["global", "ru"]).optional(),
  generateCaptions: z.boolean().default(false),
  brief: z.string().optional(),
});

export async function postsRoutes(app: FastifyInstance) {
  app.post("/posts", async (request, reply) => {
    const body = postBodySchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ error: body.error.flatten() });
    }

    const {
      text,
      imageUrl,
      videoUrl,
      platforms,
      scheduledAt,
      generateCaptions,
      brief,
    } = body.data;

    const postId = randomUUID();
    const pool = getPool();

    await pool.query(
      `INSERT INTO posts (id, text, image_url, video_url, platforms, scheduled_at, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'queued', NOW(), NOW())`,
      [
        postId,
        text,
        imageUrl ?? null,
        videoUrl ?? null,
        JSON.stringify(platforms),
        scheduledAt ?? null,
      ]
    );

    const mediaUrls: string[] = [];
    if (imageUrl) mediaUrls.push(imageUrl);
    if (videoUrl) mediaUrls.push(videoUrl);

    const ayrsharePlatforms = platforms.filter((p) =>
      AYRSHARE_PLATFORMS.has(p)
    ) as AyrshareNetwork[];

    if (ayrsharePlatforms.length > 0) {
      await getQueue(QUEUE_AYRSHARE).add("post", {
        postId,
        text,
        mediaUrls: mediaUrls.length ? mediaUrls : undefined,
        platforms: ayrsharePlatforms,
        scheduledAt,
      });
    }

    for (const platform of platforms) {
      const nativePlatform = NATIVE_PLATFORM_MAP[platform];
      if (nativePlatform) {
        await getQueue(QUEUE_NATIVE).add("post", {
          postId,
          platform: nativePlatform,
          text,
          mediaUrl: imageUrl,
          videoUrl,
          scheduledEpoch: scheduledAt
            ? Math.floor(new Date(scheduledAt).getTime() / 1000)
            : undefined,
        });
      }
    }

    if (generateCaptions && brief) {
      await getQueue(QUEUE_CAPTION).add("generate", {
        postId,
        brief,
        platforms,
      });
    }

    logger.info({ postId, platforms }, "[POSTS_ROUTE] Post queued");

    return reply.code(202).send({ postId, status: "queued", platforms });
  });

  app.get("/posts/:id", async (request, reply) => {
    const { id } = request.params as { id: string };
    const pool = getPool();

    const { rows } = await pool.query(
      `SELECT p.*,
        COALESCE(json_agg(json_build_object('platform', pi.platform, 'platformPostId', pi.platform_post_id))
          FILTER (WHERE pi.platform IS NOT NULL), '[]') as platform_ids
       FROM posts p
       LEFT JOIN posts_platform_ids pi ON pi.post_id = p.id
       WHERE p.id = $1
       GROUP BY p.id`,
      [id]
    );

    if (rows.length === 0) return reply.code(404).send({ error: "Post not found" });

    return rows[0];
  });
}
