import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import { Queue } from "bullmq";
import { HypeAuditorClient } from "../clients/hypeauditor.js";
import { MtsOrdClient } from "../clients/mts-ord.js";
import { getLogger } from "../lib/logger.js";

const log = getLogger().child({ module: "route:influencers" });

const VetInfluencerSchema = z.object({
  username: z.string().min(1),
  platform: z.enum(["instagram", "youtube", "tiktok", "vk", "telegram"]),
  contactEmail: z.string().email().optional(),
  contactTelegram: z.string().optional(),
  minAqs: z.number().optional().default(60),
  maxFakePercent: z.number().optional().default(20),
});

const RegisterCampaignSchema = z.object({
  campaignId: z.string().uuid(),
  influencerId: z.string().uuid(),
  mtsContractId: z.string().min(1),
  advertiserId: z.string().min(1),
  advertiserLegal: z.string().min(1),
  creativeTitle: z.string().min(1),
  creativeText: z.string().min(10),
  mediaUrls: z.array(z.string().url()).optional(),
  platform: z.string().min(1),
  targetUrl: z.string().url().optional(),
});

export async function influencerRoutes(
  app: FastifyInstance,
  opts: {
    db: Pool;
    hypeauditor: HypeAuditorClient;
    mtsOrd: MtsOrdClient;
    eridQueue: Queue;
    fraudQueue: Queue;
  }
): Promise<void> {
  /**
   * POST /influencers/vet — HypeAuditor audience quality check + TrendHERO fraud check
   */
  app.post("/influencers/vet", async (req, reply) => {
    const body = VetInfluencerSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    // Fetch HypeAuditor report
    const audit = await opts.hypeauditor.getInfluencerReport(
      body.data.username,
      body.data.platform
    );

    const passed = opts.hypeauditor.isQualityInfluencer(audit, {
      minAqs: body.data.minAqs,
      maxFakePercent: body.data.maxFakePercent,
    });

    // Upsert influencer
    const result = await opts.db.query(
      `INSERT INTO influencers (username, platform, followers_count, engagement_rate,
          aqs_score, fake_follower_percent, brand_fit_score,
          demographics_top_country, contact_email, contact_telegram,
          vetted, vetted_at, vet_passed)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,TRUE,NOW(),$11)
       ON CONFLICT (username, platform) DO UPDATE SET
         followers_count = EXCLUDED.followers_count,
         engagement_rate = EXCLUDED.engagement_rate,
         aqs_score = EXCLUDED.aqs_score,
         fake_follower_percent = EXCLUDED.fake_follower_percent,
         brand_fit_score = EXCLUDED.brand_fit_score,
         demographics_top_country = EXCLUDED.demographics_top_country,
         vetted = TRUE,
         vetted_at = NOW(),
         vet_passed = EXCLUDED.vet_passed,
         updated_at = NOW()
       RETURNING *`,
      [
        body.data.username,
        body.data.platform,
        audit.followersCount,
        audit.engagementRate,
        audit.audienceQualityScore,
        audit.fakeFollowerPercent,
        audit.brandFitScore ?? null,
        audit.demographicsTopCountry ?? null,
        body.data.contactEmail ?? null,
        body.data.contactTelegram ?? null,
        passed,
      ]
    );

    const influencer = result.rows[0]!;

    // Enqueue TrendHERO fraud check for deeper verification
    await opts.fraudQueue.add("fraud-check", {
      influencerId: influencer.id,
      username: body.data.username,
      platform: body.data.platform,
    });

    log.info(
      { username: body.data.username, passed, aqs: audit.audienceQualityScore },
      "influencer vetted"
    );
    return reply.status(201).send({ ...influencer, hypeauditorAudit: audit });
  });

  /**
   * POST /influencers/campaigns — Register ERID via МТС ОРД
   * MANDATORY: Every RU influencer post must have ERID before publishing (ФЗ-38)
   */
  app.post("/influencers/campaigns", async (req, reply) => {
    const body = RegisterCampaignSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    // Verify influencer passed vetting
    const influencerResult = await opts.db.query(
      "SELECT * FROM influencers WHERE id = $1",
      [body.data.influencerId]
    );
    if (influencerResult.rows.length === 0) {
      return reply.status(404).send({ error: "influencer not found — vet first" });
    }
    if (!influencerResult.rows[0]!.vet_passed) {
      return reply.status(422).send({
        error: "influencer failed quality vetting — cannot register campaign",
        details: "Run POST /influencers/vet first and ensure vet_passed = true",
      });
    }

    // Register creative with МТС ОРД — get ERID token
    const creative = await opts.mtsOrd.registerCreative({
      contractId: body.data.mtsContractId,
      advertiserId: body.data.advertiserId,
      title: body.data.creativeTitle,
      text: body.data.creativeText,
      mediaUrls: body.data.mediaUrls,
      platform: body.data.platform,
      targetUrl: body.data.targetUrl,
    });

    // Build mandatory disclosure string
    const disclosure = MtsOrdClient.buildDisclosure(
      creative.eridToken,
      body.data.advertiserLegal
    );

    // Save to DB
    const result = await opts.db.query(
      `INSERT INTO erid_registrations (
         campaign_id, influencer_id, mts_contract_id, mts_creative_id,
         erid_token, advertiser_legal, creative_text, media_urls,
         platform, registration_status, erid_disclosure)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
       RETURNING *`,
      [
        body.data.campaignId,
        body.data.influencerId,
        body.data.mtsContractId,
        creative.creativeId,
        creative.eridToken,
        body.data.advertiserLegal,
        body.data.creativeText,
        body.data.mediaUrls ?? [],
        body.data.platform,
        creative.status,
        disclosure,
      ]
    );

    log.info(
      {
        eridToken: creative.eridToken,
        campaignId: body.data.campaignId,
        influencerId: body.data.influencerId,
        status: creative.status,
      },
      "ERID registered via МТС ОРД (ФЗ-38 compliant)"
    );

    return reply.status(201).send({
      ...result.rows[0],
      disclosure,
      note: "Include the disclosure string in the influencer post BEFORE publishing",
    });
  });

  /**
   * GET /influencers — List influencers with fraud scores
   */
  app.get("/influencers", async (req, reply) => {
    const query = z.object({
      vet_passed: z.coerce.boolean().optional(),
      platform: z.string().optional(),
      limit: z.coerce.number().int().min(1).max(200).optional().default(50),
      offset: z.coerce.number().int().min(0).optional().default(0),
    }).safeParse(req.query);
    if (!query.success) return reply.status(400).send({ error: query.error.flatten() });

    const result = await opts.db.query(
      `SELECT * FROM v_influencer_fraud_score
       WHERE ($1::boolean IS NULL OR vet_passed = $1)
         AND ($2::text IS NULL OR platform = $2)
       ORDER BY combined_fake_pct ASC
       LIMIT $3 OFFSET $4`,
      [query.data.vet_passed ?? null, query.data.platform ?? null, query.data.limit, query.data.offset]
    );

    return reply.send({ count: result.rowCount, items: result.rows });
  });

  /**
   * GET /influencers/erid/:campaignId — ERID compliance for a campaign
   */
  app.get<{ Params: { campaignId: string } }>(
    "/influencers/erid/:campaignId",
    async (req, reply) => {
      const result = await opts.db.query(
        `SELECT e.*, i.username, i.platform AS influencer_platform
         FROM erid_registrations e
         JOIN influencers i ON i.id = e.influencer_id
         WHERE e.campaign_id = $1
         ORDER BY e.registered_at DESC`,
        [req.params.campaignId]
      );
      return reply.send({ count: result.rowCount, items: result.rows });
    }
  );
}
