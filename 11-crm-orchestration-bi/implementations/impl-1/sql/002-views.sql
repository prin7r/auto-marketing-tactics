-- =============================================================================
-- 002-views.sql  —  CRM Orchestration + BI  (impl-1)
-- Database: crmdb   Runtime: PostgreSQL 15+
-- Depends on: 001-schema.sql
-- =============================================================================
-- Refresh strategy summary:
--   • Regular VIEWs          — computed on every query, no manual refresh needed
--   • MATERIALIZED VIEWs     — refresh via n8n nightly workflow-3 or cron:
--       REFRESH MATERIALIZED VIEW CONCURRENTLY <view_name>;
--     Requires a unique index on the mat-view for CONCURRENTLY to work.
-- =============================================================================

-- =============================================================================
-- v_pipeline_velocity
-- Avg days a deal spends in each stage, by month and CRM source.
-- Source: fact_pipeline_changes
-- =============================================================================
CREATE OR REPLACE VIEW v_pipeline_velocity AS
WITH stage_windows AS (
    SELECT
        fpc.crm_source,
        fpc.pipeline_id,
        fpc.deal_id,
        fpc.stage_to                                            AS stage,
        fpc.changed_at,
        fpc.amount,
        LAG(fpc.changed_at) OVER (
            PARTITION BY fpc.deal_id
            ORDER BY fpc.changed_at
        )                                                       AS prev_changed_at
    FROM fact_pipeline_changes fpc
),
stage_durations AS (
    SELECT
        crm_source,
        pipeline_id,
        deal_id,
        stage,
        DATE_TRUNC('month', changed_at)                         AS month,
        amount,
        EXTRACT(EPOCH FROM (changed_at - COALESCE(prev_changed_at, changed_at))) / 86400.0
                                                                AS days_in_prev_stage
    FROM stage_windows
)
SELECT
    crm_source,
    pipeline_id,
    stage,
    month,
    COUNT(DISTINCT deal_id)                                     AS deals_entered,
    ROUND(AVG(days_in_prev_stage)::NUMERIC, 2)                  AS avg_days_in_stage,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY days_in_prev_stage)::NUMERIC, 2)
                                                                AS median_days_in_stage,
    ROUND(SUM(amount)::NUMERIC, 2)                              AS total_amount,
    ROUND(AVG(amount)::NUMERIC, 2)                              AS avg_deal_amount
FROM stage_durations
GROUP BY crm_source, pipeline_id, stage, month;

COMMENT ON VIEW v_pipeline_velocity IS
    'Avg + median days per deal stage, aggregated monthly per CRM source. Feeds DataLens/Metabase pipeline funnel dashboard.';

-- =============================================================================
-- v_mql_to_sql_conversion
-- MQL → SQL conversion rate by lead source, month, and CRM.
-- Assumes stage names: "MQL" and "SQL" in fact_pipeline_changes.stage_to.
-- =============================================================================
CREATE OR REPLACE VIEW v_mql_to_sql_conversion AS
WITH mql_entries AS (
    SELECT
        crm_source,
        deal_id,
        DATE_TRUNC('month', changed_at)     AS cohort_month,
        -- try to join contact source via dim_crm_sync → dim_contacts
        MIN(changed_at)                     AS mql_at
    FROM fact_pipeline_changes
    WHERE stage_to = 'MQL'
    GROUP BY crm_source, deal_id, DATE_TRUNC('month', changed_at)
),
sql_entries AS (
    SELECT
        crm_source,
        deal_id,
        MIN(changed_at)                     AS sql_at
    FROM fact_pipeline_changes
    WHERE stage_to = 'SQL'
    GROUP BY crm_source, deal_id
),
contact_sources AS (
    SELECT
        dcs.crm_source,
        dcs.external_id                     AS deal_external_id,
        dc.source                           AS lead_source
    FROM dim_crm_sync dcs
    JOIN dim_contacts dc ON dc.id = dcs.local_id
    WHERE dcs.object_type = 'contact'
)
SELECT
    m.crm_source,
    m.cohort_month,
    COALESCE(cs.lead_source, 'unknown')     AS lead_source,
    COUNT(DISTINCT m.deal_id)               AS mql_count,
    COUNT(DISTINCT s.deal_id)               AS sql_count,
    ROUND(
        COUNT(DISTINCT s.deal_id)::NUMERIC /
        NULLIF(COUNT(DISTINCT m.deal_id), 0) * 100,
        2
    )                                       AS conversion_pct,
    ROUND(AVG(
        EXTRACT(EPOCH FROM (s.sql_at - m.mql_at)) / 86400.0
    )::NUMERIC, 2)                          AS avg_days_mql_to_sql
