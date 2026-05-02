# Implementation 2: Multi-Platform Social Targeting API

**Blueprint:** Variant 1 (Meta-Only SMB) EXTENDED — VK Ads + Telegram Ads + LinkedIn + TikTok
**Architecture:** Custom TypeScript + Fastify + PostgreSQL + Redis + BullMQ
**Replaces:** impl-1's n8n dependency with a purpose-built TypeScript API service
**Monthly tooling cost:** ~$0–50 USD (infrastructure only; ad spend separate)

---

## Trade-offs vs impl-1 (n8n)

| Aspect | impl-1 (n8n) | impl-2 (custom TS) |
|--------|-------------|-------------------|
| Setup time | 3–7 days | 7–14 days |
| Ops complexity | Low (GUI workflows) | Medium (code deploys) |
| Customization | Limited by n8n nodes | Full control |
| Performance | Limited by n8n workers | BullMQ scales horizontally |
| Cost at scale | n8n license $24–100/mo | $0 (self-hosted) |
| Observability | n8n logs + Grafana | Pino JSON + any log sink |
| Batch API calls | Manual n8n splits | Native Meta 50-item batching |
| Test coverage | No unit tests | Vitest unit tests included |

**Choose impl-2 when:** You need fine-grained control over API interactions, custom hashing logic, or plan to embed this into a larger Node.js/TypeScript monorepo.

---

## Platforms & 2026 Pricing

| Platform | API | Cost (API) | Ad Minimum |
|----------|-----|-----------|------------|
| Meta Marketing | v20.0 | Free | $1/day |
| VK Ads (VK Реклама) | v5.199 | Free | ₽3 000 deposit |
| Telegram Ads | REST (promote.telegram.org) | Free | €500 deposit; ~€2 CPM |
| LinkedIn Marketing | v202403 | Free | $10/day |
| TikTok Business | v1.3 | Free | $20/day |

---

## Meta RF Legal Caveat

**Meta (Facebook, Instagram) has been blocked in Russia since March 2022.**
Meta was declared an extremist organization by a Russian court.

- **Global campaigns** (US/EU/APAC): Use Meta Marketing API normally. Ensure geo targets exclude `RU`.
- **RU campaigns**: Use `vk` and `telegram` platforms only. The API enforces this:
  `POST /campaigns` with `ru_market: true` and `platforms: ["meta"]` returns HTTP 422.
- This service does not encode or adjudicate legality — it exposes the APIs. Consult Russian legal counsel before any RU-targeted spend.

---

## ФЗ-38 ERID Compliance

All ad materials targeting Russian audiences **must** include an ERID token from an accredited ОРД.

**Automatic ERID flow in this service:**
1. `POST /creatives` with `ru_audience: true` triggers automatic ОРД registration.
2. ERID token is injected into VK/Telegram ad copy: `"Реклама. Erid: 2SDnjXXXXXXX"`.
3. Token and registration status stored in `erid_registrations` table.
4. Monthly impression report submitted by `tg-ads-sync.worker` + `vk-sync.worker`.
5. `v_erid_compliance_status` view shows `MISSING_ERID` for any non-compliant creative.

Fine for non-compliance: up to ₽500 000 per material (ФЗ-38 "О рекламе").

---

## ФЗ-152 Personal Data Compliance

**Audience PII is never stored raw in PostgreSQL.**

- Raw emails/phones arrive at `POST /audiences/custom` and are immediately enqueued to BullMQ.
- The `audience-hasher.worker` hashes them per platform spec and uploads hashes to ad platforms.
- Only SHA-256 hashes are written to `audience_members` table.
- Hashes are automatically purged after `AUDIENCE_RETENTION_DAYS` (default 30 days) via `purge_expired_audience_members()` PostgreSQL function.
- Schedule this function with pg_cron or an external cron: `SELECT purge_expired_audience_members();`

---

## Architecture

