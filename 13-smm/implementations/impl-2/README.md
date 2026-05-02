# Implementation 2: TikTok-First × AI Content Factory (Custom TypeScript)

**Blueprint:** V4 TikTok-First D2C × V10 AI-Augmented Content Factory  
**Weighted score:** V4: 6.79 | V10: 6.29 (Wave-05 top picks)  
**Persona:** D2C brand dual-market (Russia-primary + Global-secondary)  
**Tier:** $500–$1,200/mo  
**Type:** Custom TypeScript + Fastify + PostgreSQL 16 + Redis 7 + BullMQ — NO n8n

---

## vs impl-1 Trade-offs

| Dimension | impl-1 (n8n) | impl-2 (custom TS) |
|-----------|-------------|-------------------|
| Orchestration | n8n self-hosted workflows | BullMQ workers (code-first) |
| Observability | n8n execution log | Pino structured logs + PG audit table |
| Customization | Limited to n8n node palette | Full TypeScript, any logic |
| Cold-start latency | n8n boot ~8s | Worker boot ~600ms |
| Retry semantics | Per-node retry | BullMQ exponential backoff per job |
| Deployment | Docker Compose (7 containers) | Docker Compose (4 containers) |
| Platform drivers | Ayrshare covers most; Playwright for VK | Native API clients: VK, TG, TikTok, YT |
| Multi-part video upload | n8n HTTP node | TikTok chunked resumable + YT googleapis |

---

## Architecture

```
POST /posts ─────────────────────────────────────────────────┐
POST /reels ──► Fastify API (src/index.ts)                   │
POST /stories                │                               │
                             ▼                               │
                    BullMQ Queues (Redis)                     │
               ┌─────────┬──────────┬─────────┐              │
               ▼         ▼          ▼         ▼              │
         ayrshare   native-poster  caption  listening         │
          worker      worker     generator   ingest           │
            │           │          │           │              │
            ▼           ▼          ▼           ▼              │
       Ayrshare     VK/TG/TikTok  Claude    Brand24          │
         API        /YT direct   Sonnet 4.6  polling         │
            └───────────┴──────────┴───────────┘              │
                                │                             │
                                ▼                             │
                         PostgreSQL 16                        │
                  (posts, reels, stories, mentions,           │
                   inbox_messages, influencers)               │
                                │                             │
                                ▼                             │
                       GET /insights/daily ◄─────────────────┘
```

---

## Platform Coverage & RF Restrictions

| Platform | Market | Method | Notes |
|----------|--------|--------|-------|
| Instagram | Global ONLY | Ayrshare → IG Graph API | **BANNED for commercial use in RF** (extremist org ruling Mar 2022) |
| TikTok | Global ONLY | Ayrshare + native TikTok Content Posting API | TikTok Business/Shop unavailable for RF-registered merchants |
| Facebook Pages | Global ONLY | Ayrshare + native FB Graph API | **BANNED in RF** — same ruling as Instagram |
| YouTube Shorts | Global | googleapis youtube v3 (OAuth) | #Shorts tag auto-added |
| VK (ВКонтакте) | Russia primary | Native VK API v5.199 | ERID required for paid placements |
| Telegram | Russia + global | Native Bot API | ERID required for paid channel posts in RU |
| LinkedIn | Global | Ayrshare | Works globally including from RF IPs |
| Pinterest | Global | Ayrshare | No RF restrictions |

> **Meta RF Caveat:** Instagram and Facebook are designated "extremist organizations" under RF court ruling of March 2022.  
> Any RF-registered legal entity operating Meta commercial features (Ads, Shopping, Graph API posting) faces criminal liability.  
> **All Meta routes are hard-gated by `MARKET_MODE=ru`** — when set, every IG/FB job is rejected at the queue layer before any API call is made.  
> Never run Meta API calls from RF IP addresses directly. Use Ayrshare's EU/US routing (`AYRSHARE_REGION=eu`).

---

## 2026 Pricing

| Service | Cost/mo | Notes |
|---------|---------|-------|
| Ayrshare Business | $29/mo Starter / $59/mo Business | $29 covers 1 profile set; Business for multi-brand |
| Brand24 Individual | $149+/mo | Social listening + sentiment (10 keywords) |
| HypeAuditor | $299+/mo Standard | Influencer audience quality API |
| Anthropic API | ~$30–60/mo | Claude Sonnet 4.6 captions (cached system prompts) |
| PostgreSQL (Hetzner CX21) | €9/mo | VPS for DB + API |
| Redis (Upstash) | $0–10/mo | Serverless Redis; free tier 10K cmds/day |
| TikTok Business API | Free | Requires business account |
| VK API | Free | Standard rate limits |
| Telegram Bot API | Free | |
| YouTube Data API | Free quota | 10K units/day free |

