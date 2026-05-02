/**
 * Mention Ingest Worker — polls Brand24 + YouScan, dedupes, sentiment-scores
 * Runs on BullMQ. Job: "ingest-mentions"
 */

import { Worker, Job } from "bullmq";
import Redis from "ioredis";
import { Pool } from "pg";
import { Brand24Client } from "../clients/brand24.js";
import { YouScanClient } from "../clients/youscan.js";
import { analyzeSentiment } from "../lib/sentiment.js";
import { getLogger } from "../lib/logger.js";
import { getConfig } from "../config.js";

const log = getLogger().child({ module: "worker:mention-ingest" });

export interface IngestJob {
  brand24ProjectIds: string[];
  youScanTopicIds: string[];
  sinceMinutes?: number; // poll window, default 60
}

export function createMentionIngestWorker(opts: {
  redis: Redis;
  db: Pool;
  brand24: Brand24Client;
  youscan: YouScanClient;
}): Worker {
  return new Worker<IngestJob>(
    "mention-ingest",
    async (job: Job<IngestJob>) => {
      const config = getConfig();
      const sinceMinutes = job.data.sinceMinutes ?? 60;
      const since = new Date(Date.now() - sinceMinutes * 60 * 1000);

      const brand24ProjectIds =
        job.data.brand24ProjectIds ?? config.BRAND24_PROJECT_IDS;
      const youScanTopicIds =
        job.data.youScanTopicIds ?? config.YOUSCAN_TOPIC_IDS;

      log.info({ since: since.toISOString(), brand24ProjectIds, youScanTopicIds }, "mention ingest started");

      let totalIngested = 0;
      let totalDuped = 0;

      // ── Brand24 ──────────────────────────────────────────────────────────────
      for (const projectId of brand24ProjectIds) {
        const mentions = await opts.brand24.getMentions(projectId, since, 200);

        for (const m of mentions) {
          const sentiment = analyzeSentiment(m.text);

          try {
            await opts.db.query(
              `INSERT INTO mentions (id, source, external_id, project_id, url, text, author_name, author_url,
                  platform, language, reach, interactions,
                  sentiment_label, sentiment_score, sentiment_confidence, published_at)
               VALUES ($1,'brand24',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
               ON CONFLICT (source, external_id) DO NOTHING`,
              [
                m.id,
                m.id.replace("b24_", ""),
                projectId,
                m.url,
                m.text,
                m.authorName,
                m.authorUrl ?? null,
                null, // platform from Brand24 is inferred from URL
                m.language,
                m.reach,
                m.interactions,
                sentiment.label,
                sentiment.score,
                sentiment.confidence,
                new Date(m.publishedAt),
              ]
            );
            totalIngested++;
          } catch {
            totalDuped++;
          }
        }
        log.debug({ projectId, count: mentions.length }, "brand24 batch processed");
      }

      // ── YouScan ──────────────────────────────────────────────────────────────
      for (const topicId of youScanTopicIds) {
        const mentions = await opts.youscan.getMentions(topicId, since, 200);

        for (const m of mentions) {
          const sentiment = analyzeSentiment(m.text);

          try {
            await opts.db.query(
              `INSERT INTO mentions (id, source, external_id, project_id, url, text, author_name,
                  platform, language, reach, interactions,
                  sentiment_label, sentiment_score, sentiment_confidence, published_at)
               VALUES ($1,'youscan',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
               ON CONFLICT (source, external_id) DO NOTHING`,
              [
                m.id,
                m.id.replace("ys_", ""),
                topicId,
                m.url,
                m.text,
                m.authorName,
                m.platform,
                m.language,
                m.reach,
                0, // YouScan doesn't return interactions directly
                sentiment.label,
                sentiment.score,
                sentiment.confidence,
                new Date(m.publishedAt),
              ]
            );
            totalIngested++;
          } catch {
            totalDuped++;
          }
        }
        log.debug({ topicId, count: mentions.length }, "youscan batch processed");
      }

      log.info({ totalIngested, totalDuped }, "mention ingest complete");
      return { totalIngested, totalDuped };
    },
    {
      connection: opts.redis,
      concurrency: 1,
    }
  );
}
