-- =============================================================================
-- Retargeting Performance Pipeline — Views
-- Deduplication views + ROAS by source
-- =============================================================================

-- =============================================================================
-- v_conversions_deduped — deduplicated conversions (no double-counting)
-- Methodology: one conversion per order_id, attributed to the earliest source.
-- Extend with MTA logic when Northbeam/Triple Whale data is available.
-- =============================================================================
CREATE OR REPLACE VIEW v_conversions_deduped AS
SELECT DISTINCT ON (order_id)
  id,
  source,
  click_id,
  order_id,
  amount,
  currency,
  fraud_score,
  approved_at,
  campaign_id,
  ad_set_id,
  ad_id,
  payout_amount,
  payout_status
FROM conversions
WHERE payout_status != 'rejected'
ORDER BY order_id, approved_at ASC;

COMMENT ON VIEW v_conversions_deduped IS
  'Deduplicated conversions: one row per order_id, earliest source wins. '
  'This prevents double-counting when Meta + Admitad both claim the same order. '
  'TODO: replace with MTA-weighted attribution when Northbeam is integrated.';

-- =============================================================================
-- v_roas_by_source — daily ROAS per ad source
-- Combines approved conversions with postback data
-- =============================================================================
CREATE OR REPLACE VIEW v_roas_by_source AS
SELECT
  source,
  DATE(approved_at) AS date,
  currency,
  COUNT(*) AS conversions,
  SUM(amount) AS revenue,
  AVG(fraud_score) AS avg_fraud_score,
  -- ROAS requires ad spend data from external source (Meta/Google/Yandex APIs)
  -- TODO: join with ad_spend table when spend import workflow is live
  NULL::NUMERIC AS ad_spend,
  NULL::NUMERIC AS roas
FROM v_conversions_deduped
GROUP BY source, DATE(approved_at), currency
ORDER BY date DESC, revenue DESC;

COMMENT ON VIEW v_roas_by_source IS
  'Daily ROAS by ad source. ad_spend and roas are NULL until ad spend import is implemented. '
  'Connect Meta/Google/Яндекс reporting APIs to populate the ad_spend table.';

-- =============================================================================
-- v_fraud_rate_by_source — daily fraud detection rate per network
-- =============================================================================
CREATE OR REPLACE VIEW v_fraud_rate_by_source AS
SELECT
  source,
  DATE(received_at) AS date,
  COUNT(*) AS total_postbacks,
  COUNT(*) FILTER (WHERE fraud_status = 'block') AS blocked,
  COUNT(*) FILTER (WHERE fraud_status = 'review') AS reviewed,
  COUNT(*) FILTER (WHERE fraud_status = 'approve') AS approved,
  COUNT(*) FILTER (WHERE fraud_status = 'pending') AS pending,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE fraud_status = 'block') / NULLIF(COUNT(*), 0),
    2
  ) AS block_rate_pct,
  AVG(fraud_score) AS avg_fraud_score
FROM postbacks
GROUP BY source, DATE(received_at)
ORDER BY date DESC, block_rate_pct DESC;

-- =============================================================================
-- v_catalog_sync_status — per-channel sync lag
-- =============================================================================
CREATE OR REPLACE VIEW v_catalog_sync_status AS
SELECT
  category,
  availability,
  COUNT(*) AS product_count,
  COUNT(*) FILTER (WHERE meta_synced_at IS NOT NULL) AS meta_synced,
  COUNT(*) FILTER (WHERE google_synced_at IS NOT NULL) AS google_synced,
  COUNT(*) FILTER (WHERE yandex_synced_at IS NOT NULL) AS yandex_synced,
  MAX(updated_at) AS last_shopify_update,
  MAX(meta_synced_at) AS last_meta_sync,
  MAX(google_synced_at) AS last_google_sync,
  MAX(yandex_synced_at) AS last_yandex_sync,
  -- Lag indicators (hours since last sync)
  ROUND(EXTRACT(EPOCH FROM (NOW() - MAX(meta_synced_at)))/3600, 1) AS meta_lag_hours,
  ROUND(EXTRACT(EPOCH FROM (NOW() - MAX(google_synced_at)))/3600, 1) AS google_lag_hours,
  ROUND(EXTRACT(EPOCH FROM (NOW() - MAX(yandex_synced_at)))/3600, 1) AS yandex_lag_hours
FROM catalog_products
GROUP BY category, availability
ORDER BY product_count DESC;

-- =============================================================================
-- v_audience_upload_status — 1P identity segment health per platform
-- =============================================================================
CREATE OR REPLACE VIEW v_audience_upload_status AS
SELECT
  segment,
  market,
  COUNT(*) AS total_profiles,
  COUNT(*) FILTER (WHERE meta_uploaded_at IS NOT NULL) AS meta_uploaded,
  COUNT(*) FILTER (WHERE google_uploaded_at IS NOT NULL) AS google_uploaded,
  COUNT(*) FILTER (WHERE yandex_uploaded_at IS NOT NULL) AS yandex_uploaded,
  MAX(created_at) AS latest_entry,
  MAX(meta_uploaded_at) AS last_meta_upload,
  MAX(google_uploaded_at) AS last_google_upload,
  MAX(yandex_uploaded_at) AS last_yandex_upload
FROM retargeting_audiences
GROUP BY segment, market
ORDER BY total_profiles DESC;

-- =============================================================================
-- v_blocked_ips — IP blocklist for fraud gate (shared across networks)
-- =============================================================================
CREATE OR REPLACE VIEW v_blocked_ips AS
SELECT
  client_ip,
  COUNT(*) AS fraud_events,
  MAX(fraud_score) AS max_score,
  array_agg(DISTINCT source) AS sources,
  array_agg(DISTINCT decision) AS decisions,
  MIN(created_at) AS first_seen,
  MAX(created_at) AS last_seen
FROM fraud_flags
WHERE fraud_score >= 75
GROUP BY client_ip
HAVING COUNT(*) >= 2
ORDER BY fraud_events DESC;

COMMENT ON VIEW v_blocked_ips IS
  'IPs with 2+ high-score fraud events. Use in n8n fraud gate: '
  'SELECT COUNT(*) FROM v_blocked_ips WHERE client_ip = $1';

-- =============================================================================
-- v_daily_pipeline_health — one-row-per-day operational summary
-- =============================================================================
CREATE OR REPLACE VIEW v_daily_pipeline_health AS
SELECT
  d::DATE AS date,
  (SELECT COUNT(*) FROM postbacks WHERE DATE(received_at) = d::DATE) AS postbacks_received,
  (SELECT COUNT(*) FROM postbacks WHERE DATE(received_at) = d::DATE AND fraud_status = 'approve') AS postbacks_approved,
  (SELECT COUNT(*) FROM postbacks WHERE DATE(received_at) = d::DATE AND fraud_status = 'block') AS postbacks_blocked,
  (SELECT COUNT(*) FROM conversions WHERE DATE(approved_at) = d::DATE) AS conversions_approved,
  (SELECT SUM(amount) FROM v_conversions_deduped WHERE DATE(approved_at) = d::DATE) AS revenue_deduped,
  (SELECT COUNT(*) FROM catalog_products WHERE DATE(updated_at) = d::DATE) AS catalog_updates,
  (SELECT COUNT(*) FROM retargeting_audiences WHERE DATE(created_at) = d::DATE) AS new_audience_profiles
FROM generate_series(
  CURRENT_DATE - INTERVAL '30 days',
  CURRENT_DATE,
  '1 day'
) AS d
ORDER BY date DESC;
