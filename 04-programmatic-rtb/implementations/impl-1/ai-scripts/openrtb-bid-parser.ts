/**
 * OpenRTB 2.6 Bid Request Parser
 *
 * Parses incoming OpenRTB 2.6 bid requests and logs structured records
 * to ClickHouse (bid_requests table) for analytics and debugging.
 *
 * Uses the `openrtb2` npm package for type-safe bid request/response schemas.
 * OpenRTB 2.6 spec: https://iabtechlab.com/standards/openrtb/
 *
 * Key 2026 additions in OpenRTB 2.6:
 *   - Supply Chain Object (schain) — full auction path transparency
 *   - User Agent Client Hints (ua hints) — replaces User-Agent string
 *   - DOOH (Digital Out-of-Home) object
 *   - Privacy signal fields (regs.gpp, regs.gpp_sid) — Global Privacy Platform
 *   - UID 2.0 token in user.eids[].source="uidapi.com"
 *
 * TODO: verify openrtb2 package version compatibility with OpenRTB 2.6:
 *   https://www.npmjs.com/package/openrtb2
 */

import type {
  BidRequest,
  BidResponse,
  Imp,
  User,
  Site,
  App,
} from "openrtb2";

// ─── Types ───────────────────────────────────────────────────────────────────

export interface ParsedBidRequest {
  /** OpenRTB bid request ID */
  bidId: string;
  /** Timestamp (ms) when request was received */
  receivedAt: number;
  /** Publisher/site details */
  site?: {
    domain: string;
    page: string;
    cat?: string[];
    ref?: string;
  };
  /** App details (mobile) */
  app?: {
    bundle: string;
    storeUrl?: string;
    cat?: string[];
  };
  /** User identity signals */
  identity: {
    hasUid2Token: boolean;
    uid2Token?: string;
    hasRampId: boolean;
    rampId?: string;
    hasIdfaGaid: boolean;
    cookiePresent: boolean;
    /** Topics API cohort IDs (Privacy Sandbox) */
    topicsApi: number[];
  };
  /** Privacy/consent signals */
  privacy: {
    gdprApplies: boolean;
    consentString?: string;
    usPrivacy?: string;
    gpp?: string;
    coppa: boolean;
  };
  /** Impression details */
  impressions: ParsedImpression[];
  /** Supply chain (schain) */
  schain?: {
    complete: boolean;
    hops: number;
    topDomain?: string;
  };
  /** Device signals */
  device?: {
    ua?: string;
    ip?: string;
    deviceType?: number;
    os?: string;
    geo?: { country?: string; region?: string };
  };
  /** Auction type */
  auctionType: number;
  /** Timeout ms */
  tmax?: number;
}

export interface ParsedImpression {
  impId: string;
  isDisplay: boolean;
  isVideo: boolean;
  isNative: boolean;
  isBanner: boolean;
  bidFloor?: number;
  bidFloorCur?: string;
  sizes?: Array<[number, number]>;
  /** Video VAST details */
  videoProtocols?: number[];
  videoMimes?: string[];
  videoPlacement?: number;
  /** Private marketplace deals */
  pmpDeals?: string[];
  /** Rewarded (mobile) */
  rewarded?: boolean;
}

// ─── Identity Extraction ──────────────────────────────────────────────────────

/**
 * Extract identity signals from OpenRTB 2.6 user object.
 * EIDs (Extended IDs) carry UID 2.0, RampID, and other identity tokens.
 * Reference: IAB Tech Lab EID spec https://github.com/InteractiveAdvertisingBureau/openrtb/blob/master/extensions/community_extensions/eids.md
 */
export function extractIdentitySignals(user: User | undefined): ParsedBidRequest["identity"] {
  if (!user) {
    return {
      hasUid2Token: false,
      hasRampId: false,
      hasIdfaGaid: false,
      cookiePresent: false,
      topicsApi: [],
    };
  }

  let uid2Token: string | undefined;
  let rampId: string | undefined;
  let hasIdfaGaid = false;
  const topicsApi: number[] = [];

  // Parse EIDs array (OpenRTB 2.6 standard identity resolution)
  const eids = (user as any).eids ?? [];
  for (const eid of eids) {
    const source: string = eid.source ?? "";
    const ids: Array<{ id: string; atype?: number }> = eid.uids ?? [];

    if (source === "uidapi.com" && ids[0]?.id) {
      uid2Token = ids[0].id;
    } else if (source === "liveramp.com" && ids[0]?.id) {
      rampId = ids[0].id;
    } else if (
      (source === "adserver.org" || source === "criteo.com") &&
      ids[0]?.atype === 3
    ) {
      hasIdfaGaid = true;
    }
  }

  // Privacy Sandbox Topics API signal (2026: carried in user.topics or user.data)
  const userData = (user as any).data ?? [];
  for (const dataItem of userData) {
    if (dataItem.name === "topicsapi.google.com" || dataItem.ext?.segtax === 600) {
      const segments = dataItem.segment ?? [];
      topicsApi.push(...segments.map((s: any) => parseInt(s.id || "0")));
    }
  }

  return {
    hasUid2Token: !!uid2Token,
    uid2Token,
    hasRampId: !!rampId,
    rampId,
    hasIdfaGaid,
    cookiePresent: !!user.buyeruid,
    topicsApi,
  };
}

// ─── Impression Parsing ───────────────────────────────────────────────────────

