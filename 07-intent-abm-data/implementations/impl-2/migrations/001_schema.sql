-- Intent/ABM Data Pipeline — Schema v1
-- PostgreSQL 15+
-- GDPR/CCPA: B2B legitimate interest documented. Opt-out honored via opt_out_at.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pg_trgm; -- for text search on company names

-- ─── Accounts ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS accounts (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain          TEXT NOT NULL,
    name            TEXT,
    industry        TEXT,
    employee_count  INTEGER,
    revenue_usd     BIGINT,
    country         TEXT,
    linkedin_url    TEXT,
    technologies    TEXT[]  NOT NULL DEFAULT '{}',
    founded_year    SMALLINT,
    tier            TEXT CHECK (tier IN ('HOT', 'WARM', 'COLD')),
    -- GDPR: opt-out timestamp. When set, no enrichment/scoring/outreach.
    opt_out_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT accounts_domain_unique UNIQUE (domain),
    CONSTRAINT accounts_domain_format CHECK (domain ~ '^[a-z0-9][a-z0-9\-\.]+\.[a-z]{2,}$')
);

-- btree index on domain for fast single-account lookups
CREATE INDEX IF NOT EXISTS idx_accounts_domain ON accounts USING btree (domain);
-- GIN index on technologies array for tech stack filtering
CREATE INDEX IF NOT EXISTS idx_accounts_technologies ON accounts USING gin (technologies);
-- btree on tier for HOT-account queries
CREATE INDEX IF NOT EXISTS idx_accounts_tier ON accounts USING btree (tier);
-- text search on company name
CREATE INDEX IF NOT EXISTS idx_accounts_name_trgm ON accounts USING gin (name gin_trgm_ops);
-- filter opted-out accounts
CREATE INDEX IF NOT EXISTS idx_accounts_opt_out ON accounts (opt_out_at) WHERE opt_out_at IS NOT NULL;

-- ─── People ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS people (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id      UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    email           TEXT NOT NULL,
    first_name      TEXT,
    last_name       TEXT,
    title           TEXT,
    seniority       TEXT,
    department      TEXT,
    linkedin_url    TEXT,
    phone           TEXT, -- NULL if do_not_call
    source          TEXT NOT NULL CHECK (source IN ('cognism', 'apollo', 'clearbit', 'manual')),
    -- GDPR: do_not_contact set from source DNC flags (Cognism TPS/CTPS, Apollo status)
    do_not_contact  BOOLEAN NOT NULL DEFAULT FALSE,
    enriched_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT people_account_email_unique UNIQUE (account_id, email)
);

CREATE INDEX IF NOT EXISTS idx_people_account_id ON people (account_id);
CREATE INDEX IF NOT EXISTS idx_people_seniority ON people (seniority) WHERE do_not_contact = FALSE;
CREATE INDEX IF NOT EXISTS idx_people_enriched_at ON people (enriched_at DESC);

-- ─── Intent Topics (reference) ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS intent_topics (
    topic_id    TEXT PRIMARY KEY,
    topic_name  TEXT NOT NULL,
    source      TEXT NOT NULL CHECK (source IN ('bombora', '6sense', 'manual')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Intent Scores (account × topic) ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS intent_scores (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id  UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    topic_id    TEXT NOT NULL,
    topic_name  TEXT NOT NULL,
    surge_score SMALLINT NOT NULL CHECK (surge_score BETWEEN 0 AND 100),
    source      TEXT NOT NULL CHECK (source IN ('bombora', '6sense')),
    detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT intent_scores_account_topic_source UNIQUE (account_id, topic_id, source)
);

-- GIN index on topic IDs for fast topic-based account lookup
CREATE INDEX IF NOT EXISTS idx_intent_scores_topic_id ON intent_scores (topic_id);
CREATE INDEX IF NOT EXISTS idx_intent_scores_account_id ON intent_scores (account_id);
CREATE INDEX IF NOT EXISTS idx_intent_scores_detected_at ON intent_scores (detected_at DESC);
-- Composite: hot accounts for a given topic
CREATE INDEX IF NOT EXISTS idx_intent_scores_topic_score ON intent_scores (topic_id, surge_score DESC)
    WHERE detected_at >= NOW() - INTERVAL '30 days';

-- ─── Intent Topic Velocity ───────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS intent_topic_velocity (
    topic_id       TEXT PRIMARY KEY REFERENCES intent_topics(topic_id),
    velocity_7d    NUMERIC(5,2),
    velocity_30d   NUMERIC(5,2),
    trend          TEXT CHECK (trend IN ('rising', 'stable', 'falling')),
    account_count  INTEGER,
    computed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── ICP Scores ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS icp_scores (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    account_id  UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    score       SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 100),
    tier        TEXT NOT NULL CHECK (tier IN ('HOT', 'WARM', 'COLD')),
    breakdown   JSONB NOT NULL DEFAULT '{}',
    rationale   TEXT,
    scored_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_icp_scores_account_id ON icp_scores (account_id);
CREATE INDEX IF NOT EXISTS idx_icp_scores_scored_at ON icp_scores (scored_at DESC);
CREATE INDEX IF NOT EXISTS idx_icp_scores_tier ON icp_scores (tier, score DESC);
-- GIN index on breakdown JSON for component-level analytics
CREATE INDEX IF NOT EXISTS idx_icp_scores_breakdown ON icp_scores USING gin (breakdown);

-- ─── 6sense Account Data ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sixsense_account_data (
    account_id          UUID PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    buying_stage        TEXT CHECK (buying_stage IN ('awareness', 'consideration', 'decision', 'purchase')),
    is_6qa              BOOLEAN NOT NULL DEFAULT FALSE,
    fit_score           SMALLINT,
    intent_score        SMALLINT,
    engagement_score    SMALLINT,
    active_personas     TEXT[] NOT NULL DEFAULT '{}',
    synced_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sixsense_buying_stage ON sixsense_account_data (buying_stage);
CREATE INDEX IF NOT EXISTS idx_sixsense_6qa ON sixsense_account_data (is_6qa) WHERE is_6qa = TRUE;

-- ─── Identity Resolutions (reverse-IP) ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS identity_resolutions (
    id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ip                TEXT NOT NULL,
    resolved_domain   TEXT,
    company_name      TEXT,
    confidence        SMALLINT,
    source            TEXT CHECK (source IN ('clearbit_reveal', 'sixsense', 'none')),
    page_url          TEXT,
    referrer          TEXT,
    resolved_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT identity_resolutions_ip_unique UNIQUE (ip)
);

-- GDPR: IP addresses have 30-day TTL — enforced by application-layer check
CREATE INDEX IF NOT EXISTS idx_identity_resolutions_domain ON identity_resolutions (resolved_domain)
    WHERE resolved_domain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_identity_resolutions_resolved_at ON identity_resolutions (resolved_at DESC);

-- ─── Enrichment Log ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS enrichment_log (
    id             UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain         TEXT NOT NULL,
    source         TEXT NOT NULL CHECK (source IN ('cognism', 'apollo', 'clearbit', 'bombora', '6sense')),
    status         TEXT NOT NULL CHECK (status IN ('success', 'not_found', 'error', 'rate_limited')),
    records_found  INTEGER,
    error          TEXT,
    enriched_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT enrichment_log_domain_source UNIQUE (domain, source)
);

CREATE INDEX IF NOT EXISTS idx_enrichment_log_domain ON enrichment_log (domain);
CREATE INDEX IF NOT EXISTS idx_enrichment_log_enriched_at ON enrichment_log (enriched_at DESC);
CREATE INDEX IF NOT EXISTS idx_enrichment_log_status ON enrichment_log (status);
