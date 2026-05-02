# Implementation 1: Cognism + Apollo + Bombora Enrichment-First ABM

**Architecture:** Variant 8 — Cognism + Apollo Enrichment-First (Mid-Market Top Pick)
**Score:** 6.39 (Top recommendation for Mid-Market, $3K–$30K/mo tier)
**Type:** n8n self-hosted + Postgres + Metabase + Intent APIs + HubSpot/Salesforce
**Monthly cost:** ~$3,050–$7,200/mo (2026)
**Target persona:** B2B SaaS growth-stage, ACV $15K–$60K, 3–15 AEs, HubSpot or Salesforce

---

## What This Implementation Does

A fully automated ABM pipeline for mid-market B2B SaaS that:

1. **Pulls intent signals daily** from Bombora (via Cognism intent co-op) and 6sense API — accounts
   researching relevant topics before they ever contact you
2. **Merges firmographics** from Apollo.io (tech stack, org chart) and Cognism (GDPR-verified mobile +
   direct email) into a composite account record
3. **Scores each account** using a composite model: ICP fit × intent surge × engagement depth
   (embedding-based semantic ICP match via `text-embedding-3-large` + traditional rule scoring)
4. **Updates HubSpot target-account lists** daily with tier assignments (HOT / WARM / COLD)
5. **De-anonymizes website visitors** via Leadfeeder/Dealfront → enriches with Clearbit Reveal →
   fires real-time Slack `#sales` alert + auto-creates HubSpot contact
6. **Runs parallel ABM cadences** per account tier: LinkedIn Matched Audience ad activation +
   Outreach email sequence + Sendoso direct-mail gift trigger + LI Sponsored InMail
7. **Generates account-specific pitches** using Claude Opus 4.7 (personalization) and
   Claude Haiku 4.5 (triage/scoring commentary)

All orchestration runs in n8n (self-hosted via Docker). No proprietary SaaS black boxes for core logic.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                            INTENT SIGNAL LAYER                               │
│                                                                               │
│  Bombora Intent Co-op      6sense API          Leadfeeder Visitor ID         │
│  (5,000+ B2B topics)       (dark funnel AI)    (IP → company, real-time)     │
└──────────────┬──────────────────┬──────────────────────┬──────────────────────┘
               │                  │                      │
               ▼                  ▼                      │
┌──────────────────────────────────────────┐             │
│      n8n Workflow 1: Intent Scoring       │             │
│   Daily 02:00 UTC                         │             │
│                                           │             │
│  Pull → Merge Firmographics (Apollo)  →   │             │
│  Cognism GDPR-verified contacts       →   │             │
│  Composite Score (ICP + intent + eng) →   │             │
│  Tier assign → HubSpot target-acct list   │             │
└──────────────────┬───────────────────────┘             │
                   │                                      │
                   │               ┌──────────────────────┘
                   │               ▼
                   │  ┌────────────────────────────────────┐
                   │  │  n8n Workflow 2: De-anon → Slack    │
                   │  │  Webhook (real-time per visit)      │
                   │  │                                     │
                   │  │  Visit → Clearbit Reveal enrich →   │
                   │  │  ICP check → Slack alert + HubSpot  │
                   │  └──────────────────┬──────────────────┘
                   │                     │
                   ▼                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│              n8n Workflow 3: ABM Cadence Orchestration                      │
│              Trigger: HubSpot tier change OR manual                         │
│                                                                             │
│  Account enters campaign →                                                  │
│    ├── LinkedIn Matched Audience (CSV upload via API)                       │
│    ├── Outreach email sequence enrollment                                   │
│    ├── Sendoso gift trigger (HOT tier only, after reply/meeting)            │
│    └── LinkedIn Sponsored Content (LI Marketing API v2)                    │
└──────────────────────────────────┬────────────────────────────────────────┘
                                   │
               ┌───────────────────▼──────────────────────┐
               │         PostgreSQL (self-hosted)           │
               │  accounts, contacts, intent_signals,       │
               │  engagements, cadences, audit_log          │
               └───────────────────┬──────────────────────┘
                                   │
               ┌───────────────────▼──────────────────────┐
               │         Metabase (BI + Dashboards)        │
               │  Account tier funnel, intent surge trends, │
               │  cadence performance, pipeline attribution  │
               └──────────────────────────────────────────┘
