-- =============================================================================
-- SMM AI Content Factory — Analytics Views
-- Views: engagement by platform, creator ROI, fake-audience rate
-- Designed to be read by Grafana (PostgreSQL datasource)
-- =============================================================================

BEGIN;

-- =============================================================================
-- VIEW: engagement_by_platform
-- Aggregates post performance metrics per platform over time windows
-- =============================================================================
CREATE OR REPLACE VIEW engagement_by_platform AS
WITH unnested AS (
  SELECT
    p.id,
    p.published_at,
    p.market,
    unnest(p.platforms) AS platform,
    p.total_reach,
    p.total_likes,
    p.total_comments,
    p.total_shares,
    p.engagement_rate,
    EXTRACT(YEAR FROM p.published_at) AS year,
    EXTRACT(MONTH FROM p.published_at) AS month,
    DATE_TRUNC('week', p.published_at) AS week_start,
    DATE_TRUNC('day', p.published_at) AS day
  FROM posts p
  WHERE p.status = 'published'
    AND p.published_at IS NOT NULL
)
SELECT
  platform,
  market,
  COUNT(*)                        AS post_count,
  SUM(total_reach)                AS total_reach,
  SUM(total_likes)                AS total_likes,
  SUM(total_comments)             AS total_comments,
  SUM(total_shares)               AS total_shares,
  ROUND(AVG(engagement_rate) * 100, 2) AS avg_engagement_rate_pct,
  ROUND(AVG(total_reach), 0)      AS avg_reach_per_post,
  ROUND(AVG(total_likes), 0)      AS avg_likes_per_post,
  DATE_TRUNC('week', MIN(day))    AS period_start,
  DATE_TRUNC('week', MAX(day))    AS period_end
FROM unnested
GROUP BY platform, market;

-- =============================================================================
-- VIEW: engagement_by_platform_daily
-- Daily granularity for time-series Grafana charts
-- =============================================================================
CREATE OR REPLACE VIEW engagement_by_platform_daily AS
WITH unnested AS (
  SELECT
    DATE_TRUNC('day', p.published_at) AS day,
    unnest(p.platforms) AS platform,
    p.market,
    p.total_reach,
    p.total_likes,
    p.total_comments,
    p.total_shares,
    p.engagement_rate
  FROM posts p
  WHERE p.status = 'published'
    AND p.published_at >= NOW() - INTERVAL '90 days'
)
SELECT
  day,
  platform,
  market,
  COUNT(*)                             AS posts,
  SUM(total_reach)                     AS reach,
  SUM(total_likes)                     AS likes,
  SUM(total_comments)                  AS comments,
  SUM(total_shares)                    AS shares,
  ROUND(AVG(engagement_rate) * 100, 3) AS avg_er_pct
FROM unnested
GROUP BY day, platform, market
ORDER BY day DESC, platform;

-- =============================================================================
-- VIEW: creator_roi
-- Per-influencer ROI: cost vs actual reach, engagement, attributed revenue
-- =============================================================================
CREATE OR REPLACE VIEW creator_roi AS
SELECT
  d.id,
  d.handle,
  d.platform,
  d.followers_count,
  d.agreed_rate,
  d.agreed_rate_currency,
  d.actual_reach,
  d.actual_impressions,
  d.actual_engagement,
  d.attributed_revenue,
  d.promo_code,
  d.deal_status,
  d.risk_level,
  d.fake_followers_percent,
  d.real_engagement_rate,
  d.audience_quality_score,
  -- CPM (cost per 1000 impressions)
  CASE
    WHEN d.actual_impressions > 0
    THEN ROUND(d.agreed_rate / (d.actual_impressions / 1000.0), 2)
    ELSE NULL
  END AS cpm,
  -- CPE (cost per engagement)
  CASE
    WHEN d.actual_engagement > 0
    THEN ROUND(d.agreed_rate / d.actual_engagement, 2)
    ELSE NULL
  END AS cpe,
  -- ROAS (return on ad spend, only if revenue tracked)
  CASE
    WHEN d.agreed_rate > 0 AND d.attributed_revenue > 0
    THEN ROUND(d.attributed_revenue / d.agreed_rate, 2)
    ELSE NULL
  END AS roas,
  -- Effective ER (real engagement excluding fake followers)
  CASE
    WHEN d.followers_count > 0 AND d.fake_followers_percent IS NOT NULL
    THEN ROUND(d.real_engagement_rate * (1 - d.fake_followers_percent / 100.0), 4)
    ELSE d.real_engagement_rate
  END AS effective_er,
  -- Recommended budget adjustment based on vetting
  d.recommended_budget_multiplier,
  -- ERID compliance flag (required for RU placements)
  d.erid_required,
  -- Whether ERID was actually registered
  EXISTS(
    SELECT 1 FROM erid_tokens e
    WHERE e.influencer_deal_id = d.id
      AND e.status = 'registered'
  ) AS erid_registered,
  d.campaign_start,
  d.campaign_end,
  d.vetted_at,
  d.created_at
FROM influencer_deals d
ORDER BY d.created_at DESC;

