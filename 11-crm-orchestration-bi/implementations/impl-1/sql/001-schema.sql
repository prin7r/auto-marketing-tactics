-- =============================================================================
-- 001-schema.sql  —  CRM Orchestration + BI  (impl-1)
-- Database: crmdb   Runtime: PostgreSQL 15+
-- =============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";      -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";       -- GIN trigram indexes for text search
CREATE EXTENSION IF NOT EXISTS "btree_gin";     -- combined B-tree+GIN indexes

-- =============================================================================
-- DIMENSIONS
-- =============================================================================

-- ---------------------------------------------------------------------------
-- dim_accounts — one row per company (firmographic + enrichment)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dim_accounts (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    domain          TEXT        NOT NULL,
    name            TEXT        NOT NULL,
    country         CHAR(2),                    -- ISO 3166-1 alpha-2
    employees       INT,
    industry        TEXT,
    inn_russia      VARCHAR(12),                -- ИНН (10 or 12 digits)
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    enriched_at     TIMESTAMPTZ,
    enrichment_data JSONB                       -- Clearbit / Kontur.Fokus payload
);

-- Unique domain per account; Clearbit dedup key
ALTER TABLE dim_accounts
    ADD CONSTRAINT dim_accounts_domain_unique UNIQUE (domain);

-- B-tree on domain for fast lookup and dedup joins
CREATE INDEX IF NOT EXISTS idx_dim_accounts_domain
    ON dim_accounts (domain);

-- B-tree on inn_russia for ФЗ-152 cross-CRM dedup
CREATE INDEX IF NOT EXISTS idx_dim_accounts_inn
    ON dim_accounts (inn_russia)
    WHERE inn_russia IS NOT NULL;

-- GIN on enrichment_data for arbitrary JSON queries (firmographic filters)
CREATE INDEX IF NOT EXISTS idx_dim_accounts_enrichment_gin
    ON dim_accounts USING GIN (enrichment_data jsonb_path_ops);

-- ---------------------------------------------------------------------------
-- dim_contacts — one row per person, linked to account
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dim_contacts (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    account_id      UUID        NOT NULL REFERENCES dim_accounts (id) ON DELETE CASCADE,
    email           TEXT,
    phone           TEXT,
    name            TEXT,
    role            TEXT,                       -- e.g. "CTO", "Procurement Lead"
    source          TEXT,                       -- hubspot | amocrm | bitrix24 | form | import
    lang            CHAR(2)     DEFAULT 'en',   -- ISO 639-1
    consent_152fz   BOOLEAN     NOT NULL DEFAULT FALSE,   -- ФЗ-152 subject consent
    consent_gdpr    BOOLEAN     NOT NULL DEFAULT FALSE,   -- GDPR consent
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    extra           JSONB                       -- CRM-specific custom fields
);

-- Unique email per account (allow NULL email for phone-only contacts)
CREATE UNIQUE INDEX IF NOT EXISTS idx_dim_contacts_email_account
    ON dim_contacts (account_id, email)
    WHERE email IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dim_contacts_account_id
    ON dim_contacts (account_id);

CREATE INDEX IF NOT EXISTS idx_dim_contacts_email
    ON dim_contacts (email)
    WHERE email IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_dim_contacts_source
    ON dim_contacts (source);

-- GIN for consent audit queries over extra JSONB
CREATE INDEX IF NOT EXISTS idx_dim_contacts_extra_gin
    ON dim_contacts USING GIN (extra jsonb_path_ops);

-- ---------------------------------------------------------------------------
-- dim_users — CRM owners / internal sales reps
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dim_users (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    crm_source      TEXT        NOT NULL,       -- hubspot | amocrm | bitrix24
    external_id     TEXT        NOT NULL,       -- native ID in that CRM
    email           TEXT,
    full_name       TEXT,
    team            TEXT,
    role            TEXT,
    is_active       BOOLEAN     NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT dim_users_crm_external_unique UNIQUE (crm_source, external_id)
);

