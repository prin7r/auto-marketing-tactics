-- =============================================================================
-- Retargeting Performance Pipeline — PostgreSQL Schema
-- =============================================================================
-- Run: docker exec -i retargeting-postgres psql -U postgres -d retargetdb < sql/001-schema.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- catalog_products — synchronized product feed (Shopify source of truth)
-- =============================================================================
CREATE TABLE IF NOT EXISTS catalog_products (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shopify_product_id  TEXT NOT NULL,
  shopify_variant_id  TEXT NOT NULL UNIQUE,
  sku                 TEXT,
  title               TEXT NOT NULL,
  description         TEXT DEFAULT '',
  brand               TEXT DEFAULT '',
  category            TEXT DEFAULT 'General',
  price_usd           NUMERIC(12,2) NOT NULL CHECK (price_usd >= 0),
  sale_price_usd      NUMERIC(12,2),
  availability        TEXT NOT NULL DEFAULT 'in stock'
                        CHECK (availability IN ('in stock', 'out of stock', 'preorder')),
  inventory_qty       INTEGER DEFAULT 0,
  image_url           TEXT,
  product_url         TEXT NOT NULL,
  gtin                TEXT,
  weight_kg           NUMERIC(8,3),
  -- Feed sync status per channel
  meta_synced_at      TIMESTAMPTZ,
  google_synced_at    TIMESTAMPTZ,
  yandex_synced_at    TIMESTAMPTZ,
  synced_at           TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW(),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catalog_variant ON catalog_products (shopify_variant_id);
CREATE INDEX IF NOT EXISTS idx_catalog_product ON catalog_products (shopify_product_id);
CREATE INDEX IF NOT EXISTS idx_catalog_availability ON catalog_products (availability);
CREATE INDEX IF NOT EXISTS idx_catalog_category ON catalog_products (category);

-- =============================================================================
-- retargeting_audiences — hashed 1P identity segments per channel
-- =============================================================================
CREATE TABLE IF NOT EXISTS retargeting_audiences (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source      TEXT NOT NULL,   -- 'shopify_cart_abandon', 'klaviyo_list', 'crm_upload', etc.
  external_id TEXT NOT NULL,   -- cart token, customer ID, etc.
  email_hash  TEXT,            -- SHA-256 lowercase email
  phone_hash  TEXT,            -- SHA-256 E.164 phone
  segment     TEXT NOT NULL,   -- 'abandoned_cart', 'purchaser', 'viewer_7d', 'winback_90d'
  market      TEXT NOT NULL DEFAULT 'global'
                CHECK (market IN ('ru', 'global', 'both')),
  payload     JSONB DEFAULT '{}'::jsonb,
  -- Sync status per platform
  meta_uploaded_at    TIMESTAMPTZ,
  google_uploaded_at  TIMESTAMPTZ,
  yandex_uploaded_at  TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source, external_id)
);

CREATE INDEX IF NOT EXISTS idx_audiences_segment ON retargeting_audiences (segment);
CREATE INDEX IF NOT EXISTS idx_audiences_market ON retargeting_audiences (market);
CREATE INDEX IF NOT EXISTS idx_audiences_email_hash ON retargeting_audiences (email_hash);

-- =============================================================================
-- conversions — approved CPA conversions (post-fraud-filter)
-- =============================================================================
CREATE TABLE IF NOT EXISTS conversions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source          TEXT NOT NULL CHECK (source IN ('admitad', 'impact', 'direct', 'meta', 'google', 'yandex')),
  click_id        TEXT,
  order_id        TEXT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL,
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  fraud_score     SMALLINT DEFAULT 0 CHECK (fraud_score BETWEEN 0 AND 100),
  approved_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Attribution
  campaign_id     TEXT,
  ad_set_id       TEXT,
  ad_id           TEXT,
  -- Payout tracking
  payout_amount   NUMERIC(12,2),
  payout_currency CHAR(3),
  payout_status   TEXT DEFAULT 'pending'
                    CHECK (payout_status IN ('pending', 'approved', 'paid', 'rejected', 'refunded')),
  payout_due_at   TIMESTAMPTZ DEFAULT NOW() + INTERVAL '14 days',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversions_source ON conversions (source);
CREATE INDEX IF NOT EXISTS idx_conversions_order ON conversions (order_id);
CREATE INDEX IF NOT EXISTS idx_conversions_approved ON conversions (approved_at);
CREATE INDEX IF NOT EXISTS idx_conversions_payout_status ON conversions (payout_status);

