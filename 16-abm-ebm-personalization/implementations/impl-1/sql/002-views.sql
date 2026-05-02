-- ============================================================================
-- 002-views.sql — Materialized views for Metabase dashboards
-- ============================================================================
-- Views:
--   v_account_engagement_score    — composite engagement score per account
--   v_experiment_velocity         — experiment throughput + win rate KPIs
--   v_personalization_uplift      — conversion uplift from personalized vs default
--   v_abm_pipeline_health         — tier distribution + channel coverage
--   v_experiment_results_summary  — latest concluded experiment outcomes
-- ============================================================================

-- ---------------------------------------------------------------------------
-- v_account_engagement_score
-- ---------------------------------------------------------------------------
-- Composite engagement score per target account:
--   personalization exposures (recency + frequency) + account tier weight

CREATE OR REPLACE VIEW v_account_engagement_score AS
WITH exposure_stats AS (
  SELECT
    account_id,
    account_domain,
    COUNT(*)                                              AS total_exposures,
    COUNT(*) FILTER (WHERE personalized = TRUE)          AS personalized_exposures,
    COUNT(DISTINCT DATE(created_at))                     AS active_days,
    MAX(created_at)                                      AS last_seen_at,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')  AS exposures_last_7d,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days') AS exposures_last_30d
  FROM exposures
  WHERE created_at >= NOW() - INTERVAL '90 days'
  GROUP BY account_id, account_domain
),
recency_score AS (
  SELECT
    es.*,
    CASE
      WHEN last_seen_at >= NOW() - INTERVAL '7 days'  THEN 30
      WHEN last_seen_at >= NOW() - INTERVAL '14 days' THEN 20
      WHEN last_seen_at >= NOW() - INTERVAL '30 days' THEN 10
      ELSE 0
    END AS recency_pts,
    LEAST(30, exposures_last_30d * 3) AS frequency_pts,
    LEAST(20, active_days * 4) AS breadth_pts
  FROM exposure_stats es
)
SELECT
  ta.id                         AS account_id,
  ta.domain,
  ta.company_name,
  ta.abm_tier,
  ta.icp_score                  AS icp_score,
  COALESCE(rs.total_exposures, 0) AS total_exposures,
  COALESCE(rs.personalized_exposures, 0) AS personalized_exposures,
  COALESCE(rs.active_days, 0)   AS active_days,
  rs.last_seen_at,
  COALESCE(rs.exposures_last_7d, 0)  AS exposures_7d,
  COALESCE(rs.exposures_last_30d, 0) AS exposures_30d,
  COALESCE(rs.recency_pts, 0)   AS recency_pts,
  COALESCE(rs.frequency_pts, 0) AS frequency_pts,
  COALESCE(rs.breadth_pts, 0)   AS breadth_pts,
  -- Composite engagement score (0-100): 30% recency + 30% frequency + 20% breadth + 20% ICP base
  LEAST(100, ROUND(
    COALESCE(rs.recency_pts, 0) * 1.0 +
    COALESCE(rs.frequency_pts, 0) * 1.0 +
    COALESCE(rs.breadth_pts, 0) * 1.0 +
    ta.icp_score * 0.2
  , 2))                         AS composite_engagement_score,
  ta.enrolled_channels,
  ta.created_at                 AS account_created_at
FROM target_accounts ta
LEFT JOIN recency_score rs ON rs.account_id = ta.id
WHERE ta.existing_customer = FALSE
ORDER BY composite_engagement_score DESC;

-- ---------------------------------------------------------------------------
-- v_experiment_velocity
-- ---------------------------------------------------------------------------
-- Experiment throughput and win rate KPIs — key input for Metabase dashboard.

