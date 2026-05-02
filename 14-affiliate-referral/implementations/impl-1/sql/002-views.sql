-- =============================================================================
-- 002-views.sql  —  Analytical views and materialized views
-- PostgreSQL 16+
-- Depends on: 001-schema.sql
-- =============================================================================

BEGIN;

-- ---------------------------------------------------------------------------
-- VIEW: v_partner_ltv
-- Attributed revenue, commissions, and lifetime value by partner.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_partner_ltv AS
SELECT
  p.id                                              AS partner_id,
  p.name                                            AS partner_name,
  p.email                                           AS partner_email,
  p.country,
  p.tax_country,
  p.status                                          AS partner_status,
  p.tier,
  p.commission_rate,
  p.created_at::date                                AS partner_since,

  -- Revenue attributed to this partner
  COUNT(DISTINCT c.id)                              AS total_conversions,
  COUNT(DISTINCT c.id) FILTER (WHERE c.status = 'approved')  AS approved_conversions,
  COUNT(DISTINCT c.id) FILTER (WHERE c.status = 'rejected')  AS rejected_conversions,

  COALESCE(SUM(c.amount) FILTER (WHERE c.status = 'approved' AND c.currency = 'USD'), 0)
                                                    AS approved_revenue_usd,
  COALESCE(SUM(c.amount) FILTER (WHERE c.status = 'pending'  AND c.currency = 'USD'), 0)
                                                    AS pending_revenue_usd,

  -- Commissions earned
  COALESCE(SUM(cm.amount) FILTER (WHERE cm.status = 'paid'),     0) AS commissions_paid,
  COALESCE(SUM(cm.amount) FILTER (WHERE cm.status = 'approved'), 0) AS commissions_approved,
  COALESCE(SUM(cm.amount) FILTER (WHERE cm.status = 'pending'),  0) AS commissions_pending,

  -- Clicks
  COUNT(DISTINCT cl.id)                             AS total_clicks,

  -- EPC (earnings per click)
  CASE
    WHEN COUNT(DISTINCT cl.id) > 0
    THEN ROUND(
      COALESCE(SUM(cm.amount) FILTER (WHERE cm.status IN ('paid','approved')), 0) /
      NULLIF(COUNT(DISTINCT cl.id), 0),
      4
    )
    ELSE 0
  END                                               AS epc,

  -- Conversion rate (clicks → approved conversions)
  CASE
    WHEN COUNT(DISTINCT cl.id) > 0
    THEN ROUND(
      COUNT(DISTINCT c.id) FILTER (WHERE c.status = 'approved')::NUMERIC /
      NULLIF(COUNT(DISTINCT cl.id), 0) * 100,
      2
    )
    ELSE 0
  END                                               AS cvr_pct,

  MAX(c.created_at)                                 AS last_conversion_at

FROM partners p
LEFT JOIN clicks      cl ON cl.partner_id = p.id
LEFT JOIN conversions c  ON c.partner_id  = p.id
LEFT JOIN commissions cm ON cm.partner_id = p.id
GROUP BY p.id, p.name, p.email, p.country, p.tax_country,
         p.status, p.tier, p.commission_rate, p.created_at;

-- ---------------------------------------------------------------------------
-- VIEW: v_fraud_rate
-- Rejection rate and fraud metrics per partner and per source network.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_fraud_rate AS
SELECT
  c.partner_id,
  p.name                                            AS partner_name,
  c.network,
  COUNT(*)                                          AS total_conversions,
  COUNT(*) FILTER (WHERE c.status = 'approved')     AS approved,
  COUNT(*) FILTER (WHERE c.status = 'rejected')     AS rejected,
  COUNT(*) FILTER (WHERE c.status = 'pending')      AS pending,
  ROUND(
    COUNT(*) FILTER (WHERE c.status = 'rejected')::NUMERIC /
    NULLIF(COUNT(*), 0) * 100,
    2
  )                                                 AS rejection_rate_pct,

  -- Fraud flags associated with this partner
  COUNT(DISTINCT ff.id)                             AS fraud_flag_count,
  COUNT(DISTINCT ff.id) FILTER (WHERE ff.severity IN ('high','critical'))
                                                    AS critical_flags,
  AVG(ff.score)                                     AS avg_fraud_score,

  MAX(ff.ts)                                        AS last_flag_at

FROM conversions c
JOIN partners p        ON p.id = c.partner_id
LEFT JOIN fraud_flags ff ON ff.partner_id = c.partner_id
GROUP BY c.partner_id, p.name, c.network;

-- ---------------------------------------------------------------------------
-- VIEW: v_payout_schedule
-- Upcoming and in-progress payouts with partner and balance context.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_payout_schedule AS
SELECT
  py.id                                             AS payout_id,
  py.partner_id,
  p.name                                            AS partner_name,
  p.email                                           AS partner_email,
  p.payment_method,
  p.country,
  p.tax_country,
  py.period_start,
  py.period_end,
  py.total                                          AS payout_amount,
  py.currency,
  py.status,
  py.stripe_transfer_id,
  py.yookassa_payment_id,
  py.created_at,
  py.initiated_at,
  py.completed_at,

  -- Pending commissions not yet in a payout (outstanding balance)
  COALESCE((
    SELECT SUM(cm.amount)
    FROM commissions cm
    WHERE cm.partner_id = py.partner_id
      AND cm.status     = 'approved'
      AND cm.payout_id IS NULL
  ), 0)                                             AS outstanding_balance,

  -- Days since payout was created (aging)
  EXTRACT(DAY FROM NOW() - py.created_at)::INT      AS age_days

