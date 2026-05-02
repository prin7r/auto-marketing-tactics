-- ============================================================
-- ABM/EBM Personalization Engine — reporting views
-- PostgreSQL 16
-- ============================================================

BEGIN;

-- -------------------------------------------------------
-- v_experiment_lift_weekly
-- Weekly conversion lift per variant, relative to control.
-- -------------------------------------------------------
CREATE OR REPLACE VIEW v_experiment_lift_weekly AS
WITH base AS (
  SELECT
    e.id                   AS experiment_id,
    e.name                 AS experiment_name,
    e.metric,
    a.variant,
    COUNT(*)               AS assignments,
    SUM(CASE WHEN a.converted_at IS NOT NULL THEN 1 ELSE 0 END) AS conversions,
    ROUND(
      100.0 * SUM(CASE WHEN a.converted_at IS NOT NULL THEN 1 ELSE 0 END)
      / NULLIF(COUNT(*), 0),
      4
    ) AS conversion_rate_pct,
    DATE_TRUNC('week', a.created_at) AS week
  FROM assignments a
  JOIN experiments e ON e.id = a.experiment_id
  WHERE a.created_at >= NOW() - INTERVAL '90 days'
  GROUP BY e.id, e.name, e.metric, a.variant, DATE_TRUNC('week', a.created_at)
),
control AS (
  SELECT experiment_id, week, conversion_rate_pct AS control_rate
  FROM base
  WHERE variant = 'control'
)
SELECT
  b.experiment_id,
  b.experiment_name,
  b.metric,
  b.variant,
  b.week,
  b.assignments,
  b.conversions,
  b.conversion_rate_pct,
  c.control_rate,
  ROUND(b.conversion_rate_pct - c.control_rate, 4) AS lift_pct
FROM base b
LEFT JOIN control c USING (experiment_id, week)
ORDER BY b.week DESC, b.experiment_id, b.variant;

-- -------------------------------------------------------
-- v_abm_funnel_by_tier
-- ABM funnel: identification → segment → personalization → conversion by tier.
-- -------------------------------------------------------
CREATE OR REPLACE VIEW v_abm_funnel_by_tier AS
SELECT
  sm.tier,
  COUNT(DISTINCT ai.domain)            AS identified_accounts,
  COUNT(DISTINCT sm.account_domain)    AS segmented_accounts,
  COUNT(DISTINCT ps.account_domain)    AS personalized_accounts,
  COUNT(DISTINCT CASE WHEN ps.converted_at IS NOT NULL THEN ps.account_domain END)
                                       AS converted_accounts,
  ROUND(
    100.0 * COUNT(DISTINCT CASE WHEN ps.converted_at IS NOT NULL THEN ps.account_domain END)
    / NULLIF(COUNT(DISTINCT ps.account_domain), 0),
    2
  )                                    AS conversion_rate_pct,
  ROUND(
    AVG(ai.intent_score),
    2
  )                                    AS avg_intent_score
FROM segment_memberships sm
LEFT JOIN account_identifications ai ON ai.domain = sm.account_domain
  AND ai.expires_at > NOW()
LEFT JOIN personalization_sessions ps ON ps.account_domain = sm.account_domain
  AND ps.created_at >= NOW() - INTERVAL '30 days'
WHERE sm.active = TRUE
GROUP BY sm.tier
ORDER BY
  CASE sm.tier
    WHEN 'tier1' THEN 1
    WHEN 'tier2' THEN 2
    WHEN 'tier3' THEN 3
    WHEN 'lal'   THEN 4
  END;

-- -------------------------------------------------------
-- v_personalization_ctr
-- Personalization CTR by variant and segment, rolling 30 days.
-- -------------------------------------------------------
CREATE OR REPLACE VIEW v_personalization_ctr AS
SELECT
  ps.variant_id,
  ps.segment,
  COUNT(*)                                                             AS impressions,
  COUNT(CASE WHEN ps.converted_at IS NOT NULL THEN 1 END)             AS conversions,
  ROUND(
    100.0 * COUNT(CASE WHEN ps.converted_at IS NOT NULL THEN 1 END)
    / NULLIF(COUNT(*), 0),
    4
  )                                                                    AS ctr_pct,
  MIN(ps.created_at)                                                   AS first_impression,
  MAX(ps.created_at)                                                   AS last_impression
FROM personalization_sessions ps
WHERE ps.created_at >= NOW() - INTERVAL '30 days'
GROUP BY ps.variant_id, ps.segment
ORDER BY ctr_pct DESC NULLS LAST;

-- -------------------------------------------------------
-- v_audience_sync_status
-- Latest sync status per tier + platform.
-- -------------------------------------------------------
CREATE OR REPLACE VIEW v_audience_sync_status AS
SELECT DISTINCT ON (tier, platform)
  tier,
  platform,
  segment_name,
  terminus_segment_id,
  domain_count,
  synced_at
FROM audience_sync_log
ORDER BY tier, platform, synced_at DESC;

COMMIT;
