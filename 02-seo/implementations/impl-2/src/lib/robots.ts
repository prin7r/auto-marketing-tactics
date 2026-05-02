import robotsParser from "robots-parser";
import axios from "axios";
import { logger } from "./logger.js";

const cache = new Map<string, { robots: ReturnType<typeof robotsParser>; fetchedAt: number }>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/**
 * Fetch and cache robots.txt for a given origin. Returns a parsed robots object.
 */
export async function getRobots(origin: string): Promise<ReturnType<typeof robotsParser>> {
  const cached = cache.get(origin);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.robots;
  }

  const robotsUrl = `${origin}/robots.txt`;
  let content = "";
  try {
    const resp = await axios.get<string>(robotsUrl, { timeout: 8_000, responseType: "text" });
    content = resp.data;
  } catch (err) {
    logger.warn({ origin, err }, "[ROBOTS] Could not fetch robots.txt — allowing all");
  }

  const robots = robotsParser(robotsUrl, content);
  cache.set(origin, { robots, fetchedAt: Date.now() });
  return robots;
}

/**
 * Check if crawling a URL is allowed for the given user-agent.
 */
export async function isAllowed(url: string, userAgent: string): Promise<boolean> {
  try {
    const origin = new URL(url).origin;
    const robots = await getRobots(origin);
    return robots.isAllowed(url, userAgent) !== false;
  } catch {
    return true; // malformed URL → allow
  }
}

/**
 * Get crawl-delay (seconds) from robots.txt for a user-agent, or null if not set.
 */
export async function getCrawlDelay(origin: string, userAgent: string): Promise<number | null> {
  try {
    const robots = await getRobots(origin);
    return robots.getCrawlDelay(userAgent) ?? null;
  } catch {
    return null;
  }
}
