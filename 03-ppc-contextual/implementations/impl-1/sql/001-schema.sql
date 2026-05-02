-- 001-schema.sql
-- PostgreSQL schema for PPC Dual-Stack (Yandex+Google) automation.
-- Blueprint: Variant 2 — Dual-Stack Yandex+Google RU+СНГ
-- Applied automatically by docker-compose on first postgres start.

-- ─── Extensions ──────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for fuzzy keyword search

-- ─── Platforms enum ───────────────────────────────────────────────────────────

CREATE TYPE platform_enum AS ENUM ('google', 'yandex', 'microsoft', 'both');
CREATE TYPE campaign_status_enum AS ENUM ('enabled', 'paused', 'removed', 'unknown');
CREATE TYPE bid_strategy_enum AS ENUM (
  'target_roas', 'target_cpa', 'maximize_conversions',
  'maximize_conversion_value', 'manual_cpc', 'enhanced_cpc',
  'target_impression_share', 'cpv', 'unknown'
);

-- ─── campaigns ────────────────────────────────────────────────────────────────

CREATE TABLE campaigns (
  id                BIGSERIAL PRIMARY KEY,
  platform          platform_enum NOT NULL,
  external_id       TEXT NOT NULL,                -- Google Ads campaign ID or Яндекс.Директ CampaignId
  name              TEXT NOT NULL,
  status            campaign_status_enum NOT NULL DEFAULT 'enabled',
  bid_strategy      bid_strategy_enum NOT NULL DEFAULT 'unknown',
  target_roas       NUMERIC(8, 4),               -- tROAS target (if applicable)
  target_cpa        NUMERIC(12, 4),              -- tCPA target in account currency
  daily_budget      NUMERIC(14, 4),              -- daily budget in account currency
  currency          CHAR(3) NOT NULL DEFAULT 'RUB',
  labels            TEXT[],                      -- campaign labels / tags
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (platform, external_id)
);

CREATE INDEX idx_campaigns_platform ON campaigns (platform);
CREATE INDEX idx_campaigns_status ON campaigns (status);
CREATE INDEX idx_campaigns_name_trgm ON campaigns USING GIN (name gin_trgm_ops);

-- ─── ad_groups ────────────────────────────────────────────────────────────────

CREATE TABLE ad_groups (
  id                BIGSERIAL PRIMARY KEY,
  campaign_id       BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  external_id       TEXT NOT NULL,
  name              TEXT NOT NULL,
  status            campaign_status_enum NOT NULL DEFAULT 'enabled',
  default_bid       NUMERIC(12, 4),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campaign_id, external_id)
);

CREATE INDEX idx_ad_groups_campaign ON ad_groups (campaign_id);

-- ─── ads ──────────────────────────────────────────────────────────────────────

CREATE TABLE ads (
  id                BIGSERIAL PRIMARY KEY,
  ad_group_id       BIGINT NOT NULL REFERENCES ad_groups(id) ON DELETE CASCADE,
  external_id       TEXT NOT NULL,
  ad_type           TEXT NOT NULL,               -- 'responsive_search_ad', 'text_ad', 'responsive_display_ad'
  status            campaign_status_enum NOT NULL DEFAULT 'enabled',
  -- Headlines (RSA: up to 15)
  headlines         JSONB,                       -- [{text, pinPosition}]
  -- Descriptions (RSA: up to 4)
  descriptions      JSONB,                       -- [{text, pinPosition}]
  display_url       TEXT,
  final_url         TEXT,
  quality_score     SMALLINT CHECK (quality_score BETWEEN 1 AND 10),
  generated_by_ai   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (ad_group_id, external_id)
);

CREATE INDEX idx_ads_ad_group ON ads (ad_group_id);
CREATE INDEX idx_ads_ai_generated ON ads (generated_by_ai) WHERE generated_by_ai = TRUE;

-- ─── keywords ────────────────────────────────────────────────────────────────

