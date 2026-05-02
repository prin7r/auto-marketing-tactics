import { GoogleAdsApi, type Customer, enums } from "google-ads-api";
import { config } from "../config.js";
import { logger } from "../lib/logger.js";
import { withRetry } from "../lib/retry.js";

// ─── Rate-limit tracker ───────────────────────────────────────────────────────
let dailyOpsUsed = 0;
let opsResetAt = Date.now() + 86_400_000;

function trackOp(count = 1): void {
  if (Date.now() > opsResetAt) {
    dailyOpsUsed = 0;
    opsResetAt = Date.now() + 86_400_000;
  }
  dailyOpsUsed += count;
  if (dailyOpsUsed >= config.GOOGLE_ADS_DAILY_OPS_LIMIT * 0.9) {
    logger.warn(
      { dailyOpsUsed, limit: config.GOOGLE_ADS_DAILY_OPS_LIMIT },
      "[GOOGLE_ADS] Approaching daily operations limit (90%)"
    );
  }
}

export function getDailyOpsUsed(): number {
  return dailyOpsUsed;
}

// ─── Client singleton ─────────────────────────────────────────────────────────
let _api: GoogleAdsApi | null = null;

function getApi(): GoogleAdsApi {
  if (!_api) {
    _api = new GoogleAdsApi({
      developer_token: config.GOOGLE_ADS_DEVELOPER_TOKEN,
      client_id: config.GOOGLE_ADS_CLIENT_ID,
      client_secret: config.GOOGLE_ADS_CLIENT_SECRET,
    });
  }
  return _api;
}

function getCustomer(): Customer {
  return getApi().Customer({
    customer_id: config.GOOGLE_ADS_CUSTOMER_ID,
    login_customer_id: config.GOOGLE_ADS_LOGIN_CUSTOMER_ID,
    refresh_token: config.GOOGLE_ADS_REFRESH_TOKEN,
  });
}

// ─── GAQL query helper ────────────────────────────────────────────────────────

export interface GaqlRow {
  [key: string]: unknown;
}

/**
 * Execute a GAQL query with automatic pagination and retry.
 */
export async function gaqlQuery(query: string): Promise<GaqlRow[]> {
  logger.debug({ query }, "[GOOGLE_ADS] executing GAQL query");

  return withRetry(
    async () => {
      const customer = getCustomer();
      const rows = await customer.query(query);
      trackOp(1);
      return rows as GaqlRow[];
    },
    { operationName: "gaqlQuery", retries: 3 }
  );
}

// ─── GAQL builders ───────────────────────────────────────────────────────────

export function buildCampaignQuery(customerId: string): string {
  return `
    SELECT
      campaign.id,
      campaign.name,
      campaign.status,
      campaign.advertising_channel_type,
      campaign.bidding_strategy_type,
      campaign.target_cpa.target_cpa_micros,
      campaign.target_roas.target_roas,
      campaign_budget.amount_micros,
      metrics.impressions,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions,
      metrics.conversions_value
    FROM campaign
    WHERE campaign.status != 'REMOVED'
    AND segments.date DURING LAST_7_DAYS
  `.trim();
}

export function buildKeywordViewQuery(): string {
  return `
    SELECT
      ad_group_criterion.keyword.text,
      ad_group_criterion.keyword.match_type,
      ad_group_criterion.status,
      ad_group_criterion.criterion_id,
      ad_group.id,
      ad_group.name,
      campaign.id,
      campaign.name,
      metrics.impressions,
      metrics.clicks,
      metrics.cost_micros,
      metrics.conversions,
      metrics.average_cpc
    FROM keyword_view
    WHERE ad_group_criterion.status != 'REMOVED'
    AND segments.date DURING LAST_7_DAYS
  `.trim();
}

export function buildSearchTermQuery(): string {
  return `
    SELECT
      search_term_view.search_term,
      search_term_view.status,
      campaign.id,
      campaign.name,
      ad_group.id,
      metrics.impressions,
      metrics.clicks,
      metrics.conversions,
      metrics.cost_micros
    FROM search_term_view
    WHERE segments.date DURING LAST_30_DAYS
    AND metrics.impressions > 10
  `.trim();
}

// ─── Mutate helpers ───────────────────────────────────────────────────────────

export interface BidAdjustmentInput {
  adGroupId: string;
  criterionId: string;
  bidMicros: number;
}

/**
 * Apply keyword bid adjustments via adGroupCriteria mutate.
 */
export async function applyKeywordBids(
  adjustments: BidAdjustmentInput[]
): Promise<void> {
  if (adjustments.length === 0) return;

  logger.info(
    { count: adjustments.length },
    "[GOOGLE_ADS] applying keyword bid adjustments"
  );

  const customer = getCustomer();

  // Batch into chunks of 1000 (API limit per request)
  const CHUNK = 1000;
  for (let i = 0; i < adjustments.length; i += CHUNK) {
    const chunk = adjustments.slice(i, i + CHUNK);
    const operations = chunk.map((adj) => ({
      update_mask: { paths: ["cpc_bid_micros"] },
      update: {
        resource_name: `customers/${config.GOOGLE_ADS_CUSTOMER_ID}/adGroupCriteria/${adj.adGroupId}~${adj.criterionId}`,
        cpc_bid_micros: adj.bidMicros,
      },
    }));

    await withRetry(
      async () => {
        await customer.adGroupCriteria.mutate(operations as Parameters<typeof customer.adGroupCriteria.mutate>[0]);
        trackOp(chunk.length);
      },
      { operationName: "applyKeywordBids" }
    );
  }
}

/**
 * Add negative keywords to a campaign shared set.
 */
export async function addCampaignNegativeKeywords(
  campaignId: string,
  keywords: string[]
): Promise<void> {
  if (keywords.length === 0) return;

  logger.info(
    { campaignId, count: keywords.length },
    "[GOOGLE_ADS] adding negative keywords"
  );

  const customer = getCustomer();
  const operations = keywords.map((kw) => ({
    create: {
      campaign: `customers/${config.GOOGLE_ADS_CUSTOMER_ID}/campaigns/${campaignId}`,
      keyword: {
        text: kw,
        match_type: enums.KeywordMatchType.BROAD,
      },
    },
  }));

  await withRetry(
    async () => {
      await customer.campaignCriteria.mutate(operations as Parameters<typeof customer.campaignCriteria.mutate>[0]);
      trackOp(operations.length);
    },
    { operationName: "addCampaignNegativeKeywords" }
  );
}

// ─── Performance Max asset rotation ─────────────────────────────────────────

export interface AssetGroupUpdate {
  assetGroupResourceName: string;
  headlineTexts?: string[];
  descriptionTexts?: string[];
  imageAssetResourceNames?: string[];
}

export async function mutateAssetGroup(
  update: AssetGroupUpdate
): Promise<void> {
  logger.info(
    { assetGroup: update.assetGroupResourceName },
    "[GOOGLE_ADS] mutating PMax asset group"
  );

  const customer = getCustomer();
  const updateMask: string[] = [];

  const assetGroupData: Record<string, unknown> = {
    resource_name: update.assetGroupResourceName,
  };

  if (update.headlineTexts) {
    updateMask.push("headlines");
  }
  if (update.descriptionTexts) {
    updateMask.push("descriptions");
  }

  await withRetry(
    async () => {
      await customer.assetGroups.mutate([
        {
          update_mask: { paths: updateMask },
          update: assetGroupData,
        },
      ] as Parameters<typeof customer.assetGroups.mutate>[0]);
      trackOp(1);
    },
    { operationName: "mutateAssetGroup" }
  );
}
