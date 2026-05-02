-- =============================================================================
-- Programmatic RTB — impl-1 Analytics Views
-- Blueprint: V12 Performance-Programmatic Hybrid
-- =============================================================================
-- ClickHouse materialized views + PostgreSQL views for:
--   1. CPM distribution by DSP and placement
--   2. Placement quality scoring (CPM efficiency + viewability + CTR)
--   3. Cross-DSP deduplication / overlap analysis
--   4. Identity coverage by DSP (UID 2.0, RampID, cookie)
--   5. Daily attribution rollup (Rockerbox MTA)
-- =============================================================================

-- =============================================================================
-- ClickHouse Views
-- Apply via: clickhouse-client --multiquery < 002-views.sql
-- =============================================================================

-- ─── 1. CPM Distribution by DSP ──────────────────────────────────────────────
-- Buckets CPM into deciles for outlier detection + guardrail baseline calibration

CREATE OR REPLACE VIEW rtb.v_cpm_distribution AS
SELECT
    date,
    dsp,
    campaign_id,
    placement_id,
    cpm,
    impressions,
    spend_usd,
    -- Rolling 7-day avg CPM per placement
    avg(cpm) OVER (
        PARTITION BY dsp, campaign_id, placement_id
        ORDER BY date
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS cpm_7d_avg,
    -- Rolling 30-day baseline for spike detection
    avg(cpm) OVER (
        PARTITION BY dsp, campaign_id, placement_id
        ORDER BY date
        ROWS BETWEEN 29 PRECEDING AND CURRENT ROW
    ) AS cpm_30d_baseline,
    -- Spike ratio
    if(
        avg(cpm) OVER (
            PARTITION BY dsp, campaign_id, placement_id
            ORDER BY date
            ROWS BETWEEN 29 PRECEDING AND 1 PRECEDING
        ) > 0,
        cpm / avg(cpm) OVER (
            PARTITION BY dsp, campaign_id, placement_id
            ORDER BY date
            ROWS BETWEEN 29 PRECEDING AND 1 PRECEDING
        ),
        1.0
    ) AS cpm_spike_ratio,
    -- CPM percentile bucket (1=cheap, 10=expensive)
    ntile(10) OVER (PARTITION BY dsp, date ORDER BY cpm) AS cpm_decile
FROM rtb.impressions
WHERE impressions > 0;

-- ─── 2. Placement Quality Score ───────────────────────────────────────────────
-- Composite score: 0–100 based on viewability, CTR, CPM efficiency, conversion rate

CREATE OR REPLACE VIEW rtb.v_placement_quality AS
SELECT
    date,
    dsp,
    campaign_id,
    placement_id,
    impressions,
    clicks,
    conversions,
    spend_usd,
    cpm,
    ctr,
    viewability_rate,
    if(clicks > 0, conversions / clicks, 0) AS conversion_rate,
    if(spend_usd > 0 AND conversions > 0, spend_usd / conversions, 0) AS cost_per_conversion,
    -- Quality score: weighted composite
    -- Viewability weight 30%, CTR weight 30%, Conversion rate weight 40%
    round(
        (viewability_rate * 30) +
        (least(ctr * 1000, 30)) +  -- CTR capped at 3% = 30 pts
        (least(if(clicks > 0, conversions / clicks, 0) * 400, 40)),  -- CVR capped at 10% = 40 pts
        1
    ) AS quality_score,
    -- Quality tier
    multiIf(
        (viewability_rate * 30 + least(ctr * 1000, 30) + least(if(clicks > 0, conversions / clicks, 0) * 400, 40)) >= 70, 'premium',
        (viewability_rate * 30 + least(ctr * 1000, 30) + least(if(clicks > 0, conversions / clicks, 0) * 400, 40)) >= 40, 'standard',
        'low'
    ) AS quality_tier
FROM rtb.impressions
WHERE impressions >= 100;  -- minimum volume for meaningful scoring

-- ─── 3. Cross-DSP Deduplication (Impression Overlap) ─────────────────────────
-- Identifies days where the same campaign ran on multiple DSPs
-- Used to estimate audience overlap and total reach deduplication

CREATE OR REPLACE VIEW rtb.v_cross_dsp_overlap AS
SELECT
    a.date,
    a.campaign_id,
    a.dsp AS dsp_a,
    b.dsp AS dsp_b,
    a.impressions AS impressions_a,
    b.impressions AS impressions_b,
    -- Combined reach (assuming 30% overlap at mid-market — TODO: calibrate with identity data)
    round((a.impressions + b.impressions) * 0.7) AS estimated_deduped_reach,
    a.spend_usd + b.spend_usd AS total_spend_usd,
    -- CPM on deduplicated basis
    if(
        round((a.impressions + b.impressions) * 0.7) > 0,
        (a.spend_usd + b.spend_usd) / round((a.impressions + b.impressions) * 0.7) * 1000,
        0
    ) AS effective_cpm
FROM (
    SELECT date, campaign_id, dsp, sum(impressions) AS impressions, sum(spend_usd) AS spend_usd
    FROM rtb.impressions
    GROUP BY date, campaign_id, dsp
) AS a
JOIN (
    SELECT date, campaign_id, dsp, sum(impressions) AS impressions, sum(spend_usd) AS spend_usd
    FROM rtb.impressions
    GROUP BY date, campaign_id, dsp
) AS b
ON a.date = b.date AND a.campaign_id = b.campaign_id AND a.dsp < b.dsp;

-- ─── 4. Identity Coverage Report ──────────────────────────────────────────────
-- Tracks UID 2.0, RampID, and cookie coverage rate across bid requests
-- Critical metric: aim for >40% UID 2.0 coverage in US/EU markets

CREATE OR REPLACE VIEW rtb.v_identity_coverage AS
SELECT
    toDate(received_at) AS date,
    country,
    count() AS total_bid_requests,
    countIf(has_uid2 = 1) AS uid2_count,
    countIf(has_rampid = 1) AS rampid_count,
    countIf(has_cookie = 1) AS cookie_count,
    countIf(topics_count > 0) AS topics_api_count,
    countIf(has_uid2 = 0 AND has_rampid = 0 AND has_cookie = 0) AS anonymous_count,
    -- Coverage rates
    round(countIf(has_uid2 = 1) / count() * 100, 1) AS uid2_pct,
    round(countIf(has_rampid = 1) / count() * 100, 1) AS rampid_pct,
    round(countIf(has_cookie = 1) / count() * 100, 1) AS cookie_pct,
    round(countIf(topics_count > 0) / count() * 100, 1) AS topics_pct,
    round(countIf(has_uid2 = 0 AND has_rampid = 0 AND has_cookie = 0) / count() * 100, 1) AS anonymous_pct,
    -- Cookieless coverage (UID2 + RampID + Topics — the post-cookie addressable universe)
    round(
        countIf(has_uid2 = 1 OR has_rampid = 1 OR topics_count > 0) / count() * 100,
        1
    ) AS post_cookie_addressable_pct
FROM rtb.bid_requests
GROUP BY date, country
ORDER BY date DESC, total_bid_requests DESC;

-- ─── 5. Attribution Summary (Daily, by Channel) ───────────────────────────────
-- Combines Rockerbox MTA with impression data for unified reporting in Looker Studio

CREATE OR REPLACE VIEW rtb.v_attribution_summary AS
SELECT
    c.date,
    c.channel,
    c.utm_source,
    c.utm_medium,
    c.utm_campaign,
    -- Attribution models
    round(c.conversions_linear, 2) AS conversions_linear,
    round(c.conversions_last_touch, 2) AS conversions_last_touch,
    round(c.conversions_u_shape, 2) AS conversions_u_shape,
    round(c.revenue_linear, 2) AS revenue_linear,
    c.spend_usd,
    round(c.roas_linear, 2) AS roas_linear,
    -- Impression context from rtb.impressions (optional join)
    coalesce(i.total_impressions, 0) AS impressions,
    coalesce(i.total_clicks, 0) AS clicks,
    -- Derived metrics
    if(c.spend_usd > 0 AND c.conversions_linear > 0,
        c.spend_usd / c.conversions_linear, 0) AS cost_per_conversion_linear,
    if(c.spend_usd > 0 AND c.conversions_last_touch > 0,
        c.spend_usd / c.conversions_last_touch, 0) AS cost_per_conversion_last_touch
FROM rtb.conversions AS c
LEFT JOIN (
    SELECT
        date,
        utm_source,
        utm_campaign,
        sum(impressions) AS total_impressions,
        sum(clicks) AS total_clicks
    FROM rtb.impressions
    GROUP BY date, dsp AS utm_source, campaign_id AS utm_campaign
) AS i ON c.date = i.date AND c.utm_source = i.utm_source AND c.utm_campaign = i.utm_campaign
ORDER BY c.date DESC, c.spend_usd DESC;

-- =============================================================================
-- PostgreSQL Views (operational + alerting)
-- Apply via: psql -d rtb -f 002-views.sql
-- =============================================================================

-- ─── 6. Open CPM Spike Alerts ────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_open_alerts AS
SELECT
    a.id,
    a.alert_type,
    a.dsp,
    c.name AS campaign_name,
    a.placement_id,
    a.current_cpm,
    a.baseline_cpm,
    round(a.ratio::numeric, 2) AS spike_ratio,
    a.impressions,
    a.severity,
    a.status,
    a.created_at,
    EXTRACT(EPOCH FROM (NOW() - a.created_at)) / 60 AS age_minutes
FROM alerts a
LEFT JOIN campaigns c ON a.campaign_id = c.id
WHERE a.status IN ('open', 'paused')
ORDER BY a.severity DESC, a.created_at DESC;

-- ─── 7. Audience Sync Health ─────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_audience_sync_health AS
SELECT
    audience_name,
    COUNT(*) AS total_users,
    COUNT(*) FILTER (WHERE synced_dv360 = TRUE) AS synced_dv360,
    COUNT(*) FILTER (WHERE synced_mytarget = TRUE) AS synced_mytarget,
    COUNT(*) FILTER (WHERE synced_dv360 = FALSE OR synced_mytarget = FALSE) AS pending_sync,
    MAX(synced_at) AS last_sync_at,
    COUNT(*) FILTER (WHERE error IS NOT NULL) AS error_count,
    ROUND(100.0 * COUNT(*) FILTER (WHERE synced_dv360 = TRUE) / NULLIF(COUNT(*), 0), 1) AS dv360_sync_pct,
    ROUND(100.0 * COUNT(*) FILTER (WHERE synced_mytarget = TRUE) / NULLIF(COUNT(*), 0), 1) AS mytarget_sync_pct
FROM audience_sync_queue
GROUP BY audience_name
ORDER BY total_users DESC;

-- ─── 8. Campaign Budget Pacing ────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_campaign_budget_pacing AS
SELECT
    c.id,
    c.campaign_key,
    c.name,
    c.dsp,
    c.status,
    c.budget_usd,
    c.daily_budget_usd,
    c.start_date,
    c.end_date,
    CASE
        WHEN c.start_date IS NOT NULL AND c.end_date IS NOT NULL AND c.end_date > c.start_date THEN
            ROUND(
                100.0 * (CURRENT_DATE - c.start_date) /
                NULLIF((c.end_date - c.start_date), 0),
                1
            )
        ELSE NULL
    END AS flight_pct_elapsed,
    -- TODO: join with ClickHouse spend data via foreign data wrapper or materialized table
    -- For now, spend tracking is done via Looker Studio connecting directly to ClickHouse
    c.created_at
FROM campaigns c
WHERE c.status = 'active'
ORDER BY c.start_date DESC;

-- ─── 9. Placement Performance Tier Summary ───────────────────────────────────
-- Aggregates alert history per placement for risk scoring

CREATE OR REPLACE VIEW v_placement_risk_summary AS
SELECT
    p.id,
    p.campaign_id,
    p.name,
    p.external_id,
    p.dsp,
    p.status,
    p.placement_type,
    p.targeting_type,
    -- Alert history
    COUNT(a.id) AS total_alerts,
    COUNT(a.id) FILTER (WHERE a.status = 'open') AS open_alerts,
    COUNT(a.id) FILTER (WHERE a.severity = 'critical') AS critical_alerts,
    MAX(a.created_at) AS last_alert_at,
    -- Risk tier
    CASE
        WHEN COUNT(a.id) FILTER (WHERE a.severity = 'critical') > 0 THEN 'critical'
        WHEN COUNT(a.id) FILTER (WHERE a.status = 'open') > 0 THEN 'at_risk'
        WHEN COUNT(a.id) > 2 THEN 'watch'
        ELSE 'clean'
    END AS risk_tier
FROM placements p
LEFT JOIN alerts a ON a.placement_id = p.external_id
    AND a.created_at > NOW() - INTERVAL '30 days'
GROUP BY p.id, p.campaign_id, p.name, p.external_id, p.dsp, p.status, p.placement_type, p.targeting_type
ORDER BY open_alerts DESC, critical_alerts DESC;