CREATE INDEX IF NOT EXISTS idx_dim_users_crm_source
    ON dim_users (crm_source);

-- =============================================================================
-- CRM SYNC REGISTRY
-- =============================================================================

-- ---------------------------------------------------------------------------
-- dim_crm_sync — maps local IDs ↔ CRM-native IDs + sync health tracking
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dim_crm_sync (
    id              BIGSERIAL   PRIMARY KEY,
    crm_source      TEXT        NOT NULL CHECK (crm_source IN ('hubspot','amocrm','bitrix24')),
    object_type     TEXT        NOT NULL,       -- contact | account | deal | lead
    external_id     TEXT        NOT NULL,       -- ID in the CRM system
    local_id        UUID        NOT NULL,       -- FK target varies by object_type
    last_synced_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    sync_direction  TEXT        NOT NULL DEFAULT 'inbound' CHECK (sync_direction IN ('inbound','outbound','bidirectional')),
    conflict_count  INT         NOT NULL DEFAULT 0,
    last_conflict   JSONB,                      -- diff snapshot of last conflict
    CONSTRAINT dim_crm_sync_unique UNIQUE (crm_source, object_type, external_id)
);

CREATE INDEX IF NOT EXISTS idx_dim_crm_sync_local_id
    ON dim_crm_sync (local_id);

CREATE INDEX IF NOT EXISTS idx_dim_crm_sync_source_type
    ON dim_crm_sync (crm_source, object_type);

CREATE INDEX IF NOT EXISTS idx_dim_crm_sync_last_synced
    ON dim_crm_sync (last_synced_at DESC);

-- =============================================================================
-- FACTS
-- =============================================================================

-- ---------------------------------------------------------------------------
-- fact_events — behavioral events (page views, email opens, form submits, etc.)
-- PARTITIONED BY RANGE (event_ts) — monthly partitions
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fact_events (
    id              BIGSERIAL,
    account_id      UUID        NOT NULL,       -- denormalized for partition pruning
    contact_id      UUID,                       -- nullable: account-level events
    event_name      TEXT        NOT NULL,
    event_ts        TIMESTAMPTZ NOT NULL,
    props           JSONB,                      -- arbitrary event properties
    source          TEXT,                       -- originating system
    session_id      TEXT,
    PRIMARY KEY (id, event_ts)
) PARTITION BY RANGE (event_ts);

