# impl-2: Custom TypeScript PR/Media Stack

**Blueprint:** V12 AI-Augmented PR + V11 RU Influencer ERID  
**Slot:** impl-2 (custom TypeScript, NO n8n)  
**Stack:** Fastify + PostgreSQL + Redis + BullMQ + Brand24 + Muck Rack + HypeAuditor + TrendHERO + МТС ОРД + YouScan + Claude Sonnet 4.6  
**Persona:** B2B tech mid-market, dual-market (Russia primary, global secondary)

---

## Trade-offs vs. impl-1 (n8n)

| Dimension | impl-1 (n8n) | impl-2 (custom TS) |
|-----------|-------------|-------------------|
| Setup time | ~30 min (import JSON workflows) | ~15 min (docker-compose up) |
| Observability | n8n execution log | Structured pino JSON + BullMQ dashboard |
| Logic customization | Drag-and-drop nodes | Full TypeScript — no limits |
| Upgrade path | Tied to n8n API schema | Semver deps, migrate freely |
| Memory footprint | ~1 GB (n8n + workers) | ~300 MB (Node + PG + Redis) |
| Horizontal scale | n8n queue mode (paid) | BullMQ workers, native |
| Debugging | n8n UI trace | VS Code debugger, unit tests |
| CI/CD | Export workflow JSON | `npm test` + standard pipeline |

**When to pick impl-2:** engineering team exists, need full control, want unit tests, CI/CD pipeline, or to embed PR logic inside a larger product.

---

## 2026 Pricing

| Tool | Plan | Monthly (2026) |
|------|------|---------------|
| Brand24 Pro | Pro | $149/mo |
| YouScan | Starter | от ₽95,000/mo (~$1,050) |
| Muck Rack | Team | $5,000+/yr (~$417/mo) |
| HypeAuditor | Growth | $299/mo |
| TrendHERO | Pro | ₽3,900/mo (~$43) |
| МТС ОРД | Free tier | Free |
| Claude Sonnet 4.6 (API) | Pay-as-go | ~$20–80/mo (200 pitches + 500K tokens) |
| Cision (optional) | Enterprise | $1,500+/mo |
| **TOTAL (without YouScan)** | | **~$1,030/mo** |
| **TOTAL (with YouScan RU)** | | **~$2,080/mo** |

YouScan is priced in rubles and expensive — use if Russian social listening (VK, OK, Telegram) is critical. Brand24 covers global + some RU.

---

## ФЗ-38 ERID — Mandatory for Russian Market

> **Fine exposure:** ₽100,000–500,000 per unmarked paid post.  
> **Enforced by:** Роскомнадзор since 01.09.2023.  
> **This stack is zero-tolerance:** campaign halts on ERID rejection.

### Required flow for every paid influencer placement in Russia:

