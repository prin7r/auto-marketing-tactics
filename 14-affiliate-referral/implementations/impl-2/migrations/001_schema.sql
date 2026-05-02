-- ============================================================================
-- impl-2: Affiliate Platform Schema
-- PostgreSQL 16+
-- ============================================================================

-- ── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ── Enum types ────────────────────────────────────────────────────────────────
DO $$ BEGIN
  CREATE TYPE partner_status AS ENUM ('active', 'paused', 'suspended', 'terminated');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE partner_market AS ENUM ('global', 'ru', 'both');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE conversion_status AS ENUM ('approved', 'pending_review', 'rejected', 'chargeback');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE commission_status AS ENUM ('pending', 'approved', 'paid', 'clawed_back');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE payout_status AS ENUM ('pending', 'paid', 'failed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE network_type AS ENUM ('impact', 'admitad', 'partnerstack', 'everflow', 'where_is', 'direct');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── partners ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS partners (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email                 TEXT NOT NULL UNIQUE,
  name                  TEXT NOT NULL,
  market                partner_market NOT NULL DEFAULT 'both',
  status                partner_status NOT NULL DEFAULT 'active',
  company_name          TEXT,
  country               CHAR(2),                          -- ISO 3166-1 alpha-2
  -- US Tax (1099-NEC)
  tin_us                TEXT,                             -- EIN or SSN (masked in export)
  -- RU Tax (6-НДФЛ)
  inn_ru                TEXT,                             -- ИНН физлица / ИП
  -- External IDs
  impact_id             TEXT,
  admitad_webmaster_id  TEXT,
  partnerstack_key      TEXT,
  everflow_affiliate_id TEXT,
  where_is_webmaster_id TEXT,
  -- Payout account details
  stripe_account_id     TEXT,                             -- Stripe Express account
  tinkoff_account       TEXT,                             -- RU bank account number
  tinkoff_bic           TEXT,                             -- RU BIC/БИК
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_partners_email ON partners(email);
CREATE INDEX IF NOT EXISTS idx_partners_status ON partners(status);
CREATE INDEX IF NOT EXISTS idx_partners_market ON partners(market);
CREATE INDEX IF NOT EXISTS idx_partners_impact_id ON partners(impact_id) WHERE impact_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_partners_admitad_id ON partners(admitad_webmaster_id) WHERE admitad_webmaster_id IS NOT NULL;

-- ── links ─────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS links (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id      UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  campaign        TEXT NOT NULL,
  network         network_type NOT NULL DEFAULT 'direct',
  destination_url TEXT NOT NULL,
  short_code      TEXT NOT NULL UNIQUE,
  hmac_signature  TEXT NOT NULL,                          -- full base64url HMAC-SHA256
  sub_id          TEXT,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_links_partner_id ON links(partner_id);
CREATE INDEX IF NOT EXISTS idx_links_short_code ON links(short_code);
CREATE INDEX IF NOT EXISTS idx_links_active ON links(active) WHERE active = TRUE;

-- ── clicks (weekly range partition) ──────────────────────────────────────────
-- Partitioned by week to allow fast purge of old click data (GDPR compliance).
-- Each partition covers one ISO week: clicks_2026_w01, clicks_2026_w02, etc.
CREATE TABLE IF NOT EXISTS clicks (
  id           UUID DEFAULT gen_random_uuid(),
  link_id      UUID NOT NULL,
  partner_id   UUID NOT NULL,
  click_id     TEXT NOT NULL,                             -- unique per click
  ip_address   TEXT,                                      -- anonymized after GDPR_IP_ANONYMIZE_AFTER_DAYS
  user_agent   TEXT,
  referer      TEXT,
  country_code CHAR(2),
  device_fp    TEXT,                                      -- browser/device fingerprint
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

-- Create initial weekly partitions for current + next 4 weeks
DO $$
DECLARE
  week_start DATE;
  week_end DATE;
  partition_name TEXT;
  week_num INT;
  year_num INT;
BEGIN
  FOR i IN 0..4 LOOP
    week_start := DATE_TRUNC('week', CURRENT_DATE + (i * 7));
    week_end := week_start + 7;
    year_num := EXTRACT(YEAR FROM week_start);
    week_num := EXTRACT(WEEK FROM week_start);
    partition_name := FORMAT('clicks_%s_w%s', year_num, LPAD(week_num::text, 2, '0'));

    IF NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE c.relname = partition_name AND n.nspname = 'public'
    ) THEN
      EXECUTE FORMAT(
        'CREATE TABLE IF NOT EXISTS %I PARTITION OF clicks FOR VALUES FROM (%L) TO (%L)',
        partition_name, week_start, week_end
      );
      EXECUTE FORMAT('CREATE INDEX ON %I (partner_id)', partition_name);
      EXECUTE FORMAT('CREATE INDEX ON %I (click_id)', partition_name);
      EXECUTE FORMAT('CREATE INDEX ON %I (ip_address)', partition_name);
    END IF;
  END LOOP;
END $$;

-- ── conversions ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id   UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  click_id     TEXT NOT NULL,
  network      network_type NOT NULL,
  order_id     TEXT,
  amount_cents INTEGER NOT NULL DEFAULT 0,                -- in base currency minor units
  currency     CHAR(3) NOT NULL DEFAULT 'USD',
  event_type   TEXT NOT NULL DEFAULT 'sale',
  status       conversion_status NOT NULL DEFAULT 'pending_review',
  fraud_score  SMALLINT NOT NULL DEFAULT 0 CHECK (fraud_score BETWEEN 0 AND 100),
  fraud_flags  JSONB NOT NULL DEFAULT '[]',
  external_id  TEXT,                                      -- network's own ID
  event_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (network, click_id),
  UNIQUE (network, external_id)
);

CREATE INDEX IF NOT EXISTS idx_conversions_partner_id ON conversions(partner_id);
CREATE INDEX IF NOT EXISTS idx_conversions_status ON conversions(status);
CREATE INDEX IF NOT EXISTS idx_conversions_network ON conversions(network);
CREATE INDEX IF NOT EXISTS idx_conversions_event_at ON conversions(event_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversions_click_id ON conversions(click_id);

-- ── commissions ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS commissions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id          UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  conversion_id       UUID NOT NULL UNIQUE REFERENCES conversions(id) ON DELETE RESTRICT,
  amount_usd_cents    INTEGER NOT NULL DEFAULT 0,         -- USD/EUR commissions
  amount_rub_kopecks  INTEGER NOT NULL DEFAULT 0,         -- RUB commissions
  currency            CHAR(3) NOT NULL,
  rate                NUMERIC(6, 4) NOT NULL,             -- e.g. 0.1000 = 10%
  bonus_amount        INTEGER NOT NULL DEFAULT 0,         -- bonus in cents
  cap_applied         BOOLEAN NOT NULL DEFAULT FALSE,     -- true if 1099-NEC threshold crossed
  status              commission_status NOT NULL DEFAULT 'pending',
  period              CHAR(7) NOT NULL,                   -- YYYY-MM
  payout_id           UUID,
  paid_at             TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_commissions_partner_id ON commissions(partner_id);
CREATE INDEX IF NOT EXISTS idx_commissions_status ON commissions(status);
CREATE INDEX IF NOT EXISTS idx_commissions_period ON commissions(period);
CREATE INDEX IF NOT EXISTS idx_commissions_payout_id ON commissions(payout_id) WHERE payout_id IS NOT NULL;

-- ── payouts ───────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payouts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id     UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  amount_cents   INTEGER NOT NULL,
  currency       CHAR(3) NOT NULL,
  status         payout_status NOT NULL DEFAULT 'pending',
  external_ref   TEXT,                                    -- Stripe transfer ID or Tinkoff tx ID
  notes          TEXT,
  initiated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  paid_at        TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payouts_partner_id ON payouts(partner_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON payouts(status);
CREATE INDEX IF NOT EXISTS idx_payouts_paid_at ON payouts(paid_at DESC) WHERE paid_at IS NOT NULL;

-- FK from commissions to payouts (deferred to avoid circular dep)
ALTER TABLE commissions
  ADD CONSTRAINT IF NOT EXISTS fk_commissions_payout
  FOREIGN KEY (payout_id) REFERENCES payouts(id) ON DELETE SET NULL;

-- ── fraud_flags ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS fraud_flags (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id   UUID REFERENCES partners(id) ON DELETE CASCADE,
  conversion_id UUID REFERENCES conversions(id) ON DELETE CASCADE,
  flag_type    TEXT NOT NULL,
  details      JSONB NOT NULL DEFAULT '{}',
  resolved     BOOLEAN NOT NULL DEFAULT FALSE,
  resolved_at  TIMESTAMPTZ,
  detected_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (partner_id, flag_type, detected_at)
);

CREATE INDEX IF NOT EXISTS idx_fraud_flags_partner_id ON fraud_flags(partner_id);
CREATE INDEX IF NOT EXISTS idx_fraud_flags_resolved ON fraud_flags(resolved) WHERE resolved = FALSE;

-- ── tax_forms ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS tax_forms (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  partner_id   UUID NOT NULL REFERENCES partners(id) ON DELETE RESTRICT,
  form_type    TEXT NOT NULL,                             -- '1099-NEC' | '6-НДФЛ'
  year         SMALLINT NOT NULL,
  quarter      SMALLINT,                                  -- NULL = annual
  total_paid   INTEGER NOT NULL,                          -- in minor currency units
  currency     CHAR(3) NOT NULL,
  exported_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  file_path    TEXT,
  UNIQUE (partner_id, form_type, year, quarter)
);

-- ── network_daily_stats ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS network_daily_stats (
  network              network_type NOT NULL,
  date                 DATE NOT NULL,
  leads_count          INTEGER NOT NULL DEFAULT 0,
  leads_amount_cents   INTEGER NOT NULL DEFAULT 0,
  clicks_count         INTEGER NOT NULL DEFAULT 0,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (network, date)
);

-- ── network_rewards ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS network_rewards (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network              network_type NOT NULL,
  external_id          TEXT NOT NULL,
  partner_key          TEXT,
  amount_cents         INTEGER NOT NULL DEFAULT 0,
  currency             CHAR(3) NOT NULL DEFAULT 'USD',
  status               TEXT NOT NULL,
  description          TEXT,
  external_created_at  TIMESTAMPTZ,
  synced_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (network, external_id)
);

-- ── updated_at triggers ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_partners_updated_at ON partners;
CREATE TRIGGER trg_partners_updated_at
  BEFORE UPDATE ON partners
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
