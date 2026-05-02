-- PR Media Stack — Views Migration 002
-- Run after 001_schema.sql

BEGIN;

-- ─── Daily mentions rollup ────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_mentions_daily AS
SELECT
  DATE_TRUNC('day', published_at)::DATE AS day,
  source,
  COUNT(*)                               AS total_mentions,
  COUNT(*) FILTER (WHERE sentiment_label = 'positive')  AS positive,
  COUNT(*) FILTER (WHERE sentiment_label = 'neutral')   AS neutral,
  COUNT(*) FILTER (WHERE sentiment_label = 'negative')  AS negative,
  COUNT(*) FILTER (WHERE crisis_flagged = TRUE)          AS crisis_flagged,
  SUM(reach)                             AS total_reach,
  SUM(interactions)                      AS total_interactions,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE sentiment_label = 'positive') /
    NULLIF(COUNT(*), 0), 2
  )                                      AS positive_pct,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE sentiment_label = 'negative') /
    NULLIF(COUNT(*), 0), 2
  )                                      AS negative_pct
FROM mentions
GROUP BY 1, 2
ORDER BY 1 DESC, 2;

-- ─── Pitch response rate ──────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_pitch_response_rate AS
SELECT
  DATE_TRUNC('week', created_at)::DATE AS week,
  outlet,
  COUNT(*)                             AS pitches_total,
  COUNT(*) FILTER (WHERE status = 'sent')    AS sent,
  COUNT(*) FILTER (WHERE status = 'opened')  AS opened,
  COUNT(*) FILTER (WHERE status = 'replied') AS replied,
  COUNT(*) FILTER (WHERE status = 'declined') AS declined,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE status IN ('opened','replied')) /
    NULLIF(COUNT(*) FILTER (WHERE status != 'draft'), 0), 2
  )                                    AS open_rate_pct,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE status = 'replied') /
    NULLIF(COUNT(*) FILTER (WHERE status != 'draft'), 0), 2
  )                                    AS reply_rate_pct
FROM pitches
GROUP BY 1, 2
ORDER BY 1 DESC, reply_rate_pct DESC;

-- ─── Influencer fraud score ───────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_influencer_fraud_score AS
SELECT
  i.id,
  i.username,
  i.platform,
  i.followers_count,
  i.engagement_rate,
  i.aqs_score,
  i.fake_follower_percent   AS ha_fake_pct,
  i.trendhero_fake_percent  AS th_fake_pct,
  i.trendhero_risk_level,
  -- Combined fraud risk (weighted avg of two sources)
  ROUND(
    COALESCE(i.fake_follower_percent, 0) * 0.5 +
    COALESCE(i.trendhero_fake_percent, 0) * 0.5, 2
  )                         AS combined_fake_pct,
  CASE
    WHEN COALESCE(i.fake_follower_percent, 0) > 40 OR COALESCE(i.trendhero_fake_percent, 0) > 40 THEN 'critical'
    WHEN COALESCE(i.fake_follower_percent, 0) > 25 OR COALESCE(i.trendhero_fake_percent, 0) > 25 THEN 'high'
    WHEN COALESCE(i.fake_follower_percent, 0) > 15 OR COALESCE(i.trendhero_fake_percent, 0) > 15 THEN 'medium'
    ELSE 'low'
  END                       AS risk_level,
  i.vet_passed,
  i.vetted_at,
  -- Active ERID campaigns
  COUNT(e.id)               AS active_erid_campaigns,
  -- Total reach across all campaigns
  SUM(c.budget_rub)         AS total_campaign_spend_rub
FROM influencers i
LEFT JOIN erid_registrations e ON e.influencer_id = i.id
  AND e.registration_status = 'approved'
LEFT JOIN campaigns c ON c.id = e.campaign_id
  AND c.status = 'active'
GROUP BY
  i.id, i.username, i.platform, i.followers_count, i.engagement_rate,
  i.aqs_score, i.fake_follower_percent, i.trendhero_fake_percent,
  i.trendhero_risk_level, i.vet_passed, i.vetted_at
ORDER BY combined_fake_pct DESC;

-- ─── ERID compliance rate ─────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_erid_compliance_rate AS
SELECT
  c.id AS campaign_id,
  c.name AS campaign_name,
  COUNT(e.id)                                                    AS total_registrations,
  COUNT(e.id) FILTER (WHERE e.registration_status = 'approved') AS approved,
  COUNT(e.id) FILTER (WHERE e.registration_status = 'pending')  AS pending,
  COUNT(e.id) FILTER (WHERE e.registration_status = 'rejected') AS rejected,
  COUNT(e.id) FILTER (WHERE e.post_url IS NOT NULL)             AS published_posts,
  COUNT(e.id) FILTER (WHERE e.erir_reported_at IS NOT NULL)     AS erir_reported,
  ROUND(
    100.0 * COUNT(e.id) FILTER (WHERE e.registration_status = 'approved') /
    NULLIF(COUNT(e.id), 0), 2
  )                                                              AS approval_rate_pct,
  -- Full compliance = approved + erir reported
  ROUND(
    100.0 * COUNT(e.id) FILTER (WHERE e.erir_reported_at IS NOT NULL) /
    NULLIF(COUNT(e.id) FILTER (WHERE e.post_published_at IS NOT NULL), 0), 2
  )                                                              AS erir_report_rate_pct,
  BOOL_AND(e.registration_status != 'rejected')                 AS fully_compliant
FROM campaigns c
LEFT JOIN erid_registrations e ON e.campaign_id = c.id
GROUP BY c.id, c.name
ORDER BY c.updated_at DESC;

COMMIT;
