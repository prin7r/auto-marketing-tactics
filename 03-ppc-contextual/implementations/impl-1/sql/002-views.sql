-- 002-views.sql
-- Analytical views for Grafana dashboards + Postgres-backed reporting.
-- Views: ROAS by campaign, CTR decay, ad fatigue detection.
-- Applied after 001-schema.sql.

-- ─── ROAS by campaign (7d rolling) ───────────────────────────────────────────

CREATE OR REPLACE VIEW v_roas_by_campaign_7d AS
SELECT
  c.id AS campaign_id,
  c.platform,
  c.external_id,
  c.name AS campaign_name,
  c.currency,
  c.status,
  c.bid_strategy,
  c.target_roas AS configured_target_roas,
  SUM(ds.cost) AS cost_7d,
  SUM(ds.conversions) AS conversions_7d,
  SUM(ds.conversion_value) AS conversion_value_7d,
  SUM(ds.clicks) AS clicks_7d,
  SUM(ds.impressions) AS impressions_7d,
  CASE
    WHEN SUM(ds.cost) > 0
    THEN ROUND(SUM(ds.conversion_value) / SUM(ds.cost), 4)
    ELSE 0
  END AS roas_7d,
  CASE
    WHEN SUM(ds.clicks) > 0
    THEN ROUND(SUM(ds.cost) / SUM(ds.clicks), 4)
    ELSE 0
  END AS avg_cpc_7d,
  CASE
    WHEN SUM(ds.impressions) > 0
    THEN ROUND(SUM(ds.clicks)::NUMERIC / SUM(ds.impressions), 6)
    ELSE 0
  END AS ctr_7d,
  -- ROAS gap: how far actual is from target (negative = below target)
  CASE
    WHEN SUM(ds.cost) > 0 AND c.target_roas IS NOT NULL
    THEN ROUND(
      (SUM(ds.conversion_value) / SUM(ds.cost)) - c.target_roas,
      4
    )
    ELSE NULL
  END AS roas_gap_vs_target,
  MAX(ds.spend_date) AS last_data_date
FROM campaigns c
JOIN daily_spend ds ON ds.campaign_id = c.id
WHERE ds.spend_date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY c.id, c.platform, c.external_id, c.name, c.currency, c.status, c.bid_strategy, c.target_roas;

COMMENT ON VIEW v_roas_by_campaign_7d IS '7-day rolling ROAS, CPC, CTR per campaign. Primary view for bid rule evaluation.';

-- ─── ROAS by campaign (30d rolling) ──────────────────────────────────────────

CREATE OR REPLACE VIEW v_roas_by_campaign_30d AS
SELECT
  c.id AS campaign_id,
  c.platform,
  c.name AS campaign_name,
  c.currency,
  SUM(ds.cost) AS cost_30d,
  SUM(ds.conversions) AS conversions_30d,
  SUM(ds.conversion_value) AS conversion_value_30d,
  SUM(ds.clicks) AS clicks_30d,
  CASE
    WHEN SUM(ds.cost) > 0
    THEN ROUND(SUM(ds.conversion_value) / SUM(ds.cost), 4)
    ELSE 0
  END AS roas_30d,
  CASE
    WHEN SUM(ds.conversions) > 0
    THEN ROUND(SUM(ds.cost) / SUM(ds.conversions), 4)
    ELSE NULL
  END AS cost_per_conversion_30d
FROM campaigns c
JOIN daily_spend ds ON ds.campaign_id = c.id
WHERE ds.spend_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY c.id, c.platform, c.name, c.currency;

-- ─── Daily spend trend (last 30 days, all platforms) ─────────────────────────

CREATE OR REPLACE VIEW v_daily_spend_trend AS
SELECT
  ds.spend_date,
  c.platform,
  SUM(ds.cost) AS total_cost,
  SUM(ds.conversions) AS total_conversions,
  SUM(ds.conversion_value) AS total_conversion_value,
  SUM(ds.clicks) AS total_clicks,
  SUM(ds.impressions) AS total_impressions,
  CASE
    WHEN SUM(ds.cost) > 0
    THEN ROUND(SUM(ds.conversion_value) / SUM(ds.cost), 4)
    ELSE 0
  END AS platform_roas,
  COUNT(DISTINCT ds.campaign_id) AS active_campaigns
FROM daily_spend ds
JOIN campaigns c ON c.id = ds.campaign_id
WHERE ds.spend_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY ds.spend_date, c.platform
ORDER BY ds.spend_date DESC, c.platform;

-- ─── CTR decay detection ──────────────────────────────────────────────────────
-- Identifies ads showing week-over-week CTR decline (fatigue signal).
-- Compares last 7 days vs. prior 7 days (days 8-14) CTR.

