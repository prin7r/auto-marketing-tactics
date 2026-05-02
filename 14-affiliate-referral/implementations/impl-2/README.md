# impl-2: Dual-Market Affiliate Platform — TypeScript / Fastify / BullMQ

**Blueprint:** Wave 05 TOP — "Dual-Market Impact.com + Admitad"  
**Architecture:** Variant 9 (RU + Global) — TypeScript microservice, NO n8n  
**Stack:** Fastify v5 + PostgreSQL 16 + Redis 7.4 + BullMQ 5  
**Networks:** Impact.com v15, Admitad v3, PartnerStack v2, Everflow v1, Where.is  
**Payouts:** Stripe Connect (USD/EUR) + Tinkoff Business (RUB)  
**Tax:** 1099-NEC (US, ≥ $600/yr) + 6-НДФЛ (RU, quarterly/annual)

---

## Why impl-2 vs. impl-1 (n8n)

| Dimension | impl-1 (n8n) | impl-2 (TypeScript) |
|-----------|-------------|---------------------|
| Control flow | Visual workflow JSON | Code — testable, reviewable, diffable |
| Throughput | ~50 conversions/s (n8n bottleneck) | ~2,000+ conversions/s (Fastify + BullMQ) |
| Click tracking | n8n webhook latency ~200–500ms | Fastify redirect ~5–20ms |
| Fraud scoring | Claude Haiku 4.5 per-postback | Deterministic heuristics + Redis counters |
| Testing | No unit tests | Vitest unit tests for fraud, links, dedup |
| Vendor dependency | n8n license / hosting | Zero proprietary runtime |
| Observability | Grafana dashboards via n8n | Pino structured logs + pg views |
| Ops complexity | Docker + n8n volume mounts | Docker Compose, standard Node.js |

**Choose impl-2 when:** you need sub-50ms redirect latency, reliable deduplication under concurrent postback floods, and a codebase you can test and audit.

---

## Directory Structure

```
impl-2/
├── src/
│   ├── index.ts                         # Fastify app entry, HTTP server
│   ├── config.ts                        # Zod env validation
│   ├── routes/
│   │   ├── health.ts                    # GET /health, GET /health/ready
│   │   ├── partners.ts                  # POST/GET /api/v1/partners[/:id]
│   │   ├── links.ts                     # POST /api/v1/links, GET /l/:code (redirect)
│   │   ├── conversions.ts               # POST /api/v1/conversions (postback), GET
│   │   ├── commissions.ts               # GET /api/v1/commissions, POST .../pay
│   │   └── tax.ts                       # GET /api/v1/tax/1099, GET /api/v1/tax/6ndfl
│   ├── workers/
│   │   ├── index.ts                     # Worker bootstrap + BullMQ schedules
│   │   ├── impact-sync.worker.ts        # Daily Impact.com actions pull
│   │   ├── admitad-sync.worker.ts       # Daily Admitad statistics + actions
│   │   ├── partnerstack-sync.worker.ts  # Partners + rewards sync
│   │   ├── postback-receiver.worker.ts  # HMAC verify, dedup, write conversion
│   │   ├── fraud-detector.worker.ts     # CVR anomaly + datacenter IP scan
│   │   ├── commission-accruer.worker.ts # Nightly commission computation
│   │   └── payout-trigger.worker.ts     # Monthly payout batch
│   ├── clients/
│   │   ├── impact.ts                    # Impact.com REST API v15
│   │   ├── admitad.ts                   # Admitad OAuth2 + advertiser API v3
│   │   ├── partnerstack.ts              # PartnerStack API v2
│   │   ├── everflow.ts                  # Everflow API v1
│   │   ├── where-is.ts                  # Where.is RU network API
│   │   ├── stripe-connect.ts            # Stripe Connect transfers
│   │   └── tinkoff.ts                   # Tinkoff Business API
│   └── lib/
│       ├── short-link.ts                # nanoid + HMAC-SHA256 link generation
│       ├── fraud-score.ts               # Heuristic 0–100 fraud scorer
│       └── logger.ts                    # Pino structured logger
├── migrations/
│   ├── 001_schema.sql                   # All tables (weekly-partitioned clicks)
│   └── 002_views.sql                    # v_partner_ltv, v_commission_ledger, etc.
├── tests/
│   ├── fraud-score.test.ts
│   ├── short-link.test.ts
│   └── postback-dedup.test.ts
├── package.json
├── tsconfig.json
├── .env.example
├── docker-compose.yml
└── Dockerfile
```

