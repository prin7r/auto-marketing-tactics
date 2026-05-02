-- ============================================================
-- 001_schema.sql — Analytics Tracking impl-2 base schema
-- PostgreSQL 16 | Dual-Stack GA4 + Яндекс.Метрика
-- ============================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gin;

-- ── events — raw server-side events (partitioned by month) ───────────────────
CREATE TABLE IF NOT EXISTS events (
    id              BIGSERIAL,
    client_id       TEXT        NOT NULL,           -- raw client identifier (from event source)
    event_name      TEXT        NOT NULL,
    params          JSONB       NOT NULL DEFAULT '{}',
    market          TEXT        NOT NULL DEFAULT 'unknown' CHECK (market IN ('ru', 'global', 'unknown')),
    session_id      TEXT,
    url             TEXT,
    event_time      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, event_time)
) PARTITION BY RANGE (event_time);

-- Monthly partitions (pre-create 12 months, extend via migration or trigger)
DO $$
DECLARE
    i INT;
    start_date DATE;
    end_date   DATE;
    partition_name TEXT;
BEGIN
    FOR i IN 0..11 LOOP
        start_date := DATE_TRUNC('month', NOW()) + (i || ' months')::INTERVAL;
        end_date   := start_date + INTERVAL '1 month';
        partition_name := 'events_' || TO_CHAR(start_date, 'YYYY_MM');

        IF NOT EXISTS (
            SELECT 1 FROM pg_class c
            JOIN pg_namespace n ON n.oid = c.relnamespace
            WHERE c.relname = partition_name AND n.nspname = 'public'
        ) THEN
            EXECUTE FORMAT(
                'CREATE TABLE %I PARTITION OF events FOR VALUES FROM (%L) TO (%L)',
                partition_name, start_date, end_date
            );
            EXECUTE FORMAT('CREATE INDEX ON %I (client_id)', partition_name);
            EXECUTE FORMAT('CREATE INDEX ON %I (event_name)', partition_name);
            EXECUTE FORMAT('CREATE INDEX ON %I (event_time)', partition_name);
            EXECUTE FORMAT('CREATE INDEX ON %I USING GIN (params)', partition_name);
        END IF;
    END LOOP;
END $$;

-- ── ga4_daily_rollup — aggregated GA4 report data ────────────────────────────
CREATE TABLE IF NOT EXISTS ga4_daily_rollup (
    id                    BIGSERIAL PRIMARY KEY,
    report_date           DATE        NOT NULL,
    source                TEXT        NOT NULL DEFAULT '(direct)',
    medium                TEXT        NOT NULL DEFAULT '(none)',
    campaign_name         TEXT        NOT NULL DEFAULT '(not set)',
    sessions              INTEGER     NOT NULL DEFAULT 0,
    active_users          INTEGER     NOT NULL DEFAULT 0,
    screen_page_views     INTEGER     NOT NULL DEFAULT 0,
    bounce_rate           NUMERIC(5,4) NOT NULL DEFAULT 0,
    avg_session_duration  NUMERIC(12,3) NOT NULL DEFAULT 0,
    conversions           INTEGER     NOT NULL DEFAULT 0,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT ga4_daily_rollup_unique UNIQUE (report_date, source, medium, campaign_name)
);

CREATE INDEX IF NOT EXISTS idx_ga4_rollup_date ON ga4_daily_rollup (report_date);
CREATE INDEX IF NOT EXISTS idx_ga4_rollup_source ON ga4_daily_rollup (source, medium);