FROM mql_entries m
LEFT JOIN sql_entries s      ON s.deal_id = m.deal_id AND s.crm_source = m.crm_source
LEFT JOIN contact_sources cs ON cs.crm_source = m.crm_source AND cs.deal_external_id = m.deal_id
GROUP BY m.crm_source, m.cohort_month, COALESCE(cs.lead_source, 'unknown');

COMMENT ON VIEW v_mql_to_sql_conversion IS
    'MQL → SQL funnel conversion % by source and month. Requires stage_to values "MQL" and "SQL" in fact_pipeline_changes.';

-- =============================================================================
-- v_churn_cohort
-- Monthly cohort retention — % of accounts with events in month N+k
-- relative to their acquisition month (first event month = cohort).
-- Source: fact_events
-- =============================================================================
CREATE OR REPLACE VIEW v_churn_cohort AS
WITH account_first_event AS (
    SELECT
        account_id,
        DATE_TRUNC('month', MIN(event_ts))  AS cohort_month
    FROM fact_events
    GROUP BY account_id
),
account_active_months AS (
    SELECT
        fe.account_id,
        DATE_TRUNC('month', fe.event_ts)    AS active_month
    FROM fact_events fe
    GROUP BY fe.account_id, DATE_TRUNC('month', fe.event_ts)
),
cohort_sizes AS (
    SELECT
        cohort_month,
        COUNT(DISTINCT account_id)          AS cohort_size
    FROM account_first_event
    GROUP BY cohort_month
)
SELECT
    afe.cohort_month,
    aam.active_month,
    EXTRACT(YEAR FROM AGE(aam.active_month, afe.cohort_month)) * 12 +
        EXTRACT(MONTH FROM AGE(aam.active_month, afe.cohort_month))
                                            AS months_since_acquisition,
    cs.cohort_size,
    COUNT(DISTINCT afe.account_id)          AS retained_accounts,
    ROUND(
        COUNT(DISTINCT afe.account_id)::NUMERIC /
        NULLIF(cs.cohort_size, 0) * 100,
        2
    )                                       AS retention_pct
FROM account_first_event afe
JOIN account_active_months aam  ON aam.account_id = afe.account_id
                               AND aam.active_month >= afe.cohort_month
JOIN cohort_sizes cs            ON cs.cohort_month = afe.cohort_month
GROUP BY afe.cohort_month, aam.active_month, cs.cohort_size
ORDER BY afe.cohort_month, aam.active_month;

COMMENT ON VIEW v_churn_cohort IS
    'Monthly cohort retention grid. Cohort = first event month. Used for churn prediction feature engineering.';

-- =============================================================================
-- v_crm_sync_health
-- Last successful sync timestamp per CRM source + object type, conflict counts.
-- Source: dim_crm_sync
-- =============================================================================
CREATE OR REPLACE VIEW v_crm_sync_health AS
SELECT
    crm_source,
    object_type,
    sync_direction,
    COUNT(*)                                            AS total_mapped_objects,
    MAX(last_synced_at)                                 AS last_sync_at,
    NOW() - MAX(last_synced_at)                         AS time_since_last_sync,
    SUM(conflict_count)                                 AS total_conflicts,
    COUNT(*) FILTER (WHERE conflict_count > 0)          AS objects_with_conflicts,
    ROUND(
        COUNT(*) FILTER (WHERE conflict_count > 0)::NUMERIC /
        NULLIF(COUNT(*), 0) * 100,
        2
    )                                                   AS conflict_rate_pct,
    -- Flag stale: no sync in last 25 hours (> daily cadence)
    CASE
        WHEN NOW() - MAX(last_synced_at) > INTERVAL '25 hours' THEN TRUE
        ELSE FALSE
    END                                                 AS is_stale
FROM dim_crm_sync
GROUP BY crm_source, object_type, sync_direction;

COMMENT ON VIEW v_crm_sync_health IS
    'Sync health dashboard per CRM × object_type. Stale flag triggers Telegram alert in n8n workflow-1.';

