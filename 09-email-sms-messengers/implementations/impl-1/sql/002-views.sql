-- 002-views.sql
-- impl-1: Email/SMS/Messengers Stack — Analytics Views
-- Category 09 · Growth Tier · April 2026
-- PostgreSQL 16
--
-- Views:
--   v_deliverability_by_domain     — DKIM/SPF domain deliverability breakdown
--   v_cascade_conversion           — Cart cascade conversion funnel (email→SMS→WA)
--   v_erid_compliance_status       — ERID token compliance audit (38-FZ)
--   v_channel_performance_daily    — Daily KPIs by channel + geo_market
--   v_suppression_growth           — Suppression list growth (list hygiene)
--   v_sequence_completion_rates    — Welcome / winback sequence funnel
--   v_contact_engagement_segments  — RFM-style engagement segmentation

-- ─────────────────────────────────────────────────────────────────────────────
-- v_deliverability_by_domain
-- Shows send volume, bounce rate, complaint rate per sending domain + channel
-- Use with Grafana PostgreSQL datasource for deliverability dashboard
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_deliverability_by_domain AS
SELECT
  DATE_TRUNC('day', m.sent_at)                   AS send_date,
  m.channel,
  m.geo_market,
  COUNT(m.id)                                    AS total_sent,
  COUNT(CASE WHEN m.status = 'delivered' THEN 1 END) AS delivered,
  COUNT(CASE WHEN m.status = 'bounced' THEN 1 END)   AS bounced,
  COUNT(CASE WHEN m.status = 'failed' THEN 1 END)    AS failed,
  COUNT(CASE WHEN d.event_type = 'open' THEN 1 END)  AS opens,
  COUNT(CASE WHEN d.event_type = 'click' THEN 1 END) AS clicks,
  COUNT(CASE WHEN d.event_type = 'complaint' THEN 1 END) AS complaints,
  COUNT(CASE WHEN d.event_type = 'unsubscribe' THEN 1 END) AS unsubscribes,

  -- Rates (expressed as percentages for Grafana)
  ROUND(
    100.0 * COUNT(CASE WHEN m.status = 'bounced' THEN 1 END)
    / NULLIF(COUNT(m.id), 0),
    4
  )                                              AS bounce_rate_pct,
  ROUND(
    100.0 * COUNT(CASE WHEN d.event_type = 'complaint' THEN 1 END)
    / NULLIF(COUNT(m.id), 0),
    6
  )                                              AS complaint_rate_pct,
  ROUND(
    100.0 * COUNT(CASE WHEN d.event_type = 'open' THEN 1 END)
    / NULLIF(COUNT(CASE WHEN m.status = 'delivered' THEN 1 END), 0),
    2
  )                                              AS open_rate_pct,
  ROUND(
    100.0 * COUNT(CASE WHEN d.event_type = 'click' THEN 1 END)
    / NULLIF(COUNT(CASE WHEN d.event_type = 'open' THEN 1 END), 0),
    2
  )                                              AS ctr_pct,

  -- Gmail Feb 2024 alert flags
  CASE
    WHEN ROUND(
      100.0 * COUNT(CASE WHEN d.event_type = 'complaint' THEN 1 END)
      / NULLIF(COUNT(m.id), 0), 6
    ) >= 0.3  THEN 'CRITICAL'
    WHEN ROUND(
      100.0 * COUNT(CASE WHEN d.event_type = 'complaint' THEN 1 END)
      / NULLIF(COUNT(m.id), 0), 6
    ) >= 0.1  THEN 'WARNING'
    WHEN ROUND(
      100.0 * COUNT(CASE WHEN d.event_type = 'complaint' THEN 1 END)
      / NULLIF(COUNT(m.id), 0), 6
    ) >= 0.08 THEN 'PRE_WARNING'
    ELSE 'OK'
  END                                            AS spam_rate_status,

  CASE
    WHEN ROUND(
      100.0 * COUNT(CASE WHEN m.status = 'bounced' THEN 1 END)
      / NULLIF(COUNT(m.id), 0), 4
    ) >= 2.0  THEN 'CRITICAL'
    WHEN ROUND(
      100.0 * COUNT(CASE WHEN m.status = 'bounced' THEN 1 END)
      / NULLIF(COUNT(m.id), 0), 4
    ) >= 1.0  THEN 'WARNING'
    ELSE 'OK'
  END                                            AS bounce_rate_status

