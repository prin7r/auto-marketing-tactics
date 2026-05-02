-- ============================================================
-- SEO Dual-Stack RU+Global — Database Schema
-- 001-schema.sql
-- PostgreSQL 16
-- ============================================================

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── pages ────────────────────────────────────────────────────────────────────
-- Canonical page registry — indexed pages tracked across both markets

CREATE TABLE IF NOT EXISTS pages (
    id              BIGSERIAL PRIMARY KEY,
    url             TEXT NOT NULL UNIQUE,
    title           TEXT,
    h1              TEXT,
    meta_description TEXT,
    canonical_url   TEXT,
    status          TEXT NOT NULL DEFAULT 'indexed'
                        CHECK (status IN ('indexed', 'noindex', 'blocked', 'redirect', 'error', 'pending')),
    language        TEXT NOT NULL DEFAULT 'en'
                        CHECK (language IN ('en', 'ru', 'other')),
    market          TEXT NOT NULL DEFAULT 'global'
                        CHECK (market IN ('global', 'ru', 'dual')),
    word_count      INTEGER,
    schema_types    TEXT[],                   -- e.g. ARRAY['Article','FAQPage']
    -- Embeddings stored as float array for internal linking (text-embedding-3-large)
    embedding       JSONB,                    -- serialized float array; use pgvector if available
    http_status     SMALLINT,
    crawl_depth     SMALLINT,
    page_score      NUMERIC(5,2),            -- composite quality score 0-100
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pages_status ON pages (status);
CREATE INDEX IF NOT EXISTS idx_pages_market ON pages (market);
CREATE INDEX IF NOT EXISTS idx_pages_language ON pages (language);
CREATE INDEX IF NOT EXISTS idx_pages_updated ON pages (updated_at DESC);

-- ── keywords ─────────────────────────────────────────────────────────────────
-- Keyword database — dual-market (Ahrefs EN + Rush Analytics RU)

CREATE TABLE IF NOT EXISTS keywords (
    id              BIGSERIAL PRIMARY KEY,
    keyword         TEXT NOT NULL,
    market          TEXT NOT NULL DEFAULT 'global'
                        CHECK (market IN ('global', 'ru', 'dual')),
    language        TEXT NOT NULL DEFAULT 'en'
                        CHECK (language IN ('en', 'ru')),
    search_volume   INTEGER,                  -- monthly searches
    keyword_difficulty SMALLINT,             -- 0-100
    cpc_usd         NUMERIC(8,4),
    intent          TEXT CHECK (intent IN ('informational','commercial','transactional','navigational')),
    cluster_id      TEXT,                     -- group related keywords
    source          TEXT NOT NULL DEFAULT 'ahrefs'
                        CHECK (source IN ('ahrefs','rush','manual','gsc','yandex_direct')),
    status          TEXT NOT NULL DEFAULT 'new'
                        CHECK (status IN ('new','briefing_queued','brief_done','content_in_progress','published','archived')),
    target_page_id  BIGINT REFERENCES pages (id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (keyword, market, language)
);

CREATE INDEX IF NOT EXISTS idx_keywords_status ON keywords (status);
CREATE INDEX IF NOT EXISTS idx_keywords_market ON keywords (market);
CREATE INDEX IF NOT EXISTS idx_keywords_cluster ON keywords (cluster_id);
CREATE INDEX IF NOT EXISTS idx_keywords_volume ON keywords (search_volume DESC);

-- ── rankings ─────────────────────────────────────────────────────────────────
-- Daily rank snapshots — merged from GSC, Яндекс.Вебмастер, Ahrefs

CREATE TABLE IF NOT EXISTS rankings (
    id                  BIGSERIAL PRIMARY KEY,
    keyword             TEXT NOT NULL,
    market              TEXT NOT NULL DEFAULT 'global'
                            CHECK (market IN ('global', 'ru')),
    last_position       NUMERIC(6,1),         -- avg position (GSC fractional)
    last_clicks         INTEGER DEFAULT 0,
    last_impressions    INTEGER DEFAULT 0,
    best_position       NUMERIC(6,1),         -- historical best
    source              TEXT NOT NULL DEFAULT 'gsc'
                            CHECK (source IN ('gsc','yandex','ahrefs','rush','topvisor')),
    page_url            TEXT,                 -- landing page for this keyword
    last_checked        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (keyword, market, source)
);

CREATE INDEX IF NOT EXISTS idx_rankings_market ON rankings (market);
CREATE INDEX IF NOT EXISTS idx_rankings_checked ON rankings (last_checked DESC);
CREATE INDEX IF NOT EXISTS idx_rankings_keyword ON rankings (keyword);

-- ── backlinks ─────────────────────────────────────────────────────────────────
-- Backlink inventory — sourced from Ahrefs API

CREATE TABLE IF NOT EXISTS backlinks (
    id              BIGSERIAL PRIMARY KEY,
    source_url      TEXT NOT NULL,
    target_url      TEXT NOT NULL,
    anchor_text     TEXT,
    domain_rating   SMALLINT,                 -- Ahrefs DR 0-100
    url_rating      SMALLINT,                 -- Ahrefs UR 0-100
    link_type       TEXT DEFAULT 'dofollow'
                        CHECK (link_type IN ('dofollow','nofollow','ugc','sponsored')),
    status          TEXT NOT NULL DEFAULT 'live'
                        CHECK (status IN ('live','lost','broken','disavowed')),
    first_seen      DATE,
    last_checked    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_url, target_url)
);

CREATE INDEX IF NOT EXISTS idx_backlinks_target ON backlinks (target_url);
CREATE INDEX IF NOT EXISTS idx_backlinks_status ON backlinks (status);
CREATE INDEX IF NOT EXISTS idx_backlinks_dr ON backlinks (domain_rating DESC);

-- ── audit_issues ──────────────────────────────────────────────────────────────
-- Technical SEO issues found by Screaming Frog + Lighthouse CI

CREATE TABLE IF NOT EXISTS audit_issues (
    id              BIGSERIAL PRIMARY KEY,
    url             TEXT NOT NULL,
    issue_type      TEXT NOT NULL,
    -- e.g.: 4xx_not_found, 5xx_server_error, redirect, missing_title,
    --       title_too_long, missing_meta, duplicate_title, slow_cwv,
    --       broken_canonical, missing_schema, orphan_page
    severity        TEXT NOT NULL DEFAULT 'medium'
                        CHECK (severity IN ('critical','high','medium','low','info')),
    status_code     SMALLINT,
    ticket_title    TEXT,
    ticket_id       TEXT,                     -- Linear or Jira issue ID
    ticket_url      TEXT,
    resolved_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (url, issue_type)
);

CREATE INDEX IF NOT EXISTS idx_audit_severity ON audit_issues (severity);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_issues (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_unresolved ON audit_issues (created_at) WHERE resolved_at IS NULL;

-- ── content_briefs ────────────────────────────────────────────────────────────
-- AI-generated content briefs (Claude Sonnet 4.6)

CREATE TABLE IF NOT EXISTS content_briefs (
    id                  BIGSERIAL PRIMARY KEY,
    keyword             TEXT NOT NULL,
    market              TEXT NOT NULL DEFAULT 'global',
    language            TEXT NOT NULL DEFAULT 'en',
    brief_json          JSONB,                -- full Claude-generated brief
    surfer_brief_id     TEXT,                 -- SurferSEO content editor ID
    surfer_url          TEXT,                 -- SurferSEO editor URL
    textru_uniqueness   NUMERIC(5,2),        -- Text.ru uniqueness % (0-100)
    notion_page_id      TEXT,
    status              TEXT NOT NULL DEFAULT 'draft'
                            CHECK (status IN ('draft','review_queue','approved','in_writing','published','archived','low_uniqueness')),
    published_page_id   BIGINT REFERENCES pages (id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_briefs_status ON content_briefs (status);
CREATE INDEX IF NOT EXISTS idx_briefs_market ON content_briefs (market, language);
CREATE INDEX IF NOT EXISTS idx_briefs_created ON content_briefs (created_at DESC);

-- ── internal_link_suggestions ─────────────────────────────────────────────────
-- Embeddings-based internal link recommendations

CREATE TABLE IF NOT EXISTS internal_link_suggestions (
    id              BIGSERIAL PRIMARY KEY,
    source_url      TEXT NOT NULL,
    target_url      TEXT NOT NULL,
    target_title    TEXT,
    similarity      NUMERIC(7,4),            -- cosine similarity 0-1
    anchor_text     TEXT,
    placement_hint  TEXT,
    applied         BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (source_url, target_url)
);

CREATE INDEX IF NOT EXISTS idx_links_source ON internal_link_suggestions (source_url);
CREATE INDEX IF NOT EXISTS idx_links_similarity ON internal_link_suggestions (similarity DESC);

-- ── audit_log ─────────────────────────────────────────────────────────────────
-- Pipeline execution log

CREATE TABLE IF NOT EXISTS audit_log (
    id          BIGSERIAL PRIMARY KEY,
    pipeline    TEXT NOT NULL,
    -- e.g.: tech_audit, content_pipeline, rank_monitor, sitemap_diff
    run_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    duration_ms INTEGER,
    status      TEXT NOT NULL DEFAULT 'started'
                    CHECK (status IN ('started','completed','failed','partial')),
    details     TEXT,
    error_msg   TEXT
);

CREATE INDEX IF NOT EXISTS idx_auditlog_pipeline ON audit_log (pipeline, run_at DESC);
CREATE INDEX IF NOT EXISTS idx_auditlog_status ON audit_log (status);

-- ── Triggers: updated_at maintenance ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY['pages','keywords','rankings','audit_issues','content_briefs','internal_link_suggestions']
    LOOP
        EXECUTE format(
            'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION update_updated_at()',
            tbl, tbl
        );
    END LOOP;
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$$;
