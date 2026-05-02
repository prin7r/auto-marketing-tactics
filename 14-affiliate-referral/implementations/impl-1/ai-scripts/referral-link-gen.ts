/**
 * referral-link-gen.ts
 * UTM parameter builder + Bitly/Rebrandly short-link wrapper + QR code generator.
 *
 * Env vars consumed (from .env.example):
 *   BITLY_ACCESS_TOKEN, BITLY_GROUP_GUID
 *   REBRANDLY_API_KEY, REBRANDLY_WORKSPACE_ID, REBRANDLY_DOMAIN
 *   PORTAL_BASE_URL
 */

import QRCode from "qrcode";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Supported UTM-aware networks */
export type AffiliateNetwork = "impact" | "admitad" | "cj" | "partnerstack" | "refersion" | "direct";

/** Supported short-link providers */
export type ShortLinkProvider = "bitly" | "rebrandly" | "none";

/** Input descriptor for a single referral link */
export interface ReferralLinkInput {
  /** Partner's unique identifier (used as utm_term + sub-ID) */
  partnerId: string;
  /** Campaign slug, e.g. "summer-sale-2026" */
  campaignId: string;
  /** Final destination URL (landing page / checkout / product) */
  destination: string;
  /** Optional override for utm_source (defaults to "affiliate") */
  utmSource?: string;
  /** Optional override for utm_medium (defaults to "referral") */
  utmMedium?: string;
  /** Optional override for utm_content */
  utmContent?: string;
  /** Which network's click-tracking sub-params to append (optional) */
  network?: AffiliateNetwork;
  /** Which short-link service to use (defaults to "bitly" if token present, else "none") */
  shortLinkProvider?: ShortLinkProvider;
  /** Whether to generate a QR code PNG as a base-64 data URL */
  generateQr?: boolean;
}

/** Result for a single referral link */
export interface ReferralLinkResult {
  partnerId: string;
  campaignId: string;
  /** The full UTM-tagged destination URL before shortening */
  longUrl: string;
  /** Short URL if a provider was used; otherwise same as longUrl */
  shortUrl: string;
  /** Base-64 PNG data URL for QR code, or null if not requested */
  qrDataUrl: string | null;
  /** QR code as raw SVG string, or null if not requested */
  qrSvg: string | null;
  /** ISO timestamp of generation */
  generatedAt: string;
  /** Any warning messages (e.g. provider unavailable, fell back to long URL) */
  warnings: string[];
}

/** Batch input for multiple partners sharing the same campaign */
export interface BatchPartner {
  partnerId: string;
  /** Optional per-partner destination override; falls back to batchDestination */
  destination?: string;
  utmContent?: string;
}

export interface BatchInput {
  partners: BatchPartner[];
  campaignId: string;
  /** Default destination used when BatchPartner.destination is not set */
  batchDestination: string;
  network?: AffiliateNetwork;
  shortLinkProvider?: ShortLinkProvider;
  generateQr?: boolean;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Builds a UTM-tagged URL.
 * All values are URI-encoded; empty/undefined params are omitted.
 */
function buildUtmUrl(input: ReferralLinkInput): string {
  const url = new URL(input.destination);

  const utmParams: Record<string, string> = {
    utm_source: input.utmSource ?? "affiliate",
    utm_medium: input.utmMedium ?? "referral",
    utm_campaign: input.campaignId,
    utm_term: input.partnerId,
  };

  if (input.utmContent) {
    utmParams["utm_content"] = input.utmContent;
  }

  for (const [key, value] of Object.entries(utmParams)) {
    if (value) url.searchParams.set(key, value);
  }

  // Append network-specific sub-ID params alongside UTM
  if (input.network && input.network !== "direct") {
    appendNetworkSubIds(url, input.network, input.partnerId, input.campaignId);
  }

  return url.toString();
}

/**
 * Appends network-specific sub-tracking parameters.
 * Sub-IDs let networks reconcile conversions back to our internal partner IDs.
 */
function appendNetworkSubIds(
  url: URL,
  network: AffiliateNetwork,
  partnerId: string,
  campaignId: string
): void {
  switch (network) {
    case "impact":
      // Impact uses subId1-subId5
      url.searchParams.set("subId1", partnerId);
      url.searchParams.set("subId2", campaignId);
      break;
    case "admitad":
      // Admitad uses admitad_uid (set server-side) + sub_id for custom data
      url.searchParams.set("sub_id", partnerId);
      url.searchParams.set("sub_id2", campaignId);
      break;
    case "cj":
      // CJ uses SID (Site ID) for custom reporting
      url.searchParams.set("SID", `${partnerId}_${campaignId}`);
      break;
    case "partnerstack":
      // PartnerStack uses ps_partner + ps_xid
      url.searchParams.set("ps_partner", partnerId);
      url.searchParams.set("ps_xid", campaignId);
      break;
    case "refersion":
      // Refersion uses rfsn cookie; append as query param for landing
      url.searchParams.set("rfsn", `${partnerId}.${campaignId}`);
      break;
  }
}

// ---------------------------------------------------------------------------
// Bitly integration
// ---------------------------------------------------------------------------

interface BitlyApiResponse {
  link: string;
  id: string;
  long_url: string;
}

/**
 * Shortens a URL via Bitly v4 API.
 * Returns the short URL or throws on API error.
 * Env: BITLY_ACCESS_TOKEN, BITLY_GROUP_GUID
 */
async function shortenWithBitly(longUrl: string): Promise<string> {
  const token = process.env.BITLY_ACCESS_TOKEN;
  const groupGuid = process.env.BITLY_GROUP_GUID;

  if (!token) throw new Error("BITLY_ACCESS_TOKEN is not set");

  const body: Record<string, string> = { long_url: longUrl };
  if (groupGuid) body["group_guid"] = groupGuid;

  const response = await fetch("https://api-ssl.bitly.com/v4/shorten", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Bitly API error ${response.status}: ${errText}`);
  }

  const data = (await response.json()) as BitlyApiResponse;
  return data.link;
}

// ---------------------------------------------------------------------------
// Rebrandly integration
// ---------------------------------------------------------------------------

interface RebrandlyApiResponse {
  shortUrl: string;
  id: string;
}

/**
 * Shortens a URL via Rebrandly API.
 * Env: REBRANDLY_API_KEY, REBRANDLY_WORKSPACE_ID, REBRANDLY_DOMAIN
 */
async function shortenWithRebrandly(longUrl: string): Promise<string> {
  const apiKey = process.env.REBRANDLY_API_KEY;
  const workspaceId = process.env.REBRANDLY_WORKSPACE_ID;
  const domain = process.env.REBRANDLY_DOMAIN;

  if (!apiKey) throw new Error("REBRANDLY_API_KEY is not set");

  const body: Record<string, unknown> = { destination: longUrl };
  if (domain) body["domain"] = { fullName: domain };

  const headers: Record<string, string> = {
    apikey: apiKey,
    "Content-Type": "application/json",
  };
  if (workspaceId) headers["workspace"] = workspaceId;

  const response = await fetch("https://api.rebrandly.com/v1/links", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Rebrandly API error ${response.status}: ${errText}`);
  }

