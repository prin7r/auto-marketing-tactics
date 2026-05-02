-- =============================================================================
-- Programmatic RTB — impl-1 Schema
-- Blueprint: V12 Performance-Programmatic Hybrid
-- =============================================================================
-- Run order: this file first (001), then 002-views.sql
--
-- Database layout:
--   ClickHouse (rtb DB): bid_requests, impressions, conversions, audiences
--   PostgreSQL  (rtb DB): campaigns, placements, alerts, audit_log, audience_sync_queue
-- =============================================================================

-- [CLICKHOUSE] ------------------------------------------------------------------
-- ClickHouse: bid-log store (sub-second analytics, columnar compression)
-- Apply via: clickhouse-client --multiquery < 001-schema.sql
-- NOTE: ClickHouse sections are delimited by [CLICKHOUSE] / [/CLICKHOUSE] markers
-- -------------------------------------------------------------------------------

CREATE DATABASE IF NOT EXISTS rtb;

-- Bid Requests: raw OpenRTB 2.6 bid request log
-- Partitioned by day for fast time-range queries
CREATE TABLE IF NOT EXISTS rtb.bid_requests
(
    bid_id          String,
    received_at     DateTime DEFAULT now(),
    domain          LowCardinality(String),
    page            String,
    imp_type        LowCardinality(String),  -- display | video | native
    bid_floor       Float32 DEFAULT 0,
    bid_floor_cur   LowCardinality(String) DEFAULT 'USD',
    has_uid2        UInt8 DEFAULT 0,         -- 1 = UID 2.0 token present
    has_rampid      UInt8 DEFAULT 0,         -- 1 = RampID present
    has_cookie      UInt8 DEFAULT 0,         -- 1 = buyer UID cookie present
    topics_count    UInt8 DEFAULT 0,         -- Topics API cohort signals count
    gdpr_applies    UInt8 DEFAULT 0,
    coppa           UInt8 DEFAULT 0,
    country         LowCardinality(String),
    device_type     UInt8 DEFAULT 0,         -- 1=mobile, 2=tablet, 3=desktop, 4=CTV
    schain_hops     UInt8 DEFAULT 0,         -- supply chain depth
    schain_complete UInt8 DEFAULT 0,
    auction_type    UInt8 DEFAULT 2,         -- 1=first-price, 2=second-price
    tmax            UInt16 DEFAULT 0,        -- bid timeout ms
    pmp_deals       UInt8 DEFAULT 0,         -- number of PMP deals in request
    INDEX idx_domain domain TYPE bloom_filter(0.01) GRANULARITY 4,
    INDEX idx_uid2   has_uid2 TYPE minmax GRANULARITY 4
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(received_at)
ORDER BY (received_at, domain, bid_id)
TTL received_at + INTERVAL 6 MONTH DELETE
SETTINGS index_granularity = 8192;

-- Impressions: served impressions aggregated at placement level (from DV360 / TTD reports)
CREATE TABLE IF NOT EXISTS rtb.impressions
(
    date                  Date,
    dsp                   LowCardinality(String),   -- dv360 | ttd | mytarget
    campaign_id           String,
    placement_id          String,
    creative_type         LowCardinality(String),   -- display | video | native
    impressions           UInt64 DEFAULT 0,
    clicks                UInt64 DEFAULT 0,
    spend_usd             Float64 DEFAULT 0,
    cpm                   Float32 DEFAULT 0,
    conversions           UInt32 DEFAULT 0,
    viewable_impressions  UInt64 DEFAULT 0,
    video_views           UInt64 DEFAULT 0,
    ctr                   Float32 MATERIALIZED if(impressions > 0, clicks / impressions, 0),
    viewability_rate      Float32 MATERIALIZED if(impressions > 0, viewable_impressions / impressions, 0)
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (date, dsp, campaign_id, placement_id)
SETTINGS index_granularity = 8192;

-- Conversions: multi-touch attribution output (from Rockerbox)
CREATE TABLE IF NOT EXISTS rtb.conversions
(
    date                    Date,
    channel                 LowCardinality(String),
    utm_source              LowCardinality(String),
    utm_medium              LowCardinality(String),
    utm_campaign            String,
    conversions_linear      Float64 DEFAULT 0,
    conversions_last_touch  Float64 DEFAULT 0,
    conversions_first_touch Float64 DEFAULT 0,
    conversions_u_shape     Float64 DEFAULT 0,
    revenue_linear          Float64 DEFAULT 0,
    spend_usd               Float64 DEFAULT 0,
    roas_linear             Float32 MATERIALIZED if(spend_usd > 0, revenue_linear / spend_usd, 0)
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(date)
ORDER BY (date, channel, utm_source, utm_campaign)
SETTINGS index_granularity = 8192;

-- Audiences: audience size history (DV360 Customer Match + MyTarget custom audiences)
CREATE TABLE IF NOT EXISTS rtb.audiences
(
    snapshot_date   Date,
    dsp             LowCardinality(String),
    audience_id     String,
    audience_name   String,
    member_count    UInt64 DEFAULT 0,
    status          LowCardinality(String)  -- active | building | error
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(snapshot_date)
ORDER BY (snapshot_date, dsp, audience_id)
SETTINGS index_granularity = 8192;

-- [/CLICKHOUSE] ----------------------------------------------------------------

-- PostgreSQL: campaign metadata, operational state, alerts, audit
-- Apply via: psql -d rtb -f 001-schema.sql
-- -------------------------------------------------------------------------------

-- Campaigns: top-level campaign registry (cross-DSP)
CREATE TABLE IF NOT EXISTS campaigns (
    id              SERIAL PRIMARY KEY,
    campaign_key    VARCHAR(100) UNIQUE NOT NULL,
    name            VARCHAR(255) NOT NULL,
    dsp             VARCHAR(50) NOT NULL,             -- dv360 | ttd | mytarget
    external_id     VARCHAR(255),                     -- DSP-side campaign/advertiser ID
    status          VARCHAR(50) DEFAULT 'active',     -- active | paused | ended
    budget_usd      NUMERIC(12, 2),
    daily_budget_usd NUMERIC(12, 2),
    start_date      DATE,
    end_date        DATE,
    objective       VARCHAR(100),                     -- awareness | consideration | conversion
    -- Identity config
    uid2_enabled    BOOLEAN DEFAULT FALSE,
    rampid_enabled  BOOLEAN DEFAULT FALSE,
    customer_match_enabled BOOLEAN DEFAULT FALSE,
    -- Attribution
    attribution_model VARCHAR(50) DEFAULT 'linear',   -- linear | last_touch | u_shape
    view_through_window_days INT DEFAULT 7,
    click_through_window_days INT DEFAULT 30,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Placements: line items / ad groups within campaigns
CREATE TABLE IF NOT EXISTS placements (
    id              SERIAL PRIMARY KEY,
    campaign_id     INT REFERENCES campaigns(id) ON DELETE CASCADE,
    placement_key   VARCHAR(150) UNIQUE NOT NULL,
    name            VARCHAR(255),
    external_id     VARCHAR(255),                     -- DSP-side line item ID
    status          VARCHAR(50) DEFAULT 'active',
    placement_type  VARCHAR(50),                      -- display | video | native | ctv
    targeting_type  VARCHAR(100),                     -- prospecting | retargeting | lookalike
    bid_strategy    VARCHAR(100),                     -- cpm | vcpm | cpc | target_cpa
    bid_amount_usd  NUMERIC(8, 4),
    -- Brand safety
    brand_safety_tier VARCHAR(20) DEFAULT 'standard', -- standard | strict | custom
    dv_segment_id   VARCHAR(100),                     -- DoubleVerify segment ID
    -- Pacing
    daily_cap_usd   NUMERIC(10, 2),
    impression_goal INT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Alerts: CPM spike events and other guardrail triggers
CREATE TABLE IF NOT EXISTS alerts (
    id              SERIAL PRIMARY KEY,
    alert_type      VARCHAR(100) NOT NULL,            -- cpm_spike | brand_safety | budget_pacing
    dsp             VARCHAR(50) NOT NULL,
    campaign_id     INT REFERENCES campaigns(id),
    placement_id    VARCHAR(255),                     -- DSP-side placement ID
    current_cpm     NUMERIC(8, 4),
    baseline_cpm    NUMERIC(8, 4),
    ratio           NUMERIC(6, 3),
    impressions     BIGINT,
    severity        VARCHAR(20) DEFAULT 'warning',    -- info | warning | critical
    status          VARCHAR(50) DEFAULT 'open',       -- open | paused | resolved | ignored
    actioned_at     TIMESTAMPTZ,
    resolved_at     TIMESTAMPTZ,
    resolved_by     VARCHAR(100),
    notes           TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Audit Log: immutable record of all system actions (API calls, status changes, syncs)
CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGSERIAL PRIMARY KEY,
    event_type      VARCHAR(100) NOT NULL,
    entity_type     VARCHAR(100),                     -- campaign | placement | audience | alert
    entity_id       VARCHAR(255),
    actor           VARCHAR(100) DEFAULT 'n8n',
    details         JSONB,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- Audience Sync Queue: tracks CDP→DSP sync state
CREATE TABLE IF NOT EXISTS audience_sync_queue (
    id              SERIAL PRIMARY KEY,
    user_id         VARCHAR(255) NOT NULL,
    audience_name   VARCHAR(255) NOT NULL,
    action          VARCHAR(20) NOT NULL,             -- add | remove
    email_hash      VARCHAR(64),                      -- SHA-256
    phone_hash      VARCHAR(64),                      -- SHA-256
    synced_dv360    BOOLEAN DEFAULT FALSE,
    synced_mytarget BOOLEAN DEFAULT FALSE,
    synced_ttd      BOOLEAN DEFAULT FALSE,
    synced_at       TIMESTAMPTZ,
    error           TEXT,
    retry_count     INT DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (user_id, audience_name)
);

-- ─── Indexes ─────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_campaigns_dsp ON campaigns(dsp);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status);
CREATE INDEX IF NOT EXISTS idx_placements_campaign ON placements(campaign_id);
CREATE INDEX IF NOT EXISTS idx_placements_status ON placements(status);
CREATE INDEX IF NOT EXISTS idx_alerts_type_status ON alerts(alert_type, status);
CREATE INDEX IF NOT EXISTS idx_alerts_created ON alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audience_queue_unsynced ON audience_sync_queue(synced_dv360, synced_mytarget) WHERE synced_dv360 = FALSE OR synced_mytarget = FALSE;

-- ─── Auto-update trigger for updated_at ──────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS campaigns_updated_at ON campaigns;
CREATE TRIGGER campaigns_updated_at
    BEFORE UPDATE ON campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS placements_updated_at ON placements;
CREATE TRIGGER placements_updated_at
    BEFORE UPDATE ON placements
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS audience_queue_updated_at ON audience_sync_queue;
CREATE TRIGGER audience_queue_updated_at
    BEFORE UPDATE ON audience_sync_queue
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
