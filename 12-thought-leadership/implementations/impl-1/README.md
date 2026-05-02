# Implementation 1: AI Repurpose Engine — Solo Founder / B2B Exec Dual-Market Stack

**Architecture:** Hybrid V8 (Multi-Channel AI Repurpose Engine) + V5 (VC.ru + Habr + Telegram)
**Blueprint score:** 7.14 blended (Wave 06 matrix — TOP for $200–$2000/mo dual-market persona)
**Type:** n8n self-hosted + Ghost CMS + Claude Opus 4.7 / Sonnet 4.6 + Ayrshare + YandexGPT 5
**Monthly tooling cost:** $384–$620 (2026) — scales with content volume and ad budget
**Target persona:** Solo founder / B2B exec, RU-primary + Global-secondary, 1–2 people
**Tier:** Growth ($200–$2000/mo)

---

## What This Implementation Does

A podcast/webinar-first repurpose engine: record ONE anchor piece per week and
automatically generate 10+ channel-native assets across global and RU platforms.

1. **Ingest** — podcast RSS / Zoom Webinar recording → Whisper transcription → Ghost blog post
2. **Repurpose** — Claude Opus 4.7 long-form → blog post + LinkedIn article + 10-tweet thread
3. **Distribute (Global)** — Ayrshare: Twitter/X thread, LinkedIn, Instagram carousel, Telegram
4. **Distribute (RU)** — SMMplanner: VK, Telegram channels; VC.ru + Habr (semi-auto drafts)
5. **Webinar funnel** — Zoom registration → calendar → email/SMS/Telegram reminders → attendance segment → nurture
6. **Evergreen republisher** — top evergreen posts resurface on a rolling 90-day schedule

**RU market specifics:** VC.ru and Habr have no public write APIs as of 2026 —
workflows generate ready-to-paste drafts and open browser links. Telegram Bot API
fully automated. VK via SMMplanner. Дзен via Ghost RSS → Дзен RSS import (24–48h delay).

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 1 — INGEST & TRANSCRIBE                                       │
│  Podcast RSS feed / Zoom Cloud Recording → n8n schedule trigger      │
│  → OpenAI Whisper API: audio → transcript (JSON + SRT)               │
│  → Claude Opus 4.7: transcript → structured blog post (HTML)         │
│  → Ghost Admin API: create draft post                                 │
│  → Postgres: content_pieces table (anchor record)                    │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 2 — REPURPOSE (workflow-1-podcast-to-all.json)                │
│  Ghost post.published webhook → ai-scripts/repurposer.ts             │
│  → Claude Opus 4.7: blog → LinkedIn long-form article                │
│  → Claude Sonnet 4.6: blog → 10-tweet thread (hook-based)           │
│  → Claude Sonnet 4.6: blog → Instagram carousel (10 slides)          │
│  → ai-scripts/thread-generator.ts: thread quality validation         │
│  → Postgres: distributions table (queued)                            │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 3 — DISTRIBUTE GLOBAL                                         │
│  Ayrshare API:                                                        │
│  • Twitter/X thread (10 tweets, scheduled peak hours)                │
│  • LinkedIn post (approved → auto-publish or manual review)          │
│  • Instagram carousel (slides rendered by Canva Connect or manual)   │
│  • Telegram channel (condensed digest)                               │
│  → Postgres: distributions.status = published                        │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 4 — DISTRIBUTE RU (🇷🇺)                                       │
│  YandexGPT 5: adapt content to RU tone + localize                    │
│  → Telegram Bot API: publish to RU channel(s) automatically          │
│  → SMMplanner API: VK post scheduled                                 │
│  → Ghost RSS → Яндекс.Дзен RSS import (24–48h, auto)                │
│  → n8n: generate VC.ru HTML draft + open vc.ru/new-post link        │
│  → n8n: generate Habr Markdown draft + Telegram alert to author      │
│  → Postgres: distributions.status per platform                       │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 5 — WEBINAR FUNNEL (workflow-2-webinar-funnel.json)           │
│  Zoom Webinar API: new registration webhook                           │
│  → SendGrid / Unisender: calendar invite email                       │
│  → Telegram Bot: opt-in Telegram reminder                            │
│  → -24h, -1h reminders (n8n Wait nodes)                             │
│  → Post-event: segment by attendance (attended / no-show)            │
│  → Attended → nurture seq: replay + slides + CTA to consultation     │
│  → No-show → "missed it" replay email                                │
│  → Postgres: webinars + webinar_registrants tables                   │
└──────────────────────────────────────────────────────────────────────┘
                 │
                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│  STAGE 6 — EVERGREEN REPUBLISHER (workflow-3-evergreen-republisher)  │
