/**
 * Identity routes
 *
 * POST /identity/resolve  — reverse IP → company via Clearbit Reveal + 6sense fallback
 */

import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { pool } from "../db.js";
import { logger } from "../lib/logger.js";
import { getClearbitClient } from "../clients/clearbit.js";
import { getSixsenseClient } from "../clients/sixsense.js";

const ResolveSchema = z.object({
  ip: z.string().ip({ version: "v4", message: "IPv4 required for identity resolution" }),
  /** Optional: page URL context for enriched session tracking */
  page_url: z.string().url().optional(),
  /** Optional: referrer for attribution */
  referrer: z.string().url().optional(),
});

export async function identityRoutes(app: FastifyInstance): Promise<void> {
  /**
   * POST /identity/resolve
   * Resolves a visitor IP address to a company identity.
   *
   * Resolution pipeline:
   *   1. Clearbit Reveal (primary) — fast, IP-to-company
   *   2. 6sense IP identification (fallback) — lower latency on misses
   *   3. Cache result in identity_resolutions table
   *
   * Returns null if IP cannot be identified (< 30% of B2B IPs resolve).
   *
   * GDPR: IP addresses are personal data. This endpoint should only be called
   * server-side (not logged in browser), and results should be stored with
   * the minimum retention period required. Default TTL: 30 days.
   * Private/NAT IPs (10.x, 192.168.x, 172.16-31.x) are rejected.
   */
  app.post("/identity/resolve", async (req, reply) => {
    const body = ResolveSchema.safeParse(req.body);
    if (!body.success) {
      return reply.status(400).send({ error: "Validation failed", details: body.error.flatten() });
    }

    const { ip, page_url, referrer } = body.data;

    // Reject private/RFC1918 IPs — no point resolving, and reduces noise
    if (isPrivateIp(ip)) {
      return reply.status(422).send({ error: "Private/internal IP addresses cannot be resolved" });
    }

    // Check cache (30-day TTL)
    const cached = await pool.query(
      `SELECT ir.*, a.domain, a.name AS company_name, a.country
       FROM identity_resolutions ir
       LEFT JOIN accounts a ON a.domain = ir.resolved_domain
       WHERE ir.ip = $1
         AND ir.resolved_at >= NOW() - INTERVAL '30 days'
       ORDER BY ir.resolved_at DESC
       LIMIT 1`,
      [ip]
    );

    if (cached.rowCount && cached.rowCount > 0) {
      const row = cached.rows[0];
      logger.debug({ ip }, "[IDENTITY] Cache hit");
      return reply.send({ ip, source: "cache", ...row });
    }

    // 1. Try Clearbit Reveal
    const clearbit = getClearbitClient();
    const reveal = await clearbit.revealIp(ip);

    let resolvedDomain: string | null = null;
    let companyName: string | null = null;
    let confidence = 0;
    let resolveSource = "none";

    if (reveal?.company?.domain) {
      resolvedDomain = reveal.company.domain;
      companyName = reveal.company.name;
      confidence = Math.round(reveal.confidence * 100);
      resolveSource = "clearbit_reveal";
    }

    // 2. Fallback: 6sense IP identification
    if (!resolvedDomain) {
      const sixsense = getSixsenseClient();
      const snAccount = await sixsense.resolveIpToCompany(ip);
      if (snAccount?.domain) {
        resolvedDomain = snAccount.domain;
        companyName = snAccount.company_name;
        confidence = snAccount.fit_score; // use fit score as confidence proxy
        resolveSource = "sixsense";
      }
    }

    // Store resolution (even if null = "unknown")
    await pool.query(
      `INSERT INTO identity_resolutions (ip, resolved_domain, company_name, confidence, source, page_url, referrer, resolved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (ip) DO UPDATE SET
         resolved_domain = EXCLUDED.resolved_domain,
         company_name = EXCLUDED.company_name,
         confidence = EXCLUDED.confidence,
         source = EXCLUDED.source,
         page_url = EXCLUDED.page_url,
         referrer = EXCLUDED.referrer,
         resolved_at = NOW()`,
      [ip, resolvedDomain, companyName, confidence, resolveSource, page_url ?? null, referrer ?? null]
    );

    if (resolvedDomain) {
      logger.info({ ip, domain: resolvedDomain, source: resolveSource, confidence }, "[IDENTITY] Resolved");
    } else {
      logger.debug({ ip }, "[IDENTITY] Unresolved");
    }

    return reply.send({
      ip,
      resolved: resolvedDomain !== null,
      domain: resolvedDomain,
      company_name: companyName,
      confidence,
      source: resolveSource,
    });
  });
}

/** Returns true for RFC1918 / loopback / link-local addresses */
function isPrivateIp(ip: string): boolean {
  const octets = ip.split(".").map(Number);
  if (octets.length !== 4) return true;
  const [a = 0, b = 0] = octets;
  return (
    a === 127 || // loopback
    a === 10 || // 10.0.0.0/8
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12
    (a === 192 && b === 168) || // 192.168.0.0/16
    (a === 169 && b === 254) // link-local
  );
}
