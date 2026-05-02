import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import Redis from "ioredis";
import { ImpactClient } from "../clients/impact.js";
import { AdmitadClient } from "../clients/admitad.js";
import { computeFraudScore } from "../lib/fraud-score.js";
import { logger } from "../lib/logger.js";

/** Shared postback schema — networks adapt their fields to this */
const PostbackBody = z.object({
  network: z.enum(["impact", "admitad", "partnerstack", "everflow", "where_is"]),
  click_id: z.string().min(1),
  partner_id: z.string().optional(),
  order_id: z.string().optional(),
  amount: z.coerce.number().nonnegative(),
  currency: z.string().length(3).toUpperCase(),
  /** Event type: sale, lead, install */
  event_type: z.string().default("sale"),
  /** Unix timestamp of conversion */
  event_timestamp: z.coerce.number().optional(),
  /** Device fingerprint from click (for mismatch detection) */
  click_device_fp: z.string().optional(),
  /** Device fingerprint from conversion */
  conversion_device_fp: z.string().optional(),
  /** Raw sub-id/pub-id from network */
  sub_id: z.string().optional(),
});

async function getClickVelocity(redis: Redis, ip: string): Promise<number> {
  const hour = Math.floor(Date.now() / 3_600_000);
  const val = await redis.get(`ip:clicks:${ip}:${hour}`);
  return val ? parseInt(val, 10) : 0;
}

async function getPartnerCvrVsMedian(db: Pool, partnerId: string): Promise<number> {
  const { rows } = await db.query<{ ratio: number }>(
    `WITH partner_cvr AS (
       SELECT COUNT(DISTINCT cv.id)::float / NULLIF(COUNT(DISTINCT cl.id), 0) AS cvr
       FROM partners p
       LEFT JOIN links l ON l.partner_id = p.id
       LEFT JOIN clicks cl ON cl.link_id = l.id
       LEFT JOIN conversions cv ON cv.click_id = cl.click_id
       WHERE p.id = $1
       GROUP BY p.id
     ),
     median_cvr AS (
       SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY sub.cvr) AS med
       FROM (
         SELECT COUNT(DISTINCT cv.id)::float / NULLIF(COUNT(DISTINCT cl.id), 0) AS cvr
         FROM links l
         LEFT JOIN clicks cl ON cl.link_id = l.id
         LEFT JOIN conversions cv ON cv.click_id = cl.click_id
         GROUP BY l.partner_id
       ) sub
     )
     SELECT COALESCE(pc.cvr / NULLIF(mc.med, 0), 1.0) AS ratio
     FROM partner_cvr pc, median_cvr mc`,
    [partnerId]
  );
  return rows[0]?.ratio ?? 1.0;
}

