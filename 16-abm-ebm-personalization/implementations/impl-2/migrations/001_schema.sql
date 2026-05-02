-- ============================================================
-- ABM/EBM Personalization Engine — impl-2 schema
-- PostgreSQL 16
-- ============================================================

BEGIN;

-- -------------------------------------------------------
-- Experiments
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS experiments (
  id                        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                      TEXT NOT NULL,
  hypothesis                TEXT NOT NULL,
  description               TEXT,
  metric                    TEXT NOT NULL,
  variants_json             JSONB NOT NULL DEFAULT '[]',
  traffic_split             NUMERIC(5,4) NOT NULL DEFAULT 0.1,
  growthbook_experiment_id  TEXT,
  statsig_experiment_key    TEXT,
  status                    TEXT NOT NULL DEFAULT 'draft'
                            CHECK (status IN ('draft','running','paused','completed','stopped')),
  created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_experiments_status ON experiments (status);
CREATE INDEX IF NOT EXISTS idx_experiments_growthbook ON experiments (growthbook_experiment_id)
  WHERE growthbook_experiment_id IS NOT NULL;

-- -------------------------------------------------------
-- Assignments: user_id × experiment_id × variant
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS assignments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id  UUID NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  user_id        TEXT NOT NULL,
  anonymous_id   TEXT,
  variant        TEXT NOT NULL,
  converted_at   TIMESTAMPTZ,
  conversion_value NUMERIC(12,4),
  metadata_json  JSONB DEFAULT '{}',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_assignments_unique
  ON assignments (experiment_id, user_id);
CREATE INDEX IF NOT EXISTS idx_assignments_experiment ON assignments (experiment_id);
CREATE INDEX IF NOT EXISTS idx_assignments_variant ON assignments (experiment_id, variant);

-- -------------------------------------------------------
-- Experiment stats snapshots (populated by nightly worker)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS experiment_stats_snapshots (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  experiment_id            UUID NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  variants_json            JSONB NOT NULL,
  growthbook_results_json  JSONB,
  snapshot_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exp_stats_experiment ON experiment_stats_snapshots (experiment_id, snapshot_at DESC);

-- -------------------------------------------------------
-- Feature Flags
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS flags (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key                TEXT NOT NULL UNIQUE,
  description        TEXT,
  value_type         TEXT NOT NULL CHECK (value_type IN ('boolean','string','number','json')),
  default_value      JSONB NOT NULL,
  environments_json  JSONB NOT NULL DEFAULT '{}',
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_flags_key ON flags (key);

-- -------------------------------------------------------
-- Account Identifications (reverse-IP + enrichment results)
-- ФЗ-152 / GDPR: no raw IPs stored. expires_at enforces 180-day TTL.
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS account_identifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id    TEXT NOT NULL UNIQUE,
  ip_hash         TEXT NOT NULL,  -- SHA-256 of original IP, for audit trail only
  company_name    TEXT,
  domain          TEXT,
  industry        TEXT,
  employee_range  TEXT,
  country         TEXT,
  buying_stage    TEXT CHECK (buying_stage IN ('awareness','consideration','decision','purchase')),
  intent_score    NUMERIC(5,2),
  expires_at      TIMESTAMPTZ NOT NULL,  -- enforced retention; scrubbed by cleanup job
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_acct_ident_anonymous ON account_identifications (anonymous_id);
CREATE INDEX IF NOT EXISTS idx_acct_ident_domain ON account_identifications (domain)
  WHERE domain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_acct_ident_expires ON account_identifications (expires_at);

-- -------------------------------------------------------
-- Segments (ABM tiers)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS segments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL UNIQUE,
  tier           TEXT NOT NULL CHECK (tier IN ('tier1','tier2','tier3','lal')),
  description    TEXT,
  criteria_json  JSONB DEFAULT '{}',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_segments_tier ON segments (tier);

-- -------------------------------------------------------
-- Segment Memberships
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS segment_memberships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  segment_id      UUID NOT NULL REFERENCES segments(id) ON DELETE CASCADE,
  account_domain  TEXT NOT NULL,
  tier            TEXT NOT NULL CHECK (tier IN ('tier1','tier2','tier3','lal')),
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (segment_id, account_domain)
);

CREATE INDEX IF NOT EXISTS idx_seg_members_domain ON segment_memberships (account_domain);
CREATE INDEX IF NOT EXISTS idx_seg_members_tier ON segment_memberships (tier) WHERE active = TRUE;

-- -------------------------------------------------------
-- Personalization Sessions (exposure log)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS personalization_sessions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id    TEXT NOT NULL,
  account_domain  TEXT,
  variant_id      TEXT,
  page_url        TEXT NOT NULL,
  segment         TEXT,
  rules_json      JSONB DEFAULT '{}',
  active          BOOLEAN NOT NULL DEFAULT TRUE,  -- TRUE = rule still applies; FALSE = exposure only
  priority        INT NOT NULL DEFAULT 0,
  converted_at    TIMESTAMPTZ,
  conversion_goal TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pers_sessions_domain ON personalization_sessions (account_domain)
  WHERE account_domain IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_pers_sessions_anonymous ON personalization_sessions (anonymous_id);
CREATE INDEX IF NOT EXISTS idx_pers_sessions_segment ON personalization_sessions (segment);
CREATE INDEX IF NOT EXISTS idx_pers_sessions_created ON personalization_sessions (created_at DESC);

-- -------------------------------------------------------
-- Audience Sync Log
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS audience_sync_log (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tier                 TEXT NOT NULL,
  platform             TEXT NOT NULL,
  segment_name         TEXT NOT NULL,
  terminus_segment_id  TEXT,
  domain_count         INT NOT NULL DEFAULT 0,
  synced_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audience_sync_tier ON audience_sync_log (tier, synced_at DESC);

-- -------------------------------------------------------
-- Cohort Snapshots (from cohort-analyzer worker)
-- -------------------------------------------------------
CREATE TABLE IF NOT EXISTS cohort_snapshots (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_type  TEXT NOT NULL,
  data_json      JSONB NOT NULL,
  window_days    INT NOT NULL,
  computed_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cohort_type ON cohort_snapshots (analysis_type, computed_at DESC);

-- -------------------------------------------------------
-- Privacy cleanup function (ФЗ-152 / GDPR)
-- Scrubs account_identifications where expires_at has passed.
-- Schedule with pg_cron: SELECT cron.schedule('0 3 * * *', 'SELECT purge_expired_identifications()');
-- -------------------------------------------------------
CREATE OR REPLACE FUNCTION purge_expired_identifications() RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM account_identifications WHERE expires_at <= NOW();
  RAISE NOTICE 'purge_expired_identifications: deleted stale records';
END;
$$;

COMMIT;
