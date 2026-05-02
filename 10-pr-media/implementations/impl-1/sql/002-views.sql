-- ═══════════════════════════════════════════════════════════════════════════
-- PR Stack impl-1 — Analytical Views
-- Used by: Grafana dashboards, workflow-3 weekly digest, health-check.sh
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── View 1: Share of Voice by source ────────────────────────────────────────
-- Which sources are mentioning the brand most? Used for SoV competitive reporting.

CREATE OR REPLACE VIEW vw_share_of_voice AS
SELECT
    DATE_TRUNC('day', created_at)   AS period_start,
    source,
    COUNT(*)                         AS mention_count,
    SUM(reach)                       AS reach_total,
    AVG(reach)                       AS avg_reach,
    COUNT(*) FILTER (WHERE sentiment = 'positive') AS positive_count,
    COUNT(*) FILTER (WHERE sentiment = 'negative') AS negative_count,
    COUNT(*) FILTER (WHERE sentiment = 'crisis')   AS crisis_count,
    ROUND(
        COUNT(*) FILTER (WHERE sentiment = 'positive') * 100.0 / NULLIF(COUNT(*), 0), 1
    )                                AS positive_pct
FROM mentions
GROUP BY DATE_TRUNC('day', created_at), source;

COMMENT ON VIEW vw_share_of_voice IS 'Daily mention volume by source. Used for Share of Voice (SoV) analysis and competitive positioning.';

-- ─── View 2: Sentiment Trend (7d rolling) ────────────────────────────────────
-- Day-by-day sentiment breakdown for trend detection and Grafana time-series.

CREATE OR REPLACE VIEW vw_sentiment_trend AS
SELECT
    DATE_TRUNC('day', created_at)   AS day,
    sentiment,
    language,
    COUNT(*)                         AS mention_count,
    SUM(reach)                       AS total_reach,
    COUNT(*) FILTER (WHERE urgency IN ('high','critical')) AS high_urgency_count,
    COUNT(*) FILTER (WHERE requires_response = TRUE) AS requires_response_count
FROM mentions
GROUP BY DATE_TRUNC('day', created_at), sentiment, language
ORDER BY day DESC;

COMMENT ON VIEW vw_sentiment_trend IS 'Daily sentiment breakdown for trend analysis. Includes language split (RU vs EN) and urgency flags.';

-- ─── View 3: ERID Compliance Dashboard ───────────────────────────────────────
-- Per-campaign ERID status. MUST show 100% compliance. Any gap = legal risk.

CREATE OR REPLACE VIEW vw_erid_compliance AS
SELECT
    c.campaign_id,
    c.advertiser_name,
    c.influencer_handle,
    c.platform,
    c.product_name,
    c.campaign_budget_rub,
    c.campaign_start_date,
    c.campaign_end_date,
    c.status,
    c.published_at,
    -- ERID status
    CASE
        WHEN c.erid_token IS NOT NULL THEN 'compliant'
        WHEN c.status IN ('published','completed') AND c.erid_token IS NULL THEN 'VIOLATION'
        WHEN c.status = 'pending_erid' THEN 'pending'
        ELSE 'not_applicable'
    END                              AS erid_status,
    c.erid_token,
    e.ord_platform,
    e.registered_at                  AS erid_registered_at,
    e.disclosure_text,
    -- ЕРИР reporting
    c.erir_due_date,
    c.erir_filed_at,
    CASE
        WHEN c.erir_filed_at IS NOT NULL THEN 'filed'
        WHEN c.erir_due_date < NOW() THEN 'OVERDUE'
        WHEN c.erir_due_date < NOW() + INTERVAL '5 days' THEN 'due_soon'
        WHEN c.erir_due_date IS NOT NULL THEN 'pending'
        ELSE 'no_due_date'
    END                              AS erir_status,
    -- Fine exposure estimate
    CASE
        WHEN c.status IN ('published','completed') AND c.erid_token IS NULL
        THEN 100000  -- Minimum fine per ФЗ-38 (₽)
        ELSE 0
    END                              AS fine_exposure_rub
FROM campaigns c
LEFT JOIN erid_tokens e ON e.campaign_id = c.campaign_id;

COMMENT ON VIEW vw_erid_compliance IS 'ERID compliance status per campaign. VIOLATION status = ₽100K–500K fine exposure. Must be 100% compliant. ЕРИР reports due within 30 days of campaign end.';

