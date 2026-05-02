-- ============================================================
-- 002_views.sql — Materialized views for funnel + attribution
-- PostgreSQL 16 | Dual-Stack GA4 + Яндекс.Метрика
-- ============================================================
-- Refresh strategy: CONCURRENTLY after each unified-rollup job completes.
-- Full rebuild takes <5s on typical analytics datasets (<10M unified_sessions rows).
-- ============================================================

-- ── v_funnel_daily — daily funnel step aggregation ───────────────────────────
-- Derives funnel steps from events table by event_name patterns.
-- Adjust step_name CASE expressions to match your event taxonomy.
CREATE MATERIALIZED VIEW IF NOT EXISTS v_funnel_daily AS
SELECT
    DATE(event_time)                                            AS event_date,
    market,
    CASE
        WHEN event_name = 'page_view'       THEN '1_page_view'
        WHEN event_name = 'view_item'       THEN '2_product_view'
        WHEN event_name = 'add_to_cart'     THEN '3_add_to_cart'
        WHEN event_name = 'begin_checkout'  THEN '4_checkout_start'
        WHEN event_name = 'purchase'        THEN '5_purchase'
        WHEN event_name = 'lead'            THEN '5_lead'
        WHEN event_name = 'sign_up'         THEN '5_sign_up'
        ELSE '0_other'
    END                                                         AS step_name,
    COUNT(*)                                                    AS step_count,
    COUNT(DISTINCT client_id)                                   AS unique_users
FROM events
WHERE event_time >= NOW() - INTERVAL '90 days'
GROUP BY
    DATE(event_time),
    market,
    CASE
        WHEN event_name = 'page_view'       THEN '1_page_view'
        WHEN event_name = 'view_item'       THEN '2_product_view'
        WHEN event_name = 'add_to_cart'     THEN '3_add_to_cart'
        WHEN event_name = 'begin_checkout'  THEN '4_checkout_start'
        WHEN event_name = 'purchase'        THEN '5_purchase'
        WHEN event_name = 'lead'            THEN '5_lead'
        WHEN event_name = 'sign_up'         THEN '5_sign_up'
        ELSE '0_other'
    END
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_v_funnel_daily_pk
    ON v_funnel_daily (event_date, market, step_name);
CREATE INDEX IF NOT EXISTS idx_v_funnel_daily_date ON v_funnel_daily (event_date);

-- ── v_attribution_last_touch — last-click attribution from unified_sessions ───
-- "Last touch" = the source/medium/campaign of the session closest to conversion.
-- Proxy: sessions with conversions > 0 attributed to their reported source.
CREATE MATERIALIZED VIEW IF NOT EXISTS v_attribution_last_touch AS
SELECT
    session_date,
    source,
    medium,
    campaign_name,
    market,
    SUM(sessions_unified)                                       AS attributed_sessions,
    SUM(conversions)                                            AS attributed_conversions
FROM unified_sessions
WHERE session_date >= NOW()::DATE - INTERVAL '90 days'
GROUP BY
    session_date,
    source,
    medium,
    campaign_name,
    market
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_v_attr_last_pk
    ON v_attribution_last_touch (session_date, source, medium, campaign_name, market);
CREATE INDEX IF NOT EXISTS idx_v_attr_last_date ON v_attribution_last_touch (session_date);
CREATE INDEX IF NOT EXISTS idx_v_attr_last_source ON v_attribution_last_touch (source, medium);

-- ── v_attribution_first_touch — first-click attribution ──────────────────────
-- "First touch" requires session history. We approximate it by weighting
-- sessions that appear earliest in the session window for each client_id.
-- For true first-touch you need CRM-linked session history.
-- This view provides a reasonable approximation for aggregate reporting.
CREATE MATERIALIZED VIEW IF NOT EXISTS v_attribution_first_touch AS
WITH ranked AS (
    SELECT
        us.*,
        ROW_NUMBER() OVER (
            PARTITION BY us.client_id_hash
            ORDER BY us.session_date ASC
        ) AS rn
    FROM unified_sessions us
    WHERE us.session_date >= NOW()::DATE - INTERVAL '90 days'
)
SELECT
    session_date,
    source,
    medium,
    campaign_name,
    market,
    SUM(sessions_unified)                                       AS attributed_sessions,
    SUM(conversions)                                            AS attributed_conversions
FROM ranked
WHERE rn = 1
GROUP BY
    session_date,
    source,
    medium,
    campaign_name,
    market
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_v_attr_first_pk
    ON v_attribution_first_touch (session_date, source, medium, campaign_name, market);
CREATE INDEX IF NOT EXISTS idx_v_attr_first_date ON v_attribution_first_touch (session_date);

-- ── Refresh helper function ────────────────────────────────────────────────────
-- Call after unified-rollup job completes:
--   SELECT refresh_analytics_views();
CREATE OR REPLACE FUNCTION refresh_analytics_views()
RETURNS VOID
LANGUAGE plpgsql
AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY v_funnel_daily;
    REFRESH MATERIALIZED VIEW CONCURRENTLY v_attribution_last_touch;
    REFRESH MATERIALIZED VIEW CONCURRENTLY v_attribution_first_touch;
END;
$$;