FROM messages m
LEFT JOIN deliveries d ON d.message_id = m.id
WHERE m.sent_at IS NOT NULL
  AND m.sent_at >= NOW() - INTERVAL '90 days'
GROUP BY 1, 2, 3
ORDER BY 1 DESC, total_sent DESC;

COMMENT ON VIEW v_deliverability_by_domain IS
'Daily deliverability KPIs by channel and geo_market. spam_rate_status/bounce_rate_status are alert columns for Grafana alerting. Complaint rate >= 0.1% triggers Gmail/Yahoo bulk demotion (Feb 2024 policy).';

-- ─────────────────────────────────────────────────────────────────────────────
-- v_cascade_conversion
-- Cart abandonment cascade conversion funnel: email → SMS → WhatsApp
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_cascade_conversion AS
WITH cart_events AS (
  SELECT
    d.cart_id,
    m.geo_market,
    DATE_TRUNC('day', m.created_at)             AS abandon_date,
    MAX(CASE WHEN m.channel = 'email' AND m.sequence_step = 1 THEN 1 ELSE 0 END) AS step1_email_sent,
    MAX(CASE WHEN m.channel = 'sms'   AND m.sequence_step = 2 THEN 1 ELSE 0 END) AS step2_sms_sent,
    MAX(CASE WHEN m.channel IN ('whatsapp', 'telegram') AND m.sequence_step = 3 THEN 1 ELSE 0 END) AS step3_wa_sent,
    MAX(CASE WHEN d2.event_type = 'open' THEN 1 ELSE 0 END)             AS email_opened,
    MAX(CASE WHEN d2.event_type = 'click' THEN 1 ELSE 0 END)            AS email_clicked,
    MAX(CASE WHEN d2.event_type = 'order_completed' THEN 1 ELSE 0 END)  AS converted
  FROM messages m
  JOIN deliveries d ON d.cart_id = m.cart_id
  LEFT JOIN deliveries d2 ON d2.message_id = m.id
  WHERE m.cart_id IS NOT NULL
  GROUP BY 1, 2, 3
)
SELECT
  abandon_date,
  geo_market,
  COUNT(cart_id)                                 AS total_carts,
  SUM(step1_email_sent)                          AS step1_email_sent,
  SUM(email_opened)                              AS step1_opened,
  SUM(email_clicked)                             AS step1_clicked,
  SUM(step2_sms_sent)                            AS step2_sms_sent,
  SUM(step3_wa_sent)                             AS step3_wa_sent,
  SUM(converted)                                 AS recovered_orders,

  ROUND(100.0 * SUM(converted) / NULLIF(COUNT(cart_id), 0), 2) AS recovery_rate_pct,
  ROUND(100.0 * SUM(email_opened) / NULLIF(SUM(step1_email_sent), 0), 2) AS email_open_rate_pct,
  ROUND(100.0 * SUM(converted) / NULLIF(SUM(step1_email_sent), 0), 2) AS email_to_order_pct,
  ROUND(100.0 * SUM(converted) / NULLIF(SUM(step2_sms_sent), 0), 2)   AS sms_to_order_pct,
  ROUND(100.0 * SUM(converted) / NULLIF(SUM(step3_wa_sent), 0), 2)    AS wa_to_order_pct

FROM cart_events
GROUP BY 1, 2
ORDER BY 1 DESC;

COMMENT ON VIEW v_cascade_conversion IS
'Cart abandonment cascade funnel: email recovery rate, SMS uplift, WhatsApp uplift per geo_market. Use to A/B test cascade timing and sequence channel order.';

