# Implementation 1: AI Content Factory — SaaS/DTC Dual-Market n8n Stack

**Architecture:** Hybrid V3 + V4 — Headless CMS B2B Engine × AI Content Factory  
**Blueprint score:** 7.32 (Growth tier, Wave 06 matrix — TOP-3 overall, #1 for $200–$2000/mo persona)  
**Type:** n8n self-hosted + Ghost CMS + Claude Sonnet 4.6 + SurferSEO + Canva Connect + Ayrshare  
**Monthly tooling cost:** $320–$950 (2026) — scales with content volume and API usage  
**Target persona:** SaaS/DTC dual-market content team (🇷🇺 + 🌍), 3–8 people, 20–60 assets/month  
**Tier:** Growth ($200–$2000/mo)

---

## What This Implementation Does

A 6-stage AI-automated content factory covering the full lifecycle:

1. **Plan** — AI-generated briefs via SurferSEO keyword clusters + Claude Sonnet 4.6 outline
2. **Write** — Claude Sonnet 4.6 long-form draft → Notion review queue → human editorial pass
3. **Visual** — Canva Connect auto-templates + DALL-E 3 / Kandinsky (RU) hero images
4. **Distribute** — Ghost publish → Ayrshare batch post (Twitter/X, LinkedIn, VK, Telegram, Instagram)
5. **Analytics** — GA4 + Яндекс.Метрика → Grafana content velocity dashboard
6. **UGC** — Yotpo/Trustpilot review ingestion → sentiment → auto-social repost as UGC

**RU market specifics:** VC.ru, Habr (IT/SaaS), Teletype, Telegram channels natively supported via API bridges. Dzen (Яндекс.Дзен) publication via RSS-to-Dzen adapter. YandexGPT 5 Pro used as fallback for RU-language drafting to maintain native tone.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 1 — PLAN                                                      │
│  Notion content calendar → n8n Webhook → SurferSEO /keywords        │
│  → Claude Sonnet 4.6: topic brief + outline (content-brief.ts)       │
│  → Postgres: briefs table → Notion review queue                      │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 2 — WRITE                                                     │
│  Approved brief → Claude Sonnet 4.6 long-form draft                 │
│  → internal-linker.ts (embedding-based internal link suggestions)    │
│  → Notion draft DB (human editorial pass)                            │
│  → SurferSEO on-page score check (min 70/100)                       │
│  → Postgres: drafts table                                            │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 3 — VISUAL                                                    │
│  Draft approved → Canva Connect: hero image template render          │
│  → DALL-E 3 (🌍) / Kandinsky API (🇷🇺): custom illustration         │
│  → Figma API: brand-compliant social card variants                   │
│  → Assets stored in Ghost media library                              │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 4 — DISTRIBUTE                                                │
│  Ghost publish (headless CMS via Admin API)                          │
│  → Ayrshare: Twitter/X thread + LinkedIn + VK + Instagram + Telegram │
│  → 🇷🇺 bridges: VC.ru (manual) · Habr (API) · Teletype (API)        │
│  → Dzen RSS bridge (auto-publish from Ghost RSS feed)                │
│  → WordPress mirror (optional B2B site via REST API)                 │
│  → Buffer: schedule overflow + cross-timezone posting                │
│  → Postgres: distributions table                                     │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 5 — ANALYTICS                                                 │
│  GA4 Data API → content velocity per author + topic                 │
│  Яндекс.Метрика API → RU traffic + engagement metrics               │
│  Ghost Member Analytics → subscriber conversion                      │
│  Grafana dashboard: content velocity · top repurposed · UGC trends  │
│  → Postgres: materialized analytics views                            │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 6 — UGC                                                       │
│  Yotpo/Trustpilot new review webhook → Claude Haiku 4.5 sentiment   │
│  → Positive: auto-format → Ayrshare post as UGC social proof        │
│  → Negative/Neutral: → Telegram alert to support team              │
│  → Postgres: ugc_reviews table                                       │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Six-Stage Pipeline Detail

### Stage 1 — Plan

**Tools:** Notion (editorial calendar) → n8n webhook → SurferSEO API → Claude Sonnet 4.6  
**Automation:** `workflow-1-brief-to-draft.json` triggers on new Notion calendar entry  
**AI script:** `ai-scripts/content-brief.ts`  
**Output:** Structured content brief (JSON) → PostgreSQL `briefs` table → Notion review card

SurferSEO `/keywords` cluster analysis feeds primary + secondary keywords into the Claude prompt. The brief includes: target persona, intent classification (TOFU/MOFU/BOFU), word count target, H2 structure, internal link candidates, and CTA recommendation.

**RU variant:** Serpstat API (🇷🇺 SEO tool, ~₽4,000/mo) replaces SurferSEO for Yandex keyword data. Яндекс.Вордстат API provides search volume for Russian queries.

### Stage 2 — Write

**Tools:** Claude Sonnet 4.6 API → internal-linker.ts (OpenAI text-embedding-3-large) → Notion  
**Automation:** Part of `workflow-1-brief-to-draft.json` (continuation nodes)  
**AI scripts:** `ai-scripts/content-brief.ts`, `ai-scripts/internal-linker.ts`  
**Output:** Full draft with semantic internal links → Notion review queue (human edit gate)

Claude Sonnet 4.6 generates 1,500–4,000 word drafts with E-E-A-T signals (data references, expert quotes, proprietary insights). `internal-linker.ts` runs text-embedding-3-large similarity search across the PostgreSQL `publications` corpus to suggest top-3 internal links per section.

**RU variant:** YandexGPT 5 Pro (via Yandex Cloud API, ~₽0.20/1K tokens) generates the RU-language variant in parallel. GigaChat Pro (Сбер, ~₽1/1K tokens) as secondary backup for regulated verticals.

### Stage 3 — Visual

**Tools:** Canva Connect API → DALL-E 3 (global) / Kandinsky 3.1 API (RU)  
**Automation:** Ghost publish webhook triggers visual generation  
**Output:** Hero image, 4× social card variants, OG image → Ghost media library

Canva Connect Brand Templates auto-populate: logo, brand fonts, color palette from brand kit. DALL-E 3 generates unique illustration per article. For RU market: Kandinsky 3.1 (Сбер, free tier) generates Cyrillic-friendly visuals that align with Russian aesthetic norms.

### Stage 4 — Distribute

**Tools:** Ghost Admin API → Ayrshare Pro → 🇷🇺 API bridges  
**Automation:** `workflow-2-repurpose.json` triggers on Ghost `post.published` webhook  
**AI script:** `ai-scripts/repurposer.ts`  
**Channels (🌍):** Twitter/X thread (8–12 tweets), LinkedIn article, Instagram carousel (8 slides), podcast teaser (audio summary)  
**Channels (🇷🇺):** VK post, Telegram channel post, VC.ru cross-post, Habr (tech content), Teletype long-read

Ayrshare Pro (~$50/mo, 15 profiles) handles scheduling and posting. `repurposer.ts` uses Claude Sonnet 4.6 to generate format-native rewrites — not truncations — for each channel.

**Dzen bridge:** Ghost RSS → Яндекс.Дзен RSS import (free). Requires separate Dzen publisher account. Content auto-appears within 24–48h.

### Stage 5 — Analytics

**Tools:** GA4 Data API + Яндекс.Метрика API → Grafana  
**Automation:** Daily cron in n8n fetches metrics, writes to Postgres `publications` + views  
**Dashboards:** Content velocity, top repurposed pieces, UGC sentiment trends, channel ROI  

**KPIs tracked:**
- Content velocity (pieces/week per author)
- Organic sessions per article (GA4 + Metrika)
- Social engagement rate per channel
- Subscriber conversion from content (Ghost)
- UGC volume and sentiment ratio
- Internal link click-through rate

### Stage 6 — UGC

**Tools:** Yotpo API / Trustpilot API → Claude Haiku 4.5 → Ayrshare  
**Automation:** `workflow-3-ugc-curation.json` — webhook on new review  
**AI logic:** Haiku 4.5 classifies sentiment (positive/neutral/negative) + extracts key quote  
**Output:** Positive reviews → formatted social proof post → auto-published as UGC

**RU variant:** Otzovik.com webhook (unofficial, scrape-based) + Яндекс.Карты review API (businesses) + 2GIS API for local UGC. iRecommend.ru RSS feed parser.

---

## Infrastructure

| Service | Container | Port | Notes |
|---------|-----------|------|-------|
| n8n | `n8n:1.40.0` | 5678 | Workflow engine |
| PostgreSQL | `postgres:16` | 5432 | Central data store |
| Redis | `redis:7` | 6379 | n8n queue mode |
| Ghost | `ghost:5` | 2368 | Headless CMS |
| Grafana | `grafana/grafana:10` | 3000 | Analytics dashboards |

**Recommended VPS:** Hetzner CX31 (4 vCPU, 8GB RAM) ~$14/mo — sufficient for 60 articles/month. Russian alternative: Selectel (Москва, 4 vCPU, 8GB) ~₽1,200/mo.

---

## Monthly Cost Breakdown (2026)

| Item | Cost | Currency | Notes |
|------|------|----------|-------|
| VPS (Hetzner CX31) | $14 | USD | n8n + Ghost + Postgres |
| Claude Sonnet 4.6 API | $80–150 | USD | 60 briefs + drafts/mo |
| Claude Haiku 4.5 API | $5–10 | USD | UGC sentiment (high volume) |
| SurferSEO Essential | $99 | USD | keyword clusters + scoring |
| Ghost Pro (optional) | $0–25 | USD | self-hosted is free |
| Canva Pro | $15 | USD | brand templates |
| DALL-E 3 images | $10–30 | USD | ~100 hero images/mo |
| Ayrshare Pro | $50 | USD | 15 social profiles |
| OpenAI embeddings (text-embedding-3-large) | $2–5 | USD | internal linking |
| Grafana Cloud Free | $0 | USD | up to 3 users |
| **Total** | **$275–388** | **USD** | base/mo (2026) |

**RU-only variant:** Replace SurferSEO with Serpstat (~₽4,000/mo ≈ $44), DALL-E 3 with Kandinsky (free), Ayrshare with SMMplanner (~₽3,000/mo ≈ $33). Saves ~$80/mo.

---

## RU Market Variants (🇷🇺)

| Global | Russian Equivalent | API Available |
|--------|-------------------|---------------|
| SurferSEO | Serpstat, Keys.so | Yes |
| DALL-E 3 | Kandinsky 3.1 (Сбер) | Yes (free tier) |
| Ayrshare | SMMplanner | Yes |
| Trustpilot | Otzovik, iRecommend | RSS/scrape |
| LinkedIn | VC.ru, Habr | Partial |
| Instagram | VK Reels | Yes |
| Medium | Teletype, Дзен | RSS/API |
| Twitter/X | Telegram channels | Bot API |
| WordPress | Tilda (no API) / Ghost | Ghost API |
| YandexGPT 5 Pro | — | Yes (Yandex Cloud) |
| GigaChat Pro (Сбер) | — | Yes (Сбер ID) |

---

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
# Fill in API keys (see .env.example comments)

# 2. Infrastructure
./scripts/setup.sh

# 3. Verify
./scripts/health-check.sh

# 4. Import n8n workflows
# Open http://localhost:5678 → Workflows → Import from File
# Import: n8n-workflows/workflow-1-brief-to-draft.json
# Import: n8n-workflows/workflow-2-repurpose.json
# Import: n8n-workflows/workflow-3-ugc-curation.json

# 5. Ping sitemaps after first publish
./scripts/sitemap-ping.sh
```

---

## Known Gaps / Trade-offs

- **Habr API** is unofficial (reverse-engineered) — use manual cross-post for Habr in v1
- **VC.ru** requires manual cross-posting; no public write API as of 2026
- **Dzen RSS** sync has 24–48h delay — not suitable for breaking news
- **Canva Connect** requires Canva Enterprise ($30+/user/mo) for API access — fallback: use Canva template URLs with query param injection
- **SurferSEO** pricing in USD — Russian teams may prefer Serpstat (RU, ₽-billing)
- Claude Sonnet 4.6 drafts require human editorial pass for E-E-A-T compliance in YMYL niches
