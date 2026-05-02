-- SEO impl-2 schema
-- ФЗ-152: No PII stored. Search queries are SEO metrics, not personal data.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Crawl Jobs ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS crawl_jobs (
    id          BIGSERIAL PRIMARY KEY,
    job_id      TEXT        NOT NULL UNIQUE,
    url         TEXT        NOT NULL,
    max_pages   INT         NOT NULL DEFAULT 500,
    status      TEXT        NOT NULL DEFAULT 'queued'
                            CHECK (status IN ('queued', 'running', 'completed', 'failed')),
    pages_crawled INT       NOT NULL DEFAULT 0,
    error_message TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    started_at  TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_crawl_jobs_status ON crawl_jobs (status);
CREATE INDEX IF NOT EXISTS idx_crawl_jobs_url ON crawl_jobs (url);

-- ─── Audit Issues ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_issues (
    id          BIGSERIAL   PRIMARY KEY,
    job_id      TEXT        NOT NULL REFERENCES crawl_jobs (job_id) ON DELETE CASCADE,
    url         TEXT        NOT NULL,
    issue_type  TEXT        NOT NULL,
    severity    TEXT        NOT NULL CHECK (severity IN ('critical', 'warning', 'info')),
    details     JSONB       NOT NULL DEFAULT '{}',
    found_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (job_id, url, issue_type)
);

CREATE INDEX IF NOT EXISTS idx_audit_issues_job ON audit_issues (job_id);
CREATE INDEX IF NOT EXISTS idx_audit_issues_severity ON audit_issues (severity);
CREATE INDEX IF NOT EXISTS idx_audit_issues_type ON audit_issues (issue_type);
CREATE INDEX IF NOT EXISTS idx_audit_issues_details ON audit_issues USING GIN (details);

-- ─── Keywords ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS keywords (
    id          BIGSERIAL   PRIMARY KEY,
    keyword     TEXT        NOT NULL,
    volume      INT,
    difficulty  NUMERIC(5,2),
    cpc         NUMERIC(10,4),
    country     TEXT        NOT NULL DEFAULT 'us',
    source      TEXT        NOT NULL DEFAULT 'ahrefs'
                            CHECK (source IN ('ahrefs', 'rush_analytics', 'manual')),
    tags        TEXT[]      NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ,
    UNIQUE (keyword, country, source)
);

CREATE INDEX IF NOT EXISTS idx_keywords_keyword ON keywords USING GIN (to_tsvector('simple', keyword));
CREATE INDEX IF NOT EXISTS idx_keywords_volume ON keywords (volume DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_keywords_difficulty ON keywords (difficulty);
CREATE INDEX IF NOT EXISTS idx_keywords_country ON keywords (country);
CREATE INDEX IF NOT EXISTS idx_keywords_tags ON keywords USING GIN (tags);

-- ─── GSC Rankings ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rankings_gsc (
    id          BIGSERIAL   PRIMARY KEY,
    query       TEXT        NOT NULL,
    page        TEXT        NOT NULL,
    country     TEXT        NOT NULL DEFAULT 'usa',
    device      TEXT        NOT NULL DEFAULT 'web',
    clicks      INT         NOT NULL DEFAULT 0,
    impressions INT         NOT NULL DEFAULT 0,
    ctr         NUMERIC(6,4) NOT NULL DEFAULT 0,
    position    NUMERIC(6,2) NOT NULL,
    date        DATE        NOT NULL,
    UNIQUE (query, page, country, device, date)
);

CREATE INDEX IF NOT EXISTS idx_rankings_gsc_date ON rankings_gsc (date DESC);
CREATE INDEX IF NOT EXISTS idx_rankings_gsc_query ON rankings_gsc USING GIN (to_tsvector('simple', query));
CREATE INDEX IF NOT EXISTS idx_rankings_gsc_position ON rankings_gsc (position);
CREATE INDEX IF NOT EXISTS idx_rankings_gsc_impressions ON rankings_gsc (impressions DESC);

-- ─── Yandex Rankings ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rankings_yandex (
    id          BIGSERIAL   PRIMARY KEY,
    query       TEXT        NOT NULL,
    position    NUMERIC(6,2),
    clicks      INT         NOT NULL DEFAULT 0,
    shows       INT         NOT NULL DEFAULT 0,
    date        DATE        NOT NULL,
    UNIQUE (query, date)
);

CREATE INDEX IF NOT EXISTS idx_rankings_yandex_date ON rankings_yandex (date DESC);
CREATE INDEX IF NOT EXISTS idx_rankings_yandex_query ON rankings_yandex USING GIN (to_tsvector('russian', query));
CREATE INDEX IF NOT EXISTS idx_rankings_yandex_position ON rankings_yandex (position);

-- ─── Rush Analytics Rankings ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rankings_rush (
    id          BIGSERIAL   PRIMARY KEY,
    project_id  TEXT        NOT NULL,
    domain      TEXT        NOT NULL,
    keyword     TEXT        NOT NULL,
    position    INT,
    url         TEXT,
    region      TEXT        NOT NULL,
    engine      TEXT        NOT NULL CHECK (engine IN ('yandex', 'google')),
    date        DATE        NOT NULL,
    UNIQUE (project_id, keyword, region, engine, date)
);

CREATE INDEX IF NOT EXISTS idx_rankings_rush_date ON rankings_rush (date DESC);
CREATE INDEX IF NOT EXISTS idx_rankings_rush_position ON rankings_rush (position);
CREATE INDEX IF NOT EXISTS idx_rankings_rush_domain ON rankings_rush (domain);

-- ─── Content Briefs ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS content_briefs (
    id              BIGSERIAL   PRIMARY KEY,
    keyword         TEXT        NOT NULL,
    locale          TEXT        NOT NULL DEFAULT 'en-US',
    word_count_min  INT,
    word_count_max  INT,
    heading_target  INT,
    image_target    INT,
    nlp_terms       JSONB       NOT NULL DEFAULT '[]',
    competitor_urls JSONB       NOT NULL DEFAULT '[]',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_content_briefs_keyword ON content_briefs USING GIN (to_tsvector('simple', keyword));
CREATE INDEX IF NOT EXISTS idx_content_briefs_locale ON content_briefs (locale);

-- ─── Yandex Index Log ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ya_index_log (
    id              BIGSERIAL   PRIMARY KEY,
    indexed_count   INT         NOT NULL,
    excluded_count  INT         NOT NULL DEFAULT 0,
    last_access     TEXT,
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Yandex Popular Queries ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ya_popular_queries (
    id              BIGSERIAL   PRIMARY KEY,
    query           TEXT        NOT NULL,
    indicator_type  TEXT        NOT NULL,
    count           INT         NOT NULL DEFAULT 0,
    position        NUMERIC(6,2),
    date_from       DATE        NOT NULL,
    date_to         DATE        NOT NULL,
    UNIQUE (query, indicator_type, date_from, date_to)
);

CREATE INDEX IF NOT EXISTS idx_ya_popular_queries_query ON ya_popular_queries USING GIN (to_tsvector('russian', query));
