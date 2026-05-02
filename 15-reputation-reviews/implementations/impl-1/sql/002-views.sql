-- =============================================================================
-- 002-views.sql — Analytics views for the Dual-Market Reputation Hub
-- PostgreSQL 16+  |  Applied after 001-schema.sql
-- Refresh materialized views nightly:
--   REFRESH MATERIALIZED VIEW CONCURRENTLY mv_nps_sentiment_30d;
--   REFRESH MATERIALIZED VIEW CONCURRENTLY mv_review_geo_source;
-- =============================================================================

-- =============================================================================
-- VIEW: v_nps_sentiment_by_product
-- NPS, average rating and sentiment breakdown per product per month.
-- Used by Grafana panel: "NPS & Sentiment by Product"
-- =============================================================================

CREATE OR REPLACE VIEW v_nps_sentiment_by_product AS
SELECT
    date_trunc('month', r.created_at)                            AS month,
    COALESCE(r.product_id, 'unknown')                            AS product_id,
    COALESCE(r.product_name, 'Unknown Product')                  AS product_name,
    COUNT(*)                                                      AS review_count,
    ROUND(AVG(r.rating)::NUMERIC, 2)                             AS avg_rating,
    -- NPS calculation from reviews where rating maps to promoter/detractor
    ROUND(
      100.0 * (
        COUNT(*) FILTER (WHERE r.rating = 5)
        - COUNT(*) FILTER (WHERE r.rating <= 2)
      )::NUMERIC / NULLIF(COUNT(*), 0),
      1
    )                                                             AS nps_score,
    COUNT(*) FILTER (WHERE r.sentiment = 'positive')             AS positive_count,
    COUNT(*) FILTER (WHERE r.sentiment = 'neutral')              AS neutral_count,
    COUNT(*) FILTER (WHERE r.sentiment = 'negative')             AS negative_count,
    COUNT(*) FILTER (WHERE r.sentiment = 'mixed')                AS mixed_count,
    ROUND(
      100.0 * COUNT(*) FILTER (WHERE r.sentiment = 'positive')
      / NULLIF(COUNT(*), 0), 1
    )                                                             AS positive_pct,
    -- Response rate for this product slice
    ROUND(
      100.0 * COUNT(DISTINCT resp.review_id)
      / NULLIF(COUNT(DISTINCT r.id), 0), 1
    )                                                             AS response_rate_pct
FROM reviews r
LEFT JOIN responses resp
    ON resp.review_id = r.id AND resp.sent_at IS NOT NULL
WHERE r.status != 'archived'
GROUP BY 1, 2, 3;

-- =============================================================================
-- VIEW: v_response_sla
-- Ticket SLA status: open, breached, within window.
-- Used by Grafana panel: "Response SLA Compliance"
-- =============================================================================

CREATE OR REPLACE VIEW v_response_sla AS
SELECT
    t.id                                                          AS ticket_id,
    t.zendesk_id,
    t.priority,
    t.status                                                      AS ticket_status,
    r.source                                                      AS review_source,
    r.rating                                                      AS review_rating,
    r.sentiment                                                   AS review_sentiment,
    r.location_id,
    t.assignee,
    t.created_at                                                  AS ticket_opened_at,
    t.sla_due_at,
    t.resolved_at,
    -- SLA metrics
    CASE
      WHEN t.status IN ('resolved','closed') AND t.resolved_at <= t.sla_due_at
        THEN 'met'
      WHEN t.status IN ('resolved','closed') AND t.resolved_at > t.sla_due_at
        THEN 'breached'
      WHEN t.status NOT IN ('resolved','closed') AND NOW() > t.sla_due_at
        THEN 'breached_open'
      ELSE 'within_window'
    END                                                           AS sla_outcome,
    -- Minutes remaining (negative = overdue)
    EXTRACT(EPOCH FROM (t.sla_due_at - NOW()))::INT / 60         AS sla_minutes_remaining,
    -- Resolution time in minutes (null if not resolved)
    CASE WHEN t.resolved_at IS NOT NULL
      THEN EXTRACT(EPOCH FROM (t.resolved_at - t.created_at))::INT / 60
    END                                                           AS resolution_minutes,
    t.breached,
    t.escalated_at
FROM tickets t
JOIN reviews r ON r.id = t.review_id;

