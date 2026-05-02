-- ============================================================
-- Migration 002 — Analytics views
-- ============================================================

-- ─── v_content_pipeline — full pipeline status per draft ─────────────────────
CREATE OR REPLACE VIEW v_content_pipeline AS
SELECT
    b.id             AS brief_id,
    b.keyword,
    b.intent,
    b.status         AS brief_status,
    d.id             AS draft_id,
    d.title,
    d.status         AS draft_status,
    r.id             AS review_id,
    r.status         AS review_status,
    r.uniqueness_score,
    p.id             AS publication_id,
    p.target         AS publish_target,
    p.status         AS publish_status,
    p.published_url,
    p.published_at,
    rp.id            AS repurpose_id,
    rp.status        AS repurpose_status,
    b.created_at     AS pipeline_started_at,
    EXTRACT(EPOCH FROM (COALESCE(p.published_at, NOW()) - b.created_at)) / 3600
                     AS hours_to_publish
FROM briefs b
LEFT JOIN drafts       d  ON d.brief_id = b.id
LEFT JOIN reviews      r  ON r.draft_id = d.id
LEFT JOIN publications p  ON p.draft_id = d.id
LEFT JOIN repurposes   rp ON rp.publication_id = p.id;

-- ─── v_ai_cost_daily — daily AI spend by model ───────────────────────────────
CREATE OR REPLACE VIEW v_ai_cost_daily AS
SELECT
    DATE_TRUNC('day', created_at)::DATE AS day,
    model,
    COUNT(*)                            AS calls,
    SUM(tokens_in)                      AS total_tokens_in,
    SUM(tokens_out)                     AS total_tokens_out,
    SUM(cost_usd_cents) / 100           AS cost_usd,
    SUM(cost_usd_cents)                 AS cost_usd_cents
FROM ai_cost_log
GROUP BY 1, 2
ORDER BY 1 DESC, 2;

-- ─── v_publication_engagement — publications with repurpose variant counts ────
CREATE OR REPLACE VIEW v_publication_engagement AS
SELECT
    p.id              AS publication_id,
    p.target,
    p.published_url,
    p.published_at,
    d.title,
    b.keyword,
    b.intent,
    p.tags,
    rp.id             AS repurpose_id,
    rp.status         AS repurpose_status,
    rp.platforms,
    -- Count of generated platform variants
    CASE
        WHEN rp.variants IS NOT NULL
        THEN jsonb_array_length(to_jsonb(jsonb_object_keys(rp.variants)))
        ELSE 0
    END               AS variant_count,
    -- ФЗ-149: days remaining before archive deletion is allowed
    GREATEST(0,
        EXTRACT(DAY FROM (pa.retain_until - NOW()))
    )::INT            AS retention_days_remaining
FROM publications p
JOIN drafts      d  ON d.id = p.draft_id
JOIN briefs      b  ON b.id = d.brief_id
LEFT JOIN repurposes       rp ON rp.publication_id = p.id
LEFT JOIN publication_archive pa ON pa.publication_id = p.id
WHERE p.status = 'published'
ORDER BY p.published_at DESC NULLS LAST;