-- Monthly partitions — extend as needed; n8n setup.sh creates future ones
CREATE TABLE IF NOT EXISTS fact_events_2025_01
    PARTITION OF fact_events FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_02
    PARTITION OF fact_events FOR VALUES FROM ('2025-02-01') TO ('2025-03-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_03
    PARTITION OF fact_events FOR VALUES FROM ('2025-03-01') TO ('2025-04-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_04
    PARTITION OF fact_events FOR VALUES FROM ('2025-04-01') TO ('2025-05-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_05
    PARTITION OF fact_events FOR VALUES FROM ('2025-05-01') TO ('2025-06-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_06
    PARTITION OF fact_events FOR VALUES FROM ('2025-06-01') TO ('2025-07-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_07
    PARTITION OF fact_events FOR VALUES FROM ('2025-07-01') TO ('2025-08-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_08
    PARTITION OF fact_events FOR VALUES FROM ('2025-08-01') TO ('2025-09-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_09
    PARTITION OF fact_events FOR VALUES FROM ('2025-09-01') TO ('2025-10-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_10
    PARTITION OF fact_events FOR VALUES FROM ('2025-10-01') TO ('2025-11-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_11
    PARTITION OF fact_events FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');
CREATE TABLE IF NOT EXISTS fact_events_2025_12
    PARTITION OF fact_events FOR VALUES FROM ('2025-12-01') TO ('2026-01-01');
CREATE TABLE IF NOT EXISTS fact_events_2026_01
    PARTITION OF fact_events FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE IF NOT EXISTS fact_events_2026_02
    PARTITION OF fact_events FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE IF NOT EXISTS fact_events_2026_03
    PARTITION OF fact_events FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');
CREATE TABLE IF NOT EXISTS fact_events_2026_04
    PARTITION OF fact_events FOR VALUES FROM ('2026-04-01') TO ('2026-05-01');
CREATE TABLE IF NOT EXISTS fact_events_2026_05
    PARTITION OF fact_events FOR VALUES FROM ('2026-05-01') TO ('2026-06-01');
CREATE TABLE IF NOT EXISTS fact_events_2026_06
    PARTITION OF fact_events FOR VALUES FROM ('2026-06-01') TO ('2026-07-01');

-- Default catch-all partition for out-of-range rows
CREATE TABLE IF NOT EXISTS fact_events_default
    PARTITION OF fact_events DEFAULT;

-- Partition-local indexes (applied to each child automatically via parent def)
CREATE INDEX IF NOT EXISTS idx_fact_events_account_ts
    ON fact_events (account_id, event_ts DESC);

CREATE INDEX IF NOT EXISTS idx_fact_events_contact_ts
    ON fact_events (contact_id, event_ts DESC)
    WHERE contact_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_fact_events_name_ts
    ON fact_events (event_name, event_ts DESC);

CREATE INDEX IF NOT EXISTS idx_fact_events_props_gin
    ON fact_events USING GIN (props jsonb_path_ops);

-- ---------------------------------------------------------------------------
-- fact_pipeline_changes — deal stage transitions (CRM stage-change events)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fact_pipeline_changes (
    id              BIGSERIAL   PRIMARY KEY,
    deal_id         TEXT        NOT NULL,       -- CRM-native deal/lead ID
    crm_source      TEXT        NOT NULL CHECK (crm_source IN ('hubspot','amocrm','bitrix24')),
    account_id      UUID        REFERENCES dim_accounts (id) ON DELETE SET NULL,
    stage_from      TEXT,                       -- NULL for new deals
    stage_to        TEXT        NOT NULL,
    amount          NUMERIC(18,2),
    currency        CHAR(3)     DEFAULT 'USD',
    changed_by      UUID        REFERENCES dim_users (id) ON DELETE SET NULL,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    pipeline_id     TEXT,                       -- CRM-native pipeline/funnel ID
    props           JSONB                       -- additional CRM-specific fields
);

CREATE INDEX IF NOT EXISTS idx_fact_pipeline_deal_id
    ON fact_pipeline_changes (deal_id, changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_fact_pipeline_account_id
    ON fact_pipeline_changes (account_id, changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_fact_pipeline_changed_at
    ON fact_pipeline_changes (changed_at DESC);

CREATE INDEX IF NOT EXISTS idx_fact_pipeline_crm_source
    ON fact_pipeline_changes (crm_source, changed_at DESC);

-- =============================================================================
-- MATERIALIZED VIEW — PIPELINE VELOCITY (pre-aggregated for dashboards)
-- =============================================================================

CREATE MATERIALIZED VIEW IF NOT EXISTS mart_pipeline_velocity AS
SELECT
    crm_source,
    pipeline_id,
    stage_to                                                AS stage,
    DATE_TRUNC('month', changed_at)                         AS month,
    COUNT(*)                                                AS transitions,
    COUNT(DISTINCT deal_id)                                 AS unique_deals,
    AVG(amount)                                             AS avg_amount,
    -- avg days a deal spent before reaching this stage (from earliest event)
    AVG(
        EXTRACT(EPOCH FROM (
            changed_at - FIRST_VALUE(changed_at) OVER (
                PARTITION BY deal_id ORDER BY changed_at
                ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
            )
        )) / 86400.0
    )                                                       AS avg_days_in_stage
FROM fact_pipeline_changes
GROUP BY crm_source, pipeline_id, stage_to, DATE_TRUNC('month', changed_at)
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mart_pipeline_velocity_pk
    ON mart_pipeline_velocity (crm_source, pipeline_id, stage, month);

-- Refresh: daily via n8n workflow-3 (REFRESH MATERIALIZED VIEW CONCURRENTLY mart_pipeline_velocity)

-- =============================================================================
-- AUDIT LOG
-- =============================================================================

-- ---------------------------------------------------------------------------
-- audit_log — immutable change log for ФЗ-152 / GDPR access records
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_log (
    id              BIGSERIAL   PRIMARY KEY,
    actor           TEXT        NOT NULL,       -- user email or system identifier
    action          TEXT        NOT NULL,       -- CREATE | READ | UPDATE | DELETE | EXPORT | CONSENT_GRANT | CONSENT_REVOKE
    subject_type    TEXT        NOT NULL,       -- dim_contacts | dim_accounts | fact_events | ...
    subject_id      TEXT        NOT NULL,       -- UUID or composite key as text
    diff            JSONB,                      -- {before: {...}, after: {...}} for mutations
    ip_address      INET,
    user_agent      TEXT,
    ts              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Append-only: no UPDATE or DELETE on audit_log (enforce via RLS or trigger)
CREATE INDEX IF NOT EXISTS idx_audit_log_subject
    ON audit_log (subject_type, subject_id, ts DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_actor_ts
    ON audit_log (actor, ts DESC);

CREATE INDEX IF NOT EXISTS idx_audit_log_ts
    ON audit_log (ts DESC);

-- =============================================================================
-- ROW LEVEL SECURITY — protect personal data tables
-- =============================================================================

ALTER TABLE dim_contacts   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log      ENABLE ROW LEVEL SECURITY;

-- Default-deny for non-superusers; specific roles granted in application layer
-- (app_reader, app_writer, app_admin)
CREATE POLICY contacts_select ON dim_contacts
    FOR SELECT TO app_reader USING (TRUE);

CREATE POLICY contacts_insert ON dim_contacts
    FOR INSERT TO app_writer WITH CHECK (TRUE);

CREATE POLICY contacts_update ON dim_contacts
    FOR UPDATE TO app_writer USING (TRUE) WITH CHECK (TRUE);

CREATE POLICY audit_log_insert ON audit_log
    FOR INSERT TO app_writer WITH CHECK (TRUE);

CREATE POLICY audit_log_select ON audit_log
    FOR SELECT TO app_reader USING (TRUE);

-- =============================================================================
-- HELPER TRIGGER — auto-update updated_at columns
-- =============================================================================

CREATE OR REPLACE FUNCTION fn_set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_dim_contacts_updated_at
    BEFORE UPDATE ON dim_contacts
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

CREATE TRIGGER trg_dim_users_updated_at
    BEFORE UPDATE ON dim_users
    FOR EACH ROW EXECUTE FUNCTION fn_set_updated_at();

-- =============================================================================
-- COMMENTS (pg_description — surfaced in Metabase / DataLens)
-- =============================================================================

COMMENT ON TABLE dim_accounts           IS 'One row per company. Enriched via Clearbit (global) or Kontur.Fokus (RU).';
COMMENT ON TABLE dim_contacts           IS 'Personal data table — ФЗ-152 / GDPR scope. consent_152fz required for RU subjects.';
COMMENT ON TABLE dim_users              IS 'CRM owner/rep accounts synced from HubSpot, amoCRM, Bitrix24.';
COMMENT ON TABLE dim_crm_sync           IS 'ID mapping and sync-health registry for all CRM sources.';
COMMENT ON TABLE fact_events            IS 'Partitioned behavioral event stream. Monthly range partitions, default catch-all.';
COMMENT ON TABLE fact_pipeline_changes  IS 'Deal stage transitions sourced from CRM webhooks or Airbyte sync.';
COMMENT ON TABLE audit_log              IS 'Immutable access log for ФЗ-152 / GDPR compliance. No DELETE policy.';
COMMENT ON MATERIALIZED VIEW mart_pipeline_velocity IS 'Pre-aggregated pipeline velocity by stage/month. Refresh daily.';
