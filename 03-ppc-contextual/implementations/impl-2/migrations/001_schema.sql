-- PPC Contextual impl-2 — Base Schema
-- PostgreSQL 16+
-- Partitioned performance_daily by month for efficient time-range queries

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for GIN text search

-- ─── Campaigns ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS campaigns (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id         TEXT,                          -- platform-native campaign ID
    platform            TEXT,                          -- 'google' | 'yandex' | 'bing'
    name                TEXT NOT NULL,
    status              TEXT NOT NULL DEFAULT 'draft', -- draft | active | paused | archived
    platforms           TEXT[],                        -- ['google', 'yandex'] for unified campaigns
    objective           TEXT,                          -- conversions | leads | traffic | brand_awareness
    channel_type        TEXT,                          -- SEARCH | SHOPPING | PERFORMANCE_MAX | etc
    bidding_strategy    TEXT,
    budget_daily_rub    NUMERIC(15, 2),
    budget_micros       BIGINT,                        -- platform-native budget in micros
    target_cpa_rub      NUMERIC(10, 2),
    target_roas         NUMERIC(8, 4),
    erid_token          TEXT,                          -- REQUIRED for RU creatives (ФЗ-38)
    google_campaign_id  TEXT,
    yandex_campaign_id  TEXT,
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (platform, external_id)
);

CREATE INDEX IF NOT EXISTS idx_campaigns_platform   ON campaigns (platform);
CREATE INDEX IF NOT EXISTS idx_campaigns_status     ON campaigns (status);
CREATE INDEX IF NOT EXISTS idx_campaigns_erid       ON campaigns (erid_token) WHERE erid_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_campaigns_name_trgm  ON campaigns USING GIN (name gin_trgm_ops);

-- ─── Ad Groups ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ad_groups (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform              TEXT NOT NULL,
    external_id           TEXT NOT NULL,
    campaign_id           UUID REFERENCES campaigns (id) ON DELETE CASCADE,
    campaign_external_id  TEXT,
    name                  TEXT NOT NULL,
    status                TEXT NOT NULL DEFAULT 'enabled',
    default_bid_micros    BIGINT,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (platform, external_id)
);

CREATE INDEX IF NOT EXISTS idx_ad_groups_campaign   ON ad_groups (campaign_id);
CREATE INDEX IF NOT EXISTS idx_ad_groups_platform   ON ad_groups (platform);

-- ─── Ads ────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ads (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform         TEXT NOT NULL,
    external_id      TEXT NOT NULL,
    ad_group_id      UUID REFERENCES ad_groups (id) ON DELETE CASCADE,
    type             TEXT,              -- RSA | RESPONSIVE_DISPLAY | TEXT | etc
    status           TEXT NOT NULL DEFAULT 'enabled',
    headlines        TEXT[],
    descriptions     TEXT[],
    final_url        TEXT,
    erid_token       TEXT,             -- creative-level ERID (ФЗ-38)
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (platform, external_id)
);

CREATE INDEX IF NOT EXISTS idx_ads_ad_group         ON ads (ad_group_id);
CREATE INDEX IF NOT EXISTS idx_ads_erid             ON ads (erid_token) WHERE erid_token IS NOT NULL;

-- ─── Keywords ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS keywords (
    id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    platform              TEXT NOT NULL,
    external_keyword_id   TEXT NOT NULL,
    text                  TEXT NOT NULL,
    match_type            TEXT,               -- broad | phrase | exact
    status                TEXT NOT NULL DEFAULT 'enabled',
    campaign_external_id  TEXT,
    ad_group_id           TEXT,
    current_bid_micros    BIGINT DEFAULT 0,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (platform, external_keyword_id)
);

CREATE INDEX IF NOT EXISTS idx_keywords_platform    ON keywords (platform);
CREATE INDEX IF NOT EXISTS idx_keywords_status      ON keywords (status);
CREATE INDEX IF NOT EXISTS idx_keywords_campaign    ON keywords (campaign_external_id);
CREATE INDEX IF NOT EXISTS idx_keywords_text_trgm   ON keywords USING GIN (text gin_trgm_ops);

-- ─── Performance Daily (partitioned by month) ────────────────────────────

