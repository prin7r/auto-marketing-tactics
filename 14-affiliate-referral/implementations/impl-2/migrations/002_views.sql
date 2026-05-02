-- ============================================================================
-- impl-2: Analytics Views
-- ============================================================================

-- ── v_partner_ltv — Partner Lifetime Value ────────────────────────────────────
CREATE OR REPLACE VIEW v_partner_ltv AS
SELECT
  p.id                                                      AS partner_id,
  p.email,
  p.name,
  p.market,
  p.status,
  p.created_at                                              AS joined_at,
  COUNT(DISTINCT cv.id)                                     AS total_conversions,
  COALESCE(SUM(cv.amount_cents) FILTER (WHERE cv.currency != 'RUB'), 0)
                                                            AS total_gmv_usd_cents,
  COALESCE(SUM(cv.amount_cents) FILTER (WHERE cv.currency = 'RUB'), 0)
                                                            AS total_gmv_rub_kopecks,
  COALESCE(SUM(c.amount_usd_cents), 0)                     AS total_commissions_usd_cents,
  COALESCE(SUM(c.amount_rub_kopecks), 0)                   AS total_commissions_rub_kopecks,
  COALESCE(SUM(py.amount_cents) FILTER (WHERE py.currency != 'RUB' AND py.status = 'paid'), 0)
                                                            AS total_paid_usd_cents,
  COALESCE(SUM(py.amount_cents) FILTER (WHERE py.currency = 'RUB' AND py.status = 'paid'), 0)
                                                            AS total_paid_rub_kopecks,
  -- EPC: earnings per click
  CASE
    WHEN COUNT(DISTINCT cl.id) > 0
    THEN COALESCE(SUM(c.amount_usd_cents), 0)::float / COUNT(DISTINCT cl.id)
    ELSE 0
  END                                                       AS epc_usd,
  -- CVR
  CASE
    WHEN COUNT(DISTINCT cl.id) > 0
    THEN COUNT(DISTINCT cv.id)::float / COUNT(DISTINCT cl.id)
    ELSE 0
  END                                                       AS cvr,
  COUNT(DISTINCT cl.id)                                     AS total_clicks,
  MAX(cv.event_at)                                          AS last_conversion_at
FROM partners p
LEFT JOIN links l        ON l.partner_id = p.id
LEFT JOIN clicks cl      ON cl.link_id = l.id
LEFT JOIN conversions cv ON cv.partner_id = p.id AND cv.status = 'approved'
LEFT JOIN commissions c  ON c.partner_id = p.id AND c.status IN ('approved', 'paid')
LEFT JOIN payouts py     ON py.partner_id = p.id
GROUP BY p.id, p.email, p.name, p.market, p.status, p.created_at;


-- ── v_commission_ledger — Running commission ledger ────────────────────────────
CREATE OR REPLACE VIEW v_commission_ledger AS
SELECT
  c.id,
  c.period,
  c.partner_id,
  p.email                                                   AS partner_email,
  p.name                                                    AS partner_name,
  cv.network,
  cv.order_id,
  cv.amount_cents                                           AS conversion_amount_cents,
  cv.currency                                               AS conversion_currency,
  c.rate,
  c.amount_usd_cents,
  c.amount_rub_kopecks,
  c.bonus_amount,
  c.cap_applied,
  c.status,
  c.payout_id,
  c.paid_at,
  c.created_at,
  -- Running total per partner per period
  SUM(c.amount_usd_cents) OVER (
    PARTITION BY c.partner_id, c.period
    ORDER BY c.created_at
    ROWS UNBOUNDED PRECEDING
  )                                                         AS period_running_total_usd,
  -- YTD paid
  SUM(py.amount_cents) OVER (
    PARTITION BY c.partner_id
  )                                                         AS ytd_paid_usd_cents
FROM commissions c
JOIN partners p      ON p.id = c.partner_id
JOIN conversions cv  ON cv.id = c.conversion_id
LEFT JOIN payouts py ON py.id = c.payout_id AND py.status = 'paid';


