import { FastifyInstance } from "fastify";
import { z } from "zod";
import { Pool } from "pg";
import Redis from "ioredis";
import { generateCode, signCode, buildShortUrl, parseCodeParam, verifyShortCode } from "../lib/short-link.js";
import { logger } from "../lib/logger.js";

const CreateLinkBody = z.object({
  partner_id: z.string().uuid(),
  campaign: z.string().min(1).max(100),
  /** Destination URL to redirect to */
  destination_url: z.string().url(),
  /** Network to attribute click (impact, admitad, partnerstack, everflow, where_is, direct) */
  network: z.enum(["impact", "admitad", "partnerstack", "everflow", "where_is", "direct"]).default("direct"),
  /** Optional sub-ID for publisher tracking */
  sub_id: z.string().optional(),
  /** UTM params to append */
  utm_source: z.string().optional(),
  utm_medium: z.string().optional(),
  utm_campaign: z.string().optional(),
});

function buildDestinationWithUtm(url: string, utm: {
  source?: string; medium?: string; campaign?: string; partnerCode?: string;
}): string {
  const u = new URL(url);
  if (utm.source) u.searchParams.set("utm_source", utm.source);
  if (utm.medium) u.searchParams.set("utm_medium", utm.medium);
  if (utm.campaign) u.searchParams.set("utm_campaign", utm.campaign);
  if (utm.partnerCode) u.searchParams.set("ref", utm.partnerCode);
  return u.toString();
}

/** Anonymize IPv4 to /24, IPv6 to /48 for GDPR compliance. */
export function anonymizeIp(ip: string): string {
  if (ip.includes(":")) {
    // IPv6: keep first 3 groups (48 bits)
    const parts = ip.split(":");
    return parts.slice(0, 3).join(":") + "::/48";
  }
  // IPv4: zero last octet
  const parts = ip.split(".");
  return parts.slice(0, 3).join(".") + ".0/24";
}

export async function linksRoutes(
  app: FastifyInstance,
  deps: { db: Pool; redis: Redis }
): Promise<void> {
  /**
   * POST /links — Generate a branded short-link for a partner + campaign.
   */
  app.post<{ Body: z.infer<typeof CreateLinkBody> }>("/links", async (req, reply) => {
    const body = CreateLinkBody.safeParse(req.body);
    if (!body.success) {
      return reply.code(400).send({ error: "Validation failed", details: body.error.flatten() });
    }
    const input = body.data;

    // Verify partner exists
    const { rows: partnerRows } = await deps.db.query(
      "SELECT id, email FROM partners WHERE id = $1 AND status = 'active'",
      [input.partner_id]
    );
    if (partnerRows.length === 0) {
      return reply.code(404).send({ error: "Partner not found or inactive" });
    }

    const destinationWithUtm = buildDestinationWithUtm(input.destination_url, {
      source: input.utm_source ?? input.network,
      medium: input.utm_medium ?? "affiliate",
      campaign: input.utm_campaign ?? input.campaign,
    });

    const code = generateCode();
    const { signature } = signCode(code);
    const shortUrl = buildShortUrl(code, signature);

    const { rows } = await deps.db.query<{ id: string }>(
      `INSERT INTO links
         (partner_id, campaign, network, destination_url, short_code, hmac_signature, sub_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [
        input.partner_id,
        input.campaign,
        input.network,
        destinationWithUtm,
        code,
        signature,
        input.sub_id ?? null,
      ]
    );

    logger.info(
      { linkId: rows[0]!.id, code, partner: input.partner_id },
      "[LINKS_ROUTE] short link created"
    );

    return reply.code(201).send({
      id: rows[0]!.id,
      short_url: shortUrl,
      code,
      destination_url: destinationWithUtm,
      partner_id: input.partner_id,
      campaign: input.campaign,
      network: input.network,
    });
  });

  /**
   * GET /l/:code — Redirect with click tracking.
   * code format: `<nanoid>.<sig6>`
   */
  app.get<{ Params: { code: string } }>("/l/:code", async (req, reply) => {
    const parsed = parseCodeParam(req.params.code);
    if (!parsed) {
      return reply.code(400).send({ error: "Invalid link code" });
    }

    const { rows } = await deps.db.query(
      `SELECT l.id, l.partner_id, l.destination_url, l.hmac_signature,
              l.campaign, l.network, l.sub_id
       FROM links l
       WHERE l.short_code = $1 AND l.active = true`,
      [parsed.code]
    );

    if (rows.length === 0) {
      return reply.code(404).send({ error: "Link not found" });
    }

    const link = rows[0];

    // Verify HMAC sig6
    if (!verifyShortCode(parsed.code, link.hmac_signature, parsed.sig6)) {
      return reply.code(403).send({ error: "Invalid link signature" });
    }

    const ip = req.headers["x-forwarded-for"]?.toString().split(",")[0]?.trim()
      ?? req.socket.remoteAddress
      ?? "0.0.0.0";
    const userAgent = req.headers["user-agent"] ?? "";
    const referer = req.headers["referer"] ?? "";

    // Unique click ID (for dedup)
    const clickId = `cl_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

    // Record click async (don't block redirect)
    deps.db.query(
      `INSERT INTO clicks
         (link_id, partner_id, click_id, ip_address, user_agent, referer, country_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        link.id,
        link.partner_id,
        clickId,
        ip,
        userAgent.slice(0, 512),
        referer.slice(0, 1024),
        null, // geo lookup done asynchronously
      ]
    ).catch((err) => logger.error({ err }, "[LINKS_ROUTE] click insert failed"));

    // IP velocity tracking in Redis (1-hour window)
    const ipKey = `ip:clicks:${ip}:${Math.floor(Date.now() / 3_600_000)}`;
    deps.redis.incr(ipKey).then(() => deps.redis.expire(ipKey, 3600));

    return reply
      .header("Cache-Control", "no-store, no-cache, must-revalidate")
      .header("X-Click-Id", clickId)
      .redirect(link.destination_url, 302);
  });

  /**
   * GET /links — List links for a partner.
   */
  app.get<{ Querystring: { partner_id?: string; limit?: string } }>(
    "/links",
    async (req, reply) => {
      const limit = Math.min(Number(req.query.limit ?? 50), 250);
      const partnerId = req.query.partner_id;

      if (!partnerId) {
        return reply.code(400).send({ error: "partner_id required" });
      }

      const { rows } = await deps.db.query(
        `SELECT id, short_code, campaign, network, destination_url, created_at, active,
                (SELECT COUNT(*) FROM clicks WHERE link_id = links.id) AS click_count
         FROM links WHERE partner_id = $1 ORDER BY created_at DESC LIMIT $2`,
        [partnerId, limit]
      );
      return reply.send({ data: rows });
    }
  );
}
