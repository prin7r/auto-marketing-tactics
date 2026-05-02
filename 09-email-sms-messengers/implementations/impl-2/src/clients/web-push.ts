/**
 * Web Push client using VAPID (web-push library)
 * Docs: https://github.com/web-push-libs/web-push
 */
import webpush, { type PushSubscription, type SendResult } from "web-push";
import { env } from "../config.js";
import { logger } from "../lib/logger.js";

webpush.setVapidDetails(
  env.VAPID_SUBJECT,
  env.VAPID_PUBLIC_KEY,
  env.VAPID_PRIVATE_KEY
);

export type WebPushPayload = {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  tag?: string;
  data?: Record<string, unknown>;
};

export async function sendWebPush(
  subscription: PushSubscription,
  payload: WebPushPayload
): Promise<SendResult> {
  const json = JSON.stringify(payload);
  const result = await webpush.sendNotification(subscription, json, {
    TTL: 86400, // 24 hours
  });
  logger.debug(
    { endpoint: subscription.endpoint.slice(-40), status: result.statusCode },
    "webpush:sent"
  );
  return result;
}

export { webpush };
