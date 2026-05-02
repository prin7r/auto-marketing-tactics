# Implementation 2: Multi-Location AI Reputation Hub — Custom TypeScript

**Architecture:** Variant 3 (Multi-Location Local) + Variant 10 (AI Sentiment + Response Automation)
**Stack:** TypeScript + Fastify + PostgreSQL + Redis + BullMQ — NO n8n
**Persona:** Multi-location service chain (5–50 outlets) or dual-market brand
**Tier:** $400–1,200/mo
**Type:** Custom service — full code ownership, no SaaS orchestration dependency

---

## vs impl-1 (n8n)

| Concern | impl-1 (n8n) | impl-2 (custom TS) |
|---------|-------------|-------------------|
| Code ownership | n8n workflow JSON | 100% TypeScript |
| Debugging | n8n UI + logs | Structured pino logs |
| Performance | Node.js + n8n overhead | Fastify: ~40k req/s |
| Custom logic | JavaScript function nodes | Full TS type safety |
| Scaling | Limited (n8n single-process) | BullMQ horizontal workers |
| CI/CD | n8n export/import | Standard git + Docker |
| Vendor lock | n8n SaaS / self-hosted | Zero vendor lock |
| Team familiarity | Low-code | Standard Node/TS stack |

**Choose impl-2 when** you need full code ownership, custom business logic, or team comfort with TypeScript over no-code tools.

---

## Platform Coverage

| Platform | API Type | Free? | Reply Support |
|----------|----------|-------|---------------|
| Google Business Profile | REST API v1 | Yes (1,500 req/day) | Yes |
| Яндекс.Карты / Бизнес | OAuth REST | Yes (partner) | Partner-only |
| 2ГИС | REST (partner token) | Yes (10K req/mo) | Yes |
| Trustpilot | OAuth2 REST | Paid (€299+/mo) | Yes |
| G2 Crowd | Token REST | Paid ($25K+/yr intent) | No API |
| Birdeye | REST | $300+/location/mo | Yes |
| Otzovik | Scraper (no API) | Yes (ToS risk) | No |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                       REVIEW SOURCES                             │
│  GBP API  Яндекс.Бизнес  Trustpilot  2ГИС  G2  Birdeye  Otzovik│
└───────────────────────────────┬──────────────────────────────────┘
                                │ (hourly BullMQ job per location)
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│              review-ingest.worker (BullMQ)                       │
│  Poll → Dedupe (ON CONFLICT) → Sentiment (lib/sentiment.ts)      │
│       → ФЗ-152 PII scrub → PostgreSQL upsert                     │
│       → Enqueue alert-trigger check                              │
└───────┬──────────────────────┬───────────────────────────────────┘
        │                      │
        ▼                      ▼
┌─────────────────┐  ┌─────────────────────────────────────────────┐
│ alert-trigger   │  │ reply-drafter.worker (BullMQ)               │
│ .worker         │  │ Claude Sonnet 4.6 → draft reply             │
│ 1★ / spike →   │  │ → status='draft' → awaits human approval     │
│ Slack/Telegram  │  └──────────────────┬──────────────────────────┘
└─────────────────┘                     │ POST /replies/send
                                        ▼
                          ┌───────────────────────────────┐
                          │ reply-publisher.worker        │
                          │ Publishes via native API      │
                          │ GBP / Yandex / 2GIS / TP      │
                          └───────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│              request-dispatcher.worker (BullMQ)                  │
│  POST /requests/invite → delayed job (3–7 days)                  │
│  → SendGrid email / SMSC.ru SMS → review magic link              │
└──────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────┐
│                    HTTP API (Fastify)                             │
│  GET  /reviews              — unified feed, sentiment + priority │
│  GET  /reviews/:id          — single review + reply history      │
│  POST /replies/draft        — Claude draft on demand             │
│  POST /replies/send         — approve + publish                  │
│  POST /requests/invite      — post-purchase review request       │
│  GET  /alerts               — 1-star + sentiment spike alerts    │
│  POST /case-studies         — AI case study from 4-5★ review     │
│  POST /locations            — multi-location setup               │
│  GET  /health               — DB + Redis liveness                │
└──────────────────────────────────────────────────────────────────┘
```

---

## Quick Start

```bash
# 1. Configure
cp .env.example .env
# Fill all required values

# 2. Start stack
docker compose up -d

# 3. Create a location
curl -X POST http://localhost:3000/locations \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Flagship Store Moscow",
    "brand_voice": "Профессиональный, тёплый, без канцеляризмов",
    "city": "Moscow",
    "country_code": "RU",
    "gbp_location_name": "accounts/123/locations/456",
    "yandex_business_id": "78901",
    "dgis_object_id": "141265769497032"
  }'

# 4. Trigger manual ingest
curl -X POST http://localhost:3000/reviews/ingest \
  -H 'Content-Type: application/json' \
  -d '{"location_id": "<returned-id>"}'

# 5. Get unified review feed (sorted by priority)
curl "http://localhost:3000/reviews?sort=priority&rating_max=3"

# 6. Draft a reply
curl -X POST http://localhost:3000/replies/draft \
  -H 'Content-Type: application/json' \
  -d '{"review_id": "<review-id>"}'

# 7. Approve and publish
curl -X POST http://localhost:3000/replies/send \
  -H 'Content-Type: application/json' \
  -d '{"reply_id": "<reply-id>"}'
