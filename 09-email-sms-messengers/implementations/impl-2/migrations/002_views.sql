-- =============================================================================
-- Migration 002: Analytics views
-- =============================================================================

-- v_list_health — overall subscriber list quality snapshot
CREATE OR REPLACE VIEW v_list_health AS
SELECT
    COUNT(*)                                                          AS total_subscribers,
    COUNT(*) FILTER (WHERE unsubscribed_at IS NULL AND bounced_at IS NULL AND cleaned_at IS NULL)
                                                                      AS active_subscribers,
    COUNT(*) FILTER (WHERE unsubscribed_at IS NOT NULL)               AS unsubscribed,
    COUNT(*) FILTER (WHERE bounced_at IS NOT NULL)                    AS bounced,
    COUNT(*) FILTER (WHERE cleaned_at IS NOT NULL)                    AS cleaned,
    COUNT(*) FILTER (WHERE geo_market = 'GLOBAL')                     AS global_track,
    COUNT(*) FILTER (WHERE geo_market = 'RU')                        AS ru_track,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE bounced_at IS NOT NULL)
        / NULLIF(COUNT(*), 0),
        2
    )                                                                 AS bounce_rate_pct,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE unsubscribed_at IS NOT NULL)
        / NULLIF(COUNT(*), 0),
        2
    )                                                                 AS unsub_rate_pct,
    NOW()                                                             AS calculated_at
FROM subscribers;

-- v_channel_perf_daily — deliverability stats per channel per day
CREATE OR REPLACE VIEW v_channel_perf_daily AS
SELECT
    DATE_TRUNC('day', d.sent_at)                       AS day,
    d.channel,
    COUNT(*)                                            AS total_sent,
    COUNT(*) FILTER (WHERE d.status = 'delivered')     AS delivered,
    COUNT(*) FILTER (WHERE d.status = 'bounced')       AS bounced,
    COUNT(*) FILTER (WHERE d.status = 'failed')        AS failed,
    COUNT(*) FILTER (WHERE d.status = 'skipped')       AS skipped,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE d.status = 'delivered')
        / NULLIF(COUNT(*), 0),
        2
    )                                                   AS delivery_rate_pct,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE d.status = 'bounced')
        / NULLIF(COUNT(*), 0),
        2
    )                                                   AS bounce_rate_pct
FROM deliveries d
WHERE d.sent_at IS NOT NULL
GROUP BY 1, 2
ORDER BY 1 DESC, 2;

-- v_journey_funnel — broadcast funnel from sent → delivered → engaged
-- "Engagement" inferred from events table (email.opened, email.clicked)
CREATE OR REPLACE VIEW v_journey_funnel AS
WITH broadcast_stats AS (
    SELECT
        b.id                                                  AS broadcast_id,
        b.name,
        b.created_at                                          AS sent_at,
        b.total_recipients,
        b.sent_count,
        COUNT(d.id) FILTER (WHERE d.status = 'delivered')    AS delivered,
        COUNT(d.id) FILTER (WHERE d.status = 'bounced')      AS bounced,
        COUNT(d.id) FILTER (WHERE d.status = 'failed')       AS failed
    FROM broadcasts b
    LEFT JOIN deliveries d ON d.broadcast_id = b.id
    GROUP BY b.id, b.name, b.created_at, b.total_recipients, b.sent_count
),
engagement AS (
    SELECT
        e.event_data->>'broadcast_id' AS broadcast_id,
        COUNT(*) FILTER (WHERE e.event_name = 'email.opened')   AS opens,
        COUNT(*) FILTER (WHERE e.event_name = 'email.clicked')  AS clicks
    FROM events e
    WHERE e.event_name IN ('email.opened', 'email.clicked')
      AND e.event_data->>'broadcast_id' IS NOT NULL
    GROUP BY 1
)
SELECT
    bs.broadcast_id,
    bs.name,
    bs.sent_at,
    bs.total_recipients,
    bs.sent_count,
    bs.delivered,
    bs.bounced,
    bs.failed,
    COALESCE(eng.opens, 0)   AS opens,
    COALESCE(eng.clicks, 0)  AS clicks,
    ROUND(100.0 * bs.delivered    / NULLIF(bs.sent_count, 0), 2)        AS delivery_rate_pct,
    ROUND(100.0 * COALESCE(eng.opens, 0)  / NULLIF(bs.delivered, 0), 2) AS open_rate_pct,
    ROUND(100.0 * COALESCE(eng.clicks, 0) / NULLIF(bs.delivered, 0), 2) AS click_rate_pct
FROM broadcast_stats bs
LEFT JOIN engagement eng ON eng.broadcast_id = bs.broadcast_id::TEXT
ORDER BY bs.sent_at DESC;
