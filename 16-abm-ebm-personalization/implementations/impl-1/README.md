# Implementation 1: HubSpot ABM Mid-Market + GrowthBook OSS + Mutiny Personalization

**Architecture:** Variant 2+3 Hybrid — Statsig-First PLG with GrowthBook OSS warehouse-native + Mutiny site personalization
**Persona:** B2B SaaS mid-market, product-led growth ($500–$5,000/mo tier)
**Score (wave 06 weighted):** V2=7.02, V3=7.10 — hybrid captures best of both
**Type:** n8n orchestration + HubSpot ABM + GrowthBook OSS + Mutiny stub + Metabase BI
**Monthly cost (2026):** ~$1,200–$4,200/mo (see breakdown)
**Target:** B2B SaaS, 50–500 target accounts, product-led + sales-assist motion, global market

> **Google Optimize sunset:** Google Optimize was shut down September 30, 2023.
> This implementation uses **GrowthBook OSS** + **Statsig** as its direct successors.
> Do NOT reference Google Optimize anywhere in this stack.

> **RU ABM gap acknowledged:** 6sense, Demandbase, Mutiny, Terminus have no Russian-market
> equivalents with 152-ФЗ data-center certification (April 2026). RU substitutes:
> Kontur.Fokus (account intelligence) + Mindbox (communications) + Flocktory (personalization).
> This impl targets global/dual-market first; RU adaptations noted per component.

---

## What This Implementation Does

A three-workflow ABM+experimentation+personalization pipeline that:

1. **Tiers + sequences target accounts** — uploads TAL → scores tier 1/2/3 → triggers parallel
   LinkedIn Matched Audience, email cadence, and optional direct-mail via Sendoso; all synced
   back to HubSpot CRM deal stages
2. **Runs statistically valid experiments** — hypothesis intake form → GrowthBook feature flag
   config → Statsig graduated rollout (10 → 50 → 100%) → auto-stop on stat-sig or guardrail
   breach → Slack report with Bayesian posterior summary
3. **Personalizes site content in real time** — visitor fingerprint → Clearbit Reveal company
   match → Mutiny segment activation → content swap (hero, CTA, social proof); all exposure
   data lands in Postgres for attribution joins

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                        TARGET ACCOUNT INPUT                                  │
│  CSV / HubSpot List / manual entry → Workflow 1: ABM Tier Cadence           │
└──────────────────────────────────────────────┬───────────────────────────────┘
                                               │
               ┌───────────────────────────────▼─────────────────────────────┐
               │       WORKFLOW 1 — ABM TIER CADENCE                         │
               │  account-segment-scorer.ts  (composite ICP+intent+engage)   │
               │  ┌──────────┬─────────────┬─────────────────────────────┐   │
               │  │ Tier 1   │  Tier 2     │  Tier 3                     │   │
               │  │ LinkedIn │  LinkedIn   │  Email drip only            │   │
               │  │ + Email  │  + Email    │  (monthly touch)            │   │
               │  │ + DM     │             │                             │   │
               │  └──────────┴─────────────┴─────────────────────────────┘   │
               │         ↓ HubSpot Deal Stage sync + audit_log               │
               └───────────────────────────────────────────────────────────────┘
                                               │
               ┌───────────────────────────────▼─────────────────────────────┐
               │       WORKFLOW 2 — EXPERIMENT LIFECYCLE                     │
               │  hypothesis form → GrowthBook feature flag → Statsig config │
               │  → roll-out 10→50→100 → auto-stop on stat-sig              │
               │  → statsig-eval.ts (Bayesian posterior)                    │
               │  → Slack report + Metabase dashboard update                │
               └───────────────────────────────────────────────────────────────┘
                                               │
               ┌───────────────────────────────▼─────────────────────────────┐
               │       WORKFLOW 3 — SITE PERSONALIZATION                     │
               │  visitor fingerprint → Clearbit Reveal → company match      │
               │  → Mutiny segment activation → content swap rules           │
               │  → exposures table → attribution join                       │
               └───────────────────────────────────────────────────────────────┘
                                               │
               ┌───────────────────────────────▼─────────────────────────────┐
               │                DATA LAYER (Postgres)                        │
               │  target_accounts · experiments · variants · exposures       │
               │  personalizations · audit_log                               │
               │  → Metabase (BI dashboards, experiment velocity, uplift)    │
               └───────────────────────────────────────────────────────────────┘
