# impl-1: Dual-Market Affiliate/Referral — Impact.com + Admitad + PartnerStack + Refersion

**Blueprint:** Dual-Market RU+Global  
**Tier:** $300–$3,000/mo operational cost (2026)  
**Persona:** D2C SMB (Shopify brand, $500k–$5M GMV) + B2B SaaS (recurring, $1–20M ARR)  
**Score:** V9 "Dual-Market RU+Global" = 7.17/10 weighted (Wave 06) — highest score among SMB-accessible stacks  
**Selected From:** Wave 05 Architecture Variant 9; confirmed by Wave 06 persona re-weighting for dual-market operators

---

## What This Builds

A self-hosted, n8n-orchestrated affiliate & referral platform covering both RU and global markets:

- **n8n** — all automation: onboarding, postback verification, payout orchestration
- **PostgreSQL** — canonical store: partners, clicks, conversions, commissions, payouts, fraud flags
- **Redis** — velocity counters, idempotency keys, postback deduplication
- **Grafana** — real-time dashboard: EPC, fraud rate, partner LTV, payout schedule
- **Partner portal stub** (Tolt-like OSS) — lightweight self-hosted partner dashboard
- **Impact.com** — global affiliate network + API payout rails
- **Admitad** — RU/CIS affiliate network (publisher + advertiser API)
- **CJ Affiliate (Commission Junction)** — secondary global network (Web Services API)
- **PartnerStack** — B2B SaaS partner relationship management
- **Refersion** — D2C Shopify-native affiliate tracking
- **Stripe Connect** — global USD/EUR affiliate payouts
- **YooKassa (ЮКасса)** — RU RUB affiliate payouts
- **Claude Haiku 4.5** — AI fraud scoring for edge cases
- **HubSpot / amoCRM** — dual CRM: HubSpot for global, amoCRM for RU

**Note:** Google Affiliate Network (GAN) is defunct since 2013. Do not integrate it. Impact.com (Radius) absorbed most of its publisher inventory.

---

## Architecture

```
                        ┌─────────────────────────────────────────────┐
                        │              PARTNER PORTAL (Tolt OSS stub) │
                        │   Dashboard · Links · Payouts · Reports      │
                        └──────────────────┬──────────────────────────┘
                                           │ REST API
                        ┌──────────────────▼──────────────────────────┐
                        │                 n8n (core automation)        │
                        │  WF-1: Onboarding  WF-2: Postback Verify     │
                        │  WF-3: Payout                                 │
                        └─────┬───────────────┬──────────────────┬────┘
                              │               │                  │
              ┌───────────────▼──┐  ┌─────────▼────────┐  ┌────▼──────────────┐
              │  PostgreSQL       │  │  Redis            │  │  Grafana           │
              │  partners         │  │  velocity keys    │  │  dashboards        │
              │  clicks           │  │  idempotency      │  │  fraud rate        │
              │  conversions      │  │  postback dedup   │  │  LTV/EPC           │
              │  commissions      │  └───────────────────┘  └────────────────────┘
              │  payouts          │
              │  fraud_flags      │
              │  audit_log        │
              └───────────────────┘

    NETWORKS                          CRM                      PAYOUT RAILS
    Impact.com ◄────── n8n ──────► HubSpot (global)           Stripe Connect (USD/EUR)
    Admitad RU ◄────── n8n ──────► amoCRM (RU)                YooKassa (RUB)
    CJ Affiliate ◄──── n8n
    PartnerStack ◄───── n8n
    Refersion ◄──────── n8n

    AI LAYER
    ai-scripts/fraud-detector.ts  ──► Claude Haiku 4.5 (edge cases)
    ai-scripts/commission-calculator.ts  ──► tiered + LTV bonuses
    ai-scripts/referral-link-gen.ts  ──► UTM + Bitly/Rebrandly wrapping
```

---

## Directory Structure

```
impl-1/
├── README.md                              ← this file
├── .env.example                           ← all API keys / config
├── docker-compose.yml                     ← n8n + postgres + redis + grafana + portal
├── n8n-workflows/
│   ├── workflow-1-partner-onboarding.json ← form → Impact/Admitad + welcome email
│   ├── workflow-2-postback-verify.json    ← CPA postback → HMAC → fraud → approve
│   └── workflow-3-payout.json            ← monthly statements → reconcile → payout
├── ai-scripts/
│   ├── fraud-detector.ts                  ← velocity + IP + fingerprint + Claude Haiku 4.5
│   ├── commission-calculator.ts           ← tiered + LTV-based bonuses
│   └── referral-link-gen.ts              ← UTM + Bitly/Rebrandly wrapping
├── scripts/
│   ├── setup.sh                           ← bootstrap environment
│   ├── health-check.sh                    ← service readiness probe
│   └── tax-export-1099-ndfl.sh           ← US 1099 + RU 6-НДФЛ export skeletons
└── sql/
    ├── 001-schema.sql                     ← canonical schema
    └── 002-views.sql                      ← LTV, fraud rate, payout schedule views
```

---

## Cost Breakdown (2026)

