-- Local PostgreSQL: metadata, job tracking, webhook logs
-- Run: psql $DATABASE_URL -f migrations/001_schema.sql

BEGIN;

-- ─── Extensions ────────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── sync_jobs ─────────────────────────────────────────────────────────────────
-- Tracks dbt Cloud runs and their downstream Hightouch sync jobs
CREATE TABLE IF NOT EXISTS sync_jobs (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dbt_run_id      BIGINT,
    dbt_job_id      VARCHAR(64),
    dbt_status      VARCHAR(32),           -- queued | running | success | error | cancelled
    hightouch_run_ids JSONB DEFAULT '[]',
    cause           VARCHAR(256),
    started_at      TIMESTAMPTZ,
    finished_at     TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sync_jobs_dbt_run_id ON sync_jobs(dbt_run_id);
CREATE INDEX IF NOT EXISTS sync_jobs_created_at ON sync_jobs(created_at DESC);

-- ─── crm_webhooks ──────────────────────────────────────────────────────────────
-- Incoming webhook log (raw) for auditability and replay
CREATE TABLE IF NOT EXISTS crm_webhooks (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source          VARCHAR(32) NOT NULL,  -- hubspot | amocrm | bitrix24
    event_type      VARCHAR(128),
    raw_payload     JSONB NOT NULL,
    received_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed       BOOLEAN NOT NULL DEFAULT FALSE,
    processed_at    TIMESTAMPTZ,
    error_message   TEXT
);
CREATE INDEX IF NOT EXISTS crm_webhooks_source ON crm_webhooks(source);
CREATE INDEX IF NOT EXISTS crm_webhooks_received_at ON crm_webhooks(received_at DESC);
CREATE INDEX IF NOT EXISTS crm_webhooks_unprocessed ON crm_webhooks(processed) WHERE processed = FALSE;

-- ─── contact_queue ─────────────────────────────────────────────────────────────
-- Pending contacts to be written to Snowflake / CRMs
CREATE TABLE IF NOT EXISTS contact_queue (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email           VARCHAR(320) NOT NULL,
    firstname       VARCHAR(128),
    lastname        VARCHAR(128),
    phone           VARCHAR(32),
    company         VARCHAR(256),
    source          VARCHAR(128) DEFAULT 'api',
    properties      JSONB DEFAULT '{}',
    status          VARCHAR(32) NOT NULL DEFAULT 'pending',  -- pending | processing | done | error
    hubspot_id      VARCHAR(64),
    snowflake_staged BOOLEAN NOT NULL DEFAULT FALSE,
    attempts        SMALLINT NOT NULL DEFAULT 0,
    last_error      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS contact_queue_status ON contact_queue(status);
CREATE INDEX IF NOT EXISTS contact_queue_email ON contact_queue(email);

-- ─── deal_queue ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS deal_queue (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dealname        VARCHAR(512) NOT NULL,
    amount          NUMERIC(18, 2),
    dealstage       VARCHAR(128) DEFAULT 'appointmentscheduled',
    pipeline        VARCHAR(128) DEFAULT 'default',
    contact_email   VARCHAR(320),
    closedate       DATE,
    properties      JSONB DEFAULT '{}',
    status          VARCHAR(32) NOT NULL DEFAULT 'pending',
    hubspot_deal_id VARCHAR(64),
    snowflake_staged BOOLEAN NOT NULL DEFAULT FALSE,
    attempts        SMALLINT NOT NULL DEFAULT 0,
    last_error      TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS deal_queue_status ON deal_queue(status);

-- ─── churn_predictions ─────────────────────────────────────────────────────────
-- Local mirror of ANALYTICS.CHURN_SCORES from Snowflake (synced daily)
CREATE TABLE IF NOT EXISTS churn_predictions (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id     VARCHAR(256) NOT NULL,
    churn_score     NUMERIC(6, 5) NOT NULL CHECK (churn_score >= 0 AND churn_score <= 1),
    risk_tier       VARCHAR(16) GENERATED ALWAYS AS (
        CASE
          WHEN churn_score >= 0.7 THEN 'high'
          WHEN churn_score >= 0.4 THEN 'medium'
          ELSE 'low'
        END
    ) STORED,
    model_version   VARCHAR(64),
    scored_at       TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS churn_predictions_customer ON churn_predictions(customer_id);
CREATE INDEX IF NOT EXISTS churn_predictions_risk ON churn_predictions(risk_tier);
CREATE INDEX IF NOT EXISTS churn_predictions_score ON churn_predictions(churn_score DESC);

-- ─── updated_at triggers ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END; $$;

DO $$ BEGIN
  CREATE TRIGGER trg_sync_jobs_updated_at
    BEFORE UPDATE ON sync_jobs
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_contact_queue_updated_at
    BEFORE UPDATE ON contact_queue
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TRIGGER trg_deal_queue_updated_at
    BEFORE UPDATE ON deal_queue
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

COMMIT;