```

---

## Stack Components

| Component | Tool | Version | Monthly Cost (2026) | Notes |
|-----------|------|---------|--------------------|----|
| Workflow orchestration | n8n self-hosted | 1.42.1+ | $0 (self-hosted) | Queue mode + Postgres backend |
| Database | PostgreSQL 16 | 16.x | $0 (self-hosted) | n8n meta + ABM data |
| Cache / queue | Redis 7 | 7.x | $0 (self-hosted) | n8n queue + dedup |
| Experimentation | GrowthBook OSS | 2.x | $0 (self-hosted) | Bayesian + feature flags |
| Experimentation (SaaS) | Statsig | Pro | $300–$1,200 | Sequential testing SPRT |
| Personalization | Mutiny | Growth | $1,000–$2,000 | Content swap by segment |
| BI dashboard | Metabase | OSS | $0 (self-hosted) | Experiment + ABM metrics |
| Account intelligence | Clearbit Reveal | Business | $100–$800 | IP-to-company |
| CRM | HubSpot | Marketing Pro | $890 | ABM lists, email sequences |
| LinkedIn | LinkedIn Marketing API | — | $500–$2,000 ad spend | Matched audiences |
| Email (transactional) | Postmark | — | $25–75 | Sequence sends |
| Infrastructure | Hetzner CX32 | — | $25/mo | 4 vCPU, 8 GB RAM |
| **TOTAL** | | | **~$1,200–$4,200/mo** | |

**RU substitutes (if needed):**
- Clearbit → Kontur.Fokus API (company intelligence, RU legal entities)
- Mutiny → Flocktory Personalize or Mindbox Content Engine
- HubSpot → AmoCRM or RetailCRM (152-ФЗ certified)
- LinkedIn → VK Ads + Telegram channel targeting

---

## Quick Start

```bash
# 1. Clone / copy this impl directory to your server
scp -r impl-1/ user@your-server:~/abm-stack/

# 2. On the server
cp .env.example .env
nano .env   # fill in all REPLACE_ME values

# 3. Run automated setup
chmod +x scripts/setup.sh
./scripts/setup.sh

# 4. Import n8n workflows (after n8n is up at :5678)
# Use n8n UI → Settings → Import Workflow for each JSON in n8n-workflows/

# 5. Apply database schema
docker exec -i abm-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB < sql/001-schema.sql
docker exec -i abm-postgres psql -U $POSTGRES_USER -d $POSTGRES_DB < sql/002-views.sql

# 6. Health check
./scripts/health-check.sh

