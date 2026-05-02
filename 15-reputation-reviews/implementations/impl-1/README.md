# Implementation 1: Multi-Location AI Reputation Hub — n8n-first

**Architecture:** Variant 3 — Multi-Location Local (Birdeye-pattern) + Variant 10 — AI Sentiment + Response Automation  
**Blueprint:** "Dual-Market Reputation Hub" — GBP + Яндекс.Карты + Trustpilot + 2ГИС + Flamp → n8n → AI triage → UGC amplification  
**Persona:** Multi-location service chain (5–50 outlets) or dual-market e-commerce brand  
**Tier:** $200–2000/mo  
**Type:** n8n self-hosted + PostgreSQL + Redis + Playwright scraper + Grafana  
**Monthly cost:** ~$320–850/mo (infra + SaaS, see breakdown below)  
**Target:** RU+Global: retail chains, franchise networks, e-com brands with reviews across Яндекс, 2ГИС, Google, Trustpilot  

---

## What This Implementation Does

A fully automated reputation pipeline that:

1. **Collects reviews** — polls Google Business Profile API, Trustpilot Business API, Яндекс.Бизнес API, 2ГИС Business API; read-only Playwright scraper for Otzovik/iRecommend/Flamp (no official API)
2. **Triages with AI** — every inbound review → Claude Haiku 4.5 sentiment + language detection + topic extraction, Dostoevsky OSS for Russian-language fast pre-filter
3. **Routes automatically** — negative → Zendesk ticket + manager SLA alert; positive → UGC queue for amplification + Testimonial.to push
4. **Requests reviews post-order** — email + SMS (SMSC.ru/Unisender) + WhatsApp → routed to highest-impact platform per customer segment
5. **Generates case studies** — high-NPS customers → Claude Opus 4.7 drafts → HubSpot/Notion approval flow → publish to site
6. **Embeds social proof** — JSON-LD AggregateRating schema auto-refreshed nightly; Testimonial.to widget
7. **Dashboards everything** — Grafana: NPS by location, response SLA, sentiment trend, case study pipeline

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                         REVIEW SOURCES                                   │
│  GBP API   Яндекс.Бизнес   Trustpilot    2ГИС Business                  │
│  (official) (official)     Business API  (official)                      │
│                    +                                                      │
│  Playwright scraper (READ-ONLY, ⚠ ToS risk)                             │
│  → Otzovik, iRecommend, Flamp                                            │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │ new review events (webhook/poll)
                               ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               WORKFLOW 2: Response Triage (n8n)                          │
│                                                                          │
│  Ingest → Deduplicate (Redis) → Dostoevsky pre-filter (RU)              │
│        → Claude Haiku 4.5 sentiment + topic + lang                       │
│        → Score < 3★ ──→ Zendesk ticket + SLA timer                       │
│        → Score ≥ 4★ ──→ UGC queue + Testimonial.to push                 │
│        → Auto-draft response (templates.ts) → human approval queue      │
└──────────────────────────────┬───────────────────────────────────────────┘
                               │
           ┌───────────────────┼────────────────────────┐
           ▼                   ▼                        ▼
  ┌─────────────────┐  ┌──────────────────┐  ┌─────────────────────┐
  │ Negative track  │  │  Positive track  │  │  Neutral track      │
  │ Zendesk + SLA   │  │  UGC amplify →   │  │  Standard response  │
  │ manager alert   │  │  Testimonial.to  │  │  template queue     │
  │ Telegram notify │  │  JSON-LD refresh │  └─────────────────────┘
  └─────────────────┘  └──────────────────┘

