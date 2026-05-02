-- 001_schema.up.sql
-- RTB platform core schema

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- App configuration key-value store
CREATE TABLE IF NOT EXISTS app_config (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

-- Line items (cross-DSP)
CREATE TABLE IF NOT EXISTS line_items (
    id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id          TEXT,                                -- ID in the DSP (nullable for draft)
    dsp                  TEXT NOT NULL DEFAULT 'dv360',      -- 'dv360', 'mytarget', 'ttd'
    name                 TEXT NOT NULL,
    status               TEXT NOT NULL DEFAULT 'draft',      -- draft, active, paused, archived
    budget_usd           NUMERIC(12, 2),
    budget_amount_micros BIGINT,                              -- DV360-native: budget in micros (USD * 1e6)
    start_date           DATE,
    end_date             DATE,
    dsp_ids              JSONB DEFAULT '{}',                  -- map of dsp -> external_id
    created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_line_items_external_dsp UNIQUE (external_id, dsp)
);

CREATE INDEX IF NOT EXISTS idx_line_items_status ON line_items (status);
CREATE INDEX IF NOT EXISTS idx_line_items_dsp ON line_items (dsp);

-- Creatives (multi-DSP with ERID support for ФЗ-38)
CREATE TABLE IF NOT EXISTS creatives (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name              TEXT NOT NULL,
    advertiser_name   TEXT NOT NULL,
    market            TEXT NOT NULL DEFAULT 'global',  -- 'global' or 'ru'
    file_name         TEXT NOT NULL,
    file_size_bytes   BIGINT,
    status            TEXT NOT NULL DEFAULT 'pending', -- pending, approved, rejected
    erid_token        TEXT,                            -- ФЗ-38 ERID (required for RU market before approval)
    approved_at       TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creatives_status ON creatives (status);
CREATE INDEX IF NOT EXISTS idx_creatives_market ON creatives (market);

-- Bid-log daily aggregates (partitioned by bid_date for efficient weekly rollups)
CREATE TABLE IF NOT EXISTS bids_daily (
    id            BIGSERIAL,
    campaign_id   TEXT NOT NULL,
    dsp           TEXT NOT NULL,    -- 'dv360', 'mytarget', 'ttd'
    bid_date      DATE NOT NULL,
    impressions   BIGINT NOT NULL DEFAULT 0,
    clicks        BIGINT NOT NULL DEFAULT 0,
    spend_local   NUMERIC(14, 4),   -- spend in local currency (RUB for MyTarget)
    spend_usd     NUMERIC(14, 4),   -- spend in USD (DV360, TTD)
    cpm           NUMERIC(10, 4),   -- effective CPM
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (id, bid_date),
    CONSTRAINT uq_bids_daily UNIQUE (campaign_id, dsp, bid_date)
) PARTITION BY RANGE (bid_date);

-- Create partitions for current and next 2 quarters
CREATE TABLE IF NOT EXISTS bids_daily_2026_q1 PARTITION OF bids_daily
    FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');
CREATE TABLE IF NOT EXISTS bids_daily_2026_q2 PARTITION OF bids_daily
    FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
CREATE TABLE IF NOT EXISTS bids_daily_2026_q3 PARTITION OF bids_daily
    FOR VALUES FROM ('2026-07-01') TO ('2026-10-01');
CREATE TABLE IF NOT EXISTS bids_daily_2026_q4 PARTITION OF bids_daily
    FOR VALUES FROM ('2026-10-01') TO ('2027-01-01');

-- Pacing events audit log
CREATE TABLE IF NOT EXISTS pacing_events (
    id           BIGSERIAL PRIMARY KEY,
    line_item_id UUID REFERENCES line_items (id) ON DELETE SET NULL,
    event_type   TEXT NOT NULL,  -- 'paused_over_delivery', 'erid_registered', 'resumed', etc.
    payload      JSONB,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pacing_events_line_item ON pacing_events (line_item_id);
CREATE INDEX IF NOT EXISTS idx_pacing_events_type ON pacing_events (event_type);
CREATE INDEX IF NOT EXISTS idx_pacing_events_created ON pacing_events (created_at DESC);

-- Fraud flags
CREATE TABLE IF NOT EXISTS fraud_flags (
    id          BIGSERIAL PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    dsp         TEXT NOT NULL,
    fraud_rate  NUMERIC(6, 4) NOT NULL,
    provider    TEXT NOT NULL DEFAULT 'ias',  -- 'ias', 'doubleverify', 'moat'
    flagged_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_fraud_flags UNIQUE (campaign_id, dsp, provider)
);

CREATE INDEX IF NOT EXISTS idx_fraud_flags_campaign ON fraud_flags (campaign_id);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_flagged ON fraud_flags (flagged_at DESC);
