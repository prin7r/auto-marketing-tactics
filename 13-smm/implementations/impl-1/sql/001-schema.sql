-- =============================================================================
-- SMM AI Content Factory — PostgreSQL Schema
-- Schema: posts, comments_dms, products_catalog, influencer_deals,
--         erid_tokens, audit_log
-- =============================================================================

BEGIN;

-- ─── Extensions ──────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- trigram search for text fields

-- =============================================================================
-- POSTS — published and scheduled social media posts
-- =============================================================================
CREATE TABLE IF NOT EXISTS posts (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title               TEXT NOT NULL,
    body                TEXT NOT NULL,
    image_url           TEXT,
    -- market: 'ru' | 'global' | 'dual'
    market              TEXT NOT NULL DEFAULT 'dual' CHECK (market IN ('ru', 'global', 'dual')),
    platforms           TEXT[] NOT NULL DEFAULT '{}',
    product_id          TEXT,                         -- Shopify product ID if commerce post
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','ready','publishing','published','failed','scheduled')),
    published_at        TIMESTAMPTZ,
    scheduled_at        TIMESTAMPTZ,
    publish_results     JSONB,                        -- per-platform publish responses
    -- AI-generated content
    captions_generated  JSONB,                        -- {platform: {caption, hashtags}}
    caption_model       TEXT,
    caption_tokens_used INT,
    -- engagement aggregates (updated by analytics sync job)
    total_reach         BIGINT DEFAULT 0,
    total_likes         BIGINT DEFAULT 0,
    total_comments      BIGINT DEFAULT 0,
    total_shares        BIGINT DEFAULT 0,
    engagement_rate     NUMERIC(6,4),                 -- (likes+comments+shares) / reach
    -- metadata
    created_by          TEXT DEFAULT 'n8n',
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_status       ON posts (status);
CREATE INDEX IF NOT EXISTS idx_posts_market       ON posts (market);
CREATE INDEX IF NOT EXISTS idx_posts_platforms    ON posts USING GIN (platforms);
CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts (published_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_at ON posts (scheduled_at) WHERE status = 'scheduled';

-- =============================================================================
-- COMMENTS_DMS — unified social inbox: comments + direct messages
-- =============================================================================
CREATE TABLE IF NOT EXISTS comments_dms (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    platform            TEXT NOT NULL CHECK (platform IN ('instagram','tiktok','vk','telegram','linkedin','pinterest','facebook')),
    external_id         TEXT NOT NULL,               -- platform-native message/comment ID
    author_id           TEXT,
    author_name         TEXT,
    text                TEXT,
    message_type        TEXT NOT NULL DEFAULT 'comment' CHECK (message_type IN ('comment','dm','mention','story_reply')),
    parent_id           TEXT,                        -- post/video ID this comment belongs to
    -- Classification (Claude Haiku)
    sentiment           TEXT CHECK (sentiment IN ('positive','neutral','negative')),
    sentiment_score     NUMERIC(4,3),               -- 0.000–1.000
    intent              TEXT CHECK (intent IN ('complaint','question','praise','purchase_intent','spam','other')),
    language            TEXT CHECK (language IN ('ru','en','other')),
    urgency             TEXT CHECK (urgency IN ('low','medium','high')),
    auto_reply_eligible BOOLEAN DEFAULT FALSE,
    suggested_reply     TEXT,
    -- Routing
    status              TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','auto_queued','auto_replied','human_queue','escalated','resolved','spam_hidden')),
    escalated_at        TIMESTAMPTZ,
    auto_replied_at     TIMESTAMPTZ,
    queued_at           TIMESTAMPTZ,
    resolved_at         TIMESTAMPTZ,
    resolved_by         TEXT,
    -- Raw data
    raw_payload         JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- Dedup constraint
    UNIQUE (platform, external_id)
);

CREATE INDEX IF NOT EXISTS idx_cdms_platform    ON comments_dms (platform);
CREATE INDEX IF NOT EXISTS idx_cdms_status      ON comments_dms (status);
CREATE INDEX IF NOT EXISTS idx_cdms_sentiment   ON comments_dms (sentiment);
CREATE INDEX IF NOT EXISTS idx_cdms_intent      ON comments_dms (intent);
CREATE INDEX IF NOT EXISTS idx_cdms_created_at  ON comments_dms (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cdms_text_trgm   ON comments_dms USING GIN (text gin_trgm_ops);

-- =============================================================================
-- PRODUCTS_CATALOG — Shopify catalog mirror + social shop sync state
-- =============================================================================
CREATE TABLE IF NOT EXISTS products_catalog (
    id                         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    shopify_id                 TEXT UNIQUE NOT NULL,
    title                      TEXT NOT NULL,
    description                TEXT,
    price                      NUMERIC(12,2),
    compare_at_price           NUMERIC(12,2),
    currency                   TEXT DEFAULT 'RUB',
    vendor                     TEXT,
    product_type               TEXT,
    tags                       TEXT[] DEFAULT '{}',
    image_url                  TEXT,
    images                     JSONB DEFAULT '[]',
    variants                   JSONB DEFAULT '[]',
    shopify_handle             TEXT,
    status                     TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','archived','deleted')),
    -- Social shop sync state
    meta_catalog_synced_at     TIMESTAMPTZ,           -- Instagram Shopping sync
    tiktok_shop_synced_at      TIMESTAMPTZ,           -- TikTok Shop sync (non-RF only)
    vk_market_item_id          TEXT,                  -- VK Маркет item ID after creation
    vk_market_synced_at        TIMESTAMPTZ,
    whatsapp_catalog_synced_at TIMESTAMPTZ,           -- WhatsApp Catalog sync
    -- Metadata
    last_shopify_sync          TIMESTAMPTZ,
    created_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                 TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_status       ON products_catalog (status);
CREATE INDEX IF NOT EXISTS idx_products_product_type ON products_catalog (product_type);
CREATE INDEX IF NOT EXISTS idx_products_title_trgm   ON products_catalog USING GIN (title gin_trgm_ops);

-- =============================================================================
-- INFLUENCER_DEALS — influencer tracking + vetting results
-- =============================================================================
CREATE TABLE IF NOT EXISTS influencer_deals (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    handle                      TEXT NOT NULL,
    platform                    TEXT NOT NULL CHECK (platform IN ('instagram','tiktok','youtube','vk','telegram')),
    followers_count             BIGINT,
    -- Vetting results (from ai-scripts/influencer-vetter.ts)
    data_source                 TEXT CHECK (data_source IN ('hypeauditor','livedune','manual')),
    audience_quality_score      NUMERIC(5,2),        -- 0–100 (HypeAuditor AQS)
    fake_followers_percent      NUMERIC(5,2),
    real_engagement_rate        NUMERIC(6,4),
    risk_level                  TEXT CHECK (risk_level IN ('low','medium','high','critical')),
    vet_decision                TEXT CHECK (vet_decision IN ('approve','conditional','reject')),
    vet_score                   NUMERIC(5,2),
    vet_red_flags               TEXT[],
    vet_green_flags             TEXT[],
    vet_reasoning               TEXT,
    recommended_budget_multiplier NUMERIC(3,2) DEFAULT 1.0,
    erid_required               BOOLEAN DEFAULT FALSE,
    -- Deal details
    deal_status                 TEXT DEFAULT 'prospect'
                                CHECK (deal_status IN ('prospect','vetting','approved','contracted','active','completed','rejected','cancelled')),
    deal_type                   TEXT CHECK (deal_type IN ('post','story','reel','review','event','ambassador')),
    agreed_rate                 NUMERIC(12,2),
    agreed_rate_currency        TEXT DEFAULT 'RUB',
    contract_number             TEXT,
    contract_signed_at          TIMESTAMPTZ,
    campaign_start              DATE,
    campaign_end                DATE,
    deliverables                JSONB DEFAULT '[]',  -- [{type, due_date, url, status}]
    -- Performance tracking
    actual_reach                BIGINT,
    actual_impressions          BIGINT,
    actual_engagement           BIGINT,
    attributed_revenue          NUMERIC(12,2),
    promo_code                  TEXT,
    -- Metadata
    vetting_model               TEXT,
    vetting_tokens_used         INT,
    vetted_at                   TIMESTAMPTZ,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_deals_platform    ON influencer_deals (platform);
CREATE INDEX IF NOT EXISTS idx_deals_status      ON influencer_deals (deal_status);
CREATE INDEX IF NOT EXISTS idx_deals_risk        ON influencer_deals (risk_level);

-- =============================================================================
-- ERID_TOKENS — ERID / ОРД tracking for RF ad marking compliance
-- ФЗ-347: every paid VK/Telegram post requires ERID token from ОРД operator
-- Fines: ₽100,000–₽500,000 per violation for legal entities
-- =============================================================================
CREATE TABLE IF NOT EXISTS erid_tokens (
    id                    UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    -- Link to placement
    post_id               UUID REFERENCES posts(id) ON DELETE SET NULL,
    influencer_deal_id    UUID REFERENCES influencer_deals(id) ON DELETE SET NULL,
    -- Placement details
    platform              TEXT NOT NULL CHECK (platform IN ('vk','telegram','yandex','tiktok_ru')),
    post_url              TEXT,
    placement_type        TEXT DEFAULT 'social_post',
    -- Advertiser
    advertiser_inn        TEXT NOT NULL,
    advertiser_legal_name TEXT,
    contract_number       TEXT,
    -- ОРД registration
    ord_operator          TEXT NOT NULL CHECK (ord_operator IN ('vk','yandex','mts','mediascout','ord_a')),
    erid_token            TEXT UNIQUE,               -- the registered ERID token
    status                TEXT NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','registered','failed','expired','revoked')),
    registered_at         TIMESTAMPTZ,
    expiry_date           DATE,
    -- Metadata
    registration_response JSONB,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_erid_status      ON erid_tokens (status);
CREATE INDEX IF NOT EXISTS idx_erid_platform    ON erid_tokens (platform);
CREATE INDEX IF NOT EXISTS idx_erid_post_id     ON erid_tokens (post_id);
CREATE INDEX IF NOT EXISTS idx_erid_token       ON erid_tokens (erid_token) WHERE erid_token IS NOT NULL;

-- =============================================================================
-- AUDIT_LOG — immutable action log for compliance and debugging
-- =============================================================================
CREATE TABLE IF NOT EXISTS audit_log (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type  TEXT NOT NULL,         -- 'post', 'comment', 'product', 'influencer', 'erid'
    entity_id    TEXT,
    action       TEXT NOT NULL,         -- 'published', 'classified', 'synced', 'erid_registered', etc.
    actor        TEXT,                  -- 'n8n-workflow-1', 'human:username', 'system'
    metadata     JSONB DEFAULT '{}',
    ip_address   INET,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity   ON audit_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_action   ON audit_log (action);
CREATE INDEX IF NOT EXISTS idx_audit_created  ON audit_log (created_at DESC);

-- ─── updated_at triggers ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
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
  FOREACH tbl IN ARRAY ARRAY['posts','comments_dms','products_catalog','influencer_deals','erid_tokens'] LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_updated_at_%1$s ON %1$s;
       CREATE TRIGGER trg_updated_at_%1$s
       BEFORE UPDATE ON %1$s
       FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();', tbl);
  END LOOP;
END;
$$;

COMMIT;