-- =============================================================================
-- postbacks — raw incoming CPA postbacks (before fraud filter)
-- =============================================================================
CREATE TABLE IF NOT EXISTS postbacks (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source          TEXT NOT NULL CHECK (source IN ('admitad', 'impact')),
  click_id        TEXT NOT NULL,
  order_id        TEXT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL,
  currency        CHAR(3) NOT NULL DEFAULT 'USD',
  status          TEXT DEFAULT 'pending'
                    CHECK (status IN ('pending', 'approved', 'rejected')),
  -- Fraud assessment
  fraud_status    TEXT DEFAULT 'pending'
                    CHECK (fraud_status IN ('pending', 'approve', 'review', 'block')),
  fraud_score     SMALLINT DEFAULT 0,
  fraud_signals   JSONB DEFAULT '[]'::jsonb,
  -- IP/UA context
  client_ip       TEXT,
  user_agent      TEXT,
  -- IPQS enrichment
  ipqs_score      SMALLINT,
  ipqs_proxy      BOOLEAN DEFAULT FALSE,
  ipqs_vpn        BOOLEAN DEFAULT FALSE,
  ipqs_tor        BOOLEAN DEFAULT FALSE,
  -- Timing
  received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at    TIMESTAMPTZ,
  UNIQUE (source, click_id, order_id)
);

CREATE INDEX IF NOT EXISTS idx_postbacks_fraud_status ON postbacks (fraud_status);
CREATE INDEX IF NOT EXISTS idx_postbacks_source ON postbacks (source);
CREATE INDEX IF NOT EXISTS idx_postbacks_received_at ON postbacks (received_at);
CREATE INDEX IF NOT EXISTS idx_postbacks_client_ip ON postbacks (client_ip);
CREATE INDEX IF NOT EXISTS idx_postbacks_order_id ON postbacks (order_id);

-- =============================================================================
-- fraud_flags — blocked/flagged postbacks for audit and reporting
-- =============================================================================
CREATE TABLE IF NOT EXISTS fraud_flags (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source          TEXT NOT NULL,
  click_id        TEXT,
  order_id        TEXT,
  client_ip       TEXT,
  user_agent      TEXT,
  fraud_score     SMALLINT NOT NULL,
  fraud_signals   JSONB DEFAULT '[]'::jsonb,
  decision        TEXT NOT NULL CHECK (decision IN ('block', 'review')),
  -- Auto-block IP if score > 90
  ip_blocked      BOOLEAN DEFAULT FALSE,
  ip_blocked_at   TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fraud_flags_client_ip ON fraud_flags (client_ip);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_decision ON fraud_flags (decision);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_created_at ON fraud_flags (created_at);
-- Shared IP blocklist — query this before approving any new postback from same IP
CREATE INDEX IF NOT EXISTS idx_fraud_flags_ip_blocked ON fraud_flags (client_ip) WHERE ip_blocked = TRUE;

-- =============================================================================
-- audit_log — immutable event log for all workflow actions
-- =============================================================================
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL PRIMARY KEY,
  event_type  TEXT NOT NULL,
  entity_type TEXT,
  entity_id   TEXT,
  payload     JSONB DEFAULT '{}'::jsonb,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_event_type ON audit_log (event_type);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_log (created_at);

-- Auto-update triggers
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_catalog_products_updated
  BEFORE UPDATE ON catalog_products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_retargeting_audiences_updated
  BEFORE UPDATE ON retargeting_audiences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- =============================================================================
-- CLICKHOUSE START
-- ClickHouse tables for click/impression event log (high-volume stream)
-- Apply via: clickhouse-client --multiline
-- =============================================================================

CREATE DATABASE IF NOT EXISTS retargeting;

-- clicks: raw click-through events from all platforms
CREATE TABLE IF NOT EXISTS retargeting.clicks (
  event_id        String,
  click_id        String,
  platform        LowCardinality(String),  -- 'meta', 'google', 'yandex', 'admitad', 'impact'
  campaign_id     String,
  ad_set_id       String,
  ad_id           String,
  user_hash       String,   -- SHA-256 hashed email (if known)
  client_ip       String,
  user_agent      String,
  country_code    LowCardinality(String),
  device_type     LowCardinality(String),  -- 'mobile', 'desktop', 'tablet'
  os              LowCardinality(String),
  event_time      DateTime('Europe/Moscow'),
  -- Derived
  is_bot          UInt8 DEFAULT 0,
  fraud_score     UInt8 DEFAULT 0
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(event_time)
ORDER BY (platform, event_time, click_id)
TTL event_time + INTERVAL 90 DAY;

-- impressions: ad impression events
CREATE TABLE IF NOT EXISTS retargeting.impressions (
  event_id        String,
  user_hash       String,
  platform        LowCardinality(String),
  campaign_id     String,
  ad_id           String,
  country_code    LowCardinality(String),
  device_type     LowCardinality(String),
  event_time      DateTime('Europe/Moscow')
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(event_time)
ORDER BY (user_hash, platform, event_time)
TTL event_time + INTERVAL 90 DAY;

-- CLICKHOUSE END
