-- Social Targeting impl-1 — Analytics Views
-- PostgreSQL 16
-- Views: creative_fatigue, audience_saturation, erid_compliance_status, capi_emq_daily, campaign_performance

-- ── creative_fatigue ──────────────────────────────────────────────────────────
-- Identifies creatives showing fatigue signals for Grafana dashboard
CREATE OR REPLACE VIEW creative_fatigue AS
SELECT
  c.ad_id,
  c.ad_name,
  c.platform,
  c.adset_id,
  c.campaign_id,
  c.impressions,
  c.frequency,
  c.ctr,
  c.cpa,
  c.spend_3d,
  c.is_loser,
  c.is_winner,
  c.has_fatigue,
  c.checked_at,
  -- Fatigue severity score (0 = fresh, 100 = severely fatigued)
  CASE
    WHEN c.frequency >= 5.0 THEN 100
    WHEN c.frequency >= 4.0 THEN 80
    WHEN c.frequency >= 3.5 THEN 60
    WHEN c.frequency >= 2.5 THEN 30
    ELSE 0
  END AS fatigue_score,
  -- Days since last check
  EXTRACT(EPOCH FROM (NOW() - c.checked_at)) / 86400 AS days_since_check,
  -- Performance category
  CASE
    WHEN c.is_winner THEN 'winner'
    WHEN c.is_loser THEN 'loser'
    WHEN c.has_fatigue THEN 'fatigued'
    WHEN c.cpa IS NULL AND c.spend_3d > 0 THEN 'learning'
    ELSE 'neutral'
  END AS performance_category
FROM creatives c
WHERE c.checked_at > NOW() - INTERVAL '7 days'
ORDER BY
  CASE WHEN c.has_fatigue THEN 0 WHEN c.is_loser THEN 1 WHEN c.is_winner THEN 2 ELSE 3 END,
  c.frequency DESC NULLS LAST;

-- ── audience_saturation ───────────────────────────────────────────────────────
-- Tracks audience freshness and saturation for VK + Meta audiences
CREATE OR REPLACE VIEW audience_saturation AS
SELECT
  a.audience_id,
  a.audience_name,
  a.platform,
  a.audience_type,
  a.source,
  a.current_size,
  a.size_min,
  a.size_max,
  a.last_refreshed,
  a.is_stale,
  a.refresh_frequency_days,
  -- Days since last refresh
  EXTRACT(EPOCH FROM (NOW() - a.last_refreshed)) / 86400 AS days_since_refresh,
  -- Saturation level
  CASE
    WHEN a.last_refreshed IS NULL THEN 'never_refreshed'
    WHEN EXTRACT(EPOCH FROM (NOW() - a.last_refreshed)) / 86400 > a.refresh_frequency_days * 2 THEN 'critical'
    WHEN EXTRACT(EPOCH FROM (NOW() - a.last_refreshed)) / 86400 > a.refresh_frequency_days THEN 'stale'
    WHEN EXTRACT(EPOCH FROM (NOW() - a.last_refreshed)) / 86400 > a.refresh_frequency_days * 0.7 THEN 'aging'
    ELSE 'fresh'
  END AS saturation_status,
  -- Campaigns using this audience
  (
    SELECT COUNT(*)
    FROM campaigns ca
    WHERE ca.audience_id = a.audience_id
      AND ca.status = 'active'
  ) AS active_campaign_count,
  a.vk_group_url,
  a.created_at,
  a.updated_at
FROM audiences a
ORDER BY
  CASE
    WHEN a.last_refreshed IS NULL THEN 0
    WHEN EXTRACT(EPOCH FROM (NOW() - a.last_refreshed)) / 86400 > a.refresh_frequency_days * 2 THEN 1
    WHEN EXTRACT(EPOCH FROM (NOW() - a.last_refreshed)) / 86400 > a.refresh_frequency_days THEN 2
    ELSE 3
  END,
  a.current_size DESC NULLS LAST;

-- ── erid_compliance_status ────────────────────────────────────────────────────
-- ERID token compliance overview for ФЗ-38 monitoring
CREATE OR REPLACE VIEW erid_compliance_status AS
WITH reporting_status AS (
  SELECT
    et.id,
    et.erid_token,
    et.creative_id,
    et.platform,
    et.status,
    et.registered_at,
    et.last_reported_at,
    et.last_reported_impressions,
    et.advertiser_inn,
    -- Check if current month report is outstanding
    CASE
      WHEN et.last_reported_at IS NULL THEN true
      WHEN et.last_reported_at < DATE_TRUNC('month', NOW()) THEN true
      ELSE false
    END AS needs_monthly_report,
    -- Days until reporting deadline (30th of next month)
    EXTRACT(EPOCH FROM (
      DATE_TRUNC('month', NOW()) + INTERVAL '2 months' - INTERVAL '1 day' - NOW()
    )) / 86400 AS days_until_deadline,
    -- Total impressions from campaigns table
    COALESCE(
      (SELECT SUM(ca.impressions) FROM campaigns ca WHERE ca.creative_id = et.creative_id),
      0
    ) AS total_impressions
  FROM erid_tokens et
)
SELECT
  rs.id,
  rs.erid_token,
  rs.creative_id,
  rs.platform,
  rs.status,
  rs.advertiser_inn,
  rs.registered_at,
  rs.last_reported_at,
  rs.last_reported_impressions,
  rs.total_impressions,
  rs.needs_monthly_report,
  rs.days_until_deadline,
  -- Risk level
  CASE
    WHEN rs.status = 'active' AND rs.needs_monthly_report AND rs.days_until_deadline < 3 THEN 'critical'
    WHEN rs.status = 'active' AND rs.needs_monthly_report AND rs.days_until_deadline < 7 THEN 'high'
    WHEN rs.status = 'active' AND rs.needs_monthly_report THEN 'medium'
    WHEN rs.status = 'active' AND NOT rs.needs_monthly_report THEN 'compliant'
    ELSE 'inactive'
  END AS compliance_risk
