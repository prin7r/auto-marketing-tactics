import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { getPool } from "../db.js";
import { MetaClient } from "../clients/meta.js";
import { VkAdsClient } from "../clients/vk-ads.js";
import { LinkedInClient } from "../clients/linkedin.js";
import { TikTokClient } from "../clients/tiktok.js";
import { audienceHasherQueue } from "../workers/audience-hasher.worker.js";
import { logger } from "../lib/logger.js";

const customAudienceSchema = z.object({
  name: z.string().min(1),
  platforms: z.array(z.enum(["meta", "vk", "linkedin", "tiktok"])).min(1),
  // Raw PII — will be hashed in the worker, never persisted raw
  emails: z.array(z.string().email()).default([]),
  phones: z.array(z.string()).default([]),
});

const lookalikeSchema = z.object({
  source_audience_id: z.string().min(1),
  platform: z.enum(["meta", "linkedin", "tiktok"]),
  country: z.string().length(2),
  ratio: z.number().min(0.01).max(0.1).default(0.02),
});

export const audienceRoutes: FastifyPluginAsync = async (app) => {
  // POST /audiences/custom — upload hashed emails/phones to platforms
  app.post("/custom", async (req, reply) => {
    const body = customAudienceSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const { name, platforms, emails, phones } = body.data;
    if (!emails.length && !phones.length) {
      return reply.status(400).send({ error: "At least one email or phone required" });
    }

    const pool = getPool();
    // Insert audience record (no raw PII stored)
    const result = await pool.query<{ id: string }>(
      `INSERT INTO audiences (name, platforms, member_count, status)
       VALUES ($1, $2, $3, 'pending')
       RETURNING id`,
      [name, JSON.stringify(platforms), emails.length + phones.length]
    );

    const audienceId = result.rows[0].id;

    // Enqueue hashing + upload job (worker hashes and uploads, raw data in BullMQ job only)
    await audienceHasherQueue.add("hash-and-upload", {
      audienceId,
      name,
      platforms,
      emails,
      phones,
    });

    logger.info(
      { audienceId, platforms, emailCount: emails.length, phoneCount: phones.length },
      "[AUDIENCES] Queued audience hash + upload job"
    );

    return reply.status(202).send({
      id: audienceId,
      status: "pending",
      message: "Audience hashing and upload queued. PII will not be persisted after processing.",
    });
  });

  // POST /audiences/lookalike — create lookalike from existing audience
  app.post("/lookalike", async (req, reply) => {
    const body = lookalikeSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: body.error.flatten() });
    }

    const { source_audience_id, platform, country, ratio } = body.data;
    const pool = getPool();

    // Verify source audience exists
    const src = await pool.query(
      `SELECT id, name FROM audiences WHERE id = $1`,
      [source_audience_id]
    );
    if (!src.rows.length) {
      return reply.status(404).send({ error: "Source audience not found" });
    }

    let externalId: string | null = null;
    try {
      switch (platform) {
        case "meta": {
          const meta = new MetaClient();
          const res = await meta.createLookalikeAudience({
            origin_audience_id: source_audience_id,
            lookalike_spec: {
              country,
              ratio,
              type: "similarity",
            },
          });
          externalId = res.id;
          break;
        }
        case "linkedin": {
          const li = new LinkedInClient();
          const res = await li.createLookalikeAudience({
            name: `LAL - ${src.rows[0].name} - ${country}`,
            sourceAudienceId: source_audience_id,
            country,
          });
          externalId = res.id;
          break;
        }
        case "tiktok": {
          const tt = new TikTokClient();
          const res = await tt.createLookalikeAudience({
            source_audience_id,
            country_code: country,
            audience_size: ratio <= 0.02 ? "NARROW" : ratio <= 0.05 ? "BALANCED" : "BROAD",
          });
          externalId = res.audience_id;
          break;
        }
      }
    } catch (err) {
      logger.error({ err, platform }, "[AUDIENCES] Lookalike creation failed");
      return reply.status(502).send({ error: `Platform error: ${String(err)}` });
    }

    const result = await pool.query<{ id: string }>(
      `INSERT INTO audiences (name, platforms, status, lookalike_source_id, lookalike_ratio)
       VALUES ($1, $2, 'active', $3, $4)
       RETURNING id`,
      [
        `LAL - ${src.rows[0].name} - ${country} ${ratio * 100}%`,
        JSON.stringify([platform]),
        source_audience_id,
        ratio,
      ]
    );

    return reply.status(201).send({
      id: result.rows[0].id,
      external_id: externalId,
      platform,
      source_audience_id,
      country,
      ratio,
    });
  });
};