1. Register advertiser once at [ord.mts.ru](https://ord.mts.ru) (free, ~1 business day)
2. Call `POST /influencers/campaigns` with `mtsContractId` + creative text
3. Receive `erid_disclosure` string: `"Реклама. Erid: TOKEN. ООО Компания"`
4. Send disclosure string to influencer — must appear verbatim in post
5. After publication, update `post_url` + `post_published_at` in `erid_registrations`
6. Submit ЕРИР report within 30 days via `MtsOrdClient.submitCampaignReport()`

The `compliance_block` column in `erid_registrations` is automatically `TRUE` when status = `rejected`.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  MONITORING LAYER                                               │
│  Brand24 API (poll every 60 min)  YouScan API (poll every 60m) │
└────────────────────┬────────────────────────────────────────────┘
                     │ BullMQ: mention-ingest
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│  PostgreSQL: mentions table (deduped by source+external_id)     │
│  lexicon sentiment score (RU+EN)                                │
└────────────────────┬────────────────────────────────────────────┘
                     │ BullMQ: detect-crisis (every 15 min)
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│  Crisis Detector Worker → alerts table → BullMQ: alerts         │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  JOURNALIST LAYER                                               │
│  Muck Rack API → journalists table (upsert on search)           │
│  BullMQ: personalize-pitch → Claude Sonnet 4.6 → pitches table  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  INFLUENCER LAYER                                               │
│  HypeAuditor → vetting score → influencers table                │
│  TrendHERO → BullMQ: fraud-check → update influencers           │
│  МТС ОРД → BullMQ: register-erid → erid_registrations          │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  FASTIFY API (port 3000)                                        │
│  GET  /mentions              GET  /journalists                  │
│  POST /journalists/find      POST /pitches                      │
│  POST /pitches/:id/send      POST /press-releases               │
│  POST /influencers/vet       POST /influencers/campaigns        │
│  GET  /health                GET  /ready                        │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Start

```bash
cd implementations/impl-2

# 1. Configure
cp .env.example .env
# Fill API keys in .env

# 2. Start services
docker compose up -d

# Migrations run automatically via docker-entrypoint-initdb.d/
# (postgres runs 001_schema.sql + 002_views.sql on first start)

# 3. Verify health
curl http://localhost:3000/health

# 4. Trigger first mention ingest
curl -X POST http://localhost:3000/health  # workers auto-schedule on startup

# 5. Find journalists on a beat
curl -X POST http://localhost:3000/journalists/find \
  -H "Content-Type: application/json" \
  -d '{"beat": "SaaS analytics", "limit": 10}'

# 6. Generate personalized pitch
curl -X POST http://localhost:3000/pitches \
  -H "Content-Type: application/json" \
  -d '{
    "journalistId": "JOURNALIST_ID_FROM_MUCKRACK",
    "companyName": "DataStack",
    "announcementSummary": "Launching unified B2B analytics platform",
    "language": "bilingual"
  }'

# 7. Vet an influencer
curl -X POST http://localhost:3000/influencers/vet \
  -H "Content-Type: application/json" \
  -d '{
    "username": "tech_blogger_ru",
    "platform": "instagram"
  }'

# 8. Register ERID for campaign post (mandatory for RU)
curl -X POST http://localhost:3000/influencers/campaigns \
  -H "Content-Type: application/json" \
  -d '{
    "campaignId": "CAMPAIGN_UUID",
    "influencerId": "INFLUENCER_UUID",
    "mtsContractId": "CONTRACT_FROM_MTS_ORД",
    "advertiserId": "ADVERTISER_ID",
    "advertiserLegal": "ООО Ваша Компания",
    "creativeTitle": "Реклама DataStack",
    "creativeText": "Попробуйте DataStack — унифицированная аналитика для B2B SaaS",
    "platform": "instagram"
  }'
```

---

## Development

```bash
# Install dependencies
npm install

# Run in dev mode (tsx watch)
npm run dev

# Run tests
npm test

# Type check
npm run lint

# Build for production
npm run build
```

---

## File Map

```
impl-2/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── src/
│   ├── index.ts                           ← Fastify app + BullMQ workers bootstrap
│   ├── config.ts                          ← zod env validation
│   ├── routes/
│   │   ├── mentions.ts                    ← GET /mentions (merged Brand24+YouScan)
│   │   ├── journalists.ts                 ← POST /journalists/find (Muck Rack)
│   │   ├── pitches.ts                     ← POST /pitches (Claude Sonnet 4.6)
│   │   ├── press-releases.ts              ← POST /press-releases (AI drafting)
│   │   ├── influencers.ts                 ← POST /influencers/vet + /campaigns (ERID)
│   │   └── health.ts
│   ├── workers/
│   │   ├── mention-ingest.worker.ts       ← polls Brand24 + YouScan, dedupes
│   │   ├── crisis-detector.worker.ts      ← negative spike alerts
│   │   ├── pitch-personalizer.worker.ts   ← Claude Sonnet 4.6 pitch drafting
│   │   ├── erid-registrar.worker.ts       ← МТС ОРД ERID registration
│   │   └── influencer-fraud-check.worker.ts ← TrendHERO fake follower detection
│   ├── clients/
│   │   ├── brand24.ts
│   │   ├── youscan.ts
│   │   ├── muckrack.ts
│   │   ├── hypeauditor.ts
│   │   ├── trendhero.ts
│   │   ├── mts-ord.ts                     ← МТС ОРД ERID + ЕРИР report client
│   │   └── anthropic.ts                   ← Claude Sonnet 4.6 (pitch/PR/digest)
│   └── lib/
│       ├── sentiment.ts                   ← lexicon-based RU/EN scorer
│       └── logger.ts                      ← pino structured logger
├── migrations/
│   ├── 001_schema.sql                     ← mentions, journalists, pitches, ...
│   └── 002_views.sql                      ← v_mentions_daily, v_pitch_response_rate, ...
└── tests/
    ├── pitch-personalizer.test.ts         ← mock Anthropic, verify hooks
    ├── mts-ord.test.ts                    ← ERID flow + disclosure string
    └── hypeauditor.test.ts                ← AQS score + threshold logic
```

---

## Upgrade Triggers

| Signal | Action |
|--------|--------|
| Mentions >10,000/mo | Add Медиалогия API for TV/radio coverage |
| First media crisis | Add Signal AI overlay ($3,000/mo) |
| Influencer campaigns >30/mo | Evaluate Upfluence with native ОРД integration |
| RU compliance audit | Activate Яндекс ОРД as secondary registration |
| Revenue >$5M ARR | Migrate to Variant 3 (Медиалогия + Крибрум full stack) |
