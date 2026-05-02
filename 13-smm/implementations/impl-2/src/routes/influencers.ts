/**
 * POST /influencers/vet — HypeAuditor influencer vetting
 */
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getPool } from "../lib/db.js";
import { getInfluencerReport, vetInfluencer } from "../clients/hypeauditor.js";
import { logger } from "../lib/logger.js";

const vetBodySchema = z.object({
  username: z.string().min(1),
  platform: z.enum(["instagram", "tiktok", "youtube"]),
});

export async function influencersRoutes(app: FastifyInstance) {
  app.post("/influencers/vet", async (request, reply) => {
    const body = vetBodySchema.safeParse(request.body);
    if (!body.success) {
      return reply.code(400).send({ error: body.error.flatten() });
    }

    const { username, platform } = body.data;

    logger.info(
      { username, platform },
      "[INFLUENCERS_ROUTE] Vetting influencer"
    );

    const report = await getInfluencerReport(username, platform);
    const vetting = vetInfluencer(report);

    const pool = getPool();
    await pool.query(
      `INSERT INTO influencers
         (id, username, platform, followers_count, engagement_rate,
          audience_quality_score, fake_followers_pct, approved, vet_reasons,
          contact_email, media_value_per_post, raw_report, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, NOW())
       ON CONFLICT (username, platform) DO UPDATE SET
         followers_count = EXCLUDED.followers_count,
         engagement_rate = EXCLUDED.engagement_rate,
         audience_quality_score = EXCLUDED.audience_quality_score,
         fake_followers_pct = EXCLUDED.fake_followers_pct,
         approved = EXCLUDED.approved,
         vet_reasons = EXCLUDED.vet_reasons,
         media_value_per_post = EXCLUDED.media_value_per_post,
         raw_report = EXCLUDED.raw_report,
         updated_at = NOW()`,
      [
        randomUUID(),
        username,
        platform,
        report.followersCount,
        report.engagementRate,
        report.audienceQualityScore,
        report.fakeFollowersPct,
        vetting.approved,
        JSON.stringify(vetting.reasons),
        report.contactEmail ?? null,
        report.mediaValue ?? null,
        JSON.stringify(report),
      ]
    );

    return reply.code(200).send({
      username,
      platform,
      report: {
        followersCount: report.followersCount,
        engagementRate: report.engagementRate,
        audienceQualityScore: report.audienceQualityScore,
        fakeFollowersPct: report.fakeFollowersPct,
        contactEmail: report.contactEmail,
        mediaValue: report.mediaValue,
      },
      vetting,
    });
  });

  app.get("/influencers", async (request, reply) => {
    const query = z
      .object({
        approved: z.coerce.boolean().optional(),
        platform: z.string().optional(),
        limit: z.coerce.number().default(50),
        offset: z.coerce.number().default(0),
      })
      .safeParse(request.query);

    if (!query.success) {
      return reply.code(400).send({ error: query.error.flatten() });
    }

    const pool = getPool();
    const conditions: string[] = [];
    const params: unknown[] = [];
    let idx = 1;

    if (query.data.approved !== undefined) {
      conditions.push(`approved = $${idx++}`);
      params.push(query.data.approved);
    }
    if (query.data.platform) {
      conditions.push(`platform = $${idx++}`);
      params.push(query.data.platform);
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await pool.query(
      `SELECT id, username, platform, followers_count, engagement_rate,
              audience_quality_score, fake_followers_pct, approved, vet_reasons,
              contact_email, media_value_per_post, created_at, updated_at
       FROM influencers ${where}
       ORDER BY audience_quality_score DESC
       LIMIT $${idx++} OFFSET $${idx}`,
      [...params, query.data.limit, query.data.offset]
    );

    return { data: rows };
  });
}
