-- Intent/ABM Data Pipeline — Analytics Views v1
-- Requires 001_schema.sql

-- ─── v_hot_accounts ──────────────────────────────────────────────────────────
-- HOT-tier accounts with latest ICP score + intent signal summary.
-- Use for SDR priority queue and Slack daily digest.

CREATE OR REPLACE VIEW v_hot_accounts AS
WITH latest_scores AS (
    SELECT DISTINCT ON (account_id)
        account_id, score, tier, breakdown, rationale, scored_at
    FROM icp_scores
    ORDER BY account_id, scored_at DESC
),
intent_summary AS (
    SELECT
        account_id,
        MAX(surge_score) AS max_surge_score,
        COUNT(DISTINCT topic_id) AS matched_topic_count,
        array_agg(DISTINCT topic_name ORDER BY topic_name) FILTER (WHERE surge_score >= 60) AS hot_topics,
        MAX(detected_at) AS latest_intent_at
    FROM intent_scores
    WHERE detected_at >= NOW() - INTERVAL '30 days'
    GROUP BY account_id
),
contact_coverage AS (
    SELECT
        account_id,
        COUNT(*) FILTER (WHERE do_not_contact = FALSE) AS reachable_contacts,
        array_agg(DISTINCT seniority ORDER BY seniority) FILTER (WHERE do_not_contact = FALSE) AS seniorities
    FROM people
    GROUP BY account_id
)
SELECT
    a.id AS account_id,
    a.domain,
    a.name,
    a.country,
    a.industry,
    a.employee_count,
    a.technologies,
    s.score AS icp_score,
    s.breakdown AS score_breakdown,
    s.rationale,
    s.scored_at,
    i.max_surge_score AS bombora_max_surge,
    i.matched_topic_count,
    i.hot_topics,
    i.latest_intent_at,
    sd.buying_stage AS sixsense_stage,
    sd.is_6qa,
    c.reachable_contacts,
    c.seniorities AS contact_seniorities
FROM accounts a
INNER JOIN latest_scores s ON s.account_id = a.id
LEFT JOIN intent_summary i ON i.account_id = a.id
LEFT JOIN sixsense_account_data sd ON sd.account_id = a.id
LEFT JOIN contact_coverage c ON c.account_id = a.id
WHERE s.tier = 'HOT'
  AND a.opt_out_at IS NULL
ORDER BY s.score DESC, i.max_surge_score DESC NULLS LAST;

-- ─── v_contact_coverage ──────────────────────────────────────────────────────
-- Contact coverage metrics per account tier — shows where SDR gaps exist.

CREATE OR REPLACE VIEW v_contact_coverage AS
WITH latest_scores AS (
    SELECT DISTINCT ON (account_id) account_id, tier
    FROM icp_scores ORDER BY account_id, scored_at DESC
)
SELECT
    a.domain,
    a.name,
    s.tier,
    COUNT(p.id) FILTER (WHERE p.do_not_contact = FALSE) AS reachable_contacts,
    COUNT(p.id) FILTER (WHERE p.do_not_contact = FALSE AND p.email IS NOT NULL) AS contacts_with_email,
    COUNT(p.id) FILTER (WHERE p.do_not_contact = FALSE AND p.phone IS NOT NULL) AS contacts_with_phone,
    COUNT(p.id) FILTER (WHERE p.do_not_contact = FALSE AND p.seniority IN ('c_suite', 'vp', 'director')) AS senior_contacts,
    CASE
        WHEN COUNT(p.id) FILTER (WHERE p.do_not_contact = FALSE) = 0 THEN 'no_coverage'
        WHEN COUNT(p.id) FILTER (WHERE p.do_not_contact = FALSE AND p.seniority IN ('c_suite', 'vp', 'director')) > 0 THEN 'strong'
        ELSE 'weak'
    END AS coverage_strength,
    MAX(p.enriched_at) AS last_contact_enriched_at
FROM accounts a
LEFT JOIN latest_scores s ON s.account_id = a.id
LEFT JOIN people p ON p.account_id = a.id
WHERE a.opt_out_at IS NULL
GROUP BY a.id, a.domain, a.name, s.tier
ORDER BY
    CASE s.tier WHEN 'HOT' THEN 1 WHEN 'WARM' THEN 2 ELSE 3 END,
    reachable_contacts ASC; -- surface worst coverage first per tier

-- ─── v_intent_topic_heatmap ──────────────────────────────────────────────────
-- Topic-level heatmap: which topics have most surging accounts across last 30 days.
-- Use for weekly content/campaign alignment meetings.

CREATE OR REPLACE VIEW v_intent_topic_heatmap AS
SELECT
    it.topic_id,
    it.topic_name,
    it.source AS data_source,
    v.velocity_7d,
    v.velocity_30d,
    v.trend,
    COUNT(DISTINCT is_.account_id) AS accounts_surging,
    COUNT(DISTINCT is_.account_id) FILTER (
        WHERE s.tier = 'HOT'
    ) AS hot_accounts_surging,
    COUNT(DISTINCT is_.account_id) FILTER (
        WHERE s.tier = 'WARM'
    ) AS warm_accounts_surging,
    ROUND(AVG(is_.surge_score), 1) AS avg_surge_score,
    MAX(is_.surge_score) AS peak_surge_score,
    MAX(is_.detected_at) AS latest_signal_at
FROM intent_topics it
LEFT JOIN intent_scores is_ ON is_.topic_id = it.topic_id
    AND is_.detected_at >= NOW() - INTERVAL '30 days'
LEFT JOIN intent_topic_velocity v ON v.topic_id = it.topic_id
LEFT JOIN LATERAL (
    SELECT DISTINCT ON (account_id) tier
    FROM icp_scores
    WHERE account_id = is_.account_id
    ORDER BY account_id, scored_at DESC
) s ON true
GROUP BY it.topic_id, it.topic_name, it.source, v.velocity_7d, v.velocity_30d, v.trend
ORDER BY accounts_surging DESC, v.velocity_7d DESC NULLS LAST;

-- ─── v_enrichment_coverage ───────────────────────────────────────────────────
-- Shows which accounts have been enriched by which sources and when.

CREATE OR REPLACE VIEW v_enrichment_coverage AS
SELECT
    a.domain,
    a.name,
    a.tier,
    MAX(el.enriched_at) FILTER (WHERE el.source = 'cognism' AND el.status = 'success') AS cognism_enriched_at,
    MAX(el.enriched_at) FILTER (WHERE el.source = 'apollo' AND el.status = 'success') AS apollo_enriched_at,
    MAX(el.enriched_at) FILTER (WHERE el.source = 'bombora' AND el.status = 'success') AS bombora_enriched_at,
    MAX(el.enriched_at) FILTER (WHERE el.source = '6sense' AND el.status = 'success') AS sixsense_enriched_at,
    CASE
        WHEN MAX(el.enriched_at) FILTER (WHERE el.source = 'cognism' AND el.status = 'success') IS NULL THEN TRUE
        ELSE FALSE
    END AS needs_cognism_enrichment
FROM accounts a
LEFT JOIN enrichment_log el ON el.domain = a.domain
WHERE a.opt_out_at IS NULL
GROUP BY a.id, a.domain, a.name, a.tier
ORDER BY
    CASE a.tier WHEN 'HOT' THEN 1 WHEN 'WARM' THEN 2 ELSE 3 END,
    cognism_enriched_at ASC NULLS FIRST;