-- ── metrica_logs — Яндекс.Метрика Logs API rows (PII scrubbed) ───────────────
-- NOTE: client_id_hash is SHA-256 HMAC of raw client_id with PII_HASH_SALT.
--       Raw Yandex client IDs are NEVER written to this table.
--       This satisfies ФЗ-152 pseudonymisation requirements per
--       Roskomnadzor 2023 advisory on data localisation for analytics data.
CREATE TABLE IF NOT EXISTS metrica_logs (
    id              BIGSERIAL PRIMARY KEY,
    client_id_hash  TEXT        NOT NULL,           -- SHA-256 HMAC(rawClientId, PII_HASH_SALT)
    event_time      TIMESTAMPTZ,
    url             TEXT,
    page_title      TEXT,
    referer         TEXT,
    utm_source      TEXT        NOT NULL DEFAULT '',
    utm_medium      TEXT        NOT NULL DEFAULT '',
    utm_campaign    TEXT        NOT NULL DEFAULT '',
    utm_content     TEXT        NOT NULL DEFAULT '',
    utm_term        TEXT        NOT NULL DEFAULT '',
    device_category TEXT        NOT NULL DEFAULT 'desktop',
    browser         TEXT,
    os              TEXT,
    region_id       INTEGER,
    traffic_source  TEXT,
    sessions        INTEGER     NOT NULL DEFAULT 1,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metrica_logs_client ON metrica_logs (client_id_hash);
CREATE INDEX IF NOT EXISTS idx_metrica_logs_time ON metrica_logs (event_time);
CREATE INDEX IF NOT EXISTS idx_metrica_logs_utm ON metrica_logs (utm_source, utm_medium, utm_campaign);
CREATE INDEX IF NOT EXISTS idx_metrica_logs_date_client ON metrica_logs (DATE(event_time), client_id_hash);

-- ── unified_sessions — merged GA4 + Metrica sessions ─────────────────────────
CREATE TABLE IF NOT EXISTS unified_sessions (
    id                    BIGSERIAL PRIMARY KEY,
    session_date          DATE        NOT NULL,
    client_id_hash        TEXT        NOT NULL,
    source                TEXT        NOT NULL DEFAULT '(direct)',
    medium                TEXT        NOT NULL DEFAULT '(none)',
    campaign_name         TEXT        NOT NULL DEFAULT '(not set)',
    traffic_source        TEXT,
    device_category       TEXT,
    region_id             INTEGER,
    sessions_ga4          INTEGER     NOT NULL DEFAULT 0,
    sessions_metrica      INTEGER     NOT NULL DEFAULT 0,
    sessions_unified      INTEGER     NOT NULL DEFAULT 0,
    active_users          INTEGER     NOT NULL DEFAULT 0,
    conversions           INTEGER     NOT NULL DEFAULT 0,
    bounce_rate           NUMERIC(5,4),
    avg_session_duration  NUMERIC(12,3),
    market                TEXT        NOT NULL DEFAULT 'both' CHECK (market IN ('ru', 'global', 'both')),
    data_sources          TEXT        NOT NULL DEFAULT 'ga4',
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT unified_sessions_unique UNIQUE (session_date, client_id_hash, source, medium)
);

CREATE INDEX IF NOT EXISTS idx_unified_date ON unified_sessions (session_date);
CREATE INDEX IF NOT EXISTS idx_unified_source ON unified_sessions (source, medium, campaign_name);
CREATE INDEX IF NOT EXISTS idx_unified_market ON unified_sessions (market);
CREATE INDEX IF NOT EXISTS idx_unified_client ON unified_sessions (client_id_hash);

-- ── cohorts — user retention cohorts ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cohorts (
    id                  BIGSERIAL PRIMARY KEY,
    cohort_date         DATE        NOT NULL,
    cohort_size_label   TEXT        NOT NULL CHECK (cohort_size_label IN ('day', 'week', 'month')),
    period_offset       INTEGER     NOT NULL DEFAULT 0, -- 0 = cohort week itself, 1 = +1 period, etc.
    market              TEXT        NOT NULL DEFAULT 'all',
    cohort_users        INTEGER     NOT NULL DEFAULT 0,
    retained_users      INTEGER     NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT cohorts_unique UNIQUE (cohort_date, cohort_size_label, period_offset, market)
);

CREATE INDEX IF NOT EXISTS idx_cohorts_date ON cohorts (cohort_date);
CREATE INDEX IF NOT EXISTS idx_cohorts_market ON cohorts (market);
