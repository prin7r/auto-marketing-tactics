/**
 * Mutiny REST API client.
 * Mutiny: ABM website personalization — visitor identification + variant delivery.
 * 2026 pricing: from $1,500/month (Growth tier).
 *
 * API is undocumented publicly; this implementation targets the documented
 * private endpoints available to paying customers.
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let client: AxiosInstance | null = null;

function getClient(): AxiosInstance {
  if (!client) {
    client = axios.create({
      baseURL: config.MUTINY_BASE_URL,
      headers: {
        Authorization: `Bearer ${config.MUTINY_API_KEY}`,
        "Content-Type": "application/json",
      },
      timeout: 8_000,
    });
  }
  return client;
}

export interface MutinyVisitorPayload {
  /** Anonymous visitor ID from your CDP/analytics */
  anonymousId: string;
  /** Resolved company domain, e.g. "acme.com" */
  domain?: string;
  /** Page URL the visitor is on */
  pageUrl: string;
  /** Additional firmographic attributes (from Clearbit/Demandbase) */
  firmographics?: {
    company?: string;
    industry?: string;
    employeeCount?: number;
    annualRevenue?: number;
    country?: string;
  };
  /** ABM segment tier */
  segment?: "tier1" | "tier2" | "tier3" | "lal" | "unknown";
}

export interface MutinyVariant {
  variantId: string;
  segmentName: string;
  /** Personalized hero headline */
  heroHeadline: string;
  /** Personalized hero subheadline */
  heroSubheadline?: string;
  /** Personalized CTA text */
  ctaText: string;
  /** Personalized CTA URL */
  ctaUrl?: string;
  /** Social proof / logo strip configuration */
  logoStrip?: string[];
  /** Pricing tier to highlight */
  pricingTier?: "starter" | "growth" | "enterprise";
  /** Raw additional content rules */
  contentRules?: Record<string, unknown>;
}

export interface MutinyIdentifyResponse {
  sessionId: string;
  variant: MutinyVariant | null;
  /** Whether personalization was applied */
  personalized: boolean;
}

/**
 * Identify a visitor to Mutiny and retrieve their personalization variant.
 * Returns null variant when visitor doesn't match any active segment.
 */
export async function identifyAndGetVariant(
  visitor: MutinyVisitorPayload
): Promise<MutinyIdentifyResponse> {
  try {
    const c = getClient();
    const res = await c.post<MutinyIdentifyResponse>("/visitors/identify", visitor);
    logger.debug(
      { anonymousId: visitor.anonymousId, variantId: res.data.variant?.variantId },
      "[MUTINY] visitor identified"
    );
    return res.data;
  } catch (err) {
    logger.warn({ err, anonymousId: visitor.anonymousId }, "[MUTINY] identify failed — returning default");
    return {
      sessionId: `fallback-${Date.now()}`,
      variant: null,
      personalized: false,
    };
  }
}

/**
 * List active Mutiny experiences (segments + content rules).
 */
export async function listExperiences(): Promise<unknown[]> {
  const c = getClient();
  const res = await c.get<{ experiences: unknown[] }>("/experiences");
  return res.data.experiences ?? [];
}

/**
 * Track a conversion event for a Mutiny session.
 */
export async function trackConversion(
  sessionId: string,
  goalName: string,
  value?: number
): Promise<void> {
  try {
    const c = getClient();
    await c.post("/conversions", { sessionId, goalName, value });
  } catch (err) {
    logger.warn({ err, sessionId, goalName }, "[MUTINY] trackConversion failed");
  }
}