| Component | Monthly Cost (USD) |
|-----------|-------------------|
| n8n (self-hosted, 1 vCPU / 2 GB VPS) | $6–12 (Hetzner CX22) |
| PostgreSQL (same VPS or managed) | $0–20 |
| Redis (same VPS) | $0 |
| Grafana OSS (same VPS) | $0 |
| Partner portal stub (same VPS) | $0 |
| Impact.com (Starter — action-based fee) | ~$500–800 platform fee + network % |
| Admitad (publisher side, % of sales) | 2–7% of CPA volume, no platform fee |
| CJ Affiliate (network fee) | negotiated; ~$500 setup + % |
| PartnerStack (Starter) | $500/mo (2026) |
| Refersion (Basic) | $299/mo (2026) |
| Bitly/Rebrandly (link wrapping) | $29–79/mo |
| Claude Haiku 4.5 (fraud inference) | $5–30/mo depending on volume |
| Stripe Connect fees | 0.25% per payout disbursement |
| YooKassa fees | 3.5% per transaction (RU) |
| **Minimal viable (n8n + Admitad + Refersion)** | **~$330/mo** |
| **Full dual-market stack** | **~$1,500–2,500/mo** |

---

## Quick Start

```bash
# 1. Clone / copy this impl-1 directory
cp .env.example .env
# Fill all required keys in .env

# 2. Bootstrap
chmod +x scripts/setup.sh && ./scripts/setup.sh

# 3. Start services
docker compose up -d

# 4. Health check
./scripts/health-check.sh

# 5. Import n8n workflows
# Open http://localhost:5678 → Settings → Import → select each JSON

# 6. Apply SQL schema
docker compose exec postgres psql -U affiliate -d affiliate_db -f /docker-entrypoint-initdb.d/001-schema.sql
docker compose exec postgres psql -U affiliate -d affiliate_db -f /docker-entrypoint-initdb.d/002-views.sql
```

---

## Key API Shapes

### Impact.com

- Base URL: `https://api.impact.com/Mediapartners/{AccountSid}/`
- Auth: HTTP Basic — `AccountSid:AuthToken` (x-api-token header for newer endpoints)
- Partner create: `POST /Partners` — `{ partnerEmail, partnerName, programId }`
- Conversion report: `GET /Conversions` — `?startDate=&endDate=&campaignId=`
- Payout request: `POST /Payouts` — `{ partnerId, amount, currency }` — TODO: verify exact endpoint shape against Impact API v22+
- Postback signature: `X-Impact-Signature` header — HMAC-SHA256 of raw body with shared secret

### Admitad

- Base URL: `https://api.admitad.com/`
- Auth: OAuth2 client_credentials — scope `advcampaigns manage_advcampaigns`
- Advertiser campaigns: `GET /advcampaigns/` — returns campaign list
- Publisher stats: `GET /statistics/actions/` — action/conversion log
- Postback: query param `postback_key` or server-to-server action tracking
- Payment: `POST /payments/create/` — TODO: verify exact shape against Admitad API v3

### CJ Affiliate (Commission Junction)

- Base URL (REST): `https://developers.cj.com/` (GraphQL gateway) or `https://commission-detail.api.cj.com/`
- Auth: Bearer token — Personal Access Token from CJ Account Manager
- Commissions: `GET /reporting/commissions` — `?date-type=event&start-date=&end-date=&publisher-id=`
- Publisher lookup: CJ Web Services `https://pubservices.cj.com/` — SOAP/REST hybrid

### PartnerStack

- Base URL: `https://api.partnerstack.com/api/v2/`
- Auth: HTTP Basic — `public_key:private_key`
- Partner create: `POST /partnerships` — `{ email, name, group_key }`
- Deal create: `POST /deals`
- Payout: `GET /payments` to retrieve statements

### Refersion

- Base URL: `https://api.refersion.com/`
- Auth: `X-Refersion-Key: <api_key>` header
- Affiliate register: `POST /affiliates` — `{ email, first_name, last_name }`
- Tracking link: `GET /affiliates/{id}/offer_links`
- Conversion: webhook `POST /conversions/register`

---

## Fraud Defense Layers

| Layer | Mechanism |
|-------|-----------|
| HMAC verification | All postbacks validated before touching DB |
| IP allowlist | Impact/Admitad server IPs whitelisted; reject others |
| Velocity cap | > 3× median CVR in 24h rolling window → hold |
| Device fingerprint | Click device ≠ conversion device → review queue |
| Cookie stuffing | Last-click window capped 7 days; same-session first-click wins |
| Coupon abuse | Single-use codes tied to partner ID |
| Chargeback feedback | Chargebacks trigger affiliate audit |
| Claude Haiku 4.5 | Edge cases: anomalous timing, proxy chains, geo inconsistency |

---

## Tax Compliance

- **US:** 1099-NEC generated for affiliates paid ≥ $600/year — skeleton in `scripts/tax-export-1099-ndfl.sh`
- **RU:** 6-НДФЛ reporting for RU-resident affiliates — skeleton in same script; YooKassa handles НДС for marketplace transactions
- Partner onboarding collects W-9 (US) or ИНН (RU) at registration

---

## Gaps & Known Limitations

- Impact.com Starter plan does not include FraudShield — use ai-scripts/fraud-detector.ts as substitute
- Admitad advertiser API access requires account approval (5–7 business days)
- CJ SOAP endpoints are deprecated; migration to GraphQL API is in progress (TODO: verify timeline with CJ)
- PartnerStack group routing for dual-currency programs requires custom webhook logic (included in WF-1)
- YooKassa mass payout (`POST /payouts`) requires separate enabled product in dashboard — not default
- 6-НДФЛ skeleton produces CSV only; full XML submission requires FNS-licensed software
