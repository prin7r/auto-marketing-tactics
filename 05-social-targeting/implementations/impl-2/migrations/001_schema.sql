-- Social Targeting impl-2 schema
-- ФЗ-152: audience PII never stored raw; audience_members holds SHA-256 hashes only
-- ФЗ-38: erid_registrations tracks ERID tokens for all RU creatives

-- ============================================================
-- Extensions
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================
-- Campaigns
-- ============================================================
CREATE TABLE IF NOT EXISTS campaigns (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            TEXT NOT NULL,
    objective       TEXT NOT NULL,
    daily_budget_usd NUMERIC(12, 2),
    start_date      DATE NOT NULL,
    end_date        DATE,
    geo_targets     JSONB DEFAULT '[]',
    ru_market       BOOLEAN DEFAULT FALSE,
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'active', 'paused', 'archived')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Platform-specific external IDs for each campaign
CREATE TABLE IF NOT EXISTS campaign_platform_refs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id     UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    platform        TEXT NOT NULL CHECK (platform IN ('meta', 'vk', 'telegram', 'linkedin', 'tiktok')),
    external_id     TEXT NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (campaign_id, platform)
);

-- ============================================================
-- AdSets
-- ============================================================
CREATE TABLE IF NOT EXISTS adsets (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id     UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
    platform        TEXT NOT NULL,
    external_id     TEXT,
    name            TEXT NOT NULL,
    daily_budget_usd NUMERIC(12, 2),
    optimization_goal TEXT,
    targeting       JSONB DEFAULT '{}',
    status          TEXT NOT NULL DEFAULT 'draft',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Creatives
-- ============================================================
CREATE TABLE IF NOT EXISTS creatives (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            TEXT NOT NULL,
    platform        TEXT NOT NULL,
    external_id     TEXT,
    image_url       TEXT,
    video_url       TEXT,
    headline        TEXT,
    body_text       TEXT,
    cta             TEXT DEFAULT 'LEARN_MORE',
    destination_url TEXT,
    ru_audience     BOOLEAN DEFAULT FALSE,
    status          TEXT NOT NULL DEFAULT 'draft',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ERID Registrations (ФЗ-38 compliance)
-- ============================================================
CREATE TABLE IF NOT EXISTS erid_registrations (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    creative_id     UUID NOT NULL REFERENCES creatives(id) ON DELETE CASCADE,
    erid_token      TEXT NOT NULL UNIQUE,
    ord_provider    TEXT NOT NULL CHECK (ord_provider IN ('vk', 'yandex', 'mts')),
    status          TEXT NOT NULL DEFAULT 'registered'
                    CHECK (status IN ('registered', 'active', 'rejected', 'expired')),
    impressions_reported INTEGER DEFAULT 0,
    last_reported_at TIMESTAMPTZ,
    registered_at   TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_erid_creative ON erid_registrations(creative_id);
CREATE INDEX IF NOT EXISTS idx_erid_token ON erid_registrations(erid_token);

-- ============================================================
-- Audiences
-- ============================================================
CREATE TABLE IF NOT EXISTS audiences (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name                TEXT NOT NULL,
    platforms           JSONB DEFAULT '[]',
    external_ids        JSONB DEFAULT '{}',
    member_count        INTEGER DEFAULT 0,
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'active', 'error', 'expired')),
    lookalike_source_id UUID REFERENCES audiences(id),
    lookalike_ratio     NUMERIC(4, 3),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- Audience Members (hashes only — ФЗ-152)
-- Raw PII is NEVER stored here or anywhere in this DB.
-- Hashes are stored for deduplication and ФЗ-152 compliance audit.
-- Purged after AUDIENCE_RETENTION_DAYS (default 30) by a scheduled task.
-- ============================================================
CREATE TABLE IF NOT EXISTS audience_members (
    id              BIGSERIAL PRIMARY KEY,
    audience_id     UUID NOT NULL REFERENCES audiences(id) ON DELETE CASCADE,
    hash_value      TEXT NOT NULL,
    platform        TEXT NOT NULL,
    inserted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (audience_id, hash_value, platform)
);

CREATE INDEX IF NOT EXISTS idx_audience_members_audience ON audience_members(audience_id);
CREATE INDEX IF NOT EXISTS idx_audience_members_inserted ON audience_members(inserted_at);

-- ============================================================
-- Insights Daily (partitioned by month)
-- Unified table for all platform metrics.
-- ============================================================
CREATE TABLE IF NOT EXISTS insights_daily (
    id                  BIGSERIAL,
    date                DATE NOT NULL,
    platform            TEXT NOT NULL CHECK (platform IN ('meta', 'vk', 'telegram', 'linkedin', 'tiktok')),
    campaign_id         UUID REFERENCES campaigns(id),
    external_campaign_id TEXT,
    campaign_name       TEXT,
    adset_id            UUID,
    impressions         BIGINT DEFAULT 0,
    clicks              BIGINT DEFAULT 0,
    spend_usd           NUMERIC(14, 4) DEFAULT 0,
    conversions         INTEGER DEFAULT 0,
    revenue_usd         NUMERIC(14, 4) DEFAULT 0,
    reach               BIGINT,
    video_views         BIGINT,
    raw_platform_data   JSONB DEFAULT '{}',
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (date, platform, external_campaign_id)
) PARTITION BY RANGE (date);

-- Create partitions for 2026 months
CREATE TABLE IF NOT EXISTS insights_daily_2026_01 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_02 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_03 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_04 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_05 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_06 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_07 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_08 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_09 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_10 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_11 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE IF NOT EXISTS insights_daily_2026_12 PARTITION OF insights_daily
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

CREATE INDEX IF NOT EXISTS idx_insights_platform_date ON insights_daily(platform, date);
CREATE INDEX IF NOT EXISTS idx_insights_campaign ON insights_daily(campaign_id) WHERE campaign_id IS NOT NULL;

-- ============================================================
-- Audience retention purge function (ФЗ-152 compliance)
-- Run via pg_cron or external scheduler:
--   SELECT purge_expired_audience_members();
-- ============================================================
CREATE OR REPLACE FUNCTION purge_expired_audience_members()
RETURNS INTEGER AS $$
DECLARE
    deleted INTEGER;
BEGIN
    DELETE FROM audience_members
    WHERE inserted_at < NOW() - (current_setting('app.audience_retention_days', true)::INTEGER || ' days')::INTERVAL;
    GET DIAGNOSTICS deleted = ROW_COUNT;
    RETURN deleted;
END;
$$ LANGUAGE plpgsql;

-- Default retention setting (override with SET app.audience_retention_days = 30)
ALTER DATABASE social_targeting SET "app.audience_retention_days" = '30';
