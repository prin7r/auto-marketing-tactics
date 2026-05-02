-- ============================================================
-- Migration 001 — Core content pipeline schema
-- ФЗ-149 ст.10: publication_archive retained ≥ 6 months
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ─── Briefs ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS briefs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    keyword             TEXT NOT NULL,
    secondary_keywords  JSONB NOT NULL DEFAULT '[]',
    intent              TEXT NOT NULL CHECK (intent IN ('TOFU','MOFU','BOFU')),
    word_count_target   INT NOT NULL DEFAULT 1500,
    audience            TEXT NOT NULL DEFAULT 'B2B marketing professionals',
    status              TEXT NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending','generated','failed')),
    content             JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_briefs_keyword ON briefs USING gin(keyword gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_briefs_status  ON briefs(status);

-- ─── Drafts ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS drafts (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brief_id    UUID NOT NULL REFERENCES briefs(id) ON DELETE CASCADE,
    title       TEXT NOT NULL,
    content     TEXT,
    status      TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','generated','failed')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_drafts_brief_id ON drafts(brief_id);
CREATE INDEX IF NOT EXISTS idx_drafts_status   ON drafts(status);

-- ─── Reviews (uniqueness + human approval) ───────────────────────────────────
CREATE TABLE IF NOT EXISTS reviews (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    draft_id          UUID NOT NULL REFERENCES drafts(id) ON DELETE CASCADE,
    status            TEXT NOT NULL DEFAULT 'checking_uniqueness'
                          CHECK (status IN (
                              'checking_uniqueness','pending_approval',
                              'approved','rejected','failed_uniqueness'
                          )),
    uniqueness_score  INT CHECK (uniqueness_score BETWEEN 0 AND 100),
    uniqueness_detail JSONB,
    approved_by       TEXT,
    approval_notes    TEXT,
    approved_at       TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_draft_id ON reviews(draft_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status   ON reviews(status);

-- ─── Publications ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS publications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id       UUID NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    draft_id        UUID NOT NULL REFERENCES drafts(id) ON DELETE CASCADE,
    target          TEXT NOT NULL CHECK (target IN ('ghost','strapi','contentful')),
    external_id     TEXT,
    published_url   TEXT,
    status          TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','published','failed')),
    tags            JSONB NOT NULL DEFAULT '[]',
    published_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_publications_status ON publications(status);
CREATE INDEX IF NOT EXISTS idx_publications_tags   ON publications USING gin(tags);

-- ─── Publication archive (ФЗ-149: информационные услуги, retain ≥ 6 months) ──
CREATE TABLE IF NOT EXISTS publication_archive (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    publication_id  UUID NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
    draft_id        UUID NOT NULL,
    title           TEXT NOT NULL,
    content         TEXT NOT NULL,
    target          TEXT NOT NULL,
    published_at    TIMESTAMPTZ NOT NULL,
    retain_until    TIMESTAMPTZ NOT NULL,   -- must be ≥ published_at + 180 days
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pub_archive_retain_until ON publication_archive(retain_until);

-- ─── Repurposes ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS repurposes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    publication_id  UUID NOT NULL REFERENCES publications(id) ON DELETE CASCADE,
    platforms       JSONB NOT NULL DEFAULT '["twitter_thread","linkedin","telegram"]',
    variants        JSONB,
    status          TEXT NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','generated','failed')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_repurposes_publication_id ON repurposes(publication_id);

-- ─── AI cost log ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ai_cost_log (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id    UUID NOT NULL,
    entity_type  TEXT NOT NULL,
    model        TEXT NOT NULL,
    operation    TEXT NOT NULL,
    tokens_in    INT NOT NULL DEFAULT 0,
    tokens_out   INT NOT NULL DEFAULT 0,
    -- Approximate cost in USD cents (2026 pricing: Sonnet 4.6 = $3/$15 per M)
    cost_usd_cents NUMERIC(10,4) GENERATED ALWAYS AS (
        CASE
            WHEN model = 'claude-sonnet-4-6'
                THEN (tokens_in::NUMERIC / 1000000 * 300) + (tokens_out::NUMERIC / 1000000 * 1500)
            WHEN model = 'claude-haiku-4-5-20251001'
                THEN (tokens_in::NUMERIC / 1000000 * 80) + (tokens_out::NUMERIC / 1000000 * 400)
            WHEN model = 'claude-opus-4-7'
                THEN (tokens_in::NUMERIC / 1000000 * 1500) + (tokens_out::NUMERIC / 1000000 * 7500)
            ELSE 0
        END
    ) STORED,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_cost_log_entity    ON ai_cost_log(entity_id, entity_type);
CREATE INDEX IF NOT EXISTS idx_ai_cost_log_model     ON ai_cost_log(model);
CREATE INDEX IF NOT EXISTS idx_ai_cost_log_created   ON ai_cost_log(created_at);
