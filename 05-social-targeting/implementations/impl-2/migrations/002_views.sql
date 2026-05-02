-- Analytics views for Social Targeting impl-2

-- ============================================================
-- v_unified_social_perf
-- Single view across all 5 platforms: Meta, VK, Telegram, LinkedIn, TikTok
-- Includes derived metrics: CTR, CPC, CPA, ROAS
-- ============================================================
CREATE OR REPLACE VIEW v_unified_social_perf AS
SELECT
    id.date,
    id.platform,
    id.campaign_id,
    id.external_campaign_id,
    COALESCE(id.campaign_name, c.name) AS campaign_name,
    id.impressions,
    id.clicks,
    id.spend_usd,
    id.conversions,
    id.revenue_usd,
    id.reach,
    id.video_views,
    -- Derived metrics
    CASE
        WHEN id.clicks > 0 THEN ROUND(id.spend_usd / id.clicks, 4)
        ELSE NULL
    END AS cpc,
    CASE
        WHEN id.impressions > 0
        THEN ROUND((id.clicks::NUMERIC / id.impressions) * 100, 3)
        ELSE NULL
    END AS ctr_pct,
    CASE
        WHEN id.conversions > 0
        THEN ROUND(id.spend_usd / id.conversions, 4)
        ELSE NULL
    END AS cpa,
    CASE
        WHEN id.spend_usd > 0
        THEN ROUND(id.revenue_usd / id.spend_usd, 3)
        ELSE NULL
    END AS roas,
    -- ERID compliance flag for RU campaigns
    c.ru_market,
    id.updated_at
FROM insights_daily id
LEFT JOIN campaigns c ON c.id = id.campaign_id;

-- ============================================================
-- v_lookalike_effectiveness
-- Shows performance uplift of lookalike audiences vs broad targeting.
-- Joins audiences → adsets → insights_daily for LAL-tagged adsets.
-- ============================================================
CREATE OR REPLACE VIEW v_lookalike_effectiveness AS
SELECT
    a.id AS audience_id,
    a.name AS audience_name,
    a.platforms,
    a.lookalike_ratio,
    src.name AS source_audience_name,
    COUNT(DISTINCT ads.id) AS active_adsets,
    SUM(id.impressions) AS total_impressions,
    SUM(id.clicks) AS total_clicks,
    SUM(id.spend_usd) AS total_spend_usd,
    SUM(id.conversions) AS total_conversions,
    CASE
        WHEN SUM(id.clicks) > 0 THEN ROUND(SUM(id.spend_usd) / SUM(id.clicks), 4)
        ELSE NULL
    END AS avg_cpc,
    CASE
        WHEN SUM(id.conversions) > 0
        THEN ROUND(SUM(id.spend_usd) / SUM(id.conversions), 4)
        ELSE NULL
    END AS avg_cpa,
    CASE
        WHEN SUM(id.spend_usd) > 0
        THEN ROUND(SUM(id.revenue_usd) / SUM(id.spend_usd), 3)
        ELSE NULL
    END AS avg_roas
FROM audiences a
LEFT JOIN audiences src ON src.id = a.lookalike_source_id
LEFT JOIN adsets ads ON ads.campaign_id IN (
    SELECT campaign_id FROM campaign_platform_refs WHERE platform = ANY(
        ARRAY(SELECT jsonb_array_elements_text(a.platforms))
    )
)
LEFT JOIN insights_daily id ON id.adset_id = ads.id
WHERE a.lookalike_source_id IS NOT NULL
GROUP BY a.id, a.name, a.platforms, a.lookalike_ratio, src.name;

-- ============================================================
-- v_erid_compliance_status
-- Tracks ERID registration status for all RU creatives.
-- Highlights creatives that are active but lack ERID registration.
-- ============================================================
CREATE OR REPLACE VIEW v_erid_compliance_status AS
SELECT
    c.id AS creative_id,
    c.name AS creative_name,
    c.platform,
    c.status AS creative_status,
    c.ru_audience,
    er.erid_token,
    er.status AS erid_status,
    er.ord_provider,
    er.impressions_reported,
    er.last_reported_at,
    er.registered_at,
    CASE
        WHEN c.ru_audience AND er.erid_token IS NULL THEN 'MISSING_ERID'
        WHEN c.ru_audience AND er.status = 'rejected' THEN 'ERID_REJECTED'
        WHEN c.ru_audience AND er.status IN ('registered', 'active') THEN 'COMPLIANT'
        WHEN NOT c.ru_audience THEN 'NOT_REQUIRED'
        ELSE 'UNKNOWN'
    END AS compliance_flag
FROM creatives c
LEFT JOIN erid_registrations er ON er.creative_id = c.id;

-- ============================================================
-- v_platform_budget_pacing
-- Daily budget utilization per platform per campaign.
-- Flags over/under pacing vs target daily budget.
-- ============================================================
CREATE OR REPLACE VIEW v_platform_budget_pacing AS
SELECT
    id.date,
    id.platform,
    c.id AS campaign_id,
    c.name AS campaign_name,
    c.daily_budget_usd AS target_daily_budget,
    id.spend_usd AS actual_spend,
    CASE
        WHEN c.daily_budget_usd > 0
        THEN ROUND((id.spend_usd / c.daily_budget_usd) * 100, 1)
        ELSE NULL
    END AS budget_utilization_pct,
    CASE
        WHEN c.daily_budget_usd > 0 AND id.spend_usd > c.daily_budget_usd * 1.1 THEN 'OVERPACING'
        WHEN c.daily_budget_usd > 0 AND id.spend_usd < c.daily_budget_usd * 0.8 THEN 'UNDERPACING'
        ELSE 'ON_TRACK'
    END AS pacing_status
FROM insights_daily id
JOIN campaigns c ON c.id = id.campaign_id
WHERE id.date >= CURRENT_DATE - INTERVAL '7 days';
