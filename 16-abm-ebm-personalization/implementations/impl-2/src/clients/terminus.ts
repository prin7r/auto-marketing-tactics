/**
 * Terminus Account Engagement Hub API client.
 * 2026 pricing: from ~$30,000/year.
 * Provides: account engagement scoring, ad targeting, chat routing, reporting.
 */

import axios, { type AxiosInstance } from "axios";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let client: AxiosInstance | null = null;

function getClient(): AxiosInstance {
  if (!client) {
    client = axios.create({
      baseURL: config.TERMINUS_BASE_URL,
      headers: {
        Authorization: `Bearer ${config.TERMINUS_TOKEN}`,
        "Content-Type": "application/json",
      },
      timeout: 10_000,
    });
  }
  return client;
}

export interface TerminusAccount {
  id: string;
  domain: string;
  companyName: string;
  engagementScore?: number;
  buyingStage?: string;
  spikingTopics?: string[];
  recentActivities?: Array<{
    type: string;
    timestamp: string;
    channel: string;
  }>;
}

export interface TerminusSegment {
  id: string;
  name: string;
  accountIds: string[];
  created: string;
  updated: string;
}

/**
 * Fetch engagement data for an account by domain.
 */
export async function getAccountEngagement(
  domain: string
): Promise<TerminusAccount | null> {
  try {
    const c = getClient();
    const res = await c.get<TerminusAccount>("/accounts/engagement", {
      params: { domain },
    });
    return res.data;
  } catch (err) {
    logger.warn({ err, domain }, "[TERMINUS] account engagement fetch failed");
    return null;
  }
}

/**
 * Push a list of account domains to a Terminus named segment.
 * Used for co-targeting in ad platforms (LinkedIn, Meta, Google).
 */
export async function pushAccountsToSegment(
  segmentName: string,
  domains: string[]
): Promise<{ segmentId: string }> {
  const c = getClient();
  const res = await c.post<{ segment_id: string }>("/segments/push", {
    name: segmentName,
    domains,
  });
  logger.info({ segmentName, count: domains.length }, "[TERMINUS] segment pushed");
  return { segmentId: res.data.segment_id };
}

/**
 * List all Terminus segments.
 */
export async function listSegments(): Promise<TerminusSegment[]> {
  try {
    const c = getClient();
    const res = await c.get<{ segments: TerminusSegment[] }>("/segments");
    return res.data.segments ?? [];
  } catch (err) {
    logger.warn({ err }, "[TERMINUS] listSegments failed");
    return [];
  }
}

/**
 * Log an engagement signal to Terminus (e.g. page view, form submit, demo request).
 */
export async function trackEngagement(
  domain: string,
  eventType: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  try {
    const c = getClient();
    await c.post("/engagement/track", { domain, eventType, metadata });
  } catch (err) {
    logger.warn({ err, domain, eventType }, "[TERMINUS] trackEngagement failed");
  }
}
