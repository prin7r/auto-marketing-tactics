# Implementation 1: AI Content Factory × Social Commerce (n8n-first)

**Blueprint:** Hybrid — V4 TikTok-First D2C + V10 AI-Augmented Content Factory  
**Weighted score:** V4: 6.79 | V10: 6.29 (Tier 2 top picks per wave-06)  
**Persona:** D2C brand dual-market (Russia-primary + Global-secondary)  
**Tier:** $500–$5,000/mo  
**Type:** n8n self-hosted + Postgres + Redis + Playwright/Chrome + Grafana

---

## What This Implementation Does

A fully automated dual-market SMM pipeline for D2C brands operating in both Russia (VK + Telegram primary) and global markets (TikTok + Instagram + LinkedIn). The system:

1. **Cross-posts intelligently** — one source post adapts format, caption, hashtags, and geo-copy per platform: Instagram/TikTok (global only, Meta RF ban), VK, Telegram, LinkedIn, Pinterest
2. **Syncs product catalogs** — Shopify catalog → Instagram Shopping, TikTok Shop, VK Маркет, WhatsApp Catalog; single source of truth, delta sync on price/stock change
3. **Unifies social inbox** — DMs + comments from all platforms flow into one Respond.io-style queue; Claude Haiku classifies sentiment + intent; high-value contacts go to human queue, routine questions get AI auto-reply
4. **Generates AI content** — Claude Sonnet 4.6 writes platform-native captions + hashtag sets; hook-driven 30s Reels scripts generated on demand
5. **Vets influencers** — HypeAuditor/LiveDune data + Claude Haiku classifier flags fake-audience risk before signing
6. **Registers ERID** — every paid placement on VK/Telegram automatically logs to ОРД operator (required under ФЗ-347, effective Sep 2023)

All orchestration runs in n8n (self-hosted Docker). No black-box SaaS lock-in.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         CONTENT INPUT LAYER                              │
│   Brand assets (Canva / CapCut export) + Shopify Catalog + Briefs        │
└──────────────────────────────────┬───────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                    n8n Orchestration (self-hosted)                       │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  WF-1: Cross-Post Pipeline                                          │ │
│  │  post brief → Claude Sonnet 4.6 caption gen → Ayrshare API →        │ │
│  │  IG/TikTok/LinkedIn/Pinterest (global) + VK/Telegram (RU)           │ │
│  │  geo-aware: skip Meta entirely for RU audience                       │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  WF-2: Social Commerce Sync                                         │ │
│  │  Shopify webhook → product delta → IG Shopping + TikTok Shop +      │ │
│  │  VK Маркет + WhatsApp Catalog (via Playwright for VK)               │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
│                                                                          │
│  ┌─────────────────────────────────────────────────────────────────────┐ │
│  │  WF-3: Unified Social Inbox                                         │ │
│  │  webhooks (all platforms) → Postgres staging → Claude Haiku tag     │ │
│  │  → human queue OR auto-reply via Ayrshare                           │ │
│  └─────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────┬───────────────────────────────────────┘
                                   │
               ┌───────────────────┼────────────────────┐
               ▼                   ▼                    ▼
    ┌──────────────────┐  ┌─────────────────┐  ┌───────────────────┐
    │  Postgres 16     │  │  Redis 7         │  │  Grafana          │
    │  posts           │  │  rate-limit      │  │  engagement dash  │
    │  comments_dms    │  │  queues          │  │  commerce KPIs    │
    │  products_catalog│  │  job locks       │  │  ERID audit trail │
    │  influencer_deals│  └─────────────────┘  └───────────────────┘
    │  erid_tokens     │
    │  audit_log       │
    └──────────────────┘
