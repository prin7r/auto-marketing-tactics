import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { checkUniqueness } from "../clients/text-ru.js";
import { generateContentBrief, scoreContent } from "../clients/surferseo.js";
import { query } from "../lib/db.js";
import { logger } from "../lib/logger.js";

const optimizeSchema = z.object({
  keyword: z.string().min(1),
  locale: z.string().default("en-US"),
  content: z.string().min(100).optional(),
  check_uniqueness: z.boolean().default(false),
});

export const contentRoutes: FastifyPluginAsync = async (fastify) => {
  /**
   * POST /content/optimize
   * Generates SurferSEO SERP brief + optional Text.ru uniqueness check.
   * Stores content_brief in DB.
   */
  fastify.post<{ Body: z.infer<typeof optimizeSchema> }>("/content/optimize", async (req, reply) => {
    const parseResult = optimizeSchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.code(400).send({ error: "Validation failed", details: parseResult.error.issues });
    }

    const { keyword, locale, content, check_uniqueness } = parseResult.data;

    logger.info({ keyword, locale }, "[CONTENT] Generating brief");

    // Always generate SurferSEO brief
    const brief = await generateContentBrief(keyword, locale);

    let contentScore: { score: number; missing_terms: string[]; over_used_terms: string[] } | null = null;
    if (content) {
      contentScore = await scoreContent(keyword, content, locale);
    }

    // Text.ru uniqueness check (async polling, only if requested)
    let uniquenessResult: { unique: number; text_uid: string } | null = null;
    if (check_uniqueness && content) {
      logger.info({ keyword }, "[CONTENT] Checking Text.ru uniqueness");
      const result = await checkUniqueness(content);
      uniquenessResult = { unique: result.unique, text_uid: result.text_uid };
    }

    // Persist brief to DB
    const dbRow = await query<{ id: number }>(
      `INSERT INTO content_briefs (keyword, locale, word_count_min, word_count_max,
         heading_target, image_target, nlp_terms, competitor_urls, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, NOW())
       RETURNING id`,
      [
        keyword,
        locale,
        brief.word_count_target.min,
        brief.word_count_target.max,
        brief.heading_target,
        brief.image_target,
        JSON.stringify(brief.nlp_terms),
        JSON.stringify(brief.competitor_urls),
      ]
    );

    const briefId = dbRow.rows[0]?.id;

    return reply.send({
      brief_id: briefId,
      keyword,
      locale,
      brief,
      content_score: contentScore,
      uniqueness: uniquenessResult,
    });
  });
};