-- ─── View 4: Weekly PR KPI Summary ───────────────────────────────────────────
-- Aggregated weekly KPIs for the Monday digest.

CREATE OR REPLACE VIEW vw_weekly_pr_kpis AS
WITH weeks AS (
    SELECT
        DATE_TRUNC('week', generate_series(
            DATE_TRUNC('week', NOW()) - INTERVAL '12 weeks',
            DATE_TRUNC('week', NOW()),
            '1 week'::interval
        )) AS week_start
),
mention_kpis AS (
    SELECT
        DATE_TRUNC('week', created_at) AS week_start,
        COUNT(*)                       AS total_mentions,
        COUNT(*) FILTER (WHERE sentiment = 'positive') AS positive_mentions,
        COUNT(*) FILTER (WHERE sentiment = 'negative') AS negative_mentions,
        COUNT(*) FILTER (WHERE sentiment = 'crisis')   AS crisis_mentions,
        SUM(reach)                     AS total_reach,
        ROUND(COUNT(*) FILTER (WHERE sentiment = 'positive') * 100.0 / NULLIF(COUNT(*), 0), 1) AS positive_pct,
        COUNT(DISTINCT source)         AS unique_sources,
        COUNT(*) FILTER (WHERE requires_response = TRUE) AS response_required_count
    FROM mentions
    GROUP BY DATE_TRUNC('week', created_at)
),
pitch_kpis AS (
    SELECT
        DATE_TRUNC('week', created_at) AS week_start,
        COUNT(*)                       AS pitches_sent,
        COUNT(*) FILTER (WHERE status = 'opened') AS pitches_opened,
        COUNT(*) FILTER (WHERE status = 'replied') AS pitches_replied,
        COUNT(*) FILTER (WHERE status = 'placed') AS placements,
        ROUND(COUNT(*) FILTER (WHERE status = 'placed') * 100.0 / NULLIF(COUNT(*), 0), 1) AS placement_rate_pct
    FROM pitches
    GROUP BY DATE_TRUNC('week', created_at)
),
campaign_kpis AS (
    SELECT
        DATE_TRUNC('week', created_at) AS week_start,
        COUNT(*)                       AS campaigns_launched,
        COUNT(*) FILTER (WHERE erid_token IS NOT NULL) AS campaigns_erid_compliant,
        ROUND(COUNT(*) FILTER (WHERE erid_token IS NOT NULL) * 100.0 / NULLIF(COUNT(*), 0), 1) AS erid_compliance_rate,
        SUM(campaign_budget_rub)       AS total_influencer_spend_rub,
        SUM(reach_actual)              AS total_influencer_reach
    FROM campaigns
    GROUP BY DATE_TRUNC('week', created_at)
)
SELECT
    w.week_start,
    w.week_start + INTERVAL '6 days' AS week_end,
    COALESCE(m.total_mentions, 0)          AS total_mentions,
    COALESCE(m.positive_mentions, 0)       AS positive_mentions,
    COALESCE(m.negative_mentions, 0)       AS negative_mentions,
    COALESCE(m.crisis_mentions, 0)         AS crisis_mentions,
    COALESCE(m.positive_pct, 0)            AS positive_pct,
    COALESCE(m.total_reach, 0)             AS mention_total_reach,
    COALESCE(m.unique_sources, 0)          AS unique_sources,
    COALESCE(p.pitches_sent, 0)            AS pitches_sent,
    COALESCE(p.placements, 0)              AS placements,
    COALESCE(p.placement_rate_pct, 0)      AS placement_rate_pct,
    COALESCE(c.campaigns_launched, 0)      AS campaigns_launched,
    COALESCE(c.erid_compliance_rate, 100)  AS erid_compliance_rate,
    COALESCE(c.total_influencer_spend_rub, 0) AS influencer_spend_rub,
    COALESCE(c.total_influencer_reach, 0)  AS influencer_reach
FROM weeks w
LEFT JOIN mention_kpis m ON m.week_start = w.week_start
LEFT JOIN pitch_kpis p ON p.week_start = w.week_start
LEFT JOIN campaign_kpis c ON c.week_start = w.week_start
ORDER BY w.week_start DESC;

