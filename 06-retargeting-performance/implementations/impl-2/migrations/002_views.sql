-- Migration 002: Analytical views

-- ─── v_sku_perf: SKU-level performance (purchase events × product catalog) ────

CREATE OR REPLACE VIEW v_sku_perf AS
SELECT
  p.sku,
  p.catalog_id,
  p.title,
  p.price,
  p.currency,
  p.availability,
  COUNT(DISTINCT e.id) FILTER (WHERE e.event_name = 'ViewContent')   AS views,
  COUNT(DISTINCT e.id) FILTER (WHERE e.event_name = 'AddToCart')     AS add_to_carts,
  COUNT(DISTINCT e.id) FILTER (WHERE e.event_name = 'Purchase')      AS purchases,
  COALESCE(SUM(e.value) FILTER (WHERE e.event_name = 'Purchase'), 0) AS revenue,
  ROUND(
    100.0 * COUNT(DISTINCT e.id) FILTER (WHERE e.event_name = 'Purchase')
    / NULLIF(COUNT(DISTINCT e.id) FILTER (WHERE e.event_name = 'ViewContent'), 0),
    2
  ) AS view_to_purchase_rate
FROM products p
LEFT JOIN events e ON p.sku = ANY(e.content_ids)
WHERE p.deleted_at IS NULL
GROUP BY p.id, p.sku, p.catalog_id, p.title, p.price, p.currency, p.availability;

-- ─── v_abandoner_segments: active abandoner segments with size ────────────────

CREATE OR REPLACE VIEW v_abandoner_segments AS
SELECT
  a.segment_id,
  a.label,
  array_length(a.event_ids, 1) AS abandoner_count,
  a.pushed_at,
  a.created_at,
  NOW() - a.created_at AS age
FROM audiences a
WHERE array_length(a.event_ids, 1) > 0
ORDER BY a.created_at DESC;

-- ─── v_cpa_reconciliation: postback match rate vs internal orders ─────────────

CREATE OR REPLACE VIEW v_cpa_reconciliation AS
SELECT
  cp.network,
  DATE_TRUNC('day', cp.received_at) AS day,
  COUNT(*)                           AS total_postbacks,
  COUNT(*) FILTER (WHERE NOT cp.flagged)                AS matched,
  COUNT(*) FILTER (WHERE cp.flagged)                    AS flagged,
  COUNT(*) FILTER (WHERE cp.flag_reason = 'order_not_found')   AS order_missing,
  COUNT(*) FILTER (WHERE cp.flag_reason = 'duplicate_click_id') AS duplicate_clicks,
  ROUND(
    100.0 * COUNT(*) FILTER (WHERE NOT cp.flagged)
    / NULLIF(COUNT(*), 0),
    2
  ) AS match_rate_pct,
  COALESCE(SUM(cp.amount) FILTER (WHERE NOT cp.flagged), 0)    AS approved_revenue,
  COALESCE(SUM(cp.amount) FILTER (WHERE cp.flagged), 0)         AS flagged_revenue
FROM cpa_postbacks cp
GROUP BY cp.network, DATE_TRUNC('day', cp.received_at)
ORDER BY day DESC, cp.network;
