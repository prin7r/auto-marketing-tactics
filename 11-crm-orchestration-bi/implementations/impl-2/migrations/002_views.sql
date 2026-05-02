-- Operational views for sync health monitoring and webhook volume analytics
-- Run: psql $DATABASE_URL -f migrations/002_views.sql

BEGIN;

-- ─── v_sync_health ─────────────────────────────────────────────────────────────
-- Shows last 7 days of dbt + Hightouch sync job health
DROP VIEW IF EXISTS v_sync_health;
CREATE VIEW v_sync_health AS
SELECT
    DATE_TRUNC('hour', created_at)       AS hour_bucket,
    COUNT(*)                             AS total_jobs,
    COUNT(*) FILTER (WHERE dbt_status = 'success')  AS succeeded,
    COUNT(*) FILTER (WHERE dbt_status = 'error')    AS errored,
    COUNT(*) FILTER (WHERE dbt_status = 'running')  AS running,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE dbt_status = 'success')
        / NULLIF(COUNT(*) FILTER (WHERE dbt_status IN ('success', 'error')), 0),
    2)                                   AS success_rate_pct,
    AVG(
        EXTRACT(EPOCH FROM (finished_at - started_at))
    ) FILTER (WHERE finished_at IS NOT NULL) AS avg_duration_seconds
FROM sync_jobs
WHERE created_at >= NOW() - INTERVAL '7 days'
GROUP BY 1
ORDER BY 1 DESC;

-- ─── v_webhook_volume ──────────────────────────────────────────────────────────
-- Webhook ingestion volume by source and hour
DROP VIEW IF EXISTS v_webhook_volume;
CREATE VIEW v_webhook_volume AS
SELECT
    DATE_TRUNC('hour', received_at)      AS hour_bucket,
    source,
    COUNT(*)                             AS total_webhooks,
    COUNT(*) FILTER (WHERE processed = TRUE)   AS processed_count,
    COUNT(*) FILTER (WHERE processed = FALSE)  AS pending_count,
    COUNT(*) FILTER (WHERE error_message IS NOT NULL) AS error_count,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE processed = TRUE)
        / NULLIF(COUNT(*), 0),
    2)                                   AS processing_rate_pct
FROM crm_webhooks
WHERE received_at >= NOW() - INTERVAL '7 days'
GROUP BY 1, 2
ORDER BY 1 DESC, 2;

-- ─── v_contact_queue_stats ─────────────────────────────────────────────────────
DROP VIEW IF EXISTS v_contact_queue_stats;
CREATE VIEW v_contact_queue_stats AS
SELECT
    status,
    COUNT(*)            AS count,
    MIN(created_at)     AS oldest,
    MAX(created_at)     AS newest,
    AVG(attempts)       AS avg_attempts
FROM contact_queue
GROUP BY status;

-- ─── v_churn_summary ───────────────────────────────────────────────────────────
DROP VIEW IF EXISTS v_churn_summary;
CREATE VIEW v_churn_summary AS
SELECT
    risk_tier,
    COUNT(*)                  AS customers,
    ROUND(AVG(churn_score), 4) AS avg_score,
    MIN(scored_at)            AS earliest_scored,
    MAX(scored_at)            AS latest_scored
FROM churn_predictions
GROUP BY risk_tier
ORDER BY
    CASE risk_tier WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END;

COMMIT;
