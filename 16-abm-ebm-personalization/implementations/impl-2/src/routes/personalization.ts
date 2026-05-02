import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Pool } from "pg";
import { identifyAndGetVariant } from "../clients/mutiny.js";
import { enrichByDomain } from "../clients/clearbit.js";
import { getAccountByDomain } from "../clients/demandbase.js";
import { track } from "../clients/rudderstack.js";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

const PersonalizeSchema = z.object({
  anonymousId: z.string().min(1),
  domain: z.string().optional(),
  pageUrl: z.string().url(),
  /**
   * Do-Not-Track header value forwarded from the browser.
   * "1" = user has opted out of tracking → serve default experience, no enrichment.
   */
  dnt: z.string().optional(),
  /** Custom attributes already known (e.g. from an in-page script) */
  traits: z.record(z.unknown()).optional(),
});

type PersonalizeBody = z.infer<typeof PersonalizeSchema>;

/**
 * Default (control) experience returned when no personalization applies.
 */
const DEFAULT_EXPERIENCE = {
  heroHeadline: "The platform built for your team",
  heroSubheadline: "Start free. Grow together.",
  ctaText: "Start free trial",
  ctaUrl: "/signup",
  pricingTier: "starter",
  personalized: false,
  reason: "default",
} as const;

export async function personalizationRoutes(
  app: FastifyInstance,
  opts: { db: Pool }
): Promise<void> {
  /**
   * POST /personalize
   * Given a visitor domain (or just anonymousId), return the best-fit
   * personalization variant: hero copy, CTA text, pricing tier.
   *
   * Flow:
   * 1. Respect DNT — if set, return default and exit.
   * 2. Clearbit domain enrichment (if no domain, skip Clearbit).
   * 3. Demandbase account intelligence.
   * 4. Lookup account tier from DB.
   * 5. Mutiny variant fetch.
   * 6. Custom rules from personalization_sessions table.
   * 7. Log exposure to DB + RudderStack.
   */
  app.post<{ Body: PersonalizeBody }>("/personalize", async (req, reply) => {
    const parsed = PersonalizeSchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }
    const body = parsed.data;

    // GDPR / CCPA: respect Do-Not-Track
    const dnt = body.dnt ?? req.headers["dnt"];
    if (config.RESPECT_DNT && (dnt === "1" || dnt === "true")) {
      logger.debug({ anonymousId: body.anonymousId }, "[PERSONALIZE] DNT respected — default experience");
      return reply.send({ ...DEFAULT_EXPERIENCE, reason: "dnt" });
    }

    let resolvedDomain = body.domain;
    let industry: string | undefined;
    let employeeCount: number | undefined;
    let accountTier: "tier1" | "tier2" | "tier3" | "lal" | "unknown" =
      "unknown";

    // Step 2: Clearbit domain enrichment
    if (resolvedDomain) {
      try {
        const company = await enrichByDomain(resolvedDomain);
        if (company) {
          industry = company.industry ?? undefined;
          // Parse employee range to numeric approx
          if (company.employeesRange) {
            const low = parseInt(company.employeesRange.split("-")[0] ?? "0", 10);
            employeeCount = isNaN(low) ? undefined : low;
          }
        }
      } catch (err) {
        logger.warn({ err }, "[PERSONALIZE] Clearbit enrichment failed");
      }
    }

    // Step 3: Demandbase account intelligence
    if (resolvedDomain) {
      try {
        const dbAccount = await getAccountByDomain(resolvedDomain);
        if (dbAccount) {
          industry = industry ?? dbAccount.industry;
          employeeCount = employeeCount ?? undefined;
        }
      } catch (err) {
        logger.warn({ err }, "[PERSONALIZE] Demandbase lookup failed");
      }
    }

    // Step 4: Lookup account tier from DB
    if (resolvedDomain) {
      try {
        const tierRow = await opts.db.query<{
          tier: "tier1" | "tier2" | "tier3" | "lal";
        }>(
          `SELECT tier FROM segment_memberships
           WHERE account_domain = $1 AND active = TRUE
           ORDER BY tier ASC LIMIT 1`,
          [resolvedDomain]
        );
        if (tierRow.rows.length > 0) {
          accountTier = tierRow.rows[0].tier;
        }
      } catch (err) {
        logger.warn({ err }, "[PERSONALIZE] tier lookup failed");
      }
    }

    // Step 5: Mutiny variant
    const mutinyResponse = await identifyAndGetVariant({
      anonymousId: body.anonymousId,
      domain: resolvedDomain,
      pageUrl: body.pageUrl,
      firmographics: {
        industry,
        employeeCount,
      },
      segment: accountTier,
    });

    // Step 6: Custom rules from DB (override or fallback to Mutiny variant)
    let customRules: Record<string, unknown> | null = null;
    if (resolvedDomain) {
      const rulesRow = await opts.db.query<{ rules_json: string }>(
        `SELECT rules_json FROM personalization_sessions
         WHERE account_domain = $1 AND active = TRUE
         ORDER BY priority DESC LIMIT 1`,
        [resolvedDomain]
      );
      if (rulesRow.rows.length > 0) {
        try {
          customRules = JSON.parse(rulesRow.rows[0].rules_json) as Record<
            string,
            unknown
          >;
        } catch {
          // ignore parse error
        }
      }
    }

    // Build final experience
    const variant = mutinyResponse.variant;
    const experience = {
      heroHeadline:
        (customRules?.heroHeadline as string) ??
        variant?.heroHeadline ??
        DEFAULT_EXPERIENCE.heroHeadline,
      heroSubheadline:
        (customRules?.heroSubheadline as string) ??
        variant?.heroSubheadline ??
        DEFAULT_EXPERIENCE.heroSubheadline,
      ctaText:
        (customRules?.ctaText as string) ??
        variant?.ctaText ??
        DEFAULT_EXPERIENCE.ctaText,
      ctaUrl:
        (customRules?.ctaUrl as string) ??
        variant?.ctaUrl ??
        DEFAULT_EXPERIENCE.ctaUrl,
      pricingTier:
        (customRules?.pricingTier as string) ??
        variant?.pricingTier ??
        DEFAULT_EXPERIENCE.pricingTier,
      personalized: mutinyResponse.personalized || !!customRules,
      reason: mutinyResponse.personalized
        ? "mutiny"
        : customRules
        ? "custom_rules"
        : "default",
      segment: accountTier,
    };

    // Step 7: Log exposure
    try {
      await opts.db.query(
        `INSERT INTO personalization_sessions
           (anonymous_id, account_domain, variant_id, page_url, segment, rules_json, active)
         VALUES ($1, $2, $3, $4, $5, $6, FALSE)`,
        [
          body.anonymousId,
          resolvedDomain ?? null,
          variant?.variantId ?? null,
          body.pageUrl,
          accountTier,
          JSON.stringify(experience),
        ]
      );
    } catch (err) {
      logger.warn({ err }, "[PERSONALIZE] exposure log failed");
    }

    track({
      anonymousId: body.anonymousId,
      event: "Personalization Served",
      properties: {
        domain: resolvedDomain,
        segment: accountTier,
        personalized: experience.personalized,
        reason: experience.reason,
        variantId: variant?.variantId,
        pageUrl: body.pageUrl,
      },
    });

    return reply.send(experience);
  });
}