-- =============================================================================
-- VIEW: v_case_study_pipeline
-- Kanban-style pipeline view for case study production.
-- Used by Grafana panel: "Case Study Pipeline"
-- =============================================================================

CREATE OR REPLACE VIEW v_case_study_pipeline AS
SELECT
    cs.id                                                         AS case_study_id,
    cs.status,
    c.email                                                       AS customer_email,
    c.lang                                                        AS customer_lang,
    c.nps_score,
    c.ltv_usd,
    c.segment,
    r.source                                                      AS source_review_platform,
    r.rating                                                      AS source_review_rating,
    cs.industry,
    cs.use_case,
    cs.roi_metric,
    cs.claude_model,
    cs.claude_draft_date,
    cs.word_count,
    cs.notion_page_id,
    cs.published_url,
    cs.published_at,
    cs.approved_by,
    cs.approved_at,
    cs.erid_token                                                 IS NOT NULL
                                                                  AS erid_ready,
    -- Days in current status
    EXTRACT(DAY FROM NOW() - cs.updated_at)::INT                 AS days_in_status,
    -- Total cycle time from sourced to published (null if not yet published)
    CASE WHEN cs.published_at IS NOT NULL
      THEN EXTRACT(DAY FROM cs.published_at - cs.created_at)::INT
    END                                                           AS total_cycle_days,
    cs.created_at
FROM case_studies cs
JOIN customers c ON c.id = cs.customer_id
LEFT JOIN reviews r ON r.id = cs.review_id
WHERE cs.status != 'archived';

-- =============================================================================
-- MATERIALIZED VIEW: mv_nps_sentiment_30d
-- 30-day rolling window, refreshed nightly by n8n cron (JSONLD_REFRESH_CRON).
-- Indexed for Grafana sub-second queries.
-- =============================================================================

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_nps_sentiment_30d AS
SELECT
    r.source,
    r.location_id,
    COALESCE(r.geo_country, 'XX')                                AS geo_country,
    COALESCE(r.reviewer_lang, 'unknown')                         AS lang,
    COUNT(*)                                                      AS review_count,
    ROUND(AVG(r.rating)::NUMERIC, 2)                             AS avg_rating,
    ROUND(
      100.0 * (
        COUNT(*) FILTER (WHERE r.rating = 5)
        - COUNT(*) FILTER (WHERE r.rating <= 2)
      )::NUMERIC / NULLIF(COUNT(*), 0), 1
    )                                                             AS nps_score,
    COUNT(*) FILTER (WHERE r.sentiment = 'positive')             AS positive_count,
    COUNT(*) FILTER (WHERE r.sentiment = 'negative')             AS negative_count,
    NOW()                                                         AS refreshed_at
FROM reviews r
WHERE r.created_at >= NOW() - INTERVAL '30 days'
  AND r.status != 'archived'
GROUP BY 1, 2, 3, 4
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_nps_30d_pk
    ON mv_nps_sentiment_30d (source, COALESCE(location_id,''), geo_country, lang);

-- Alias view for Grafana compatibility
CREATE OR REPLACE VIEW v_nps_sentiment_by_product AS
SELECT * FROM mv_nps_sentiment_30d;

-- =============================================================================
-- VIEW: v_negative_review_spike
-- Detects platforms/locations where negative review rate jumped >20% vs prior week.
-- Used by Grafana alert panel: "Negative Review Spike Detector"
-- =============================================================================

