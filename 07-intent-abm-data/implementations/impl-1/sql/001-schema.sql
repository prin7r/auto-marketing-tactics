-- =============================================================================
-- Intent ABM Pipeline — PostgreSQL Schema
-- Database: abmdb
-- =============================================================================

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- for fuzzy text search on company names

-- =============================================================================
-- accounts — master account (company) record
-- =============================================================================

CREATE TABLE IF NOT EXISTS accounts (
    id                          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain                      TEXT NOT NULL UNIQUE,
    company_name                TEXT,
    employee_count              INTEGER,
    industry                    TEXT,
    sub_industry                TEXT,
    annual_revenue              TEXT,           -- Apollo.io string: "$5M - $10M"
    technologies                JSONB DEFAULT '[]',   -- Array of tech names from Apollo
    keywords                    JSONB DEFAULT '[]',   -- Apollo keywords
    linkedin_url                TEXT,
    location_country            TEXT,
    location_city               TEXT,

    -- ABM scoring
    tier                        TEXT CHECK (tier IN ('HOT', 'WARM', 'COLD')) DEFAULT 'COLD',
    composite_score             INTEGER DEFAULT 0,
    score_breakdown             JSONB,           -- { icp_fit, bombora_intent, sixsense_stage, ... }
    tier_reason                 TEXT,
    icp_embedding_similarity    FLOAT,           -- 0-1 cosine similarity from icp-embedder.ts

    -- Intent signals (latest values — history in intent_signals table)
    bombora_surge_score         INTEGER DEFAULT 0,
    bombora_topics              JSONB DEFAULT '[]',
    sixsense_buying_stage       TEXT,
    sixsense_score              FLOAT,

    -- Contacts (latest Cognism pull — full history in contacts table)
    cognism_contacts            JSONB DEFAULT '[]',

    -- ABM state
    hubspot_company_id          TEXT,           -- HubSpot CRM object ID
    salesforce_account_id       TEXT,           -- Salesforce Account ID (if SFDC used)
    in_hubspot_target_list      BOOLEAN DEFAULT FALSE,
    pitch_generated_at          TIMESTAMPTZ,

    -- Timestamps
    first_seen_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_scored_at              TIMESTAMPTZ,

    -- Audit
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accounts_tier ON accounts (tier);
CREATE INDEX IF NOT EXISTS idx_accounts_composite_score ON accounts (composite_score DESC);
CREATE INDEX IF NOT EXISTS idx_accounts_last_seen ON accounts (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS idx_accounts_company_name_trgm ON accounts USING gin (company_name gin_trgm_ops);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER accounts_updated_at
    BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- contacts — individual contact records (decision-makers at target accounts)
-- =============================================================================

CREATE TABLE IF NOT EXISTS contacts (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain              TEXT NOT NULL REFERENCES accounts(domain) ON DELETE CASCADE,
    first_name          TEXT,
    last_name           TEXT,
    full_name           TEXT GENERATED ALWAYS AS (first_name || ' ' || last_name) STORED,
    title               TEXT,
    email               TEXT,
    mobile              TEXT,
    linkedin_url        TEXT,
    seniority           TEXT,           -- C-Suite, VP, Director, Manager
    department          TEXT,
    data_source         TEXT,           -- cognism, apollo, clearbit, manual
    gdpr_basis          TEXT DEFAULT 'legitimate_interest',
    is_primary          BOOLEAN DEFAULT FALSE,
    hubspot_contact_id  TEXT,
    outreach_prospect_id TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contacts_domain ON contacts (domain);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts (email);
CREATE TRIGGER contacts_updated_at
    BEFORE UPDATE ON contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- intent_signals — historical log of all intent events per account
-- =============================================================================

CREATE TABLE IF NOT EXISTS intent_signals (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain          TEXT NOT NULL,          -- not FK'd — accounts may not exist yet when signal arrives
    signal_source   TEXT NOT NULL,          -- bombora_cognism, sixsense, leadfeeder, clearbit, manual
    surge_score     INTEGER,                -- Bombora surge score 0-100
    buying_stage    TEXT,                   -- 6sense stage: Awareness/Consideration/Decision/Purchase
    topics          JSONB DEFAULT '[]',     -- Intent topic array
    raw_payload     JSONB,                  -- Full API response for debugging
    recorded_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_signals_domain ON intent_signals (domain);
CREATE INDEX IF NOT EXISTS idx_signals_source ON intent_signals (signal_source);
CREATE INDEX IF NOT EXISTS idx_signals_recorded_at ON intent_signals (recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_signals_domain_recorded ON intent_signals (domain, recorded_at DESC);

-- =============================================================================
-- engagements — website visits, email events, meeting bookings, replies
-- =============================================================================

CREATE TABLE IF NOT EXISTS engagements (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain          TEXT NOT NULL,
    event_type      TEXT NOT NULL,  -- website_visit, email_open, email_reply, meeting_booked,
                                    -- linkedin_view, sendoso_redeemed, ad_click
    pages_visited   JSONB DEFAULT '[]',
    visit_time      TIMESTAMPTZ,
    source_medium   TEXT,           -- utm_source/utm_medium
    email_subject   TEXT,           -- for email events
    sequence_id     TEXT,           -- Outreach sequence ID
    metadata        JSONB DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_engagements_domain ON engagements (domain);
CREATE INDEX IF NOT EXISTS idx_engagements_event_type ON engagements (event_type);
CREATE INDEX IF NOT EXISTS idx_engagements_created_at ON engagements (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_engagements_domain_event ON engagements (domain, event_type);

-- =============================================================================
-- cadences — active ABM cadence enrollment per account
-- =============================================================================

CREATE TABLE IF NOT EXISTS cadences (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain                  TEXT NOT NULL UNIQUE,
    company_name            TEXT,
    tier                    TEXT NOT NULL CHECK (tier IN ('HOT', 'WARM', 'COLD')),
    composite_score         INTEGER,
    status                  TEXT NOT NULL DEFAULT 'active'
                                CHECK (status IN ('active', 'paused', 'completed', 'unsubscribed')),
    channels                JSONB DEFAULT '{}',     -- { outreach, linkedin_audience, linkedin_ads, sendoso }
    outreach_prospect_id    TEXT,
    outreach_sequence_id    TEXT,
    linkedin_campaign_id    TEXT,
    sendoso_send_id         TEXT,
    sendoso_eligible        BOOLEAN DEFAULT FALSE,  -- HOT tier only, after reply
    email_sends             INTEGER DEFAULT 0,
    email_opens             INTEGER DEFAULT 0,
    email_replies           INTEGER DEFAULT 0,
    meetings_booked         INTEGER DEFAULT 0,
    opportunity_created     BOOLEAN DEFAULT FALSE,
    enrolled_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_activity_at        TIMESTAMPTZ,
    completed_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cadences_status ON cadences (status);
CREATE INDEX IF NOT EXISTS idx_cadences_tier ON cadences (tier);
CREATE INDEX IF NOT EXISTS idx_cadences_enrolled_at ON cadences (enrolled_at DESC);
CREATE TRIGGER cadences_updated_at
    BEFORE UPDATE ON cadences
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================================================
-- pitches — AI-generated pitch bundles (Claude Opus 4.7)
-- =============================================================================

CREATE TABLE IF NOT EXISTS pitches (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    domain                  TEXT NOT NULL UNIQUE,
    company_name            TEXT,
    tier                    TEXT,
    email_subject_a         TEXT,
    email_subject_b         TEXT,
    email_opener            TEXT,
    linkedin_inmail         TEXT,
    sendoso_card_insert     TEXT,
    sdr_talk_track          TEXT,
    model_used              TEXT DEFAULT 'claude-opus-4-7',
    triage_passed           BOOLEAN DEFAULT TRUE,
    generated_at            TIMESTAMPTZ,
    used_at                 TIMESTAMPTZ,        -- when an SDR marked it as used
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pitches_domain ON pitches (domain);
CREATE INDEX IF NOT EXISTS idx_pitches_generated_at ON pitches (generated_at DESC);

-- =============================================================================
-- icp_profiles — stored ICP embedding vectors (one row per profile)
-- =============================================================================

CREATE TABLE IF NOT EXISTS icp_profiles (
    id              TEXT PRIMARY KEY,       -- 'default' or custom name
    description     TEXT NOT NULL,
    embedding       FLOAT8[],               -- text-embedding-3-large: 3072 dimensions
    model           TEXT NOT NULL DEFAULT 'text-embedding-3-large',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- audit_log — all significant state changes for compliance + debugging
-- =============================================================================

CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGSERIAL PRIMARY KEY,
    table_name      TEXT NOT NULL,
    record_id       TEXT NOT NULL,           -- UUID as text for flexibility
    action          TEXT NOT NULL,           -- INSERT, UPDATE, DELETE, SCORE, ENROLL, ALERT
    changed_fields  JSONB,
    old_values      JSONB,
    new_values      JSONB,
    triggered_by    TEXT DEFAULT 'n8n',     -- n8n, cli, manual, api
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_table_record ON audit_log (table_name, record_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log (action);
