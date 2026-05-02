# SEO impl-1 — Dual-Stack RU+Global (V2)

**Blueprint:** V2 — Dual-Stack RU+Global  
**Tier:** Growth ($900–1,200/mo core config, 2026)  
**Persona:** B2B content business with simultaneous Russian + international audience  
**Stack:** Ahrefs Advanced + Rush Analytics + GSC + Яндекс.Вебмастер + Text.ru + SurferSEO + n8n + Claude Sonnet 4.6  

---

## Overview

Three automated pipelines run in parallel on a self-hosted n8n instance:

1. **Tech Audit** (weekly) — Screaming Frog CLI crawl → issue classification → Linear/Jira tasks
2. **Content Pipeline** (on-demand + scheduled) — keyword brief → Claude Sonnet 4.6 EN outline → SurferSEO NLP score → Text.ru RU uniqueness → Notion queue → publish hook
3. **Rank Monitor** (daily) — GSC + Яндекс.Вебмастер + Ahrefs rank pull → anomaly alert to Slack

AI scripts handle content brief generation, embeddings-based internal linking, and Schema.org JSON-LD generation.

---

## Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Orchestration | n8n (self-hosted) | $0 (VPS ~$20/mo) |
| Global keyword intel | Ahrefs Advanced | $449/mo |
| Russian keyword intel | Rush Analytics | ₽3,000–7,000/mo (~$80–120) |
| Yandex Webmaster | Яндекс.Вебмастер API | Free |
| Google Search Console | GSC Data API v1 | Free |
| RU text uniqueness | Text.ru API | Free (10k chars/day) / ₽1,000/mo paid |
| Content optimization EN | SurferSEO | $89/mo (Essential) |
| RU AI drafting | Claude Sonnet 4.6 (RU system prompt) | ~$60–80/mo |
| EN AI drafting | Claude Sonnet 4.6 | ~$80/mo |
| Embeddings (internal links) | OpenAI text-embedding-3-large | ~$5–15/mo |
| Tech crawl | Screaming Frog CLI | £149/yr (~$15/mo) |
| CWV monitoring | Lighthouse CI | Free |
| RU local listings | Яндекс.Бизнес (2ГИС proxy) | ₽1,500/mo (~$40) |
| EN local listings | Google Business Profile API | Free |
| CMS | WordPress + Polylang | $20/mo hosting |
| Database | PostgreSQL 16 | Included in VPS |
| Cache | Redis 7 | Included in VPS |
| Link outreach | Pitchbox | $195/mo (Growth) |
| **Total infra+SaaS** | | **$1,050–1,200/mo** |

---

## Data-Flow

```
┌──────────────────────────────────────────────────────────────┐
│  PIPELINE 1: WEEKLY TECH AUDIT (Monday 05:00 UTC)            │
│                                                              │
│  Screaming Frog CLI → response_codes.csv                     │
│       ↓                                                      │
│  Claude Sonnet 4.6 Haiku — classify: 4xx/5xx/redirect/schema │
│       ↓                                                      │
│  Deduplicate vs last week (Postgres audit_issues)            │
│       ↓                                                      │
│  Linear / Jira → create tasks by severity                    │
│       ↓                                                      │
│  Slack #seo-tech — weekly summary                            │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│  PIPELINE 2: CONTENT (on-demand webhook + Monday 09:00)      │
│                                                              │
│  Keyword cluster (Ahrefs EN or Rush RU) → content_briefs DB  │
│       ↓                                                      │
│  Claude Sonnet 4.6 → full EN brief / RU brief (parallel)     │
│       ↓ EN                       ↓ RU                        │
│  SurferSEO NLP score        Text.ru uniqueness check         │
│       ↓                          ↓                           │
│  Notion review queue (EN)   Notion review queue (RU)         │
│       ↓ (approved)               ↓ (approved)                │
│  WordPress publish hook — Polylang dual-lang post            │
│       ↓                                                      │
│  IndexNow ping (Yandex + Google)                             │
└──────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────┐
│  PIPELINE 3: DAILY RANK MONITOR (08:00 UTC)                  │
│                                                              │
│  GSC Search Analytics API → clicks/impressions/position      │
│  Яндекс.Вебмастер API → query positions (RU)                 │
│  Ahrefs Rank Tracker API → keyword positions                  │
│       ↓                                                      │
│  Delta calculation vs yesterday (Postgres rankings)          │
│       ↓ anomaly (>20% drop)                                  │
│  Slack #seo-alerts — AI-summarized anomaly card              │
└──────────────────────────────────────────────────────────────┘
```

---

## Deploy

### Prerequisites

- Docker + Docker Compose v2
- Domain pointed to VPS (for n8n webhook URLs)
- Screaming Frog CLI license (£149/yr)
- Service accounts: GSC OAuth2, Яндекс.Вебмастер OAuth2, GBP API

### Quick Start

```bash
cp .env.example .env
# Fill all REPLACE_ME values in .env
chmod +x scripts/setup.sh
./scripts/setup.sh
```

`setup.sh` runs:
1. `docker compose up -d` (n8n, postgres, redis, lighthouse, chrome)
2. `docker compose exec postgres psql` — applies `sql/001-schema.sql`, `sql/002-views.sql`
3. Imports n8n credentials from `.env` via n8n REST API

