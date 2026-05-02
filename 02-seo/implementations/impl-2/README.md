# SEO impl-2 — Dual-Stack RU+Global (Native TypeScript Microservice)

**Blueprint:** V2 — Dual-Stack RU+Global  
**Stack:** TypeScript + Fastify v5 + PostgreSQL 16 + Redis 7 + BullMQ v5  
**APIs:** Ahrefs API v3 · GSC googleapis v148 · Яндекс.Вебмастер v4 · Rush Analytics · Text.ru · SurferSEO

---

## impl-1 vs impl-2 Trade-offs

| Dimension | impl-1 (n8n) | impl-2 (native TS) |
|-----------|-------------|---------------------|
| Operational complexity | Low — n8n GUI, visual workflows | Medium — Docker Compose, 5 services |
| Observability | n8n execution history (limited) | pino structured logs + BullMQ dashboard |
| Debuggability | Hard to step through JS nodes | Full TypeScript stack traces + Vitest tests |
| Customization | Constrained by n8n node API | Unlimited — first-class code |
| Rate-limiting | Manual, per-node | Bottleneck per client + p-limit per crawler |
| Test coverage | None (workflow JSON) | Vitest unit tests for all clients + workers |
| Deploy size | ~800 MB (n8n image) | ~120 MB (node:22-alpine) |
| Cold start | ~15s (n8n boot) | <3s |
| Horizontal scale | Difficult (stateful n8n) | Native — add worker replicas in Compose |
| DB views / analytics | Manual SQL in n8n code nodes | Typed migrations + analytical views |

**Pick impl-2 when:** you need predictable rate-limiting, test coverage, or plan to embed SEO logic into a larger TypeScript monorepo. Pick impl-1 when you need a no-code-friendly UI and a single operator.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│  Fastify HTTP API  (src/index.ts)                                    │
│  POST /audit/crawl   POST /keywords/research   GET /keywords/:id     │
│  POST /content/optimize   GET /rankings/daily  GET /health           │
└───────────┬──────────────────────────────────────────────────────────┘
            │ BullMQ Queues (Redis)
            ▼
┌───────────────────────────────────────────────────────────────────────┐
│  Workers                                                              │
│  crawler.worker   — axios+cheerio, robots.txt, 5 RPS/host            │
│  gsc-sync.worker  — GSC searchanalytics daily @ 08:00 UTC            │
│  yawebmaster-sync — Яндекс.Вебмастер queries + index @ 08:30 UTC     │
│  rank-tracker     — Rush Analytics keyword positions @ 09:00 UTC     │
└───────────┬───────────────────────────────────────────────────────────┘
            │
            ▼
┌───────────────────────────────────────────────────────────────────────┐
│  PostgreSQL 16                                                        │
│  Tables: crawl_jobs, audit_issues, keywords, rankings_gsc,           │
│          rankings_yandex, rankings_rush, content_briefs              │
│  Views:  v_rankings_weekly, v_top_opportunities,                     │
│          v_dual_stack_comparison, v_yandex_rankings_weekly           │
└───────────────────────────────────────────────────────────────────────┘
```

---

## Quick Start

```bash
cp .env.example .env
# Fill all values — see .env.example for required keys

docker compose up -d
# Migrations run automatically on postgres init

# API is available at http://localhost:3000
curl http://localhost:3000/health
```

### Manual migration (non-Docker)

```bash
npm run migrate
```

---

## API Reference

### POST /audit/crawl

Enqueue a technical SEO crawl.

```json
{
  "url": "https://example.com",
  "max_pages": 500
}
```

Returns `{ job_id, status: "queued" }`. Poll `GET /audit/crawl/:jobId` for status.

### POST /keywords/research

Ahrefs + Rush merged keyword research.

```json
{
  "keywords": ["seo audit", "keyword research tool"],
  "country": "us",
  "include_rush": true
}
```

≤20 keywords: synchronous response. >20: returns `job_id`.

### GET /keywords/:id

Fetch stored keyword data by keyword string (URL-encoded).

### POST /content/optimize

SurferSEO brief + optional Text.ru uniqueness check.

```json
{
  "keyword": "content marketing strategy",
  "locale": "en-US",
  "content": "Optional existing content to score...",
  "check_uniqueness": false
}
```

### GET /rankings/daily

Merged GSC + Яндекс.Вебмастер positions.

```
GET /rankings/daily?date=2026-04-17&limit=100&min_impressions=10
```

### GET /rankings/opportunities

Top 50 keywords in positions 11–30 with highest opportunity score (from `v_top_opportunities` view).

---

## Environment Variables

See `.env.example` for full list and comments.

| Group | Key | Notes |
|-------|-----|-------|
| Ahrefs | `AHREFS_TOKEN` | Lite $129/mo |
| GSC | `GSC_SERVICE_ACCOUNT_JSON` | Base64 JSON |
| Яндекс.Вебмастер | `YANDEX_WEBMASTER_TOKEN` | OAuth2 token |
| Rush Analytics | `RUSH_ANALYTICS_KEY` | от 999₽/mo |
| Text.ru | `TEXTRU_USERKEY` | 990₽/mo paid |
| SurferSEO | `SURFERSEO_API_KEY` | $89/mo Essential |
| DB | `DATABASE_URL` | PostgreSQL 16 |
| Cache | `REDIS_URL` | Redis 7 |

---

## Testing

```bash
npm test
# Vitest unit tests — crawler, GSC client, Text.ru polling flow
# All HTTP calls mocked with nock; no real API calls
```

---

## ФЗ-152 Note

No PII is stored. Search queries are aggregated SEO metrics, not user personal data. The crawler `User-Agent` includes a contact email per robots.txt etiquette. If the PostgreSQL instance stores data that touches Russian citizens' personal data (e.g. via Яндекс.Вебмастер queries), run Postgres on Russian-hosted infrastructure (Яндекс.Облако, Selectel) or Яндекс.Managed PostgreSQL — change `DATABASE_URL` accordingly.

---

## Cost (2026)

| Item | USD/mo |
|------|--------|
| Ahrefs Lite | $129 |
| Rush Analytics | ~$15–80 (₽999–₽7000) |
| GSC | Free |
| Яндекс.Вебмастер | Free |
| Text.ru | ~$11 (₽990) |
| SurferSEO Essential | $89 |
| VPS (Hetzner CX21) | $10 |
| **Total** | **~$254–399/mo** |

Significantly cheaper than impl-1 ($900–1,200/mo) — drops Screaming Frog CLI, Pitchbox, and uses Ahrefs Lite instead of Advanced.
