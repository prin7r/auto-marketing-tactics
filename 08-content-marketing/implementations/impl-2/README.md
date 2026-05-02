# Implementation 2 — Hybrid V3×V4 Headless CMS × AI Content Factory

**Architecture:** Hybrid V3 (Headless CMS B2B Engine) × V4 (AI Content Factory)  
**Stack:** TypeScript + Fastify + PostgreSQL + Redis + BullMQ + Claude Sonnet 4.6  
**CMS options:** Ghost (primary, self-hosted free) · Strapi v5 · Contentful  
**SEO:** SurferSEO Content Editor API ($89/mo, 2026)  
**Uniqueness:** Text.ru (990₽/mo, 2026) — ФЗ-149 compliant  
**NO n8n** — all orchestration via BullMQ workers in TypeScript

---

## What this implementation does

Six-stage async pipeline via BullMQ queues:

```
POST /briefs  →  [brief-generator worker]  →  SurferSEO + Claude Sonnet 4.6 brief
POST /drafts  →  [draft-generator worker]  →  3-step prompt chain (outline → sections → assembly), cached in Redis
POST /review  →  [uniqueness-checker]      →  Text.ru async check → human approval gate
POST /publish →  [publisher worker]        →  Ghost / Strapi / Contentful + ФЗ-149 archive
POST /repurpose → [repurposer worker]      →  Claude Sonnet 4.6 → Twitter thread + LinkedIn + Telegram
```

---

## Pipeline flow

```
keyword
  → POST /briefs   → brief_id (202 Accepted)
  → GET  /briefs/:id (poll until status=generated)
  → POST /drafts   { briefId }  → draft_id (202)
  → GET  /drafts/:id (poll until status=generated)
  → POST /review   { draftId }  → review_id (202)
  → POST /review/:id/approve { approvedBy }
  → POST /publish  { reviewId, target: "ghost" }  → publication_id (202)
  → POST /repurpose { publicationId }  → repurpose_id (202)
  → GET  /repurpose/:id  →  { twitter_thread: [...], linkedin: "...", telegram: "..." }
```

---

## Quick start

```bash
cp .env.example .env
# Fill ANTHROPIC_API_KEY at minimum; GHOST_ADMIN_KEY after Ghost boots

docker compose up -d

# Check health
curl http://localhost:3100/health

# Start pipeline
curl -X POST http://localhost:3100/briefs \
  -H "Content-Type: application/json" \
  -d '{"keyword":"content marketing strategy 2026","intent":"TOFU","wordCountTarget":2000}'
```

---

## 2026 Pricing

| Component | Cost | Notes |
|-----------|------|-------|
| Claude Sonnet 4.6 | $3/$15 per M tokens in/out | primary generation model |
| Claude Haiku 4.5 | $0.80/$4 per M tokens | classification (reserved) |
| Claude Opus 4.7 | $15/$75 per M tokens | strategic passes (reserved) |
| Ghost self-hosted | **free** | Docker image, SQLite or PG |
| SurferSEO Essential | $89/mo | Content Editor API included |
| Text.ru | 990₽/mo | API uniqueness checks |
| Grammarly Enterprise | optional | not required for core flow |
| Hetzner CX31 (4 vCPU, 8GB) | ~$14/mo | recommended VPS |
| **Estimated total** | **$110–$200/mo** | at 60 articles/month |

---

## ФЗ-149 — Федеральный закон «Об информации»

Статья 10 ФЗ-149 требует сохранять информацию об информационных услугах.

**How this implementation complies:**

1. `publication_archive` table stores full content copy, publish target, timestamp, and `retain_until = published_at + 180 days` (configurable via `PUBLICATION_LOG_RETENTION_DAYS`).
2. The `publisher.worker.ts` always inserts into `publication_archive` on every successful publish — no exceptions.
3. `v_publication_engagement` view surfaces `retention_days_remaining` per publication for operational monitoring.
4. Default retention is 180 days (6 months) minimum; set `PUBLICATION_LOG_RETENTION_DAYS=365` for 1-year retention.
5. Text.ru uniqueness checks (for Russian-market deployments) validate content before publication — supports claims of original authorship.

---

## Trade-offs vs impl-1 (n8n)

| Dimension | impl-1 (n8n) | impl-2 (TypeScript/BullMQ) |
|-----------|-------------|---------------------------|
| Orchestration | n8n visual workflows | BullMQ queues in TypeScript |
| Type safety | None (JSON nodes) | Full TypeScript strict |
| Debugging | n8n execution log | Pino structured logs + queue dashboard |
| Retry/backoff | n8n built-in | BullMQ exponential backoff |
| Redis caching | Not present | Redis cache for prompt chain (7-day TTL) |
| Test coverage | No unit tests | vitest unit tests for prompts + clients |
| CMS options | Ghost only | Ghost + Strapi v5 + Contentful |
| Setup complexity | Low (UI import) | Medium (npm + docker compose) |
| Vendor lock-in | n8n (GPL/EE) | None — all OSS |
| Scalability | Limited by n8n concurrency | BullMQ workers scale horizontally |

**When to choose impl-2:** Engineering team present; need type safety; multiple CMS targets; horizontal scaling; no n8n license cost.

---

## Development

```bash
npm install
npm run dev           # tsx watch — hot reload
npm test              # vitest unit tests
npm run build         # tsc compile to dist/
```

---

## Architecture notes

- **Prompt chain caching:** each step (outline, per-section, assembly) cached in Redis by `draftId`. Re-running a failed job resumes from the last successful step rather than restarting.
- **ФЗ-149 archive:** inserted synchronously in `publisher.worker` before the queue job completes — never skipped.
- **Model policy:** `claude-sonnet-4-6` for all generation; `claude-haiku-4-5-20251001` available for classification; `claude-opus-4-7` reserved for strategic passes. `max_tokens` and `temperature` are never passed.
- **Ghost JWT:** standard HS256 signing with the hex secret from `GHOST_ADMIN_KEY`, `kid` set to the key ID, 5-minute expiry.