```

---

## Platform Coverage & RF Restrictions

| Platform | Market | Commerce | Notes |
|----------|--------|----------|-------|
| Instagram | Global ONLY | Instagram Shopping | **Banned for commercial use in RF** (extremist org ruling Mar 2022) |
| TikTok | Global ONLY | TikTok Shop | TikTok Business/Shop unavailable for RF-registered merchants |
| Facebook | Global ONLY | Meta Catalog | **Banned in RF** — same ruling as Instagram |
| VK (ВКонтакте) | Russia primary | VK Маркет | ERID required for all paid placements |
| Telegram | Russia + global | Bot payments / mini-apps | ERID required for paid channel posts in RU |
| LinkedIn | Global | No native shop | Works globally including from RF IPs; B2B only |
| Pinterest | Global | Pinterest Shopping | No restrictions; works globally |
| WhatsApp | Global (MENA/LATAM) | WhatsApp Catalog | Not primary RU channel; use for export markets |

> **RF Warning:** Any RF-registered legal entity using Meta Ads or Instagram/Facebook commercial features faces criminal liability under RF law. All Meta integrations in this stack are gated with a `MARKET_MODE` env var and will refuse to execute when `MARKET_MODE=ru`.

---

## ERID / ОРД Compliance (Russian Market)

Per **ФЗ-347** (effective September 2023), every paid promotional post, sponsored Telegram channel message, and VK promoted post placed by or for an RF advertiser must carry an **ERID** (единый реестр интернет-рекламы) token issued by an authorized **ОРД operator**.

Authorized ОРД operators (2026):
- **VK ОРД** — free via VK Реклама; native integration
- **Яндекс ОРД** (Яндекс Директ) — free for Яндекс advertisers
- **МТС Маркетолог** — paid; covers cross-platform
- **Медиаскаут** — B2B influencer focus
- **ОРД-А** (Амбассадор) — influencer platform integration

This implementation includes `scripts/erid-register-smm.sh` for batch ERID registration via МТС Маркетолог API or VK ОРД API, and the `erid_tokens` table tracks token status, placement URLs, and audit trail.

**Fines for missing ERID:** ₽100,000–₽500,000 per violation per placement for legal entities.

---

## Prerequisites

### Required Accounts & API Keys

| Service | Purpose | Cost (2026) | URL |
|---------|---------|-------------|-----|
| Anthropic API | Claude Sonnet 4.6 captions + Haiku classification | ~$40–80/mo | console.anthropic.com |
| Ayrshare Business | Universal social publishing API (IG/TikTok/LinkedIn/Pinterest/VK/Telegram) | $49/mo | ayrshare.com |
| Meta Graph API | Instagram Graph (non-RF only) | Free API; Meta Business account | developers.facebook.com |
| TikTok Business API | TikTok posts + Shop | Free API; TikTok for Business | developers.tiktok.com |
| VK API | VK posts + VK Маркет | Free; VK developer account | vk.com/dev |
| VK Реклама | VK paid placements + ОРД | Budget-based | ads.vk.com |
| Telegram Bot API | Telegram channel posting | Free | core.telegram.org/bots |
| LinkedIn API | LinkedIn posts | Free (OAuth); 100K+ followers for Publishing API | developer.linkedin.com |
| Pinterest Business API | Pinterest Shopping | Free API | developers.pinterest.com |
| Shopify | Product catalog source | Existing subscription | shopify.com |
| Brand24 / Brand24 Basic | Social listening | $79/mo Basic | brand24.com |
| HypeAuditor | Influencer audience quality scoring | $299/mo Standard | hypeauditor.com |
| LiveDune RU | VK + Telegram analytics (Russian influencers) | ₽1,990/mo (~$22) | livedune.ru |
| Grafana Cloud | Dashboards | Free tier | grafana.com |
| Hetzner CX21 | VPS for n8n + Postgres | €9/mo | hetzner.com |

**Estimated total: ~$550–$650/mo** (excludes ad spend, Shopify subscription)

---

## Directory Structure

```
impl-1/
├── README.md                               # This file
├── .env.example                            # All environment variables
├── docker-compose.yml                      # n8n, postgres, redis, playwright, grafana
├── sql/
│   ├── 001-schema.sql                      # Full schema: posts, comments_dms, products_catalog,
│   │                                       #   influencer_deals, erid_tokens, audit_log
│   └── 002-views.sql                       # engagement by platform, creator ROI, fake-audience rate
├── n8n-workflows/
│   ├── workflow-1-cross-post.json          # Post → adapt per platform → publish
│   ├── workflow-2-social-commerce-sync.json # Shopify catalog → all social shops
│   └── workflow-3-unified-inbox.json       # DM/comment triage → tag → route
├── ai-scripts/
│   ├── caption-generator.ts               # Claude Sonnet 4.6 captions + hashtags per platform
│   ├── reels-script.ts                    # Hook-driven 30s script generator
│   └── influencer-vetter.ts               # HypeAuditor + LiveDune + Haiku classifier
└── scripts/
    ├── setup.sh                           # Full setup (Docker + DB init + n8n import)
    ├── health-check.sh                    # Service + API connectivity checks
    └── erid-register-smm.sh              # Batch ERID registration via ОРД operator API
