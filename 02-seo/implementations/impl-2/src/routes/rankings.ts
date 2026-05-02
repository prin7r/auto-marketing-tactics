import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { query } from "../lib/db.js";
import { logger } from "../lib/logger.js";

const dailyQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  limit: z.coerce.number().int().min(1).max(1000).default(100),
  min_impressions: z.coerce.number().int().min(0).default(0),
});

export const rankingsRoutes: FastifyPluginAsync = async (fastify) => {
  /**
   * GET /rankings/daily
   * Returns merged GSC + Яндекс.Вебмастер positions for the given date.
   * Defaults to latest available date.
   */
  fastify.get("/rankings/daily", async (req, reply) => {
    const parseResult = dailyQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return reply.code(400).send({ error: "Validation failed", details: parseResult.error.issues });
    }

    const { date, limit, min_impressions } = parseResult.data;

    // Determine target date
    let targetDate = date;
    if (!targetDate) {
      const latest = await query<{ max: string }>(
        `SELECT GREATEST(
           (SELECT MAX(date) FROM rankings_gsc),
           (SELECT MAX(date) FROM rankings_yandex)
         ) as max`
      );
      targetDate = latest.rows[0]?.max ?? new Date().toISOString().slice(0, 10);
    }

    logger.debug({ date: targetDate, limit }, "[RANKINGS] Fetching daily rankings");

    // GSC data
    const gscRows = await query<{
      query: string;
      page: string;
      position: number;
      clicks: number;
      impressions: number;
      country: string;
    }>(
      `SELECT query, page, position, clicks, impressions, country
       FROM rankings_gsc
       WHERE date = $1 AND impressions >= $2
       ORDER BY impressions DESC LIMIT $3`,
      [targetDate, min_impressions, limit]
    );

    // Yandex data
    const yandexRows = await query<{
      query: string;
      position: number;
      clicks: number;
      shows: number;
    }>(
      `SELECT query, position, clicks, shows
       FROM rankings_yandex
       WHERE date = $1 AND shows >= $2
       ORDER BY shows DESC LIMIT $3`,
      [targetDate, min_impressions, limit]
    );

    // Merge by query keyword
    const merged = new Map<string, {
      keyword: string;
      gsc_position: number | null;
      gsc_clicks: number | null;
      gsc_impressions: number | null;
      yandex_position: number | null;
      yandex_clicks: number | null;
      yandex_shows: number | null;
    }>();

    for (const row of gscRows.rows) {
      merged.set(row.query, {
        keyword: row.query,
        gsc_position: row.position,
        gsc_clicks: row.clicks,
        gsc_impressions: row.impressions,
        yandex_position: null,
        yandex_clicks: null,
        yandex_shows: null,
      });
    }

    for (const row of yandexRows.rows) {
      const existing = merged.get(row.query);
      if (existing) {
        existing.yandex_position = row.position;
        existing.yandex_clicks = row.clicks;
        existing.yandex_shows = row.shows;
      } else {
        merged.set(row.query, {
          keyword: row.query,
          gsc_position: null,
          gsc_clicks: null,
          gsc_impressions: null,
          yandex_position: row.position,
          yandex_clicks: row.clicks,
          yandex_shows: row.shows,
        });
      }
    }

    return reply.send({
      date: targetDate,
      total: merged.size,
      rankings: Array.from(merged.values()),
    });
  });

  /**
   * GET /rankings/opportunities
   * Top keywords with position > 10 and high volume (delegate to DB view).
   */
  fastify.get("/rankings/opportunities", async (_req, reply) => {
    const rows = await query(
      `SELECT * FROM v_top_opportunities ORDER BY opportunity_score DESC LIMIT 50`
    );
    return reply.send({ opportunities: rows.rows });
  });
};
