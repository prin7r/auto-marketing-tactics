-- ============================================================
-- 002-views.sql — Analytics Views for TL Repurpose Engine
-- PostgreSQL 16
-- Applied after 001-schema.sql
-- ============================================================

-- ─── View: content_roi_by_platform ───────────────────────────────────────────
-- Content ROI grouped by platform: distributions, engagement totals, avg per post

CREATE OR REPLACE VIEW content_roi_by_platform AS
SELECT
  d.platform,
  COUNT(DISTINCT d.content_piece_id)          AS pieces_distributed,
  COUNT(d.id)                                  AS total_distributions,
  SUM(d.impressions)                           AS total_impressions,
  SUM(d.engagements)                           AS total_engagements,
  SUM(d.clicks)                                AS total_clicks,
  ROUND(AVG(d.impressions) FILTER (WHERE d.impressions IS NOT NULL), 0)    AS avg_impressions_per_post,
  ROUND(AVG(d.engagements) FILTER (WHERE d.engagements IS NOT NULL), 2)    AS avg_engagements_per_post,
  ROUND(
    100.0 * SUM(d.engagements)::NUMERIC /
    NULLIF(SUM(d.impressions), 0), 2
  )                                            AS engagement_rate_pct,
  ROUND(
    100.0 * SUM(d.clicks)::NUMERIC /
    NULLIF(SUM(d.impressions), 0), 2
  )                                            AS ctr_pct,
  SUM(d.reshare_count)                         AS total_reshares,
  MAX(d.published_at)                          AS last_published_at
FROM distributions d
WHERE d.status = 'published'
GROUP BY d.platform
ORDER BY total_impressions DESC NULLS LAST;

-- ─── View: repurposing_lineage ────────────────────────────────────────────────
-- For each anchor content piece: how many derivatives and how they performed

CREATE OR REPLACE VIEW repurposing_lineage AS
SELECT
  cp.id                                        AS content_id,
  cp.external_id,
  cp.title,
  cp.content_type,
  cp.market,
  cp.ghost_url,
  cp.published_at,
  cp.is_evergreen,
  cp.engagement_score,
  cp.reshare_count,
  COUNT(d.id)                                  AS distribution_count,
  COUNT(d.id) FILTER (WHERE d.status = 'published')   AS published_count,
  COUNT(d.id) FILTER (WHERE d.status = 'failed')      AS failed_count,
  COUNT(d.id) FILTER (WHERE d.status = 'manual_pending') AS manual_pending_count,
  COALESCE(SUM(d.impressions), 0)              AS total_impressions,
  COALESCE(SUM(d.engagements), 0)              AS total_engagements,
  COALESCE(SUM(d.clicks), 0)                  AS total_clicks,
  ARRAY_AGG(DISTINCT d.platform ORDER BY d.platform) FILTER (WHERE d.status='published')
                                               AS published_platforms,
  MIN(d.published_at)                          AS first_distribution_at,
  MAX(d.published_at)                          AS last_distribution_at
FROM content_pieces cp
LEFT JOIN distributions d ON d.content_piece_id = cp.id
GROUP BY
  cp.id, cp.external_id, cp.title, cp.content_type, cp.market,
  cp.ghost_url, cp.published_at, cp.is_evergreen, cp.engagement_score, cp.reshare_count
ORDER BY cp.published_at DESC NULLS LAST;

-- ─── View: webinar_conversion ─────────────────────────────────────────────────
-- Per-webinar: registration → attendance → nurture conversion funnel

CREATE OR REPLACE VIEW webinar_conversion AS
SELECT
  wr.webinar_id,
  w.topic                                       AS webinar_topic,
  w.start_time                                  AS webinar_start,
  w.market,
  COUNT(wr.id)                                  AS total_registrants,
  COUNT(wr.id) FILTER (WHERE wr.is_ru)          AS ru_registrants,
  COUNT(wr.id) FILTER (WHERE NOT wr.is_ru)      AS global_registrants,
  COUNT(wr.id) FILTER (WHERE wr.attended = TRUE)  AS attended_count,
  COUNT(wr.id) FILTER (WHERE wr.attended = FALSE OR wr.attended IS NULL) AS noshow_count,
  ROUND(
    100.0 * COUNT(wr.id) FILTER (WHERE wr.attended = TRUE)::NUMERIC /
    NULLIF(COUNT(wr.id), 0), 1
  )                                             AS attendance_rate_pct,
  ROUND(AVG(wr.attendance_duration_sec) FILTER (WHERE wr.attended = TRUE) / 60.0, 1)
                                                AS avg_attendance_min,
  COUNT(wr.id) FILTER (WHERE wr.confirmation_sent)   AS confirmations_sent,
  COUNT(wr.id) FILTER (WHERE wr.reminder_24h_sent)   AS reminders_24h_sent,
  COUNT(wr.id) FILTER (WHERE wr.reminder_1h_sent)    AS reminders_1h_sent,
  COUNT(wr.id) FILTER (WHERE wr.replay_sent)         AS replays_sent,
  COUNT(wr.id) FILTER (WHERE wr.telegram_opt_in)     AS telegram_optins
