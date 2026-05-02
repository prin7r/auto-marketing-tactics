# Implementation 2: Custom TypeScript ABM/EBM Personalization Engine

**Architecture:** Statsig-First PLG × GrowthBook OSS × Mutiny-style personalization
**Stack:** TypeScript + Fastify + PostgreSQL 16 + Redis 7 + BullMQ
**Type:** Custom API service — no n8n, no low-code
**Monthly cost (2026):** ~$1,700–$5,800/mo (see breakdown)
**Target:** B2B SaaS, product-led growth, 50–2,000 target accounts, global market

> **vs impl-1:** impl-1 is n8n workflow orchestration + HubSpot glue. impl-2 is a
> fully custom TypeScript microservice with direct SDK integrations, server-side
> flag evaluation, and a unified HTTP API that any front-end or CDN edge function
> can call. No n8n dependency, no HubSpot lock-in.

---

## What This Implementation Does

A single Fastify API service that:

1. **Evaluates feature flags server-side** — Statsig gate check + GrowthBook
   feature value in one `/flags/evaluate` call; results are consistent within
   a request because both SDKs are held in-process.

2. **Orchestrates experiment lifecycle** — POST `/experiments` registers an
   experiment in both Statsig (traffic split / SPRT sequential testing) and
   GrowthBook (Bayesian analysis + warehouse-native results). Nightly BullMQ
   worker pulls results and stores unified lift snapshots.

3. **Personalizes page content account-by-account** — POST `/personalize` takes
   an anonymous ID + domain, enriches via Clearbit Reveal + Demandbase, reads
   the ABM tier from the DB, calls Mutiny for a variant, merges custom DB rules,
   and returns a ready-to-render experience object (hero, CTA, pricing tier) in
   <100ms p99.

4. **Identifies anonymous visitors** — POST `/accounts/identify` takes an IP,
   hashes it immediately (ФЗ-152 / GDPR), resolves the company via Clearbit,
   enriches with Demandbase buying stage, and persists with a configurable
   DATA_RETENTION_DAYS TTL.

5. **Manages ABM segments** — POST `/segments` creates Tier1/Tier2/Tier3/LAL
   segments, bulk-upserts domain memberships, and optionally syncs to Terminus
   for LinkedIn/Meta/Google co-targeting.

6. **Forwards events to RudderStack** — POST `/events` (track / identify / page)
   with DNT + opt-out enforcement before forwarding to the data pipeline.

---

## Architecture

```
Browser / CDN Edge Function
        │
        ▼
┌───────────────────────────────────────────────────────────┐
│               Fastify API  :3000                          │
│                                                           │
│  GET  /health                                             │
│  POST /flags              ← create flag (GB + DB)         │
│  GET  /flags/evaluate     ← server-side eval (Statsig+GB) │
│  POST /experiments        ← create (GB + Statsig + DB)    │
│  GET  /experiments/:id/results                            │
│  POST /personalize        ← Clearbit+Demandbase+Mutiny    │
│  POST /accounts/identify  ← IP→company (hashed IP)        │
│  POST /segments           ← ABM tier + Terminus sync      │
│  POST /events             ← RudderStack forward           │
└───────────────────┬───────────────────────────────────────┘
                    │
        ┌───────────┼───────────┐
        ▼           ▼           ▼
   PostgreSQL 16  Redis 7   BullMQ Workers
   (experiments, (rate limit, (experiment-stats
    assignments,  dedup,       identity-resolver
    segments,     session      audience-sync
    pers_sessions cache)       cohort-analyzer)
    account_idents)
        │
        ├── Statsig Node SDK (in-process)
        ├── GrowthBook SDK (in-process) + GB API (management)
        ├── Mutiny REST API
        ├── Clearbit Reveal REST API
        ├── Demandbase Account Intelligence API
        ├── Terminus ABM Hub API
        └── RudderStack Node SDK → data warehouse
```

---

## Trade-offs vs impl-1 (n8n)

| Dimension | impl-1 (n8n) | impl-2 (Custom TS) |
|-----------|-------------|-------------------|
| Operational complexity | Low (n8n GUI) | Medium (deploy TypeScript app) |
| Latency | 200–800ms (webhook chain) | <50ms (in-process SDKs) |
| Flag evaluation consistency | Per-node, possible race | Per-request, deterministic |
| Customisation ceiling | n8n node limits | Unlimited |
| Observability | n8n execution log | Pino structured logs → any sink |
| HubSpot dependency | Yes | No |
| Cost at scale | n8n Pro $50/mo + HubSpot $890/mo | Infra only |
| RU market adaptation | Hard (HubSpot locked) | Easy (swap client modules) |

---

## Quick Start

```bash
# 1. Copy directory to server
cp -r impl-2/ user@your-server:~/abm-impl-2/

# 2. Configure environment
cp .env.example .env
# Edit .env — fill all REPLACE_ME values

# 3. Start all services
docker-compose up -d

# 4. Apply migrations (auto-applied via docker-entrypoint-initdb.d on first start)
# Manual apply:
docker exec -i $(docker-compose ps -q postgres) \
  psql -U abm -d abm_personalization < migrations/001_schema.sql
docker exec -i $(docker-compose ps -q postgres) \
  psql -U abm -d abm_personalization < migrations/002_views.sql

# 5. Verify
curl http://localhost:3000/health
```