  const data = (await response.json()) as RebrandlyApiResponse;
  return `https://${data.shortUrl}`;
}

// ---------------------------------------------------------------------------
// QR code generation
// ---------------------------------------------------------------------------

/**
 * Generates a QR code as a base-64 PNG data URL.
 */
async function generateQrDataUrl(url: string): Promise<string> {
  return await QRCode.toDataURL(url, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 300,
    color: { dark: "#000000", light: "#ffffff" },
  });
}

/**
 * Generates a QR code as an SVG string.
 */
async function generateQrSvg(url: string): Promise<string> {
  return await QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
  });
}

// ---------------------------------------------------------------------------
// Core logic — detect provider from environment
// ---------------------------------------------------------------------------

function resolveProvider(requested?: ShortLinkProvider): ShortLinkProvider {
  if (requested && requested !== "none") return requested;
  if (process.env.BITLY_ACCESS_TOKEN?.trim()) return "bitly";
  if (process.env.REBRANDLY_API_KEY?.trim()) return "rebrandly";
  return "none";
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Generates a complete referral link for a single partner + campaign pair.
 *
 * @example
 * const result = await generateReferralLink("partner-42", "summer-2026", "https://yoursite.com/lp");
 * console.log(result.shortUrl); // https://bit.ly/3xAbCdE
 * console.log(result.qrDataUrl); // data:image/png;base64,...
 */
export async function generateReferralLink(
  partnerId: string,
  campaignId: string,
  destination: string,
  options: Omit<ReferralLinkInput, "partnerId" | "campaignId" | "destination"> = {}
): Promise<ReferralLinkResult> {
  const input: ReferralLinkInput = {
    partnerId,
    campaignId,
    destination,
    ...options,
  };

  const warnings: string[] = [];
  const longUrl = buildUtmUrl(input);

  const provider = resolveProvider(input.shortLinkProvider);
  let shortUrl = longUrl;

  if (provider === "bitly") {
    try {
      shortUrl = await shortenWithBitly(longUrl);
    } catch (err) {
      warnings.push(`Bitly shortening failed: ${(err as Error).message}. Using long URL.`);
    }
  } else if (provider === "rebrandly") {
    try {
      shortUrl = await shortenWithRebrandly(longUrl);
    } catch (err) {
      warnings.push(`Rebrandly shortening failed: ${(err as Error).message}. Using long URL.`);
    }
  }

  const urlForQr = shortUrl !== longUrl ? shortUrl : longUrl;
  let qrDataUrl: string | null = null;
  let qrSvg: string | null = null;

  if (input.generateQr) {
    try {
      [qrDataUrl, qrSvg] = await Promise.all([
        generateQrDataUrl(urlForQr),
        generateQrSvg(urlForQr),
      ]);
    } catch (err) {
      warnings.push(`QR code generation failed: ${(err as Error).message}`);
    }
  }

  return {
    partnerId,
    campaignId,
    longUrl,
    shortUrl,
    qrDataUrl,
    qrSvg,
    generatedAt: new Date().toISOString(),
    warnings,
  };
}

/**
 * Generates referral links for multiple partners in parallel (max 5 concurrent
 * to avoid rate-limiting Bitly/Rebrandly free-tier quotas).
 *
 * @example
 * const results = await batchGenerateLinks({
 *   partners: [{ partnerId: "p1" }, { partnerId: "p2", destination: "https://alt.com" }],
 *   campaignId: "q2-2026",
 *   batchDestination: "https://yoursite.com/lp",
 *   generateQr: false,
 * });
 */
export async function batchGenerateLinks(batch: BatchInput): Promise<ReferralLinkResult[]> {
  const CONCURRENCY = 5;
  const results: ReferralLinkResult[] = [];

  for (let i = 0; i < batch.partners.length; i += CONCURRENCY) {
    const slice = batch.partners.slice(i, i + CONCURRENCY);
    const chunk = await Promise.all(
      slice.map((p) =>
        generateReferralLink(
          p.partnerId,
          batch.campaignId,
          p.destination ?? batch.batchDestination,
          {
            network: batch.network,
            shortLinkProvider: batch.shortLinkProvider,
            generateQr: batch.generateQr,
            utmContent: p.utmContent,
          }
        )
      )
    );
    results.push(...chunk);
  }

  return results;
}
