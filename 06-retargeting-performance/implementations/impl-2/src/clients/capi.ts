import axios from "axios";
import { env } from "../config.js";
import { hashUserData } from "../lib/hash.js";
import { logger } from "../lib/logger.js";

export type CAPIEventName =
  | "ViewContent"
  | "AddToCart"
  | "InitiateCheckout"
  | "Purchase"
  | "Lead"
  | "CompleteRegistration";

export interface RawUserData {
  email?: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
  city?: string;
  zip?: string;
  country?: string;
  clientIpAddress?: string;
  clientUserAgent?: string;
  fbc?: string;  // Meta click ID cookie
  fbp?: string;  // Meta browser ID
}

export interface CAPIEvent {
  eventName: CAPIEventName;
  eventTime: number; // Unix timestamp
  eventId: string;   // dedup key
  sourceUrl: string;
  userData: RawUserData;
  customData?: {
    value?: number;
    currency?: string;
    contentIds?: string[];
    contentType?: string;
    orderId?: string;
  };
}

// ─── Meta CAPI ────────────────────────────────────────────────────────────────

export async function sendMetaCAPI(events: CAPIEvent[]): Promise<void> {
  const payload = {
    data: events.map((e) => {
      const hashed = hashUserData(e.userData);
      return {
        event_name: e.eventName,
        event_time: e.eventTime,
        event_id: e.eventId,
        event_source_url: e.sourceUrl,
        user_data: {
          ...hashed,
          client_ip_address: e.userData.clientIpAddress,
          client_user_agent: e.userData.clientUserAgent,
          fbc: e.userData.fbc,
          fbp: e.userData.fbp,
        },
        custom_data: e.customData ?? {},
        action_source: "website",
      };
    }),
    test_event_code: process.env.NODE_ENV !== "production" ? "TEST123" : undefined,
  };

  try {
    await axios.post(
      `https://graph.facebook.com/v22.0/${env.META_PIXEL_ID}/events`,
      payload,
      { params: { access_token: env.META_ACCESS_TOKEN } }
    );
    logger.info({ count: events.length }, "[CAPI_META] events dispatched");
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error({ err: msg }, "[CAPI_META] dispatch error");
    throw err;
  }
}

// ─── Google Enhanced Conversions ─────────────────────────────────────────────

export async function sendGoogleEnhancedConversions(events: CAPIEvent[]): Promise<void> {
  // Google Enhanced Conversions via Measurement Protocol GA4
  const measurementId = process.env.GA4_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;
  if (!measurementId || !apiSecret) {
    logger.warn("[CAPI_GOOGLE] GA4_MEASUREMENT_ID or GA4_API_SECRET not set, skipping");
    return;
  }

  for (const e of events) {
    const hashed = hashUserData(e.userData);
    const body = {
      client_id: e.userData.clientUserAgent ?? "server",
      user_data: hashed,
      events: [
        {
          name: e.eventName === "Purchase" ? "purchase" : e.eventName.toLowerCase(),
          params: {
            transaction_id: e.customData?.orderId ?? e.eventId,
            value: e.customData?.value ?? 0,
            currency: e.customData?.currency ?? "USD",
            items: (e.customData?.contentIds ?? []).map((id) => ({ item_id: id })),
          },
        },
      ],
    };
    try {
      await axios.post(
        `https://www.google-analytics.com/mp/collect`,
        body,
        { params: { measurement_id: measurementId, api_secret: apiSecret } }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg, eventId: e.eventId }, "[CAPI_GOOGLE] dispatch error");
    }
  }
  logger.info({ count: events.length }, "[CAPI_GOOGLE] events dispatched");
}

// ─── Яндекс.Метрика CAPI ──────────────────────────────────────────────────────

export async function sendYandexMetrikaCAPI(events: CAPIEvent[]): Promise<void> {
  // Yandex Metrika Offline Conversions API
  for (const e of events) {
    if (e.eventName !== "Purchase") continue; // only purchases for Metrika
    const hashed = hashUserData(e.userData);
    const body = {
      purchases: [
        {
          id: e.customData?.orderId ?? e.eventId,
          revenue: e.customData?.value ?? 0,
          currency: e.customData?.currency ?? "RUB",
          date_time: new Date(e.eventTime * 1000).toISOString(),
          client_ids: hashed["em"] ? [{ type: "EMAIL", value: hashed["em"] }] : [],
        },
      ],
    };
    try {
      await axios.post(
        `https://api-metrika.yandex.net/cdp/api/v1/counter/${env.YA_METRIKA_COUNTER_ID}/schema/ecommerce/upload-data`,
        body,
        { headers: { Authorization: `OAuth ${env.YA_METRIKA_TOKEN}` } }
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.error({ err: msg, eventId: e.eventId }, "[CAPI_YANDEX] dispatch error");
    }
  }
  logger.info({ count: events.length }, "[CAPI_YANDEX] events dispatched");
}

// ─── Unified dispatcher ───────────────────────────────────────────────────────

export async function dispatchCAPIEvents(events: CAPIEvent[]): Promise<void> {
  await Promise.allSettled([
    sendMetaCAPI(events),
    sendGoogleEnhancedConversions(events),
    sendYandexMetrikaCAPI(events),
  ]);
}