```

---

## 2026 Pricing

| Item | Cost (2026) |
|------|-------------|
| Google Business Profile API | Free (1,500 req/day) |
| Яндекс.Бизнес API | Free (included in subscription ~₽3,000/mo) |
| 2ГИС Business API | Free tier (10K req/mo) |
| Trustpilot Business Standard | €299/mo (~$330) |
| G2 Buyer Intent (optional) | $25,000/yr ($2,083/mo) |
| Birdeye per location | $300+/location/mo |
| Anthropic Claude Sonnet 4.6 | ~$15–40/mo (reply drafts + case studies) |
| SendGrid (email) | $20–50/mo |
| SMSC.ru (SMS RU) | $30–80/mo |
| Hetzner CX32 (4 vCPU / 8 GB) | $18/mo |
| PostgreSQL + Redis (self-hosted) | $0 OSS |
| **Total (no Birdeye/G2)** | **~$420–550/mo** |
| **Total (with Birdeye 3 locs + G2)** | **~$3,400–4,000/mo** |

---

## ФЗ-152 PII Compliance (Russia)

1. **At ingest**: `scrubPii()` in `review-ingest.worker.ts` strips `email`, `phone`, `uid`, `profilePhotoUrl` from `raw_data` JSONB before storage.
2. **After 1 year**: Daily cron job (`pii-cleanup-daily`) pseudonymizes `reviewer_display_name` → `"Reviewer #{hash}"` and logs to `pii_cleanup_log`.
3. **Data subject deletion**: `DELETE FROM locations WHERE id = $1` cascades to all `reviews`, `replies`, `invitations`, `alerts`, `case_studies`.
4. **Infrastructure**: PostgreSQL must be deployed on RU-territory infrastructure (Selectel, Yandex Cloud, Hetzner Helsinki) for RU customers.
5. **Invitations**: `customer_email`/`customer_phone` columns — consider encrypting at rest with `pgcrypto` for production.

---

## Otzovik ToS Warning

Otzovik has no official API. The `src/clients/otzovik.ts` scraper:
- Checks `robots.txt` daily; skips if disallowed
- Rate-limits to 1 req/5 seconds
- Caches pages in Redis for 4 hours (reduces load)
- Is READ-ONLY — never posts or authenticates

Scraping may violate Otzovik's Terms of Service. Assess legal risk before production use. Compliant alternatives: **YouScan API**, **Brandmonitor.ru**, **IQBuzz**.

---

## Yandex Reply API Limitation (2026)

Yandex Business reply API is restricted to Yandex partners as of 2026. The `yandex-maps.ts` client implements `postReply()` — it will work if your account has partner access. Otherwise, replies must be submitted via the Яндекс.Бизнес web interface.

---

## G2 API Limitations (2026)

- Reviews API requires G2 Marketing Solutions plan
- Buyer Intent API requires separate $25K/yr contract
- No programmatic reply via G2 API — respond via G2 portal

---

## Deploy

```bash
# Production
docker compose up -d --build

# Run migrations manually (also run automatically via docker-entrypoint-initdb.d)
docker exec -i <postgres-container> psql -U postgres reputation < migrations/001_schema.sql
docker exec -i <postgres-container> psql -U postgres reputation < migrations/002_views.sql
```

---

## Tests

```bash
npm install
npm test
```

Tests cover:
- `tests/sentiment.test.ts` — RU+EN sentiment edge cases, negation, neutrality
- `tests/reply-drafter.test.ts` — brand voice adherence (Anthropic SDK mocked)
- `tests/gbp-reply.test.ts` — GBP normalization, star mapping, reply format

---

## File Structure

```
impl-2/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── src/
│   ├── index.ts                        — Fastify + workers bootstrap
│   ├── config.ts                       — zod env validation
│   ├── routes/
│   │   ├── health.ts
│   │   ├── locations.ts                — POST /locations (multi-location)
│   │   ├── reviews.ts                  — GET /reviews (unified feed + sentiment)
│   │   ├── replies.ts                  — POST /replies/draft, /send
│   │   ├── requests.ts                 — POST /requests/invite
│   │   ├── alerts.ts                   — GET /alerts
│   │   └── case-studies.ts             — POST /case-studies
│   ├── workers/
│   │   ├── review-ingest.worker.ts     — polls all platforms hourly
│   │   ├── reply-drafter.worker.ts     — Claude Sonnet 4.6 reply drafts
│   │   ├── reply-publisher.worker.ts   — publishes approved replies
│   │   ├── request-dispatcher.worker.ts — sends review invitations
│   │   └── alert-trigger.worker.ts     — Slack/Telegram alerts
│   ├── clients/
│   │   ├── gbp.ts                      — Google Business Profile
│   │   ├── yandex-maps.ts              — Яндекс.Бизнес
│   │   ├── dgis.ts                     — 2ГИС
│   │   ├── trustpilot.ts               — Trustpilot Business API
│   │   ├── g2.ts                       — G2 Crowd API
│   │   ├── birdeye.ts                  — Birdeye aggregator
│   │   ├── anthropic.ts                — Claude Sonnet 4.6 wrapper
│   │   └── otzovik.ts                  — polite scraper
│   └── lib/
│       ├── sentiment.ts                — RU+EN sentiment, neutrality calibrated
│       └── logger.ts                   — pino structured logging
├── migrations/
│   ├── 001_schema.sql                  — full schema (locations, reviews, replies…)
│   └── 002_views.sql                   — v_location_score_daily, v_reply_sla, v_nps_estimate
└── tests/
    ├── sentiment.test.ts
    ├── reply-drafter.test.ts
    └── gbp-reply.test.ts
```
