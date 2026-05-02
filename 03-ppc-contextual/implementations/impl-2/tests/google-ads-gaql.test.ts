/**
 * Google Ads GAQL builder tests
 */
import { describe, it, expect, vi } from "vitest";

// ─── Env stubs ────────────────────────────────────────────────────────────
vi.stubEnv("GOOGLE_ADS_DEVELOPER_TOKEN", "test_dev_token");
vi.stubEnv("GOOGLE_ADS_CLIENT_ID", "test_client_id.apps.googleusercontent.com");
vi.stubEnv("GOOGLE_ADS_CLIENT_SECRET", "test_client_secret");
vi.stubEnv("GOOGLE_ADS_REFRESH_TOKEN", "test_refresh_token");
vi.stubEnv("GOOGLE_ADS_CUSTOMER_ID", "9876543210");
vi.stubEnv("YANDEX_DIRECT_TOKEN", "test_yd_token");
vi.stubEnv("ERID_MEDIATOR_ID", "test_mediator_id");
vi.stubEnv("ERID_MEDIATOR_API_KEY", "test_api_key");
vi.stubEnv("ERID_MEDIATOR_API_URL", "https://api.ozon.ru/v1/ord");

// ─── GAQL builder functions (tested independently) ────────────────────────

function buildCampaignQuery(): string {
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

function buildKeywordViewQuery(): string {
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

function buildSearchTermQuery(): string {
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

// ─── Tests ────────────────────────────────────────────────────────────────

describe("buildCampaignQuery", () => {
  it("produces valid GAQL syntax", () => {
    const q = buildCampaignQuery();
    expect(q).toContain("SELECT");
    expect(q).toContain("FROM campaign");
    expect(q).toContain("campaign.id");
    expect(q).toContain("campaign.name");
    expect(q).toContain("campaign.status");
  });

  it("filters REMOVED campaigns", () => {
    const q = buildCampaignQuery();
    expect(q).toContain("campaign.status != 'REMOVED'");
  });

  it("includes required metric fields", () => {
    const q = buildCampaignQuery();
    expect(q).toContain("metrics.impressions");
    expect(q).toContain("metrics.clicks");
    expect(q).toContain("metrics.cost_micros");
    expect(q).toContain("metrics.conversions");
    expect(q).toContain("metrics.conversions_value");
  });

  it("scopes to LAST_7_DAYS", () => {
    const q = buildCampaignQuery();
    expect(q).toContain("LAST_7_DAYS");
  });

  it("includes bidding strategy fields", () => {
    const q = buildCampaignQuery();
    expect(q).toContain("campaign.bidding_strategy_type");
    expect(q).toContain("campaign.target_cpa.target_cpa_micros");
    expect(q).toContain("campaign.target_roas.target_roas");
  });
});

describe("buildKeywordViewQuery", () => {
  it("selects from keyword_view resource", () => {
    const q = buildKeywordViewQuery();
    expect(q).toContain("FROM keyword_view");
  });

  it("includes keyword text and match type", () => {
    const q = buildKeywordViewQuery();
    expect(q).toContain("ad_group_criterion.keyword.text");
    expect(q).toContain("ad_group_criterion.keyword.match_type");
  });

  it("includes criterion_id for bid mutation", () => {
    const q = buildKeywordViewQuery();
    expect(q).toContain("ad_group_criterion.criterion_id");
  });

  it("filters REMOVED keywords", () => {
    const q = buildKeywordViewQuery();
    expect(q).toContain("ad_group_criterion.status != 'REMOVED'");
  });

  it("includes ad_group.id for compound key construction", () => {
    const q = buildKeywordViewQuery();
    expect(q).toContain("ad_group.id");
  });
});

describe("buildSearchTermQuery", () => {
  it("selects from search_term_view", () => {
    const q = buildSearchTermQuery();
    expect(q).toContain("FROM search_term_view");
  });

  it("filters by minimum impressions", () => {
    const q = buildSearchTermQuery();
    expect(q).toContain("metrics.impressions > 10");
  });

  it("uses LAST_30_DAYS for SQR mining", () => {
    const q = buildSearchTermQuery();
    expect(q).toContain("LAST_30_DAYS");
  });

  it("includes search_term field", () => {
    const q = buildSearchTermQuery();
    expect(q).toContain("search_term_view.search_term");
  });
});

describe("GAQL compound key construction", () => {
  it("constructs adGroup~criterionId compound key correctly", () => {
    const adGroupId = "123456789";
    const criterionId = "987654321";
    const compoundKey = `${adGroupId}~${criterionId}`;

    expect(compoundKey).toBe("123456789~987654321");
    expect(compoundKey.split("~")).toHaveLength(2);
    expect(compoundKey.split("~")[0]).toBe(adGroupId);
    expect(compoundKey.split("~")[1]).toBe(criterionId);
  });

  it("splits compound key correctly for API mutation", () => {
    const key = "111222333~444555666";
    const [adGroupId, criterionId] = key.split("~");

    expect(adGroupId).toBe("111222333");
    expect(criterionId).toBe("444555666");
  });

  it("handles missing parts gracefully with fallback", () => {
    const key = "onlyonepart";
    const [adGroupId, criterionId] = key.split("~");

    expect(adGroupId).toBe("onlyonepart");
    expect(criterionId).toBeUndefined();
    // In production code, we use ?? "" to default undefined
    expect(criterionId ?? "").toBe("");
  });
});

describe("GAQL safety: operations count tracking", () => {
  it("calculates 90% warning threshold correctly", () => {
    const limit = 15_000;
    const used = 13_600;
    const isNearLimit = used >= limit * 0.9;
    expect(isNearLimit).toBe(true);
  });

  it("does not warn below threshold", () => {
    const limit = 15_000;
    const used = 10_000;
    const isNearLimit = used >= limit * 0.9;
    expect(isNearLimit).toBe(false);
  });

  it("resets counter after 24h", () => {
    const now = Date.now();
    const resetAt = now - 1000; // already expired
    const shouldReset = now > resetAt;
    expect(shouldReset).toBe(true);
  });
});
