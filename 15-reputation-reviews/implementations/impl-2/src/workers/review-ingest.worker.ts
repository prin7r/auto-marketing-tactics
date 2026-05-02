/**
 * Review Ingest Worker — polls all platforms hourly, dedupes, sentiment-scores.
 * BullMQ repeatable job: every 60 minutes per location.
 */
import { Worker, Queue, type Job } from "bullmq";
import type { Pool } from "pg";
import type Redis from "ioredis";
import { logger } from "../lib/logger.js";
import { analyzeSentiment } from "../lib/sentiment.js";
import { fetchReviews as gbpFetch, normalizeGbpReview } from "../clients/gbp.js";
import { fetchReviews as yandexFetch, normalizeYandexReview } from "../clients/yandex-maps.js";
import { fetchReviews as dgisFetch, normalizeDgisReview } from "../clients/dgis.js";
import { fetchReviews as tpFetch, normalizeTrustpilotReview } from "../clients/trustpilot.js";
import { fetchReviews as g2Fetch, normalizeG2Review } from "../clients/g2.js";
import { fetchReviews as birdeyeFetch, normalizeBirdeyeReview } from "../clients/birdeye.js";
import { fetchReviews as otzovikFetch, normalizeOtzovikReview } from "../clients/otzovik.js";

export interface IngestJobData {
  locationId: string;
}

type NormalizedReview = ReturnType<typeof normalizeGbpReview>;

/** Scrub PII from raw_data per ФЗ-152 */
function scrubPii(rawData: unknown): unknown {
  if (!rawData || typeof rawData !== "object") return rawData;
  const scrubbed = JSON.parse(JSON.stringify(rawData)) as Record<string, unknown>;
  // Remove known PII fields from API payloads
  const piiKeys = ["email", "phone", "uid", "profilePhotoUrl", "consumer_email"];
  function deepScrub(obj: Record<string, unknown>): void {
    for (const key of Object.keys(obj)) {
      if (piiKeys.includes(key)) {
        obj[key] = "[REDACTED]";
      } else if (obj[key] && typeof obj[key] === "object") {
        deepScrub(obj[key] as Record<string, unknown>);
      }
    }
  }
  deepScrub(scrubbed);
  return scrubbed;
}

async function upsertReview(db: Pool, r: NormalizedReview): Promise<"inserted" | "skipped"> {
  const sentiment = analyzeSentiment(r.text, r.rating);

  const result = await db.query(
    `INSERT INTO reviews (
      location_id, platform, external_id, rating, text,
      reviewer_display_name, sentiment_score, sentiment_label, sentiment_confidence, lang,
      has_platform_reply, published_at, raw_data
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
    ON CONFLICT (platform, external_id) DO UPDATE SET
      rating = EXCLUDED.rating,
      text = EXCLUDED.text,
      has_platform_reply = EXCLUDED.has_platform_reply,
      sentiment_score = EXCLUDED.sentiment_score,
      sentiment_label = EXCLUDED.sentiment_label,
      updated_at = NOW()
    RETURNING xmax`,
    [
      r.locationId, r.platform, r.externalId, r.rating, r.text,
      r.reviewerDisplayName,
      sentiment.score, sentiment.label, sentiment.confidence,
      sentiment.lang,
      r.hasReply, r.publishedAt,
      JSON.stringify(scrubPii(r.rawData)),
    ]
  );

  // xmax = 0 means INSERT (new row), non-zero means UPDATE
  return (result.rows[0] as { xmax: string }).xmax === "0" ? "inserted" : "skipped";
}

