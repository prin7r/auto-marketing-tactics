# Implementation 2: Cognism + Apollo + Bombora + 6sense Enrichment-First ABM

**Architecture:** Variant 8 — Cognism + Apollo Enrichment-First (Wave-05 TOP)
**Stack:** TypeScript + Fastify 5 + PostgreSQL 16 + Redis 7 + BullMQ 5
**No n8n.** All orchestration is native workers + BullMQ queues.
**Monthly cost:** ~$3,800–$9,500/mo (2026 pricing, see below)
**Target:** B2B SaaS, ACV $15K–$60K, 3–15 AEs, EU/Global, GDPR-first

---

## vs. impl-1 (n8n)

| Dimension | impl-1 (n8n) | impl-2 (this) |
|-----------|-------------|---------------|
| Orchestration | n8n self-hosted visual | BullMQ workers (TypeScript) |
| Debuggability | n8n execution log | pino structured logs + BullMQ dashboard |
| Testability | None (n8n JSON) | vitest unit + integration tests |
| Deployment | Docker Compose (n8n+Postgres+Metabase) | Docker Compose (API+Postgres+Redis) |
| Code reuse | Limited (JSON workflows) | Full TypeScript — reuse clients/lib |
| CI/CD fit | Poor | Full (tsc + vitest in CI) |
| Rate limit control | n8n delay nodes (coarse) | p-limit + BullMQ limiter (precise) |

---

## Architecture

```
HTTP Clients                  BullMQ Queues          Workers
─────────────                 ─────────────          ───────
POST /accounts/enrich ──────► cognism-enrich ──────► cognism-enrich.worker
POST /people/find ───────────► apollo-contacts ─────► apollo-contact-finder.worker
POST /scoring/recompute ─────► icp-scorer ──────────► icp-scorer.worker
POST /identity/resolve ──────► (sync, not queued)

Cron (BullMQ repeat)          Workers
────────────────────          ───────
BOMBORA_CRON (02:00 UTC) ───► bombora-surge.worker
SIXSENSE_CRON (02:30 UTC) ──► sixsense-account-scoring.worker

                    Both workers ──► icp-scorer queue (downstream)

PostgreSQL (accounts, people, intent_scores, icp_scores, identity_resolutions, enrichment_log)
Redis (BullMQ queues + job state)
```

### ICP Scoring Formula

Composite 0–100, weights configurable via env:

| Component | Default weight | Source |
|-----------|---------------|--------|
| Firmographic fit | 30% | Cognism employee/revenue/industry vs. ICP targets |
| Intent signal | 25% | Bombora surge (0–100) + 6sense buying-stage map |
| Technographic fit | 20% | Apollo tech stack — target + competitor detection |
| Engagement depth | 15% | First-party: page score × session count |
| Recency decay | 10% | Exponential decay from last signal date |

Tiers: HOT ≥ 70, WARM 40–69, COLD < 40 (configurable).

---

## 2026 Pricing

| Service | 2026 Cost | Notes |
|---------|-----------|-------|
| Cognism Platinum + Intent | $1,750–$3,500/mo | Bombora co-op included at Platinum |
| Apollo.io Professional | $99–$299/seat/mo | 1K enrichment credits/day |
| Bombora Company Surge (direct) | ~$2,000/mo ($24K/year) | Only if NOT using Cognism Intent |
| 6sense (API access tier) | $5,000–$10,000+/mo | Enterprise; API costs extra above base |
| Clearbit Reveal | $200–$600/mo | Pay-per-lookup; HubSpot-owned |
| LinkedIn Sales Navigator Team | $150–$400/seat/mo | For alerts + account search |
| Hetzner CX31 (VPS) | ~€20–30/mo | Postgres + Redis + API server |
| **Total (Cognism+Apollo+Clearbit+infra)** | **~$2,200–$4,700/mo** | Core stack without Bombora direct or 6sense |
| **Total (full stack)** | **~$9,100–$17,100/mo** | All services + LinkedIn seats |