-- =============================================================================
-- v_152fz_data_inventory
-- Inventory of all personal data locations for ФЗ-152 compliance audit.
-- Lists every dim_contacts row with consent status + sync origin.
-- =============================================================================
CREATE OR REPLACE VIEW v_152fz_data_inventory AS
SELECT
    dc.id                                               AS contact_id,
    dc.account_id,
    da.name                                             AS account_name,
    da.inn_russia,
    da.country,
    dc.email,
    dc.phone,
    dc.name                                             AS contact_name,
    dc.role,
    dc.source                                           AS origin_system,
    dc.lang,
    dc.consent_152fz,
    dc.consent_gdpr,
    dc.created_at,
    dc.updated_at,
    -- Derive data residency risk
    CASE
        WHEN da.country = 'RU' AND dc.consent_152fz = FALSE THEN 'NON_COMPLIANT'
        WHEN da.country = 'RU' AND dc.consent_152fz = TRUE  THEN 'COMPLIANT_RU'
        WHEN da.country <> 'RU' AND dc.consent_gdpr = FALSE  THEN 'GDPR_PENDING'
        ELSE 'COMPLIANT'
    END                                                 AS compliance_status,
    -- Last access from audit_log
    (
        SELECT MAX(al.ts)
        FROM audit_log al
        WHERE al.subject_type = 'dim_contacts'
          AND al.subject_id = dc.id::TEXT
    )                                                   AS last_accessed_at,
    -- Active CRM mappings
    (
        SELECT STRING_AGG(dcs.crm_source || ':' || dcs.external_id, ', ')
        FROM dim_crm_sync dcs
        WHERE dcs.local_id = dc.id
          AND dcs.object_type = 'contact'
    )                                                   AS crm_mappings
FROM dim_contacts dc
JOIN dim_accounts da ON da.id = dc.account_id;

COMMENT ON VIEW v_152fz_data_inventory IS
    'Full PD inventory for ФЗ-152 / GDPR audit. Includes consent status, compliance flag, and CRM cross-references. Use gdpr-152fz-export.sh to export subject data.';

-- =============================================================================
-- v_fact_events_monthly_rollup  (MATERIALIZED)
-- Pre-aggregated event counts by account, event name, and month.
-- Used by churn-predictor.ts as feature vector input.
-- =============================================================================
CREATE MATERIALIZED VIEW IF NOT EXISTS v_fact_events_monthly_rollup AS
SELECT
    fe.account_id,
    da.name                                             AS account_name,
    da.country,
    DATE_TRUNC('month', fe.event_ts)                    AS event_month,
    fe.event_name,
    COUNT(*)                                            AS event_count,
    COUNT(DISTINCT fe.contact_id)                       AS unique_contacts,
    COUNT(DISTINCT fe.session_id)                       AS unique_sessions,
    MIN(fe.event_ts)                                    AS first_event_ts,
    MAX(fe.event_ts)                                    AS last_event_ts
FROM fact_events fe
JOIN dim_accounts da ON da.id = fe.account_id
GROUP BY
    fe.account_id,
    da.name,
    da.country,
    DATE_TRUNC('month', fe.event_ts),
    fe.event_name
WITH DATA;

-- Unique index required for CONCURRENTLY refresh
CREATE UNIQUE INDEX IF NOT EXISTS idx_v_fact_events_monthly_rollup_pk
    ON v_fact_events_monthly_rollup (account_id, event_month, event_name);

CREATE INDEX IF NOT EXISTS idx_v_fact_events_monthly_rollup_month
    ON v_fact_events_monthly_rollup (event_month DESC);

CREATE INDEX IF NOT EXISTS idx_v_fact_events_monthly_rollup_country
    ON v_fact_events_monthly_rollup (country, event_month DESC);

COMMENT ON MATERIALIZED VIEW v_fact_events_monthly_rollup IS
    'Monthly event rollup per account. Refresh nightly via: REFRESH MATERIALIZED VIEW CONCURRENTLY v_fact_events_monthly_rollup. Used by churn-predictor.ts feature pipeline.';

-- =============================================================================
-- REFRESH HELPERS
-- Run these statements from n8n workflow-3 (reverse-ETL / nightly aggregation)
-- =============================================================================

-- REFRESH MATERIALIZED VIEW CONCURRENTLY mart_pipeline_velocity;
-- REFRESH MATERIALIZED VIEW CONCURRENTLY v_fact_events_monthly_rollup;

-- Optionally wrap in a stored procedure for n8n "Execute Query" node:
CREATE OR REPLACE PROCEDURE sp_refresh_marts()
LANGUAGE plpgsql AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mart_pipeline_velocity;
    REFRESH MATERIALIZED VIEW CONCURRENTLY v_fact_events_monthly_rollup;
END;
$$;

COMMENT ON PROCEDURE sp_refresh_marts IS
    'Refresh all materialized views. Call from n8n workflow-3 Execute Query node: CALL sp_refresh_marts();';
