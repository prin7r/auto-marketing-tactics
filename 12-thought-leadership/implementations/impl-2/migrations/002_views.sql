-- Thought-Leadership Engine — Analytics Views
-- Migration: 002_views.sql

-- ─── v_post_performance_by_platform ──────────────────────────────────────────
-- Aggregates all engagement metrics per post × platform over all time.

CREATE OR REPLACE VIEW v_post_performance_by_platform AS
SELECT
  p.post_id,
  p.title,
  sp.platform,
  sp.status,
  sp.published_at,
  sp.published_url,
  COALESCE(SUM(e.impressions), 0)   AS total_impressions,
  COALESCE(SUM(e.clicks), 0)        AS total_clicks,
  COALESCE(SUM(e.likes), 0)         AS total_likes,
  COALESCE(SUM(e.comments), 0)      AS total_comments,
  COALESCE(SUM(e.shares), 0)        AS total_shares,
  ROUND(
    CASE
      WHEN COALESCE(SUM(e.impressions), 0) = 0 THEN 0
      ELSE (
        COALESCE(SUM(e.likes), 0) * 2 +
        COALESCE(SUM(e.comments), 0) * 5 +
        COALESCE(SUM(e.shares), 0) * 3 +
        COALESCE(SUM(e.clicks), 0) * 1
      )::NUMERIC / NULLIF(SUM(e.impressions), 0) * 100
    END, 2
  )                                  AS engagement_rate_pct
FROM posts p
LEFT JOIN scheduled_posts sp USING (post_id)
LEFT JOIN engagement_daily e USING (post_id)
WHERE sp.platform = e.platform OR e.platform IS NULL
GROUP BY p.post_id, p.title, sp.platform, sp.status, sp.published_at, sp.published_url;

-- ─── v_thought_lead_score ────────────────────────────────────────────────────
-- Weighted thought-leadership score per post over a configurable window.
-- Score formula:
--   impressions × 0.1 + clicks × 1 + likes × 2 + comments × 5 + shares × 3
-- Cross-platform signals summed, then normalised per 1000 impressions.

CREATE OR REPLACE VIEW v_thought_lead_score AS
WITH recent AS (
  SELECT
    e.post_id,
    EXTRACT(DAY FROM NOW() - MIN(sp.published_at))::INT AS days_window,
    SUM(e.impressions)  AS impressions,
    SUM(e.clicks)       AS clicks,
    SUM(e.likes)        AS likes,
    SUM(e.comments)     AS comments,
    SUM(e.shares)       AS shares,
    COUNT(DISTINCT e.platform) AS platform_count
  FROM engagement_daily e
  JOIN scheduled_posts sp ON sp.post_id = e.post_id AND sp.platform = e.platform
  WHERE e.date >= NOW() - INTERVAL '90 days'
  GROUP BY e.post_id
)
SELECT
  r.post_id,
  p.title,
  r.days_window,
  r.platform_count,
  r.impressions,
  r.clicks,
  r.likes,
  r.comments,
  r.shares,
  ROUND(
    (
      r.impressions * 0.1 +
      r.clicks * 1.0 +
      r.likes * 2.0 +
      r.comments * 5.0 +
      r.shares * 3.0
    )::NUMERIC, 1
  ) AS thought_lead_score,
  ROUND(
    CASE
      WHEN r.impressions = 0 THEN 0
      ELSE (
        r.clicks * 1.0 +
        r.likes * 2.0 +
        r.comments * 5.0 +
        r.shares * 3.0
      )::NUMERIC / r.impressions * 1000
    END, 2
  ) AS score_per_1k_impressions
FROM recent r
JOIN posts p USING (post_id)
ORDER BY thought_lead_score DESC;