FROM webinar_registrants wr
LEFT JOIN webinars w ON w.zoom_webinar_id = wr.webinar_id
GROUP BY wr.webinar_id, w.topic, w.start_time, w.market
ORDER BY w.start_time DESC NULLS LAST;

-- ─── View: evergreen_performance ─────────────────────────────────────────────
-- Evergreen posts sorted by reshare ROI — helps decide what to republish next

CREATE OR REPLACE VIEW evergreen_performance AS
SELECT
  cp.id,
  cp.title,
  cp.ghost_url,
  cp.market,
  cp.published_at,
  cp.engagement_score,
  cp.reshare_count,
  MAX(d.last_reshared_at)                      AS last_reshared_at,
  EXTRACT(DAY FROM (NOW() - MAX(d.last_reshared_at)))::INTEGER
                                               AS days_since_last_reshare,
  COALESCE(SUM(d.impressions), 0)              AS total_impressions_all_time,
  COALESCE(SUM(d.engagements), 0)              AS total_engagements_all_time,
  -- Evergreen score: engagement_score × (1 + reshares × 0.1) → favors high performers
  ROUND(
    cp.engagement_score * (1 + cp.reshare_count * 0.1), 2
  )                                            AS evergreen_score
FROM content_pieces cp
LEFT JOIN distributions d ON d.content_piece_id = cp.id
WHERE cp.is_evergreen = TRUE AND cp.status = 'published'
GROUP BY cp.id, cp.title, cp.ghost_url, cp.market, cp.published_at, cp.engagement_score, cp.reshare_count
HAVING
  MAX(d.last_reshared_at) IS NULL
  OR MAX(d.last_reshared_at) < NOW() - INTERVAL '90 days'
ORDER BY evergreen_score DESC NULLS LAST;

-- ─── View: weekly_content_velocity ───────────────────────────────────────────
-- Weekly publishing cadence dashboard

CREATE OR REPLACE VIEW weekly_content_velocity AS
SELECT
  DATE_TRUNC('week', cp.published_at)          AS week_start,
  COUNT(cp.id)                                 AS pieces_published,
  COUNT(cp.id) FILTER (WHERE cp.market = 'ru')       AS ru_pieces,
  COUNT(cp.id) FILTER (WHERE cp.market = 'global')   AS global_pieces,
  COUNT(cp.id) FILTER (WHERE cp.market = 'both')     AS bilingual_pieces,
  COUNT(d.id) FILTER (WHERE d.status = 'published')  AS total_distributions,
  ROUND(
    COUNT(d.id) FILTER (WHERE d.status = 'published')::NUMERIC /
    NULLIF(COUNT(DISTINCT cp.id), 0), 1
  )                                            AS avg_platforms_per_piece,
  COALESCE(SUM(d.impressions), 0)              AS total_impressions,
  COALESCE(SUM(d.engagements), 0)              AS total_engagements
FROM content_pieces cp
LEFT JOIN distributions d ON d.content_piece_id = cp.id AND d.status = 'published'
WHERE cp.status = 'published'
  AND cp.published_at >= NOW() - INTERVAL '12 weeks'
GROUP BY DATE_TRUNC('week', cp.published_at)
ORDER BY week_start DESC;

-- ─── View: platform_distribution_health ──────────────────────────────────────
-- Per-platform failure rate + last success

CREATE OR REPLACE VIEW platform_distribution_health AS
SELECT
  platform,
  COUNT(*) FILTER (WHERE status = 'published')    AS successful,
  COUNT(*) FILTER (WHERE status = 'failed')       AS failed,
  COUNT(*) FILTER (WHERE status = 'manual_pending') AS manual_pending,
  COUNT(*) FILTER (WHERE status = 'queued')       AS queued,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE status = 'failed')::NUMERIC /
    NULLIF(COUNT(*), 0), 1
  )                                              AS failure_rate_pct,
  MAX(published_at) FILTER (WHERE status = 'published') AS last_success_at,
  EXTRACT(HOURS FROM (NOW() - MAX(published_at) FILTER (WHERE status = 'published')))::INTEGER
                                                 AS hours_since_last_success
FROM distributions
GROUP BY platform
ORDER BY failure_rate_pct DESC NULLS LAST;

-- ─── Refresh hint (for scheduled refresh in n8n) ─────────────────────────────
-- Views are not materialized by default. To materialize for Grafana performance:
-- COMMENT ON VIEW content_roi_by_platform IS 'refresh: daily via n8n analytics workflow';
-- Consider: CREATE MATERIALIZED VIEW content_roi_by_platform_mat AS SELECT * FROM content_roi_by_platform;
-- And refresh with: REFRESH MATERIALIZED VIEW CONCURRENTLY content_roi_by_platform_mat;