FROM payouts py
JOIN partners p ON p.id = py.partner_id
WHERE py.status IN ('scheduled', 'processing', 'failed')
ORDER BY
  CASE py.status
    WHEN 'failed'     THEN 1
    WHEN 'processing' THEN 2
    WHEN 'scheduled'  THEN 3
  END,
  py.created_at;

-- ---------------------------------------------------------------------------
-- VIEW: v_postback_reconciliation
-- Reconcile network postbacks against CRM deals (Impact vs internal order IDs).
-- Flags missing/orphaned conversions on either side.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_postback_reconciliation AS
WITH network_conversions AS (
  SELECT
    c.id                AS conversion_id,
    c.partner_id,
    c.network,
    c.order_id          AS network_order_id,
    c.amount            AS network_amount,
    c.currency          AS network_currency,
    c.status,
    c.created_at,
    c.raw_postback
  FROM conversions c
  WHERE c.network IN ('impact', 'admitad', 'cj')
),
postback_stats AS (
  SELECT
    network,
    COUNT(*)                                         AS total_postbacks,
    COUNT(*) FILTER (WHERE status = 'approved')      AS approved,
    COUNT(*) FILTER (WHERE status = 'rejected')      AS rejected,
    COUNT(*) FILTER (WHERE status = 'pending')       AS pending,
    SUM(network_amount) FILTER (WHERE status = 'approved')
                                                     AS approved_volume,
    MIN(created_at)                                  AS first_postback,
    MAX(created_at)                                  AS last_postback
  FROM network_conversions
  GROUP BY network
)
SELECT
  nc.conversion_id,
  nc.partner_id,
  p.name                                             AS partner_name,
  nc.network,
  nc.network_order_id,
  nc.network_amount,
  nc.network_currency,
  nc.status                                          AS postback_status,
  nc.created_at                                      AS postback_received_at,

  -- Flag: is this a duplicate order_id under same network?
  COUNT(nc2.id) OVER (
    PARTITION BY nc.network, nc.network_order_id
  ) > 1                                              AS is_duplicate,

  -- Commission assigned
  cm.id                                              AS commission_id,
  cm.amount                                          AS commission_amount,
  cm.status                                          AS commission_status,

  ps.total_postbacks                                 AS network_total_postbacks,
  ps.approved_volume                                 AS network_approved_volume

FROM network_conversions nc
JOIN partners p               ON p.id  = nc.partner_id
LEFT JOIN commissions cm      ON cm.conversion_id = nc.conversion_id
LEFT JOIN postback_stats ps   ON ps.network = nc.network
LEFT JOIN conversions nc2     ON nc2.network   = nc.network
                              AND nc2.order_id  = nc.network_order_id
                              AND nc2.id       != nc.conversion_id
ORDER BY nc.created_at DESC;

-- ---------------------------------------------------------------------------
-- MATERIALIZED VIEW: mv_partner_ltv_daily
-- Pre-aggregated LTV snapshot (refresh nightly via pg_cron or n8n workflow).
-- REFRESH HINT: SELECT cron.schedule('mv-ltv-refresh', '0 3 * * *', 'REFRESH MATERIALIZED VIEW CONCURRENTLY mv_partner_ltv_daily');
-- ---------------------------------------------------------------------------
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_partner_ltv_daily AS
SELECT
  p.id                                              AS partner_id,
  p.name                                            AS partner_name,
  DATE_TRUNC('day', NOW())::date                    AS snapshot_date,
  COUNT(DISTINCT c.id) FILTER (WHERE c.status = 'approved')  AS approved_conversions,
  COALESCE(SUM(c.amount) FILTER (WHERE c.status = 'approved' AND c.currency = 'USD'), 0)
                                                    AS revenue_usd,
  COALESCE(SUM(cm.amount) FILTER (WHERE cm.status IN ('paid','approved')), 0)
                                                    AS commissions_earned,
  COALESCE(SUM(cm.amount) FILTER (WHERE cm.status = 'pending'), 0)
                                                    AS commissions_pending
FROM partners p
LEFT JOIN conversions c  ON c.partner_id  = p.id
LEFT JOIN commissions cm ON cm.partner_id = p.id
GROUP BY p.id, p.name
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS uidx_mv_ltv_partner
  ON mv_partner_ltv_daily (partner_id);

-- ---------------------------------------------------------------------------
-- MATERIALIZED VIEW: mv_fraud_daily
-- Daily fraud rate snapshot per partner.
-- REFRESH HINT: REFRESH MATERIALIZED VIEW CONCURRENTLY mv_fraud_daily;
-- ---------------------------------------------------------------------------
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_fraud_daily AS
SELECT
  c.partner_id,
  p.name                                            AS partner_name,
  DATE_TRUNC('day', c.created_at)::date             AS day,
  c.network,
  COUNT(*)                                          AS conversions,
  COUNT(*) FILTER (WHERE c.status = 'rejected')     AS rejected,
  ROUND(
    COUNT(*) FILTER (WHERE c.status = 'rejected')::NUMERIC /
    NULLIF(COUNT(*), 0) * 100,
    2
  )                                                 AS rejection_rate_pct
FROM conversions c
JOIN partners p ON p.id = c.partner_id
GROUP BY c.partner_id, p.name, DATE_TRUNC('day', c.created_at), c.network
WITH DATA;

CREATE UNIQUE INDEX IF NOT EXISTS uidx_mv_fraud_daily
  ON mv_fraud_daily (partner_id, day, network);

COMMIT;