┌──────────────────────────────────────────────────────────────────────────┐
│             WORKFLOW 1: Review Request (n8n)                             │
│                                                                          │
│  Order fulfilled (Shopify/WooCommerce/CRM) → delay 3-7 days             │
│  → Platform routing engine (NPS≥8→GBP; segment=B2B→G2; RU→Яндекс)     │
│  → Email (Unisender/Sendgrid) + SMS (SMSC.ru) + WhatsApp (360dialog)   │
│  → Response captured → store in DB                                       │
└──────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────┐
│              WORKFLOW 3: Case Study Generator (n8n)                      │
│                                                                          │
│  NPS ≥ 9 AND LTV > threshold → HubSpot enrichment fetch                 │
│  → Claude Opus 4.7 draft (problem / solution / ROI / quote)             │
│  → HubSpot + Notion approval stage → published → site + sales deck      │
└──────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────┐
│                   GRAFANA DASHBOARDS                                     │
│  • Aggregate NPS by location / product / channel                        │
│  • Response SLA (target <4h negative, <24h positive)                    │
│  • Sentiment trend (30d rolling) — RU vs Global split                   │
│  • Case study pipeline: sourced → drafted → approved → published        │
│  • Review volume by platform (GBP / Яндекс / Trustpilot / 2ГИС / Flamp)│
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Stack

| Layer | Tool |
|-------|------|
| Orchestration | n8n 1.42+ self-hosted |
| Consumer reviews (Global) | Google Business Profile API v1, Trustpilot Business API, Yelp Fusion API |
| Consumer reviews (RU) | Яндекс.Бизнес API, 2ГИС Business API, Flamp (scraper), Yotpo (e-com) |
| Read-only scrapers ⚠ | Otzovik, iRecommend (Playwright, no official API) |
| B2B reviews | G2 Partner API, Testimonial.to |
| Review requests | Unisender (email/SMS RU), Sendgrid (email Global), 360dialog (WhatsApp) |
| AI sentiment | Claude Haiku 4.5 (multilang), Dostoevsky (RU OSS, fast pre-filter) |
| AI case studies | Claude Opus 4.7 |
| CRM / approvals | HubSpot CRM |
| Support ticketing | Zendesk |
| Docs / approval flow | Notion API |
| Social proof widget | Testimonial.to |
| Schema markup | JSON-LD AggregateRating (review-schema-jsonld.ts) |
| Database | PostgreSQL 16 |
| Queue / dedup | Redis 7 |
| Dashboards | Grafana 10.4 |
| Scraping engine | Playwright (read-only) |

---

## Monthly Cost Breakdown (2026)

| Item | Cost (2026) |
|------|-------------|
| n8n Cloud Starter (or self-hosted Hetzner CX21) | $24–50/mo |
| Google Business Profile API | Free (quota: 1,500 reqs/day) |
| Trustpilot Business Standard | $250/mo |
| Яндекс.Бизнес API | Free (included in Яндекс.Бизнес subscription ~₽3,000/mo) |
| 2ГИС Business API | Free tier (up to 10K req/mo) |
| Flamp/Otzovik scraper (Playwright) | $0 OSS (infra cost only) |
| Unisender (email+SMS RU) | $50–100/mo |
| Sendgrid (Global email) | $20–50/mo |
| 360dialog WhatsApp API | $50/mo |
| Claude Haiku 4.5 (sentiment, ~100K tokens/mo) | ~$8/mo |
| Claude Opus 4.7 (case studies, ~20 docs/mo) | ~$30/mo |
| Zendesk Support Team | $49/agent/mo |
| HubSpot (if existing) | $0 incremental |
| Testimonial.to Growth | $50/mo |
| PostgreSQL + Redis + Grafana (self-hosted) | $0 OSS |
| Hetzner CX32 (4 vCPU / 8 GB) | $18/mo |
| **Total range** | **$319–680/mo** |

---

## Compliance & Legal Notes

### FTC Disclosure (US / Global)
- **MANDATORY**: Review request emails must include language that the customer is being asked to share their genuine experience.  
- **Prohibited**: Conditional incentives ("get 10% off if you leave 5 stars") — FTC 16 CFR Part 255.  
- Review-gating (only sending review links to happy customers based on pre-screen) violates Google's review policies and Trustpilot's guidelines. The workflow routes to different platforms by segment but does NOT pre-filter by satisfaction score before sending.
- UGC used in ads must be clearly identified as customer testimonials.

### Google Review-Gating Rule
- Google Business Profile terms prohibit: (a) discouraging negative reviews, (b) selectively soliciting only positive reviews, (c) requiring positive reviews as a condition of service.  
- This implementation sends review requests to ALL customers post-fulfillment. Platform routing by customer segment (B2B→G2, RU consumer→Яндекс) is permissible; routing by inferred satisfaction is NOT implemented.

