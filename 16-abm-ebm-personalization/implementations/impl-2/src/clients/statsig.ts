/**
 * Statsig Node SDK wrapper.
 * Statsig free tier: 1M events/month (2026).
 * Pro tier: $300–$1,200/mo for higher volume + CUPED + SPRT sequential testing.
 */

import Statsig, {
  type StatsigUser,
  type DynamicConfig,
} from "statsig-node";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let initialized = false;

export async function initStatsig(): Promise<void> {
  if (initialized) return;
  await Statsig.initialize(config.STATSIG_SERVER_KEY, {
    environment: { tier: config.NODE_ENV },
    disableDiagnostics: false,
  });
  initialized = true;
  logger.info("[STATSIG] SDK initialized");
}

export async function shutdownStatsig(): Promise<void> {
  if (!initialized) return;
  await Statsig.flush();
  Statsig.shutdown();
  initialized = false;
  logger.info("[STATSIG] SDK shut down");
}

/**
 * Server-side gate check.
 * Returns false gracefully on SDK errors — never blocks the request path.
 */
export async function checkGate(
  user: StatsigUser,
  gateName: string
): Promise<boolean> {
  try {
    return Statsig.checkGateSync(user, gateName);
  } catch (err) {
    logger.warn({ err, gateName }, "[STATSIG] checkGate error — defaulting to false");
    return false;
  }
}

/**
 * Get experiment config for a user.
 * Returns an empty DynamicConfig on error — callers fall back to control values.
 */
export async function getExperiment(
  user: StatsigUser,
  experimentName: string
): Promise<DynamicConfig> {
  try {
    return Statsig.getExperimentSync(user, experimentName);
  } catch (err) {
    logger.warn(
      { err, experimentName },
      "[STATSIG] getExperiment error — returning empty config"
    );
    return Statsig.getExperimentSync({ userID: "_fallback_" }, experimentName);
  }
}

/**
 * Get feature layer config.
 */
export async function getLayer(
  user: StatsigUser,
  layerName: string
): Promise<DynamicConfig> {
  try {
    return Statsig.getLayerSync(user, layerName) as unknown as DynamicConfig;
  } catch (err) {
    logger.warn({ err, layerName }, "[STATSIG] getLayer error");
    return Statsig.getExperimentSync({ userID: "_fallback_" }, layerName);
  }
}

/**
 * Log a custom event (forwards to Statsig's event pipeline).
 */
export function logEvent(
  user: StatsigUser,
  eventName: string,
  value?: string | number,
  metadata?: Record<string, string>
): void {
  try {
    Statsig.logEvent(user, eventName, value, metadata);
  } catch (err) {
    logger.warn({ err, eventName }, "[STATSIG] logEvent error");
  }
}

export type { StatsigUser };