**Estimated total: ~$550–$650/mo** (excluding ad spend)

---

## Directory Structure

```
impl-2/
├── README.md
├── package.json
├── tsconfig.json
├── .env.example
├── docker-compose.yml
├── Dockerfile
├── src/
│   ├── index.ts                       # Fastify server entry
│   ├── config.ts                      # Zod env validation
│   ├── routes/
│   │   ├── posts.ts                   # POST /posts fan-out
│   │   ├── reels.ts                   # POST /reels video upload
│   │   ├── stories.ts                 # POST /stories
│   │   ├── listening.ts               # GET /listening/mentions
│   │   ├── community.ts               # GET /community/inbox, POST /community/reply
│   │   ├── influencers.ts             # POST /influencers/vet
│   │   ├── insights.ts                # GET /insights/daily
│   │   └── health.ts
│   ├── workers/
│   │   ├── ayrshare-poster.worker.ts  # Ayrshare batch posts
│   │   ├── native-poster.worker.ts    # VK, TG, TikTok raw, YT
│   │   ├── listening-ingest.worker.ts # Brand24 poll + sentiment
│   │   ├── community-sync.worker.ts   # Comment/DM sync
│   │   └── caption-generator.worker.ts # Claude Sonnet 4.6
│   ├── clients/
│   │   ├── ayrshare.ts
│   │   ├── tiktok.ts                  # Resumable chunked upload
│   │   ├── instagram.ts               # Container → publish flow
│   │   ├── facebook.ts
│   │   ├── vk.ts
│   │   ├── telegram.ts
│   │   ├── youtube-shorts.ts          # googleapis upload
│   │   ├── brand24.ts
│   │   ├── hypeauditor.ts
│   │   └── anthropic.ts
│   └── lib/
│       ├── caption-optimizer.ts       # Per-platform rules
│       └── logger.ts
├── migrations/
│   ├── 001_schema.sql
│   └── 002_views.sql
└── tests/
    ├── tiktok-upload.test.ts
    ├── ayrshare-fanout.test.ts
    └── caption-generator.test.ts
```

---

## Quick Start

```bash
cp .env.example .env
# Fill all REPLACE_ME values in .env

docker compose up -d

# Run migrations
docker exec -i smm2-postgres psql -U postgres -d smmdb \
  < migrations/001_schema.sql
docker exec -i smm2-postgres psql -U postgres -d smmdb \
  < migrations/002_views.sql

npm install
npm run dev        # http://localhost:3000
```

---

## Posting a Cross-Platform Post

```bash
curl -X POST http://localhost:3000/posts \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Our new drop is live!",
    "imageUrl": "https://cdn.example.com/product.jpg",
    "platforms": ["instagram","tiktok","vk","telegram","facebook"],
    "scheduledAt": "2026-04-20T10:00:00Z",
    "marketMode": "global"
  }'
```

---

## Uploading a Reel/Short

```bash
curl -X POST http://localhost:3000/reels \
  -H "Content-Type: application/json" \
  -d '{
    "videoUrl": "https://cdn.example.com/reel.mp4",
    "caption": "30-second hook video",
    "platforms": ["tiktok","instagram","youtube"],
    "tiktokTitle": "Check this out #fyp"
  }'
```

---

## Webhook Setup

| Platform | Type | Endpoint |
|----------|------|---------|
| Meta Graph | Comment/Message subscriptions | `https://YOUR_HOST/community/meta-webhook` |
| TikTok | Comment callback | `https://YOUR_HOST/community/tiktok-webhook` |
| VK | Callback API | `https://YOUR_HOST/community/vk-webhook` |
| Telegram | Bot webhook | `https://YOUR_HOST/community/telegram-webhook` |

---

## Monitoring

- Pino logs → stdout (ship to Loki/Grafana or Logtail)
- `audit_log` table in Postgres — every publish action
- BullMQ dashboard: add `bull-board` in development
- `GET /health` — Redis + Postgres connectivity checks
