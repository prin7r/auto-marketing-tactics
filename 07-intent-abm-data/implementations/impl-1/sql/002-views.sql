-- =============================================================================
-- Intent ABM Pipeline — Analytics Views
-- =============================================================================

-- =============================================================================
-- v_account_tier_funnel — ABM pipeline funnel: accounts by tier + cadence state
-- =============================================================================

CREATE OR REPLACE VIEW v_account_tier_funnel AS
SELECT
    a.tier,
    COUNT(*)                                                AS total_accounts,
    COUNT(c.id)                                            AS in_active_cadence,
    COUNT(CASE WHEN c.status = 'completed' THEN 1 END)    AS cadence_completed,
    COUNT(CASE WHEN c.opportunity_created THEN 1 END)      AS opportunities_created,
    ROUND(AVG(a.composite_score), 1)                       AS avg_composite_score,
    ROUND(AVG(a.icp_embedding_similarity) * 100, 1)       AS avg_icp_similarity_pct,
    COUNT(CASE WHEN a.pitch_generated_at IS NOT NULL THEN 1 END) AS pitches_ready,
    MIN(a.composite_score)                                 AS min_score,
    MAX(a.composite_score)                                 AS max_score
FROM accounts a
LEFT JOIN cadences c ON c.domain = a.domain
GROUP BY a.tier
ORDER BY
    CASE a.tier WHEN 'HOT' THEN 1 WHEN 'WARM' THEN 2 WHEN 'COLD' THEN 3 END;

-- =============================================================================
-- v_stalled_accounts — accounts in active cadence with no engagement > 7 days
-- =============================================================================

CREATE OR REPLACE VIEW v_stalled_accounts AS
SELECT
    a.domain,
    a.company_name,
    a.tier,
    a.composite_score,
    c.status              AS cadence_status,
    c.enrolled_at,
    c.email_sends,
    c.email_opens,
    c.email_replies,
    c.last_activity_at,
    EXTRACT(DAYS FROM NOW() - COALESCE(c.last_activity_at, c.enrolled_at))
                          AS days_stalled,
    c.outreach_prospect_id,
    c.linkedin_campaign_id
FROM accounts a
JOIN cadences c ON c.domain = a.domain
WHERE c.status = 'active'
  AND c.email_replies = 0
  AND c.meetings_booked = 0
  AND COALESCE(c.last_activity_at, c.enrolled_at) < NOW() - INTERVAL '7 days'
ORDER BY days_stalled DESC, a.composite_score DESC;

-- =============================================================================
-- v_dark_funnel_indicators — accounts showing intent but not in CRM or cadence
-- =============================================================================

CREATE OR REPLACE VIEW v_dark_funnel_indicators AS
SELECT
    a.domain,
    a.company_name,
    a.tier,
    a.composite_score,
    a.bombora_surge_score,
    a.sixsense_buying_stage,
    a.last_seen_at,
    COUNT(DISTINCT is2.id)          AS total_intent_signals,
    COUNT(DISTINCT e.id)            AS total_engagements,
    MAX(is2.recorded_at)            AS latest_signal_at,
    BOOL_OR(a.hubspot_company_id IS NOT NULL)   AS in_hubspot,
    BOOL_OR(c.id IS NOT NULL AND c.status = 'active') AS in_active_cadence,
    -- Dark funnel definition: showing intent but not yet touched by sales
    CASE
        WHEN a.hubspot_company_id IS NULL AND c.id IS NULL THEN 'blind_spot'
        WHEN a.hubspot_company_id IS NOT NULL AND c.id IS NULL THEN 'crm_only_no_cadence'
        WHEN a.hubspot_company_id IS NULL AND c.id IS NOT NULL THEN 'cadence_not_in_crm'
        ELSE 'tracked'
    END                             AS funnel_coverage
FROM accounts a
LEFT JOIN intent_signals is2 ON is2.domain = a.domain
    AND is2.recorded_at >= NOW() - INTERVAL '30 days'
LEFT JOIN engagements e ON e.domain = a.domain
    AND e.created_at >= NOW() - INTERVAL '30 days'
LEFT JOIN cadences c ON c.domain = a.domain
WHERE a.tier IN ('HOT', 'WARM')
  AND (a.bombora_surge_score >= 40 OR a.sixsense_buying_stage IN ('Consideration', 'Decision', 'Purchase'))
GROUP BY a.domain, a.company_name, a.tier, a.composite_score,
         a.bombora_surge_score, a.sixsense_buying_stage, a.last_seen_at,
         a.hubspot_company_id, c.id, c.status
ORDER BY a.composite_score DESC;

-- =============================================================================
-- v_intent_surge_trends — Bombora topic surge trends over time (30-day window)
-- =============================================================================