CREATE OR REPLACE VIEW v_negative_review_spike AS
WITH weekly AS (
    SELECT
        source,
        location_id,
        date_trunc('week', created_at)                           AS week_start,
        COUNT(*)                                                  AS total,
        COUNT(*) FILTER (WHERE sentiment = 'negative' OR rating <= 2)
                                                                  AS negative_count
    FROM reviews
    WHERE created_at >= NOW() - INTERVAL '14 days'
      AND status != 'archived'
    GROUP BY 1, 2, 3
),
pivoted AS (
    SELECT
        source,
        location_id,
        MAX(week_start)                                           AS current_week,
        SUM(total)       FILTER (WHERE week_start = (SELECT MAX(w2.week_start) FROM weekly w2))
                                                                  AS current_total,
        SUM(negative_count) FILTER (WHERE week_start = (SELECT MAX(w2.week_start) FROM weekly w2))
                                                                  AS current_negative,
        SUM(total)       FILTER (WHERE week_start = (SELECT MIN(w2.week_start) FROM weekly w2))
                                                                  AS prior_total,
        SUM(negative_count) FILTER (WHERE week_start = (SELECT MIN(w2.week_start) FROM weekly w2))
                                                                  AS prior_negative
    FROM weekly
    GROUP BY 1, 2
)
SELECT
    source,
    location_id,
    current_week,
    current_total,
    current_negative,
    ROUND(100.0 * current_negative / NULLIF(current_total, 0), 1)    AS current_neg_pct,
    prior_total,
    prior_negative,
    ROUND(100.0 * prior_negative / NULLIF(prior_total, 0), 1)        AS prior_neg_pct,
    ROUND(
      (100.0 * current_negative / NULLIF(current_total, 0))
      - (100.0 * prior_negative / NULLIF(prior_total, 0)),
      1
    )                                                                 AS neg_pct_delta,
    CASE
      WHEN (100.0 * current_negative / NULLIF(current_total, 0))
           - (100.0 * prior_negative / NULLIF(prior_total, 0)) >= 20
        THEN TRUE ELSE FALSE
    END                                                               AS spike_detected
FROM pivoted
WHERE current_total > 0;

-- =============================================================================
-- MATERIALIZED VIEW: mv_review_geo_source
-- Aggregates review volume by geo × source × rating band — refreshed nightly.
-- Used by Grafana map panel and "Review by Platform" bar chart.
-- =============================================================================

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_review_geo_source AS
SELECT
    r.source,
    COALESCE(r.geo_country, 'XX')                                AS geo_country,
    COALESCE(r.geo_city, 'Unknown')                              AS geo_city,
    r.location_id,
    COALESCE(r.reviewer_lang, 'unknown')                         AS reviewer_lang,
    date_trunc('week', r.created_at)                             AS week_start,
    COUNT(*)                                                      AS review_count,
    COUNT(*) FILTER (WHERE r.rating = 5)                         AS rating_5,
    COUNT(*) FILTER (WHERE r.rating = 4)                         AS rating_4,
    COUNT(*) FILTER (WHERE r.rating = 3)                         AS rating_3,
    COUNT(*) FILTER (WHERE r.rating <= 2)                        AS rating_1_2,
    ROUND(AVG(r.rating)::NUMERIC, 2)                             AS avg_rating,
    COUNT(*) FILTER (WHERE resp.id IS NOT NULL)                  AS responded_count,
    NOW()                                                         AS refreshed_at
FROM reviews r
LEFT JOIN responses resp
    ON resp.review_id = r.id AND resp.sent_at IS NOT NULL
WHERE r.status != 'archived'
GROUP BY 1, 2, 3, 4, 5, 6
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_geo_source_pk
    ON mv_review_geo_source (source, geo_country, geo_city,
                              COALESCE(location_id,''), reviewer_lang, week_start);

-- Alias for query convenience
CREATE OR REPLACE VIEW v_review_by_geo_source AS
SELECT * FROM mv_review_geo_source;

-- =============================================================================
-- VIEW: v_response_sla  (already defined above, redefined cleanly)
-- Alias kept for backwards compatibility with Grafana datasource queries.
-- =============================================================================
-- (no re-definition needed — CREATE OR REPLACE above is idempotent)

-- =============================================================================
-- REFRESH HELPER — call from n8n cron workflow nightly at 02:00 MSK
-- =============================================================================

CREATE OR REPLACE FUNCTION refresh_materialized_views()
RETURNS VOID LANGUAGE plpgsql AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_nps_sentiment_30d;
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_review_geo_source;
  INSERT INTO audit_log (actor, action, subject_type, diff, ts)
  VALUES (
    'system',
    'materialized_view_refresh',
    'mv_nps_sentiment_30d,mv_review_geo_source',
    jsonb_build_object('triggered_by', 'refresh_materialized_views()'),
    NOW()
  );
END;
$$;

-- =============================================================================
-- GRANT read access to Grafana read-only role (create role separately)
-- =============================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'grafana_reader') THEN
    CREATE ROLE grafana_reader NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO grafana_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO grafana_reader;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public TO grafana_reader;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO grafana_reader;