│  Weekly cron: top content_pieces by engagement_score                 │
│  → Skip if reshared < 90 days ago                                    │
│  → Claude Haiku 4.5: generate fresh angle / updated intro            │
│  → Ayrshare + SMMplanner: re-schedule across all channels            │
│  → Postgres: distributions.reshare_count++                           │
└──────────────────────────────────────────────────────────────────────┘
```

---

## Workflow Files

| File | Trigger | Purpose |
|------|---------|---------|
| `workflow-1-podcast-to-all.json` | Podcast RSS / Ghost webhook | Transcribe → repurpose → distribute |
| `workflow-2-webinar-funnel.json` | Zoom Webinar registration | Register → remind → segment → nurture |
| `workflow-3-evergreen-republisher.json` | Weekly cron (Monday 09:00 MSK) | Resurface evergreen content |

---

## AI Scripts

| File | Model | Purpose |
|------|-------|---------|
| `ai-scripts/repurposer.ts` | Claude Opus 4.7 + Sonnet 4.6 | Master repurpose engine |
| `ai-scripts/thread-generator.ts` | Claude Sonnet 4.6 | Blog → 10-tweet thread with hooks |
| `ai-scripts/webinar-slide-gen.ts` | Claude Opus 4.7 | Topic + transcript → slide outline |

---

## Infrastructure

| Service | Container | Port | Notes |
|---------|-----------|------|-------|
| n8n | `n8n:1.40.0` | 5678 | Workflow engine |
| PostgreSQL | `postgres:16` | 5432 | Central data store |
| Redis | `redis:7` | 6379 | n8n queue mode |
| Ghost | `ghost:5-alpine` | 2368 | Blog / SEO base |
| Grafana | `grafana/grafana:10.4.0` | 3000 | Content ROI dashboards |

**Recommended VPS:** Hetzner CX31 (4 vCPU, 8GB RAM) ~$14/mo.
Russian alternative: Selectel Москва 4 vCPU / 8 GB ~₽1,200/mo (2026).

---

## Monthly Cost Breakdown (2026)

| Item | Cost | Currency | Notes |
|------|------|----------|-------|
| VPS (Hetzner CX31) | $14 | USD | All containers |
| Claude Opus 4.7 API | $60–120 | USD | Long-form repurpose + webinar slides (use sparingly) |
| Claude Sonnet 4.6 API | $30–60 | USD | Threads, LinkedIn, carousel captions |
| Claude Haiku 4.5 API | $3–8 | USD | Evergreen intros, short rewrites |
| OpenAI Whisper API | $6–15 | USD | ~10h audio/month @ $0.006/min |
| YandexGPT 5 Pro API | ₽3,000–6,000 | RUB | RU-language localization (~$33–66) |
| Ayrshare Pro | $50 | USD | 15 social profiles, Twitter/X + LinkedIn + IG + TG |
| SMMplanner Старт | ₽990 | RUB | VK + Telegram RU scheduling (~$11) |
| Ghost self-hosted | $0 | USD | Free (self-hosted) |
| Zoom Webinar 100 | $79 | USD | Up to 100 attendees/webinar |
| Typefully (X scheduling) | $19 | USD | Twitter/X thread analytics + scheduling |
| SendGrid Essentials | $19.95 | USD | Webinar email sequences (40K emails/mo) |
| Grafana Cloud Free | $0 | USD | Up to 3 users |
| **Total** | **~$384–$439** | **USD** | Mid-estimate/mo (2026) |

**RU-market savings variant:** Drop Ayrshare, use SMMplanner Pro (₽2,500/mo ≈ $27) +
manual LinkedIn. Saves ~$42/mo. Suitable if RU is 100% of audience.

---

## RU Market Variants (🇷🇺)

| Global Tool | Russian Equivalent | API Available | Notes |
|-------------|-------------------|---------------|-------|
| Ayrshare (Twitter/X) | SMMplanner (VK/TG) | Yes | Both used in this impl |
| Zoom Webinar | Яндекс.Телемост | Partial API | Good for RU audiences; invite via YandexID |
| SendGrid | Unisender | Yes | ₽-billing, .ru deliverability |
| Ghost | Телетайп (Teletype) | REST API | Free, great for RU long reads |
| Medium | VC.ru, Habr | No write API (2026) | Manual paste from n8n-generated draft |
| Substack | Дзен (Яндекс) | RSS import only | 24–48h delay |
| Twitter/X | Telegram channels | Bot API | Automated via n8n |
| LinkedIn | TenChat | Partial | TenChat API in private beta (2026) |
| Typefully | Combot | — | Combot analytics for Telegram |

---

## Quick Start

```bash
# 1. Configure
cp .env.example .env
# Fill all required keys (see .env.example inline comments)