FROM reporting_status rs
ORDER BY
  CASE
    WHEN compliance_risk = 'critical' THEN 0
    WHEN compliance_risk = 'high' THEN 1
    WHEN compliance_risk = 'medium' THEN 2
    WHEN compliance_risk = 'compliant' THEN 3
    ELSE 4
  END,
  rs.registered_at DESC;

-- ── capi_emq_daily ────────────────────────────────────────────────────────────
-- Daily Meta CAPI Event Match Quality trend for Grafana
CREATE OR REPLACE VIEW capi_emq_daily AS
SELECT
  DATE_TRUNC('day', sent_at)::date AS date,
  platform,
  event_name,
  COUNT(*) AS total_events,
  COUNT(*) FILTER (WHERE is_duplicate) AS duplicate_events,
  COUNT(*) FILTER (WHERE has_emq_warning) AS emq_warning_events,
  SUM(events_received) AS events_received_by_platform,
  AVG(emq_score) FILTER (WHERE emq_score IS NOT NULL) AS avg_emq_score,
  -- Warning rate %
  ROUND(
    COUNT(*) FILTER (WHERE has_emq_warning)::NUMERIC / NULLIF(COUNT(*), 0) * 100,
    2
  ) AS emq_warning_rate_pct,
  -- Total conversion value
  SUM(value) FILTER (WHERE event_name = 'Purchase') AS total_purchase_value,
  -- Average order value
  AVG(value) FILTER (WHERE event_name = 'Purchase' AND value > 0) AS avg_order_value
FROM capi_events
WHERE sent_at > NOW() - INTERVAL '90 days'
  AND NOT is_duplicate
GROUP BY
  DATE_TRUNC('day', sent_at)::date,
  platform,
  event_name
ORDER BY date DESC, platform, event_name;

-- ── campaign_performance ──────────────────────────────────────────────────────
-- Unified performance view across all platforms for Grafana
CREATE OR REPLACE VIEW campaign_performance AS
SELECT
  c.id,
  c.campaign_id,
  c.campaign_name,
  c.platform,
  c.status,
  c.is_ru_campaign,
  c.daily_budget,
  c.currency,
  c.spend_3d,
  c.impressions,
  c.clicks,
  c.conversions,
  c.cpa,
  c.ctr,
  c.roas,
  c.geo_targets,
  -- Budget utilisation (spend vs budget)
  CASE
    WHEN c.daily_budget > 0 THEN ROUND(c.spend_3d / (c.daily_budget * 3) * 100, 1)
    ELSE NULL
  END AS budget_utilisation_pct,
  -- Performance tier
  CASE
    WHEN c.roas >= 3 THEN 'strong'
    WHEN c.roas >= 1.5 THEN 'moderate'
    WHEN c.roas > 0 THEN 'weak'
    WHEN c.spend_3d > 0 AND c.roas IS NULL THEN 'learning'
    ELSE 'no_spend'
  END AS performance_tier,
  -- ERID compliance (for RU campaigns)
  CASE
    WHEN c.is_ru_campaign THEN
      (SELECT COUNT(*) FROM erid_tokens e WHERE e.creative_id = c.creative_id AND e.status = 'active') > 0
    ELSE NULL
  END AS erid_compliant,
  c.created_at,
  c.updated_at
FROM campaigns c
ORDER BY
  CASE c.platform
    WHEN 'meta' THEN 1
    WHEN 'vk' THEN 2
    WHEN 'telegram' THEN 3
    WHEN 'linkedin' THEN 4
    ELSE 5
  END,
  c.spend_3d DESC NULLS LAST;

-- ── compliance_summary ────────────────────────────────────────────────────────
-- Quick compliance summary for Grafana stat panels
CREATE OR REPLACE VIEW compliance_summary AS
SELECT
  -- Meta RF ban: zero RU campaigns on Meta
  (SELECT COUNT(*) FROM campaigns WHERE platform = 'meta' AND is_ru_campaign = true) AS meta_ru_campaigns_violation,
  -- ERID compliance
  (SELECT COUNT(*) FROM erid_tokens WHERE status = 'active') AS active_erid_tokens,
  (SELECT COUNT(*) FROM erid_tokens WHERE status = 'active'
     AND (last_reported_at IS NULL OR last_reported_at < DATE_TRUNC('month', NOW()))
  ) AS erid_tokens_pending_report,
  -- Active RU campaigns without ERID
  (
    SELECT COUNT(*) FROM campaigns c
    WHERE c.is_ru_campaign = true
      AND c.status = 'active'
      AND NOT EXISTS (
        SELECT 1 FROM erid_tokens e
        WHERE e.creative_id = c.creative_id
          AND e.status = 'active'
      )
  ) AS ru_campaigns_without_erid,
  -- CAPI health
  (SELECT ROUND(AVG(emq_score), 2) FROM capi_events WHERE sent_at > NOW() - INTERVAL '7 days' AND NOT is_duplicate) AS avg_emq_7d,
  (SELECT COUNT(*) FROM capi_events WHERE sent_at > NOW() - INTERVAL '24 hours' AND has_emq_warning AND NOT is_duplicate) AS emq_warnings_24h,
  -- Creative health
  (SELECT COUNT(*) FROM creatives WHERE has_fatigue = true AND checked_at > NOW() - INTERVAL '3 days') AS fatigued_creatives,
  (SELECT COUNT(*) FROM creatives WHERE is_loser = true AND checked_at > NOW() - INTERVAL '3 days') AS losing_creatives,
  NOW() AS generated_at;