CREATE OR REPLACE VIEW v_ctr_decay AS
WITH recent AS (
  SELECT
    a.id AS ad_id,
    a.ad_group_id,
    a.external_id,
    a.ad_type,
    a.status,
    ag.name AS ad_group_name,
    ag.campaign_id,
    c.name AS campaign_name,
    c.platform,
    -- Current week metrics (requires daily_spend joined through ad_group → campaign)
    -- Note: ad-level CTR requires ad_performance table (not in base schema)
    -- This view uses campaign-level as proxy; extend with ad_performance table for precision
    COUNT(*) AS data_points
  FROM ads a
  JOIN ad_groups ag ON ag.id = a.ad_group_id
  JOIN campaigns c ON c.id = ag.campaign_id
  WHERE a.status = 'enabled'
  GROUP BY a.id, a.ad_group_id, a.external_id, a.ad_type, a.status,
           ag.name, ag.campaign_id, c.name, c.platform
),
campaign_ctr_trend AS (
  SELECT
    ds.campaign_id,
    -- Week 1 (last 7 days)
    SUM(CASE WHEN ds.spend_date >= CURRENT_DATE - INTERVAL '7 days'
             THEN ds.clicks ELSE 0 END) AS clicks_w1,
    SUM(CASE WHEN ds.spend_date >= CURRENT_DATE - INTERVAL '7 days'
             THEN ds.impressions ELSE 0 END) AS impressions_w1,
    -- Week 2 (days 8-14)
    SUM(CASE WHEN ds.spend_date >= CURRENT_DATE - INTERVAL '14 days'
             AND ds.spend_date < CURRENT_DATE - INTERVAL '7 days'
             THEN ds.clicks ELSE 0 END) AS clicks_w2,
    SUM(CASE WHEN ds.spend_date >= CURRENT_DATE - INTERVAL '14 days'
             AND ds.spend_date < CURRENT_DATE - INTERVAL '7 days'
             THEN ds.impressions ELSE 0 END) AS impressions_w2
  FROM daily_spend ds
  WHERE ds.spend_date >= CURRENT_DATE - INTERVAL '14 days'
  GROUP BY ds.campaign_id
)
SELECT
  c.id AS campaign_id,
  c.platform,
  c.name AS campaign_name,
  CASE WHEN cct.impressions_w1 > 0 THEN
    ROUND(cct.clicks_w1::NUMERIC / cct.impressions_w1, 6) ELSE 0
  END AS ctr_w1,
  CASE WHEN cct.impressions_w2 > 0 THEN
    ROUND(cct.clicks_w2::NUMERIC / cct.impressions_w2, 6) ELSE 0
  END AS ctr_w2,
  CASE
    WHEN cct.impressions_w2 > 0 AND cct.impressions_w1 > 0
    THEN ROUND(
      (cct.clicks_w1::NUMERIC / cct.impressions_w1 -
       cct.clicks_w2::NUMERIC / cct.impressions_w2) /
      NULLIF(cct.clicks_w2::NUMERIC / cct.impressions_w2, 0) * 100,
      2
    )
    ELSE NULL
  END AS ctr_change_pct,
  -- Flag: true if CTR dropped > 15% week-over-week
  CASE
    WHEN cct.impressions_w2 > 1000 AND cct.impressions_w1 > 0
      AND (cct.clicks_w1::NUMERIC / NULLIF(cct.impressions_w1, 0)) <
          (cct.clicks_w2::NUMERIC / NULLIF(cct.impressions_w2, 0)) * 0.85
    THEN TRUE
    ELSE FALSE
  END AS fatigue_detected,
  cct.impressions_w1 AS impressions_last_7d,
  cct.clicks_w1 AS clicks_last_7d
FROM campaigns c
JOIN campaign_ctr_trend cct ON cct.campaign_id = c.id
WHERE c.status = 'enabled';

COMMENT ON VIEW v_ctr_decay IS 'Detects CTR decay week-over-week at campaign level. fatigue_detected=true when CTR drops >15% vs. prior week with >1000 impressions.';

-- ─── Negative keyword audit summary ──────────────────────────────────────────

CREATE OR REPLACE VIEW v_negative_kw_weekly AS
SELECT
  DATE_TRUNC('week', event_time) AS week_start,
  platform,
  COUNT(*) AS negatives_added,
  COUNT(DISTINCT entity_name) AS unique_terms,
  SUM((metadata->>'cost')::NUMERIC) AS estimated_cost_saved
FROM audit_log
WHERE action = 'add_negative_keyword'
  AND event_time >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY DATE_TRUNC('week', event_time), platform
ORDER BY week_start DESC;

-- ─── Bid change history ───────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_bid_changes_recent AS
SELECT
  event_time,
  entity_type,
  entity_id,
  entity_name,
  platform,
  action,
  (old_value->>'budget')::NUMERIC AS old_budget,
  (new_value->>'budget')::NUMERIC AS new_budget,
  (old_value->>'targetRoas')::NUMERIC AS old_target_roas,
  (new_value->>'targetRoas')::NUMERIC AS new_target_roas,
  roas_at_time,
  (metadata->>'adjustmentPct')::NUMERIC AS adjustment_pct,
  trigger_source
FROM audit_log
WHERE action IN ('increase_bid', 'decrease_bid', 'no_change')
  AND event_time >= CURRENT_DATE - INTERVAL '14 days'
ORDER BY event_time DESC;

-- ─── Platform spend summary (for Grafana single-stat panels) ─────────────────

CREATE OR REPLACE VIEW v_platform_spend_summary AS
SELECT
  c.platform,
  SUM(ds.cost) AS total_spend_30d,
  SUM(ds.conversion_value) AS total_revenue_30d,
  CASE WHEN SUM(ds.cost) > 0 THEN ROUND(SUM(ds.conversion_value)/SUM(ds.cost),3) ELSE 0 END AS roas_30d,
  SUM(ds.conversions) AS total_conversions_30d,
  CASE WHEN SUM(ds.conversions) > 0 THEN ROUND(SUM(ds.cost)/SUM(ds.conversions),2) ELSE NULL END AS cpa_30d,
  COUNT(DISTINCT ds.campaign_id) AS active_campaigns,
  MAX(ds.spend_date) AS last_data_date
FROM daily_spend ds
JOIN campaigns c ON c.id = ds.campaign_id
WHERE ds.spend_date >= CURRENT_DATE - INTERVAL '30 days'
  AND c.status = 'enabled'
GROUP BY c.platform;

COMMENT ON VIEW v_platform_spend_summary IS 'Top-level platform comparison for Grafana dashboard header panels.';
