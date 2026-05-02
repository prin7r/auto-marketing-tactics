-- =============================================================================
-- 001-schema.sql  —  Affiliate / Referral program core schema
-- PostgreSQL 16+
-- Applied automatically by docker-entrypoint-initdb.d (first boot)
-- Re-runnable: uses IF NOT EXISTS / CREATE TABLE IF NOT EXISTS throughout
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid(), crypt()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";    -- trigram indexes on email/name search
CREATE EXTENSION IF NOT EXISTS "btree_gin";  -- composite GIN indexes

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE payment_method_enum AS ENUM ('stripe', 'yookassa', 'wire', 'crypto');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE partner_status_enum AS ENUM ('pending', 'active', 'suspended', 'terminated');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE network_enum AS ENUM ('impact', 'admitad', 'cj', 'partnerstack', 'refersion', 'direct');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE conversion_status_enum AS ENUM ('pending', 'approved', 'rejected', 'reversed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE payout_status_enum AS ENUM ('scheduled', 'processing', 'paid', 'failed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE fraud_severity_enum AS ENUM ('low', 'medium', 'high', 'critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE commission_tier_enum AS ENUM ('tier1', 'tier2', 'tier3', 'bonus', 'override');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- TABLE: partners
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS partners (
  id                  UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
  email               TEXT            NOT NULL UNIQUE,
  name                TEXT            NOT NULL,
  company_name        TEXT,
  country             CHAR(2)         NOT NULL,           -- ISO 3166-1 alpha-2
  tax_country         CHAR(2)         NOT NULL,           -- jurisdiction for 1099/НДФЛ
  -- tax_id is stored as a SHA-256 hex so we never persist raw PII in plaintext;
  -- the original value is submitted through a KYC portal that hashes before insert
  tax_id_hashed       TEXT,                               -- SHA-256(tax_id)
  payment_method      payment_method_enum NOT NULL DEFAULT 'stripe',
  stripe_account_id   TEXT,                               -- Stripe Connect account
  yookassa_wallet_id  TEXT,                               -- YooKassa wallet ID
  status              partner_status_enum NOT NULL DEFAULT 'pending',
  tier                SMALLINT        NOT NULL DEFAULT 1 CHECK (tier BETWEEN 1 AND 5),
  commission_rate     NUMERIC(5,4)    NOT NULL DEFAULT 0.10, -- e.g. 0.10 = 10%
  cookie_window_days  SMALLINT        NOT NULL DEFAULT 30,
  referred_by         UUID            REFERENCES partners (id) ON DELETE SET NULL,
  signup_source       network_enum,                       -- which network referred them
  notes               TEXT,
  metadata            JSONB           NOT NULL DEFAULT '{}',
  created_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partners_email     ON partners USING btree (email);
CREATE INDEX IF NOT EXISTS idx_partners_status    ON partners USING btree (status);
CREATE INDEX IF NOT EXISTS idx_partners_country   ON partners USING btree (country);
CREATE INDEX IF NOT EXISTS idx_partners_tax_country ON partners USING btree (tax_country);
CREATE INDEX IF NOT EXISTS idx_partners_name_trgm ON partners USING gin  (name gin_trgm_ops);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION _set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END $$;

DROP TRIGGER IF EXISTS trg_partners_updated ON partners;
CREATE TRIGGER trg_partners_updated
  BEFORE UPDATE ON partners
  FOR EACH ROW EXECUTE FUNCTION _set_updated_at();

-- ---------------------------------------------------------------------------
-- TABLE: clicks  (partitioned by month)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS clicks (
  id          UUID        NOT NULL DEFAULT gen_random_uuid(),
  partner_id  UUID        NOT NULL REFERENCES partners (id) ON DELETE CASCADE,
  -- Network sub-ID slots: up to 5 custom parameters per network
  sub_id1     TEXT,
  sub_id2     TEXT,
  sub_id3     TEXT,
  sub_id4     TEXT,
  sub_id5     TEXT,
  campaign_id TEXT,
  ip          INET,
  ua          TEXT,                     -- User-Agent (truncated at 512 chars)
  referer     TEXT,
  country     CHAR(2),                  -- GeoIP-resolved at click time
  device_type TEXT,                     -- desktop | mobile | tablet | bot
  network     network_enum,
  ts          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Fraud pre-screening flags set at click time
  is_suspicious BOOLEAN   NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id, ts)
) PARTITION BY RANGE (ts);

-- Create monthly partitions for the next 2 years (extend as needed)
DO $$
DECLARE
  month_start TIMESTAMPTZ;
  month_end   TIMESTAMPTZ;
  part_name   TEXT;
BEGIN
  FOR i IN 0..23 LOOP
    month_start := DATE_TRUNC('month', NOW()) + (i || ' months')::INTERVAL;
    month_end   := month_start + INTERVAL '1 month';
    part_name   := 'clicks_' || TO_CHAR(month_start, 'YYYY_MM');
    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relname = part_name AND n.nspname = 'public'
    ) THEN
      EXECUTE FORMAT(
        'CREATE TABLE IF NOT EXISTS %I PARTITION OF clicks FOR VALUES FROM (%L) TO (%L)',
        part_name, month_start, month_end
      );
    END IF;
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_clicks_partner_ts ON clicks USING btree (partner_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_clicks_ip_ts      ON clicks USING btree (ip, ts DESC);
CREATE INDEX IF NOT EXISTS idx_clicks_campaign   ON clicks USING btree (campaign_id);
CREATE INDEX IF NOT EXISTS idx_clicks_sub_id1    ON clicks USING btree (sub_id1) WHERE sub_id1 IS NOT NULL;

-- ---------------------------------------------------------------------------
-- TABLE: conversions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS conversions (
  id              UUID                    PRIMARY KEY DEFAULT gen_random_uuid(),
  click_id        UUID,                                  -- nullable: server-side attribution
  partner_id      UUID                    NOT NULL REFERENCES partners (id) ON DELETE RESTRICT,
  network         network_enum            NOT NULL,
  order_id        TEXT                    NOT NULL,      -- external order/deal ID
  amount          NUMERIC(18,4)           NOT NULL CHECK (amount >= 0),
  currency        CHAR(3)                 NOT NULL DEFAULT 'USD',
  status          conversion_status_enum  NOT NULL DEFAULT 'pending',
  approved_at     TIMESTAMPTZ,
  rejected_at     TIMESTAMPTZ,
  reject_reason   TEXT,
  -- Raw network postback payload for audit
  raw_postback    JSONB                   NOT NULL DEFAULT '{}',
  created_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ             NOT NULL DEFAULT NOW(),
  UNIQUE (network, order_id)              -- prevent duplicate postbacks
);

CREATE INDEX IF NOT EXISTS idx_conversions_partner     ON conversions USING btree (partner_id);
CREATE INDEX IF NOT EXISTS idx_conversions_status      ON conversions USING btree (status);
CREATE INDEX IF NOT EXISTS idx_conversions_click       ON conversions USING btree (click_id) WHERE click_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_conversions_created     ON conversions USING brin  (created_at);
CREATE INDEX IF NOT EXISTS idx_conversions_network_oid ON conversions USING btree (network, order_id);

DROP TRIGGER IF EXISTS trg_conversions_updated ON conversions;
CREATE TRIGGER trg_conversions_updated
  BEFORE UPDATE ON conversions
  FOR EACH ROW EXECUTE FUNCTION _set_updated_at();

-- ---------------------------------------------------------------------------
-- TABLE: commissions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS commissions (
  id              UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
  conversion_id   UUID                NOT NULL REFERENCES conversions (id) ON DELETE CASCADE,
  partner_id      UUID                NOT NULL REFERENCES partners (id) ON DELETE RESTRICT,
  amount          NUMERIC(18,4)       NOT NULL CHECK (amount >= 0),
  currency        CHAR(3)             NOT NULL DEFAULT 'USD',
  tier            commission_tier_enum NOT NULL DEFAULT 'tier1',
  rate_applied    NUMERIC(5,4)        NOT NULL,          -- snapshot of rate at time of calc
  calculated_at   TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  paid_at         TIMESTAMPTZ,
  payout_id       UUID,                                  -- set when included in a payout
  status          TEXT                NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','approved','paid','reversed')),
  notes           TEXT,
  UNIQUE (conversion_id, partner_id, tier)
);

CREATE INDEX IF NOT EXISTS idx_commissions_partner   ON commissions USING btree (partner_id);
CREATE INDEX IF NOT EXISTS idx_commissions_status    ON commissions USING btree (status);
CREATE INDEX IF NOT EXISTS idx_commissions_payout    ON commissions USING btree (payout_id) WHERE payout_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_commissions_calc_at   ON commissions USING brin  (calculated_at);

-- ---------------------------------------------------------------------------
-- TABLE: payouts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payouts (
  id                    UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id            UUID                NOT NULL REFERENCES partners (id) ON DELETE RESTRICT,
  period_start          DATE                NOT NULL,
  period_end            DATE                NOT NULL,
  total                 NUMERIC(18,4)       NOT NULL CHECK (total > 0),
  currency              CHAR(3)             NOT NULL DEFAULT 'USD',
  -- Payment-provider references (at most one is set)
  stripe_transfer_id    TEXT UNIQUE,
  yookassa_payment_id   TEXT UNIQUE,
  status                payout_status_enum  NOT NULL DEFAULT 'scheduled',
  failure_reason        TEXT,
  initiated_at          TIMESTAMPTZ,
  completed_at          TIMESTAMPTZ,
  created_at            TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  CHECK (period_end >= period_start)
);

CREATE INDEX IF NOT EXISTS idx_payouts_partner  ON payouts USING btree (partner_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status   ON payouts USING btree (status);
CREATE INDEX IF NOT EXISTS idx_payouts_period   ON payouts USING btree (period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_payouts_currency ON payouts USING btree (currency);

DROP TRIGGER IF EXISTS trg_payouts_updated ON payouts;
CREATE TRIGGER trg_payouts_updated
  BEFORE UPDATE ON payouts
  FOR EACH ROW EXECUTE FUNCTION _set_updated_at();

-- Back-fill commissions.payout_id FK now that payouts exists
DO $$ BEGIN
  ALTER TABLE commissions
    ADD CONSTRAINT fk_commissions_payout
    FOREIGN KEY (payout_id) REFERENCES payouts (id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ---------------------------------------------------------------------------
-- TABLE: fraud_flags
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fraud_flags (
  id          UUID                PRIMARY KEY DEFAULT gen_random_uuid(),
  click_id    UUID,                                      -- nullable for conversion-level flags
  conversion_id UUID             REFERENCES conversions (id) ON DELETE CASCADE,
  partner_id  UUID               REFERENCES partners (id) ON DELETE CASCADE,
  reason      TEXT               NOT NULL,               -- e.g. "velocity_exceeded", "invalid_ip"
  severity    fraud_severity_enum NOT NULL DEFAULT 'medium',
  score       SMALLINT           CHECK (score BETWEEN 0 AND 100),
  flagged_by  TEXT               NOT NULL DEFAULT 'system', -- 'system' | 'ai' | 'manual'
  resolved    BOOLEAN            NOT NULL DEFAULT FALSE,
  resolved_by TEXT,
  resolved_at TIMESTAMPTZ,
  metadata    JSONB              NOT NULL DEFAULT '{}',
  ts          TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fraud_partner    ON fraud_flags USING btree (partner_id) WHERE partner_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fraud_click      ON fraud_flags USING btree (click_id)   WHERE click_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_fraud_severity   ON fraud_flags USING btree (severity, resolved);
CREATE INDEX IF NOT EXISTS idx_fraud_ts         ON fraud_flags USING brin  (ts);

-- ---------------------------------------------------------------------------
-- TABLE: audit_log  (append-only, never updated)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL           PRIMARY KEY,
  entity_type TEXT                NOT NULL,  -- 'partner' | 'conversion' | 'payout' | 'commission'
  entity_id   UUID                NOT NULL,
  action      TEXT                NOT NULL,  -- 'create' | 'update' | 'delete' | 'approve' | 'reject'
  actor       TEXT                NOT NULL DEFAULT 'system',
  old_data    JSONB,
  new_data    JSONB,
  ip          INET,
  ts          TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity  ON audit_log USING btree (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_ts      ON audit_log USING brin  (ts);
CREATE INDEX IF NOT EXISTS idx_audit_actor   ON audit_log USING btree (actor);

COMMIT;
