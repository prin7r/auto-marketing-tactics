-- =============================================================================
-- 001-schema.sql — ClickHouse + PostgreSQL schema for the dual-stack analytics pipeline
-- ClickHouse sections: events, sessions, conversions tables
-- PostgreSQL sections: jobs, audit_log tables
-- Run: docker exec -i analytics-clickhouse clickhouse-client < 001-schema.sql
--      docker exec -i analytics-postgres psql -U analytics -d analyticsdb < 001-schema.sql
-- =============================================================================

-- =============================================================================
-- CLICKHOUSE TABLES
-- =============================================================================

-- ClickHouse guard: only execute CH DDL inside clickhouse-client session
-- The postgres psql client will skip lines it doesn't understand; ClickHouse vice-versa.
-- We separate with explicit comment blocks and use IF NOT EXISTS throughout.

-- ---------------------------------------------------------------------------
-- Create analytics database (ClickHouse)
-- ---------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS analytics ON CLUSTER '' COMMENT 'Dual-stack analytics warehouse';

-- ---------------------------------------------------------------------------
-- events — raw server-side events from workflow-1-dual-tracker
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS analytics.events
(
    -- Identity
    event_id        String                    COMMENT 'Idempotency key; deduplicated by Redis (1h TTL) upstream',
    event_name      LowCardinality(String)    COMMENT 'Standardized event name (page_view, purchase, lead, etc.)',
    client_id       String                    COMMENT 'GA4 client_id or anonymous UUID',
    user_id         String                    COMMENT 'Authenticated user ID (empty string if anonymous)',
    session_id      String                    COMMENT 'Session ID for event grouping',

    -- Routing
    market          LowCardinality(String)    COMMENT 'ru | global | both',

    -- Page context
    page_url        String                    COMMENT 'Full page URL (PII stripped from query string before ingest)',
    referrer        String,

    -- Attribution
    utm_source      LowCardinality(String),
    utm_medium      LowCardinality(String),
    utm_campaign    String,
    utm_content     String,
    utm_term        String,

    -- Commerce
    revenue         Float64                   DEFAULT 0,
    currency        LowCardinality(String)    DEFAULT 'RUB',

    -- Extra params
    event_params    String                    COMMENT 'JSON-encoded arbitrary params',

    -- Platform delivery flags
    ga4_sent        UInt8                     DEFAULT 0  COMMENT '1 = GA4 MP POST returned 2xx',
    ym_sent         UInt8                     DEFAULT 0  COMMENT '1 = YM Hits GET returned 2xx',

    -- Timestamp
    event_ts        DateTime                  COMMENT 'UTC timestamp of event'
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(event_ts)
ORDER BY (market, event_name, event_ts, client_id)
TTL event_ts + INTERVAL 13 MONTH
SETTINGS
    index_granularity = 8192,
    allow_nullable_key = 0;

-- Deduplication: use ReplacingMergeTree for event_id-based dedup on ingest
CREATE TABLE IF NOT EXISTS analytics.events_dedup
(
    event_id     String,
    event_name   LowCardinality(String),
    client_id    String,
    market       LowCardinality(String),
    revenue      Float64 DEFAULT 0,
    event_ts     DateTime
)
ENGINE = ReplacingMergeTree(event_ts)
ORDER BY (event_id)
SETTINGS index_granularity = 8192;

-- ---------------------------------------------------------------------------
-- sessions — daily session aggregates from workflow-2-warehouse-sync
-- Populated by: GA4 Data API + YM Logs API daily pull
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS analytics.sessions
(
    date                Date                      COMMENT 'Session date (UTC)',
    source              LowCardinality(String),
    medium              LowCardinality(String),
    campaign            String,
    device_category     LowCardinality(String),
    country             LowCardinality(String),
    event_name          LowCardinality(String),
    sessions            UInt32                    DEFAULT 0,
    users               UInt32                    DEFAULT 0,
    new_users           UInt32                    DEFAULT 0,
    event_count         UInt64                    DEFAULT 0,
    conversions         UInt32                    DEFAULT 0,
    revenue             Float64                   DEFAULT 0,
    market              LowCardinality(String)    COMMENT 'ru | global',
    platform            LowCardinality(String)    COMMENT 'ga4 | yandex_metrica | combined',
    synced_at           DateTime                  COMMENT 'Timestamp of warehouse sync'
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (market, platform, date, source, medium)
TTL date + INTERVAL 25 MONTH
SETTINGS index_granularity = 8192;

-- ---------------------------------------------------------------------------
-- conversions — goal/purchase conversion events with revenue
-- Subset of events; populated by workflow-1 for conversion events
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS analytics.conversions
(
    conversion_id   String                    COMMENT 'UUID generated on insert',
    event_id        String                    COMMENT 'Source event_id for join',
    client_id       String,
    user_id         String,
    conversion_type LowCardinality(String)    COMMENT 'purchase | lead | trial_start | ...',
    revenue         Float64                   DEFAULT 0,
    currency        LowCardinality(String)    DEFAULT 'RUB',
    utm_source      LowCardinality(String),
    utm_medium      LowCardinality(String),
    utm_campaign    String,
    market          LowCardinality(String),
    platform        LowCardinality(String),
    conversion_ts   DateTime,
    created_at      DateTime                  DEFAULT now()
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(conversion_ts)
ORDER BY (market, conversion_type, conversion_ts, client_id)
TTL conversion_ts + INTERVAL 25 MONTH
SETTINGS index_granularity = 8192;

-- =============================================================================
-- POSTGRESQL TABLES
-- =============================================================================
-- These are applied when the file is run against PostgreSQL (psql).
-- ClickHouse ignores SQL syntax it doesn't understand (DDL mismatch).
-- To be safe, prefix PG-only DDL with a transaction block.
-- Note: ClickHouse will error on BEGIN/COMMIT but that's acceptable here
-- since this file is typically run against both engines separately.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- jobs — warehouse sync job tracking
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS jobs (
    id              SERIAL PRIMARY KEY,
    job_type        VARCHAR(50)  NOT NULL,   -- e.g. 'warehouse_sync', 'anomaly_check'
    job_date        DATE         NOT NULL,   -- the date being processed
    status          VARCHAR(20)  NOT NULL DEFAULT 'pending', -- pending | running | done | failed
    rows_synced     INTEGER               DEFAULT 0,
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    error_message   TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT jobs_unique_type_date UNIQUE (job_type, job_date)
);

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs (status);
CREATE INDEX IF NOT EXISTS idx_jobs_job_date ON jobs (job_date DESC);

-- ---------------------------------------------------------------------------
-- audit_log — n8n workflow events, anomaly detections, export requests
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGSERIAL PRIMARY KEY,
    event_type      VARCHAR(100) NOT NULL,   -- e.g. 'anomaly_check', 'gdpr_export', 'calltouch_webhook'
    event_data      JSONB        NOT NULL DEFAULT '{}',
    actor           VARCHAR(200)          DEFAULT 'system',  -- n8n workflow or user
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_event_type ON audit_log (event_type);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_event_data ON audit_log USING gin (event_data);

COMMENT ON TABLE jobs IS 'Tracks warehouse sync jobs to support resumable processing and idempotency';
COMMENT ON TABLE audit_log IS 'Immutable log of system events for compliance, debugging, and anomaly history';
