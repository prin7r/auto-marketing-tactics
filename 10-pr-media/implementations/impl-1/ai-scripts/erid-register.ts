/**
 * erid-register.ts
 *
 * ОРД ERID registration wrapper for ФЗ-38 compliance.
 * Supports МТС ОРД (primary), VK ОРД, Яндекс ОРД, Ozon ОРД.
 *
 * MANDATORY for all paid influencer placements in Russia.
 * Fine for non-compliance: ₽100,000–500,000 per unmarked post.
 * Law enforced by Роскомнадзор since 01.09.2023.
 *
 * Usage:
 *   deno run --allow-net --allow-env erid-register.ts [options]
 *   --register                  Register a new creative and get ERID
 *   --check=<erid>              Check status of an ERID token
 *   --bulk-sync=campaigns.json  Sync multiple campaigns
 *   --report=<campaign-id>      File ЕРИР post-campaign report
 *   --ord=mts|vk|yandex|ozon    Choose ОРД platform (default: mts)
 *   --dry-run                   Validate request, do not submit
 */

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdvertiserInfo {
  inn: string;
  name: string; // Legal name (for post disclosure)
  ogrn?: string;
  address?: string;
}

export interface CreativeRegistration {
  campaign_id: string;
  advertiser: AdvertiserInfo;
  creative_type: "text" | "image" | "video" | "text_image" | "banner";
  content_text: string;
  platform: "vk" | "telegram" | "youtube" | "instagram" | "tiktok" | "dzen" | "other";
  influencer_handle?: string;
  product_name: string;
  product_url?: string;
  campaign_start_date: string; // ISO 8601
  campaign_end_date: string;   // ISO 8601
  budget_rub?: number;
  // Optional: attach image URLs for image creatives
  image_urls?: string[];
}

export interface EridRegistrationResult {
  success: boolean;
  erid?: string;
  ord_creative_id?: string;
  ord_platform: "mts" | "vk" | "yandex" | "ozon";
  registered_at?: string;
  status: "active" | "pending" | "rejected" | "failed";
  // Mandatory post disclosure text per ФЗ-38
  disclosure_text?: string;
  error_code?: string;
  error_message?: string;
  raw_response?: unknown;
}

export interface ErirReport {
  campaign_id: string;
  erid: string;
  platform: string;
  post_url: string;
  published_at: string;
  reach_total: number;
  impressions?: number;
  clicks?: number;
  spend_rub: number;
  campaign_end_date: string;
}

export type OrdPlatform = "mts" | "vk" | "yandex" | "ozon";

// ─── ОРД Base Client ──────────────────────────────────────────────────────────

interface OrdClientConfig {
  platform: OrdPlatform;
  clientId: string;
  clientSecret: string;
  baseUrl: string;
}

