import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { getPool } from "../db.js";
import { MetaClient } from "../clients/meta.js";
import { VkAdsClient } from "../clients/vk-ads.js";
import { TelegramAdsClient } from "../clients/telegram-ads.js";
import { LinkedInClient } from "../clients/linkedin.js";
import { TikTokClient } from "../clients/tiktok.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const createCampaignSchema = z.object({
  name: z.string().min(1).max(200),
  objective: z.enum([
    "CONVERSIONS",
    "TRAFFIC",
    "AWARENESS",
    "LEAD_GENERATION",
    "APP_INSTALLS",
  ]),
  platforms: z
    .array(z.enum(["meta", "vk", "telegram", "linkedin", "tiktok"]))
    .min(1),
  daily_budget_usd: z.number().positive(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  geo_targets: z
    .array(z.string())
    .describe("ISO 3166-1 alpha-2 country codes")
    .default(["US"]),
  // RU campaigns must not include 'meta' in platforms per ФЗ-38 compliance
  ru_market: z.boolean().default(false),
});

type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

export const campaignRoutes: FastifyPluginAsync = async (app) => {
  // POST /campaigns — create campaign across selected platforms
  app.post("/", async (req, reply) => {
    const body = createCampaignSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const input: CreateCampaignInput = body.data;

    // Guard: RU market must not use Meta (legal/policy restriction)
    if (input.ru_market && input.platforms.includes("meta")) {
      return reply.status(422).send({
        error:
          "Meta cannot be used for RU market campaigns. " +
          "Meta is blocked in Russia since March 2022. " +
          "Use vk, telegram for RU audiences.",
      });
    }

    const pool = getPool();
    const db = await pool.connect();

    try {
      await db.query("BEGIN");

      // Insert campaign record
      const campaignResult = await db.query<{ id: string }>(
        `INSERT INTO campaigns (name, objective, daily_budget_usd, start_date, end_date, geo_targets, ru_market, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'draft')
         RETURNING id`,
        [
          input.name,
          input.objective,
          input.daily_budget_usd,
          input.start_date,
          input.end_date ?? null,
          JSON.stringify(input.geo_targets),
          input.ru_market,
        ]
      );

      const campaignId = campaignResult.rows[0].id;
      const externalIds: Record<string, string> = {};

      // Create on each platform
      for (const platform of input.platforms) {
        let externalId: string | null = null;

        try {
          switch (platform) {
            case "meta": {
              const meta = new MetaClient();
              const res = await meta.createCampaign({
                name: input.name,
                objective: mapObjectiveMeta(input.objective),
                status: "PAUSED",
                special_ad_categories: [],
              });
              externalId = res.id;
              break;
            }
            case "vk": {
              const vk = new VkAdsClient();
              const res = await vk.createCampaign({
                name: input.name,
                type: "normal",
                status: 0,
                day_limit: String(Math.round(input.daily_budget_usd * 90)), // rough RUB conversion
              });
              externalId = String(res.id);
              break;
            }
            case "telegram": {
              const tg = new TelegramAdsClient();
              const res = await tg.createCampaign({
                name: input.name,
                daily_budget_eur: Math.round(input.daily_budget_usd * 0.93),
              });
              externalId = res.id;
              break;
            }
            case "linkedin": {
              const li = new LinkedInClient();
              const res = await li.createCampaignGroup({
                name: input.name,
                status: "PAUSED",
                runSchedule: {
                  start: new Date(input.start_date).getTime(),
                },
              });
              externalId = res.id;
              break;
            }
            case "tiktok": {
              const tt = new TikTokClient();
              const res = await tt.createCampaign({
                campaign_name: input.name,
                objective_type: mapObjectiveTikTok(input.objective),
                operation_status: "DISABLE",
                budget_mode: "BUDGET_MODE_DAY",
                budget: input.daily_budget_usd,
              });
              externalId = res.campaign_id;
              break;
            }
          }

          if (externalId) {
            externalIds[platform] = externalId;
            await db.query(
              `INSERT INTO campaign_platform_refs (campaign_id, platform, external_id)
               VALUES ($1, $2, $3)`,
              [campaignId, platform, externalId]
            );
          }
        } catch (err) {
          logger.warn(
            { err, platform, campaignId },
            `[CAMPAIGNS] Platform ${platform} creation failed, continuing`
          );
        }
      }

      await db.query(
        `UPDATE campaigns SET status = 'active' WHERE id = $1`,
        [campaignId]
      );

      await db.query("COMMIT");

      return reply.status(201).send({
        id: campaignId,
        name: input.name,
        platforms: input.platforms,
        external_ids: externalIds,
        status: "active",
      });
    } catch (err) {
      await db.query("ROLLBACK");
      logger.error({ err }, "[CAMPAIGNS] Transaction failed");
      return reply.status(500).send({ error: "Internal server error" });
    } finally {
      db.release();
    }
  });

  // GET /campaigns/:id
  app.get<{ Params: { id: string } }>("/:id", async (req, reply) => {
    const pool = getPool();
    const result = await pool.query(
      `SELECT c.*,
              json_agg(json_build_object('platform', cpr.platform, 'external_id', cpr.external_id)) AS platform_refs
       FROM campaigns c
       LEFT JOIN campaign_platform_refs cpr ON cpr.campaign_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [req.params.id]
    );

    if (!result.rows.length) {
      return reply.status(404).send({ error: "Campaign not found" });
    }

    return reply.send(result.rows[0]);
  });
};

function mapObjectiveMeta(obj: string): string {
  const map: Record<string, string> = {
    CONVERSIONS: "OUTCOME_SALES",
    TRAFFIC: "OUTCOME_TRAFFIC",
    AWARENESS: "OUTCOME_AWARENESS",
    LEAD_GENERATION: "OUTCOME_LEADS",
    APP_INSTALLS: "OUTCOME_APP_PROMOTION",
  };
  return map[obj] ?? "OUTCOME_TRAFFIC";
}

function mapObjectiveTikTok(obj: string): string {
  const map: Record<string, string> = {
    CONVERSIONS: "CONVERSIONS",
    TRAFFIC: "TRAFFIC",
    AWARENESS: "REACH",
    LEAD_GENERATION: "LEAD_GENERATION",
    APP_INSTALLS: "APP_INSTALL",
  };
  return map[obj] ?? "TRAFFIC";
}
