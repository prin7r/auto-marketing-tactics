import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { getPool } from "../db.js";
import { MetaClient } from "../clients/meta.js";
import { VkAdsClient } from "../clients/vk-ads.js";
import { EridOrdClient } from "../clients/erid-ord.js";
import { logger } from "../lib/logger.js";

const createCreativeSchema = z.object({
  name: z.string().min(1).max(200),
  platform: z.enum(["meta", "vk", "telegram", "linkedin", "tiktok"]),
  image_url: z.string().url().optional(),
  video_url: z.string().url().optional(),
  headline: z.string().max(255),
  body_text: z.string().max(2000),
  call_to_action: z.string().default("LEARN_MORE"),
  destination_url: z.string().url(),
  // Set to true for any creative targeting RU audience — triggers ERID registration
  ru_audience: z.boolean().default(false),
  advertiser_name: z.string().optional(), // Required for ERID
});

export const creativeRoutes: FastifyPluginAsync = async (app) => {
  // POST /creatives — upload creative, register ERID if ru_audience
  app.post("/", async (req, reply) => {
    const body = createCreativeSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const input = body.data;

    if (input.ru_audience && !input.advertiser_name) {
      return reply.status(422).send({
        error: "advertiser_name is required for RU audience creatives (ФЗ-38 ERID compliance)",
      });
    }

    const pool = getPool();
    const db = await pool.connect();

    try {
      await db.query("BEGIN");

      // Insert creative
      const result = await db.query<{ id: string }>(
        `INSERT INTO creatives (name, platform, image_url, video_url, headline, body_text, cta, destination_url, ru_audience, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'draft')
         RETURNING id`,
        [
          input.name,
          input.platform,
          input.image_url ?? null,
          input.video_url ?? null,
          input.headline,
          input.body_text,
          input.call_to_action,
          input.destination_url,
          input.ru_audience,
        ]
      );

      const creativeId = result.rows[0].id;
      let eridToken: string | null = null;

      // ERID registration for RU creatives (ФЗ-38)
      if (input.ru_audience) {
        const ord = new EridOrdClient();
        try {
          const eridResult = await ord.registerCreative({
            advertiser_name: input.advertiser_name!,
            creative_name: input.name,
            creative_text: input.body_text,
            destination_url: input.destination_url,
            platform: input.platform,
          });

          eridToken = eridResult.erid_token;

          await db.query(
            `INSERT INTO erid_registrations (creative_id, erid_token, ord_provider, status, registered_at)
             VALUES ($1, $2, $3, 'registered', NOW())`,
            [creativeId, eridToken, eridResult.provider]
          );

          logger.info(
            { creativeId, eridToken },
            "[CREATIVES] ERID registered for RU creative"
          );
        } catch (err) {
          logger.error({ err, creativeId }, "[CREATIVES] ERID registration failed");
          await db.query("ROLLBACK");
          return reply.status(502).send({
            error: "ERID registration failed. Cannot publish RU creative without ERID token.",
          });
        }
      }

      // Upload to platform
      let externalId: string | null = null;
      try {
        if (input.platform === "meta") {
          const meta = new MetaClient();
          // For Meta: inject ERID into body if present (shouldn't happen but safe)
          const bodyText = eridToken
            ? `${input.body_text}\n\nРеклама. Erid: ${eridToken}`
            : input.body_text;

          const res = await meta.createAdCreative({
            name: input.name,
            object_story_spec: {
              link_data: {
                link: input.destination_url,
                message: bodyText,
                name: input.headline,
                call_to_action: { type: input.call_to_action },
                ...(input.image_url ? { picture: input.image_url } : {}),
              },
            },
          });
          externalId = res.id;
        } else if (input.platform === "vk") {
          const vk = new VkAdsClient();
          // VK: ERID token MUST be appended to ad text
          const adText = eridToken
            ? `${input.body_text}\n\nРеклама. Erid: ${eridToken}`
            : input.body_text;

          const res = await vk.createAd({
            name: input.name,
            body: adText,
            title: input.headline,
            link_url: input.destination_url,
          });
          externalId = String(res.id);
        }
        // Telegram, LinkedIn, TikTok creative upload varies significantly by ad format
        // These are handled by their respective campaign setup flows
      } catch (err) {
        logger.warn({ err, platform: input.platform }, "[CREATIVES] Platform upload failed");
      }

      await db.query(
        `UPDATE creatives SET status = 'active', external_id = $2 WHERE id = $1`,
        [creativeId, externalId]
      );

      await db.query("COMMIT");

      return reply.status(201).send({
        id: creativeId,
        external_id: externalId,
        erid_token: eridToken,
        platform: input.platform,
        status: "active",
        ru_audience: input.ru_audience,
        compliance: input.ru_audience
          ? { erid: eridToken, label: `Реклама. Erid: ${eridToken}` }
          : null,
      });
    } catch (err) {
      await db.query("ROLLBACK");
      logger.error({ err }, "[CREATIVES] Transaction failed");
      return reply.status(500).send({ error: "Internal server error" });
    } finally {
      db.release();
    }
  });

  // GET /creatives/approval-status — check approval status on all platforms
  app.get("/approval-status", async (_req, reply) => {
    const pool = getPool();
    const result = await pool.query(
      `SELECT c.id, c.name, c.platform, c.status, c.external_id,
              e.erid_token, e.status AS erid_status
       FROM creatives c
       LEFT JOIN erid_registrations e ON e.creative_id = c.id
       ORDER BY c.created_at DESC
       LIMIT 100`
    );

    return reply.send({ creatives: result.rows });
  });
};