-- ── v_fraud_rate_daily — Daily fraud signal summary ───────────────────────────
CREATE OR REPLACE VIEW v_fraud_rate_daily AS
SELECT
  DATE_TRUNC('day', cv.created_at)::date   AS date,
  cv.network,
  COUNT(*)                                 AS total_conversions,
  COUNT(*) FILTER (WHERE cv.status = 'approved')
                                           AS approved,
  COUNT(*) FILTER (WHERE cv.status = 'rejected')
                                           AS rejected,
  COUNT(*) FILTER (WHERE cv.status = 'pending_review')
                                           AS pending_review,
  ROUND(
    COUNT(*) FILTER (WHERE cv.status = 'rejected')::numeric
    / NULLIF(COUNT(*), 0) * 100, 2
  )                                        AS rejection_rate_pct,
  ROUND(AVG(cv.fraud_score), 2)            AS avg_fraud_score,
  MAX(cv.fraud_score)                      AS max_fraud_score,
  COUNT(DISTINCT cv.partner_id)            AS unique_partners,
  COUNT(DISTINCT cv.click_id)              AS unique_click_ids
FROM conversions cv
GROUP BY DATE_TRUNC('day', cv.created_at)::date, cv.network
ORDER BY date DESC, cv.network;


-- ── v_tax_1099_rollup — US 1099-NEC annual rollup ──────────────────────────────
CREATE OR REPLACE VIEW v_tax_1099_rollup AS
SELECT
  EXTRACT(YEAR FROM py.paid_at)::int        AS tax_year,
  p.id                                      AS partner_id,
  p.email,
  p.name,
  p.tin_us,
  p.company_name,
  p.country,
  SUM(py.amount_cents)                      AS total_paid_usd_cents,
  ROUND(SUM(py.amount_cents)::numeric / 100, 2)
                                            AS total_paid_usd,
  COUNT(DISTINCT py.id)                     AS payout_count,
  MIN(py.paid_at)                           AS first_payment_at,
  MAX(py.paid_at)                           AS last_payment_at,
  -- 1099-NEC threshold: $600 = 60000 cents
  CASE WHEN SUM(py.amount_cents) >= 60000 THEN TRUE ELSE FALSE END
                                            AS requires_1099_nec
FROM payouts py
JOIN partners p ON p.id = py.partner_id
WHERE py.status = 'paid'
  AND py.currency IN ('USD', 'EUR')
  AND p.country != 'RU'  -- US/global only; RU partners on 6-NDFL
GROUP BY EXTRACT(YEAR FROM py.paid_at)::int, p.id, p.email, p.name,
         p.tin_us, p.company_name, p.country
ORDER BY tax_year DESC, total_paid_usd_cents DESC;


-- ── v_payout_schedule — Next payout projection ────────────────────────────────
CREATE OR REPLACE VIEW v_payout_schedule AS
SELECT
  c.partner_id,
  p.email                                           AS partner_email,
  p.name                                            AS partner_name,
  c.currency,
  SUM(c.amount_usd_cents)                           AS total_pending_cents,
  ROUND(SUM(c.amount_usd_cents)::numeric / 100, 2) AS total_pending,
  COUNT(*)                                          AS commission_count,
  MIN(c.period)                                     AS oldest_period,
  p.stripe_account_id IS NOT NULL                   AS has_stripe,
  p.tinkoff_account IS NOT NULL                     AS has_tinkoff,
  CASE
    WHEN c.currency IN ('USD', 'EUR') AND p.stripe_account_id IS NOT NULL THEN 'stripe'
    WHEN c.currency = 'RUB' AND p.tinkoff_account IS NOT NULL THEN 'tinkoff'
    ELSE 'manual'
  END                                               AS payout_method
FROM commissions c
JOIN partners p ON p.id = c.partner_id
WHERE c.status = 'approved' AND c.payout_id IS NULL
GROUP BY c.partner_id, p.email, p.name, c.currency,
         p.stripe_account_id, p.tinkoff_account
ORDER BY total_pending_cents DESC;