-- ─────────────────────────────────────────────────────────────────────────────
-- v_erid_compliance_status
-- Russia 38-FZ ERID compliance audit dashboard
-- Shows which campaigns have overdue impression reports (must report within 30 days)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_erid_compliance_status AS
SELECT
  e.campaign_id,
  e.campaign_name,
  e.advertiser_inn,
  e.advertiser_name,
  e.ord_operator,
  e.erid_token,
  e.status,
  e.channels,
  e.total_sent,
  e.impressions_reported,
  e.created_at                                   AS campaign_started,
  e.registered_at                                AS erid_registered,
  e.impressions_reported_at,
  e.report_deadline,

  -- Days until deadline (negative = overdue)
  EXTRACT(DAY FROM (e.report_deadline - NOW()))  AS days_until_deadline,

  -- Compliance status
  CASE
    WHEN e.status = 'reported'                    THEN 'COMPLIANT'
    WHEN e.erid_token IS NULL                     THEN 'MISSING_ERID'
    WHEN NOW() > e.report_deadline                THEN 'OVERDUE'
    WHEN NOW() > e.report_deadline - INTERVAL '7 days' THEN 'DUE_SOON'
    ELSE 'OK'
  END                                            AS compliance_status,

  -- Discrepancy check: sent vs reported
  (e.total_sent - COALESCE(e.impressions_reported, 0)) AS impression_discrepancy,

  -- Channel breakdown (from messages table)
  (SELECT COUNT(*) FROM messages m WHERE m.campaign_id = e.campaign_id AND m.channel = 'email') AS email_sent,
  (SELECT COUNT(*) FROM messages m WHERE m.campaign_id = e.campaign_id AND m.channel = 'sms')   AS sms_sent,
  (SELECT COUNT(*) FROM messages m WHERE m.campaign_id = e.campaign_id AND m.channel IN ('whatsapp', 'telegram')) AS messenger_sent

FROM erid_tokens e
ORDER BY
  CASE
    WHEN e.status != 'reported' AND NOW() > e.report_deadline THEN 0
    WHEN e.status != 'reported' AND NOW() > e.report_deadline - INTERVAL '7 days' THEN 1
    WHEN e.status = 'reported' THEN 3
    ELSE 2
  END,
  e.report_deadline;

COMMENT ON VIEW v_erid_compliance_status IS
'Russia 38-FZ ERID audit view. compliance_status=OVERDUE means impressions were not reported to ОРД within 30 days — administrative fine risk (₽100,000–500,000). Filter for compliance_status IN (''OVERDUE'',''MISSING_ERID'',''DUE_SOON'') for daily alerts.';

-- ─────────────────────────────────────────────────────────────────────────────
-- v_channel_performance_daily
-- Daily KPIs per channel: volume, cost efficiency, conversion
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_channel_performance_daily AS
SELECT
  DATE_TRUNC('day', m.sent_at)                   AS date,
  m.channel,
  m.geo_market,
  COUNT(m.id)                                    AS messages_sent,
  COUNT(CASE WHEN m.status = 'delivered' THEN 1 END) AS delivered,
  COUNT(CASE WHEN d.event_type = 'open' THEN 1 END)  AS opens,
  COUNT(CASE WHEN d.event_type = 'click' THEN 1 END) AS clicks,
  COUNT(CASE WHEN d.event_type = 'order_completed' THEN 1 END) AS conversions,
  COUNT(CASE WHEN d.event_type = 'unsubscribe' THEN 1 END) AS unsubscribes,

  ROUND(100.0 * COUNT(CASE WHEN d.event_type = 'open' THEN 1 END)
    / NULLIF(COUNT(CASE WHEN m.status = 'delivered' THEN 1 END), 0), 2) AS open_rate_pct,
  ROUND(100.0 * COUNT(CASE WHEN d.event_type = 'click' THEN 1 END)
    / NULLIF(COUNT(CASE WHEN m.status = 'delivered' THEN 1 END), 0), 2) AS ctr_pct,
  ROUND(100.0 * COUNT(CASE WHEN d.event_type = 'order_completed' THEN 1 END)
    / NULLIF(COUNT(m.id), 0), 4) AS conversion_rate_pct

FROM messages m
LEFT JOIN deliveries d ON d.message_id = m.id
WHERE m.sent_at >= NOW() - INTERVAL '90 days'
GROUP BY 1, 2, 3
ORDER BY 1 DESC, messages_sent DESC;

