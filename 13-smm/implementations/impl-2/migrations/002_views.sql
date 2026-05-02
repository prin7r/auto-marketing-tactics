-- Analytical views for impl-2

-- ── v_posts_perf_daily ───────────────────────────────────────────────────────
-- Daily post counts by status
CREATE OR REPLACE VIEW v_posts_perf_daily AS
SELECT
  DATE(created_at)::DATE               AS post_date,
  status,
  COUNT(*)                             AS post_count,
  COUNT(*) FILTER (WHERE ayrshare_id IS NOT NULL) AS ayrshare_posts,
  COUNT(*) FILTER (WHERE image_url IS NOT NULL)   AS with_image,
  COUNT(*) FILTER (WHERE video_url IS NOT NULL)   AS with_video
FROM posts
GROUP BY DATE(created_at), status
ORDER BY post_date DESC, status;

-- ── v_engagement_by_platform ─────────────────────────────────────────────────
-- Platform distribution of posts (based on platforms JSONB array)
CREATE OR REPLACE VIEW v_engagement_by_platform AS
SELECT
  DATE(p.created_at)::DATE AS snapshot_date,
  platform_elem::TEXT      AS platform,
  COUNT(DISTINCT p.id)     AS post_count
FROM posts p,
     jsonb_array_elements_text(p.platforms) AS platform_elem
GROUP BY DATE(p.created_at), platform_elem
ORDER BY snapshot_date DESC, post_count DESC;

-- ── v_sentiment_trend ────────────────────────────────────────────────────────
-- Daily sentiment breakdown from Brand24 mentions
CREATE OR REPLACE VIEW v_sentiment_trend AS
SELECT
  DATE(published_at)::DATE                         AS mention_date,
  sentiment,
  COUNT(*)                                         AS mention_count,
  ROUND(
    100.0 * COUNT(*) / NULLIF(SUM(COUNT(*)) OVER (PARTITION BY DATE(published_at)), 0),
    1
  )                                                AS pct_of_day
FROM mentions
WHERE published_at IS NOT NULL
GROUP BY DATE(published_at), sentiment
ORDER BY mention_date DESC, mention_count DESC;

-- ── v_influencer_quality ─────────────────────────────────────────────────────
-- Influencer quality tiers
CREATE OR REPLACE VIEW v_influencer_quality AS
SELECT
  platform,
  CASE
    WHEN audience_quality_score >= 80 THEN 'A'
    WHEN audience_quality_score >= 60 THEN 'B'
    WHEN audience_quality_score >= 40 THEN 'C'
    ELSE 'D'
  END                          AS quality_tier,
  COUNT(*)                     AS count,
  AVG(followers_count)::BIGINT AS avg_followers,
  AVG(engagement_rate)::NUMERIC(6,4) AS avg_er,
  AVG(fake_followers_pct)::NUMERIC(5,2) AS avg_fake_pct
FROM influencers
GROUP BY platform, quality_tier
ORDER BY platform, quality_tier;

-- ── v_inbox_response_time ────────────────────────────────────────────────────
-- Average response time per platform
CREATE OR REPLACE VIEW v_inbox_response_time AS
SELECT
  platform,
  COUNT(*) FILTER (WHERE replied_at IS NOT NULL) AS replied_count,
  COUNT(*) FILTER (WHERE replied_at IS NULL)     AS pending_count,
  AVG(
    EXTRACT(EPOCH FROM (replied_at - published_at)) / 60
  )::NUMERIC(10,1)                               AS avg_response_min
FROM inbox_messages
GROUP BY platform
ORDER BY avg_response_min ASC NULLS LAST;
