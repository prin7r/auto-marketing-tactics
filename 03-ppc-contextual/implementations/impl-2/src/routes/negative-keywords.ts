import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { addCampaignNegativeKeywords } from "../clients/google-ads.js";
import { addNegativeKeywordsToSharedSet } from "../clients/yandex-direct.js";
import { logger } from "../lib/logger.js";

// ─── Schema ───────────────────────────────────────────────────────────────────

const SyncNegativesBody = z.object({
  keywords: z.array(z.string().min(1)).min(1).max(10_000),
  platforms: z
    .array(z.enum(["google", "yandex"]))
    .min(1)
    .default(["google", "yandex"]),
  /** Google Ads campaign ID to add negatives to */
  google_campaign_id: z.string().optional(),
  /** Yandex.Direct shared set ID */
  yandex_shared_set_id: z.number().int().positive().optional(),
  /** If true, deduplicate against existing negatives in DB first */
  deduplicate: z.boolean().default(true),
  source: z
    .enum(["manual", "sqr_mining", "api"])
    .default("api"),
});

type SyncNegativesBody = z.infer<typeof SyncNegativesBody>;

// ─── Routes ───────────────────────────────────────────────────────────────────

export async function negativeKeywordRoutes(
  app: FastifyInstance
): Promise<void> {
  /**
   * POST /negatives/sync
   * Propagate negative keywords across Google Ads + Yandex.Direct accounts.
   * Deduplicates against existing records by default.
   */
  app.post<{ Body: SyncNegativesBody }>("/negatives/sync", {
    handler: async (request, reply) => {
      const parsed = SyncNegativesBody.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({ error: parsed.error.flatten() });
      }

      const body = parsed.data;
      let keywordsToSync = body.keywords;

      // Deduplicate against existing negatives
      if (body.deduplicate) {
        const existing = await pool.query<{ keyword: string }>(
          "SELECT keyword FROM negative_keywords WHERE keyword = ANY($1)",
          [keywordsToSync]
        );
        const existingSet = new Set(existing.rows.map((r) => r.keyword));
        keywordsToSync = keywordsToSync.filter((kw) => !existingSet.has(kw));

        logger.info(
          {
            total: body.keywords.length,
            new: keywordsToSync.length,
            skipped_duplicates: body.keywords.length - keywordsToSync.length,
          },
          "[NEGATIVES] deduplicated negative keyword list"
        );
      }

      if (keywordsToSync.length === 0) {
        return reply.send({
          synced: 0,
          skipped: body.keywords.length,
          message: "All keywords already exist as negatives",
        });
      }

      const results: Record<string, { synced: number; errors: string[] }> = {};

      // Google Ads
      if (body.platforms.includes("google") && body.google_campaign_id) {
        const googleErrors: string[] = [];
        try {
          await addCampaignNegativeKeywords(
            body.google_campaign_id,
            keywordsToSync
          );
          results["google"] = { synced: keywordsToSync.length, errors: [] };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          googleErrors.push(msg);
          logger.error(
            { err, campaignId: body.google_campaign_id },
            "[NEGATIVES] Google Ads sync failed"
          );
          results["google"] = { synced: 0, errors: googleErrors };
        }
      } else if (body.platforms.includes("google")) {
        results["google"] = {
          synced: 0,
          errors: ["google_campaign_id required for Google Ads sync"],
        };
      }

      // Yandex.Direct
      if (body.platforms.includes("yandex") && body.yandex_shared_set_id) {
        const ydErrors: string[] = [];
        try {
          await addNegativeKeywordsToSharedSet(
            body.yandex_shared_set_id,
            keywordsToSync
          );
          results["yandex"] = { synced: keywordsToSync.length, errors: [] };
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          ydErrors.push(msg);
          logger.error(
            { err, sharedSetId: body.yandex_shared_set_id },
            "[NEGATIVES] Yandex.Direct sync failed"
          );
          results["yandex"] = { synced: 0, errors: ydErrors };
        }
      } else if (body.platforms.includes("yandex")) {
        results["yandex"] = {
          synced: 0,
          errors: ["yandex_shared_set_id required for Yandex sync"],
        };
      }

      // Persist to DB (only those that synced successfully to at least one platform)
      const successfulPlatforms = Object.entries(results)
        .filter(([, r]) => r.synced > 0)
        .map(([p]) => p);

      if (successfulPlatforms.length > 0 && keywordsToSync.length > 0) {
        const insertValues = keywordsToSync
          .map(
            (kw, i) =>
              `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`
          )
          .join(", ");

        const insertParams: unknown[] = keywordsToSync.flatMap((kw) => [
          kw,
          successfulPlatforms,
          body.source,
          body.google_campaign_id ?? null,
        ]);

        await pool
          .query(
            `INSERT INTO negative_keywords (keyword, platforms, source, campaign_id)
             VALUES ${insertValues}
             ON CONFLICT (keyword) DO UPDATE
               SET platforms = EXCLUDED.platforms,
                   updated_at = NOW()`,
            insertParams
          )
          .catch((err) => {
            logger.warn({ err }, "[NEGATIVES] failed to persist to DB");
          });
      }

      const totalSynced = Object.values(results).reduce(
        (sum, r) => sum + r.synced,
        0
      );

      return reply.send({
        synced: totalSynced,
        skipped: body.keywords.length - keywordsToSync.length,
        by_platform: results,
      });
    },
  });

  /**
   * GET /negatives
   * List all persisted negative keywords.
   */
  app.get<{
    Querystring: { platform?: string; limit?: string; offset?: string };
  }>("/negatives", {
    handler: async (request, reply) => {
      const limit = Math.min(
        1000,
        parseInt(request.query.limit ?? "100", 10)
      );
      const offset = parseInt(request.query.offset ?? "0", 10);
      const platform = request.query.platform;

      let sql =
        "SELECT * FROM negative_keywords";
      const params: unknown[] = [];

      if (platform) {
        params.push(platform);
        sql += ` WHERE $${params.length} = ANY(platforms)`;
      }

      sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
      params.push(limit, offset);

      const result = await pool.query(sql, params);
      return reply.send({
        data: result.rows,
        count: result.rows.length,
      });
    },
  });
}