### Import Workflows

After n8n is up at `http://localhost:5678`:

```bash
# Import all three workflows
for f in n8n-workflows/*.json; do
  curl -s -X POST http://admin:${N8N_BASIC_AUTH_PASSWORD}@localhost:5678/api/v1/workflows \
    -H "Content-Type: application/json" \
    -d @"$f"
done
```

---

## Environment Variables

See `.env.example` for all variables. Key groups:

| Group | Variables | Notes |
|-------|-----------|-------|
| n8n | `N8N_ENCRYPTION_KEY`, `N8N_BASIC_AUTH_*` | Required |
| GSC | `GSC_SERVICE_ACCOUNT_JSON` | Base64-encoded JSON |
| Яндекс.Вебмастер | `YANDEX_WEBMASTER_TOKEN`, `YANDEX_USER_ID` | OAuth2 |
| Ahrefs | `AHREFS_API_KEY` | v3 API |
| Rush Analytics | `RUSH_ANALYTICS_KEY` | REST API |
| Text.ru | `TEXTRU_API_KEY` | Optional for free tier |
| SurferSEO | `SURFER_API_KEY` | v2 REST |
| Pitchbox | `PITCHBOX_API_KEY`, `PITCHBOX_CAMPAIGN_ID` | Outreach |
| Яндекс.Бизнес | `YANDEX_BUSINESS_OAUTH_TOKEN`, `YANDEX_BUSINESS_ID` | Local RU |
| GBP | `GBP_ACCOUNT_ID`, `GBP_LOCATION_ID` | Local EN |
| Claude | `ANTHROPIC_API_KEY` | Sonnet 4.6 |
| OpenAI | `OPENAI_API_KEY` | Embeddings only |
| Slack | `SLACK_BOT_TOKEN`, `SLACK_SEO_ALERTS_CHANNEL` | Alerts |
| Linear/Jira | `LINEAR_API_KEY` / `JIRA_*` | Tech issues |
| Notion | `NOTION_API_KEY`, `NOTION_CONTENT_DB_ID` | Content queue |

---

## Cost Breakdown (2026)

### Infrastructure

| Item | Cost/mo |
|------|---------|
| VPS 4 vCPU / 8 GB (Hetzner CX31 or equivalent) | $20 |
| PostgreSQL 16 (included in VPS) | $0 |
| Redis 7 (included in VPS) | $0 |
| Screaming Frog CLI (£149/yr) | ~$15 |

**Infra subtotal: ~$35/mo**

### SaaS Tools

| Tool | USD/mo | RUB/mo |
|------|--------|--------|
| Ahrefs Advanced | $449 | — |
| Rush Analytics | ~$80–120 | ₽3,000–7,000 |
| SurferSEO Essential | $89 | — |
| Text.ru paid tier | ~$15 | ₽1,000 |
| Pitchbox Growth | $195 | — |
| Яндекс.Бизнес | ~$40 | ₽1,500 |
| n8n Cloud (optional upgrade) | $50 | — |

**SaaS subtotal: $918–1,008/mo**

### AI API

| Model | Use | Approx Cost/mo |
|-------|-----|----------------|
| Claude Sonnet 4.6 | Briefs + drafts + classification | $120–160 |
| OpenAI text-embedding-3-large | Internal link suggestions | $5–15 |

**AI subtotal: ~$125–175/mo**

**Total Growth-tier: ~$1,078–1,218/mo (2026)**

---

## ФЗ-152 / Data Residency Note

Components using Яндекс APIs (Яндекс.Вебмастер, Яндекс.Метрика, Яндекс.Бизнес) and Text.ru process data on Yandex infrastructure located in Russia. If your product stores personal data of Russian citizens, ensure:

- The PostgreSQL instance (rankings, content_briefs) runs on a server physically located in Russia (ФЗ-152, ст. 18.1) OR use Яндекс.Облако / SelectelCloud as the DB host.
- Logs containing user-identifiable search queries are not transferred outside Russia without explicit consent.
- Data-residency option: replace `postgres` container with Яндекс.Managed PostgreSQL — change `DATABASE_URL` in `.env` accordingly. All other services are geo-agnostic.

---

## Scaling

| Threshold | Action |
|-----------|--------|
| >50 content briefs/mo | Upgrade to SurferSEO Scale ($199/mo) |
| >500k crawlable pages | Add Screaming Frog Cloud ($199/mo) alongside CLI |
| Rank tracking >10k KWs | Upgrade Ahrefs to Enterprise ($999/mo) |
| >3 editorial markets | Add Keys.so Enterprise (~$200/mo) for deeper RU cluster |
| >5 local branches RU | Upgrade Яндекс.Бизнес to multi-branch plan |

---

## Monitoring

- `scripts/health-check.sh` — checks all Docker services + API connectivity
- n8n execution history — workflow-level pass/fail at `http://localhost:5678/executions`
- Postgres view `v_audit_log` — pipeline run history with duration + error counts
- Slack `#seo-alerts` — anomaly alerts from rank monitor
- Slack `#seo-tech` — weekly crawl summary from tech audit
