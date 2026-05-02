-- =============================================================================
-- 002-views.sql — ClickHouse Materialized Views for daily roll-ups
-- Run against ClickHouse only:
--   docker exec -i analytics-clickhouse clickhouse-client \
--     --database analytics < 002-views.sql
-- =============================================================================

-- ---------------------------------------------------------------------------
-- MV 1: Daily event roll-up — unified across markets and platforms
-- Refreshed continuously as new rows are inserted into analytics.events
-- ---------------------------------------------------------------------------

CREATE MATERIALIZED VIEW IF NOT EXISTS analytics.mv_daily_events
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(event_date)
ORDER BY (event_date, market, platform_hint, event_name, utm_source, utm_medium)
POPULATE
AS
SELECT
    toDate(event_ts)                AS event_date,
    market,
    -- Infer platform from delivery flags
    multiIf(
        ga4_sent = 1 AND ym_sent = 1, 'both',
        ga4_sent = 1,                 'ga4',
        ym_sent = 1,                  'yandex_metrica',
        'unknown'
    )                               AS platform_hint,
    event_name,
    utm_source,
    utm_medium,
    utm_campaign,
    count()                         AS event_count,
    countIf(user_id != '')          AS identified_user_events,
    sum(revenue)                    AS total_revenue,
    countDistinct(client_id)        AS unique_clients,
    countDistinct(session_id)       AS unique_sessions
FROM analytics.events
GROUP BY
    event_date, market, platform_hint, event_name,
    utm_source, utm_medium, utm_campaign;

-- ---------------------------------------------------------------------------
-- MV 2: Hourly event volume — used by workflow-3 EWMA baseline queries
-- Covers the last 24 hours at 1h granularity per market+platform
-- ---------------------------------------------------------------------------

CREATE MATERIALIZED VIEW IF NOT EXISTS analytics.mv_hourly_events
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMMDD(hour_bucket)
ORDER BY (hour_bucket, market, platform_hint)
TTL hour_bucket + INTERVAL 30 DAY
POPULATE
AS
SELECT
    toStartOfHour(event_ts)     AS hour_bucket,
    market,
    multiIf(
        ga4_sent = 1 AND ym_sent = 1, 'both',
        ga4_sent = 1,                 'ga4',
        ym_sent = 1,                  'yandex_metrica',
        'unknown'
    )                           AS platform_hint,
    count()                     AS event_count,
    countDistinct(client_id)    AS unique_clients,
    sum(revenue)                AS total_revenue
FROM analytics.events
GROUP BY hour_bucket, market, platform_hint;

-- ---------------------------------------------------------------------------
-- MV 3: Conversion funnel roll-up — counts by conversion_type + source
-- Populated from analytics.conversions
-- ---------------------------------------------------------------------------

CREATE MATERIALIZED VIEW IF NOT EXISTS analytics.mv_daily_conversions
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(conv_date)
ORDER BY (conv_date, market, platform, conversion_type, utm_source, utm_medium)
POPULATE
AS
SELECT
    toDate(conversion_ts)       AS conv_date,
    market,
    platform,
    conversion_type,
    utm_source,
    utm_medium,
    utm_campaign,
    count()                     AS conversion_count,
    sum(revenue)                AS total_revenue,
    avg(revenue)                AS avg_revenue,
    countDistinct(client_id)    AS unique_converters
FROM analytics.conversions
GROUP BY
    conv_date, market, platform, conversion_type,
    utm_source, utm_medium, utm_campaign;

-- ---------------------------------------------------------------------------
-- MV 4: Channel performance — sessions + conversions joined at daily level
-- Based on analytics.sessions table (populated by warehouse sync)
-- ---------------------------------------------------------------------------

CREATE MATERIALIZED VIEW IF NOT EXISTS analytics.mv_channel_performance
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (date, market, platform, source, medium)
POPULATE
AS
SELECT
    date,
    market,
    platform,
    source,
    medium,
    campaign,
    sum(sessions)               AS total_sessions,
    sum(users)                  AS total_users,
    sum(new_users)              AS total_new_users,
    sum(event_count)            AS total_events,
    sum(conversions)            AS total_conversions,
    sum(revenue)                AS total_revenue,
    -- Derived metrics (use in SELECT, not stored)
    -- conversion_rate = total_conversions / nullIf(total_sessions, 0)
    -- revenue_per_session = total_revenue / nullIf(total_sessions, 0)
    count()                     AS row_count  -- for SummingMergeTree aggregation
FROM analytics.sessions
GROUP BY date, market, platform, source, medium, campaign;

-- ---------------------------------------------------------------------------
-- MV 5: RU vs Global split — single-row daily summary per market
-- Powers the top-level Grafana "Market Overview" panel
-- ---------------------------------------------------------------------------

CREATE MATERIALIZED VIEW IF NOT EXISTS analytics.mv_market_daily
ENGINE = SummingMergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (date, market)
POPULATE
AS
SELECT
    date,
    market,
    sum(sessions)           AS sessions,
    sum(users)              AS users,
    sum(new_users)          AS new_users,
    sum(conversions)        AS conversions,
    sum(revenue)            AS revenue
FROM analytics.sessions
GROUP BY date, market;

-- ---------------------------------------------------------------------------
-- Helper view: anomaly baseline (non-materialized, queried at alert time)
-- Returns EWMA-friendly daily totals for the last 14 days
-- ---------------------------------------------------------------------------

CREATE VIEW IF NOT EXISTS analytics.v_anomaly_baseline AS
SELECT
    market,
    platform,
    toDate(event_ts)        AS day,
    sum(event_count)        AS daily_events,      -- from mv_daily_events
    0                       AS daily_conversions,  -- placeholder; join from mv_daily_conversions separately
    sum(total_revenue)      AS daily_revenue
FROM analytics.mv_daily_events
WHERE event_date >= today() - 14
GROUP BY market, platform, day
ORDER BY market, platform, day;

-- ---------------------------------------------------------------------------
-- Sanity check: verify views were created
-- ---------------------------------------------------------------------------

SELECT
    name,
    engine,
    total_rows,
    formatReadableSize(total_bytes) AS size
FROM system.tables
WHERE database = 'analytics'
  AND engine LIKE '%MergeTree%'
ORDER BY name;
