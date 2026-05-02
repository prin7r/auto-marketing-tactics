import { FastifyInstance } from "fastify";
import { Queue } from "bullmq";
import { z } from "zod";
import { env } from "../config.js";
import { getDb } from "../lib/db.js";
import crypto from "crypto";
import { Platform } from "../lib/prompts.js";

const createPostSchema = z.object({
  title: z.string().min(1).max(300),
  content: z.string().min(50),
  /** Pass pre-generated platform texts to skip repurposing */
  variants: z
    .record(
      z.enum(["linkedin", "twitter", "vcru", "habr", "telegram", "reddit", "medium"]),
      z.string()
    )
    .optional(),
  platforms: z
    .array(
      z.enum(["linkedin", "twitter", "vcru", "habr", "telegram", "reddit", "medium"])
    )
    .min(1),
  scheduleAt: z.string().datetime().optional(),
  redditSubreddit: z.string().optional(),
});

export async function postsRoutes(app: FastifyInstance): Promise<void> {
  const crossPostQueue = new Queue("cross-post", { connection: { url: env.REDIS_URL } });
  const repurposeQueue = new Queue("repurpose", { connection: { url: env.REDIS_URL } });

  /**
   * POST /posts
   * One source → fan-out to selected platforms.
   * If `variants` supplied: enqueues cross-post directly.
   * Otherwise: enqueues repurpose (which triggers cross-post after).
   */
  app.post("/posts", async (req, reply) => {
    const body = createPostSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { title, content, variants, platforms, scheduleAt, redditSubreddit } = body.data;
    const postId = crypto.randomUUID();
    const db = await getDb();

    await db.query(
      `INSERT INTO posts (post_id, title, content, platforms, created_at)
       VALUES ($1, $2, $3, $4, NOW())`,
      [postId, title, content, platforms]
    );

    const delay = scheduleAt
      ? Math.max(0, new Date(scheduleAt).getTime() - Date.now())
      : 0;

    if (variants && Object.keys(variants).length > 0) {
      // Pre-generated: store and cross-post immediately
      for (const [platform, text] of Object.entries(variants) as [Platform, string][]) {
        await db.query(
          `INSERT INTO repurposes (post_id, platform, repurposed_text, char_count, within_limits, created_at)
           VALUES ($1, $2, $3, $4, true, NOW())
           ON CONFLICT (post_id, platform) DO NOTHING`,
          [postId, platform, text, text.length]
        );
        await db.query(
          `INSERT INTO scheduled_posts (post_id, platform, status, scheduled_at)
           VALUES ($1, $2, 'pending', $3)`,
          [postId, platform, scheduleAt ? new Date(scheduleAt) : new Date()]
        );
        await crossPostQueue.add(
          `cross-${platform}`,
          { postId, platform, text, title, subreddit: redditSubreddit },
          { delay, removeOnComplete: 100 }
        );
      }
    } else {
      // No variants: run repurposer first
      for (const platform of platforms) {
        await db.query(
          `INSERT INTO scheduled_posts (post_id, platform, status, scheduled_at)
           VALUES ($1, $2, 'pending', $3)`,
          [postId, platform, scheduleAt ? new Date(scheduleAt) : new Date()]
        );
      }
      await repurposeQueue.add(
        "repurpose",
        { postId, title, content, platforms },
        { jobId: postId, delay, removeOnComplete: 50 }
      );
    }

    return reply.status(202).send({
      postId,
      platforms,
      status: "queued",
      scheduledAt: scheduleAt ?? new Date().toISOString(),
    });
  });

  /**
   * GET /posts — list recent posts with platform statuses
   */
  app.get("/posts", async (_req, reply) => {
    const db = await getDb();
    const { rows } = await db.query(
      `SELECT p.post_id, p.title, p.platforms, p.created_at,
              json_agg(json_build_object(
                'platform', sp.platform,
                'status', sp.status,
                'published_url', sp.published_url,
                'published_at', sp.published_at
              )) AS platform_statuses
       FROM posts p
       LEFT JOIN scheduled_posts sp USING (post_id)
       GROUP BY p.post_id, p.title, p.platforms, p.created_at
       ORDER BY p.created_at DESC
       LIMIT 50`
    );
    return reply.send({ posts: rows });
  });
}
