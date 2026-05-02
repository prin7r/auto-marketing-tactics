-- =============================================================================
-- Migration 001: Core schema
-- =============================================================================

-- Subscribers (contacts across both tracks)
CREATE TABLE IF NOT EXISTS subscribers (
    external_id        TEXT PRIMARY KEY,
    email              TEXT,
    phone              TEXT,
    name               TEXT,
    geo_market         TEXT NOT NULL DEFAULT 'GLOBAL' CHECK (geo_market IN ('GLOBAL', 'RU')),
    segment_tags       JSONB NOT NULL DEFAULT '[]',
    telegram_chat_id   TEXT,
    whatsapp_chat_id   TEXT,
    -- Consent fields (ФЗ-152 / GDPR)
    consent_channel    TEXT NOT NULL DEFAULT 'email',
    consent_version    TEXT NOT NULL DEFAULT '1.0',
    consent_ip         TEXT,
    consent_at         TIMESTAMPTZ,
    -- Lifecycle states
    unsubscribed_at    TIMESTAMPTZ,
    bounced_at         TIMESTAMPTZ,
    cleaned_at         TIMESTAMPTZ,
    clean_reason       TEXT,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscribers_email ON subscribers (email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_subscribers_phone ON subscribers (phone) WHERE phone IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_subscribers_geo_market ON subscribers (geo_market);
CREATE INDEX IF NOT EXISTS idx_subscribers_segment_tags ON subscribers USING GIN (segment_tags);
CREATE INDEX IF NOT EXISTS idx_subscribers_unsubscribed ON subscribers (unsubscribed_at) WHERE unsubscribed_at IS NOT NULL;

-- Events (behavioral tracking)
CREATE TABLE IF NOT EXISTS events (
    id             BIGSERIAL PRIMARY KEY,
    subscriber_id  TEXT NOT NULL REFERENCES subscribers (external_id) ON DELETE CASCADE,
    event_name     TEXT NOT NULL,
    event_data     JSONB NOT NULL DEFAULT '{}',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_subscriber_id ON events (subscriber_id);
CREATE INDEX IF NOT EXISTS idx_events_name_created ON events (event_name, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_subscriber_created ON events (subscriber_id, created_at DESC);

-- Broadcasts (one-off multi-channel campaigns)
CREATE TABLE IF NOT EXISTS broadcasts (
    id               UUID PRIMARY KEY,
    name             TEXT NOT NULL,
    channels         JSONB NOT NULL DEFAULT '[]',
    erid             TEXT,  -- ФЗ-38: ERID token pre-registered with ОРД
    status           TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','sending','done','failed')),
    total_recipients INTEGER NOT NULL DEFAULT 0,
    sent_count       INTEGER NOT NULL DEFAULT 0,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    finished_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_broadcasts_status ON broadcasts (status);
CREATE INDEX IF NOT EXISTS idx_broadcasts_created ON broadcasts (created_at DESC);

-- Deliveries (per-subscriber per-channel delivery record)
CREATE TABLE IF NOT EXISTS deliveries (
    id             BIGSERIAL PRIMARY KEY,
    broadcast_id   UUID NOT NULL REFERENCES broadcasts (id) ON DELETE CASCADE,
    subscriber_id  TEXT NOT NULL,
    channel        TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','delivered','bounced','failed','skipped')),
    provider_id    TEXT,  -- external message/job ID from ESP
    sent_at        TIMESTAMPTZ,
    delivered_at   TIMESTAMPTZ,
    failed_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_deliveries_broadcast ON deliveries (broadcast_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_subscriber ON deliveries (subscriber_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_status ON deliveries (status);
CREATE INDEX IF NOT EXISTS idx_deliveries_channel_status ON deliveries (channel, status);

-- Bounces (hard bounce + complaint log)
CREATE TABLE IF NOT EXISTS bounces (
    id             BIGSERIAL PRIMARY KEY,
    subscriber_id  TEXT NOT NULL,
    email          TEXT,
    source         TEXT NOT NULL,  -- 'customerio', 'unisender', 'smsru'
    bounce_type    TEXT DEFAULT 'hard',
    bounced_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (subscriber_id, source)
);

CREATE INDEX IF NOT EXISTS idx_bounces_subscriber ON bounces (subscriber_id);
CREATE INDEX IF NOT EXISTS idx_bounces_email ON bounces (email) WHERE email IS NOT NULL;

-- Unsubscribes (CAN-SPAM / GDPR / ФЗ-152 audit log)
CREATE TABLE IF NOT EXISTS unsubscribes (
    id              BIGSERIAL PRIMARY KEY,
    subscriber_id   TEXT NOT NULL,
    channel         TEXT NOT NULL DEFAULT 'all',
    unsubscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ip              TEXT,
    source          TEXT DEFAULT 'one_click',  -- 'one_click', 'manual', 'admin'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (subscriber_id, channel)
);

CREATE INDEX IF NOT EXISTS idx_unsubscribes_subscriber ON unsubscribes (subscriber_id);

-- Push tokens (web VAPID + FCM + APNS)
CREATE TABLE IF NOT EXISTS push_tokens (
    id             BIGSERIAL PRIMARY KEY,
    subscriber_id  TEXT NOT NULL,
    platform       TEXT NOT NULL CHECK (platform IN ('web', 'fcm', 'apns')),
    token          TEXT NOT NULL UNIQUE,
    -- Web push subscription fields
    web_endpoint   TEXT,
    web_p256dh     TEXT,
    web_auth       TEXT,
    active         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_tokens_subscriber ON push_tokens (subscriber_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_platform ON push_tokens (platform);
CREATE INDEX IF NOT EXISTS idx_push_tokens_active ON push_tokens (active) WHERE active = TRUE;

-- ERID tokens (ФЗ-38 advertising registry audit trail)
CREATE TABLE IF NOT EXISTS erid_tokens (
    id              BIGSERIAL PRIMARY KEY,
    erid            TEXT NOT NULL UNIQUE,
    campaign_name   TEXT NOT NULL,
    broadcast_id    UUID REFERENCES broadcasts (id),
    registered_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    impressions_reported_at TIMESTAMPTZ,
    impression_count INTEGER DEFAULT 0,
    ord_operator    TEXT NOT NULL DEFAULT 'vk',  -- 'vk', 'yandex', 'mts', 'ozon'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_erid_tokens_broadcast ON erid_tokens (broadcast_id);
CREATE INDEX IF NOT EXISTS idx_erid_tokens_erid ON erid_tokens (erid);