CREATE TABLE IF NOT EXISTS performance_daily (
    id                        UUID DEFAULT gen_random_uuid(),
    campaign_id               UUID REFERENCES campaigns (id) ON DELETE SET NULL,
    keyword_id                UUID REFERENCES keywords (id) ON DELETE SET NULL,
    platform                  TEXT NOT NULL,
    date                      DATE NOT NULL,
    impressions               BIGINT NOT NULL DEFAULT 0,
    clicks                    BIGINT NOT NULL DEFAULT 0,
    cost_micros               BIGINT NOT NULL DEFAULT 0,   -- in platform micros (RUB or USD × 1e6)
    conversions               NUMERIC(10, 2) DEFAULT 0,
    conversion_value_micros   BIGINT DEFAULT 0,
    cpa                       NUMERIC(15, 2),              -- cost / conversions
    roas                      NUMERIC(10, 4),              -- conversion_value / cost
    ctr_pct                   NUMERIC(6, 4),               -- clicks / impressions × 100
    avg_cpc_micros            BIGINT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, date),
    UNIQUE (campaign_id, date, platform),
    UNIQUE (keyword_id, date, platform)
) PARTITION BY RANGE (date);

-- Create monthly partitions for 2026 (extend as needed)
CREATE TABLE IF NOT EXISTS performance_daily_2026_01 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_02 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_03 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_04 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_05 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_06 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_07 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_08 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-08-01') TO ('2026-09-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_09 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-09-01') TO ('2026-10-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_10 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-10-01') TO ('2026-11-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_11 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-11-01') TO ('2026-12-01');
CREATE TABLE IF NOT EXISTS performance_daily_2026_12 PARTITION OF performance_daily
    FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');

-- Indexes on partitioned table
CREATE INDEX IF NOT EXISTS idx_perf_daily_date      ON performance_daily (date DESC);
CREATE INDEX IF NOT EXISTS idx_perf_daily_campaign  ON performance_daily (campaign_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_perf_daily_keyword   ON performance_daily (keyword_id, date DESC);
CREATE INDEX IF NOT EXISTS idx_perf_daily_platform  ON performance_daily (platform, date DESC);

-- ─── Negative Keywords ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS negative_keywords (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword      TEXT NOT NULL UNIQUE,
    platforms    TEXT[] NOT NULL DEFAULT '{}',
    campaign_id  TEXT,
    source       TEXT NOT NULL DEFAULT 'manual', -- manual | sqr_mining | api
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_negatives_keyword    ON negative_keywords USING GIN (keyword gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_negatives_platforms  ON negative_keywords USING GIN (platforms);

-- ─── Bid Rules ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS bid_rules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    platform        TEXT NOT NULL DEFAULT 'all',  -- google | yandex | all
    campaign_id     TEXT,
    condition_json  JSONB NOT NULL,
    action_json     JSONB NOT NULL,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    last_run_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bid_rules_active     ON bid_rules (is_active) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_bid_rules_platform   ON bid_rules (platform);
CREATE INDEX IF NOT EXISTS idx_bid_rules_cond       ON bid_rules USING GIN (condition_json);

-- ─── Bid Audit Log ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS bid_audit_log (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword_id        UUID REFERENCES keywords (id) ON DELETE SET NULL,
    platform          TEXT NOT NULL,
    old_bid_micros    BIGINT NOT NULL,
    new_bid_micros    BIGINT NOT NULL,
    rule_id           UUID REFERENCES bid_rules (id) ON DELETE SET NULL,
    reason            TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bid_audit_keyword    ON bid_audit_log (keyword_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bid_audit_created    ON bid_audit_log (created_at DESC);

-- ─── ERID Registrations ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS erid_registrations (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    internal_id      TEXT NOT NULL UNIQUE,         -- your creative identifier
    platform         TEXT NOT NULL,                -- google | yandex | bing | other
    advertiser_inn   TEXT NOT NULL,
    advertiser_name  TEXT NOT NULL,
    erid_token       TEXT,                         -- issued by ОРД
    registration_id  TEXT,                         -- ОРД internal registration ID
    mediator_ref     TEXT,                         -- provider:registration_id
    status           TEXT NOT NULL DEFAULT 'pending', -- pending | registered | rejected | failed | expired
    error_message    TEXT,
    creative_text    TEXT,
    target_url       TEXT,
    start_date       DATE,
    end_date         DATE,
    budget_rub       NUMERIC(15, 2),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_erid_status          ON erid_registrations (status);
CREATE INDEX IF NOT EXISTS idx_erid_platform        ON erid_registrations (platform);
CREATE INDEX IF NOT EXISTS idx_erid_token           ON erid_registrations (erid_token) WHERE erid_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_erid_inn             ON erid_registrations (advertiser_inn);

-- ─── PMax Rotation Log ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pmax_rotation_log (
    id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_group_resource_name   TEXT NOT NULL UNIQUE,
    asset_ctr                   NUMERIC(8, 6),
    account_avg_ctr             NUMERIC(8, 6),
    status                      TEXT NOT NULL DEFAULT 'pending_review',
    applied_at                  TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
