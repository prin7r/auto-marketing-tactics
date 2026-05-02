-- ============================================================
-- 001-schema.sql — TL Repurpose Engine Database Schema
-- PostgreSQL 16
-- Applied automatically via docker-entrypoint-initdb.d
-- ============================================================

-- ─── Extensions ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- full-text search

-- ─── Enums ────────────────────────────────────────────────────────────────────

CREATE TYPE content_status AS ENUM (
  'draft',
  'published',
  'archived'
);

CREATE TYPE market_type AS ENUM ('ru', 'global', 'both');

CREATE TYPE content_type AS ENUM (
  'podcast_episode',
  'webinar_recording',
  'blog_post',
  'linkedin_article',
  'manual'
);

CREATE TYPE distribution_platform AS ENUM (
  'twitter',
  'linkedin',
  'instagram',
  'telegram_global',
  'telegram_ru',
  'vk',
  'habr',
  'vc_ru',
  'teletype',
  'dzen',
  'substack',
  'ghost',
  'email_newsletter'
);

CREATE TYPE distribution_status AS ENUM (
  'queued',
  'scheduled',
  'published',
  'failed',
  'manual_pending'
);

CREATE TYPE webinar_segment AS ENUM ('attended', 'no_show', 'partial', 'unknown');

CREATE TYPE nurture_step AS ENUM (
  'confirmation',
  'reminder_24h',
  'reminder_1h',
  'replay',
  'followup_7d',
  'followup_30d'
);

-- ─── Table: content_pieces ────────────────────────────────────────────────────
-- Master record for each anchor content asset (podcast, webinar, blog post)