```

---

## Blueprint: Cognism + Apollo Enrichment-First (Variant 8)

**Why this variant wins at Mid-Market ($3K–$30K/mo):**
- Gold standard for GDPR-verified B2B data in EU/UK: Cognism maintains TPS/CTPS-verified phones
- Bombora intent co-op covers 5,000+ B2B topics across 5,000+ publisher sites
- Works without Salesforce — HubSpot native integration available; no SFDC tax
- Apollo tech stack enrichment adds technographic displacement signals at marginal cost
- Best balance of signal quality, compliance, and cost in the $3–7K/mo range

**Composite signal model (3 sources):**
1. **Third-party intent:** Bombora topic surge score (0–100) via Cognism Intent API
2. **First-party engagement:** Your website (pages × recency × depth) via Clearbit + Segment-style
3. **ICP firmographic fit:** OpenAI `text-embedding-3-large` semantic cosine vs. ideal ICP description

---

## Prerequisites

### Required Accounts & API Keys

| Service | Purpose | Cost (2026) | Get it at |
|---------|---------|-------------|-----------|
| Cognism Platinum (Intent tier) | GDPR-verified contacts + Bombora intent | $1,500–$3,500/mo | cognism.com |
| Apollo.io Professional | Tech stack enrichment + org chart | $100–$300/mo | apollo.io |
| 6sense (Developer/Starter) | Dark funnel intent via API | $500–$1,500/mo | 6sense.com |
| Bombora (via Cognism or direct) | Intent co-op surge scores | Included in Cognism or $800–$2,000 direct | bombora.com |
| Clearbit Reveal | Website visitor de-anonymization | $200–$600/mo | clearbit.com |
| Leadfeeder / Dealfront | Visitor identification + CRM sync | $199–$599/mo | dealfront.com |
| HubSpot Sales Hub Pro | CRM + target-account lists + workflows | $500–$1,200/mo | hubspot.com |
| Salesforce Sales Cloud (alt) | CRM alternative | $1,000–$2,500/mo | salesforce.com |
| Outreach | Email sequencing (SDR cadences) | $800–$1,500/mo | outreach.io |
| Sendoso | Direct mail gift triggers | $500–$1,500/mo + credits | sendoso.com |
| LinkedIn Marketing API v2 | Matched Audience + Sponsored Content | Ad spend $1K–$5K/mo | linkedin.com/marketing |
| LinkedIn Sales Navigator Team | Intent signals + account monitoring | $150–$400/seat/mo | linkedin.com/sales |
| OpenAI API | text-embedding-3-large for ICP matching | $20–$80/mo | platform.openai.com |
| Anthropic API | Claude Opus 4.7 (pitch) + Haiku 4.5 (triage) | $100–$400/mo | console.anthropic.com |
| Slack (Business+) | Sales alerts, #abm-signals channel | $15–$25/user/mo | slack.com |
| Hetzner VPS | n8n + Postgres + Metabase host | €20–$35/mo (CX31) | hetzner.com |

**Total estimated: $3,050–$7,200/mo (2026) + infrastructure**

---

## Directory Structure

```
impl-1/
├── README.md                                    # This file
├── .env.example                                 # All environment variables
├── docker-compose.yml                           # n8n + Postgres + Redis + Metabase
├── sql/
│   ├── 001-schema.sql                           # Full Postgres schema
│   └── 002-views.sql                            # Analytics views (tier funnel, dark funnel, stalled)
├── n8n-workflows/
│   ├── workflow-1-intent-scoring.json           # Daily Bombora + 6sense → score → HubSpot
│   ├── workflow-2-deanon-to-slack.json          # Visitor → Clearbit → Slack + HubSpot
│   └── workflow-3-abm-cadence.json              # Account → LI + Email + DM + Ads
├── ai-scripts/
│   ├── account-scorer.ts                        # Composite ICP + intent + engagement score
│   ├── icp-embedder.ts                          # OpenAI embedding-based semantic ICP match
│   └── pitch-personalizer.ts                    # Claude Opus 4.7 account-specific pitch
└── scripts/
    ├── setup.sh                                 # Full setup: Docker + DB + credentials check
    ├── health-check.sh                          # Verify all API connections + service health
    └── csv-upload-linkedin.sh                   # Upload Matched Audience CSV to LI Marketing API
```

---

## Setup Instructions

### Step 1: Clone & Configure

```bash
cp .env.example .env
# Edit .env — fill in all API keys before proceeding
```

### Step 2: Start Infrastructure

```bash
./scripts/setup.sh
# OR manually:
docker compose up -d
```

### Step 3: Initialize Database

```bash
docker exec -i abm-postgres psql -U postgres -d abmdb < sql/001-schema.sql
docker exec -i abm-postgres psql -U postgres -d abmdb < sql/002-views.sql
```

### Step 4: Import n8n Workflows

1. Open n8n at `http://localhost:5678`
2. Go to **Workflows → Import from file**
3. Import in order: `workflow-1`, `workflow-2`, `workflow-3`
4. Update credentials in each workflow (Postgres connection, HubSpot API key, etc.)
5. Activate Workflow 2 (webhook — always on) and Workflow 3 (schedule)

