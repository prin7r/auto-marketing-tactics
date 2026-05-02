-- 001-schema.sql
-- impl-1: Email/SMS/Messengers Stack — Core Schema
-- Category 09 · Growth Tier · April 2026
-- PostgreSQL 16
--
-- Tables:
--   contacts        — unified contact profiles (dual-track: RU + GLOBAL)
--   sequences       — active automation sequences per contact
--   messages        — all outbound messages across channels
--   deliveries      — delivery/event tracking (opens, clicks, bounces)
--   suppressions    — global suppression list (unsubscribes, hard bounces, complaints)
--   erid_tokens     — ERID registration records for Russia 38-FZ compliance
--   audit_log       — immutable audit trail for all significant actions

-- ─────────────────────────────────────────────────────────────────────────────
-- Extensions
-- ─────────────────────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- for iLIKE search on email

-- ─────────────────────────────────────────────────────────────────────────────
-- contacts
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS contacts (
  id                    BIGSERIAL       PRIMARY KEY,
  contact_id            VARCHAR(64)     NOT NULL UNIQUE,    -- C-{timestamp}-{random}
  email                 VARCHAR(255)    NOT NULL UNIQUE,
  phone                 VARCHAR(30),
  name                  VARCHAR(255),
  first_name            VARCHAR(128)    GENERATED ALWAYS AS (
                          SPLIT_PART(name, ' ', 1)
                        ) STORED,
  source                VARCHAR(128)    DEFAULT 'unknown',

  -- Market segmentation
  geo_market            VARCHAR(8)      NOT NULL DEFAULT 'GLOBAL'
                          CHECK (geo_market IN ('RU', 'GLOBAL', 'MENA', 'EU')),
  country_code          CHAR(2),
  language_code         VARCHAR(8),

  -- Messenger IDs
  telegram_chat_id      BIGINT          UNIQUE,
  wazzup_wa_id          VARCHAR(64),     -- Wazzup24 WhatsApp contact ID
  onesignal_player_id   VARCHAR(64),     -- OneSignal push subscriber
  pushwoosh_hwid        VARCHAR(64),     -- Pushwoosh hardware ID (RU)

  -- Lifecycle
  signed_up_at          TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  last_seen_at          TIMESTAMPTZ,
  last_purchase_at      TIMESTAMPTZ,
  last_open_at          TIMESTAMPTZ,
  last_click_at         TIMESTAMPTZ,
  last_wa_message_at    TIMESTAMPTZ,    -- last inbound WhatsApp (for 24h session check)

  -- Engagement flags
  has_opened            BOOLEAN         NOT NULL DEFAULT FALSE,
  has_clicked           BOOLEAN         NOT NULL DEFAULT FALSE,
  total_opens           INT             NOT NULL DEFAULT 0,
  total_clicks          INT             NOT NULL DEFAULT 0,
  total_orders          INT             NOT NULL DEFAULT 0,
  lifetime_value        NUMERIC(12, 2)  NOT NULL DEFAULT 0,

  -- Consent (GDPR / FZ-152)
  consent_global        BOOLEAN         NOT NULL DEFAULT FALSE, -- GDPR email opt-in
  consent_ru            BOOLEAN         NOT NULL DEFAULT FALSE, -- FZ-152 / Russian law opt-in
  consent_sms           BOOLEAN         NOT NULL DEFAULT FALSE,
  consent_whatsapp      BOOLEAN         NOT NULL DEFAULT FALSE,
  consent_telegram      BOOLEAN         NOT NULL DEFAULT FALSE,
  consent_push          BOOLEAN         NOT NULL DEFAULT FALSE,
  consent_recorded_at   TIMESTAMPTZ,
  consent_ip            INET,

  -- Suppression
  unsubscribed          BOOLEAN         NOT NULL DEFAULT FALSE,
  unsubscribed_at       TIMESTAMPTZ,
  unsubscribe_token     VARCHAR(256),   -- base64 token for one-click unsub link
  bounced               BOOLEAN         NOT NULL DEFAULT FALSE,
  bounce_type           VARCHAR(32),    -- 'hard' | 'soft' | null
  complaint             BOOLEAN         NOT NULL DEFAULT FALSE, -- spam complaint

  -- Personalization cache
  favorite_categories   TEXT[],
  last_purchase_category VARCHAR(128),
  is_vip                BOOLEAN         NOT NULL DEFAULT FALSE,

  -- Metadata
  created_at            TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

  CONSTRAINT contacts_email_lower CHECK (email = LOWER(email))
);

