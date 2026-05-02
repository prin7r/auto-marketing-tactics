/**
 * Meta CAPI Client — Server-side Conversions API sender
 * with event deduplication via Redis and Event Match Quality (EMQ) scoring
 *
 * Meta Graph API v19.0 (2025)
 * Target EMQ: >= 7.5 out of 10
 *
 * Usage:
 *   const client = new MetaCAPIClient(config);
 *   await client.sendPurchaseEvent(eventData);
 */

import { createHash } from "node:crypto";
import { createClient, RedisClientType } from "npm:redis@4";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface MetaCAPIConfig {
  pixelId: string;
  accessToken: string;
  /** Deduplicate events via Redis. Key TTL: 24 hours. */
  redisUrl?: string;
  /** Graph API version. Default: v19.0 */
  apiVersion?: string;
  /** Set to your test event code during development. Remove in production. */
  testEventCode?: string;
}

export interface CAPIUserData {
  /** Raw email — will be hashed internally */
  email?: string;
  /** Raw phone — will be normalised and hashed */
  phone?: string;
  /** Raw first name */
  firstName?: string;
  /** Raw last name */
  lastName?: string;
  /** Raw city */
  city?: string;
  /** ZIP/postal code */
  zip?: string;
  /** ISO 2-letter country code (lowercase) */
  countryCode?: string;
  /** fbc cookie value from browser (_fbc) */
  fbc?: string;
  /** fbp cookie value from browser (_fbp) */
  fbp?: string;
  /** External ID — your internal user/customer ID */
  externalId?: string;
}

export interface CAPIEventData {
  eventName: string;
  eventTime?: number; // Unix seconds — defaults to now
  /** Unique event ID for deduplication with browser Pixel */
  eventId: string;
  eventSourceUrl?: string;
  userData: CAPIUserData;
  customData?: {
    value?: number;
    currency?: string;
    contentIds?: string[];
    contentType?: string;
    numItems?: number;
    contents?: Array<{ id: string; quantity: number; itemPrice?: number }>;
    orderid?: string;
    [key: string]: unknown;
  };
  /** User agent from the request headers */
  clientUserAgent?: string;
  /** Client IP — pass from server-side request */
  clientIpAddress?: string;
}

export interface CAPIResponse {
  eventsReceived: number;
  fbtraceId?: string;
  messages: string[];
  success: boolean;
  emqWarnings: string[];
  /** Estimated EMQ score if available in response */
  estimatedEmq?: number;
}

// ── Hashing Utilities ─────────────────────────────────────────────────────────

function sha256(value: string): string {
  return createHash("sha256").update(value.toLowerCase().trim()).digest("hex");
}

function normalisePhone(phone: string): string {
  // Remove all non-digits except leading +
  // Meta requires E.164 format without + for hashing
  return phone.replace(/[^\d]/g, "");
}

function hashUserData(userData: CAPIUserData): Record<string, string | string[] | null> {
  const hashed: Record<string, string | string[] | null> = {};

  if (userData.email) {
    hashed.em = [sha256(userData.email)];
  }
  if (userData.phone) {
    const normalised = normalisePhone(userData.phone);
    if (normalised) {
      hashed.ph = [sha256(normalised)];
    }
  }
  if (userData.firstName) {
    hashed.fn = [sha256(userData.firstName)];
  }
  if (userData.lastName) {
    hashed.ln = [sha256(userData.lastName)];
  }
  if (userData.city) {
    hashed.ct = [sha256(userData.city)];
  }
  if (userData.zip) {
    hashed.zp = [sha256(userData.zip.replace(/\s/g, ""))];
  }
  if (userData.countryCode) {
    hashed.country = [userData.countryCode.toLowerCase()];
  }
  if (userData.externalId) {
    hashed.external_id = [sha256(userData.externalId)];
  }
  // fbc and fbp are not hashed
  if (userData.fbc) {
    hashed.fbc = userData.fbc;
  }
  if (userData.fbp) {
    hashed.fbp = userData.fbp;
  }

  return hashed;
}

// ── Main Client ───────────────────────────────────────────────────────────────

export class MetaCAPIClient {
  private pixelId: string;
  private accessToken: string;
  private apiVersion: string;
  private testEventCode?: string;
  private redis: RedisClientType | null = null;
  private baseUrl: string;