CREATE OR REPLACE VIEW v_experiment_velocity AS
WITH monthly_stats AS (
  SELECT
    DATE_TRUNC('month', created_at)    AS month,
    COUNT(*)                           AS experiments_started,
    COUNT(*) FILTER (WHERE status = 'concluded') AS experiments_concluded,
    COUNT(*) FILTER (
      WHERE status = 'concluded'
      AND result_summary->>'action' = 'stop_winner'
    )                                  AS experiments_won,
    COUNT(*) FILTER (
      WHERE status = 'concluded'
      AND result_summary->>'action' = 'stop_loser'
    )                                  AS experiments_lost,
    AVG(
      EXTRACT(EPOCH FROM (concluded_at - created_at)) / 86400
    ) FILTER (WHERE status = 'concluded') AS avg_duration_days,
    AVG(
      (result_summary->>'relative_lift')::NUMERIC
    ) FILTER (
      WHERE status = 'concluded'
      AND result_summary->>'action' = 'stop_winner'
    )                                  AS avg_winner_lift
  FROM experiments
  GROUP BY DATE_TRUNC('month', created_at)
),
totals AS (
  SELECT
    COUNT(*)                           AS total_experiments,
    COUNT(*) FILTER (WHERE status = 'running') AS active_experiments,
    COUNT(*) FILTER (WHERE status = 'concluded') AS total_concluded,
    ROUND(
      100.0 * COUNT(*) FILTER (
        WHERE status = 'concluded' AND result_summary->>'action' = 'stop_winner'
      ) / NULLIF(COUNT(*) FILTER (WHERE status = 'concluded'), 0)
    , 1)                               AS overall_win_rate_pct
  FROM experiments
)
SELECT
  ms.month,
  ms.experiments_started,
  ms.experiments_concluded,
  ms.experiments_won,
  ms.experiments_lost,
  ROUND(ms.avg_duration_days, 1)      AS avg_duration_days,
  ROUND(ms.avg_winner_lift * 100, 2)  AS avg_winner_lift_pct,
  ROUND(
    100.0 * ms.experiments_won / NULLIF(ms.experiments_concluded, 0)
  , 1)                                AS monthly_win_rate_pct,
  t.total_experiments,
  t.active_experiments,
  t.total_concluded,
  t.overall_win_rate_pct
FROM monthly_stats ms
CROSS JOIN totals t
ORDER BY ms.month DESC;

-- ---------------------------------------------------------------------------
-- v_personalization_uplift
-- ---------------------------------------------------------------------------
-- Conversion uplift from personalized vs default experience.
-- Requires that "conversion" events join from a separate conversions table
-- or are approximated via subsequent page visits to /demo or /pricing.
-- This view uses proxy metric: personalized sessions that reached a key page.

CREATE OR REPLACE VIEW v_personalization_uplift AS
WITH session_summary AS (
  SELECT
    session_id,
    account_domain,
    segment_name,
    account_tier,
    MAX(personalized::INT)              AS was_personalized,
    -- Conversion proxy: visited /demo, /pricing, or /trial
    MAX(CASE WHEN page_path IN ('/demo', '/pricing', '/trial', '/signup') THEN 1 ELSE 0 END)
                                        AS reached_conversion_page,
    COUNT(*)                            AS page_views,
    MIN(created_at)                     AS session_start,
    MAX(created_at)                     AS session_end
  FROM exposures
  WHERE session_id IS NOT NULL
  AND created_at >= NOW() - INTERVAL '30 days'
  GROUP BY session_id, account_domain, segment_name, account_tier
)
SELECT
  was_personalized::BOOLEAN           AS personalized,
  segment_name,
  account_tier,
  COUNT(*)                            AS total_sessions,
  SUM(reached_conversion_page)        AS converting_sessions,
  ROUND(
    100.0 * SUM(reached_conversion_page) / NULLIF(COUNT(*), 0)
  , 2)                                AS conversion_rate_pct,
  ROUND(AVG(page_views), 1)           AS avg_page_views_per_session,
  -- Uplift column only meaningful when comparing personalized=true vs false
  ROUND(
    100.0 * SUM(reached_conversion_page) / NULLIF(COUNT(*), 0) -
    FIRST_VALUE(
      100.0 * SUM(reached_conversion_page) / NULLIF(COUNT(*), 0)
    ) OVER (PARTITION BY segment_name ORDER BY was_personalized ASC)
  , 2)                                AS vs_default_uplift_pct