### Step 5: Seed Your ICP Definition

Edit `ai-scripts/icp-embedder.ts` — update the `ICP_DESCRIPTION` constant with your target
persona. Run once to generate the baseline embedding vector stored in Postgres `icp_profiles`.

### Step 6: First Intent Pull

In n8n, manually trigger Workflow 1 once to validate Bombora/6sense connectivity. Check
`intent_signals` table for populated rows. If empty, verify API keys and account list setup.

### Step 7: LinkedIn Matched Audience Setup

```bash
# Upload HOT-tier accounts to LinkedIn
./scripts/csv-upload-linkedin.sh --tier=hot --account-id=YOUR_LI_ACCOUNT_ID
```

---

## Scoring Model

| Signal | Weight | Source | Notes |
|--------|--------|--------|-------|
| ICP Firmographic Fit | 30% | OpenAI embedding cosine vs. ICP description | Semantic match, not keyword |
| Bombora Intent Surge | 25% | Bombora via Cognism/direct API | Surge score 0–100 normalized |
| 6sense Buying Stage | 20% | 6sense account API | Stage: Awareness=20, Consider=60, Decision=100 |
| Website Engagement | 15% | Leadfeeder + first-party events | Pages × recency × depth |
| Apollo Tech Stack Match | 10% | Apollo.io enrichment | Competitor/complementary tech detected |

**Composite score 0–100 → Tier:**
- `≥ 70` → HOT (SDR priority, Sendoso trigger eligible, LI InMail)
- `40–69` → WARM (Outreach sequence, LI retargeting, Sponsored Content)
- `< 40` → COLD (nurture newsletter, awareness ads only)

---

## RU Market Gap — Addendum

> **Structural gap:** No domestic Russian platform combines intent signal capture, account scoring,
> and programmatic ad activation. Bombora, 6sense, Demandbase, Sendoso, Clearbit, and LinkedIn Ads
> are all contractually unavailable or payment-blocked for Russian legal entities post-2022.
> LinkedIn is officially restricted in Russia since 2016 (VPN gray area).

### Russian Market Fallback Stack

For teams operating in both RU and global markets, run this in parallel:

| Layer | Russian Alternative | Cost (2026) |
|-------|--------------------|----|
| Intent / company data | Kontur.Fokus (Фокус) — financial + legal signals | ₽4,000–₽12,000/mo |
| Company registry enrichment | SPARK Interfax (ИНН lookup, ownership, risk) | ₽8,000–₽25,000/mo |
| CRM | amoCRM Professional | ₽3,000–₽8,000/mo |
| Analytics | Roistat (session + call tracking) | ₽5,000–₽15,000/mo |
| Direct mail | CDEK Business (courier delivery) | ₽5,000–₽20,000/mo |
| Ad activation | Яндекс Директ (company domain targeting) | ₽30,000–₽100,000/mo |

Kontur.Fokus financial signals (credit risk changes, legal events, ownership transfers) are **unique
predictive data unavailable in any Western tool** — genuine RU-market advantage.

---

## Monitoring & Alerts

- **Slack `#abm-signals`** — real-time visitor de-anonymization alerts (Workflow 2)
- **Slack `#sales-digest`** — daily HOT-tier account digest (Workflow 1 output)
- **Metabase dashboards** at `http://localhost:3000`:
  - Account Tier Funnel (COLD → WARM → HOT → Opportunity)
  - Intent Surge Trends (Bombora topic heatmap, 30-day window)
  - Cadence Performance (email open/reply, LinkedIn InMail acceptance, DM redemption)
  - Pipeline Attribution (intent signal → opportunity → closed-won trace)
- **n8n Executions log** — full node-by-node trace for all workflow runs

---

## Troubleshooting

| Problem | Solution |
|---------|---------|
| Bombora API returns empty surge list | Verify account list is uploaded in Cognism/Bombora UI; intent requires a pre-configured topic list |
| 6sense API 401 Unauthorized | Token expires; rotate in .env and restart n8n |
| Leadfeeder webhook not firing | Check webhook URL is correct in Leadfeeder settings; test with `ngrok` locally |
| HubSpot rate limit (429) | n8n workflows use 100ms delay nodes; increase to 500ms if needed |
| LinkedIn CSV upload rejected | Ensure CSV has `companyName`, `website` columns and > 300 rows (LI minimum match threshold) |
| Sendoso gift not triggered | Check `cadences.sendoso_eligible = true` flag — only HOT tier with a reply event qualifies |
| High false-positive rate in intent | Raise `INTENT_SURGE_THRESHOLD` in .env; default 60, try 75 for tighter qualification |
