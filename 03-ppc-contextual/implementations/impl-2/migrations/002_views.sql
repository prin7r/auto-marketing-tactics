-- PPC Contextual impl-2 — Reporting Views
-- Depends on: 001_schema.sql

-- ─── v_unified_perf ────────────────────────────────────────────────────────
-- Unified performance view across all platforms.
-- All monetary values in micros (cost_micros, conversion_value_micros).
-- cpa and roas are pre-computed for convenience but also available via aggregation.

CREATE OR REPLACE VIEW v_unified_perf AS
SELECT
    pd.id,
    pd.date,
    pd.platform,
    pd.campaign_id,
    c.name                              AS campaign_name,
    c.external_id                       AS campaign_external_id,
    pd.keyword_id,
    k.text                              AS keyword_text,
    pd.impressions,
    pd.clicks,
    pd.cost_micros,
    pd.conversions,
    pd.conversion_value_micros,
    pd.cpa,
    pd.roas,
    -- Derived: CTR as percentage
    CASE
        WHEN pd.impressions > 0
        THEN ROUND((pd.clicks::NUMERIC / pd.impressions) * 100, 4)
        ELSE 0
    END                                 AS ctr_pct,
    -- Derived: average CPC in micros
    CASE
        WHEN pd.clicks > 0
        THEN pd.cost_micros / pd.clicks
        ELSE 0
    END                                 AS avg_cpc_micros,
    -- Convenience: cost in RUB (assuming micros = RUB × 1e6)
    ROUND(pd.cost_micros::NUMERIC / 1_000_000, 2) AS cost_rub,
    -- Convenience: conversion value in RUB
    ROUND(pd.conversion_value_micros::NUMERIC / 1_000_000, 2) AS conversion_value_rub,
    pd.updated_at
FROM performance_daily pd
LEFT JOIN campaigns c ON c.id = pd.campaign_id
LEFT JOIN keywords k  ON k.id = pd.keyword_id;

-- ─── v_wasted_spend ────────────────────────────────────────────────────────
-- Keywords with >100 impressions and 0 conversions in the last 30 days.
-- High-priority candidates for negative keyword addition or bid reduction.
-- Used in /performance/daily response and for SQR mining workflow.

CREATE OR REPLACE VIEW v_wasted_spend AS
SELECT
    k.id                                AS keyword_id,
    k.platform,
    k.text                              AS keyword,
    k.match_type,
    k.campaign_external_id,
    k.status,
    k.current_bid_micros,
    SUM(pd.impressions)                 AS impressions,
    SUM(pd.clicks)                      AS clicks,
    SUM(pd.cost_micros)                 AS total_cost_micros,
    ROUND(SUM(pd.cost_micros)::NUMERIC / 1_000_000, 2) AS total_cost_rub,
    SUM(pd.conversions)                 AS total_conversions,
    MAX(pd.date)                        AS last_date,
    CASE
        WHEN SUM(pd.impressions) > 0
        THEN ROUND((SUM(pd.clicks)::NUMERIC / SUM(pd.impressions)) * 100, 4)
        ELSE 0
    END                                 AS ctr_pct
FROM keywords k
JOIN performance_daily pd ON pd.keyword_id = k.id
WHERE pd.date >= CURRENT_DATE - INTERVAL '30 days'
  AND k.status NOT IN ('removed', 'paused')
GROUP BY
    k.id,
    k.platform,
    k.text,
    k.match_type,
    k.campaign_external_id,
    k.status,
    k.current_bid_micros
HAVING
    SUM(pd.impressions) > 100
    AND SUM(pd.conversions) = 0
ORDER BY
    total_cost_micros DESC;

-- ─── v_campaign_summary_7d ─────────────────────────────────────────────────
-- Quick 7-day campaign summary for dashboard.

CREATE OR REPLACE VIEW v_campaign_summary_7d AS
SELECT
    c.id,
    c.name,
    c.platform,
    c.status,
    c.objective,
    c.erid_token                                                    AS erid_token,
    CASE WHEN c.erid_token IS NOT NULL THEN TRUE ELSE FALSE END     AS erid_compliant,
    SUM(pd.impressions)                                             AS impressions_7d,
    SUM(pd.clicks)                                                  AS clicks_7d,
    ROUND(SUM(pd.cost_micros)::NUMERIC / 1_000_000, 2)             AS cost_rub_7d,
    SUM(pd.conversions)                                             AS conversions_7d,
    ROUND(SUM(pd.conversion_value_micros)::NUMERIC / 1_000_000, 2) AS revenue_rub_7d,
    CASE
        WHEN SUM(pd.cost_micros) > 0
        THEN ROUND(SUM(pd.conversion_value_micros)::NUMERIC / SUM(pd.cost_micros), 4)
        ELSE NULL
    END                                                             AS roas_7d,
    CASE
        WHEN SUM(pd.conversions) > 0
        THEN ROUND(SUM(pd.cost_micros)::NUMERIC / 1_000_000 / SUM(pd.conversions), 2)
        ELSE NULL
    END                                                             AS cpa_rub_7d
FROM campaigns c
LEFT JOIN performance_daily pd
    ON pd.campaign_id = c.id
    AND pd.date >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY
    c.id, c.name, c.platform, c.status, c.objective, c.erid_token
ORDER BY
    cost_rub_7d DESC NULLS LAST;

-- ─── v_erid_compliance ─────────────────────────────────────────────────────
-- Audit view: all active campaigns and their ERID compliance status.
-- Any campaign with NULL erid_token targeting RU audience is a ФЗ-38 violation risk.

CREATE OR REPLACE VIEW v_erid_compliance AS
SELECT
    c.id                                AS campaign_id,
    c.name                              AS campaign_name,
    c.platform,
    c.status,
    c.erid_token,
    er.erid_token                       AS registered_erid,
    er.status                           AS registration_status,
    er.advertiser_inn,
    er.mediator_ref,
    er.start_date,
    er.end_date,
    CASE
        WHEN c.erid_token IS NULL THEN 'MISSING'
        WHEN er.id IS NULL        THEN 'NOT_REGISTERED'
        WHEN er.status = 'rejected' THEN 'REJECTED'
        WHEN er.status = 'expired'  THEN 'EXPIRED'
        WHEN er.status = 'registered' THEN 'OK'
        ELSE 'PENDING'
    END                                 AS compliance_status
FROM campaigns c
LEFT JOIN erid_registrations er
    ON er.erid_token = c.erid_token
WHERE c.status IN ('active', 'draft')
ORDER BY
    CASE compliance_status
        WHEN 'MISSING'       THEN 1
        WHEN 'NOT_REGISTERED' THEN 2
        WHEN 'REJECTED'      THEN 3
        WHEN 'EXPIRED'       THEN 4
        WHEN 'PENDING'       THEN 5
        WHEN 'OK'            THEN 6
    END;
