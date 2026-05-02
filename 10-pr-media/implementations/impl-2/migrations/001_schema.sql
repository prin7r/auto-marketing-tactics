-- PR Media Stack — Schema Migration 001
-- Run once: psql -U pr_user -d pr_db -f migrations/001_schema.sql

BEGIN;

-- ─── Mentions (merged Brand24 + YouScan stream) ────────────────────────────────

CREATE TABLE IF NOT EXISTS mentions (
  id               TEXT PRIMARY KEY,           -- source-prefixed: b24_xxx, ys_xxx
  source           TEXT NOT NULL,              -- 'brand24' | 'youscan'
  external_id      TEXT NOT NULL,
  project_id       TEXT,                       -- brand24 project or youscan topic
  url              TEXT NOT NULL,
  text             TEXT NOT NULL,
  author_name      TEXT,
  author_url       TEXT,
  platform         TEXT,                       -- instagram, vk, telegram, news, etc.
  language         TEXT DEFAULT 'unknown',
  reach            BIGINT DEFAULT 0,
  interactions     BIGINT DEFAULT 0,
  -- Sentiment (lexicon-based fast score)
  sentiment_label  TEXT CHECK (sentiment_label IN ('positive','neutral','negative','unknown')) DEFAULT 'unknown',
  sentiment_score  NUMERIC(4,3),               -- -1.0 to 1.0
  sentiment_confidence NUMERIC(4,3),
  -- AI-enriched (Claude Sonnet 4.6)
  ai_sentiment     TEXT CHECK (ai_sentiment IN ('positive','neutral','negative')),
  ai_urgency       TEXT CHECK (ai_urgency IN ('low','medium','high','crisis')),
  ai_topics        TEXT[],
  ai_summary       TEXT,
  -- Status
  processed        BOOLEAN DEFAULT FALSE,
  crisis_flagged   BOOLEAN DEFAULT FALSE,
  published_at     TIMESTAMPTZ NOT NULL,
  ingested_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mentions_published_at ON mentions (published_at DESC);
CREATE INDEX IF NOT EXISTS idx_mentions_sentiment_label ON mentions (sentiment_label);
CREATE INDEX IF NOT EXISTS idx_mentions_crisis_flagged ON mentions (crisis_flagged) WHERE crisis_flagged = TRUE;
CREATE INDEX IF NOT EXISTS idx_mentions_source ON mentions (source);
CREATE UNIQUE INDEX IF NOT EXISTS uq_mentions_source_external ON mentions (source, external_id);

-- ─── Journalists ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS journalists (
  id               TEXT PRIMARY KEY,           -- muckrack journalist id
  name             TEXT NOT NULL,
  outlet           TEXT NOT NULL,
  email            TEXT,
  email_verified   BOOLEAN DEFAULT FALSE,
  phone            TEXT,
  beat             TEXT[],
  twitter_handle   TEXT,
  linkedin_url     TEXT,
  audience_size    BIGINT,
  location         TEXT,
  recent_articles  JSONB DEFAULT '[]',
  first_seen_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journalists_outlet ON journalists (outlet);
CREATE INDEX IF NOT EXISTS idx_journalists_beat ON journalists USING GIN (beat);

-- ─── Pitches ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS pitches (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  journalist_id    TEXT REFERENCES journalists(id),
  journalist_name  TEXT NOT NULL,
  outlet           TEXT NOT NULL,
  subject          TEXT NOT NULL,
  body             TEXT NOT NULL,
  language         TEXT DEFAULT 'en',
  announcement_ref TEXT,                       -- press_release id or free text
  status           TEXT CHECK (status IN ('draft','sent','opened','replied','declined')) DEFAULT 'draft',
  sent_at          TIMESTAMPTZ,
  opened_at        TIMESTAMPTZ,
  replied_at       TIMESTAMPTZ,
  send_method      TEXT DEFAULT 'email',       -- email | linkedin | direct
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pitches_journalist_id ON pitches (journalist_id);
CREATE INDEX IF NOT EXISTS idx_pitches_status ON pitches (status);
CREATE INDEX IF NOT EXISTS idx_pitches_created_at ON pitches (created_at DESC);

-- ─── Press Releases ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS press_releases (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  headline         TEXT NOT NULL,
  body             TEXT NOT NULL,
  body_ru          TEXT,                       -- Russian translation
  company_name     TEXT NOT NULL,
  language         TEXT DEFAULT 'en',
  status           TEXT CHECK (status IN ('draft','review','approved','distributed')) DEFAULT 'draft',
  distributed_via  TEXT[],                     -- ['pr_newswire','pressfeed','direct']
  key_facts        JSONB DEFAULT '[]',
  quotes           JSONB DEFAULT '[]',
  distribution_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_press_releases_status ON press_releases (status);
CREATE INDEX IF NOT EXISTS idx_press_releases_created_at ON press_releases (created_at DESC);

-- ─── Influencers ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS influencers (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username         TEXT NOT NULL,
  platform         TEXT NOT NULL,             -- instagram, tiktok, youtube, vk, telegram
  followers_count  BIGINT DEFAULT 0,
  engagement_rate  NUMERIC(6,3),
  -- HypeAuditor metrics
  aqs_score        INTEGER,                   -- 0–100 Audience Quality Score
  fake_follower_percent NUMERIC(5,2),
  brand_fit_score  INTEGER,
  demographics_top_country TEXT,
  -- TrendHERO metrics
  trendhero_fake_percent NUMERIC(5,2),
  trendhero_risk_level TEXT CHECK (trendhero_risk_level IN ('low','medium','high','critical')),
  trendhero_check_id TEXT,
  -- Overall status
  vetted           BOOLEAN DEFAULT FALSE,
  vetted_at        TIMESTAMPTZ,
  vet_passed       BOOLEAN,
  vet_notes        TEXT,
  contact_email    TEXT,
  contact_telegram TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (username, platform)
);

CREATE INDEX IF NOT EXISTS idx_influencers_platform ON influencers (platform);
CREATE INDEX IF NOT EXISTS idx_influencers_vet_passed ON influencers (vet_passed);

-- ─── Campaigns ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS campaigns (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name             TEXT NOT NULL,
  advertiser_name  TEXT NOT NULL,
  advertiser_inn   TEXT,
  mts_advertiser_id TEXT,
  status           TEXT CHECK (status IN ('draft','active','completed','cancelled')) DEFAULT 'draft',
  start_date       DATE,
  end_date         DATE,
  budget_rub       NUMERIC(14,2),
  platform         TEXT,
  brief            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns (status);

-- ─── ERID Registrations (ФЗ-38 mandatory) ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS erid_registrations (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id         UUID REFERENCES campaigns(id),
  influencer_id       UUID REFERENCES influencers(id),
  mts_contract_id     TEXT,
  mts_creative_id     TEXT,
  erid_token          TEXT,                   -- THE token: "Реклама. Erid: TOKEN. Legal"
  advertiser_legal    TEXT NOT NULL,          -- for disclosure string
  creative_text       TEXT NOT NULL,
  media_urls          TEXT[],
  platform            TEXT NOT NULL,
  registration_status TEXT CHECK (registration_status IN ('pending','approved','rejected','expired')) DEFAULT 'pending',
  erid_disclosure     TEXT,                   -- full disclosure string for influencer
  post_url            TEXT,                   -- filled after publication
  post_published_at   TIMESTAMPTZ,
  erir_report_id      TEXT,                   -- ЕРИР submission ID
  erir_reported_at    TIMESTAMPTZ,
  -- Compliance gate: campaign MUST halt if ERID fails
  compliance_block    BOOLEAN GENERATED ALWAYS AS (registration_status = 'rejected') STORED,
  registered_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_erid_campaign_id ON erid_registrations (campaign_id);
CREATE INDEX IF NOT EXISTS idx_erid_token ON erid_registrations (erid_token);
CREATE INDEX IF NOT EXISTS idx_erid_status ON erid_registrations (registration_status);
CREATE INDEX IF NOT EXISTS idx_erid_compliance_block ON erid_registrations (compliance_block) WHERE compliance_block = TRUE;

-- ─── Alerts ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS alerts (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type       TEXT NOT NULL,            -- 'crisis_spike' | 'erid_rejected' | 'pitch_reply' | 'fraud_detected'
  severity         TEXT CHECK (severity IN ('info','warning','critical')) DEFAULT 'warning',
  title            TEXT NOT NULL,
  description      TEXT,
  related_id       TEXT,                     -- mention_id, erid_id, etc.
  acknowledged     BOOLEAN DEFAULT FALSE,
  acknowledged_by  TEXT,
  acknowledged_at  TIMESTAMPTZ,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts (alert_type);
CREATE INDEX IF NOT EXISTS idx_alerts_severity ON alerts (severity);
CREATE INDEX IF NOT EXISTS idx_alerts_acknowledged ON alerts (acknowledged) WHERE acknowledged = FALSE;

COMMIT;