CREATE TABLE keywords (
  id                BIGSERIAL PRIMARY KEY,
  ad_group_id       BIGINT NOT NULL REFERENCES ad_groups(id) ON DELETE CASCADE,
  external_id       TEXT,
  text              TEXT NOT NULL,
  match_type        TEXT NOT NULL,               -- 'EXACT', 'PHRASE', 'BROAD'
  status            campaign_status_enum NOT NULL DEFAULT 'enabled',
  bid               NUMERIC(12, 4),
  quality_score     SMALLINT CHECK (quality_score BETWEEN 1 AND 10),
  is_negative       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_keywords_ad_group ON keywords (ad_group_id);
CREATE INDEX idx_keywords_negative ON keywords (is_negative) WHERE is_negative = TRUE;
CREATE INDEX idx_keywords_text_trgm ON keywords USING GIN (text gin_trgm_ops);

-- ─── bid_rules ────────────────────────────────────────────────────────────────

CREATE TABLE bid_rules (
  id                BIGSERIAL PRIMARY KEY,
  name              TEXT NOT NULL,
  platform          platform_enum NOT NULL,
  is_active         BOOLEAN NOT NULL DEFAULT TRUE,
  -- Conditions
  min_roas_7d       NUMERIC(8, 4),              -- trigger if ROAS below this
  max_roas_7d       NUMERIC(8, 4),              -- trigger if ROAS above this
  min_spend_7d      NUMERIC(12, 4),             -- minimum spend before rule fires
  -- Actions
  action_type       TEXT NOT NULL,              -- 'increase_bid', 'decrease_bid', 'pause', 'increase_budget'
  adjustment_pct    NUMERIC(6, 2),              -- percentage change
  max_bid_cap       NUMERIC(12, 4),             -- absolute maximum bid after adjustment
  min_bid_floor     NUMERIC(12, 4),             -- absolute minimum bid after adjustment
  daily_budget_cap_multiplier NUMERIC(5, 2) DEFAULT 1.5,
  -- Scheduling
  run_schedule      TEXT DEFAULT '0 * * * *',   -- cron expression
  last_run_at       TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bid_rules_active ON bid_rules (is_active) WHERE is_active = TRUE;
CREATE INDEX idx_bid_rules_platform ON bid_rules (platform);

-- ─── daily_spend ─────────────────────────────────────────────────────────────

CREATE TABLE daily_spend (
  id                BIGSERIAL PRIMARY KEY,
  campaign_id       BIGINT NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  spend_date        DATE NOT NULL,
  impressions       BIGINT NOT NULL DEFAULT 0,
  clicks            BIGINT NOT NULL DEFAULT 0,
  cost              NUMERIC(14, 4) NOT NULL DEFAULT 0,
  conversions       NUMERIC(10, 4) NOT NULL DEFAULT 0,
  conversion_value  NUMERIC(14, 4) NOT NULL DEFAULT 0,
  roas              NUMERIC(10, 4),             -- computed: conversion_value / cost
  average_cpc       NUMERIC(12, 4),             -- computed: cost / clicks
  ctr               NUMERIC(8, 6),              -- computed: clicks / impressions
  fetched_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (campaign_id, spend_date)
);

CREATE INDEX idx_daily_spend_campaign_date ON daily_spend (campaign_id, spend_date DESC);
CREATE INDEX idx_daily_spend_date ON daily_spend (spend_date DESC);

-- ─── audit_log ────────────────────────────────────────────────────────────────
-- Every automated write operation must be logged here.
-- Schema must not be changed without migrating existing rows.

CREATE TABLE audit_log (
  id                BIGSERIAL PRIMARY KEY,
  event_time        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  entity_type       TEXT NOT NULL,              -- 'campaign', 'ad_group', 'keyword', 'negative_keyword', 'feed', 'budget'
  entity_id         TEXT,                       -- external ID of the entity
  entity_name       TEXT,                       -- human-readable name
  platform          TEXT,                       -- 'google', 'yandex', 'both'
  action            TEXT NOT NULL,              -- 'increase_bid', 'decrease_bid', 'pause', 'add_negative_keyword', 'feed_refresh', etc.
  old_value         JSONB,                      -- value before change
  new_value         JSONB,                      -- value after change
  trigger_source    TEXT,                       -- workflow ID or script name that triggered this
  roas_at_time      NUMERIC(10, 4),             -- ROAS at time of action (for bid changes)
  metadata          JSONB,                      -- any additional context
  operator          TEXT DEFAULT 'automation'  -- 'automation' or user email if manual
);

CREATE INDEX idx_audit_log_event_time ON audit_log (event_time DESC);
CREATE INDEX idx_audit_log_entity ON audit_log (entity_type, entity_id);
CREATE INDEX idx_audit_log_platform ON audit_log (platform);
CREATE INDEX idx_audit_log_action ON audit_log (action);
CREATE INDEX idx_audit_log_trigger ON audit_log (trigger_source);

-- ─── products ────────────────────────────────────────────────────────────────
-- Product catalog table (source of truth for YML + Merchant Center feed generation)

CREATE TABLE products (
  id                BIGSERIAL PRIMARY KEY,
  sku               TEXT NOT NULL UNIQUE,
  name              TEXT NOT NULL,
  description       TEXT,
  price             NUMERIC(12, 2) NOT NULL,
  old_price         NUMERIC(12, 2),
  currency          CHAR(3) NOT NULL DEFAULT 'RUB',
  category_id       TEXT,
  category_name     TEXT,
  brand             TEXT,
  vendor_code       TEXT,
  image_url         TEXT,
  additional_images TEXT[],
  url               TEXT NOT NULL,
  available         BOOLEAN NOT NULL DEFAULT TRUE,
  stock_qty         INTEGER,
  gtin              TEXT,                       -- EAN/GTIN-13
  mpn               TEXT,
  weight_grams      INTEGER,
  condition         TEXT DEFAULT 'new',         -- 'new', 'likenew', 'used'
  country_of_origin TEXT,
  active            BOOLEAN NOT NULL DEFAULT TRUE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_products_active ON products (active) WHERE active = TRUE;
CREATE INDEX idx_products_available ON products (available) WHERE available = TRUE;
CREATE INDEX idx_products_category ON products (category_id);
CREATE INDEX idx_products_updated ON products (updated_at DESC);

-- ─── Triggers: auto-update updated_at ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER campaigns_updated_at BEFORE UPDATE ON campaigns FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER ad_groups_updated_at BEFORE UPDATE ON ad_groups FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER ads_updated_at BEFORE UPDATE ON ads FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER keywords_updated_at BEFORE UPDATE ON keywords FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER bid_rules_updated_at BEFORE UPDATE ON bid_rules FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─── Default bid rules ────────────────────────────────────────────────────────

INSERT INTO bid_rules (name, platform, action_type, min_roas_7d, max_roas_7d, min_spend_7d, adjustment_pct, max_bid_cap, daily_budget_cap_multiplier)
VALUES
  ('Google: Low ROAS decrease', 'google', 'decrease_bid', NULL, 2.5, 10.0, -20.0, NULL, 1.5),
  ('Google: High ROAS increase', 'google', 'increase_bid', 5.0, NULL, 10.0, 15.0, 50.0, 1.5),
  ('Yandex: Low ROAS decrease', 'yandex', 'decrease_bid', NULL, 2.0, 750.0, -20.0, NULL, 1.3),
  ('Yandex: High ROAS increase', 'yandex', 'increase_bid', 4.0, NULL, 750.0, 15.0, 5000.0, 1.3);
