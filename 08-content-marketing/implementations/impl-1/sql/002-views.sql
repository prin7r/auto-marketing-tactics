-- ============================================================
-- 002-views.sql — Analytics Views for AI Content Factory
-- PostgreSQL 16
-- Grafana data source: content velocity, top repurposed, UGC trends
-- ============================================================

-- ─── View 1: content_velocity ────────────────────────────────────────────────
-- Content pieces published per day/week/month, with word count and Surfer score trends

CREATE OR REPLACE VIEW content_velocity AS
SELECT
  date_trunc('week', p.published_at)::DATE                    AS week_start,
  p.market,
  p.intent,
  COUNT(*)                                                      AS articles_published,
  ROUND(AVG(p.word_count)::NUMERIC, 0)                         AS avg_word_count,
  ROUND(AVG(p.surfer_score)::NUMERIC, 1)                       AS avg_surfer_score,
  SUM(p.word_count)                                            AS total_words,
  COUNT(*) FILTER (WHERE p.surfer_score >= 70)                 AS articles_surfer_pass,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE p.surfer_score >= 70) /
    NULLIF(COUNT(*), 0), 1
  )                                                            AS surfer_pass_rate_pct,
  COUNT(*) FILTER (WHERE p.market = 'ru')                      AS ru_articles,
  COUNT(*) FILTER (WHERE p.market = 'global')                  AS global_articles
FROM publications p
WHERE p.status = 'published'
GROUP BY 1, 2, 3
ORDER BY 1 DESC, 2, 3;

COMMENT ON VIEW content_velocity IS
  'Weekly content velocity by market and intent. Primary Grafana dashboard source.';

-- ─── View 2: top_repurposed_pieces ────────────────────────────────────────────
-- Articles that were repurposed most successfully (most platforms, most distributions)

CREATE OR REPLACE VIEW top_repurposed_pieces AS
WITH dist_counts AS (
  SELECT
    d.post_id,
    d.post_title,
    d.post_url,
    d.market,
    d.distributed_at,
    jsonb_array_length(COALESCE(d.distribution_results_json, '[]'))   AS platforms_count,
    CASE WHEN d.twitter_thread_json IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN d.linkedin_post_json IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN d.instagram_carousel_json IS NOT NULL THEN 1 ELSE 0 END +
    CASE WHEN d.podcast_teaser_json IS NOT NULL THEN 1 ELSE 0 END     AS formats_generated,
    jsonb_array_length(COALESCE(d.twitter_thread_json, '[]'))          AS tweet_count,
    jsonb_array_length(COALESCE(d.instagram_carousel_json, '[]'))      AS carousel_slides
  FROM distributions d
)
SELECT
  dc.post_id,
  dc.post_title,
  dc.post_url,
  dc.market,
  dc.distributed_at,
  dc.platforms_count,
  dc.formats_generated,
  dc.tweet_count,
  dc.carousel_slides,
  p.word_count                     AS source_word_count,
  p.surfer_score                   AS source_surfer_score,
  p.primary_keyword
FROM dist_counts dc
LEFT JOIN publications p ON p.ghost_post_id = dc.post_id
ORDER BY dc.formats_generated DESC, dc.platforms_count DESC, dc.distributed_at DESC
LIMIT 50;

COMMENT ON VIEW top_repurposed_pieces IS
  'Top 50 most-repurposed articles by formats generated and platforms distributed.';

-- ─── View 3: ugc_sentiment_trends ────────────────────────────────────────────
-- UGC review volume and sentiment breakdown over time

CREATE OR REPLACE VIEW ugc_sentiment_trends AS
SELECT
  date_trunc('week', r.created_at)::DATE                              AS week_start,
  r.source,
  r.language,
  COUNT(*)                                                             AS total_reviews,
  COUNT(*) FILTER (WHERE r.sentiment = 'positive')                    AS positive_count,
  COUNT(*) FILTER (WHERE r.sentiment = 'neutral')                     AS neutral_count,
  COUNT(*) FILTER (WHERE r.sentiment = 'negative')                    AS negative_count,
  COUNT(*) FILTER (WHERE r.is_ugc_eligible)                           AS eligible_ugc_count,
  COUNT(*) FILTER (WHERE r.ugc_distributed)                           AS distributed_ugc_count,
  ROUND(AVG(r.rating)::NUMERIC, 2)                                     AS avg_rating,
  ROUND(AVG(r.sentiment_score)::NUMERIC, 3)                            AS avg_sentiment_score,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE r.sentiment = 'positive') /
    NULLIF(COUNT(*), 0), 1
  )                                                                    AS positive_rate_pct,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE r.is_ugc_eligible) /
    NULLIF(COUNT(*) FILTER (WHERE r.sentiment = 'positive'), 0), 1
  )                                                                    AS eligibility_rate_pct
FROM ugc_reviews r
GROUP BY 1, 2, 3
ORDER BY 1 DESC, 2, 3;

COMMENT ON VIEW ugc_sentiment_trends IS
  'Weekly UGC sentiment breakdown by source and language. Tracks positive rate and eligibility funnel.';

-- ─── View 4: brief_to_publish_funnel ──────────────────────────────────────────
-- Conversion funnel: brief created → approved → draft → published

