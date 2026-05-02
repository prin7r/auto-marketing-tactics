-- ═══════════════════════════════════════════════════════════════════════════
-- PR Stack impl-1 — PostgreSQL Schema
-- Blueprint: V12 AI-Augmented PR + V11 RU Influencer ERID Layer
-- ═══════════════════════════════════════════════════════════════════════════

-- Enforce UTC timestamps throughout
SET timezone = 'UTC';

-- ─── Extensions ──────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- For full-text search on mention text

-- ═══════════════════════════════════════════════════════════════════════════
-- 1. mentions — Brand mentions from all monitoring sources
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS mentions (
    id              BIGSERIAL PRIMARY KEY,
    external_id     TEXT UNIQUE,           -- Brand24/Awario/Mention.com mention ID
    mention_text    TEXT NOT NULL,
    mention_url     TEXT,
    source          TEXT NOT NULL,         -- 'vk', 'telegram', 'twitter', 'vc.ru', etc.
    author          TEXT,
    reach           BIGINT DEFAULT 0,      -- Follower count or estimated reach
    sentiment       TEXT NOT NULL          -- 'positive' | 'neutral' | 'negative' | 'crisis'
                    CHECK (sentiment IN ('positive', 'neutral', 'negative', 'crisis')),
    topic           TEXT                   -- 'product' | 'executive' | 'partner' | 'competitor' | 'general' | 'funding' | 'legal'
                    CHECK (topic IN ('product','executive','partner','competitor','general','funding','legal')),
    urgency         TEXT NOT NULL DEFAULT 'low'
                    CHECK (urgency IN ('low', 'medium', 'high', 'critical')),
    requires_response BOOLEAN DEFAULT FALSE,
    suggested_response_type TEXT
                    CHECK (suggested_response_type IN ('none','thank','clarify','rebut','escalate')),
    language        TEXT DEFAULT 'en'
                    CHECK (language IN ('ru', 'en', 'other')),
    key_entities    JSONB DEFAULT '[]'::jsonb,
    model_used      TEXT,                  -- 'claude-haiku-4-5'
    classified_at   TIMESTAMPTZ,
    raw_payload     JSONB,                 -- Full original webhook payload
    published_at    TIMESTAMPTZ,           -- When the mention was originally published
    crm_ticket_id   TEXT,                  -- HubSpot ticket ID if created
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_mentions_sentiment ON mentions (sentiment, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mentions_source ON mentions (source, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mentions_urgency ON mentions (urgency, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mentions_published_at ON mentions (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_mentions_created_at ON mentions (created_at DESC);
-- Full-text search on mention text
CREATE INDEX IF NOT EXISTS idx_mentions_text_trgm ON mentions USING gin (mention_text gin_trgm_ops);

-- ═══════════════════════════════════════════════════════════════════════════
-- 2. influencers — Creator/journalist profiles
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS influencers (
    id              BIGSERIAL PRIMARY KEY,
    handle          TEXT NOT NULL,         -- Social handle (e.g., '@techblogger_ru')
    display_name    TEXT,
    platform        TEXT NOT NULL          -- 'vk' | 'telegram' | 'instagram' | 'youtube' | 'tiktok' | 'dzen'
                    CHECK (platform IN ('vk','telegram','instagram','youtube','tiktok','dzen','twitter','linkedin')),
    follower_count  BIGINT DEFAULT 0,
    engagement_rate NUMERIC(5,2),          -- Percentage, e.g. 3.54 = 3.54%
    verified_audience BOOLEAN DEFAULT FALSE, -- Passed fake-follower check (TrendHERO)
    audience_quality_score NUMERIC(4,2),  -- 0-100, from HypeAuditor/TrendHERO
    primary_topics  TEXT[],               -- e.g. ARRAY['B2B tech', 'SaaS', 'marketing']
    audience_geo    TEXT,                  -- Primary audience geography ('RU', 'US', 'EU')
    contact_email   TEXT,
    -- ОРД / ERID compliance
    ord_contractor_id TEXT,               -- ОРД registered contractor ID
    -- Pricing
    post_price_rub  NUMERIC(12,2),        -- Approximate price per post in RUB
    -- Metadata
    profile_url     TEXT,
    last_audited_at TIMESTAMPTZ,
    hypeauditor_id  TEXT,
    livedune_id     TEXT,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (handle, platform)
);

CREATE INDEX IF NOT EXISTS idx_influencers_platform ON influencers (platform);
CREATE INDEX IF NOT EXISTS idx_influencers_follower_count ON influencers (follower_count DESC);

-- ═══════════════════════════════════════════════════════════════════════════
-- 3. campaigns — Influencer campaigns (with ERID compliance tracking)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS campaigns (
    id                  BIGSERIAL PRIMARY KEY,
    campaign_id         TEXT UNIQUE NOT NULL,  -- Business-defined ID, e.g. 'CAMP-2026-001'
    advertiser_name     TEXT NOT NULL,
    advertiser_inn      TEXT NOT NULL,         -- Required for ОРД registration
    influencer_handle   TEXT,                  -- References influencers.handle
    platform            TEXT NOT NULL
                        CHECK (platform IN ('vk','telegram','instagram','youtube','tiktok','dzen','other')),
    product_name        TEXT NOT NULL,
    product_url         TEXT,
    content_brief       TEXT,                  -- Creative brief text
    campaign_budget_rub NUMERIC(14,2) DEFAULT 0,
    campaign_start_date DATE,
    campaign_end_date   DATE,
    -- ERID / ФЗ-38 compliance fields
    erid_token          TEXT,                  -- Received from ОРД after registration
    ord_platform        TEXT                   -- Which ОРД was used
                        CHECK (ord_platform IN ('mts','vk','yandex','ozon')),
    ord_creative_id     TEXT,                  -- ОРД internal creative ID
    -- Post tracking
    post_url            TEXT,                  -- URL of published post
    reach_actual        BIGINT,                -- Actual post reach
    impressions_actual  BIGINT,
    clicks_actual       BIGINT,
    -- Lifecycle
    status              TEXT NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft','pending_erid','erid_failed','approved','published','completed','cancelled')),
    published_at        TIMESTAMPTZ,
    -- ЕРИР reporting (file within 30 days of campaign end)
    erir_due_date       TIMESTAMPTZ,
    erir_filed_at       TIMESTAMPTZ,
    erir_report_id      TEXT,
    -- Metadata
    crm_deal_id         TEXT,                  -- HubSpot deal ID
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_erid ON campaigns (erid_token) WHERE erid_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_campaigns_erir_due ON campaigns (erir_due_date) WHERE erir_filed_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_campaigns_influencer ON campaigns (influencer_handle);

-- ═══════════════════════════════════════════════════════════════════════════
-- 4. erid_tokens — ERID token registry for full ФЗ-38 audit trail
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS erid_tokens (
    id              BIGSERIAL PRIMARY KEY,
    campaign_id     TEXT UNIQUE NOT NULL REFERENCES campaigns (campaign_id) ON DELETE CASCADE,
    erid_token      TEXT NOT NULL UNIQUE,
    ord_platform    TEXT NOT NULL
                    CHECK (ord_platform IN ('mts','vk','yandex','ozon')),
    registered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','revoked','expired')),
    disclosure_text TEXT,                  -- Full 'Реклама. Erid: TOKEN. ADVERTISER' text
    ord_response    JSONB,                 -- Raw ОРД API response for audit
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_erid_tokens_status ON erid_tokens (status, registered_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS idx_erid_token_value ON erid_tokens (erid_token);

-- ═══════════════════════════════════════════════════════════════════════════
-- 5. pitches — Journalist pitch tracking (Muck Rack / HARO)
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS pitches (
    id              BIGSERIAL PRIMARY KEY,
    journalist_id   TEXT,                  -- Muck Rack journalist ID
    journalist_name TEXT NOT NULL,
    outlet          TEXT NOT NULL,
    journalist_email TEXT,
    subject_line    TEXT NOT NULL,
    pitch_body_en   TEXT,
    pitch_body_ru   TEXT,
    story_angle     TEXT,
    -- Tracking
    status          TEXT NOT NULL DEFAULT 'drafted'
                    CHECK (status IN ('drafted','sent','opened','replied','placed','declined','expired')),
    sent_at         TIMESTAMPTZ,
    opened_at       TIMESTAMPTZ,
    replied_at      TIMESTAMPTZ,
    placed_at       TIMESTAMPTZ,
    -- Placement details (if placed)
    placement_url   TEXT,
    placement_reach BIGINT,
    -- Metadata
    model_used      TEXT,                  -- 'claude-sonnet-4-6'
    relevance_score NUMERIC(4,3),          -- 0.0–1.0 from pitch-personalizer.ts
    personalization_hooks JSONB DEFAULT '[]'::jsonb,
    haro_query_id   TEXT,                  -- HARO/Connectively query reference
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pitches_status ON pitches (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pitches_journalist ON pitches (journalist_id, outlet);
CREATE INDEX IF NOT EXISTS idx_pitches_placed ON pitches (placed_at DESC) WHERE placed_at IS NOT NULL;

-- ═══════════════════════════════════════════════════════════════════════════
-- 6. press_releases — Press release lifecycle
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS press_releases (
    id              BIGSERIAL PRIMARY KEY,
    title           TEXT NOT NULL,
    body_en         TEXT,
    body_ru         TEXT,
    summary_en      TEXT,
    summary_ru      TEXT,
    status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','approved','embargoed','distributed','archived')),
    embargo_until   TIMESTAMPTZ,
    distributed_at  TIMESTAMPTZ,
    -- Distribution channels
    pr_newswire_id  TEXT,
    pressfeed_id    TEXT,
    notion_page_id  TEXT,
    -- Wire stats (from PR Newswire)
    wire_pickups    INTEGER DEFAULT 0,
    wire_reach      BIGINT DEFAULT 0,
    -- Metadata
    author          TEXT,
    keywords        TEXT[],
    model_used      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_press_releases_status ON press_releases (status, created_at DESC);

-- ═══════════════════════════════════════════════════════════════════════════
-- 7. audit_log — Immutable compliance and action audit trail
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGSERIAL PRIMARY KEY,
    entity_type     TEXT NOT NULL,         -- 'campaign' | 'mention' | 'pitch' | 'erid_token'
    entity_id       TEXT NOT NULL,
    action          TEXT NOT NULL,         -- 'created' | 'erid_registered' | 'published_with_erid' | 'erir_filed' | etc.
    actor           TEXT,                  -- 'n8n-workflow-1' | 'user:maria' | 'system'
    metadata        JSONB DEFAULT '{}'::jsonb,
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (created_at);

-- Create initial partition (current year)
CREATE TABLE IF NOT EXISTS audit_log_2026 PARTITION OF audit_log
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

CREATE INDEX IF NOT EXISTS idx_audit_log_entity ON audit_log (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log (action, created_at DESC);

-- ─── Trigger: updated_at auto-update ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY['mentions', 'influencers', 'campaigns', 'erid_tokens', 'pitches', 'press_releases']
    LOOP
        EXECUTE format(
            'DROP TRIGGER IF EXISTS trg_updated_at_%s ON %s; CREATE TRIGGER trg_updated_at_%s BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();',
            t, t, t, t
        );
    END LOOP;
END;
$$;

-- ─── Seed: reference data for testing ────────────────────────────────────────

INSERT INTO influencers (handle, display_name, platform, follower_count, engagement_rate, verified_audience, primary_topics, audience_geo, post_price_rub)
VALUES
    ('@techblogger_ru', 'Алексей Технолог', 'vk', 125000, 4.2, true, ARRAY['B2B tech', 'SaaS', 'marketing'], 'RU', 35000),
    ('@saas_review_channel', 'SaaS Reviews RU', 'telegram', 48000, 6.8, true, ARRAY['SaaS', 'software', 'reviews'], 'RU', 28000),
    ('@vcru_community', 'VC.ru Комьюнити', 'vk', 890000, 2.1, true, ARRAY['startup', 'business', 'investment'], 'RU', 150000)
ON CONFLICT (handle, platform) DO NOTHING;

COMMENT ON TABLE mentions IS 'Brand mentions from all monitoring sources (Brand24, Awario, Mention.com). Classified by Claude Haiku 4.5.';
COMMENT ON TABLE influencers IS 'Creator/influencer profiles. Verified via HypeAuditor/TrendHERO.';
COMMENT ON TABLE campaigns IS 'Influencer campaigns with mandatory ERID/ФЗ-38 compliance tracking. Every published campaign must have erid_token.';
COMMENT ON TABLE erid_tokens IS 'ОРД ERID token registry. Audit trail for ФЗ-38 compliance. Fine: ₽100K–500K per unmarked post.';
COMMENT ON TABLE pitches IS 'Journalist pitch tracking. Personalized by Claude Sonnet 4.6 using Muck Rack data.';
COMMENT ON TABLE press_releases IS 'Press release lifecycle from draft to wire distribution.';
COMMENT ON TABLE audit_log IS 'Immutable compliance audit trail. Partitioned by year for performance.';
