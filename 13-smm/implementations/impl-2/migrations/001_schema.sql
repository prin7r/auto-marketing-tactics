-- SMM impl-2 schema
-- PostgreSQL 16

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ── Posts ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  text             TEXT        NOT NULL,
  image_url        TEXT,
  video_url        TEXT,
  platforms        JSONB       NOT NULL DEFAULT '[]',
  platform_captions JSONB      NOT NULL DEFAULT '{}',
  scheduled_at     TIMESTAMPTZ,
  status           TEXT        NOT NULL DEFAULT 'queued'
                               CHECK (status IN ('queued','publishing','published','failed','scheduled')),
  ayrshare_id      TEXT,
  ayrshare_status  TEXT,
  hashtags         TEXT[]      NOT NULL DEFAULT '{}',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_status ON posts (status);
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_at ON posts (scheduled_at);
CREATE INDEX IF NOT EXISTS idx_posts_hashtags ON posts USING GIN (hashtags);

-- ── Per-platform post IDs ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS posts_platform_ids (
  post_id          UUID        NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  platform         TEXT        NOT NULL,
  platform_post_id TEXT        NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, platform)
);

-- ── Reels ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS reels (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  video_url    TEXT        NOT NULL,
  caption      TEXT        NOT NULL,
  platforms    JSONB       NOT NULL DEFAULT '[]',
  scheduled_at TIMESTAMPTZ,
  status       TEXT        NOT NULL DEFAULT 'queued',
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Stories ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stories (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  media_url  TEXT        NOT NULL,
  is_video   BOOLEAN     NOT NULL DEFAULT FALSE,
  platforms  JSONB       NOT NULL DEFAULT '[]',
  caption    TEXT        NOT NULL DEFAULT '',
  status     TEXT        NOT NULL DEFAULT 'queued',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Mentions (Brand24) ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS mentions (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id  TEXT        NOT NULL UNIQUE,
  text         TEXT        NOT NULL,
  url          TEXT,
  author       TEXT,
  published_at TIMESTAMPTZ,
  sentiment    TEXT        NOT NULL DEFAULT 'unknown'
               CHECK (sentiment IN ('positive','neutral','negative','unknown')),
  platform     TEXT,
  reach        INTEGER,
  interactions INTEGER,
  project_id   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mentions_sentiment ON mentions (sentiment);
CREATE INDEX IF NOT EXISTS idx_mentions_published_at ON mentions (published_at);
CREATE INDEX IF NOT EXISTS idx_mentions_platform ON mentions (platform);

-- ── Inbox messages (unified social inbox) ────────────────────────────────────
CREATE TABLE IF NOT EXISTS inbox_messages (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  external_id        TEXT        NOT NULL UNIQUE,
  platform           TEXT        NOT NULL,
  post_id            TEXT,
  author_id          TEXT        NOT NULL,
  author_name        TEXT,
  text               TEXT        NOT NULL,
  message_type       TEXT        NOT NULL DEFAULT 'comment'
                     CHECK (message_type IN ('comment','dm')),
  published_at       TIMESTAMPTZ,
  replied_at         TIMESTAMPTZ,
  reply_text         TEXT,
  parent_external_id TEXT,
  raw_payload        JSONB,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inbox_platform ON inbox_messages (platform);
CREATE INDEX IF NOT EXISTS idx_inbox_published_at ON inbox_messages (published_at);
CREATE INDEX IF NOT EXISTS idx_inbox_replied ON inbox_messages (replied_at) WHERE replied_at IS NULL;

-- ── Replies ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS replies (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID        NOT NULL REFERENCES inbox_messages(id) ON DELETE CASCADE,
  text       TEXT        NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Influencers ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS influencers (
  id                    UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  username              TEXT        NOT NULL,
  platform              TEXT        NOT NULL,
  followers_count       BIGINT,
  engagement_rate       NUMERIC(6,4),
  audience_quality_score INTEGER,
  fake_followers_pct    NUMERIC(5,2),
  approved              BOOLEAN     NOT NULL DEFAULT FALSE,
  vet_reasons           JSONB       NOT NULL DEFAULT '[]',
  contact_email         TEXT,
  media_value_per_post  NUMERIC(10,2),
  raw_report            JSONB,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ,
  UNIQUE (username, platform)
);

CREATE INDEX IF NOT EXISTS idx_influencers_approved ON influencers (approved);
CREATE INDEX IF NOT EXISTS idx_influencers_aqs ON influencers (audience_quality_score);

-- ── Audit log ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  entity     TEXT        NOT NULL,
  entity_id  TEXT        NOT NULL,
  action     TEXT        NOT NULL,
  actor      TEXT        NOT NULL DEFAULT 'system',
  meta       JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_log (entity, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_log (created_at);

-- ── Scheduled posts ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scheduled (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id     UUID        REFERENCES posts(id) ON DELETE CASCADE,
  fire_at     TIMESTAMPTZ NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'pending'
              CHECK (status IN ('pending','fired','cancelled')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scheduled_fire_at ON scheduled (fire_at) WHERE status = 'pending';

-- ── Media assets ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS media (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  url         TEXT        NOT NULL,
  media_type  TEXT        NOT NULL CHECK (media_type IN ('image','video')),
  size_bytes  BIGINT,
  duration_s  INTEGER,
  width       INTEGER,
  height      INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