---

## Quick Start

```bash
cp .env.example .env
# Fill required values in .env

# Start infra + app
docker compose up -d

# Watch logs
docker compose logs -f app

# Run tests (no Docker needed for unit tests)
npm install
npm test
```

---

## API Endpoints

### Partners
```
POST   /api/v1/partners          # Create in Impact + PartnerStack (parallel)
GET    /api/v1/partners          # List with ?market=ru|global|both
GET    /api/v1/partners/:id      # Unified view + live external data
```

### Short-links
```
POST   /api/v1/links             # Generate branded short-link
GET    /api/v1/links?partner_id= # List partner links with click counts
GET    /l/:code                  # Redirect (5–20ms, async click insert)
```

### Conversions (Postback)
```
POST   /api/v1/conversions       # Receive S2S postback from any network
GET    /api/v1/conversions       # List with ?partner_id, ?network, ?status
```

Network-specific auth:
- **Impact.com:** `X-Impact-Signature: <HMAC-SHA256 hex>` header
- **Admitad:** `?postback_key=<key>` query param
- **PartnerStack/Everflow/Where.is:** rely on IP allowlist (extend as needed)

### Commissions
```
GET    /api/v1/commissions       # Ledger view with period totals
POST   /api/v1/commissions/pay   # Trigger payout (Stripe or Tinkoff)
                                 # ?dry_run=true to preview
```

### Tax Export
```
GET    /api/v1/tax/1099?year=2026         # US 1099-NEC CSV (≥ $600)
GET    /api/v1/tax/6ndfl?year=2026&quarter=1  # RU 6-НДФЛ CSV
```

---

## Fraud Defense

The fraud scorer (`src/lib/fraud-score.ts`) computes a 0–100 score from 8 signals:

| Signal | Weight | Flag |
|--------|--------|------|
| Duplicate click_id | +60 | DUPLICATE_CLICK_ID |
| IP flood ≥ max/hour | +30 | IP_CLICK_FLOOD |
| IP flood ≥ 50% | +12 | IP_CLICK_ELEVATED |
| Datacenter/proxy IP | +20 | DATACENTER_IP |
| CVR > 3× median | +25 | CVR_ANOMALY |
| CVR 66–100% of threshold | +10 | CVR_ELEVATED |
| Device fingerprint mismatch | +15 | DEVICE_MISMATCH |
| Geo mismatch | +10 | GEO_MISMATCH |
| Conversion before click | +40 | CONVERSION_BEFORE_CLICK |
| < 2s click-to-conversion | +20 | INSTANT_CONVERSION |
| > 7 days (outside window) | +15 | STALE_CLICK_WINDOW |

**Verdicts:** 0–29 → clean, 30–69 → hold (manual review), 70–100 → auto-reject.

---

## Commission Rules

Computed nightly by `commission-accruer.worker.ts`:

1. **Base rate**: `COMMISSION_BASE_RATE` (default 10%)
2. **Volume bonus**: +2% if partner had > 50 conversions in the period
3. **Admitad RU bonus**: +1% for Admitad network conversions (incentivize RU market)
4. **US 1099-NEC cap flag**: partners with YTD USD payments ≥ $600 have `cap_applied = true`
   (commissions still accrue; the flag is for tax reporting visibility)

---

## Tax Compliance

### US — 1099-NEC
- **Threshold:** $600 USD/calendar year from affiliate commissions
- **Requirement:** Name, TIN (W-9), total nonemployee compensation in Box 1
- **Deadline:** January 31 of following tax year
- **Export:** `GET /api/v1/tax/1099?year=2026` → CSV → import into tax software or Tipalti