```
                    ┌──────────────────────────────────┐
                    │      Fastify HTTP API (:3000)     │
                    │  /campaigns   /audiences          │
                    │  /creatives   /insights  /health  │
                    └──────────────┬───────────────────┘
                                   │
          ┌────────────────────────┼───────────────────────┐
          │                        │                       │
   ┌──────▼──────┐         ┌──────▼──────┐        ┌──────▼──────┐
   │ PostgreSQL  │         │    Redis     │        │   BullMQ    │
   │  campaigns  │         │  (dedup +   │        │  Workers    │
   │  audiences  │         │  BullMQ     │        │             │
   │  insights   │         │  backend)   │        │ meta-sync   │
   │  erid_regs  │         └─────────────┘        │ vk-sync     │
   └─────────────┘                                │ tg-ads-sync │
                                                  │ li-sync     │
   Platform Clients:                              │ aud-hasher  │
   ├── src/clients/meta.ts      (Graph API v20)   └─────────────┘
   ├── src/clients/vk-ads.ts    (VK API 5.199)
   ├── src/clients/telegram-ads.ts (REST)
   ├── src/clients/linkedin.ts  (REST v202403)
   ├── src/clients/tiktok.ts    (Business API v1.3)
   └── src/clients/erid-ord.ts  (ОРД mediator)
```

---

## Quick Start

```bash
# 1. Copy env and fill credentials
cp .env.example .env

# 2. Start dependencies (PostgreSQL + Redis)
docker compose up -d postgres redis

# 3. Apply migrations
docker compose exec postgres psql -U social -d social_targeting < migrations/001_schema.sql
docker compose exec postgres psql -U social -d social_targeting < migrations/002_views.sql

# 4. Install + run
npm install
npm run dev

# 5. Test
npm test
```

---

## API Reference

### POST /campaigns
Create a campaign across selected platforms.

```json
{
  "name": "Spring Sale 2026",
  "objective": "CONVERSIONS",
  "platforms": ["vk", "telegram"],
  "daily_budget_usd": 50,
  "start_date": "2026-04-20",
  "geo_targets": ["RU"],
  "ru_market": true
}
```

### POST /audiences/custom
Upload hashed audience (async, returns 202).

```json
{
  "name": "CRM Customers Q1",
  "platforms": ["vk", "tiktok"],
  "emails": ["user@example.com"],
  "phones": ["+79161234567"]
}
```

### POST /audiences/lookalike

```json
{
  "source_audience_id": "uuid-of-source",
  "platform": "meta",
  "country": "US",
  "ratio": 0.02
}
```

### POST /creatives
Upload creative; triggers ERID registration when `ru_audience: true`.

```json
{
  "name": "VK Banner April",
  "platform": "vk",
  "headline": "Весенние скидки",
  "body_text": "Скидки до 50%!",
  "call_to_action": "SHOP_NOW",
  "destination_url": "https://example.ru/sale",
  "ru_audience": true,
  "advertiser_name": "ООО Ромашка"
}
```

### GET /insights/daily
Unified performance metrics.

```
GET /insights/daily?date_from=2026-04-01&date_to=2026-04-17&platform=vk
```

---

## Workers Schedule

| Worker | Schedule | Purpose |
|--------|----------|---------|
| meta-sync | 06:00 UTC daily | Meta insights batch pull (50/batch) |
| vk-sync | 07:00 UTC daily | VK Ads statistics.get |
| tg-ads-sync | 08:00 UTC daily | Telegram Ads stats + balance alert |
| linkedin-sync | 09:00 UTC daily | LinkedIn Ad Analytics pivot |
| audience-hasher | on-demand | Hash + upload audience members |

---

## Hash Specifications

| Platform | Email | Phone |
|----------|-------|-------|
| Meta | SHA-256(lowercase trim) | SHA-256(digits only, RU: 8→7) |
| VK | SHA-256(lowercase trim) | SHA-256(digits only, RU: 8→7) |
| LinkedIn | SHA-256(lowercase trim) | N/A (email only) |
| TikTok | SHA-256(lowercase trim) | SHA-256(digits only, RU: 8→7) |

All implementations in `src/lib/hash.ts`. Tests in `tests/audience-hash.test.ts`.
