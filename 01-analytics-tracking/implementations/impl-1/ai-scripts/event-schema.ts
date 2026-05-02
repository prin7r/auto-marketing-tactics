/**
 * ai-scripts/event-schema.ts
 * Shared event taxonomy types for the dual-stack analytics pipeline.
 * Used by: workflow-1-dual-tracker.json, anomaly-detector.ts,
 *          call-tracking-enrichment.ts, and client-side integration SDKs.
 *
 * Compile check: tsc --strict --noEmit event-schema.ts
 */

// ---------------------------------------------------------------------------
// Core event taxonomy
// ---------------------------------------------------------------------------

/** Top-level market designation — determines which platforms receive the event */
export type Market = "ru" | "global" | "both";

/** Device category — mirrors GA4 + Яндекс.Метрика values */
export type DeviceCategory = "desktop" | "mobile" | "tablet" | "smart_tv" | "unknown";

/** Currency codes used in this stack */
export type CurrencyCode = "RUB" | "USD" | "EUR" | "KZT";

/** Standard UTM parameters */
export interface UTMParams {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
}

// ---------------------------------------------------------------------------
// Standard event names — keep consistent across GA4 + YM
// ---------------------------------------------------------------------------

/** Standardized event names — map to GA4 recommended events where applicable */
export type StandardEventName =
  // Engagement
  | "page_view"
  | "scroll"
  | "click"
  | "video_start"
  | "video_complete"
  | "file_download"
  // Form & lead
  | "form_submit"
  | "form_start"
  | "lead"
  | "contact_request"
  // E-commerce
  | "view_item"
  | "view_item_list"
  | "add_to_cart"
  | "remove_from_cart"
  | "begin_checkout"
  | "add_payment_info"
  | "add_shipping_info"
  | "purchase"
  | "refund"
  // Auth
  | "signup"
  | "login"
  | "logout"
  // SaaS
  | "trial_start"
  | "subscription_start"
  | "subscription_cancel"
  | "feature_use"
  // Call tracking
  | "call_initiated"
  | "call_completed"
  | "call_missed"
  // Custom
  | string;

// ---------------------------------------------------------------------------
// The primary inbound event type (POSTed to n8n webhook)
// ---------------------------------------------------------------------------

/** Main event payload consumed by workflow-1-dual-tracker */
export interface DualTrackEvent extends UTMParams {
  /** Required: event name from StandardEventName */
  event_name: StandardEventName;

  /** GA4 client_id (cookie _ga value) or anonymous ID */
  client_id: string;

  /** Optional: authenticated user ID for identity stitching */
  user_id?: string;

  /** Session ID for grouping events */
  session_id?: string;

  /**
   * Idempotency key — if provided, duplicate events with the same event_id
   * within 1 hour are dropped by the Redis dedup layer.
   * Recommended format: `${event_name}_${client_id}_${timestamp_ms}`
   */
  event_id?: string;

  /** Target market — inferred from country/lang if absent */
  market?: Market;

  /** Full page URL (without PII in query string) */
  page_url?: string;

  /** Page title */
  page_title?: string;

  /** HTTP referrer */
  referrer?: string;

  /** ISO country code (2-letter) for market inference */
  country?: string;

  /** Browser language for market inference */
  lang?: string;

  /** Unix timestamp in milliseconds — defaults to Date.now() */
  timestamp_ms?: number;

  /** Revenue value (for purchase / subscription events) */
  revenue?: number;

  /** Currency code — defaults to RUB */
  currency?: CurrencyCode;

  /** Arbitrary extra parameters passed through to GA4 event_params */
  event_params?: Record<string, string | number | boolean>;
}

// ---------------------------------------------------------------------------
// ClickHouse row types (for INSERT ... FORMAT JSONEachRow)
// ---------------------------------------------------------------------------

/** Raw event row — table: analytics.events */
export interface ClickHouseEventRow {
  event_id: string;
  event_name: string;
  client_id: string;
  user_id: string;
  session_id: string;
  market: string;
  page_url: string;
  referrer: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  utm_content: string;
  utm_term: string;
  revenue: number;
  currency: string;
  event_params: string; // JSON-encoded
  ga4_sent: 0 | 1;
  ym_sent: 0 | 1;
  /** ClickHouse DateTime format: 'YYYY-MM-DD HH:MM:SS' */
  event_ts: string;
}

/** Aggregated session row — table: analytics.sessions */
export interface ClickHouseSessionRow {
  date: string; // YYYY-MM-DD
  source: string;
  medium: string;
  campaign: string;
  device_category: string;
  country: string;
  event_name: string;
  sessions: number;
  users: number;
  new_users: number;
  event_count: number;
  conversions: number;
  revenue: number;
  market: string;
  platform: "ga4" | "yandex_metrica" | "combined";
  synced_at: string; // ClickHouse DateTime
}

/** Conversion row — table: analytics.conversions */
export interface ClickHouseConversionRow {
  conversion_id: string;
  event_id: string;
  client_id: string;
  user_id: string;
  conversion_type: string; // e.g. 'purchase', 'lead', 'trial_start'
  revenue: number;
  currency: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  market: string;
  platform: string;
  conversion_ts: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Anomaly detection types
// ---------------------------------------------------------------------------

export type AnomalySeverity = "info" | "warning" | "critical";
export type AnomalyType = "event_drop" | "event_spike" | "conversion_drop" | "revenue_anomaly";

export interface AnomalyResult {
  type: AnomalyType;
  market: Market;
  platform: string;
  metric: string;
  current_value: number;
  baseline_value: number;
  deviation_pct: number;
  severity: AnomalySeverity;
  detected_at: string; // ISO timestamp
}

// ---------------------------------------------------------------------------
// Call tracking types
// ---------------------------------------------------------------------------

export type CallSentiment = "positive" | "neutral" | "negative";
export type CallIntent =
  | "interested"
  | "price_inquiry"
  | "objection"
  | "already_client"
  | "wrong_number"
  | "not_target"
  | "callback_requested";

/** Incoming Calltouch webhook payload */
export interface CalltouchWebhookPayload {
  /** Call unique ID in Calltouch */
  callId: string;
  /** Caller phone number (may be masked) */
  callerPhone: string;
  /** Answered phone number (your number) */
  calledPhone: string;
  /** Call duration in seconds */
  duration: number;
  /** URL of the call recording (MP3) */
  recordingUrl?: string;
  /** UTM source attributed by Calltouch */
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  /** Site ID */
  siteId: number;
  /** Status: answered, missed, etc. */
  status: "answered" | "missed" | "busy" | "no_answer";
  /** Timestamp of call */
  callTimestamp: string;
}

/** Enriched call result after Claude Haiku 4.5 classification */
export interface EnrichedCallResult {
  callId: string;
  sentiment: CallSentiment;
  intent: CallIntent;
  summary: string;
  lead_score: number; // 0–100
  recommended_action: string;
  classified_at: string;
}