CREATE OR REPLACE VIEW v_intent_surge_trends AS
WITH daily_topics AS (
    SELECT
        date_trunc('day', recorded_at)  AS signal_date,
        signal_source,
        jsonb_array_elements_text(topics) AS topic,
        AVG(surge_score)                AS avg_surge_score,
        COUNT(DISTINCT domain)          AS account_count
    FROM intent_signals
    WHERE recorded_at >= NOW() - INTERVAL '30 days'
      AND topics != '[]'::jsonb
      AND topics IS NOT NULL
    GROUP BY 1, 2, 3
)
SELECT
    signal_date,
    signal_source,
    topic,
    ROUND(avg_surge_score::NUMERIC, 1) AS avg_surge_score,
    account_count,
    -- 7-day rolling account count
    SUM(account_count) OVER (
        PARTITION BY topic, signal_source
        ORDER BY signal_date
        ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
    ) AS rolling_7d_accounts
FROM daily_topics
ORDER BY signal_date DESC, account_count DESC;

-- =============================================================================
-- v_cadence_performance — per-cadence email + engagement metrics
-- =============================================================================

CREATE OR REPLACE VIEW v_cadence_performance AS
SELECT
    c.domain,
    c.company_name,
    c.tier,
    c.composite_score,
    c.status,
    c.enrolled_at,
    c.email_sends,
    c.email_opens,
    c.email_replies,
    c.meetings_booked,
    c.opportunity_created,
    ROUND(
        CASE WHEN c.email_sends > 0
             THEN c.email_opens::NUMERIC / c.email_sends * 100
             ELSE 0 END, 1
    )                                   AS open_rate_pct,
    ROUND(
        CASE WHEN c.email_opens > 0
             THEN c.email_replies::NUMERIC / c.email_opens * 100
             ELSE 0 END, 1
    )                                   AS reply_to_open_rate_pct,
    c.sendoso_eligible,
    c.sendoso_send_id IS NOT NULL       AS sendoso_triggered,
    c.linkedin_campaign_id IS NOT NULL  AS linkedin_ads_active,
    EXTRACT(DAYS FROM NOW() - c.enrolled_at) AS days_in_cadence
FROM cadences c
ORDER BY c.composite_score DESC, c.enrolled_at DESC;

-- =============================================================================
-- v_pipeline_attribution — trace intent signal → opportunity (attribution model)
-- =============================================================================

CREATE OR REPLACE VIEW v_pipeline_attribution AS
SELECT
    a.domain,
    a.company_name,
    a.tier,
    a.composite_score,
    -- First intent signal
    MIN(is2.recorded_at)                        AS first_intent_signal_at,
    -- First cadence enrollment
    MIN(c.enrolled_at)                          AS first_cadence_at,
    -- First engagement after cadence
    MIN(e.created_at)                           AS first_engagement_at,
    -- Opportunity created?
    BOOL_OR(c.opportunity_created)              AS opportunity_created,
    -- Time to opportunity from first intent
    CASE WHEN BOOL_OR(c.opportunity_created) THEN
        EXTRACT(DAYS FROM MIN(c.completed_at) - MIN(is2.recorded_at))
    END                                         AS days_signal_to_opportunity,
    -- Channel attribution
    JSONB_AGG(DISTINCT e.event_type)            AS engagement_types_touched,
    COUNT(DISTINCT e.id)                        AS total_engagement_events,
    SUM(c.email_sends)                          AS total_email_sends,
    SUM(c.email_replies)                        AS total_email_replies,
    SUM(c.meetings_booked)                      AS total_meetings_booked
FROM accounts a
LEFT JOIN intent_signals is2 ON is2.domain = a.domain
LEFT JOIN cadences c ON c.domain = a.domain
LEFT JOIN engagements e ON e.domain = a.domain
GROUP BY a.domain, a.company_name, a.tier, a.composite_score
HAVING BOOL_OR(c.id IS NOT NULL)  -- only accounts that entered cadence
ORDER BY BOOL_OR(c.opportunity_created) DESC, a.composite_score DESC;

-- =============================================================================
-- v_website_visit_summary — de-anonymized website visits by company (Workflow 2)
-- =============================================================================

CREATE OR REPLACE VIEW v_website_visit_summary AS
SELECT
    e.domain,
    a.company_name,
    a.tier,
    a.industry,
    a.employee_count,
    COUNT(DISTINCT date_trunc('day', e.created_at))   AS visit_days,
    COUNT(*)                                          AS total_visits,
    MAX(e.created_at)                                 AS last_visit_at,
    MIN(e.created_at)                                 AS first_visit_at,
    ARRAY_AGG(DISTINCT e.source_medium)               AS sources
FROM engagements e
LEFT JOIN accounts a ON a.domain = e.domain
WHERE e.event_type = 'website_visit'
  AND e.created_at >= NOW() - INTERVAL '30 days'
GROUP BY e.domain, a.company_name, a.tier, a.industry, a.employee_count
ORDER BY last_visit_at DESC;
