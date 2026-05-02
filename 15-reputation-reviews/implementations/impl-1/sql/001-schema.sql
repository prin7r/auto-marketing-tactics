-- =============================================================================
-- 001-schema.sql — Dual-Market Reputation Hub schema
-- PostgreSQL 16+  |  Applied by docker-entrypoint-initdb.d at container init
--                    and idempotently via scripts/setup.sh
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";     -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- trigram GIN for text search
CREATE EXTENSION IF NOT EXISTS "btree_gist";   -- GiST on tstzrange for SLA

-- =============================================================================
-- ENUM TYPES
-- =============================================================================

DO $$ BEGIN
  CREATE TYPE review_source AS ENUM (
    'gbp', 'trustpilot', 'yelp', 'yandex_business',
    'twogis', 'flamp', 'otzovik', 'irecommend',
    'yotpo', 'g2', 'testimonial_to', 'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE review_status AS ENUM (
    'new', 'triaged', 'responded', 'escalated', 'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE sentiment_label AS ENUM (
    'positive', 'neutral', 'negative', 'mixed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE responder_type AS ENUM (
    'auto_template', 'ai_draft', 'human', 'hybrid'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE case_study_status AS ENUM (
    'sourced', 'drafting', 'ai_drafted', 'pending_approval',
    'approved', 'published', 'pending_ad_use', 'archived'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ticket_priority AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE ticket_status AS ENUM (
    'open', 'in_progress', 'pending_customer', 'resolved', 'closed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE customer_lang AS ENUM ('ru', 'en', 'de', 'fr', 'es', 'tr', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =============================================================================
-- TABLE: customers
-- Stores contacts enriched from Shopify/WooCommerce/HubSpot.
-- ФЗ-152: персональные данные — CASCADE DELETE on GDPR/ФЗ-152 erasure request.
-- =============================================================================

CREATE TABLE IF NOT EXISTS customers (
    id                  BIGINT          GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_id         TEXT            UNIQUE,                     -- HubSpot/Shopify contact ID
    email               TEXT            UNIQUE,
    phone               TEXT,
    full_name           TEXT,
    lang                customer_lang   NOT NULL DEFAULT 'en',
    country_code        CHAR(2),                                    -- ISO 3166-1 alpha-2
    location_id         TEXT,                                       -- GBP/Яндекс location reference
    segment             TEXT,                                       -- 'b2b', 'b2c', 'vip', etc.
    nps_score           SMALLINT        CHECK (nps_score BETWEEN 0 AND 10),
    last_nps_at         TIMESTAMPTZ,
    ltv_usd             NUMERIC(12,2)   DEFAULT 0,
    last_order_at       TIMESTAMPTZ,
    review_requests_ytd SMALLINT        NOT NULL DEFAULT 0,
    opted_out_at        TIMESTAMPTZ,                                -- do-not-contact
    deleted_at          TIMESTAMPTZ,                                -- soft delete (ФЗ-152)
    created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customers_email    ON customers (email);
CREATE INDEX IF NOT EXISTS idx_customers_lang     ON customers (lang);
CREATE INDEX IF NOT EXISTS idx_customers_nps      ON customers (nps_score) WHERE nps_score IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customers_location ON customers (location_id);

-- =============================================================================
-- TABLE: reviews
-- Central fact table; partitioned by created_at month for large volumes.
-- GIN index on tags JSONB enables fast platform/topic filtering.
-- =============================================================================

CREATE TABLE IF NOT EXISTS reviews (
    id              BIGINT          GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    external_id     TEXT            NOT NULL,                       -- platform-native review ID
    source          review_source   NOT NULL,
    location_id     TEXT,                                           -- GBP location / Яндекс branch
    geo_city        TEXT,
    geo_country     CHAR(2),
    rating          SMALLINT        CHECK (rating BETWEEN 1 AND 5),
    review_text     TEXT,
    reviewer_name   TEXT,
    reviewer_lang   TEXT,                                           -- detected by Claude Haiku 4.5
    sentiment       sentiment_label,
    sentiment_score NUMERIC(4,3)    CHECK (sentiment_score BETWEEN -1 AND 1),
    topics          JSONB           DEFAULT '[]',                   -- ["delivery","packaging",…]
    tags            JSONB           DEFAULT '{}',                   -- {"platform":"gbp","verified":true}
    status          review_status   NOT NULL DEFAULT 'new',
    product_id      TEXT,
    product_name    TEXT,
    ugc_ad_pending  BOOLEAN         NOT NULL DEFAULT FALSE,
    erid_token      TEXT,                                           -- ОРД ERID (ФЗ-38)
    ord_submitted_at TIMESTAMPTZ,
    raw_payload     JSONB,                                          -- original API response
    dedup_hash      TEXT            UNIQUE,                         -- SHA256(source||external_id)
    scraped         BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    CONSTRAINT reviews_external_source_uq UNIQUE (source, external_id)
) PARTITION BY RANGE (created_at);

-- Default partition (catches overflow and pre-partitioned ingestion)
CREATE TABLE IF NOT EXISTS reviews_default PARTITION OF reviews DEFAULT;

-- Quarterly partitions — extend as needed
CREATE TABLE IF NOT EXISTS reviews_2026_q1 PARTITION OF reviews
    FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');
CREATE TABLE IF NOT EXISTS reviews_2026_q2 PARTITION OF reviews
    FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
CREATE TABLE IF NOT EXISTS reviews_2026_q3 PARTITION OF reviews
    FOR VALUES FROM ('2026-07-01') TO ('2026-10-01');
CREATE TABLE IF NOT EXISTS reviews_2026_q4 PARTITION OF reviews
    FOR VALUES FROM ('2026-10-01') TO ('2027-01-01');

CREATE INDEX IF NOT EXISTS idx_reviews_source         ON reviews (source);
CREATE INDEX IF NOT EXISTS idx_reviews_status         ON reviews (status);
CREATE INDEX IF NOT EXISTS idx_reviews_rating         ON reviews (rating);
CREATE INDEX IF NOT EXISTS idx_reviews_sentiment      ON reviews (sentiment);
CREATE INDEX IF NOT EXISTS idx_reviews_location       ON reviews (location_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created        ON reviews (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_tags_gin       ON reviews USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_reviews_topics_gin     ON reviews USING GIN (topics);
CREATE INDEX IF NOT EXISTS idx_reviews_text_trgm      ON reviews USING GIN (review_text gin_trgm_ops)
    WHERE review_text IS NOT NULL;

-- =============================================================================
-- TABLE: responses
-- Tracks every response drafted and/or sent for a review.
-- =============================================================================

CREATE TABLE IF NOT EXISTS responses (
    id              BIGINT          GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    review_id       BIGINT          NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
    body            TEXT            NOT NULL,
    template_id     TEXT,                                           -- Notion template DB ID
    responder       responder_type  NOT NULL DEFAULT 'ai_draft',
    approved_by     TEXT,                                           -- human actor email
    approved_at     TIMESTAMPTZ,
    sent_at         TIMESTAMPTZ,
    platform_ack    JSONB,                                          -- API ack from GBP/Trustpilot/etc
    lang            TEXT,
    char_count      INT             GENERATED ALWAYS AS (char_length(body)) STORED,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_responses_review      ON responses (review_id);
CREATE INDEX IF NOT EXISTS idx_responses_sent        ON responses (sent_at) WHERE sent_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_responses_responder   ON responses (responder);

-- =============================================================================
-- TABLE: case_studies
-- Tracks the full lifecycle from NPS trigger to published case study.
-- =============================================================================

CREATE TABLE IF NOT EXISTS case_studies (
    id                  BIGINT              GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id         BIGINT              NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    review_id           BIGINT              REFERENCES reviews (id) ON DELETE SET NULL,
    status              case_study_status   NOT NULL DEFAULT 'sourced',
    draft               TEXT,                                       -- Claude Opus 4.7 draft
    claude_model        TEXT DEFAULT 'claude-opus-4-7',
    claude_draft_date   TIMESTAMPTZ,
    notion_page_id      TEXT,
    published_url       TEXT,
    published_at        TIMESTAMPTZ,
    hubspot_deal_id     TEXT,
    erid_token          TEXT,                                       -- ОРД ERID for ad use (ФЗ-38)
    ord_submitted_at    TIMESTAMPTZ,
    word_count          INT,
    industry            TEXT,
    use_case            TEXT,
    roi_metric          TEXT,                                       -- headline ROI / metric in case study
    approved_by         TEXT,
    approved_at         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_case_studies_customer  ON case_studies (customer_id);
CREATE INDEX IF NOT EXISTS idx_case_studies_status    ON case_studies (status);
CREATE INDEX IF NOT EXISTS idx_case_studies_published ON case_studies (published_at DESC)
    WHERE published_at IS NOT NULL;

-- =============================================================================
-- TABLE: tickets
-- Zendesk-mirrored support tickets for negative reviews.
-- tstzrange for SLA window + GiST index for overlap queries.
-- =============================================================================

CREATE TABLE IF NOT EXISTS tickets (
    id              BIGINT          GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    review_id       BIGINT          NOT NULL REFERENCES reviews (id) ON DELETE CASCADE,
    zendesk_id      TEXT            UNIQUE,
    assignee        TEXT,
    priority        ticket_priority NOT NULL DEFAULT 'medium',
    status          ticket_status   NOT NULL DEFAULT 'open',
    sla_window      tstzrange       NOT NULL,                       -- [created, sla_due)
    sla_due_at      TIMESTAMPTZ     NOT NULL GENERATED ALWAYS AS (upper(sla_window)) STORED,
    breached        BOOLEAN         NOT NULL DEFAULT FALSE,
    escalated_to    TEXT,
    escalated_at    TIMESTAMPTZ,
    resolved_at     TIMESTAMPTZ,
    resolution_note TEXT,
    created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tickets_review      ON tickets (review_id);
CREATE INDEX IF NOT EXISTS idx_tickets_sla_window  ON tickets USING GIST (sla_window);
CREATE INDEX IF NOT EXISTS idx_tickets_status      ON tickets (status);
CREATE INDEX IF NOT EXISTS idx_tickets_priority    ON tickets (priority);
CREATE INDEX IF NOT EXISTS idx_tickets_due         ON tickets (sla_due_at ASC)
    WHERE status NOT IN ('resolved','closed');

-- =============================================================================
-- TABLE: audit_log
-- Append-only regulatory + operational audit trail.
-- Partitioned by month to keep queries fast as volume grows.
-- =============================================================================

CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGINT      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor           TEXT        NOT NULL,                           -- email | service name | 'system'
    action          TEXT        NOT NULL,                           -- e.g. 'erid_missing', 'review.responded'
    subject_type    TEXT        NOT NULL,                           -- table name or domain object
    subject_id      BIGINT,
    diff            JSONB       DEFAULT '{}',
    ip_address      INET,
    user_agent      TEXT,
    ts              TIMESTAMPTZ NOT NULL DEFAULT NOW()
) PARTITION BY RANGE (ts);

CREATE TABLE IF NOT EXISTS audit_log_default     PARTITION OF audit_log DEFAULT;
CREATE TABLE IF NOT EXISTS audit_log_2026_q1     PARTITION OF audit_log
    FOR VALUES FROM ('2026-01-01') TO ('2026-04-01');
CREATE TABLE IF NOT EXISTS audit_log_2026_q2     PARTITION OF audit_log
    FOR VALUES FROM ('2026-04-01') TO ('2026-07-01');
CREATE TABLE IF NOT EXISTS audit_log_2026_q3     PARTITION OF audit_log
    FOR VALUES FROM ('2026-07-01') TO ('2026-10-01');
CREATE TABLE IF NOT EXISTS audit_log_2026_q4     PARTITION OF audit_log
    FOR VALUES FROM ('2026-10-01') TO ('2027-01-01');

CREATE INDEX IF NOT EXISTS idx_audit_log_actor    ON audit_log (actor);
CREATE INDEX IF NOT EXISTS idx_audit_log_action   ON audit_log (action);
CREATE INDEX IF NOT EXISTS idx_audit_log_subject  ON audit_log (subject_type, subject_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_ts       ON audit_log (ts DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_diff_gin ON audit_log USING GIN (diff);

-- =============================================================================
-- UPDATED_AT trigger (shared)
-- =============================================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$ DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['reviews','responses','customers','case_studies','tickets']
  LOOP
    EXECUTE format('
      DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;
      CREATE TRIGGER trg_%I_updated_at
        BEFORE UPDATE ON %I
        FOR EACH ROW EXECUTE FUNCTION set_updated_at();
    ', t, t, t, t);
  END LOOP;
END $$;

-- =============================================================================
-- SEED: review request dedup key helper function
-- =============================================================================

CREATE OR REPLACE FUNCTION review_dedup_hash(p_source TEXT, p_external_id TEXT)
RETURNS TEXT LANGUAGE sql IMMUTABLE AS $$
  SELECT encode(digest(p_source || '::' || p_external_id, 'sha256'), 'hex');
$$;

-- On-conflict upsert helper used by n8n ingest node:
-- INSERT INTO reviews (..., dedup_hash) VALUES (..., review_dedup_hash($source, $ext_id))
-- ON CONFLICT (dedup_hash) DO UPDATE SET updated_at = NOW(), status = EXCLUDED.status;
