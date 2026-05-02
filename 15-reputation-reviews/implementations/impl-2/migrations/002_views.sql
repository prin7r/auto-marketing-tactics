-- Migration 002: Analytics views

BEGIN;

-- ─────────────────────────────────────────────
-- Daily location score (avg rating + sentiment)
-- ─────────────────────────────────────────────
CREATE OR REPLACE VIEW v_location_score_daily AS
SELECT
    l.id                                        AS location_id,
    l.name                                      AS location_name,
    date_trunc('day', r.published_at)::date     AS day,
    r.platform,
    COUNT(*)                                    AS review_count,
    ROUND(AVG(r.rating)::numeric, 2)            AS avg_rating,
    ROUND(AVG(r.sentiment_score)::numeric, 4)   AS avg_sentiment,
    COUNT(*) FILTER (WHERE r.rating <= 2)       AS negative_review_count,
    COUNT(*) FILTER (WHERE r.rating >= 4)       AS positive_review_count,
    COUNT(*) FILTER (WHERE r.has_platform_reply) AS replied_count
FROM reviews r
JOIN locations l ON l.id = r.location_id
GROUP BY l.id, l.name, date_trunc('day', r.published_at), r.platform;

-- ─────────────────────────────────────────────
-- Reply SLA tracking (target: <4h for negative, <24h for positive)
-- ─────────────────────────────────────────────
CREATE OR REPLACE VIEW v_reply_sla AS
SELECT
    r.id                                                          AS review_id,
    r.location_id,
    l.name                                                        AS location_name,
    r.platform,
    r.rating,
    r.sentiment_label,
    r.published_at,
    rp.created_at                                                 AS draft_created_at,
    rp.published_at                                               AS reply_published_at,
    EXTRACT(EPOCH FROM (rp.published_at - r.published_at)) / 3600 AS reply_hours,
    CASE
        WHEN r.rating <= 2 AND EXTRACT(EPOCH FROM (rp.published_at - r.published_at)) / 3600 <= 4  THEN 'met'
        WHEN r.rating <= 2 AND EXTRACT(EPOCH FROM (rp.published_at - r.published_at)) / 3600 > 4   THEN 'breached'
        WHEN r.rating >= 4 AND EXTRACT(EPOCH FROM (rp.published_at - r.published_at)) / 3600 <= 24 THEN 'met'
        WHEN r.rating >= 4 AND EXTRACT(EPOCH FROM (rp.published_at - r.published_at)) / 3600 > 24  THEN 'breached'
        ELSE 'in_progress'
    END                                                           AS sla_status,
    rp.status                                                     AS reply_status
FROM reviews r
JOIN locations l ON l.id = r.location_id
LEFT JOIN replies rp ON rp.review_id = r.id
   AND rp.status = 'published';

-- ─────────────────────────────────────────────
-- NPS estimate (derived from star ratings)
-- Formula: NPS ≈ % promoters (5★) - % detractors (1-3★)
-- ─────────────────────────────────────────────
CREATE OR REPLACE VIEW v_nps_estimate AS
SELECT
    l.id                                                          AS location_id,
    l.name                                                        AS location_name,
    date_trunc('month', r.published_at)::date                     AS month,
    COUNT(*)                                                      AS total_reviews,
    COUNT(*) FILTER (WHERE r.rating = 5)                          AS promoters,
    COUNT(*) FILTER (WHERE r.rating <= 3)                         AS detractors,
    COUNT(*) FILTER (WHERE r.rating = 4)                          AS passives,
    ROUND(
        (COUNT(*) FILTER (WHERE r.rating = 5)::numeric / NULLIF(COUNT(*), 0) * 100)
        - (COUNT(*) FILTER (WHERE r.rating <= 3)::numeric / NULLIF(COUNT(*), 0) * 100),
        1
    )                                                             AS nps_estimate,
    ROUND(AVG(r.rating)::numeric, 2)                              AS avg_rating,
    ROUND(AVG(r.sentiment_score)::numeric, 4)                     AS avg_sentiment
FROM reviews r
JOIN locations l ON l.id = r.location_id
GROUP BY l.id, l.name, date_trunc('month', r.published_at);

COMMIT;
