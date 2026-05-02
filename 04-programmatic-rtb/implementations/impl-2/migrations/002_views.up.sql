-- 002_views.up.sql
-- Analytical views for pacing health and creative performance

-- v_pacing_health: computes expected vs actual daily spend for each line item
-- Expected spend = total_budget / total_days * elapsed_days
CREATE OR REPLACE VIEW v_pacing_health AS
WITH daily_budget AS (
    SELECT
        li.id                                                          AS line_item_id,
        li.name                                                        AS line_item_name,
        li.dsp,
        CURRENT_DATE                                                   AS date,
        COALESCE(li.budget_usd, li.budget_amount_micros / 1e6)       AS total_budget_usd,
        GREATEST(li.end_date - li.start_date + 1, 1)                 AS total_days,
        GREATEST(CURRENT_DATE - li.start_date + 1, 1)                AS elapsed_days,
        COALESCE(li.budget_usd, li.budget_amount_micros / 1e6)
            / GREATEST(li.end_date - li.start_date + 1, 1)           AS budget_daily_usd
    FROM line_items li
    WHERE li.status IN ('active', 'paused')
      AND li.start_date IS NOT NULL
      AND li.end_date IS NOT NULL
),
actual_spend AS (
    SELECT
        bd.campaign_id,
        bd.dsp,
        SUM(COALESCE(bd.spend_usd, bd.spend_local / 88.0))           AS actual_spend_usd
    FROM bids_daily bd
    WHERE bd.bid_date = CURRENT_DATE
    GROUP BY bd.campaign_id, bd.dsp
)
SELECT
    db.line_item_id,
    db.line_item_name,
    db.dsp,
    db.date,
    db.budget_daily_usd,
    COALESCE(asp.actual_spend_usd, 0)                                AS actual_spend_usd,
    db.budget_daily_usd                                               AS expected_spend_usd,
    CASE
        WHEN db.budget_daily_usd > 0
        THEN COALESCE(asp.actual_spend_usd, 0) / db.budget_daily_usd
        ELSE 0
    END                                                               AS pacing_ratio,
    CASE
        WHEN db.budget_daily_usd = 0 THEN 'no_budget'
        WHEN COALESCE(asp.actual_spend_usd, 0) / db.budget_daily_usd BETWEEN 0.85 AND 1.15 THEN 'on_pace'
        WHEN COALESCE(asp.actual_spend_usd, 0) / db.budget_daily_usd < 0.85 THEN 'under'
        ELSE 'over'
    END                                                               AS status,
    NOW()                                                             AS updated_at
FROM daily_budget db
LEFT JOIN actual_spend asp
    ON asp.campaign_id = db.line_item_id::TEXT
    AND asp.dsp = db.dsp;

-- v_creative_perf_weekly: aggregated creative performance over the last 7 days
CREATE OR REPLACE VIEW v_creative_perf_weekly AS
SELECT
    bd.campaign_id,
    bd.dsp,
    DATE_TRUNC('week', bd.bid_date)                                  AS week_start,
    SUM(bd.impressions)                                               AS impressions,
    SUM(bd.clicks)                                                    AS clicks,
    ROUND(SUM(bd.clicks)::NUMERIC / NULLIF(SUM(bd.impressions), 0) * 100, 4)
                                                                      AS ctr_pct,
    SUM(COALESCE(bd.spend_usd, bd.spend_local / 88.0))              AS spend_usd,
    ROUND(SUM(COALESCE(bd.spend_usd, bd.spend_local / 88.0))
        / NULLIF(SUM(bd.impressions), 0) * 1000, 4)                 AS eff_cpm,
    ROUND(SUM(COALESCE(bd.spend_usd, bd.spend_local / 88.0))
        / NULLIF(SUM(bd.clicks), 0), 4)                             AS cpc
FROM bids_daily bd
WHERE bd.bid_date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY bd.campaign_id, bd.dsp, DATE_TRUNC('week', bd.bid_date)
ORDER BY week_start DESC, spend_usd DESC;