FROM session_summary
GROUP BY was_personalized, segment_name, account_tier
ORDER BY segment_name, was_personalized DESC;

-- ---------------------------------------------------------------------------
-- v_abm_pipeline_health
-- ---------------------------------------------------------------------------
-- Tier distribution, channel coverage, and ICP score distribution.

CREATE OR REPLACE VIEW v_abm_pipeline_health AS
SELECT
  abm_tier,
  COUNT(*)                              AS account_count,
  ROUND(AVG(icp_score), 1)             AS avg_icp_score,
  ROUND(MIN(icp_score), 1)             AS min_icp_score,
  ROUND(MAX(icp_score), 1)             AS max_icp_score,
  COUNT(*) FILTER (WHERE 'linkedin' = ANY(enrolled_channels))       AS linkedin_enrolled,
  COUNT(*) FILTER (WHERE 'email' = ANY(enrolled_channels))          AS email_enrolled,
  COUNT(*) FILTER (WHERE 'directmail' = ANY(enrolled_channels))     AS directmail_enrolled,
  COUNT(*) FILTER (WHERE clearbit_enriched = TRUE)                  AS clearbit_enriched_count,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE clearbit_enriched = TRUE) / NULLIF(COUNT(*), 0)
  , 1)                                  AS enrichment_rate_pct,
  COUNT(*) FILTER (WHERE last_seen_at >= NOW() - INTERVAL '7 days') AS active_last_7d,
  COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')  AS added_last_30d
FROM target_accounts
WHERE existing_customer = FALSE
GROUP BY abm_tier
ORDER BY abm_tier ASC;

-- ---------------------------------------------------------------------------
-- v_experiment_results_summary
-- ---------------------------------------------------------------------------
-- Latest concluded experiment outcomes with variant lift.

CREATE OR REPLACE VIEW v_experiment_results_summary AS
SELECT
  e.id                                 AS experiment_id,
  e.name,
  e.hypothesis,
  e.primary_metric,
  e.status,
  e.created_at,
  e.concluded_at,
  EXTRACT(EPOCH FROM (COALESCE(e.concluded_at, NOW()) - e.created_at)) / 86400
                                       AS duration_days,
  e.result_summary->>'action'          AS outcome,
  e.result_summary->>'winner'          AS winner_variant,
  ROUND((e.result_summary->>'relative_lift')::NUMERIC * 100, 2)
                                       AS winner_lift_pct,
  ROUND((e.result_summary->>'confidence')::NUMERIC * 100, 2)
                                       AS confidence_pct,
  e.current_traffic_pct               AS final_traffic_pct,
  e.owner_email,
  e.tags,
  -- Variant count
  (SELECT COUNT(*) FROM variants v WHERE v.experiment_id = e.id) AS variant_count,
  e.growthbook_flag_key,
  e.statsig_experiment_id
FROM experiments e
WHERE e.status IN ('concluded', 'archived', 'running')
ORDER BY e.created_at DESC;

-- ---------------------------------------------------------------------------
-- Refresh convenience function (for manual or scheduled refresh)
-- ---------------------------------------------------------------------------
-- Note: These are regular VIEWs (not materialized) so they always reflect
-- current data. Convert to MATERIALIZED VIEW if query latency becomes an issue
-- on large datasets (> 1M exposures).

-- Example for Metabase scheduled refresh via materialized view:
-- CREATE MATERIALIZED VIEW mv_personalization_uplift AS
--   SELECT * FROM v_personalization_uplift;
-- CREATE UNIQUE INDEX ON mv_personalization_uplift (personalized, segment_name, account_tier);
-- -- Refresh: SELECT refresh_mv(); or pg_cron job every 30min