-- =============================================================================
-- VIEW: fake_audience_rate
-- Per-platform and per-risk-tier influencer quality summary
-- Supports: pre-campaign vetting reports, spend optimization
-- =============================================================================
CREATE OR REPLACE VIEW fake_audience_rate AS
SELECT
  platform,
  risk_level,
  vet_decision,
  COUNT(*)                                    AS influencer_count,
  ROUND(AVG(fake_followers_percent), 2)       AS avg_fake_pct,
  ROUND(MIN(fake_followers_percent), 2)       AS min_fake_pct,
  ROUND(MAX(fake_followers_percent), 2)       AS max_fake_pct,
  ROUND(AVG(audience_quality_score), 1)       AS avg_aqs,
  ROUND(AVG(real_engagement_rate) * 100, 3)   AS avg_er_pct,
  SUM(followers_count)                        AS total_followers,
  ROUND(AVG(followers_count), 0)              AS avg_followers,
  SUM(CASE WHEN vet_decision = 'approve' THEN 1 ELSE 0 END) AS approved_count,
  SUM(CASE WHEN vet_decision = 'reject' THEN 1 ELSE 0 END)  AS rejected_count,
  ROUND(
    SUM(CASE WHEN vet_decision = 'reject' THEN 1 ELSE 0 END)::NUMERIC
    / NULLIF(COUNT(*), 0) * 100, 1
  ) AS rejection_rate_pct
FROM influencer_deals
WHERE vetted_at IS NOT NULL
GROUP BY platform, risk_level, vet_decision
ORDER BY platform, risk_level;

-- =============================================================================
-- VIEW: inbox_queue_summary
-- Community inbox health: pending counts, escalations, response rates
-- =============================================================================
CREATE OR REPLACE VIEW inbox_queue_summary AS
SELECT
  platform,
  message_type,
  status,
  COUNT(*)                                AS message_count,
  ROUND(AVG(sentiment_score), 3)          AS avg_sentiment_score,
  SUM(CASE WHEN sentiment = 'negative' THEN 1 ELSE 0 END) AS negative_count,
  SUM(CASE WHEN intent = 'purchase_intent' THEN 1 ELSE 0 END) AS purchase_intent_count,
  SUM(CASE WHEN urgency = 'high' THEN 1 ELSE 0 END) AS high_urgency_count,
  MIN(created_at)                         AS oldest_pending,
  MAX(created_at)                         AS newest_message
FROM comments_dms
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY platform, message_type, status
ORDER BY negative_count DESC, message_count DESC;

-- =============================================================================
-- VIEW: erid_compliance_dashboard
-- ERID token registration audit: compliance rate, missing tokens
-- =============================================================================
CREATE OR REPLACE VIEW erid_compliance_dashboard AS
WITH ru_posts AS (
  SELECT
    p.id AS post_id,
    p.published_at,
    unnest(ARRAY['vk', 'telegram'] INTERSECT unnest(p.platforms)) AS platform
  FROM posts p
  WHERE p.market IN ('ru', 'dual')
    AND p.status = 'published'
    AND p.published_at >= NOW() - INTERVAL '90 days'
    AND p.platforms && ARRAY['vk','telegram']
)
SELECT
  rp.platform,
  COUNT(DISTINCT rp.post_id)             AS total_ru_posts,
  COUNT(DISTINCT e.post_id)              AS posts_with_erid,
  COUNT(DISTINCT rp.post_id)
    - COUNT(DISTINCT e.post_id)          AS posts_missing_erid,
  ROUND(
    COUNT(DISTINCT e.post_id)::NUMERIC
    / NULLIF(COUNT(DISTINCT rp.post_id), 0) * 100, 1
  )                                      AS compliance_rate_pct,
  COUNT(CASE WHEN e.status = 'failed' THEN 1 END) AS failed_registrations,
  MIN(rp.published_at)                   AS period_start,
  MAX(rp.published_at)                   AS period_end
FROM ru_posts rp
LEFT JOIN erid_tokens e ON e.post_id = rp.post_id
  AND e.platform = rp.platform
  AND e.status = 'registered'
GROUP BY rp.platform;

-- =============================================================================
-- VIEW: social_commerce_sync_status
-- Product catalog sync health across all social shops
-- =============================================================================
CREATE OR REPLACE VIEW social_commerce_sync_status AS
SELECT
  status,
  COUNT(*)                                 AS total_products,
  SUM(CASE WHEN meta_catalog_synced_at IS NOT NULL THEN 1 ELSE 0 END) AS synced_meta,
  SUM(CASE WHEN tiktok_shop_synced_at IS NOT NULL THEN 1 ELSE 0 END)  AS synced_tiktok,
  SUM(CASE WHEN vk_market_synced_at IS NOT NULL THEN 1 ELSE 0 END)    AS synced_vk,
  SUM(CASE WHEN whatsapp_catalog_synced_at IS NOT NULL THEN 1 ELSE 0 END) AS synced_whatsapp,
  MAX(last_shopify_sync)                   AS last_shopify_sync,
  MIN(LEAST(
    meta_catalog_synced_at,
    vk_market_synced_at,
    whatsapp_catalog_synced_at
  ))                                       AS oldest_sync
FROM products_catalog
WHERE status != 'deleted'
GROUP BY status;

COMMIT;
