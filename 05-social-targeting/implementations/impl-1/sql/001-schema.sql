-- Social Targeting impl-1 — Core Schema
-- PostgreSQL 16
-- Tables: campaigns, creatives, audiences, erid_tokens, capi_events, audit_log

-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for text similarity search on ad names

-- ── campaigns ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id               BIGSERIAL PRIMARY KEY,
  campaign_id      TEXT NOT NULL,          -- platform-specific campaign ID
  campaign_name    TEXT NOT NULL,
  platform         TEXT NOT NULL,          -- meta | vk | telegram | linkedin
  account_id       TEXT,                   -- ad account ID on the platform
  status           TEXT NOT NULL DEFAULT 'active', -- active | paused | archived
  objective        TEXT,                   -- purchase | lead | awareness
  daily_budget     NUMERIC(12,2),          -- in platform currency
  currency         TEXT DEFAULT 'USD',
  creative_id      TEXT,                   -- FK to creatives (denormalised for convenience)
  audience_id      TEXT,                   -- FK to audiences
  -- Geo context: important for Meta RF ban separation
  geo_targets      TEXT[],                 -- ISO country codes
  is_ru_campaign   BOOLEAN NOT NULL DEFAULT false,  -- TRUE = VK/Telegram RU campaign
  -- Performance (updated by Workflow 1)
  spend_3d         NUMERIC(12,2),
  impressions      BIGINT DEFAULT 0,
  clicks           BIGINT DEFAULT 0,
  conversions      INT DEFAULT 0,
  cpa              NUMERIC(12,4),          -- cost per acquisition
  ctr              NUMERIC(8,4),           -- click-through rate %
  roas             NUMERIC(8,4),           -- return on ad spend
  -- Timestamps
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT campaigns_platform_check CHECK (
    platform IN ('meta', 'vk', 'telegram', 'linkedin', 'ok', 'tiktok')
  )
);

CREATE INDEX IF NOT EXISTS idx_campaigns_platform ON campaigns (platform);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns (status);
CREATE INDEX IF NOT EXISTS idx_campaigns_is_ru ON campaigns (is_ru_campaign);
CREATE INDEX IF NOT EXISTS idx_campaigns_created_at ON campaigns (created_at DESC);
-- Ensure Meta campaigns cannot be marked as RU campaigns (RF ban guard)
CREATE INDEX IF NOT EXISTS idx_campaigns_meta_not_ru ON campaigns (platform, is_ru_campaign)
  WHERE platform = 'meta' AND is_ru_campaign = false;