```

---

## Setup Instructions

### Step 1: Configure Environment

```bash
cp .env.example .env
# Edit .env — fill all REPLACE_ME values
nano .env
```

### Step 2: Start Infrastructure

```bash
./scripts/setup.sh
# OR manually:
docker compose up -d
```

### Step 3: Initialize Database

```bash
docker exec -i smm-postgres psql -U postgres -d smmdb < sql/001-schema.sql
docker exec -i smm-postgres psql -U postgres -d smmdb < sql/002-views.sql
```

### Step 4: Import n8n Workflows

1. Open n8n at http://localhost:5678
2. **Workflows → Import from file** — import each JSON in order:
   - `workflow-1-cross-post.json`
   - `workflow-2-social-commerce-sync.json`
   - `workflow-3-unified-inbox.json`
3. Open each workflow → update credentials (Postgres, Anthropic, Ayrshare, platform tokens)
4. Activate all three workflows

### Step 5: Configure Webhooks

| Platform | Webhook Type | Endpoint |
|----------|-------------|---------|
| Meta Graph | Subscriptions (comments, messages) | `https://YOUR_N8N/webhook/meta-inbox` |
| TikTok | Comment webhooks | `https://YOUR_N8N/webhook/tiktok-inbox` |
| VK | Callback API (comments, messages) | `https://YOUR_N8N/webhook/vk-inbox` |
| Shopify | Product update / create / delete | `https://YOUR_N8N/webhook/shopify-product` |
| Telegram | Bot webhook | `https://YOUR_N8N/webhook/telegram-inbox` |

### Step 6: Verify ERID Setup

```bash
./scripts/erid-register-smm.sh --test
```

---

## Content Publishing Schedule

| Platform | Best Time (MSK) | Frequency | Format |
|----------|----------------|-----------|--------|
| Telegram Channel | 10:00, 19:00 | 1–2x/day | Text + image; video Reels |
| VK | 11:00, 18:00 | 1x/day | Post + carousel |
| Instagram | 12:00, 20:00 (UTC+3) | 1x/day | Reels + carousel (non-RF server) |
| TikTok | 07:00, 17:00 | 1–2x/day | Short video 15–60s |
| LinkedIn | 08:30 Tue–Thu | 3x/week | Professional long-form |
| Pinterest | 14:00 Sat–Sun | 5 pins/week | Product lifestyle images |

---

## Monitoring & Alerts

- **Grafana dashboard:** http://localhost:3000 — engagement by platform, commerce sync lag, ERID compliance rate
- **Telegram alerts:** Bot sends alert when: (1) negative sentiment spike >20% in 30 min, (2) commerce sync fails, (3) ERID token missing on scheduled paid post
- **n8n execution log:** All workflow runs with full node trace at http://localhost:5678/executions
- **Audit log table:** `audit_log` in Postgres records every publish action with ERID token reference

---

## Troubleshooting

| Problem | Solution |
|---------|---------|
| Instagram/TikTok posts blocked from RU server | Ayrshare routes via EU/US infrastructure; ensure `AYRSHARE_REGION=eu` and never run Meta API calls from RF IPs directly |
| VK API rate limit (5 req/s) | Redis rate limiter in WF-1 caps VK calls; increase `VK_RATE_LIMIT_RPS` if you have VK Partner status |
| TikTok Shop product sync fails | TikTok Shop only available for non-RF merchants; set `TIKTOK_SHOP_ENABLED=false` for RF entity accounts |
| ERID token missing warning in Grafana | Run `./scripts/erid-register-smm.sh --backfill` to retroactively register missing tokens |
| Claude Haiku classifies incorrectly | Adjust `HAIKU_SENTIMENT_THRESHOLD` (default 0.4) or tune the system prompt in `ai-scripts/caption-generator.ts` |
| Playwright/Chrome crashes | Increase Docker memory limit for `playwright` service; VK Маркет updates require full browser render |
| Grafana shows no data | Check `GRAFANA_POSTGRES_DS_URL` env var; Grafana reads from Postgres views in `sql/002-views.sql` |
