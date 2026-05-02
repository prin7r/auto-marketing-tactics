/**
 * ОРД-медиатор client — ERID creative registration per ФЗ-38.
 *
 * Supports providers:
 *   - ozon    → OZON ОРД (free tier, recommended)
 *   - vk      → VK Реклама медиатор
 *   - mts     → МТС ОРД
 *   - medianation → Medianation
 *
 * All digital advertising creatives distributed in Russia MUST receive
 * an ERID token from a registered ОРД before launch.
 * Violation: ₽500,000+ fine per occurrence.
 */
import axios, { type AxiosInstance } from "axios";
import axiosRetry from "axios-retry";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";

// ─── ERID token format validation ─────────────────────────────────────────────

/**
 * ERID token format: alphanumeric, 20–40 chars, issued by ERIR registry.
 * Regex per ERIR specification 2024+.
 */
export function isValidEridToken(token: string): boolean {
  return /^[A-Za-z0-9]{20,40}$/.test(token);
}

/**
 * Format ERID marker string for ad creative text/description.
 * Required placement: visible in ad creative.
 */
export function formatEridMarker(eridToken: string): string {
  return `erid: ${eridToken}`;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreativeRegistrationInput {
  /** Internal creative ID from your system */
  internalId: string;
  /** Advertiser's legal name */
  advertiserName: string;
  /** Advertiser INN (tax ID) */
  advertiserInn: string;
  /** Platform where the ad runs: google | yandex | bing | other */
  platform: "google" | "yandex" | "bing" | "other";
  /** Ad text or description */
  creativeText: string;
  /** URL of the landing page / offer */
  targetUrl: string;
  /** Ad format: banner | text | video | native */
  format: "banner" | "text" | "video" | "native";
  /** Start date of the campaign YYYY-MM-DD */
  startDate: string;
  /** End date of the campaign YYYY-MM-DD */
  endDate: string;
  /** Budget in RUB */
  budgetRub?: number;
}

export interface CreativeRegistrationResult {
  eridToken: string;
  registrationId: string;
  status: "registered" | "pending" | "rejected";
  expiresAt?: string;
  mediatorRef: string;
}

export interface EridStatusResult {
  registrationId: string;
  eridToken?: string;
  status: "registered" | "pending" | "rejected" | "expired";
  rejectionReason?: string;
  registeredAt?: string;
  expiresAt?: string;
}

// ─── Client ───────────────────────────────────────────────────────────────────

function createOrdClient(): AxiosInstance {
  const client = axios.create({
    baseURL: config.ERID_MEDIATOR_API_URL,
    headers: {
      Authorization: `Bearer ${config.ERID_MEDIATOR_API_KEY}`,
      "Content-Type": "application/json",
      "X-Mediator-Id": config.ERID_MEDIATOR_ID,
    },
    timeout: 30_000,
  });

  axiosRetry(client, {
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (err) => {
      const s = err.response?.status ?? 0;
      return s === 429 || s >= 500;
    },
  });

  return client;
}

let _client: AxiosInstance | null = null;

function getClient(): AxiosInstance {
  if (!_client) _client = createOrdClient();
  return _client;
}

// ─── Registration ─────────────────────────────────────────────────────────────

/**
 * Register a creative with the ОРД-медиатор and receive ERID token.
 * This MUST be called before the ad is launched — reject and block
 * campaign creation if this call fails.
 */
export async function registerCreative(
  input: CreativeRegistrationInput
): Promise<CreativeRegistrationResult> {
  logger.info(
    {
      internalId: input.internalId,
      platform: input.platform,
      advertiserInn: input.advertiserInn,
    },
    "[ERID_ORD] registering creative"
  );

  const payload = buildPayload(input);

  const response = await getClient().post<{
    erid: string;
    registration_id: string;
    status: string;
    expires_at?: string;
  }>("/creatives/register", payload);

  const data = response.data;

  if (!isValidEridToken(data.erid)) {
    throw new Error(
      `ОРД-медиатор returned invalid ERID token format: ${data.erid}`
    );
  }

  logger.info(
    {
      internalId: input.internalId,
      eridToken: data.erid,
      registrationId: data.registration_id,
    },
    "[ERID_ORD] creative registered successfully"
  );

  return {
    eridToken: data.erid,
    registrationId: data.registration_id,
    status: (data.status as CreativeRegistrationResult["status"]) ?? "registered",
    expiresAt: data.expires_at,
    mediatorRef: `${config.ERID_MEDIATOR_PROVIDER}:${data.registration_id}`,
  };
}

/**
 * Check status of a previously submitted ERID registration.
 */
export async function getRegistrationStatus(
  registrationId: string
): Promise<EridStatusResult> {
  logger.debug(
    { registrationId },
    "[ERID_ORD] checking registration status"
  );

  const response = await getClient().get<{
    registration_id: string;
    erid?: string;
    status: string;
    rejection_reason?: string;
    registered_at?: string;
    expires_at?: string;
  }>(`/creatives/${registrationId}/status`);

  const data = response.data;

  return {
    registrationId: data.registration_id,
    eridToken: data.erid,
    status: data.status as EridStatusResult["status"],
    rejectionReason: data.rejection_reason,
    registeredAt: data.registered_at,
    expiresAt: data.expires_at,
  };
}

// ─── Payload builder (provider-specific normalization) ─────────────────────

function buildPayload(input: CreativeRegistrationInput): Record<string, unknown> {
  // Normalize across OZON/VK/MTS/Medianation provider formats
  // All providers converge to similar JSON schema per ОРД spec 2025
  return {
    mediator_contract_id: config.ERID_MEDIATOR_ID,
    creative: {
      external_id: input.internalId,
      advertiser: {
        name: input.advertiserName,
        inn: input.advertiserInn,
      },
      platform: mapPlatform(input.platform),
      content: {
        text: input.creativeText,
        format: input.format,
        target_url: input.targetUrl,
      },
      placement: {
        start_date: input.startDate,
        end_date: input.endDate,
        budget_rub: input.budgetRub,
      },
    },
  };
}

function mapPlatform(platform: CreativeRegistrationInput["platform"]): string {
  const map: Record<string, string> = {
    google: "google_ads",
    yandex: "yandex_direct",
    bing: "microsoft_ads",
    other: "other",
  };
  return map[platform] ?? "other";
}
