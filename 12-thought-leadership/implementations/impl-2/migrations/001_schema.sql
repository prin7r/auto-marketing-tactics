-- Thought-Leadership Engine — Core Schema
-- Migration: 001_schema.sql

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── Posts (source content) ──────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS posts (
  post_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title          TEXT NOT NULL,
  content        TEXT NOT NULL,
  platforms      TEXT[] NOT NULL DEFAULT '{}',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_posts_created ON posts (created_at DESC);

-- ─── Repurposes (per-platform AI-generated variants) ─────────────────────────

CREATE TABLE IF NOT EXISTS repurposes (
  id              BIGSERIAL PRIMARY KEY,
  post_id         UUID NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  platform        TEXT NOT NULL,
  repurposed_text TEXT NOT NULL,
  char_count      INT NOT NULL DEFAULT 0,
  within_limits   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, platform)
);

CREATE INDEX idx_repurposes_post ON repurposes (post_id);

-- ─── Scheduled Posts (dispatch queue tracking) ───────────────────────────────

CREATE TABLE IF NOT EXISTS scheduled_posts (
  id              BIGSERIAL PRIMARY KEY,
  post_id         UUID NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  platform        TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pending',
  -- status: pending | published | draft | failed | skipped
  scheduled_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at    TIMESTAMPTZ,
  published_url   TEXT,
  external_id     TEXT,
  error           TEXT,
  UNIQUE (post_id, platform)
);

CREATE INDEX idx_scheduled_posts_platform ON scheduled_posts (platform, status);
CREATE INDEX idx_scheduled_posts_scheduled ON scheduled_posts (scheduled_at);

-- ─── Engagement Daily (analytics pull) ───────────────────────────────────────

CREATE TABLE IF NOT EXISTS engagement_daily (
  id          BIGSERIAL PRIMARY KEY,
  post_id     UUID NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  platform    TEXT NOT NULL,
  date        DATE NOT NULL,
  impressions BIGINT NOT NULL DEFAULT 0,
  clicks      BIGINT NOT NULL DEFAULT 0,
  likes       BIGINT NOT NULL DEFAULT 0,
  comments    BIGINT NOT NULL DEFAULT 0,
  shares      BIGINT NOT NULL DEFAULT 0,
  UNIQUE (post_id, platform, date)
);

CREATE INDEX idx_engagement_date ON engagement_daily (date DESC);
CREATE INDEX idx_engagement_post ON engagement_daily (post_id);

-- ─── Podcast Episodes ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS podcast_episodes (
  episode_id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transistor_episode_id    TEXT UNIQUE,
  title                    TEXT NOT NULL,
  description              TEXT,
  audio_url                TEXT,
  share_url                TEXT,
  show_notes               TEXT,
  show_notes_generated_at  TIMESTAMPTZ,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Webinar Sessions ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS webinar_sessions (
  session_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zoom_webinar_id   BIGINT UNIQUE,
  topic             TEXT NOT NULL,
  start_time        TIMESTAMPTZ NOT NULL,
  duration_minutes  INT NOT NULL DEFAULT 60,
  join_url          TEXT,
  registration_url  TEXT,
  registrants_count INT NOT NULL DEFAULT 0,
  attendees_count   INT NOT NULL DEFAULT 0,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webinar_start ON webinar_sessions (start_time);
