/**
 * RudderStack Node SDK wrapper.
 * Events pipeline: app → RudderStack → data warehouse (Snowflake / BigQuery / Redshift).
 */

import Analytics from "@rudderstack/rudder-sdk-node";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

let _analytics: Analytics | null = null;

function getAnalytics(): Analytics {
  if (!_analytics) {
    _analytics = new Analytics(
      config.RUDDERSTACK_WRITE_KEY,
      config.RUDDERSTACK_DATAPLANE_URL
    );
    logger.info("[RUDDERSTACK] analytics client initialized");
  }
  return _analytics;
}

export interface IdentifyPayload {
  userId: string;
  anonymousId?: string;
  traits?: Record<string, unknown>;
  context?: Record<string, unknown>;
}

export interface TrackPayload {
  userId?: string;
  anonymousId?: string;
  event: string;
  properties?: Record<string, unknown>;
  context?: Record<string, unknown>;
}

export interface GroupPayload {
  userId: string;
  groupId: string;
  traits?: Record<string, unknown>;
  context?: Record<string, unknown>;
}

/**
 * Identify a user / account — pushes to RudderStack → warehouse.
 */
export function identify(payload: IdentifyPayload): void {
  try {
    getAnalytics().identify({
      userId: payload.userId,
      anonymousId: payload.anonymousId,
      traits: payload.traits ?? {},
      context: payload.context,
    });
  } catch (err) {
    logger.warn({ err, userId: payload.userId }, "[RUDDERSTACK] identify failed");
  }
}

/**
 * Track an event.
 */
export function track(payload: TrackPayload): void {
  try {
    getAnalytics().track({
      userId: payload.userId,
      anonymousId: payload.anonymousId,
      event: payload.event,
      properties: payload.properties ?? {},
      context: payload.context,
    });
  } catch (err) {
    logger.warn({ err, event: payload.event }, "[RUDDERSTACK] track failed");
  }
}

/**
 * Associate a user with a group (account-level grouping).
 */
export function group(payload: GroupPayload): void {
  try {
    getAnalytics().group({
      userId: payload.userId,
      groupId: payload.groupId,
      traits: payload.traits ?? {},
      context: payload.context,
    });
  } catch (err) {
    logger.warn({ err, groupId: payload.groupId }, "[RUDDERSTACK] group failed");
  }
}

/**
 * Flush all pending events and close connection.
 */
export async function flushRudderStack(): Promise<void> {
  if (!_analytics) return;
  await new Promise<void>((resolve) => {
    _analytics!.flush(resolve);
  });
  logger.info("[RUDDERSTACK] flushed");
}