export function parseImpression(imp: Imp): ParsedImpression {
  const sizes: Array<[number, number]> = [];
  if (imp.banner?.format) {
    for (const fmt of imp.banner.format) {
      if (fmt.w && fmt.h) sizes.push([fmt.w, fmt.h]);
    }
  } else if (imp.banner?.w && imp.banner?.h) {
    sizes.push([imp.banner.w, imp.banner.h]);
  }

  const pmpDeals = imp.pmp?.deals?.map((d) => d.id ?? "") ?? [];

  return {
    impId: imp.id,
    isDisplay: !!imp.banner,
    isVideo: !!imp.video,
    isNative: !!imp.native,
    isBanner: !!imp.banner,
    bidFloor: imp.bidfloor,
    bidFloorCur: imp.bidfloorcur ?? "USD",
    sizes,
    videoProtocols: imp.video?.protocols,
    videoMimes: imp.video?.mimes,
    videoPlacement: imp.video?.placement,
    pmpDeals,
    rewarded: (imp as any).rwdd === 1,
  };
}

// ─── Main Parser ─────────────────────────────────────────────────────────────

export function parseBidRequest(raw: BidRequest): ParsedBidRequest {
  const identity = extractIdentitySignals(raw.user);
  const impressions = (raw.imp ?? []).map(parseImpression);

  // Supply chain
  const schain = (raw.source as any)?.schain;
  const schainParsed = schain
    ? {
        complete: schain.complete === 1,
        hops: (schain.nodes ?? []).length,
        topDomain: schain.nodes?.[0]?.domain,
      }
    : undefined;

  // Privacy
  const regs = raw.regs as any;
  const privacy: ParsedBidRequest["privacy"] = {
    gdprApplies: regs?.gdpr === 1,
    consentString: raw.user?.consent,
    usPrivacy: regs?.us_privacy,
    gpp: regs?.gpp,
    coppa: regs?.coppa === 1,
  };

  // Site/App
  let site: ParsedBidRequest["site"] | undefined;
  if (raw.site) {
    site = {
      domain: raw.site.domain ?? "",
      page: raw.site.page ?? "",
      cat: raw.site.cat,
      ref: raw.site.ref,
    };
  }

  let app: ParsedBidRequest["app"] | undefined;
  if (raw.app) {
    app = {
      bundle: raw.app.bundle ?? "",
      storeUrl: raw.app.storeurl,
      cat: raw.app.cat,
    };
  }

  // Device
  const device: ParsedBidRequest["device"] | undefined = raw.device
    ? {
        ua: raw.device.ua,
        ip: raw.device.ip,
        deviceType: raw.device.devicetype,
        os: raw.device.os,
        geo: raw.device.geo
          ? {
              country: raw.device.geo.country,
              region: raw.device.geo.region,
            }
          : undefined,
      }
    : undefined;

  return {
    bidId: raw.id,
    receivedAt: Date.now(),
    site,
    app,
    identity,
    privacy,
    impressions,
    schain: schainParsed,
    device,
    auctionType: raw.at ?? 2,
    tmax: raw.tmax,
  };
}

// ─── ClickHouse Row Builder ───────────────────────────────────────────────────

/**
 * Convert a parsed bid request to a ClickHouse INSERT row for the bid_requests table.
 * Schema: see sql/001-schema.sql bid_requests table.
 */
export function toClickHouseRow(parsed: ParsedBidRequest): Record<string, unknown> {
  const imp = parsed.impressions[0];

  return {
    bid_id: parsed.bidId,
    received_at: new Date(parsed.receivedAt).toISOString().slice(0, 19).replace("T", " "),
    domain: parsed.site?.domain ?? parsed.app?.bundle ?? "",
    page: parsed.site?.page ?? "",
    imp_type: imp?.isVideo ? "video" : imp?.isNative ? "native" : "display",
    bid_floor: imp?.bidFloor ?? 0,
    bid_floor_cur: imp?.bidFloorCur ?? "USD",
    has_uid2: parsed.identity.hasUid2Token ? 1 : 0,
    has_rampid: parsed.identity.hasRampId ? 1 : 0,
    has_cookie: parsed.identity.cookiePresent ? 1 : 0,
    topics_count: parsed.identity.topicsApi.length,
    gdpr_applies: parsed.privacy.gdprApplies ? 1 : 0,
    coppa: parsed.privacy.coppa ? 1 : 0,
    country: parsed.device?.geo?.country ?? "",
    device_type: parsed.device?.deviceType ?? 0,
    schain_hops: parsed.schain?.hops ?? 0,
    schain_complete: parsed.schain?.complete ? 1 : 0,
    auction_type: parsed.auctionType,
    tmax: parsed.tmax ?? 0,
    pmp_deals: imp?.pmpDeals?.length ?? 0,
  };
}

// ─── CLI Entry ────────────────────────────────────────────────────────────────

if (require.main === module) {
  // Example: parse a minimal OpenRTB 2.6 bid request
  const sampleBidRequest: BidRequest = {
    id: "test-bid-001",
    imp: [
      {
        id: "imp-1",
        banner: { format: [{ w: 300, h: 250 }, { w: 728, h: 90 }] },
        bidfloor: 1.5,
        bidfloorcur: "USD",
      },
    ],
    site: {
      domain: "techcrunch.com",
      page: "https://techcrunch.com/2026/ai-marketing",
      cat: ["IAB19-18"],
    },
    user: {
      id: "user-abc123",
      eids: [
        {
          source: "uidapi.com",
          uids: [{ id: "uid2-token-ENCRYPTED", atype: 3 }],
        },
      ],
    } as User,
    regs: { gdpr: 1 } as any,
    at: 2,
    tmax: 150,
  };

  const parsed = parseBidRequest(sampleBidRequest);
  console.log("[OPENRTB_PARSER] Parsed bid request:");
  console.log(JSON.stringify(parsed, null, 2));

  const row = toClickHouseRow(parsed);
  console.log("[OPENRTB_PARSER] ClickHouse row:");
  console.log(JSON.stringify(row, null, 2));
}
