-- SEO impl-2 analytical views

-- ─── Weekly Rankings Summary (GSC) ───────────────────────────────────────────
CREATE OR REPLACE VIEW v_rankings_weekly AS
SELECT
    query,
    page,
    country,
    DATE_TRUNC('week', date)::DATE                  AS week_start,
    ROUND(AVG(position), 2)                         AS avg_position,
    SUM(clicks)                                     AS total_clicks,
    SUM(impressions)                                AS total_impressions,
    ROUND(AVG(ctr) * 100, 2)                        AS avg_ctr_pct,
    COUNT(DISTINCT date)                            AS days_with_data,
    MIN(position)                                   AS best_position,
    MAX(position)                                   AS worst_position
FROM rankings_gsc
GROUP BY query, page, country, DATE_TRUNC('week', date)::DATE
ORDER BY week_start DESC, total_impressions DESC;

-- ─── Top Opportunities ────────────────────────────────────────────────────────
-- Keywords ranking 11–30 in GSC with high impression volume
-- = high opportunity to break into top 10 with content improvement
CREATE OR REPLACE VIEW v_top_opportunities AS
WITH latest_gsc AS (
    SELECT
        query,
        page,
        ROUND(AVG(position), 2)         AS avg_position,
        SUM(impressions)                AS total_impressions,
        SUM(clicks)                     AS total_clicks,
        MAX(date)                       AS last_seen
    FROM rankings_gsc
    WHERE date >= CURRENT_DATE - INTERVAL '30 days'
    GROUP BY query, page
    HAVING AVG(position) BETWEEN 11 AND 30
       AND SUM(impressions) > 50
),
kw_data AS (
    SELECT keyword, MAX(volume) AS volume, MIN(difficulty) AS difficulty
    FROM keywords
    WHERE source = 'ahrefs'
    GROUP BY keyword
)
SELECT
    g.query                                                          AS keyword,
    g.page,
    g.avg_position,
    g.total_impressions,
    g.total_clicks,
    g.last_seen,
    k.volume                                                         AS search_volume,
    k.difficulty,
    -- opportunity score: high impressions, close to page 1, high volume
    ROUND(
        (g.total_impressions * 0.4)
        + (COALESCE(k.volume, 0) * 0.3)
        + ((30 - g.avg_position) * 100 * 0.3)
    , 0)                                                             AS opportunity_score
FROM latest_gsc g
LEFT JOIN kw_data k ON LOWER(k.keyword) = LOWER(g.query)
ORDER BY opportunity_score DESC;

-- ─── Yandex Weekly Rankings ───────────────────────────────────────────────────
CREATE OR REPLACE VIEW v_yandex_rankings_weekly AS
SELECT
    query,
    DATE_TRUNC('week', date)::DATE                  AS week_start,
    ROUND(AVG(position), 2)                         AS avg_position,
    SUM(clicks)                                     AS total_clicks,
    SUM(shows)                                      AS total_shows,
    COUNT(DISTINCT date)                            AS days_with_data
FROM rankings_yandex
GROUP BY query, DATE_TRUNC('week', date)::DATE
ORDER BY week_start DESC, total_shows DESC;

-- ─── Cross-engine rank comparison (GSC vs Yandex) ───────────────────────────
CREATE OR REPLACE VIEW v_dual_stack_comparison AS
SELECT
    COALESCE(g.query, y.query)                      AS keyword,
    g.avg_position                                  AS google_position,
    y.avg_position                                  AS yandex_position,
    CASE
        WHEN g.avg_position IS NULL THEN 'yandex_only'
        WHEN y.avg_position IS NULL THEN 'google_only'
        ELSE 'dual'
    END                                             AS visibility,
    g.total_impressions                             AS google_impressions,
    y.total_shows                                   AS yandex_shows
FROM (
    SELECT query,
           ROUND(AVG(position), 2) AS avg_position,
           SUM(impressions) AS total_impressions
    FROM rankings_gsc
    WHERE date >= CURRENT_DATE - INTERVAL '7 days'
    GROUP BY query
) g
FULL OUTER JOIN (
    SELECT query,
           ROUND(AVG(position), 2) AS avg_position,
           SUM(shows) AS total_shows
    FROM rankings_yandex
    WHERE date >= CURRENT_DATE - INTERVAL '7 days'
    GROUP BY query
) y ON LOWER(g.query) = LOWER(y.query)
ORDER BY COALESCE(g.total_impressions, 0) + COALESCE(y.total_shows, 0) DESC;