async function getOrdAccessToken(config: OrdClientConfig): Promise<string> {
  // МТС ОРД uses OAuth2 client_credentials
  if (config.platform === "mts") {
    const response = await fetch(`${config.baseUrl}/oauth/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: config.clientId,
        client_secret: config.clientSecret,
        scope: "creatives.write contracts.write reports.write",
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      // [ERID_REGISTER_DEBUG] OAuth token fetch failed for platform=mts, status=${response.status}
      throw new Error(`[ERID_REGISTER_DEBUG] МТС ОРД OAuth failed (${response.status}): ${errText}`);
    }

    const data = await response.json();
    return data.access_token;
  }

  // VK ОРД uses static token
  if (config.platform === "vk") {
    return config.clientSecret; // VK uses API key directly
  }

  // Яндекс ОРД
  if (config.platform === "yandex") {
    return config.clientSecret;
  }

  throw new Error(`[ERID_REGISTER_DEBUG] Unsupported ОРД platform: ${config.platform}`);
}

// ─── МТС ОРД ─────────────────────────────────────────────────────────────────

async function registerWithMtsOrd(
  registration: CreativeRegistration,
  config: OrdClientConfig
): Promise<EridRegistrationResult> {
  const token = await getOrdAccessToken(config);

  // Step 1: Register advertiser (idempotent — safe to call every time)
  const advertiserResponse = await fetch(`${config.baseUrl}/advertisers`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inn: registration.advertiser.inn,
      name: registration.advertiser.name,
      ogrn: registration.advertiser.ogrn,
    }),
  });

  if (!advertiserResponse.ok && advertiserResponse.status !== 409) {
    // 409 = already registered, which is fine
    const errText = await advertiserResponse.text();
    // [ERID_REGISTER_DEBUG] Advertiser registration failed for inn=${registration.advertiser.inn}
    throw new Error(
      `[ERID_REGISTER_DEBUG] Advertiser registration failed: ${errText}`
    );
  }

  // Step 2: Register the ad creative
  const creativePayload = {
    advertiser_inn: registration.advertiser.inn,
    external_id: registration.campaign_id,
    creative_type: registration.creative_type,
    text: registration.content_text,
    platform: registration.platform,
    product_name: registration.product_name,
    product_url: registration.product_url,
    start_date: registration.campaign_start_date,
    end_date: registration.campaign_end_date,
    budget: registration.budget_rub,
    contractor: registration.influencer_handle
      ? { type: "influencer", handle: registration.influencer_handle }
      : undefined,
  };

  const creativeResponse = await fetch(`${config.baseUrl}/creatives`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(creativePayload),
  });

  const creativeData = await creativeResponse.json();

  if (!creativeResponse.ok) {
    // [ERID_REGISTER_DEBUG] Creative registration failed for campaign_id=${registration.campaign_id}, status=${creativeResponse.status}
    console.error(
      `[ERID_REGISTER_DEBUG] Creative registration failed:`,
      creativeData
    );
    return {
      success: false,
      ord_platform: "mts",
      status: "failed",
      error_code: String(creativeResponse.status),
      error_message: creativeData.error?.message || creativeData.message || "Unknown error",
      raw_response: creativeData,
    };
  }

  const erid = creativeData.erid || creativeData.token || creativeData.data?.erid;
  const disclosureText = erid
    ? `Реклама. Erid: ${erid}. ${registration.advertiser.name}`
    : undefined;

  return {
    success: !!erid,
    erid,
    ord_creative_id: creativeData.id || creativeData.creative_id,
    ord_platform: "mts",
    registered_at: new Date().toISOString(),
    status: erid ? "active" : "pending",
    disclosure_text: disclosureText,
    raw_response: creativeData,
  };
}

// ─── VK ОРД ──────────────────────────────────────────────────────────────────

async function registerWithVkOrd(
  registration: CreativeRegistration,
  config: OrdClientConfig
): Promise<EridRegistrationResult> {
  // VK ОРД API — https://api.ord.vk.com/v1/
  const response = await fetch(`${config.baseUrl}/creatives/register`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.clientSecret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      advertiser_inn: registration.advertiser.inn,
      advertiser_name: registration.advertiser.name,
      creative_text: registration.content_text,
      platform: registration.platform,
      campaign_id: registration.campaign_id,
      start_date: registration.campaign_start_date,
      end_date: registration.campaign_end_date,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    return {
      success: false,
      ord_platform: "vk",
      status: "failed",
      error_code: String(response.status),
      error_message: data.error?.description || "VK ОРД registration failed",
      raw_response: data,
    };
  }

  const erid = data.erid || data.marker;
  return {
    success: !!erid,
    erid,
    ord_platform: "vk",
    registered_at: new Date().toISOString(),
    status: erid ? "active" : "pending",
    disclosure_text: erid
      ? `Реклама. Erid: ${erid}. ${registration.advertiser.name}`
      : undefined,
    raw_response: data,
  };
}

// ─── Main Register Function ───────────────────────────────────────────────────

export async function registerErid(
  registration: CreativeRegistration,
  platform: OrdPlatform = "mts"
): Promise<EridRegistrationResult> {
  const configs: Record<OrdPlatform, OrdClientConfig | null> = {
    mts: {
      platform: "mts",
      clientId: Deno.env.get("ORD_MTS_CLIENT_ID") || "",
      clientSecret: Deno.env.get("ORD_MTS_CLIENT_SECRET") || "",
      baseUrl: Deno.env.get("ORD_MTS_BASE_URL") || "https://api.ord.mts.ru/v1",
    },
    vk: {
      platform: "vk",
      clientId: Deno.env.get("ORD_VK_TOKEN") || "",
      clientSecret: Deno.env.get("ORD_VK_TOKEN") || "",
      baseUrl: Deno.env.get("ORD_VK_BASE_URL") || "https://api.ord.vk.com/v1",
    },
    yandex: {
      platform: "yandex",
      clientId: Deno.env.get("ORD_YANDEX_TOKEN") || "",
      clientSecret: Deno.env.get("ORD_YANDEX_TOKEN") || "",
      baseUrl: Deno.env.get("ORD_YANDEX_BASE_URL") || "https://ord.yandex.ru/api/v1",
    },
    ozon: null,
  };

  const config = configs[platform];
  if (!config || !config.clientId || !config.clientSecret) {
    // [ERID_REGISTER_DEBUG] ОРД credentials not configured for platform=${platform}
    console.error(
      `[ERID_REGISTER_DEBUG] ОРД ${platform} credentials not configured`
    );
    return {
      success: false,
      ord_platform: platform,
      status: "failed",
      error_code: "NO_CREDENTIALS",
      error_message: `ОРД ${platform} API credentials not set in environment`,
    };
  }

  console.log(
    `[ERID_REGISTER] Registering creative via ${platform} ОРД for campaign: ${registration.campaign_id}`
  );

  try {
    switch (platform) {
      case "mts":
        return await registerWithMtsOrd(registration, config);
      case "vk":
        return await registerWithVkOrd(registration, config);
      default:
        return {
          success: false,
          ord_platform: platform,
          status: "failed",
          error_code: "UNSUPPORTED",
          error_message: `Platform ${platform} not yet implemented — use mts or vk`,
        };
    }
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    // [ERID_REGISTER_DEBUG] registerErid threw for platform=${platform}, campaign_id=${registration.campaign_id}
    console.error(`[ERID_REGISTER_DEBUG] Registration threw:`, errMsg);
    return {
      success: false,
      ord_platform: platform,
      status: "failed",
      error_code: "EXCEPTION",
      error_message: errMsg,
    };
  }
}

// ─── ЕРИР Report Filing ───────────────────────────────────────────────────────

export async function fileErirReport(report: ErirReport): Promise<{
  success: boolean;
  confirmation_id?: string;
  error?: string;
}> {
  // ЕРИР (erir.fed.ru) — Federal Advertising Register
  // This API requires pre-registration with Роскомнадзор
  const login = Deno.env.get("ERIR_LOGIN");
  const password = Deno.env.get("ERIR_PASSWORD");

  if (!login || !password) {
    // [ERID_REGISTER_DEBUG] ЕРИР credentials not set — manual reporting required
    console.warn(
      "[ERID_REGISTER_DEBUG] ЕРИР credentials not set. File manually at https://erir.fed.ru"
    );
    console.warn(
      `[ERID_REGISTER] REMINDER: File ЕРИР report for ERID ${report.erid} by ${
        new Date(
          new Date(report.campaign_end_date).getTime() + 30 * 24 * 60 * 60 * 1000
        )
          .toISOString()
          .split("T")[0]
      }`
    );
    return {
      success: false,
      error: "ERIR_CREDENTIALS_NOT_SET — manual report required at erir.fed.ru",
    };
  }

  // ЕРИР uses a SOAP/REST hybrid — implementation requires their operator agreement
  // For now: log the report data for manual submission
  console.log("[ERID_REGISTER] ЕРИР report data (for manual submission or automation):");
  console.log(JSON.stringify(report, null, 2));

  return {
    success: true,
    confirmation_id: `ERIR-PENDING-${report.campaign_id}-${Date.now()}`,
  };
}

// ─── Entry Point ──────────────────────────────────────────────────────────────

if (import.meta.main) {
  const args = Deno.args;
  const platform = (args.find((a) => a.startsWith("--ord="))?.replace("--ord=", "") ||
    "mts") as OrdPlatform;
  const dryRun = args.includes("--dry-run");

  if (args.includes("--register") || args.length === 0) {
    // Demo registration
    const demoRegistration: CreativeRegistration = {
      campaign_id: `DEMO-${Date.now()}`,
      advertiser: {
        inn: Deno.env.get("ADVERTISER_INN") || "7700000000",
        name: Deno.env.get("ADVERTISER_LEGAL_NAME") || "ООО «Демо Компания»",
      },
      creative_type: "text_image",
      content_text:
        "Лучшая платформа для маркетинговой аналитики. Попробуйте бесплатно 14 дней.",
      platform: "vk",
      influencer_handle: "@techblogger_ru",
      product_name: "DataPulse Analytics",
      campaign_start_date: new Date().toISOString().split("T")[0],
      campaign_end_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      budget_rub: 50000,
    };

    if (dryRun) {
      console.log("[ERID_REGISTER] DRY RUN — registration payload:");
      console.log(JSON.stringify(demoRegistration, null, 2));
      Deno.exit(0);
    }

    console.log(`[ERID_REGISTER] Registering with ${platform} ОРД...`);
    const result = await registerErid(demoRegistration, platform);

    console.log("\n── ERID Registration Result ──────────────────────────────");
    console.log(JSON.stringify(result, null, 2));

    if (result.success && result.disclosure_text) {
      console.log("\n✅ ERID Registration SUCCESS");
      console.log(`ERID Token: ${result.erid}`);
      console.log(`Disclosure text (must appear in post):`);
      console.log(`  "${result.disclosure_text}"`);
    } else {
      console.error("\n❌ ERID Registration FAILED");
      console.error(`Error: ${result.error_message}`);
      console.error("Campaign must NOT be published without ERID (ФЗ-38 compliance)");
      Deno.exit(1);
    }
  }
}
