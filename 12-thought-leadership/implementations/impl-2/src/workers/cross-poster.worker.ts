import { Worker, Job } from "bullmq";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";
import { Platform } from "../lib/prompts.js";
import { getDb } from "../lib/db.js";
import { sharePost } from "../clients/linkedin.js";
import { postThread } from "../clients/twitter.js";
import { sendToChannel, sendAdminAlert } from "../clients/telegram-channel.js";
import { createDraft as vcruDraft } from "../clients/vcru.js";
import { saveDraft as habrDraft } from "../clients/habr.js";
import { submitPost as redditPost } from "../clients/reddit.js";

export interface CrossPostJob {
  postId: string;
  platform: Platform;
  text: string;
  title: string;
  subreddit?: string; // for Reddit
}

/** Platform-specific rate limits in ms between requests */
const RATE_LIMITS: Partial<Record<Platform, number>> = {
  linkedin: 2000,
  twitter: 5000,
  telegram: 1000,
  vcru: 3000,
  habr: 3000,
  reddit: 10_000,
};

/**
 * Cross-poster worker — dispatches repurposed content to each platform,
 * respecting rate limits. Updates scheduled_posts table with publish status.
 */
export function startCrossPosterWorker(): Worker {
  const worker = new Worker<CrossPostJob>(
    "cross-post",
    async (job: Job<CrossPostJob>) => {
      const { postId, platform, text, title, subreddit } = job.data;
      const db = await getDb();

      logger.info({ postId, platform }, "[CROSS-POSTER] Dispatching to platform");

      let publishedUrl: string | null = null;
      let externalId: string | null = null;
      let status = "published";

      try {
        switch (platform) {
          case "linkedin": {
            const res = await sharePost(text);
            publishedUrl = res.url;
            externalId = res.id;
            break;
          }
          case "twitter": {
            const res = await postThread(text);
            publishedUrl = res.firstTweetUrl;
            externalId = res.tweets[0]?.id ?? null;
            break;
          }
          case "telegram": {
            const res = await sendToChannel(text);
            externalId = String(res.messageId);
            publishedUrl = `https://t.me/${env.TG_CHANNEL_ID.replace("@", "")}/${res.messageId}`;
            break;
          }
          case "vcru": {
            const res = await vcruDraft({ title, content: text });
            publishedUrl = res.url;
            externalId = res.id ? String(res.id) : null;
            status = res.draft ? "draft" : "published";

            if (res.draft) {
              await sendAdminAlert(
                `📝 *VC.ru draft ready*\n\n*Title:* ${title}\n*URL:* ${res.url}\n\nContent preview:\n\`\`\`\n${text.slice(0, 400)}\n\`\`\``
              );
            }
            break;
          }
          case "habr": {
            const res = await habrDraft({ title, content: text });
            publishedUrl = res.url;
            externalId = res.id ? String(res.id) : null;
            status = res.draft ? "draft" : "published";

            if (res.draft) {
              await sendAdminAlert(
                `📝 *Habr draft ready*\n\n*Title:* ${title}\n*URL:* ${res.url}\n\nContent preview:\n\`\`\`\n${text.slice(0, 400)}\n\`\`\``
              );
            }
            break;
          }
          case "reddit": {
            const sub = subreddit ?? "Entrepreneur";
            const res = await redditPost(sub, title, text);
            publishedUrl = res.url;
            externalId = res.id;
            break;
          }
          default:
            logger.warn({ platform }, "[CROSS-POSTER] Unknown platform — skipping");
            return;
        }

        await db.query(
          `UPDATE scheduled_posts SET status = $1, published_url = $2, external_id = $3, published_at = NOW()
           WHERE post_id = $4 AND platform = $5`,
          [status, publishedUrl, externalId, postId, platform]
        );

        logger.info({ postId, platform, publishedUrl }, "[CROSS-POSTER] Published");
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        logger.error({ postId, platform, err: msg }, "[CROSS-POSTER] Failed");

        await db.query(
          `UPDATE scheduled_posts SET status = 'failed', error = $1 WHERE post_id = $2 AND platform = $3`,
          [msg, postId, platform]
        );
        throw err;
      }

      // Rate limiting pause
      const delay = RATE_LIMITS[platform] ?? 1000;
      await new Promise((resolve) => setTimeout(resolve, delay));
    },
    {
      connection: { url: env.REDIS_URL },
      concurrency: 3,
      limiter: { max: 10, duration: 60_000 },
    }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, "[CROSS-POSTER] Job failed");
  });

  return worker;
}