# 7. Monthly flag cleanup (add to cron)
# 0 9 1 * * /path/to/scripts/ff-cleanup.sh
```

---

## Workflow Details

### Workflow 1 — ABM Tier Cadence

**Trigger:** HTTP POST to `/webhook/abm-tier-cadence` with account CSV or JSON list
**Logic:**
1. Parse incoming account list (company domain, name, industry, headcount, intent signals)
2. Run `account-segment-scorer.ts` — composite ICP + intent + engagement score (0–100)
3. Assign tier: Tier 1 (score ≥ 75), Tier 2 (50–74), Tier 3 (25–49), Below threshold (<25)
4. Parallel fan-out by tier:
   - **Tier 1:** LinkedIn Matched Audience add + HubSpot sequence enroll + Sendoso DM queue
   - **Tier 2:** LinkedIn Matched Audience add + HubSpot sequence enroll (email only)
   - **Tier 3:** HubSpot low-touch drip only
5. Write results to `target_accounts` table with tier, score breakdown, enrolled channels
6. Slack notification: summary per tier count + any enrichment errors

### Workflow 2 — Experiment Lifecycle

**Trigger:** Webhook from hypothesis intake form (HubSpot form or Typeform)
**Logic:**
1. Receive hypothesis: `{name, hypothesis, metric, minimum_detectable_effect, variants[]}`
2. Generate copy variants using `variant-generator.ts` (Claude claude-opus-4-5 via API)
3. Create GrowthBook feature flag via API
4. Configure Statsig experiment: control + variant(s), traffic split 10%
5. Schedule gradual rollout check (cron every 6h): if stat-sig → bump to 50% → 100%
6. Auto-stop on: p < 0.05 winner, p < 0.05 loser (guardrail), or 30-day max duration
7. Run `statsig-eval.ts` Bayesian posterior summary
8. Post Slack report with variant performance + recommendation
9. Write final result to `experiments` + `variants` tables

### Workflow 3 — Site Personalization

**Trigger:** Visitor tracking webhook (fired by Segment/PostHog on page load)
**Logic:**
1. Receive visitor event: `{anonymous_id, page_url, ip, user_agent, firmographic_signals}`
2. Clearbit Reveal: POST `/v0.2/companies/find?domain=` → company name, industry, employees
3. Match to `target_accounts` table by domain → get tier + active personalization rules
4. If match found: send Mutiny segment activation via API
5. Determine content swap rules from `personalizations` table
6. Return personalization config to caller (hero text, CTA, logo strip, proof points)
7. Log exposure to `exposures` table (for conversion attribution)
8. If no Clearbit match: serve default experience (no swap)

---

## AI Scripts

| Script | Purpose | Model | Approx Lines |
|--------|---------|-------|-------------|
| `variant-generator.ts` | A/B copy variant generation | claude-opus-4-5 | ~220 |
| `account-segment-scorer.ts` | ICP + intent + engagement composite score | claude-opus-4-5 | ~220 |
| `statsig-eval.ts` | Bayesian experiment evaluation helper | — (math) | ~200 |

---

## Database Schema (Postgres)

```
target_accounts     — TAL with tier, score, enrolled channels, last_seen_at
experiments         — experiment metadata, hypothesis, metric, status
variants            — per-variant config: name, description, flag_key, copy
exposures           — visitor × variant assignment events
personalizations    — content swap rules: segment → content mapping
audit_log           — immutable append-only event log
```

See `sql/001-schema.sql` and `sql/002-views.sql` for full DDL + materialized views.

---

## Cost Breakdown (2026)

| Budget scenario | Monthly spend |
|----------------|--------------|
| Minimal (GrowthBook OSS only, no Mutiny, no Statsig SaaS, Clearbit free tier) | ~$1,200/mo |
| Standard (Statsig Pro + Mutiny Growth + Clearbit Business + HubSpot Pro) | ~$3,000/mo |
| Full (all tools at growth tier + higher LinkedIn ad spend) | ~$4,200/mo |

All prices in USD (2026). LinkedIn ad spend not included in infrastructure cost.

---

## RU Market Gap

| Global Tool | Russian Substitute | Gap |
|-------------|-------------------|-----|
| Clearbit Reveal | Kontur.Fokus API | Lower IP→company resolution |
| Mutiny | Flocktory Personalize | Less ML depth |
| 6sense (excluded by budget) | No equivalent | Full ABM intent data gap |
| Statsig | Яндекс.Метрика Эксперименты | No CUPED, no sequential testing |
| HubSpot ABM | AmoCRM + digital.ai | Reduced ABM feature set |

No domestic ABM platform with predictive buying-stage AI exists in Russia as of April 2026.
Rules-based segmentation (OKVED + revenue tier + activity) is the only viable RU ABM approach.
