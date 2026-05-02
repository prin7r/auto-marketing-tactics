# Implementation 2: Custom TypeScript Thought-Leadership Engine

**Architecture:** Hybrid V8 AI Repurpose × V5 VC.ru+Habr+Telegram  
**Type:** Pure TypeScript — Fastify + BullMQ + PostgreSQL + Redis  
**Model:** Claude Sonnet 4.6 ONLY (no GPT-4/3.5, no Opus for execution)  
**Monthly tooling cost:** $420–$680 (2026) — see breakdown below  
**Target persona:** Solo founder / B2B exec, RU-primary + Global-secondary  

---

## vs impl-1 Trade-offs

| Concern | impl-1 (n8n) | impl-2 (this) |
|---------|-------------|---------------|
| Vendor lock-in | n8n self-hosted | Zero — pure TypeScript |
| Debuggability | n8n visual + limited logs | Pino structured logs, Vitest tests |
| Throughput | n8n queue bottleneck | BullMQ workers, horizontal scale |
| Code review | n8n JSON blobs | Git-diffable TypeScript |
| Custom logic | n8n Function node hacks | First-class TypeScript |
| Deployment | Docker Compose (same) | Docker Compose (same) |
| RU platform drafts | n8n HTTP + Telegram alert | Same + vcru/habr clients |

**When to pick impl-2:** you want a real codebase you can extend, test, and deploy
without touching a GUI. When to pick impl-1: you prefer no-code visual workflows.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Fastify HTTP API (:3000)                                        │
│  POST /repurpose    POST /posts    POST /podcasts/episode        │
│  POST /webinars     POST /youtube/upload  GET /engagement        │
└────────────────────────┬────────────────────────────────────────┘
                         │ enqueue jobs
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  BullMQ Workers (Redis)                                          │
│  repurposer.worker      — Claude Sonnet 4.6 fan-out             │
│  cross-poster.worker    — rate-limited platform dispatch        │
│  engagement-collector   — daily pull from all platform APIs     │
│  podcast-transcoder     — Transistor upload + show notes        │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  Platform Clients                                                │
│  LinkedIn  •  VC.ru  •  Habr  •  Telegram  •  X (Twitter)      │
│  Reddit  •  YouTube  •  Transistor.fm  •  Zoom                  │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│  PostgreSQL — posts, repurposes, scheduled_posts,               │
│              engagement_daily, podcast_episodes, webinar_sessions│
└─────────────────────────────────────────────────────────────────┘
```

---

## Monthly Cost Breakdown (2026)

| Item | Cost | Notes |
|------|------|-------|
| VPS (Hetzner CX31) | $14 | 4 vCPU, 8 GB RAM |
| Claude Sonnet 4.6 API | $40–80 | Repurpose + show notes |
| X (Twitter) API Basic | $200 | **MINIMUM** — 10K tweets/mo, analytics; free tier = 500 writes/mo, unusable for automation |
| Reddit API | $20–50 | $0.24/1K calls; budget 80–200K calls/mo |
| YouTube Data API v3 | $0 | Free quota (10K units/day) |
| LinkedIn Marketing API | $0 | Requires approved developer app |
| Transistor.fm Starter | $19 | 20K downloads/mo |
| Zoom Webinar 100 | $79 | 100 attendees/webinar |
| Telegram Bot API | $0 | Free |
| PostgreSQL + Redis | $0 | Self-hosted in compose |
| **Total** | **$372–$442** | + VPS |

---

## X API Pricing Warning

**X (Twitter) Basic tier is $200/mo minimum (2026).** Free tier allows only 500
write operations/month — insufficient for any meaningful automation. Factor this
into your budget before enabling the Twitter worker. The $200/mo buys 10K
tweets/month and limited analytics. Pro tier ($5,000/mo) unlocks full analytics.

If X is not in your budget, disable `ENABLE_TWITTER=false` in `.env`.

---

## Legal Note — Russian Platforms (ФЗ-38, eRID)

- **ФЗ-38 "О рекламе"**: All paid/sponsored posts on Telegram channels, VC.ru,
  and Habr must carry an **eRID marker** (токен ОРД) since September 2023.
  Organic editorial content is exempt. See `src/lib/erid.ts` for token helpers.
- **Personal data**: Telegram channel subscriber data processed by Telegram's
  servers is subject to ФЗ-152. Do not store Telegram user IDs beyond what
  analytics require.
- **VC.ru / Habr unofficial API**: Both platforms have no public write API as of
  April 2026. `src/clients/vcru.ts` and `src/clients/habr.ts` use undocumented
  endpoints reverse-engineered from browser traffic. These may break without
  notice. The system generates formatted drafts and sends a Telegram alert to
  the author for manual paste as a fallback.

---

## Quick Start

```bash
cp .env.example .env
# Fill all required keys

docker compose up -d
npm install
npm run migrate
npm run dev

# Repurpose a long-form post
curl -X POST http://localhost:3000/repurpose \
  -H 'Content-Type: application/json' \
  -d '{"content":"Your long blog post here...","title":"My Insight","platforms":["linkedin","twitter","telegram","vcru","habr"]}'

# Check health
curl http://localhost:3000/health
```

---

## Deploy (Production)

```bash
docker compose -f docker-compose.yml up -d --build
# Or on Coolify: point to this repo, set env vars, deploy
```

Recommended: Hetzner CX31 (~$14/mo). Russian alternative: Selectel Moscow
4 vCPU / 8 GB ~₽1,200/mo (2026).