-- ── creatives ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS creatives (
  id               BIGSERIAL PRIMARY KEY,
  ad_id            TEXT UNIQUE NOT NULL,   -- platform ad ID
  ad_name          TEXT NOT NULL,
  platform         TEXT NOT NULL,
  adset_id         TEXT,
  campaign_id      TEXT,
  -- Performance metrics (updated by Workflow 1)
  spend_3d         NUMERIC(12,2) DEFAULT 0,
  cpa              NUMERIC(12,4),
  ctr              NUMERIC(8,4),
  impressions      BIGINT DEFAULT 0,
  frequency        NUMERIC(6,3),
  purchases_3d     INT DEFAULT 0,
  -- Creative test state
  is_loser         BOOLEAN DEFAULT false,
  is_winner        BOOLEAN DEFAULT false,
  has_fatigue      BOOLEAN DEFAULT false,
  -- Creative content (optional — for AI analysis)
  ad_copy          TEXT,
  image_url        TEXT,
  headline         TEXT,
  -- ERID association (for RU platforms)
  erid_token_id    BIGINT REFERENCES erid_tokens (id) ON DELETE SET NULL,
  -- Timestamps
  checked_at       TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_creatives_platform ON creatives (platform);
CREATE INDEX IF NOT EXISTS idx_creatives_adset_id ON creatives (adset_id);
CREATE INDEX IF NOT EXISTS idx_creatives_is_winner ON creatives (is_winner) WHERE is_winner = true;
CREATE INDEX IF NOT EXISTS idx_creatives_has_fatigue ON creatives (has_fatigue) WHERE has_fatigue = true;
CREATE INDEX IF NOT EXISTS idx_creatives_checked_at ON creatives (checked_at DESC);

-- ── audiences ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audiences (
  id               BIGSERIAL PRIMARY KEY,
  audience_id      TEXT UNIQUE NOT NULL,   -- platform audience ID
  audience_name    TEXT NOT NULL,
  platform         TEXT NOT NULL,          -- meta | vk | linkedin
  audience_type    TEXT NOT NULL,          -- custom | lookalike | retargeting | targethunter
  source           TEXT,                   -- crm | targethunter | pixel | capi
  -- Size metrics
  size_min         BIGINT,
  size_max         BIGINT,
  current_size     BIGINT,
  -- Saturation signals
  last_refreshed   TIMESTAMPTZ,
  is_stale         BOOLEAN DEFAULT false,  -- true if > 30 days since refresh
  refresh_frequency_days INT DEFAULT 30,
  -- For VK TargetHunter audiences
  vk_group_url     TEXT,
  th_task_id       TEXT,
  -- For Meta Custom Audiences
  meta_audience_id TEXT,
  -- Timestamps
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audiences_platform ON audiences (platform);
CREATE INDEX IF NOT EXISTS idx_audiences_type ON audiences (audience_type);
CREATE INDEX IF NOT EXISTS idx_audiences_is_stale ON audiences (is_stale) WHERE is_stale = true;

-- ── erid_tokens ──────────────────────────────────────────────────────────────
-- RU compliance: ERID token for every ad material per ФЗ-38
CREATE TABLE IF NOT EXISTS erid_tokens (
  id                          BIGSERIAL PRIMARY KEY,
  creative_id                 TEXT NOT NULL,      -- links to campaigns/creatives
  ad_name                     TEXT NOT NULL,
  platform                    TEXT NOT NULL,       -- vk | telegram | ok
  erid_token                  TEXT NOT NULL UNIQUE, -- token like 2SDnjXXXXXXX
  erid_label                  TEXT NOT NULL,       -- "Реклама. Erid: TOKEN"
  ord_creative_id             TEXT,                -- ОРД internal creative ID
  original_ad_text            TEXT,                -- ad copy before injection
  injected_ad_text            TEXT,                -- ad copy with ERID label appended
  advertiser_inn              TEXT NOT NULL,       -- ИНН рекламодателя
  -- Status tracking
  status                      TEXT NOT NULL DEFAULT 'active', -- active | revoked | expired
  -- Monthly reporting (ФЗ-38: must report by 30th of following month)
  last_reported_at            TIMESTAMPTZ,
  last_reported_impressions   BIGINT DEFAULT 0,
  -- Audit
  registered_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at                  TIMESTAMPTZ,
  CONSTRAINT erid_platform_check CHECK (
    platform IN ('vk', 'telegram', 'ok', 'yandex_dzen')
  )
);

CREATE INDEX IF NOT EXISTS idx_erid_creative_id ON erid_tokens (creative_id);
CREATE INDEX IF NOT EXISTS idx_erid_platform ON erid_tokens (platform);
CREATE INDEX IF NOT EXISTS idx_erid_status ON erid_tokens (status);
CREATE INDEX IF NOT EXISTS idx_erid_unreported ON erid_tokens (last_reported_at, status)
  WHERE status = 'active';

-- ── capi_events ──────────────────────────────────────────────────────────────
-- Audit log for all server-side conversion events sent to Meta CAPI / VK Events
CREATE TABLE IF NOT EXISTS capi_events (
  id               BIGSERIAL PRIMARY KEY,
  event_id         TEXT NOT NULL,          -- deduplication ID matches Pixel event_id
  event_name       TEXT NOT NULL,          -- Purchase | AddToCart | ViewContent | Lead
  platform         TEXT NOT NULL,          -- meta | vk | tiktok
  order_id         TEXT,                   -- Shopify order ID
  value            NUMERIC(12,2),          -- conversion value
  currency         TEXT DEFAULT 'USD',
  -- Meta CAPI response
  fbtrace_id       TEXT,                   -- Meta fbtrace_id for debugging
  events_received  INT DEFAULT 0,          -- from CAPI response
  has_emq_warning  BOOLEAN DEFAULT false,  -- Event Match Quality warning flag
  emq_score        NUMERIC(4,2),           -- estimated EMQ 0-10
  -- Raw API response (for debugging)
  raw_response     JSONB,
  -- Dedup status
  is_duplicate     BOOLEAN DEFAULT false,
  -- Timestamps
  sent_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT capi_platform_check CHECK (
    platform IN ('meta', 'vk', 'tiktok', 'linkedin')
  )
);

CREATE INDEX IF NOT EXISTS idx_capi_event_id ON capi_events (event_id);
CREATE INDEX IF NOT EXISTS idx_capi_platform ON capi_events (platform);
CREATE INDEX IF NOT EXISTS idx_capi_event_name ON capi_events (event_name);
CREATE INDEX IF NOT EXISTS idx_capi_sent_at ON capi_events (sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_capi_emq_warning ON capi_events (has_emq_warning) WHERE has_emq_warning = true;
CREATE INDEX IF NOT EXISTS idx_capi_order_id ON capi_events (order_id) WHERE order_id IS NOT NULL;

-- ── audit_log ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id               BIGSERIAL PRIMARY KEY,
  event_type       TEXT NOT NULL,          -- creative_paused | budget_scaled | erid_registered | etc.
  entity_id        TEXT,                   -- ad_id, campaign_id, creative_id
  entity_name      TEXT,
  platform         TEXT,
  actor            TEXT DEFAULT 'n8n',     -- n8n | manual | system
  payload          JSONB,                  -- full event context
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_event_type ON audit_log (event_type);
CREATE INDEX IF NOT EXISTS idx_audit_platform ON audit_log (platform);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_entity_id ON audit_log (entity_id);

-- ── update_updated_at trigger ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['campaigns', 'creatives', 'audiences'] LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      tbl, tbl
    );
  END LOOP;
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$$;

-- ── Seed data: platform categories ────────────────────────────────────────────
COMMENT ON TABLE campaigns IS 'Ad campaigns across Meta (global only), VK, Telegram, LinkedIn. Meta campaigns MUST have is_ru_campaign=false (RF ban March 2022).';
COMMENT ON TABLE erid_tokens IS 'ERID compliance tokens. Required for all RU ad materials since 01.09.2023 (ФЗ-38). Fine: ₽500 000 per non-compliant material.';
COMMENT ON TABLE capi_events IS 'Server-side conversion events audit. Meta CAPI v19.0 + VK Events. Target EMQ >= 7.5.';