CREATE TABLE content_pieces (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id         TEXT NOT NULL UNIQUE,         -- episode GUID, post ID, etc.
  title               TEXT NOT NULL,
  slug                TEXT,
  content_type        content_type NOT NULL DEFAULT 'podcast_episode',
  market              market_type NOT NULL DEFAULT 'both',
  ghost_post_id       TEXT,
  ghost_url           TEXT,
  transcript_source   TEXT,                         -- 'whisper', 'rss_description', 'manual'
  transcript_text     TEXT,                         -- full raw transcript (may be large)
  word_count          INTEGER,
  tags                JSONB NOT NULL DEFAULT '[]',  -- ["tag1", "tag2"]
  seo_keywords        JSONB NOT NULL DEFAULT '[]',  -- ["kw1", "kw2"]
  is_evergreen        BOOLEAN NOT NULL DEFAULT FALSE,
  engagement_score    NUMERIC(5,2),                 -- computed from GA4 + Metrika
  reshare_count       INTEGER NOT NULL DEFAULT 0,
  status              content_status NOT NULL DEFAULT 'draft',
  audio_url           TEXT,
  audio_duration_sec  INTEGER,
  published_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cp_status ON content_pieces(status);
CREATE INDEX idx_cp_market ON content_pieces(market);
CREATE INDEX idx_cp_is_evergreen ON content_pieces(is_evergreen) WHERE is_evergreen = TRUE;
CREATE INDEX idx_cp_published_at ON content_pieces(published_at DESC);
CREATE INDEX idx_cp_engagement ON content_pieces(engagement_score DESC NULLS LAST);
CREATE INDEX idx_cp_title_trgm ON content_pieces USING gin(title gin_trgm_ops);

-- ─── Table: distributions ─────────────────────────────────────────────────────
-- Each row = one platform publish event for one content_piece

CREATE TABLE distributions (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_piece_id    UUID NOT NULL REFERENCES content_pieces(id) ON DELETE CASCADE,
  platform            distribution_platform NOT NULL,
  status              distribution_status NOT NULL DEFAULT 'queued',
  external_post_id    TEXT,                         -- tweet ID, LinkedIn post URN, etc.
  external_post_url   TEXT,
  post_text           TEXT,                         -- actual published text
  scheduled_at        TIMESTAMPTZ,
  published_at        TIMESTAMPTZ,
  error_message       TEXT,
  reshare_count       INTEGER NOT NULL DEFAULT 0,
  last_reshared_at    TIMESTAMPTZ,
  impressions         INTEGER,
  engagements         INTEGER,
  clicks              INTEGER,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_dist_content_piece ON distributions(content_piece_id);
CREATE INDEX idx_dist_platform ON distributions(platform);
CREATE INDEX idx_dist_status ON distributions(status);
CREATE INDEX idx_dist_published_at ON distributions(published_at DESC);
CREATE UNIQUE INDEX idx_dist_unique_piece_platform
  ON distributions(content_piece_id, platform)
  WHERE status IN ('published', 'scheduled');

-- ─── Table: webinars ─────────────────────────────────────────────────────────
-- Webinar metadata (linked to Zoom)

CREATE TABLE webinars (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  zoom_webinar_id     TEXT NOT NULL UNIQUE,
  topic               TEXT NOT NULL,
  start_time          TIMESTAMPTZ,
  duration_min        INTEGER,
  market              market_type NOT NULL DEFAULT 'both',
  content_piece_id    UUID REFERENCES content_pieces(id),
  registrant_count    INTEGER NOT NULL DEFAULT 0,
  attendee_count      INTEGER NOT NULL DEFAULT 0,
  replay_url          TEXT,
  slides_url          TEXT,
  status              TEXT NOT NULL DEFAULT 'upcoming',   -- upcoming, live, ended, cancelled
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_webinars_zoom_id ON webinars(zoom_webinar_id);
CREATE INDEX idx_webinars_start_time ON webinars(start_time DESC);
CREATE INDEX idx_webinars_status ON webinars(status);

-- ─── Table: webinar_registrants ──────────────────────────────────────────────
-- One row per registrant per webinar

CREATE TABLE webinar_registrants (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  registration_id     TEXT NOT NULL UNIQUE,
  webinar_id          TEXT NOT NULL,                -- Zoom webinar ID
  email               TEXT NOT NULL,
  full_name           TEXT,
  first_name          TEXT,
  country             TEXT,
  language            TEXT NOT NULL DEFAULT 'en',
  is_ru               BOOLEAN NOT NULL DEFAULT FALSE,
  telegram_opt_in     BOOLEAN NOT NULL DEFAULT FALSE,
  telegram_user_id    TEXT,
  attended            BOOLEAN,
  attendance_duration_sec INTEGER,
  segment             webinar_segment NOT NULL DEFAULT 'unknown',
  nurture_step        INTEGER NOT NULL DEFAULT 0,   -- last completed step
  confirmation_sent   BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_24h_sent   BOOLEAN NOT NULL DEFAULT FALSE,
  reminder_1h_sent    BOOLEAN NOT NULL DEFAULT FALSE,
  replay_sent         BOOLEAN NOT NULL DEFAULT FALSE,
  registered_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (email, webinar_id)
);

CREATE INDEX idx_wr_webinar_id ON webinar_registrants(webinar_id);
CREATE INDEX idx_wr_email ON webinar_registrants(email);
CREATE INDEX idx_wr_segment ON webinar_registrants(segment);
CREATE INDEX idx_wr_attended ON webinar_registrants(attended);
CREATE INDEX idx_wr_is_ru ON webinar_registrants(is_ru);

-- ─── Table: audit_log ────────────────────────────────────────────────────────
-- Immutable event log for all workflow actions

CREATE TABLE audit_log (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_type  TEXT NOT NULL,           -- 'content_created', 'distribution_published', 'webinar_registered', etc.
  entity_type TEXT,                    -- 'content_piece', 'distribution', 'webinar', 'registrant'
  entity_id   TEXT,
  actor       TEXT NOT NULL DEFAULT 'n8n_workflow',
  payload     JSONB NOT NULL DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_event_type ON audit_log(event_type);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_created_at ON audit_log(created_at DESC);

-- ─── Auto-update triggers ─────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_cp_updated_at
  BEFORE UPDATE ON content_pieces
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_dist_updated_at
  BEFORE UPDATE ON distributions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_webinars_updated_at
  BEFORE UPDATE ON webinars
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_wr_updated_at
  BEFORE UPDATE ON webinar_registrants
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