COMMENT ON VIEW vw_weekly_pr_kpis IS 'Weekly PR KPI rollup: mentions, sentiment, pitches, placements, ERID compliance. Used by workflow-3 and Grafana dashboards. Last 12 weeks.';

-- ─── View 5: Influencer ROI ───────────────────────────────────────────────────

CREATE OR REPLACE VIEW vw_influencer_roi AS
SELECT
    i.handle,
    i.display_name,
    i.platform,
    i.follower_count,
    i.engagement_rate,
    i.verified_audience,
    COUNT(c.id)                      AS total_campaigns,
    SUM(c.campaign_budget_rub)       AS total_spend_rub,
    SUM(c.reach_actual)              AS total_reach,
    AVG(c.reach_actual)              AS avg_reach_per_post,
    CASE
        WHEN SUM(c.campaign_budget_rub) > 0
        THEN ROUND(SUM(c.reach_actual) / NULLIF(SUM(c.campaign_budget_rub), 0), 2)
        ELSE 0
    END                              AS reach_per_rub,
    COUNT(c.id) FILTER (WHERE c.erid_token IS NOT NULL) AS compliant_campaigns,
    COUNT(c.id) FILTER (WHERE c.erid_token IS NULL AND c.status = 'published') AS non_compliant_campaigns,
    MAX(c.published_at)              AS last_campaign_at
FROM influencers i
LEFT JOIN campaigns c ON c.influencer_handle = i.handle
GROUP BY i.id, i.handle, i.display_name, i.platform, i.follower_count,
         i.engagement_rate, i.verified_audience;

COMMENT ON VIEW vw_influencer_roi IS 'Creator ROI analysis: spend, reach, reach-per-ruble, ERID compliance rate. Used for campaign performance reporting and budget allocation.';

-- ─── View 6: Active Crisis Monitoring ────────────────────────────────────────

CREATE OR REPLACE VIEW vw_active_crises AS
SELECT
    id,
    mention_text,
    mention_url,
    source,
    author,
    reach,
    urgency,
    topic,
    language,
    suggested_response_type,
    crm_ticket_id,
    classified_at,
    created_at,
    EXTRACT(EPOCH FROM (NOW() - created_at)) / 60 AS minutes_since_detection
FROM mentions
WHERE
    (sentiment = 'crisis' OR urgency = 'critical')
    AND created_at >= NOW() - INTERVAL '7 days'
ORDER BY
    CASE urgency WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
    reach DESC;

COMMENT ON VIEW vw_active_crises IS 'Active crisis mentions from the last 7 days. Sorted by urgency and reach. Used for crisis dashboard and on-call notifications.';

-- ─── View 7: Pitch Pipeline (funnel) ─────────────────────────────────────────

CREATE OR REPLACE VIEW vw_pitch_funnel AS
SELECT
    DATE_TRUNC('week', created_at) AS week,
    COUNT(*) FILTER (WHERE status != 'drafted') AS total_sent,
    COUNT(*) FILTER (WHERE status IN ('opened','replied','placed')) AS total_opened,
    COUNT(*) FILTER (WHERE status IN ('replied','placed')) AS total_replied,
    COUNT(*) FILTER (WHERE status = 'placed') AS total_placed,
    ROUND(COUNT(*) FILTER (WHERE status IN ('opened','replied','placed')) * 100.0 /
          NULLIF(COUNT(*) FILTER (WHERE status != 'drafted'), 0), 1) AS open_rate_pct,
    ROUND(COUNT(*) FILTER (WHERE status IN ('replied','placed')) * 100.0 /
          NULLIF(COUNT(*) FILTER (WHERE status != 'drafted'), 0), 1) AS reply_rate_pct,
    ROUND(COUNT(*) FILTER (WHERE status = 'placed') * 100.0 /
          NULLIF(COUNT(*) FILTER (WHERE status != 'drafted'), 0), 1) AS placement_rate_pct,
    ROUND(AVG(relevance_score), 2) AS avg_relevance_score,
    SUM(placement_reach) AS total_earned_reach
FROM pitches
GROUP BY DATE_TRUNC('week', created_at)
ORDER BY week DESC;

COMMENT ON VIEW vw_pitch_funnel IS 'Weekly pitch funnel: sent → opened → replied → placed. Target: open rate >15%, placement rate >5% for B2B tech PR.';