CREATE OR REPLACE VIEW brief_to_publish_funnel AS
WITH funnel AS (
  SELECT
    date_trunc('month', b.created_at)::DATE                           AS month,
    b.market,
    COUNT(*)                                                           AS briefs_created,
    COUNT(*) FILTER (WHERE b.status IN ('approved','in_progress','draft_ready','published','archived'))
                                                                       AS briefs_approved,
    COUNT(*) FILTER (WHERE b.status IN ('draft_ready','published','archived'))
                                                                       AS drafts_completed,
    COUNT(*) FILTER (WHERE b.status = 'published' OR
                     EXISTS (SELECT 1 FROM publications p WHERE p.ghost_post_id IS NOT NULL
                             AND date_trunc('month', p.published_at) = date_trunc('month', b.created_at)))
                                                                       AS briefs_published
  FROM briefs b
  GROUP BY 1, 2
)
SELECT
  f.month,
  f.market,
  f.briefs_created,
  f.briefs_approved,
  f.drafts_completed,
  f.briefs_published,
  ROUND(100.0 * f.briefs_approved / NULLIF(f.briefs_created, 0), 1)   AS approval_rate_pct,
  ROUND(100.0 * f.drafts_completed / NULLIF(f.briefs_approved, 0), 1) AS draft_completion_rate_pct,
  ROUND(100.0 * f.briefs_published / NULLIF(f.drafts_completed, 0), 1) AS publish_rate_pct
FROM funnel f
ORDER BY f.month DESC, f.market;

COMMENT ON VIEW brief_to_publish_funnel IS
  'Monthly content pipeline conversion funnel from brief to published article.';

-- ─── View 5: distribution_channel_performance ────────────────────────────────
-- Which distribution channels are most active (by post count)

CREATE OR REPLACE VIEW distribution_channel_performance AS
WITH channel_counts AS (
  SELECT
    date_trunc('week', d.distributed_at)::DATE     AS week_start,
    d.market,
    'twitter'   AS platform,
    COUNT(*) FILTER (WHERE d.twitter_thread_json IS NOT NULL) AS post_count
  FROM distributions d GROUP BY 1, 2
  UNION ALL
  SELECT
    date_trunc('week', d.distributed_at)::DATE, d.market, 'linkedin',
    COUNT(*) FILTER (WHERE d.linkedin_post_json IS NOT NULL)
  FROM distributions d GROUP BY 1, 2
  UNION ALL
  SELECT
    date_trunc('week', d.distributed_at)::DATE, d.market, 'instagram',
    COUNT(*) FILTER (WHERE d.instagram_carousel_json IS NOT NULL)
  FROM distributions d GROUP BY 1, 2
  UNION ALL
  SELECT
    date_trunc('week', d.distributed_at)::DATE, d.market, 'podcast',
    COUNT(*) FILTER (WHERE d.podcast_teaser_json IS NOT NULL)
  FROM distributions d GROUP BY 1, 2
)
SELECT
  cc.week_start,
  cc.market,
  cc.platform,
  SUM(cc.post_count) AS total_posts
FROM channel_counts cc
WHERE cc.post_count > 0
GROUP BY 1, 2, 3
ORDER BY 1 DESC, 4 DESC;

COMMENT ON VIEW distribution_channel_performance IS
  'Weekly distribution activity by channel and market. Shows which repurposing formats are most used.';

-- ─── View 6: ugc_top_quotes ──────────────────────────────────────────────────
-- Best UGC quotes ready for social proof display

CREATE OR REPLACE VIEW ugc_top_quotes AS
SELECT
  r.id,
  r.source,
  r.author,
  r.rating,
  r.key_quote,
  r.social_post_text,
  r.sentiment_score,
  r.product_name,
  r.language,
  r.created_at,
  r.ugc_distributed
FROM ugc_reviews r
WHERE r.is_ugc_eligible = TRUE
  AND r.key_quote IS NOT NULL
  AND LENGTH(r.key_quote) > 20
ORDER BY r.sentiment_score DESC, r.rating DESC, r.created_at DESC
LIMIT 100;

COMMENT ON VIEW ugc_top_quotes IS
  'Top 100 eligible UGC quotes sorted by sentiment score and rating. Use for social proof modules.';

-- ─── View 7: keyword_coverage ────────────────────────────────────────────────
-- Which primary keywords are covered across published content

CREATE OR REPLACE VIEW keyword_coverage AS
SELECT
  p.primary_keyword,
  p.market,
  COUNT(*)                               AS article_count,
  MAX(p.surfer_score)                    AS best_surfer_score,
  ROUND(AVG(p.surfer_score)::NUMERIC, 1) AS avg_surfer_score,
  MAX(p.word_count)                      AS max_word_count,
  MAX(p.published_at)                    AS latest_published_at
FROM publications p
WHERE p.primary_keyword IS NOT NULL
  AND p.status = 'published'
GROUP BY p.primary_keyword, p.market
ORDER BY COUNT(*) DESC, MAX(p.surfer_score) DESC;

COMMENT ON VIEW keyword_coverage IS
  'Keyword coverage map showing which primary keywords have published content and their quality scores.';
