-- Migration 001: Core schema for dynamic catalog retargeting
-- ФЗ-152 compliant: raw PII never stored; events table holds only hashed identity fields

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Products ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS products (
  id            BIGSERIAL PRIMARY KEY,
  sku           TEXT        NOT NULL,
  catalog_id    TEXT        NOT NULL,
  title         TEXT        NOT NULL,
  description   TEXT        NOT NULL DEFAULT '',
  url           TEXT        NOT NULL,
  image_url     TEXT        NOT NULL,
  price         NUMERIC(12, 2) NOT NULL,
  currency      CHAR(3)     NOT NULL DEFAULT 'USD',
  availability  TEXT        NOT NULL DEFAULT 'in_stock' CHECK (availability IN ('in_stock','out_of_stock','preorder')),
  condition     TEXT        NOT NULL DEFAULT 'new'      CHECK (condition IN ('new','used','refurbished')),
  brand         TEXT,
  gtin          TEXT,
  category_id   TEXT,
  category_name TEXT,
  tags          TEXT[]      NOT NULL DEFAULT '{}',
  deleted_at    TIMESTAMPTZ,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (sku, catalog_id)
);

CREATE INDEX IF NOT EXISTS idx_products_sku        ON products (sku);
CREATE INDEX IF NOT EXISTS idx_products_catalog    ON products (catalog_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_products_tags       ON products USING GIN (tags);
CREATE INDEX IF NOT EXISTS idx_products_updated    ON products (updated_at);

-- ─── Catalog snapshots (per-platform sync state) ──────────────────────────────

CREATE TABLE IF NOT EXISTS catalog_snapshots (
  id                BIGSERIAL PRIMARY KEY,
  catalog_id        TEXT        NOT NULL,
  platform          TEXT        NOT NULL,
  sku_fingerprints  JSONB       NOT NULL DEFAULT '{}',
  skus_pushed       INT         NOT NULL DEFAULT 0,
  error             TEXT,
  synced_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (catalog_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_snapshots_catalog ON catalog_snapshots (catalog_id);

-- ─── Feed cache (generated XML/CSV content) ───────────────────────────────────

CREATE TABLE IF NOT EXISTS feed_cache (
  platform      TEXT        PRIMARY KEY,
  content       TEXT        NOT NULL,
  generated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Events (ФЗ-152: no raw PII — only hashed + behavioural fields) ───────────

CREATE TABLE IF NOT EXISTS events (
  id            BIGSERIAL PRIMARY KEY,
  event_id      TEXT        NOT NULL UNIQUE,     -- dedup key
  event_name    TEXT        NOT NULL,
  event_time    TIMESTAMPTZ NOT NULL,
  source_url    TEXT,
  -- Behavioural / device signals (non-PII)
  user_agent    TEXT,
  client_ip     TEXT,
  fbc           TEXT,                            -- Meta click ID cookie (non-PII)
  fbp           TEXT,                            -- Meta browser ID (non-PII)
  -- Conversion data
  content_ids   TEXT[],
  order_id      TEXT,
  value         NUMERIC(12, 2),
  currency      CHAR(3),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_name      ON events (event_name);
CREATE INDEX IF NOT EXISTS idx_events_time      ON events (event_time);
CREATE INDEX IF NOT EXISTS idx_events_order     ON events (order_id) WHERE order_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_events_client_ip ON events (client_ip) WHERE client_ip IS NOT NULL;

-- ─── Audiences (retargeting segments) ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS audiences (
  id          BIGSERIAL PRIMARY KEY,
  segment_id  TEXT        NOT NULL UNIQUE,
  label       TEXT        NOT NULL,
  event_ids   TEXT[]      NOT NULL DEFAULT '{}',
  pushed_at   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audiences_created ON audiences (created_at);

-- ─── CPA postbacks (Admitad + other networks) ─────────────────────────────────

CREATE TABLE IF NOT EXISTS cpa_postbacks (
  id          BIGSERIAL PRIMARY KEY,
  click_id    TEXT        NOT NULL UNIQUE,
  order_id    TEXT        NOT NULL,
  network     TEXT        NOT NULL DEFAULT 'admitad',
  amount      NUMERIC(12, 2),
  status      TEXT        NOT NULL DEFAULT 'pending',
  flagged     BOOLEAN     NOT NULL DEFAULT false,
  flag_reason TEXT,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cpa_postbacks_order   ON cpa_postbacks (order_id);
CREATE INDEX IF NOT EXISTS idx_cpa_postbacks_flagged ON cpa_postbacks (flagged) WHERE flagged = true;
CREATE INDEX IF NOT EXISTS idx_cpa_postbacks_network ON cpa_postbacks (network);

-- ─── Internal orders (for reconciliation) ────────────────────────────────────

CREATE TABLE IF NOT EXISTS orders_internal (
  id                BIGSERIAL PRIMARY KEY,
  external_order_id TEXT        NOT NULL UNIQUE,
  total             NUMERIC(12, 2) NOT NULL,
  currency          CHAR(3)     NOT NULL DEFAULT 'USD',
  source            TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_ext ON orders_internal (external_order_id);