### RU — 6-НДФЛ
- **Scope:** All RU-resident partners (физлица / ИП) paid via Tinkoff Business
- **Filing:** Quarterly (Q1–Q3 + annual) with FNS electronically
- **Export:** `GET /api/v1/tax/6ndfl?year=2026&quarter=1` → CSV
- **Note:** Full XML for FNS requires certified EDF operator (Контур, СБИС, 1С).
  This CSV is the source data for import. The ИНН field is mandatory; collect at registration.
- **НДС:** Tinkoff Business handles НДС automatically for marketplace transactions (ст. 161 НК РФ)

---

## GDPR / Privacy

Click IP addresses are anonymized automatically after `GDPR_IP_ANONYMIZE_AFTER_DAYS` (default 90 days):
- IPv4: zeroed last octet → `192.168.1.0/24`
- IPv6: first 3 groups retained → `2001:db8:cafe::/48`

The anonymization runs nightly via a setInterval in the workers process.

**Russian 152-ФЗ (Personal Data Law):** The `inn_ru` field is treated as personal data. Do not export raw INN values without masking when sharing CSVs externally.

---

## BullMQ Job Schedules

| Worker | Schedule | Purpose |
|--------|----------|---------|
| impact-sync | 02:00 UTC daily | Pull Impact.com actions |
| admitad-sync | 02:30 UTC daily | Pull Admitad actions + statistics |
| partnerstack-sync | 03:00 UTC daily | Sync partners + rewards |
| fraud-detector | Hourly | CVR anomaly scan + datacenter IP refresh |
| commission-accruer | 01:00 UTC daily | Nightly commission computation |
| payout-trigger | 10:00 UTC, 1st of month | Monthly payout batch |
| GDPR anonymizer | Nightly (setInterval) | IP anonymization |

---

## 2026 Pricing

| Component | Monthly Cost (2026) |
|-----------|---------------------|
| Impact.com (mid-market) | $2,000–$3,500 USD |
| Admitad (advertiser platform fee) | ~40,000 RUB (~$440 USD at 1 USD = 90 RUB) |
| PartnerStack (Growth) | $500 USD |
| Everflow (Growth) | $750 USD |
| Where.is (rev-share, no platform fee) | 3–5% of CPA volume |
| Stripe Connect fees | 0.25% per payout |
| Tinkoff Business payouts | 1.5–2.5% per transfer |
| Hosting (2× Hetzner CX31: app + DB) | ~$28 USD |
| **Minimal viable (Impact + Admitad + self-hosted)** | **~$2,500 USD/mo** |
| **Full dual-market stack** | **~$3,800–$5,000 USD/mo** |

Admitad advertiser setup fee: **$0** — Admitad earns on rev-share from publishers, not from advertisers for account creation. The monthly platform/service fee covers account management.

---

## Deployment

### Local Development
```bash
npm install
docker compose up postgres redis -d   # infra only
npm run dev                             # Fastify on :3000 with hot-reload
```

### Production (Docker)
```bash
docker compose up -d                    # app + workers + postgres + redis
docker compose exec postgres psql -U affiliate -d affiliate_db \
  -f /migrations/001_schema.sql
docker compose exec postgres psql -U affiliate -d affiliate_db \
  -f /migrations/002_views.sql
```

### Coolify / Remote Server
1. Push Docker image to registry
2. Set all env vars in Coolify service settings
3. Deploy `app` and `workers` as separate services pointing to shared DB + Redis
4. Configure external PostgreSQL (e.g. Supabase) and Redis (e.g. Upstash) for HA

---

## Known Limitations

- **Admitad:** Advertiser API v3 approval takes 5–7 business days after account registration
- **Tinkoff Business payouts:** `POST /v1/payment/send` requires the "Mass Transfers" product enabled in Tinkoff Business cabinet (separate activation)
- **Where.is:** API base URL/schema is from internal documentation; verify current endpoint structure with account manager before go-live
- **6-НДФЛ XML:** Full FNS-compliant XML requires integration with certified EDF operator; this impl exports CSV source data only
- **Everflow webhook:** Everflow postback signature verification uses network-specific token (extend `conversions.ts` handler for Everflow's `sig` param scheme)
- **Click table partitioning:** New weekly partitions must be created in advance (script in `migrations/001_schema.sql` creates 5 weeks ahead). Add a monthly cron to create future partitions