# 2. Spin up infrastructure
./scripts/setup.sh

# 3. Verify health
./scripts/health-check.sh

# 4. Apply DB schema
# Already applied via docker-entrypoint-initdb.d — verify with:
# docker exec -it tl-postgres psql -U tl -d tldb -c "\dt"

# 5. Import n8n workflows
# Open http://localhost:5678 → Workflows → Import from File
# Import: n8n-workflows/workflow-1-podcast-to-all.json
# Import: n8n-workflows/workflow-2-webinar-funnel.json
# Import: n8n-workflows/workflow-3-evergreen-republisher.json

# 6. Configure Ghost webhook
# Ghost Admin → Integrations → Add custom integration → Add webhook
# Event: post.published  URL: http://localhost:5678/webhook/ghost-publish-tl

# 7. Configure Zoom webhook (Zoom Marketplace app)
# Event: webinar.registration_created  URL: http://localhost:5678/webhook/zoom-webinar-reg

# 8. Generate eRID token for Russian promo posts
./scripts/erid-for-promo-posts.sh
```

---

## Platform API Notes (2026)

### X (Twitter) API
- **Free tier:** 500 writes/mo only. Zero analytics access.
- **Basic tier ($100/mo):** 10K tweets/mo. Analytics limited.
- **Recommendation:** Use Ayrshare or Typefully — they absorb API costs in their pricing.
  Do NOT build direct X API integrations at this budget tier.

### Reddit API
- Commercial use: $0.24/1K API calls.
- Automated post submission = ban risk regardless of API tier.
- **Recommendation:** F5Bot (free) for keyword monitoring. Manual posts only.
  This impl excludes Reddit automation entirely.

### VC.ru / Habr
- No public write APIs as of April 2026.
- Workflow generates formatted HTML/Markdown draft + opens browser to create page.
- Estimated manual time: 5–10 min per post (copy-paste + tag selection).

### Яндекс.Дзен
- RSS import only. Configure at: zen.yandex.ru/settings → Sources → Add RSS.
- Content appears within 24–48 hours automatically.

### eRID (Реестр интернет-рекламы)
- Required for all paid promotional posts in Russia since September 2023.
- Use `scripts/erid-for-promo-posts.sh` to generate tokens via ОРД API.
- Organic content does not require eRID.

---

## Known Gaps / Trade-offs

- **Habr write API** is unofficial — n8n generates a draft and sends to Telegram for manual paste
- **VC.ru** requires manual cross-posting; workflow opens vc.ru/new in n8n HTTP node
- **Canva Connect** requires Enterprise ($30+/user/mo) for API; fallback: generate slide text, render manually
- **Dzen RSS** sync has 24–48h delay — not for time-sensitive content
- **Instagram carousel** rendering: n8n generates slide outlines; actual image rendering requires Canva or manual
- **Zoom Webinar 100** plan ($79/mo) caps at 100 attendees — upgrade to Zoom Webinar 500 ($149/mo) at scale
- **YandexGPT 5 Pro** requires Yandex Cloud account with RU billing; not available with non-RU cards directly
- **TenChat API** is in private beta as of 2026 — excluded; monitor for GA release