### ФЗ-38 ("О рекламе") — Russia
- Reviews used in advertising materials (контекстная реклама, таргет, баннеры) require:
  - ОРД (Оператор рекламных данных) маркировка — токен ERID embedded in ad creative.
  - UGC testimonials in paid ads = "реклама" under ФЗ-38, must carry "Реклама" label.
- `scripts/fz38-promo-check.sh` verifies pending UGC assets for missing ОРД tokens before pushing to ad platforms.
- The `audit_log` table logs every asset state transition for regulatory audit trail.

### ФЗ-152 (Personal Data — Russia)
- Customer name, email, phone stored in `customers` table — classified as персональные данные.
- PostgreSQL must be deployed on Russian-territory infrastructure (Hetzner Helsinki or Selectel RU) for RU customers.
- Data subject deletion: `DELETE FROM customers WHERE id = $1` cascade to `reviews`, `responses`, `case_studies`.

### Otzovik / iRecommend ToS Risk
- Both platforms lack official APIs. Playwright scraper is READ-ONLY (no posting, no account actions).  
- Scraping may violate Terms of Service. Assess legal risk before production use. Rate-limit: max 1 req/5s; honor `robots.txt`.
- Consider: Brandmonitor.ru or YouScan API as compliant alternatives for ORM monitoring.

---

## Quick Start

```bash
# 1. Clone and configure
cp .env.example .env
# Fill all required values in .env

# 2. Start stack
docker compose up -d

# 3. Run health check
bash scripts/health-check.sh

# 4. Import n8n workflows
# Open http://localhost:5678 → Import from file:
#   n8n-workflows/workflow-1-review-request.json
#   n8n-workflows/workflow-2-response-triage.json
#   n8n-workflows/workflow-3-case-study-gen.json

# 5. Check ФЗ-38 compliance for pending UGC
bash scripts/fz38-promo-check.sh
```

---

## File Structure

```
impl-1/
├── README.md                          # this file
├── docker-compose.yml                 # n8n + postgres + redis + playwright + grafana
├── .env.example                       # all required env vars
├── n8n-workflows/
│   ├── workflow-1-review-request.json      # order→review ask (email+SMS+WhatsApp)
│   ├── workflow-2-response-triage.json     # inbound review→sentiment→route
│   └── workflow-3-case-study-gen.json      # high-NPS→case study→publish
├── ai-scripts/
│   ├── sentiment-multilang.ts              # Claude Haiku 4.5 + Dostoevsky hybrid
│   ├── response-templates.ts               # template bank + Claude personalization
│   └── review-schema-jsonld.ts             # AggregateRating + Review JSON-LD
├── scripts/
│   ├── setup.sh                            # one-shot setup
│   ├── health-check.sh                     # service health + API connectivity
│   └── fz38-promo-check.sh                 # ФЗ-38 ОРД token audit
└── sql/
    ├── 001-schema.sql                      # tables: reviews, responses, customers…
    └── 002-views.sql                       # NPS/sentiment/SLA analytics views
```

---

## Gaps & Known Limitations

- **Flamp official API**: Not available as of 2026; Playwright scraper used. Track https://flamp.ru/api for updates.
- **iRecommend**: No official API; scraper only. Consider Brandmonitor.ru as compliant alternative.
- **WhatsApp green-tick requirement**: 360dialog requires Meta Business Verification before sending review requests via WhatsApp. Allow 2–4 weeks for approval.
- **Яндекс.Бизнес reply API**: As of 2026, official reply-to-review API is limited to Яндекс partners. Manual response UI fallback via web automation is possible but risky.
- **G2 Partner API**: Available only on G2 Marketing Solutions plans ($300+/mo). Cheaper alternative: monitor G2 email alerts → parse → n8n webhook.
- **Testimonial.to video**: Free plan capped at 15 videos. Growth plan ($50/mo) needed for >15 testimonials.
- **Multi-location routing**: Location-specific GBP location IDs must be pre-configured in `.env`. The workflow assumes up to 50 locations; beyond that, consider a locations config file.
