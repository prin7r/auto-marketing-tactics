-- ============================================================
-- SEO Dual-Stack RU+Global — Analytical Views
-- 002-views.sql
-- PostgreSQL 16
-- ============================================================

-- ── v_content_decay ───────────────────────────────────────────────────────────
-- Pages that have declining rankings + low CTR — candidates for refresh
-- Logic: rank dropped ≥3 positions AND impressions still >0 (page is indexed)
--        OR page not crawled in 180 days

CREATE OR REPLACE VIEW v_content_decay AS
SELECT
    p.id                            AS page_id,
    p.url,
    p.title,
    p.language,
    p.market,
    p.word_count,
    p.updated_at                    AS page_last_updated,
    r.keyword                       AS top_keyword,
    r.last_position                 AS current_position,
    r.last_clicks                   AS daily_clicks,
    r.last_impressions              AS daily_impressions,
    CASE
        WHEN r.best_position IS NOT NULL AND r.last_position IS NOT NULL
        THEN r.last_position - r.best_position
        ELSE NULL
    END                             AS position_drop_from_best,
    CASE
        WHEN r.last_impressions > 100 AND r.last_clicks::float / r.last_impressions < 0.02
        THEN TRUE ELSE FALSE
    END                             AS low_ctr_flag,
    CASE
        WHEN p.updated_at < NOW() - INTERVAL '180 days' THEN TRUE ELSE FALSE
    END                             AS stale_content_flag,
    CASE
        WHEN (r.last_position - r.best_position) > 5
          OR (r.last_impressions > 100 AND r.last_clicks::float / r.last_impressions < 0.02)
          OR p.updated_at < NOW() - INTERVAL '180 days'
        THEN TRUE ELSE FALSE
    END                             AS refresh_recommended
FROM pages p
LEFT JOIN LATERAL (
    SELECT *
    FROM rankings r2
    WHERE r2.page_url = p.url
    ORDER BY r2.last_impressions DESC
    LIMIT 1
) r ON TRUE
WHERE p.status = 'indexed'
ORDER BY position_drop_from_best DESC NULLS LAST, p.updated_at ASC;

-- ── v_broken_links ────────────────────────────────────────────────────────────
-- Active 4xx/5xx audit issues with days since discovery and issue age tier

CREATE OR REPLACE VIEW v_broken_links AS
SELECT
    ai.id               AS issue_id,
    ai.url,
    ai.issue_type,
    ai.severity,
    ai.status_code,
    ai.ticket_id,
    ai.ticket_url,
    ai.created_at,
    NOW() - ai.created_at                               AS age,
    EXTRACT(DAY FROM NOW() - ai.created_at)::INT        AS days_open,
    CASE
        WHEN EXTRACT(DAY FROM NOW() - ai.created_at) <= 7  THEN 'new'
        WHEN EXTRACT(DAY FROM NOW() - ai.created_at) <= 30 THEN 'aging'
        ELSE 'stale'
    END                                                 AS age_tier,
    p.title                                             AS page_title,
    p.market,
    p.language
FROM audit_issues ai
LEFT JOIN pages p ON p.url = ai.url
WHERE ai.resolved_at IS NULL
  AND ai.issue_type IN ('4xx_not_found','5xx_server_error','broken_canonical','redirect')
ORDER BY
    CASE ai.severity
        WHEN 'critical' THEN 1
        WHEN 'high'     THEN 2
        WHEN 'medium'   THEN 3
        WHEN 'low'      THEN 4
        ELSE 5
    END,
    ai.created_at ASC;

-- ── v_keyword_opportunities ───────────────────────────────────────────────────
-- Keywords in positions 4-20 with high volume — quick-win optimization candidates

CREATE OR REPLACE VIEW v_keyword_opportunities AS
SELECT
    r.keyword,
    r.market,
    r.source,
    r.last_position,
    r.last_clicks,
    r.last_impressions,
    r.page_url,
    p.title          AS page_title,
    p.language,
    k.search_volume,
    k.keyword_difficulty,
    k.intent,
    k.cluster_id,
    k.status         AS keyword_status,
    -- Opportunity score: high impressions + position 4-20 + manageable KD
    ROUND(
        COALESCE(r.last_impressions, 0)::numeric / 10
        * GREATEST(0, (20 - COALESCE(r.last_position, 20)))
        * CASE WHEN COALESCE(k.keyword_difficulty, 50) < 40 THEN 1.5 ELSE 1.0 END
    , 2)             AS opportunity_score,
    CASE
        WHEN r.last_position BETWEEN 4 AND 10 THEN 'top_10_push'
        WHEN r.last_position BETWEEN 11 AND 20 THEN 'page_1_potential'
        WHEN r.last_position BETWEEN 21 AND 50 THEN 'page_2_work'
        ELSE 'low_priority'
    END              AS opportunity_type
FROM rankings r
LEFT JOIN keywords k ON k.keyword = r.keyword AND k.market = r.market
LEFT JOIN pages p ON p.url = r.page_url
WHERE r.last_position BETWEEN 4 AND 50
  AND r.last_impressions > 50
ORDER BY opportunity_score DESC;

-- ── v_rank_trend_7d ───────────────────────────────────────────────────────────
-- Rankings checked in last 7 days with movement indicator

CREATE OR REPLACE VIEW v_rank_trend_7d AS
SELECT
    r.keyword,
    r.market,
    r.source,
    r.last_position                                     AS position_today,
    r.best_position,
    r.last_clicks,
    r.last_impressions,
    r.page_url,
    r.last_checked,
    CASE
        WHEN r.last_position <= 3  THEN 'top_3'
        WHEN r.last_position <= 10 THEN 'top_10'
        WHEN r.last_position <= 20 THEN 'page_1'
        WHEN r.last_position <= 50 THEN 'page_2_5'
        ELSE 'beyond_50'
    END                                                 AS rank_tier
FROM rankings r
WHERE r.last_checked > NOW() - INTERVAL '7 days'
ORDER BY r.last_impressions DESC NULLS LAST;

-- ── v_content_brief_pipeline ─────────────────────────────────────────────────
-- Content brief funnel status overview

CREATE OR REPLACE VIEW v_content_brief_pipeline AS
SELECT
    cb.id,
    cb.keyword,
    cb.market,
    cb.language,
    cb.status,
    cb.textru_uniqueness,
    cb.surfer_url,
    cb.notion_page_id,
    cb.created_at,
    cb.updated_at,
    p.url                   AS published_url,
    p.title                 AS published_title,
    (cb.brief_json->>'word_count_target')::int  AS word_count_target,
    cb.brief_json->>'search_intent'             AS search_intent
FROM content_briefs cb
LEFT JOIN pages p ON p.id = cb.published_page_id
ORDER BY cb.updated_at DESC;

-- ── v_audit_log ───────────────────────────────────────────────────────────────
-- Pipeline health summary — last 30 days

CREATE OR REPLACE VIEW v_audit_log AS
SELECT
    pipeline,
    DATE(run_at)            AS run_date,
    COUNT(*)                AS total_runs,
    SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)  AS success,
    SUM(CASE WHEN status = 'failed'    THEN 1 ELSE 0 END)  AS failures,
    ROUND(AVG(duration_ms) / 1000.0, 1)                    AS avg_duration_sec,
    MAX(run_at)             AS last_run_at
FROM audit_log
WHERE run_at > NOW() - INTERVAL '30 days'
GROUP BY pipeline, DATE(run_at)
ORDER BY run_date DESC, pipeline;