**Practical starting point:** Cognism Platinum (includes Bombora intent) + Apollo Professional + Clearbit Reveal = ~$2,100–$4,400/mo. Add 6sense API only when ACV and budget justify it.

---

## GDPR / CCPA Compliance

- **Legal basis:** B2B legitimate interest (GDPR Recital 47). Data relates to companies and business roles, not private individuals.
- **Opt-out:** `POST /accounts/:domain/opt-out` — honored immediately. Opted-out accounts are excluded from enrichment, scoring, and all API reads.
- **DNC flags:** Cognism `do_not_call` / `do_not_email` flags are persisted and honored. Phone numbers of DNC contacts are never stored.
- **EU contact preference:** Cognism used for EU/UK contacts (TPS/CTPS verified). Apollo for US/APAC only.
- **IP retention:** Identity resolutions expire after 30 days (application-enforced TTL).
- **No personal emails:** Apollo Prospector set to work-domain emails only; `reveal_personal_emails: false`.
- **LinkedIn:** Only official LinkedIn Marketing Developer Platform API. No scraping, no UI automation.

---

## Deploy

### Prerequisites
- Docker + Docker Compose
- API credentials for all services (see `.env.example`)

### One-command start

```bash
cp .env.example .env
# Fill in all API keys
docker compose up -d
# Wait for healthy status
docker compose ps
```

### Apply migrations

```bash
docker exec abm_postgres psql -U abm_user -d abm_db -f /docker-entrypoint-initdb.d/001_schema.sql
docker exec abm_postgres psql -U abm_user -d abm_db -f /docker-entrypoint-initdb.d/002_views.sql
```

Migrations auto-run if placed in the `migrations/` directory (mounted as `docker-entrypoint-initdb.d`).

### Dev mode

```bash
npm install
npm run dev
```

### Tests

```bash
npm test
# With coverage
npm run test -- --coverage
```

---

## API Reference

| Method | Path | Description |
|--------|------|-------------|
| POST | `/accounts/enrich` | Batch enrich domains → firmographics + contacts |
| GET | `/accounts/:domain` | Account record + latest ICP score + intent topics |
| POST | `/accounts/:domain/opt-out` | GDPR/CCPA opt-out |
| POST | `/people/find` | Find contacts at a domain by title/seniority |
| GET | `/people/:domain` | List known contacts for domain |
| GET | `/intent/surging` | Accounts surging on Bombora + 6sense topics |
| GET | `/intent/topics` | Topic velocity heatmap |
| POST | `/scoring/recompute` | Trigger ICP score recomputation |
| GET | `/scoring/summary` | Tier distribution dashboard |
| GET | `/scoring/:domain` | Score history for a domain |
| POST | `/identity/resolve` | Reverse-IP → company (Clearbit + 6sense) |
| GET | `/health` | Service health check |
| GET | `/health/ready` | Kubernetes readiness probe |

---

## Trade-offs

**Why TypeScript workers over n8n:**
- Full test coverage (vitest) — impossible with n8n JSON workflows
- TypeScript type safety on all API responses — catches schema changes at compile time
- BullMQ provides precise rate limiting, dead-letter queues, retry backoff — n8n delay nodes are blunt
- CI/CD integration: `tsc + vitest` runs in any pipeline without a running n8n instance
- Easier horizontal scaling: workers are stateless processes

**Why not a single monolith:**
- Workers and API share DB/Redis but run independently — crash in a worker doesn't take down the API
- BullMQ queues decouple rate-limited API calls from HTTP request latency

**Known limitations:**
- No built-in CRM sync (HubSpot/Salesforce) — add via webhook or reverse-ETL (Census/Hightouch)
- LinkedIn Matched Audience upload is manual batch — no real-time activation
- 6sense pricing ($60K+/year) makes it optional for teams below $3M ARR