CREATE INDEX IF NOT EXISTS idx_contacts_geo_market    ON contacts (geo_market);
CREATE INDEX IF NOT EXISTS idx_contacts_unsubscribed  ON contacts (unsubscribed) WHERE unsubscribed = FALSE;
CREATE INDEX IF NOT EXISTS idx_contacts_phone         ON contacts (phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_contacts_telegram      ON contacts (telegram_chat_id) WHERE telegram_chat_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_contacts_email_trgm    ON contacts USING GIN (email gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_contacts_signed_up     ON contacts (signed_up_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_market_active ON contacts (geo_market, unsubscribed, consent_global);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER contacts_updated_at
  BEFORE UPDATE ON contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- sequences
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS sequences (
  id              BIGSERIAL       PRIMARY KEY,
  contact_id      VARCHAR(64)     NOT NULL REFERENCES contacts(contact_id) ON DELETE CASCADE,
  sequence_name   VARCHAR(128)    NOT NULL,  -- 'welcome_series', 'cart_recovery', 'winback', etc.
  geo_market      VARCHAR(8)      NOT NULL DEFAULT 'GLOBAL',
  status          VARCHAR(32)     NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'paused', 'completed', 'cancelled', 'error')),
  current_step    INT             NOT NULL DEFAULT 0,
  started_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  cancelled_reason VARCHAR(256),
  metadata        JSONB           DEFAULT '{}',
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

  UNIQUE (contact_id, sequence_name)
);

CREATE INDEX IF NOT EXISTS idx_sequences_active      ON sequences (status, sequence_name) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_sequences_contact     ON sequences (contact_id);

CREATE TRIGGER sequences_updated_at
  BEFORE UPDATE ON sequences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- messages
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS messages (
  id              BIGSERIAL       PRIMARY KEY,
  contact_id      BIGINT          REFERENCES contacts(id) ON DELETE SET NULL,
  campaign_id     VARCHAR(64),
  cart_id         VARCHAR(128),
  channel         VARCHAR(32)     NOT NULL
                    CHECK (channel IN ('email', 'sms', 'whatsapp', 'telegram', 'push', 'cart_abandon', 'promo_campaign')),
  direction       VARCHAR(8)      NOT NULL DEFAULT 'outbound'
                    CHECK (direction IN ('outbound', 'inbound')),
  status          VARCHAR(32)     NOT NULL DEFAULT 'queued'
                    CHECK (status IN ('queued', 'pending', 'sent', 'delivered', 'failed', 'bounced', 'complained')),
  geo_market      VARCHAR(8)      NOT NULL DEFAULT 'GLOBAL',
  erid_token      VARCHAR(128),   -- populated for RU promo messages (38-FZ)
  esp_message_id  VARCHAR(256),   -- ID returned by ESP (Postmark MessageID, Unisender, etc.)
  subject         TEXT,           -- for email
  content         JSONB           DEFAULT '{}',
  sent_at         TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  failed_at       TIMESTAMPTZ,
  failure_reason  TEXT,
  sequence_step   INT,
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_contact     ON messages (contact_id);
CREATE INDEX IF NOT EXISTS idx_messages_campaign    ON messages (campaign_id) WHERE campaign_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_cart        ON messages (cart_id) WHERE cart_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_channel     ON messages (channel, status);
CREATE INDEX IF NOT EXISTS idx_messages_sent_at     ON messages (sent_at DESC) WHERE sent_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_erid        ON messages (erid_token) WHERE erid_token IS NOT NULL;

-- ─────────────────────────────────────────────────────────────────────────────
-- deliveries
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS deliveries (
  id              BIGSERIAL       PRIMARY KEY,
  message_id      BIGINT          REFERENCES messages(id) ON DELETE CASCADE,
  contact_email   VARCHAR(255),
  cart_id         VARCHAR(128),
  event_type      VARCHAR(64)     NOT NULL
                    CHECK (event_type IN (
                      'delivered', 'open', 'click', 'bounce_hard', 'bounce_soft',
                      'complaint', 'unsubscribe', 'order_completed', 'click_unsubscribe'
                    )),
  channel         VARCHAR(32),
  geo_market      VARCHAR(8),
  link_url        TEXT,           -- for click events
  bounce_code     VARCHAR(32),    -- for bounce events
  user_agent      TEXT,
  ip_address      INET,
  event_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  raw_payload     JSONB
);

CREATE INDEX IF NOT EXISTS idx_deliveries_message    ON deliveries (message_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_email      ON deliveries (contact_email);
CREATE INDEX IF NOT EXISTS idx_deliveries_cart       ON deliveries (cart_id, event_type) WHERE cart_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_deliveries_event_at   ON deliveries (event_at DESC);
CREATE INDEX IF NOT EXISTS idx_deliveries_order      ON deliveries (cart_id) WHERE event_type = 'order_completed';

-- ─────────────────────────────────────────────────────────────────────────────
-- suppressions (global — synced across all ESPs)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS suppressions (
  id              BIGSERIAL       PRIMARY KEY,
  email           VARCHAR(255)    NOT NULL,
  phone           VARCHAR(30),
  reason          VARCHAR(64)     NOT NULL
                    CHECK (reason IN ('unsubscribe', 'hard_bounce', 'complaint', 'manual', 'gdpr_deletion', 'fz152_deletion')),
  channel         VARCHAR(32)     DEFAULT 'all'
                    CHECK (channel IN ('all', 'email', 'sms', 'whatsapp', 'telegram', 'push')),
  geo_market      VARCHAR(8),
  suppressed_at   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  source          VARCHAR(64),    -- 'postmark', 'unisender', 'sms_ru', 'customer_io', 'manual'
  notes           TEXT,

  UNIQUE (email, channel)
);

CREATE INDEX IF NOT EXISTS idx_suppressions_email   ON suppressions (email);
CREATE INDEX IF NOT EXISTS idx_suppressions_phone   ON suppressions (phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_suppressions_reason  ON suppressions (reason);

-- ─────────────────────────────────────────────────────────────────────────────
-- erid_tokens (ERID/ОРД compliance — Russia Federal Law 38-FZ)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS erid_tokens (
  id                      BIGSERIAL       PRIMARY KEY,
  campaign_id             VARCHAR(64)     NOT NULL UNIQUE,
  campaign_name           VARCHAR(255)    NOT NULL,
  advertiser_inn          VARCHAR(12)     NOT NULL, -- ИНН рекламодателя (12 digits max)
  advertiser_name         TEXT            NOT NULL,
  ad_text                 TEXT            NOT NULL,
  channels                JSONB           DEFAULT '[]',  -- ["email","sms","whatsapp"]
  ord_operator            VARCHAR(64)     DEFAULT 'VK ОРД',  -- VK ОРД | Яндекс ОРД | ОРД МТС | ОРД Ozon
  ord_creative_id         VARCHAR(128),   -- ID from ОРД operator system
  erid_token              VARCHAR(128),   -- e.g. "LdtCK5vPk"
  status                  VARCHAR(32)     NOT NULL DEFAULT 'pending_registration'
                            CHECK (status IN (
                              'pending_registration', 'registered', 'sending',
                              'reported', 'error', 'expired'
                            )),
  total_sent              BIGINT          DEFAULT 0,
  impressions_reported    BIGINT          DEFAULT 0,
  -- Timestamps
  created_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  registered_at           TIMESTAMPTZ,
  impressions_reported_at TIMESTAMPTZ,
  report_deadline         TIMESTAMPTZ     GENERATED ALWAYS AS (
                            created_at + INTERVAL '30 days'
                          ) STORED,
  updated_at              TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  notes                   TEXT
);

COMMENT ON TABLE erid_tokens IS 'ERID token registry for Russia Federal Law No. 38-FZ on Advertising (2023 enforcement). Every commercial RU broadcast requires an ERID token from an ОРД operator.';
COMMENT ON COLUMN erid_tokens.erid_token IS 'Electronic Registration Identifier issued by VK ОРД or other ОРД operator. Must be included in all advertising messages.';
COMMENT ON COLUMN erid_tokens.report_deadline IS 'Impressions must be reported to ОРД within 30 days of campaign end.';

CREATE INDEX IF NOT EXISTS idx_erid_campaign     ON erid_tokens (campaign_id);
CREATE INDEX IF NOT EXISTS idx_erid_status       ON erid_tokens (status);
CREATE INDEX IF NOT EXISTS idx_erid_deadline     ON erid_tokens (report_deadline) WHERE status != 'reported';

CREATE TRIGGER erid_tokens_updated_at
  BEFORE UPDATE ON erid_tokens
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ─────────────────────────────────────────────────────────────────────────────
-- audit_log (append-only, immutable)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS audit_log (
  id              BIGSERIAL       PRIMARY KEY,
  action          VARCHAR(128)    NOT NULL,  -- 'sequence_completed', 'erid_reported', 'warmup_send', etc.
  entity_type     VARCHAR(64),
  entity_id       TEXT,
  actor           VARCHAR(128)    DEFAULT 'system',
  metadata        JSONB           DEFAULT '{}',
  created_at      TIMESTAMPTZ     NOT NULL DEFAULT NOW()
);

-- No UPDATE trigger on audit_log — it's append-only

CREATE INDEX IF NOT EXISTS idx_audit_action      ON audit_log (action);
CREATE INDEX IF NOT EXISTS idx_audit_entity      ON audit_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created     ON audit_log (created_at DESC);

-- Prevent updates and deletes on audit_log (immutability)
CREATE OR REPLACE RULE audit_log_no_update AS
  ON UPDATE TO audit_log DO INSTEAD NOTHING;
CREATE OR REPLACE RULE audit_log_no_delete AS
  ON DELETE TO audit_log DO INSTEAD NOTHING;

-- ─────────────────────────────────────────────────────────────────────────────
-- Initial seed data
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO audit_log (action, entity_type, entity_id, metadata)
VALUES ('schema_init', 'system', '001', '{"version":"1.0.0","date":"2026-04-18","impl":"impl-1"}')
ON CONFLICT DO NOTHING;
