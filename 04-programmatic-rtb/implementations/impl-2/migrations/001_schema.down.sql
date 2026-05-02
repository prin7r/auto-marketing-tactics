-- 001_schema.down.sql
-- Drop all tables in reverse dependency order

DROP TABLE IF EXISTS fraud_flags;
DROP TABLE IF EXISTS pacing_events;
DROP TABLE IF EXISTS bids_daily_2026_q4;
DROP TABLE IF EXISTS bids_daily_2026_q3;
DROP TABLE IF EXISTS bids_daily_2026_q2;
DROP TABLE IF EXISTS bids_daily_2026_q1;
DROP TABLE IF EXISTS bids_daily;
DROP TABLE IF EXISTS creatives;
DROP TABLE IF EXISTS line_items;
DROP TABLE IF EXISTS app_config;
