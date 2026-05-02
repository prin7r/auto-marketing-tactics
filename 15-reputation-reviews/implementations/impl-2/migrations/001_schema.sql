-- Migration 001: Core schema
-- ФЗ-152 compliance:
--   reviewer_display_name is pseudonymized after 1 year (see cleanup job in worker)
--   raw_data JSONB is scrubbed of PII columns (reviewer.email, uid) at ingest

BEGIN;

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ─────────────────────────────────────────────
-- Locations (multi-location support)
-- ─────────────────────────────────────────────
CREATE TABLE locations (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT        NOT NULL,
    brand_voice   TEXT        NOT NULL DEFAULT 'Professional and friendly',
    -- Per-platform listing IDs
    gbp_location_name         TEXT,   -- accounts/{acct}/locations/{loc}
    yandex_business_id        TEXT,
    dgis_object_id            TEXT,
    trustpilot_business_unit  TEXT,
    g2_product_id             TEXT,
    birdeye_business_id       TEXT,
    otzovik_product_slug      TEXT,
    -- Metadata
    city           TEXT,
    country_code   CHAR(2)    DEFAULT 'RU',
    timezone       TEXT       DEFAULT 'Europe/Moscow',
    is_active      BOOLEAN    NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- Reviews (unified feed from all platforms)
-- ─────────────────────────────────────────────
CREATE TABLE reviews (
    id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id           UUID        NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    platform              TEXT        NOT NULL, -- gbp, yandex_maps, dgis, trustpilot, g2, birdeye_*, otzovik
    external_id           TEXT        NOT NULL,
    rating                SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text                  TEXT        NOT NULL DEFAULT '',
    -- ФЗ-152: pseudonymized after 1 year (see cleanup worker)
    reviewer_display_name TEXT        NOT NULL DEFAULT 'Reviewer',
    -- Sentiment (from src/lib/sentiment.ts pre-filter)
    sentiment_score       NUMERIC(5,4),
    sentiment_label       TEXT        CHECK (sentiment_label IN ('positive', 'negative', 'neutral')),
    sentiment_confidence  NUMERIC(4,3),
    lang                  CHAR(5),    -- ru, en, mixed
    -- Reply state
    has_platform_reply    BOOLEAN     NOT NULL DEFAULT FALSE,
    -- Flags
    is_alerted            BOOLEAN     NOT NULL DEFAULT FALSE,
    is_case_study_source  BOOLEAN     NOT NULL DEFAULT FALSE,
    -- Timestamps
    published_at          TIMESTAMPTZ NOT NULL,
    ingested_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    -- ФЗ-152: raw PII scrubbed at ingest; reviewer uid/email stripped
    raw_data              JSONB,
    -- Dedup key
    UNIQUE (platform, external_id)
);

CREATE INDEX idx_reviews_location   ON reviews(location_id);
CREATE INDEX idx_reviews_rating     ON reviews(rating);
CREATE INDEX idx_reviews_platform   ON reviews(platform);
CREATE INDEX idx_reviews_published  ON reviews(published_at DESC);
CREATE INDEX idx_reviews_sentiment  ON reviews(sentiment_label);
CREATE INDEX idx_reviews_text_trgm  ON reviews USING GIN (text gin_trgm_ops);

-- ─────────────────────────────────────────────
-- Replies (drafted + published)
-- ─────────────────────────────────────────────
CREATE TABLE replies (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id       UUID        NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
    draft_text      TEXT        NOT NULL,
    final_text      TEXT,
    status          TEXT        NOT NULL DEFAULT 'draft'
                                CHECK (status IN ('draft', 'approved', 'published', 'rejected', 'failed')),
    drafted_by      TEXT        NOT NULL DEFAULT 'claude-sonnet-4-6',
    approved_by     TEXT,       -- user id or email
    published_at    TIMESTAMPTZ,
    publish_error   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_replies_review  ON replies(review_id);
CREATE INDEX idx_replies_status  ON replies(status);

-- ─────────────────────────────────────────────
-- Review invitations (post-purchase requests)
-- ─────────────────────────────────────────────
CREATE TABLE invitations (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id     UUID        NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    -- ФЗ-152: email/phone are PII — stored encrypted or pseudonymized
    customer_email  TEXT,       -- nullable if SMS-only
    customer_phone  TEXT,       -- nullable if email-only
    target_platform TEXT        NOT NULL, -- gbp, yandex_maps, trustpilot, g2
    order_id        TEXT,
    channel         TEXT        NOT NULL CHECK (channel IN ('email', 'sms', 'whatsapp')),
    status          TEXT        NOT NULL DEFAULT 'pending'
                                CHECK (status IN ('pending', 'sent', 'clicked', 'converted', 'failed')),
    sent_at         TIMESTAMPTZ,
    clicked_at      TIMESTAMPTZ,
    converted_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invitations_location ON invitations(location_id);
CREATE INDEX idx_invitations_status   ON invitations(status);

-- ─────────────────────────────────────────────
-- Alerts (1-star events, sentiment spikes)
-- ─────────────────────────────────────────────
CREATE TABLE alerts (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id     UUID        NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    review_id       UUID        REFERENCES reviews(id) ON DELETE SET NULL,
    alert_type      TEXT        NOT NULL CHECK (alert_type IN ('one_star', 'sentiment_drop', 'volume_spike')),
    severity        TEXT        NOT NULL CHECK (severity IN ('critical', 'high', 'medium')),
    message         TEXT        NOT NULL,
    is_acknowledged BOOLEAN     NOT NULL DEFAULT FALSE,
    acknowledged_by TEXT,
    acknowledged_at TIMESTAMPTZ,
    notified_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_location ON alerts(location_id);
CREATE INDEX idx_alerts_acked    ON alerts(is_acknowledged);

-- ─────────────────────────────────────────────
-- Case studies (AI-drafted from testimonials)
-- ─────────────────────────────────────────────
CREATE TABLE case_studies (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id     UUID        NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    source_review_id UUID       REFERENCES reviews(id) ON DELETE SET NULL,
    headline        TEXT        NOT NULL,
    problem         TEXT        NOT NULL,
    solution        TEXT        NOT NULL,
    result          TEXT        NOT NULL,
    quote           TEXT        NOT NULL,
    status          TEXT        NOT NULL DEFAULT 'draft'
                                CHECK (status IN ('draft', 'approved', 'published', 'rejected')),
    approved_by     TEXT,
    published_url   TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- Sentiment rollups (hourly aggregates)
-- ─────────────────────────────────────────────
CREATE TABLE sentiment_rollups (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    location_id     UUID        NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
    platform        TEXT,       -- NULL = all platforms
    period_start    TIMESTAMPTZ NOT NULL,
    period_end      TIMESTAMPTZ NOT NULL,
    review_count    INT         NOT NULL DEFAULT 0,
    avg_rating      NUMERIC(3,2),
    avg_sentiment   NUMERIC(5,4),
    positive_count  INT         NOT NULL DEFAULT 0,
    negative_count  INT         NOT NULL DEFAULT 0,
    neutral_count   INT         NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (location_id, platform, period_start)
);

CREATE INDEX idx_rollups_location ON sentiment_rollups(location_id);
CREATE INDEX idx_rollups_period   ON sentiment_rollups(period_start DESC);

-- ─────────────────────────────────────────────
-- PII cleanup tracking (ФЗ-152)
-- ─────────────────────────────────────────────
CREATE TABLE pii_cleanup_log (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id       UUID        NOT NULL,
    cleaned_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fields_scrubbed TEXT[]      NOT NULL
);

COMMIT;