  constructor(private readonly config: MetaCAPIConfig) {
    this.pixelId = config.pixelId;
    this.accessToken = config.accessToken;
    this.apiVersion = config.apiVersion ?? "v19.0";
    this.testEventCode = config.testEventCode;
    this.baseUrl = `https://graph.facebook.com/${this.apiVersion}`;
  }

  async connect(): Promise<void> {
    if (this.config.redisUrl) {
      this.redis = createClient({ url: this.config.redisUrl }) as RedisClientType;
      await this.redis.connect();
      console.log("[CAPI_DEBUG] Redis connected for event deduplication");
    }
  }

  async disconnect(): Promise<void> {
    if (this.redis) {
      await this.redis.disconnect();
    }
  }

  /**
   * Check Redis for duplicate event_id.
   * Returns true if this event was already sent (skip it).
   */
  private async isDuplicate(eventId: string): Promise<boolean> {
    if (!this.redis) return false;
    const key = `capi:dedup:${eventId}`;
    const exists = await this.redis.exists(key);
    if (exists) {
      console.log(`[CAPI_DEBUG] Duplicate event skipped: ${eventId}`);
      return true;
    }
    // Set with 24h TTL
    await this.redis.setEx(key, 86400, "1");
    return false;
  }

  /**
   * Send a single event to Meta Conversions API.
   * Handles deduplication, hashing, and EMQ scoring.
   */
  async sendEvent(eventData: CAPIEventData): Promise<CAPIResponse> {
    // Dedup check
    if (await this.isDuplicate(eventData.eventId)) {
      return {
        eventsReceived: 0,
        messages: ["Duplicate event skipped"],
        success: true,
        emqWarnings: [],
      };
    }

    const payload = this.buildPayload(eventData);

    const url = `${this.baseUrl}/${this.pixelId}/events?access_token=${this.accessToken}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const body = await response.json() as Record<string, unknown>;

    if (!response.ok) {
      const errorMsg = JSON.stringify(body.error || body);
      console.error(`[CAPI_DEBUG] CAPI API error: ${errorMsg}`);
      throw new Error(`Meta CAPI error ${response.status}: ${errorMsg}`);
    }

    const eventsReceived = (body.events_received as number) ?? 0;
    const messages = (body.messages as string[]) ?? [];
    const fbtraceId = body.fbtrace_id as string | undefined;

    // Extract EMQ warnings from messages
    const emqWarnings = messages.filter((m) =>
      m.toLowerCase().includes("match quality") ||
      m.toLowerCase().includes("emq") ||
      m.toLowerCase().includes("event_match_quality")
    );

    if (emqWarnings.length > 0) {
      console.warn(`[CAPI_DEBUG] EMQ warnings for event ${eventData.eventId}: ${emqWarnings.join(", ")}`);
    }

    // Estimate EMQ score based on user_data fields provided
    const estimatedEmq = this.estimateEmqScore(eventData.userData);

    return {
      eventsReceived,
      fbtraceId,
      messages,
      success: eventsReceived > 0,
      emqWarnings,
      estimatedEmq,
    };
  }

  /**
   * Convenience: send a Purchase event
   */
  async sendPurchaseEvent(params: {
    eventId: string;
    orderId: string;
    value: number;
    currency: string;
    contentIds: string[];
    numItems: number;
    userData: CAPIUserData;
    eventSourceUrl?: string;
    clientIpAddress?: string;
    clientUserAgent?: string;
  }): Promise<CAPIResponse> {
    return this.sendEvent({
      eventName: "Purchase",
      eventId: params.eventId,
      eventSourceUrl: params.eventSourceUrl,
      clientIpAddress: params.clientIpAddress,
      clientUserAgent: params.clientUserAgent,
      userData: params.userData,
      customData: {
        value: params.value,
        currency: params.currency,
        contentIds: params.contentIds,
        contentType: "product",
        numItems: params.numItems,
        orderid: params.orderId,
      },
    });
  }

  /**
   * Convenience: send an AddToCart event
   */
  async sendAddToCartEvent(params: {
    eventId: string;
    value: number;
    currency: string;
    contentId: string;
    userData: CAPIUserData;
    eventSourceUrl?: string;
  }): Promise<CAPIResponse> {
    return this.sendEvent({
      eventName: "AddToCart",
      eventId: params.eventId,
      eventSourceUrl: params.eventSourceUrl,
      userData: params.userData,
      customData: {
        value: params.value,
        currency: params.currency,
        contentIds: [params.contentId],
        contentType: "product",
      },
    });
  }

  /**
   * Estimate EMQ score (0-10) based on user data richness.
   * Meta uses a proprietary score; this estimates the quality of match signals.
   * Target: >= 7.5
   */
  private estimateEmqScore(userData: CAPIUserData): number {
    let score = 0;

    // High-value signals
    if (userData.email) score += 3.0;
    if (userData.phone) score += 2.5;
    if (userData.fbc) score += 1.5; // fbclid from URL
    if (userData.fbp) score += 0.5; // fbp browser cookie

    // Medium-value signals
    if (userData.firstName && userData.lastName) score += 1.0;
    if (userData.zip) score += 0.5;
    if (userData.city) score += 0.3;
    if (userData.countryCode) score += 0.2;
    if (userData.externalId) score += 0.5;

    return Math.min(score, 10);
  }

  private buildPayload(eventData: CAPIEventData): Record<string, unknown> {
    const hashedUserData = hashUserData(eventData.userData);

    const eventPayload: Record<string, unknown> = {
      event_name: eventData.eventName,
      event_time: eventData.eventTime ?? Math.floor(Date.now() / 1000),
      event_id: eventData.eventId,
      action_source: "website",
      user_data: hashedUserData,
    };

    if (eventData.eventSourceUrl) {
      eventPayload.event_source_url = eventData.eventSourceUrl;
    }
    if (eventData.clientUserAgent) {
      (hashedUserData as Record<string, unknown>).client_user_agent = eventData.clientUserAgent;
    }
    if (eventData.clientIpAddress) {
      (hashedUserData as Record<string, unknown>).client_ip_address = eventData.clientIpAddress;
    }
    if (eventData.customData) {
      eventPayload.custom_data = this.formatCustomData(eventData.customData);
    }

    const payload: Record<string, unknown> = {
      data: [eventPayload],
    };

    if (this.testEventCode) {
      payload.test_event_code = this.testEventCode;
    }

    return payload;
  }

  private formatCustomData(customData: NonNullable<CAPIEventData["customData"]>): Record<string, unknown> {
    const formatted: Record<string, unknown> = {};

    if (customData.value !== undefined) formatted.value = customData.value;
    if (customData.currency) formatted.currency = customData.currency.toUpperCase();
    if (customData.contentIds?.length) formatted.content_ids = customData.contentIds;
    if (customData.contentType) formatted.content_type = customData.contentType;
    if (customData.numItems !== undefined) formatted.num_items = customData.numItems;
    if (customData.contents?.length) {
      formatted.contents = customData.contents.map((c) => ({
        id: c.id,
        quantity: c.quantity,
        ...(c.itemPrice !== undefined ? { item_price: c.itemPrice } : {}),
      }));
    }
    if (customData.orderid) formatted.order_id = customData.orderid;

    return formatted;
  }
}

// ── CLI entry point (for direct testing) ─────────────────────────────────────

if (import.meta.main) {
  const client = new MetaCAPIClient({
    pixelId: Deno.env.get("META_PIXEL_ID") ?? "",
    accessToken: Deno.env.get("META_CAPI_TOKEN") ?? "",
    redisUrl: `redis://:${Deno.env.get("REDIS_PASSWORD")}@localhost:6379`,
    testEventCode: Deno.env.get("META_TEST_EVENT_CODE"),
    apiVersion: "v19.0",
  });

  await client.connect();

  const result = await client.sendPurchaseEvent({
    eventId: `test_purchase_${Date.now()}`,
    orderId: "TEST-001",
    value: 99.99,
    currency: "USD",
    contentIds: ["product-123"],
    numItems: 1,
    userData: {
      email: "test@example.com",
      phone: "+1234567890",
      firstName: "Test",
      lastName: "User",
      countryCode: "us",
    },
    eventSourceUrl: "https://example.com/checkout/thank-you",
  });

  console.log("[CAPI_DEBUG] Test result:", JSON.stringify(result, null, 2));
  console.log(`[CAPI_DEBUG] Estimated EMQ: ${result.estimatedEmq?.toFixed(1)} / 10`);

  await client.disconnect();
}