-- ─────────────────────────────────────────────────────────────────────────────
-- v_suppression_growth
-- List hygiene: suppression list growth rate and reasons
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_suppression_growth AS
SELECT
  DATE_TRUNC('week', s.suppressed_at)            AS week,
  s.reason,
  s.channel,
  s.geo_market,
  COUNT(*)                                       AS count,
  SUM(COUNT(*)) OVER (
    PARTITION BY s.reason, s.channel
    ORDER BY DATE_TRUNC('week', s.suppressed_at)
  )                                              AS cumulative_total
FROM suppressions s
GROUP BY 1, 2, 3, 4
ORDER BY 1 DESC, count DESC;

COMMENT ON VIEW v_suppression_growth IS
'Weekly suppression list growth by reason and channel. Rising hard_bounce rate = list hygiene issue. Rising unsubscribe rate = content/frequency relevance issue.';

-- ─────────────────────────────────────────────────────────────────────────────
-- v_sequence_completion_rates
-- Welcome / winback / cart sequence funnel
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_sequence_completion_rates AS
SELECT
  s.sequence_name,
  s.geo_market,
  COUNT(*)                                       AS total_started,
  COUNT(CASE WHEN s.status = 'completed' THEN 1 END) AS completed,
  COUNT(CASE WHEN s.status = 'active' THEN 1 END)    AS still_active,
  COUNT(CASE WHEN s.status = 'cancelled' THEN 1 END) AS cancelled,
  AVG(CASE WHEN s.status = 'completed'
    THEN EXTRACT(EPOCH FROM (s.completed_at - s.started_at)) / 86400
    ELSE NULL
  END)                                           AS avg_days_to_complete,
  ROUND(100.0 * COUNT(CASE WHEN s.status = 'completed' THEN 1 END)
    / NULLIF(COUNT(*), 0), 2)                    AS completion_rate_pct
FROM sequences s
GROUP BY 1, 2
ORDER BY total_started DESC;

-- ─────────────────────────────────────────────────────────────────────────────
-- v_contact_engagement_segments
-- RFM-style engagement buckets for personalization + suppression targeting
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW v_contact_engagement_segments AS
SELECT
  c.id,
  c.contact_id,
  c.email,
  c.geo_market,
  c.is_vip,
  c.total_orders,
  c.lifetime_value,
  c.last_open_at,
  c.last_purchase_at,

  -- Days since last open
  EXTRACT(DAY FROM NOW() - c.last_open_at)       AS days_since_open,

  -- Engagement segment
  CASE
    WHEN c.unsubscribed OR c.complaint            THEN 'suppressed'
    WHEN c.last_open_at >= NOW() - INTERVAL '30 days' THEN 'highly_engaged'
    WHEN c.last_open_at >= NOW() - INTERVAL '90 days' THEN 'engaged'
    WHEN c.last_open_at >= NOW() - INTERVAL '180 days' THEN 'at_risk'
    WHEN c.last_open_at < NOW() - INTERVAL '180 days'  THEN 'dormant'
    ELSE 'never_opened'
  END                                            AS engagement_segment,

  -- Purchase frequency
  CASE
    WHEN c.total_orders = 0                       THEN 'prospect'
    WHEN c.total_orders = 1                       THEN 'one_time'
    WHEN c.total_orders BETWEEN 2 AND 5           THEN 'repeat'
    ELSE 'loyal'
  END                                            AS purchase_segment,

  -- Recommended send frequency
  CASE
    WHEN c.unsubscribed OR c.complaint            THEN 'never'
    WHEN c.last_open_at >= NOW() - INTERVAL '30 days' THEN 'weekly'
    WHEN c.last_open_at >= NOW() - INTERVAL '90 days' THEN 'biweekly'
    WHEN c.last_open_at >= NOW() - INTERVAL '180 days' THEN 'monthly'
    ELSE 'winback_or_suppress'
  END                                            AS recommended_frequency

FROM contacts c
WHERE c.unsubscribed = FALSE
  AND c.bounced = FALSE;

COMMENT ON VIEW v_contact_engagement_segments IS
'RFM-style engagement buckets. Use engagement_segment for send-frequency targeting: never send to "dormant" without a win-back sequence first. Sending to dormant segments causes spam rate spikes (Gmail Feb 2024 0.1% limit).';