---

## Development

```bash
npm install
npm run dev         # tsx watch — hot reload

# Run tests (no external dependencies — all mocked)
npm test

# Type check
npm run lint
```

---

## API Reference

### POST /personalize
```json
{
  "anonymousId": "anon-abc123",
  "domain": "acme.com",
  "pageUrl": "https://yoursite.com/",
  "dnt": "0"
}
```
Response:
```json
{
  "heroHeadline": "The enterprise platform your team deserves",
  "ctaText": "Book a demo",
  "ctaUrl": "/demo",
  "pricingTier": "enterprise",
  "personalized": true,
  "reason": "mutiny",
  "segment": "tier1"
}
```

### GET /flags/evaluate?flagKey=new_pricing&userId=u123
```json
{
  "flagKey": "new_pricing",
  "statsig": { "enabled": true, "variant": "treatment" },
  "growthbook": { "value": true }
}
```

### POST /accounts/identify
```json
{ "ip": "1.2.3.4", "anonymousId": "anon-xyz", "dnt": "0" }
```

---

## Workers

| Worker | Queue | Schedule | Purpose |
|--------|-------|----------|---------|
| experiment-stats | `experiment-stats` | Nightly (CRON) | Pull GB + Statsig results → DB |
| identity-resolver | `identity-resolver` | On-demand | Async Clearbit+DB enrichment |
| audience-sync | `audience-sync` | On-demand | Push ABM tiers → Terminus/ad platforms |
| cohort-analyzer | `cohort-analyzer` | On-demand | Segment × conversion analysis |

---

## Database Views

| View | Purpose |
|------|---------|
| `v_experiment_lift_weekly` | Variant lift vs control, weekly, 90-day window |
| `v_abm_funnel_by_tier` | Tier1/2/3/LAL funnel: identified→segmented→personalized→converted |
| `v_personalization_ctr` | CTR by variant + segment, rolling 30 days |
| `v_audience_sync_status` | Latest sync status per tier + ad platform |

---

## Cost Breakdown (2026)

| Component | Monthly Cost (USD) |
|-----------|-------------------|
| Statsig free tier (up to 1M events/mo) | $0 |
| Statsig Pro (1M+ events, CUPED, SPRT) | $300–$1,200 |
| GrowthBook OSS (self-hosted) | $0 |
| GrowthBook Pro ($20/user/mo, optional) | $60–$200 |
| Mutiny Growth tier | $1,500–$4,000 |
| Demandbase Account Intelligence | ~$4,200/mo ($50k/yr) |
| Terminus ABM Hub | ~$2,500/mo ($30k/yr) |
| Clearbit Reveal Business | ~$1,000/mo ($12k/yr) |
| RudderStack (self-hosted or Cloud Starter) | $0–$750 |
| Hetzner CX32 (4 vCPU, 8 GB, app + workers) | $25 |
| **TOTAL (minimal: GB OSS only, no Mutiny)** | **~$350/mo** |
| **TOTAL (standard: Statsig Pro + Mutiny + Clearbit)** | **~$3,000/mo** |
| **TOTAL (full: all tools at growth tier)** | **~$5,800/mo** |

> Demandbase + Terminus are annual contracts; monthly figures are amortised.
> Mutiny requires a paid contract — no free tier as of April 2026.

---

## Privacy / Compliance

### ФЗ-152 (Russia)
- Raw IP addresses are **never stored**. `revealByIP()` in `src/clients/clearbit.ts`
  computes `SHA-256(ip)` before any DB write or log line.
- Account data is stored with `expires_at = NOW() + DATA_RETENTION_DAYS` (default 180).
- `purge_expired_identifications()` PL/pgSQL function in `001_schema.sql` — schedule
  via `pg_cron` or run nightly via cron.
- RU substitutes: Kontur.Fokus (replace Clearbit) + Mindbox/Flocktory (replace Mutiny)
  + AmoCRM (replace CRM layer).

### GDPR / CCPA
- `DNT: 1` header or `dnt: "1"` body param → `/personalize`, `/accounts/identify`,
  and `/events` all return early with no enrichment, no storage, no RudderStack call.
- `optOut: true` in event payload — events dropped before forwarding.
- `RESPECT_DNT=true` env (default) enforces the above globally.
- PII redaction in Pino logger: `ip`, `ipAddress`, `email` fields are censor-replaced
  with `[REDACTED]` in structured logs.

---

## RU Market Gap

| Global Tool | Russian Substitute | Gap |
|-------------|-------------------|-----|
| Clearbit Reveal | Kontur.Fokus API | Lower IP→company resolution accuracy |
| Mutiny | Flocktory Personalize | Less ML depth, no Salesforce/HubSpot native |
| Demandbase | No equivalent | Full ABM intent data gap |
| Terminus | No equivalent | ABM hub, ad co-targeting gap |
| Statsig | Яндекс.Метрика Эксперименты | No CUPED, no sequential testing |

Swap is clean: replace `src/clients/*.ts` modules — HTTP API surface stays identical.
