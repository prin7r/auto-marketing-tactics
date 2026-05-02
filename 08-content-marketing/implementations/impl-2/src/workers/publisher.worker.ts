import { Worker, type Job } from "bullmq";
import { getConfig } from "../config.js";
import { getLogger } from "../lib/logger.js";
import { getGhostClient } from "../clients/ghost.js";
import { getStrapiClient } from "../clients/strapi.js";
import { getContentfulClient } from "../clients/contentful.js";
import { getDb } from "../db.js";

const log = getLogger("publisher.worker");

export const PUBLISHER_QUEUE = "publisher";

export type PublishTarget = "ghost" | "strapi" | "contentful";

export interface PublisherJobData {
  publicationId: string;
  draftId: string;
  target: PublishTarget;
  title: string;
  content: string;
  tags?: string[];
  metaDescription?: string;
  featureImage?: string;
}

export function startPublisherWorker(): Worker {
  const cfg = getConfig();

  const worker = new Worker<PublisherJobData>(
    PUBLISHER_QUEUE,
    async (job: Job<PublisherJobData>) => {
      const { publicationId, draftId, target, title, content, tags, metaDescription } = job.data;
      log.info({ publicationId, draftId, target }, "publish started");

      const db = getDb();
      let externalId = "";
      let publishedUrl = "";

      if (target === "ghost") {
        const ghost = getGhostClient();
        const result = await ghost.createPost({
          title,
          html: content,
          status: "published",
          tags: (tags ?? []).map((t) => ({ name: t })),
          meta_description: metaDescription,
          feature_image: job.data.featureImage,
        });
        externalId = result.id;
        publishedUrl = result.url;
      } else if (target === "strapi") {
        const strapi = getStrapiClient();
        const result = await strapi.createArticle({
          title,
          content,
          seo: { metaDescription },
          publishedAt: new Date().toISOString(),
        });
        externalId = result.documentId;
        publishedUrl = `${cfg.STRAPI_URL}/articles/${result.documentId}`;
      } else if (target === "contentful") {
        const cf = getContentfulClient();
        const entry = await cf.createEntry({
          contentTypeId: "article",
          fields: {
            title: { "en-US": title },
            body: { "en-US": content },
            tags: { "en-US": tags ?? [] },
          },
        });
        await cf.publishEntry(entry.id, entry.version);
        externalId = entry.id;
        publishedUrl = `https://app.contentful.com/spaces/${cfg.CONTENTFUL_SPACE_ID}/entries/${entry.id}`;
      } else {
        throw new Error(`Unknown publish target: ${target as string}`);
      }

      // Persist publication record — ФЗ-149: retain log ≥6 months
      await db.query(
        `UPDATE publications
         SET status = 'published',
             external_id = $1,
             published_url = $2,
             published_at = NOW(),
             updated_at = NOW()
         WHERE id = $3`,
        [externalId, publishedUrl, publicationId],
      );

      // Archive content copy for ФЗ-149 6-month retention
      await db.query(
        `INSERT INTO publication_archive (publication_id, draft_id, title, content, target, published_at, retain_until)
         VALUES ($1, $2, $3, $4, $5, NOW(), NOW() + INTERVAL '${cfg.PUBLICATION_LOG_RETENTION_DAYS} days')`,
        [publicationId, draftId, title, content, target],
      );

      log.info({ publicationId, target, externalId, publishedUrl }, "publish complete");
      return { publicationId, externalId, publishedUrl };
    },
    {
      connection: { url: cfg.REDIS_URL },
      concurrency: 3,
    },
  );

  worker.on("failed", (job, err) => {
    log.error({ jobId: job?.id, err }, "publisher job failed");
  });

  return worker;
}
