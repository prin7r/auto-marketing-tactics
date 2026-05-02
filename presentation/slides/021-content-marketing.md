---
title: "Content Marketing — AI Prompt Chain + Distribution Pipeline"
subtitle: "3-step prompt: topic-extractor → outline → full draft. Redis cache. ФЗ-149 retention."
kicker: 021 / 029
---

## Prompt Chain (3 Steps)

Step 1 — **Topic Extractor**: reads research brief (title, target audience, goals) → outputs 5 article angles ranked by search volume. Source: `12-content-marketing/implementations/impl-2/src/prompts/topic-extractor.ts`

Step 2 — **Outline Generator**: takes ranked angles → outputs H1/H2/H3 structure with estimated word counts per section. Source: `12-content-marketing/implementations/impl-2/src/prompts/outline-generator.ts`

Step 3 — **Full Draft**: takes outline → first draft in brand voice. Claude Sonnet 4.6 (no GPT-4/3.5). Source: `12-content-marketing/implementations/impl-2/src/workers/draft-worker.ts`

## Redis Cache

Cache key: `SHA-256(topic + angle + lang)` → serialized draft. TTL = 7 days. Invalidation: manual flush via CLI. Source: `12-content-marketing/implementations/impl-2/src/lib/content-cache.ts`

## Compliance & Quality

**ФЗ-149 retention** — publication_archive table in PostgreSQL: 1-year retention for all published articles (PG_PARTMAN monthly partitions). Source: `12-content-marketing/implementations/impl-2/migrations/003_publications.sql`

**Text.ru uniqueness check** — threshold 85%. Drafts below threshold → rewrite pass. Source: `12-content-marketing/implementations/impl-2/src/workers/uniqueness-check.worker.ts`

## Distribution + Repurposing

**CMS targets**: Ghost (blog), Contentful (structured content), Strapi (headless). Source: `12-content-marketing/implementations/impl-2/src/workers/distribution-worker.ts`

**Repurposer** — Claude Sonnet 4.6 transforms full draft into: Twitter thread (5 tweets), LinkedIn article (edited), Telegram post. Trigger: manual or schedule. Source: `12-content-marketing/implementations/impl-2/src/services/repurposer.service.ts`