async function fetchAllForLocation(locationId: string, db: Pool, redis: Redis) {
  const locResult = await db.query("SELECT * FROM locations WHERE id = $1 AND is_active = TRUE", [locationId]);
  if (!locResult.rows.length) return [];

  const loc = locResult.rows[0] as {
    gbp_location_name: string | null;
    yandex_business_id: string | null;
    dgis_object_id: string | null;
    trustpilot_business_unit: string | null;
    g2_product_id: string | null;
    birdeye_business_id: string | null;
    otzovik_product_slug: string | null;
  };

  const results: NormalizedReview[] = [];
  const errors: string[] = [];

  const tasks: Promise<void>[] = [];

  if (loc.gbp_location_name) {
    tasks.push(
      gbpFetch(loc.gbp_location_name)
        .then(reviews => reviews.forEach(r => results.push(normalizeGbpReview(r, locationId))))
        .catch(e => errors.push(`GBP: ${(e as Error).message}`))
    );
  }

  if (loc.yandex_business_id) {
    tasks.push(
      yandexFetch(loc.yandex_business_id)
        .then(reviews => reviews.forEach(r => results.push(normalizeYandexReview(r, locationId))))
        .catch(e => errors.push(`Yandex: ${(e as Error).message}`))
    );
  }

  if (loc.dgis_object_id) {
    tasks.push(
      dgisFetch(loc.dgis_object_id)
        .then(reviews => reviews.forEach(r => results.push(normalizeDgisReview(r, locationId))))
        .catch(e => errors.push(`2GIS: ${(e as Error).message}`))
    );
  }

  if (loc.trustpilot_business_unit) {
    tasks.push(
      tpFetch(loc.trustpilot_business_unit)
        .then(reviews => reviews.forEach(r => results.push(normalizeTrustpilotReview(r, locationId))))
        .catch(e => errors.push(`Trustpilot: ${(e as Error).message}`))
    );
  }

  if (loc.g2_product_id) {
    tasks.push(
      g2Fetch(loc.g2_product_id)
        .then(reviews => reviews.forEach(r => results.push(normalizeG2Review(r, locationId))))
        .catch(e => errors.push(`G2: ${(e as Error).message}`))
    );
  }

  if (loc.birdeye_business_id) {
    tasks.push(
      birdeyeFetch(loc.birdeye_business_id)
        .then(reviews => reviews.forEach(r => results.push(normalizeBirdeyeReview(r, locationId))))
        .catch(e => errors.push(`Birdeye: ${(e as Error).message}`))
    );
  }

  if (loc.otzovik_product_slug) {
    tasks.push(
      otzovikFetch(loc.otzovik_product_slug, redis)
        .then(reviews => reviews.forEach(r => results.push(normalizeOtzovikReview(r, locationId))))
        .catch(e => errors.push(`Otzovik: ${(e as Error).message}`))
    );
  }

  await Promise.allSettled(tasks);

  if (errors.length) {
    logger.warn({ locationId, errors }, "Some platform fetches failed");
  }

  return results;
}

export function startReviewIngestWorker(db: Pool, redis: Redis, alertQueue: Queue): Worker {
  const worker = new Worker<IngestJobData>(
    "review-ingest",
    async (job: Job<IngestJobData>) => {
      const { locationId } = job.data;
      logger.info({ locationId }, "[INGEST] Starting review ingest");

      const reviews = await fetchAllForLocation(locationId, db, redis);
      let inserted = 0;
      let updated = 0;

      for (const review of reviews) {
        const outcome = await upsertReview(db, review);
        if (outcome === "inserted") {
          inserted++;
          // Enqueue alert check for new reviews
          await alertQueue.add("check-alert", { reviewId: review.externalId, platform: review.platform }, {
            attempts: 2,
          });
        } else {
          updated++;
        }
      }

      logger.info({ locationId, inserted, updated }, "[INGEST] Ingest complete");
      return { inserted, updated };
    },
    { connection: redis, concurrency: 3 }
  );

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "[INGEST] Review ingest job failed");
  });

  return worker;
}

/** Schedule hourly ingest for all active locations */
export async function scheduleIngestJobs(db: Pool, queue: Queue): Promise<void> {
  const result = await db.query("SELECT id FROM locations WHERE is_active = TRUE");
  for (const row of result.rows as { id: string }[]) {
    await queue.add(
      "ingest-location",
      { locationId: row.id },
      {
        repeat: { every: 60 * 60 * 1000 }, // every 1 hour
        jobId: `ingest-${row.id}`,
      }
    );
    logger.info({ locationId: row.id }, "[INGEST] Scheduled hourly ingest");
  }
}