export async function conversionsRoutes(
  app: FastifyInstance,
  deps: { db: Pool; redis: Redis }
): Promise<void> {
  const impactClient = new ImpactClient();
  const admitadClient = new AdmitadClient();

  /**
   * POST /conversions — Postback endpoint for all affiliate networks.
   * Networks send S2S postbacks here on conversion.
   */
  app.post<{ Body: z.infer<typeof PostbackBody> }>("/conversions", async (req, reply) => {
    // Per-network signature verification
    const rawBody = JSON.stringify(req.body);
    const networkSig = req.headers["x-impact-signature"] as string | undefined;
    const admitadKey = (req.query as Record<string, string>)["postback_key"];

    const body = PostbackBody.safeParse(req.body);
    if (!body.success) {
      return reply.code(400).send({ error: "Validation failed", details: body.error.flatten() });
    }
    const input = body.data;

    // Verify network authenticity
    if (input.network === "impact") {
      if (!networkSig || !impactClient.verifyPostbackSignature(rawBody, networkSig)) {
        logger.warn({ click_id: input.click_id }, "[CONVERSIONS] Impact HMAC verification failed");
        return reply.code(401).send({ error: "Invalid signature" });
      }
    }
    if (input.network === "admitad") {
      if (!admitadKey || !admitadClient.verifyPostbackKey(admitadKey)) {
        logger.warn({ click_id: input.click_id }, "[CONVERSIONS] Admitad key verification failed");
        return reply.code(401).send({ error: "Invalid postback key" });
      }
    }

    // Idempotency: deduplicate by click_id + network
    const dedupKey = `postback:dedup:${input.network}:${input.click_id}`;
    const alreadySeen = await deps.redis.set(dedupKey, "1", "EX", 86400 * 30, "NX");
    if (alreadySeen === null) {
      logger.info({ click_id: input.click_id, network: input.network }, "[CONVERSIONS] duplicate postback");
      return reply.code(200).send({ status: "duplicate", message: "Already processed" });
    }

    // Look up partner from click record
    const { rows: clickRows } = await deps.db.query(
      `SELECT cl.id AS click_db_id, cl.partner_id, cl.ip_address, cl.created_at AS click_time
       FROM clicks cl WHERE cl.click_id = $1 LIMIT 1`,
      [input.click_id]
    );

    const clickRecord = clickRows[0] ?? null;
    const partnerId = input.partner_id ?? clickRecord?.partner_id;

    if (!partnerId) {
      logger.warn({ click_id: input.click_id }, "[CONVERSIONS] no partner found for click_id");
      return reply.code(404).send({ error: "Click ID not found" });
    }

    // Fraud scoring
    const ip = req.socket.remoteAddress ?? "0.0.0.0";
    const clicksPerIpHour = await getClickVelocity(deps.redis, ip);
    const partnerCvrVsMedian = await getPartnerCvrVsMedian(deps.db, partnerId);
    const clickTimeMs = clickRecord?.click_time ? new Date(clickRecord.click_time).getTime() : null;
    const convTimestamp = input.event_timestamp ? input.event_timestamp * 1000 : Date.now();

    const fraudResult = computeFraudScore({
      clicksPerIpHour,
      clicksPerPartnerHour: 0, // enriched by fraud worker
      partnerCvrVsMedian,
      deviceMismatch: !!(
        input.click_device_fp &&
        input.conversion_device_fp &&
        input.click_device_fp !== input.conversion_device_fp
      ),
      isDatacenterIp: false, // enriched by fraud worker
      isDuplicateClickId: false, // already checked above
      clickToConversionMs: clickTimeMs ? convTimestamp - clickTimeMs : 10_000,
      geoMismatch: false, // enriched by fraud worker
    });

    const convStatus =
      fraudResult.verdict === "reject"
        ? "rejected"
        : fraudResult.verdict === "hold"
        ? "pending_review"
        : "approved";

    // Insert conversion
    const { rows: convRows } = await deps.db.query<{ id: string }>(
      `INSERT INTO conversions
         (partner_id, click_id, network, order_id, amount_cents, currency,
          event_type, status, fraud_score, fraud_flags, event_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,to_timestamp($11))
       RETURNING id`,
      [
        partnerId,
        input.click_id,
        input.network,
        input.order_id ?? null,
        Math.round(input.amount * 100),
        input.currency,
        input.event_type,
        convStatus,
        fraudResult.score,
        JSON.stringify(fraudResult.flags),
        convTimestamp / 1000,
      ]
    );

    logger.info(
      {
        convId: convRows[0]?.id,
        partner: partnerId,
        status: convStatus,
        fraudScore: fraudResult.score,
        flags: fraudResult.flags,
      },
      "[CONVERSIONS] conversion recorded"
    );

    return reply.code(201).send({
      id: convRows[0]?.id,
      status: convStatus,
      fraud_score: fraudResult.score,
      fraud_flags: fraudResult.flags,
    });
  });

  /**
   * GET /conversions — List conversions with filters.
   */
  app.get<{
    Querystring: {
      partner_id?: string;
      network?: string;
      status?: string;
      limit?: string;
      offset?: string;
    };
  }>("/conversions", async (req, reply) => {
    const limit = Math.min(Number(req.query.limit ?? 50), 500);
    const offset = Number(req.query.offset ?? 0);

    const conditions: string[] = [];
    const params: Array<string | number> = [limit, offset];
    let paramIdx = 3;

    if (req.query.partner_id) {
      conditions.push(`partner_id = $${paramIdx++}`);
      params.push(req.query.partner_id);
    }
    if (req.query.network) {
      conditions.push(`network = $${paramIdx++}`);
      params.push(req.query.network);
    }
    if (req.query.status) {
      conditions.push(`status = $${paramIdx++}`);
      params.push(req.query.status);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await deps.db.query(
      `SELECT id, partner_id, click_id, network, order_id, amount_cents, currency,
              event_type, status, fraud_score, fraud_flags, event_at, created_at
       FROM conversions ${where}
       ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      params
    );
    return reply.send({ data: rows, limit, offset });
  });
}
