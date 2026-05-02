-- ============================================================================
-- 001-schema.sql — ABM / EBM / Personalization stack — PostgreSQL 16
-- ============================================================================
-- Tables:
--   target_accounts    — ABM target account list with tiers and scoring
--   experiments        — Experiment metadata (GrowthBook + Statsig)
--   variants           — Per-variant config and generated copy
--   exposures          — Visitor × variant assignment events
--   personalizations   — Content swap rules: segment → content mapping
--   audit_log          — Immutable append-only event log
-- ============================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";  -- for fuzzy domain search

-- ---------------------------------------------------------------------------
-- target_accounts
-- ---------------------------------------------------------------------------
-- Stores the ABM target account list (TAL) with ICP scores and tier assignments.
-- One row per domain. Updated on re-ingestion via ON CONFLICT DO UPDATE.

CREATE TABLE IF NOT EXISTS target_accounts (
  id                    UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  domain                TEXT        NOT NULL UNIQUE,
  company_name          TEXT        NOT NULL DEFAULT '',
  industry              TEXT,
  headcount             INT,
  annual_revenue_usd    BIGINT,

  -- Scoring
  icp_score             NUMERIC(5,2) NOT NULL DEFAULT 0
                          CHECK (icp_score >= 0 AND icp_score <= 100),
  abm_tier              SMALLINT    NOT NULL DEFAULT 0
                          CHECK (abm_tier BETWEEN 0 AND 3),
                          -- 0 = below threshold, 1 = enterprise, 2 = mid-market, 3 = long-tail
  score_breakdown       JSONB       NOT NULL DEFAULT '{}',
  -- e.g. {"firmographic": 30, "intent": 20, "engagement": 15, "enrichment_bonus": 5}

  -- Clearbit enrichment metadata
  clearbit_enriched     BOOLEAN     NOT NULL DEFAULT FALSE,
  clearbit_industry     TEXT,
  clearbit_employees    INT,
  clearbit_revenue      BIGINT,
  clearbit_tech         TEXT[]      DEFAULT '{}',
  clearbit_tags         TEXT[]      DEFAULT '{}',

  -- Activation state
  batch_id              TEXT,
  enrolled_channels     TEXT[]      DEFAULT '{}',
  -- e.g. ['linkedin', 'email', 'directmail']
  hubspot_company_id    TEXT,
  hubspot_contact_id    TEXT,
  linkedin_audience_id  TEXT,

  -- Lifecycle
  existing_customer     BOOLEAN     NOT NULL DEFAULT FALSE,
  last_seen_at          TIMESTAMPTZ,
  last_enriched_at      TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_target_accounts_tier
  ON target_accounts (abm_tier, icp_score DESC);
CREATE INDEX IF NOT EXISTS idx_target_accounts_domain_trgm
  ON target_accounts USING gin (domain gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_target_accounts_batch
  ON target_accounts (batch_id);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_target_accounts_updated
  BEFORE UPDATE ON target_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------------------------------------------------------------------------
-- experiments
-- ---------------------------------------------------------------------------
-- Experiment metadata. One row per experiment (maps to a GrowthBook feature
-- flag + a Statsig experiment). Status lifecycle:
--   setup → running → concluded → archived

CREATE TABLE IF NOT EXISTS experiments (
  id                      TEXT        PRIMARY KEY,
  -- format: exp_{timestamp}_{random4}
  name                    TEXT        NOT NULL,
  hypothesis              TEXT        NOT NULL,

  -- Metrics
  primary_metric          TEXT        NOT NULL,
  guardrail_metrics       TEXT[]      NOT NULL DEFAULT '{}',
  mde_pct                 NUMERIC(6,3) NOT NULL DEFAULT 5.0,
  alpha                   NUMERIC(5,3) NOT NULL DEFAULT 0.05,

  -- Rollout
  initial_traffic_pct     NUMERIC(5,2) NOT NULL DEFAULT 10.0,
  current_traffic_pct     NUMERIC(5,2) NOT NULL DEFAULT 10.0,
  max_duration_days       INT         NOT NULL DEFAULT 30,

  -- External references
  growthbook_flag_key     TEXT,
  statsig_experiment_id   TEXT,

  -- Ownership
  owner_email             TEXT,
  tags                    TEXT[]      DEFAULT '{}',
  copy_generated          BOOLEAN     NOT NULL DEFAULT FALSE,

  -- Status
  status                  TEXT        NOT NULL DEFAULT 'setup'
                            CHECK (status IN ('setup','running','concluded','archived','paused')),
  result_summary          JSONB,
  -- e.g. {"action": "stop_winner", "winner": "roi_headline", "p_value": 0.02, "relative_lift": 0.38}

  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  concluded_at            TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_experiments_status
  ON experiments (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_experiments_gb_flag
  ON experiments (growthbook_flag_key);
CREATE INDEX IF NOT EXISTS idx_experiments_owner
  ON experiments (owner_email);

CREATE TRIGGER trg_experiments_updated
  BEFORE UPDATE ON experiments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------------------------------------------------------------------------
-- variants
-- ---------------------------------------------------------------------------
-- Per-variant configuration and AI-generated copy. Multiple rows per experiment.

CREATE TABLE IF NOT EXISTS variants (
  id                UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  experiment_id     TEXT        NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  variant_index     SMALLINT    NOT NULL,  -- 0 = control
  name              TEXT        NOT NULL,
  is_control        BOOLEAN     NOT NULL DEFAULT FALSE,
  description       TEXT,

  -- Generated copy (from variant-generator.ts / Claude claude-opus-4-5)
  generated_copy    JSONB       NOT NULL DEFAULT '{}',
  -- e.g. {"headline": "...", "subheadline": "...", "cta": "...", "value_prop": "..."}

  -- Results snapshot (updated by rollout-check cron)
  impressions       INT         NOT NULL DEFAULT 0,
  conversions       INT         NOT NULL DEFAULT 0,
  revenue_usd       NUMERIC(12,2),
  posterior_mean    NUMERIC(8,6),
  probability_best  NUMERIC(6,4),
  relative_lift     NUMERIC(8,4),

  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (experiment_id, variant_index)
);

CREATE INDEX IF NOT EXISTS idx_variants_experiment
  ON variants (experiment_id, variant_index);

CREATE TRIGGER trg_variants_updated
  BEFORE UPDATE ON variants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------------------------------------------------------------------------
-- exposures
-- ---------------------------------------------------------------------------
-- Visitor × variant assignment events.
-- High insert rate — partitioned by month if > 10M rows/month is expected.
-- ip_hash: MD5 of visitor IP for privacy (no raw IPs stored).

CREATE TABLE IF NOT EXISTS exposures (
  id                UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  anonymous_id      TEXT        NOT NULL,
  session_id        TEXT,
  account_id        UUID        REFERENCES target_accounts(id),
  account_domain    TEXT,

  -- Segment / personalization context
  segment_name      TEXT        NOT NULL DEFAULT 'default',
  account_tier      SMALLINT    NOT NULL DEFAULT 0,

  -- Page context
  page_url          TEXT        NOT NULL,
  page_path         TEXT,

  -- Personalization result
  content_swap      JSONB       NOT NULL DEFAULT '{}',
  -- e.g. {"hero_headline": "...", "cta_text": "...", "logo_strip": [...]}
  personalized      BOOLEAN     NOT NULL DEFAULT FALSE,
  reveal_success    BOOLEAN     NOT NULL DEFAULT FALSE,

  -- Privacy
  ip_hash           TEXT,       -- MD5(ip) — no raw IP stored

  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exposures_anon_id
  ON exposures (anonymous_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exposures_account
  ON exposures (account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exposures_segment
  ON exposures (segment_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_exposures_created_at
  ON exposures (created_at DESC);

-- ---------------------------------------------------------------------------
-- personalizations
-- ---------------------------------------------------------------------------
-- Content swap rules per account segment or domain.
-- Active rules are fetched in real time by workflow-3 on each page load.

CREATE TABLE IF NOT EXISTS personalizations (
  id                UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,

  -- Target: either a specific account domain or a segment name
  account_domain    TEXT,       -- specific domain (e.g. "salesforce.com")
  segment_name      TEXT,       -- segment class (e.g. "tier_1", "fintech", "enterprise")
  abm_tier          SMALLINT,   -- if non-null, applies to all accounts of this tier

  -- Content rules (JSON blob consumed by workflow-3)
  content_rules     JSONB       NOT NULL DEFAULT '{}',
  -- Structure:
  -- {
  --   "hero_headline": "string or null",
  --   "hero_subheadline": "string or null",
  --   "cta_text": "string or null",
  --   "logo_strip": ["logo_url_1", ...] or null,
  --   "social_proof": {"quote": "...", "author": "...", "company": "..."} or null,
  --   "case_study_url": "string or null",
  --   "page_paths": ["string", ...] or null  -- null = all pages
  -- }

  -- Lifecycle
  active            BOOLEAN     NOT NULL DEFAULT TRUE,
  priority          SMALLINT    NOT NULL DEFAULT 50,
  -- lower = higher priority when multiple rules match
  valid_from        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until       TIMESTAMPTZ,        -- null = no expiry

  created_by        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_personalizations_domain
  ON personalizations (account_domain, active, priority)
  WHERE active = TRUE;
CREATE INDEX IF NOT EXISTS idx_personalizations_segment
  ON personalizations (segment_name, active, priority)
  WHERE active = TRUE;
CREATE INDEX IF NOT EXISTS idx_personalizations_tier
  ON personalizations (abm_tier, active, priority)
  WHERE active = TRUE AND abm_tier IS NOT NULL;

CREATE TRIGGER trg_personalizations_updated
  BEFORE UPDATE ON personalizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ---------------------------------------------------------------------------
-- audit_log
-- ---------------------------------------------------------------------------
-- Immutable append-only event log. Never UPDATE or DELETE rows.
-- Events: abm_tier_assigned, experiment_created, experiment_concluded,
--         personalization_activated, ff_cleanup_run, schema_migration, etc.

CREATE TABLE IF NOT EXISTS audit_log (
  id            UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  event_type    TEXT        NOT NULL,
  entity_type   TEXT        NOT NULL,  -- 'target_account', 'experiment', 'feature_flag', etc.
  entity_id     TEXT,                  -- UUID or string ID of the affected entity
  actor         TEXT,                  -- user email or 'n8n-workflow-X' or 'cron'
  payload       JSONB       NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_log_event_type
  ON audit_log (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_entity
  ON audit_log (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at
  ON audit_log (created_at DESC);

-- Prevent accidental updates/deletes on audit_log (belt-and-suspenders)
CREATE OR REPLACE RULE audit_log_no_update AS
  ON UPDATE TO audit_log DO INSTEAD NOTHING;
CREATE OR REPLACE RULE audit_log_no_delete AS
  ON DELETE TO audit_log DO INSTEAD NOTHING;

-- ---------------------------------------------------------------------------
-- Seed: default personalization rules for ABM tiers
-- ---------------------------------------------------------------------------
INSERT INTO personalizations (segment_name, abm_tier, content_rules, priority, active, created_by)
VALUES
  ('tier_1', 1, '{
    "hero_headline": "Built for enterprise teams like yours",
    "hero_subheadline": "Join 400+ companies using our platform to reduce attribution gaps by 40%",
    "cta_text": "See how it works for you",
    "social_proof": {"quote": "Cut our attribution discrepancy from 35% to under 5% in 6 weeks", "author": "VP Marketing", "company": "Mid-market SaaS"},
    "page_paths": null
  }'::jsonb, 10, TRUE, 'seed'),
  ('tier_2', 2, '{
    "hero_headline": "Scale your marketing analytics",
    "hero_subheadline": "From fragmented data to unified attribution in 2 weeks",
    "cta_text": "Start your free audit",
    "page_paths": ["/", "/pricing", "/features"]
  }'::jsonb, 20, TRUE, 'seed'),
  ('tier_3', 3, '{
    "cta_text": "Explore the platform",
    "page_paths": ["/pricing"]
  }'::jsonb, 30, TRUE, 'seed')
ON CONFLICT DO NOTHING;
