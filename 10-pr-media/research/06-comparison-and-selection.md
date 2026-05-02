# PR / Media Stack — Comparison & Selection Report

**Date:** April 2026
**Context:** B2B marketing analytics company (marketing analytics, tactical/strategic services, reports)
**Markets:** Russia (primary), Global (secondary)
**Based on:** Architecture variants 1–12 from wave 05 + research files 01–04

---

## Part 1: Scoring Framework

### 10 Evaluation Criteria

| Criterion | What It Measures | Weight |
|-----------|-----------------|--------|
| **Coverage** | Breadth of media/social signal collection (TV, print, web, social, Telegram, podcast) | 12% |
| **Response SLA** | Time from incident detection to publishable statement (minutes = 10) | 10% |
| **Creator ROI** | Measurable influencer/creator performance: CPE, EMV, promo code conversion, audience authenticity | 8% |
| **Cost** | Inverse of monthly spend (10 = near-zero; 1 = $15K+) | 15% |
| **Time-to-Deploy** | Days from purchase to first production use (same day = 10; 60+ days = 1) | 8% |
| **Sentiment Automation** | NLP depth: rule-based ≈ 3; LLM-augmented ≈ 7; real-time entity+velocity = 10 | 10% |
| **Crisis Playbook Depth** | Pre-built runbooks, escalation paths, legal approval flows, auto-alerts | 9% |
| **RU Compat** | Native VK/Telegram/Dzen coverage + 152-ФЗ data residency + Pressfeed/Медиалогия integration | 12% |
| **Global Compat** | AP/Reuters wire pickup, GDPR, EN journalist databases, non-RU social monitoring | 8% |
| **ERID/Compliance** | ФЗ-38 ERID token workflow, ОРД registration, ЕРИР reporting, 152-ФЗ, GDPR | 8% |

**Weight rationale:** Cost (15%) and Coverage (12%), RU Compat (12%) are highest-weight because the company operates in Russia primarily, has a constrained team, and coverage quality is a non-negotiable baseline. ERID/ФЗ-38 compliance is a legal obligation — fines ₽100K–500K per unmarked paid placement. Response SLA and Sentiment Automation are both at 10% reflecting the B2B analytics brand's need to react quickly to market narratives.

---

## Part 2: Raw Scores — All 12 Variants

Scored 1–10 per criterion (10 = best for that criterion).

| Criterion | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|-----------|----|----|----|----|----|----|----|----|----|----|-----|-----|
| Coverage | 10 | 6 | 9 | 4 | 7 | 10 | 7 | 5 | 8 | 8 | 7 | 7 |
| Response SLA | 10 | 7 | 8 | 6 | 7 | 10 | 8 | 6 | 8 | 8 | 7 | 9 |
| Creator ROI | 8 | 4 | 7 | 2 | 10 | 5 | 5 | 7 | 4 | 7 | 10 | 6 |
| Cost | 1 | 8 | 3 | 10 | 4 | 2 | 5 | 7 | 4 | 3 | 5 | 6 |
| Time-to-Deploy | 1 | 9 | 4 | 10 | 5 | 2 | 6 | 8 | 3 | 2 | 5 | 7 |
| Sentiment Automation | 9 | 7 | 8 | 3 | 5 | 10 | 5 | 4 | 7 | 8 | 4 | 8 |
| Crisis Playbook Depth | 7 | 3 | 6 | 1 | 2 | 10 | 4 | 2 | 5 | 5 | 2 | 5 |
| RU Compat | 3 | 8 | 10 | 5 | 3 | 3 | 3 | 2 | 2 | 2 | 9 | 6 |
| Global Compat | 10 | 7 | 2 | 6 | 8 | 9 | 9 | 7 | 10 | 9 | 3 | 8 |
| ERID/Compliance | 6 | 7 | 10 | 4 | 5 | 7 | 6 | 5 | 7 | 7 | 10 | 6 |

---

## Part 3: Weighted Scores

| Criterion | Wt | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 | V9 | V10 | V11 | V12 |
|-----------|----|----|----|----|----|----|----|----|----|----|-----|-----|-----|
| Coverage (12%) | 0.12 | 1.20 | 0.72 | 1.08 | 0.48 | 0.84 | 1.20 | 0.84 | 0.60 | 0.96 | 0.96 | 0.84 | 0.84 |
| Response SLA (10%) | 0.10 | 1.00 | 0.70 | 0.80 | 0.60 | 0.70 | 1.00 | 0.80 | 0.60 | 0.80 | 0.80 | 0.70 | 0.90 |
| Creator ROI (8%) | 0.08 | 0.64 | 0.32 | 0.56 | 0.16 | 0.80 | 0.40 | 0.40 | 0.56 | 0.32 | 0.56 | 0.80 | 0.48 |
| Cost (15%) | 0.15 | 0.15 | 1.20 | 0.45 | 1.50 | 0.60 | 0.30 | 0.75 | 1.05 | 0.60 | 0.45 | 0.75 | 0.90 |
| Time-to-Deploy (8%) | 0.08 | 0.08 | 0.72 | 0.32 | 0.80 | 0.40 | 0.16 | 0.48 | 0.64 | 0.24 | 0.16 | 0.40 | 0.56 |
| Sentiment Auto (10%) | 0.10 | 0.90 | 0.70 | 0.80 | 0.30 | 0.50 | 1.00 | 0.50 | 0.40 | 0.70 | 0.80 | 0.40 | 0.80 |
| Crisis Playbook (9%) | 0.09 | 0.63 | 0.27 | 0.54 | 0.09 | 0.18 | 0.90 | 0.36 | 0.18 | 0.45 | 0.45 | 0.18 | 0.45 |
| RU Compat (12%) | 0.12 | 0.36 | 0.96 | 1.20 | 0.60 | 0.36 | 0.36 | 0.36 | 0.24 | 0.24 | 0.24 | 1.08 | 0.72 |
| Global Compat (8%) | 0.08 | 0.80 | 0.56 | 0.16 | 0.48 | 0.64 | 0.72 | 0.72 | 0.56 | 0.80 | 0.72 | 0.24 | 0.64 |
| ERID/Compliance (8%) | 0.08 | 0.48 | 0.56 | 0.80 | 0.32 | 0.40 | 0.56 | 0.48 | 0.40 | 0.56 | 0.56 | 0.80 | 0.48 |
| **TOTAL** | | **6.24** | **6.71** | **6.71** | **5.33** | **5.42** | **6.60** | **5.69** | **5.23** | **5.67** | **5.70** | **6.19** | **6.77** |

### Ranked Results

| Rank | Variant | Score | Type | Cost/mo (2026) |
|------|---------|-------|------|----------------|
| **1** | **V12: AI-Augmented PR** | **6.77** | Hybrid AI | $494–819 |
| **2** | **V2: Brand24 SMB RU+Global** | **6.71** | SMB SaaS | $150–400 |
| **3** | **V3: Медиалогия+Крибрум** | **6.71** | RU Enterprise | ₽120K–205K ($1,340–2,300) |
| 4 | V1: Cision+Meltwater Enterprise | 6.24 | Global Enterprise | $8,000–15,000 |
| 5 | V6: Crisis War Room | 6.60 | Crisis Specialist | $6,325–12,050 |
| 6 | V11: Influencer Agency RU | 6.19 | RU Influencer | $610–1,760 |
| 7 | V7: B2B Tech PR | 5.69 | B2B SaaS | $850–2,500 |
| 8 | V10: Agency Multi-Brand | 5.70 | Agency | $4,000–7,500 |
| 9 | V9: Local PR Multi-Market | 5.67 | International | $4,100–8,400 |
| 10 | V5: Influencer-First Creator | 5.42 | DTC/Consumer | $1,900–3,100 (+creators) |
| 11 | V4: Startup Ultra-Budget | 5.33 | Free/Bootstrap | $0–40 |
| 12 | V8: Podcast-First Distribution | 5.23 | Thought Leadership | $502–652 |

---

## Part 4: TOP 3 per Budget Tier

### Tier 1: Under $500/month

**Persona:** Pre-seed or seed-stage startup; 1–2 person team; limited PR budget; primary goal is brand monitoring and inbound press.

| Rank | Variant | Monthly Cost (2026) | Key Reason |
|------|---------|---------------------|------------|
| **#1** | **V4: Startup Ultra-Budget** | **$0–40** | Zero-cost entry; Google Alerts + HARO + Claude Sonnet 4.6 for pitch drafting covers 60% of early-stage PR needs. HARO is highest-ROI tactic at $0. Accept: no real-time monitoring, no VK/Telegram. |
| **#2** | **V2: Brand24 SMB RU+Global** | **$150–270** | Best coverage-to-cost ratio under $500. Brand24 covers VK + Telegram + news (1-hour latency). Pressfeed.ru adds Russian journalist access. Claude Haiku sentiment at $0.0003/mention. Can be live in 1 day. |
| **#3** | **V8: Podcast-First Distribution** | **$502–652** | Highest-compounding ROI channel in this tier: podcast appearances generate indexed content + audience trust. Best for thought-leadership positioning. Caveat: 4–12 week booking cycle; not for news-reactive needs. |

**Tier 1 gap:** ERID compliance is unresolved — none of these variants include an ОРД workflow. If the company runs any paid influencer placements even at this budget level, it must register manually at ord.vk.com or ord.mts.ru. Fines for non-compliance: ₽100,000–500,000 per unmarked post.

---

### Tier 2: $500–5,000/month

**Persona:** Series A startup or growth-stage SMB; 2–5 person team; active journalist outreach; some influencer activity; needs both Russia and global markets.

| Rank | Variant | Monthly Cost (2026) | Key Reason |
|------|---------|---------------------|------------|
| **#1** | **V12: AI-Augmented PR** | **$494–819** | Highest overall score (6.77). Claude Sonnet 4.6 drives 5× pitch output for a 1-person team. n8n + HARO triage gets response <45 min — critical since journalists close queries within 24h. Brand24 + Muck Rack covers Russia and global. Deploy in 3–5 days. Bilingual RU/EN natively. |
| **#2** | **V7: B2B Tech PR** | **$850–2,500** | Best stack for a B2B SaaS company selling to CMOs and VPs. Muck Rack tech journalist DB is unmatched for B2B coverage. HubSpot integration makes media coverage measurable as pipeline influence — essential for a marketing analytics company that needs to prove attribution. G2 reviews create persistent SEO social proof. |
| **#3** | **V11: Influencer Agency RU** | **$610–1,760** | Best-in-class for Russian influencer programs with full ERID/ФЗ-38 compliance built in. TrendHERO fake-follower detection prevents wasted budget. Yoloco has 200K+ Russian creator profiles. If any influencer marketing is in the roadmap for the Russian market, this is the only production-grade option below $5K. |

**Tier 2 gap:** No variant in this tier provides crisis detection depth (Variant 6 scores 10/10 on Crisis Playbook but costs $6K–12K). A mid-market brand experiencing a crisis in this tier should add Talkwalker's single-brand plan (~$500/mo) as a crisis overlay, not replace the primary stack.

---

### Tier 3: $5,000+/month

**Persona:** Mid-market enterprise, funded scale-up, or PR agency; dedicated PR team of 3–10; needs TV/broadcast monitoring, full compliance, and crisis readiness.

| Rank | Variant | Monthly Cost (2026) | Key Reason |
|------|---------|---------------------|------------|
| **#1** | **V3: Медиалогия+Крибрум Full Stack** | **₽120K–205K ($1,340–2,300)** | Highest compliance score (10/10). Only stack with federal TV + radio monitoring in Russia. Медиалогия ИЦ is the accepted industry standard for PR ROI reporting to Russian stakeholders and investors. Крибрум covers Telegram channels — now the primary news distribution channel in Russia. Full 152-ФЗ data residency. |
| **#2** | **V1: Cision+Meltwater Global Enterprise** | **$8,000–15,000** | Highest Coverage score (10/10). PR Newswire distribution reaches AP/Reuters pickup network. GRIN influencer management scales to 1,000+ creators. Muck Rack journalist DB of 300K+ with verified contacts. Board-level AVE reporting. Use when the company has Series B+ funding and a full-time PR director. |
| **#3** | **V6: Crisis War Room** | **$6,325–12,050** | Mandatory add-on when reputation exposure is real (regulated sector, public company, past crisis). Signal AI monitors 4M+ sources with regulatory/government document tracking. Talkwalker ViralAlert detects content going viral before it peaks. Response from incident to distributed statement: <30 minutes. Best deployed as a layer on top of V3 or V1, not standalone. |

**Tier 3 gap:** None of the top-3 Tier 3 options natively combines Russian enterprise monitoring (V3) with global distribution (V1) in a single platform. The production architecture for a Russian brand with global ambitions is V3 (RU primary) + V12 (global AI-augmented outreach) + V6 crisis overlay — three stacks running in parallel, total $8K–14K/mo.

---

## Part 5: TOP 3 per Geographic Profile

### Russia-Primary (RU market = primary revenue)

| Rank | Variant | Why |
|------|---------|-----|
| **#1** | **V3: Медиалогия+Крибрум** | Only option with TV/radio; 152-ФЗ compliant; Медиалогия ИЦ is the industry-accepted KPI for PR ROI in Russia; Telegram coverage via Крибрум is irreplaceable |
| **#2** | **V11: Influencer Agency RU** | Best for paid creator programs; ERID/ФЗ-38 workflow is built in (Upfluence + ОРД registration); TrendHERO fake-follower detection protects budget from fraud |
| **#3** | **V2: Brand24 SMB RU+Global** | Entry-level RU stack; Brand24 covers VK + Telegram; Pressfeed.ru is the best entry point to Russian journalists without cold email; can be live in 1 day |

**RU-specific non-negotiables:**
- ERID маркировка required for all paid placements (effective 01.09.2023); ОРД token registration mandatory per post
- 152-ФЗ: personal data of Russian citizens must be stored on servers in Russia; Meltwater and Brand24 host outside Russia — acceptable for monitoring (no personal data collected), but not for storing journalist/influencer contact records
- Pressfeed.ru is the most efficient journalist access point in Russia: 50K+ journalists by topic, direct query-response model, ₽3,900–9,900/mo

---

### Global-Primary (US/EU primary, Russia secondary or none)

| Rank | Variant | Why |
|------|---------|-----|
| **#1** | **V12: AI-Augmented PR** | Best cost-efficiency for lean global teams; Claude Sonnet 4.6 personalizes 50 journalist pitches in 20 minutes; HARO automated triage gets Forbes/TechCrunch placement at near-zero cost per placement |
| **#2** | **V7: B2B Tech PR** | Muck Rack is the gold standard journalist database for US/EU B2B tech press; HubSpot pipeline integration measures coverage as pipeline influence; G2 reviews are persistent B2B SEO proof |
| **#3** | **V1: Cision+Meltwater Enterprise** | For companies at $10M+ ARR needing wire distribution to 4,000+ outlets, board-level AVE reporting, and 300K+ verified journalist contacts. Justified only with dedicated PR staff (2+ people) |

---

### Dual-Market (Russia + Global simultaneous)

| Rank | Variant | Why |
|------|---------|-----|
| **#1** | **V2: Brand24 SMB RU+Global** | Only single-vendor solution that monitors VK/Telegram AND English-language social/news in one interface; Pressfeed adds journalist access; deploy in 1 day; cost $150–270/mo |
| **#2** | **V12 (global) + V2 (RU)** as composite | V12 for AI-powered global pitch outreach + HARO; V2 Brand24 for RU social monitoring + Pressfeed journalist access; total $650–1,090/mo; covers 80% of dual-market needs |
| **#3** | **V3 (RU) + V7 (Global)** as composite | Enterprise dual-market: Медиалогия+Крибрум for RU coverage + B2B Tech PR for global journalist relations; total $2,200–4,800/mo; requires 3+ person team to manage two parallel stacks |

---

## Part 6: Persona-Based Recommendations

### Persona A: Startup (1–2 people, <$1M ARR, primarily Russia)

**Recommended stack:** V2 (Brand24 SMB) + V4 (Ultra-Budget HARO layer)
**Monthly cost (2026):** $150–310

**Rationale:** Brand24 covers VK and Telegram monitoring with Russian + English keyword tracking at $99/mo. Pressfeed.ru (₽3,900/mo) is the most direct path to Russian journalists — responding to journalist queries has a 3–8× higher success rate than cold pitching. HARO/Connectively is free and provides US/EU journalist opportunities. Claude Sonnet 4.6 drafts press releases and pitch responses at ~$8/mo. Total deployment time: 1 business day.

**ERID/ФЗ-38 handling:** Register manually at ord.vk.com for each paid placement. No dedicated ERID platform at this budget. Set a calendar reminder: ERID token must be embedded in post description before publishing ("Реклама. Erid: [TOKEN]").

**Upgrade trigger:** When monthly mentions exceed 1,000 (Brand24 Pro limit) OR when first influencer campaign launches (→ migrate to V11 for ERID automation).

---

### Persona B: Mid-Market (5–20 people, $1M–$10M ARR, Russia + Global)

**Recommended stack:** V12 (AI-Augmented PR) + V11 (RU Influencer layer)
**Monthly cost (2026):** $1,100–2,580

**Rationale:** V12 achieves 5× PR output for a lean team: 50 AI-personalized pitches per week, automated HARO triage under 45 minutes, bilingual press release drafting in 10 minutes. Muck Rack ($300–500/mo) provides the journalist database quality essential for mid-market coverage. V11 (LiveDune + TrendHERO + Upfluence, $800–1,400/mo) handles Russian influencer campaigns with built-in ERID compliance — the only safe option for paid creator placements in Russia.

**Critical add-on:** Register all paid influencer content in ОРД (ord.vk.com, ord.mts.ru, or ord.yandex.ru) via Upfluence's campaign workflow. Non-compliance fines: ₽100,000–500,000 per post. Average RU influencer campaign of 10 posts = ₽1M–5M fine exposure without ERID.

**Upgrade trigger:** When company faces first media crisis (→ add V6 Signal AI as a $3,000/mo overlay) OR when expanding to 3+ international markets (→ upgrade to V9 multi-market wire distribution).

---

### Persona C: PR Agency (managing 5–30 clients, mixed markets)

**Recommended stack:** V10 (Agency Multi-Brand) + V11 (RU Influencer) as client-specific add-on
**Monthly cost (2026):** $4,000–7,500 agency base; billed at 3–5× ($12,000–37,500 MRR)

**Rationale:** Prowly white-label newsrooms impress clients and reduce ad-hoc requests. Muck Rack agency plan shares journalist intelligence across all client accounts — the key efficiency multiplier for agencies. Cision agency billing isolates per-client distribution costs (easy charge-through). Slack Connect gives clients real-time coverage alerts without direct tool access. For Russian clients with influencer programs, V11 stack (Upfluence + LiveDune + TrendHERO) is added per-client with ERID compliance as a premium service line.

**Agency ERID service:** Each Russian client who runs paid influencer placements needs their own ОРД account. Agencies cannot share one ОРД account across clients — each brand must register separately. The agency's role is workflow management (brief → Upfluence → ОРД registration → post approval → ЕРИР reporting), not account holder.

---

## Part 7: Buy vs. Build Analysis

### Buy (SaaS stacks) — When to Choose

**Choose Buy when:**
- Team has 0–1 technical staff (no n8n/API expertise available)
- Time-to-first-output is measured in days, not weeks
- Compliance requirements (ERID, 152-ФЗ) require vendor accountability
- Journalist database quality matters (Muck Rack, Cision — not replicable without buy)
- Budget: $150–$3,000/month range where SaaS unit economics are favorable

**Recommended Buy stacks:**

| Budget | Stack | Deploy Time |
|--------|-------|-------------|
| <$300/mo | Brand24 Pro + Pressfeed + HARO free | 1 day |
| $500–1,000/mo | Brand24 + Muck Rack Solo + Claude API | 3 days |
| $1,000–2,500/mo | V7 (Muck Rack + HubSpot + GlockApps) | 1 week |
| $2,000+/mo RU | V3 (Медиалогия + Крибрум + Pressfeed) | 2 weeks (onboarding) |

---

### Build (Custom automation) — When to Choose

**Choose Build when:**
- Team has 1+ technical staff with n8n or Python/Node.js experience
- Volume exceeds SaaS plan limits (>10K mentions/mo, >100 journalist pitches/week)
- Custom integrations required (AmoCRM, custom Telegram bot, internal BI)
- Long-term cost reduction needed: $800/mo SaaS → $150/mo custom infrastructure
- Proprietary sentiment models needed (custom training on brand-specific vocabulary)

**Recommended Build components:**

| Layer | Custom Build | Stack |
|-------|-------------|-------|
| Sentiment NLP | n8n → Claude Haiku batch API | $0.0003/mention, unlimited scale |
| Journalist pitch engine | n8n + Muck Rack export + Claude Sonnet 4.6 | $0.02/pitch, 50 pitches in 20 min |
| HARO triage bot | n8n email trigger + Claude relevance scoring | $0/mo (free tier) + $5–15 API |
| Monitoring aggregator | Telegram Bot API + Brand24 webhooks + n8n | Unified alert stream, $0 infra |
| ERID workflow | n8n → ОРД API → Upfluence webhook | Reduces manual overhead per campaign |

**Build cost floor (2026):** ~$150–250/mo for Hetzner VPS (€9/mo) + n8n + Supabase + Claude API. Saves ~$400–600/mo vs. equivalent SaaS stack after 6-month breakeven.

**Critical build caveat:** Journalist databases (Muck Rack, Cision) cannot be replicated without buy. Build only the automation layer; always buy the intelligence database.

---

## Part 8: Anti-Patterns

### Anti-Pattern 1: Using Western Tools for Russia-Primary Brands

**Problem:** Meltwater, Cision, and Brand24 have limited VK and Telegram coverage. A Russian brand relying on Meltwater for social monitoring will miss 60–80% of RU-market mentions (VK = 97M MAU, Telegram channels = primary news distribution since 2022).

**Correct approach:** Медиалогия or Крибрум for Russian social/media. Brand24 is acceptable as a dual-market tool if VK/Telegram coverage is verified per keyword.

---

### Anti-Pattern 2: Running Paid Influencer Campaigns Without ERID

**Problem:** Every paid influencer placement on Russian internet platforms requires an ERID token from an ОРД (Operator of Advertising Data). Fine per violation: ₽100,000–500,000 per post. A 10-post campaign without ERID = ₽1M–5M fine exposure. The law has been enforced since September 2023 by Роскомнадзор.

**Correct approach:**
1. Register ad creative in ОРД (ord.vk.com, ord.mts.ru, or ord.yandex.ru)
2. Receive ERID token (issued within minutes for standard creatives)
3. Influencer must include in post: "Реклама. Erid: [TOKEN]" + advertiser name
4. Report completed campaign in ЕРИР within 30 days

**Stack that automates this:** V11 (Upfluence + LiveDune + ОРД workflow). Manual handling is workable at <5 posts/month; untenable at >20 posts/month.

---

### Anti-Pattern 3: Using V6 (Crisis War Room) as the Primary Stack

**Problem:** V6 (Signal AI + Talkwalker) costs $6,325–12,050/mo and is optimized for crisis detection — not routine monitoring, journalist relations, or influencer management. Using it as a baseline stack means paying $8K+/mo for capabilities you use 5% of the time.

**Correct approach:** Use V6 as an add-on layer during active crisis or high-exposure periods (product launch, M&A announcement, exec controversy). Primary stack should be V3 (RU) or V12 (Global) with a V6 escalation plan pre-configured but not contracted until needed.

---

### Anti-Pattern 4: Starting with V1 (Cision+Meltwater) Before Validating PR ROI

**Problem:** V1 costs $8,000–15,000/mo with 6–12 week procurement. For a company that has not yet proven that media coverage converts to pipeline, this spend is unjustifiable. Enterprise tools reward teams that already know what coverage they want.

**Correct approach:** Validate PR as a channel with V12 ($500–800/mo) for 3–6 months. If coverage generates measurable pipeline, scale to V1. If not, redirect budget to channels with proven ROI.

---

### Anti-Pattern 5: Treating Brand24 as a Crisis Tool

**Problem:** Brand24 has a 1-hour minimum detection latency and no viral acceleration detection. A crisis that reaches 100K views in 30 minutes (common on Telegram) will be invisible to Brand24 for 45–60 minutes — which is the entire critical response window.

**Correct approach:** Brand24 is a monitoring tool, not a crisis tool. For crisis SLA, add Talkwalker ViralAlert ($2,000–3,500/mo) or Signal AI ($3,000–5,000/mo) as a crisis-specific overlay.

---

### Anti-Pattern 6: Building NLP from Scratch When Claude Haiku Exists

**Problem:** Teams often allocate engineering time to train sentiment classifiers, build named-entity recognition, or deploy open-source NLP (BERT, spaCy) for media monitoring. This takes 2–8 weeks and produces inferior results for sarcasm, slang, and Russian-language nuance.

**Correct approach:** Claude Haiku via Anthropic API costs $0.0003/mention. For 10,000 mentions/month = $3/mo. Classify: positive / neutral / negative / crisis / sarcasm / competitor mention. Batch via n8n. Context window handles Russian slang, irony, and entity-level sentiment that rule-based classifiers miss. Custom NLP build is only justified at >1M mentions/month (≈$300/mo for Haiku vs. infrastructure cost of custom model).

---

## Part 9: Migration Paths

### Path 1: Startup → Mid-Market (Trigger: $500K ARR, 2+ PR needs)

```
Month 1–3: V4 (Ultra-Budget) + HARO free
  Cost: $0–40/mo
  Milestone: First 3 earned media placements
  
Month 3–6: V2 (Brand24 SMB)
  Cost: $150–270/mo
  Milestone: 500+ monthly mentions tracked; Pressfeed journalist relationships active
  
Month 6–12: V12 (AI-Augmented PR) — add Muck Rack
  Cost: $494–819/mo
  Milestone: 50+ journalist pitches/month via AI pipeline; HARO under 45 min
  
Month 12+: Add V11 (RU Influencer layer) if creator program launches
  Cost: +$800–1,400/mo
  Milestone: First 3 ERID-compliant influencer campaigns executed
```

**Data migration:** Brand24 exports mention history as CSV. Muck Rack imports journalist contacts from CSV. n8n workflows are portable — no vendor lock-in. Supabase retains all sentiment history.

---

### Path 2: RU Startup → Russian Enterprise (Trigger: ₽500M revenue, investor relations)

```
Month 1–6: V2 (Brand24 + Pressfeed)
  Cost: $150–270/mo
  Milestone: Baseline monitoring running; Pressfeed journalist network established
  
Month 6–18: V12 (AI-Augmented) + V11 (RU Influencer)
  Cost: $1,100–2,200/mo
  Milestone: AI pitch pipeline; first ERID-compliant influencer campaigns
  
Month 18+: V3 (Медиалогия + Крибрум)
  Cost: ₽120K–205K/mo
  Trigger: Federal TV coverage needed for investor relations; Медиалогия ИЦ required for board reporting
  Note: Медиалогия requires 2–4 weeks onboarding + integration work
```

**Migration checklist for V2 → V3:**
- Export Brand24 keyword list → recreate in Медиалогия (Brand24 exports via Settings → Keywords → CSV)
- Migrate journalist contacts from Pressfeed → Pressfeed Pro (same platform, upgrade)
- Carry over Claude Haiku sentiment pipeline — Медиалогия built-in NLP covers standard cases, Claude adds nuance
- Cancel Brand24 after 30-day parallel run (verify Медиалогия coverage parity)

---

### Path 3: Global SaaS → Dual-Market Expansion (Trigger: RU revenue >20% of total)

```
Existing: V7 (B2B Tech PR) or V12 (AI-Augmented)
  Adding: V2 Brand24 for RU monitoring layer ($99/mo Brand24 Pro)
  Adding: Pressfeed.ru (₽3,900/mo) for Russian journalist access
  Adding: V11 Influencer RU if creator program active
  
Total addition cost: $250–400/mo for RU monitoring
ERID requirement activates immediately on first paid RU placement
```

**Dual-market sync workflow (n8n):**
1. Brand24 webhook (RU mentions) → n8n → Claude Haiku → Slack #pr-ru-alerts
2. Muck Rack coverage alert (global) → n8n → Slack #pr-global-alerts
3. Weekly: n8n collects both streams → Claude Sonnet 4.6 generates bilingual executive summary → Telegram/Slack

---

### Path 4: Agency Building Russian Influencer Capability (ERID Compliance First)

```
Pre-requisite: Each agency client with RU paid placements must have own ОРД account
Week 1: Agency admin registers at ord.vk.com (free, 1 business day for approval)
Week 2: First client ОРД account set up; test ERID token flow with 1 post
Week 3: Upfluence (V11) integrated: Upfluence campaign → ОРД token request → influencer brief
Week 4: First compliant campaign live; ЕРИР reporting calendar set (30 days post-campaign)

Scale: Add LiveDune + TrendHERO per client; amortize at ₽4,990 + ₽3,900/mo per client
ERID workflow becomes a billable service line: ₽15,000–30,000/mo per client
```

---

## Part 10: Compliance Reference — ERID / ФЗ-38 Specifics

*This section applies to all stacks running paid influencer placements in Russia.*

### What Requires ERID Marking (as of 01.09.2023)

- Any paid placement by a blogger/influencer promoting goods, services, or brands
- Telegram channel posts marked as "advertising" (paid promotion)
- VK posts, stories, reels with commercial intent
- YouTube (Russian audience) sponsored content
- Dzen articles commissioned as brand content
- **Does NOT apply to:** organic posts, personal opinions, editorial content (journalists writing about a brand without payment)

### ERID Registration Flow

| Step | Action | Time | Tool |
|------|--------|------|------|
| 1 | Register advertiser in ОРД | 1 business day (first time) | ord.vk.com / ord.mts.ru / ord.yandex.ru |
| 2 | Register ad creative (text + image) | 10 minutes | ОРД portal |
| 3 | Receive ERID token | Instant–24h | ОРД system email |
| 4 | Influencer adds to post | Before publishing | Manual / Upfluence brief |
| 5 | Required post text | "Реклама. Erid: [TOKEN]. [Advertiser legal name]" | Post caption/description |
| 6 | Post campaign report in ЕРИР | Within 30 days of campaign end | erir.fed.ru |

### Fine Structure

| Violation | Fine |
|-----------|------|
| Missing ERID on paid post | ₽100,000–300,000 |
| Missing advertiser identification | ₽100,000–500,000 |
| Failure to report in ЕРИР | ₽200,000–500,000 |
| Repeated violations | Up to ₽1,000,000 + activity suspension |

### ОРД Selection Guide

| ОРД | Best For | Free? |
|-----|---------|-------|
| ОРД-А (VK) — ord.vk.com | VK, OK, Telegram | Free |
| МТС ОРД — ord.mts.ru | All platforms | Free |
| Яндекс ОРД — ord.yandex.ru | Yandex network + all platforms | Free |
| Ozon ОРД — ord.ozon.ru | Ozon Seller campaigns | Free |

Recommendation: Use МТС ОРД (ord.mts.ru) as the platform-neutral default. Supports all channels including Telegram, Instagram (Russian audience), and YouTube.

---

## Part 11: Architecture Comparison Summary

| Criterion | V2 Brand24 SMB | V3 Медиалогия+Крибрум | V12 AI-Augmented |
|-----------|---------------|----------------------|-----------------|
| Monthly Cost (2026) | $150–400 | $1,340–2,300 | $494–819 |
| Deploy Time | 1 day | 2–4 weeks | 3–5 days |
| RU Coverage | Good (VK+Telegram) | Excellent (TV+radio+web+social) | Good (Brand24 layer) |
| Global Coverage | Good | Poor | Good |
| Sentiment NLP | Haiku batch ($0.0003/mention) | Built-in (NLP professional) | Haiku + Sonnet |
| ERID Compliance | Manual | Manual (external workflow) | Manual + n8n assist |
| Crisis Depth | Low | Medium | Medium |
| Best For | Dual-market SMB | Russian enterprise | Lean AI-first team |
| Recommended Phase | Month 1–12 | Month 12+ (RU-primary brands) | Month 3–18 |

---

## Final Selection: Recommended Architectures for B2B Marketing Analytics Company

Given the company profile (B2B analytics, Russia primary, global secondary, 1–5 person team, need for ERID compliance, need for bilingual press capacity):

**Phase 1 (now, Month 1–6):** V2 Brand24 SMB + Pressfeed.ru + Claude Sonnet 4.6 (V4 layer)
- Cost: $200–350/mo (2026)
- Goal: Baseline monitoring, first journalist relationships, HARO placements

**Phase 2 (Month 4–12):** Migrate to V12 AI-Augmented PR as primary
- Cost: $494–819/mo (2026)
- Goal: Scale to 50 AI-personalized pitches/week; automated HARO triage <45 min; bilingual coverage

**Phase 3 (Month 8+ if influencer program):** Add V11 RU Influencer layer
- Cost: +$800–1,400/mo (2026)
- Goal: ERID-compliant creator campaigns; TrendHERO fake-follower protection

**Phase 4 (Month 18+ at $5M+ ARR or investor relations need):** Evaluate V3 Медиалогия+Крибрум
- Cost: ₽120K–205K/mo ($1,340–2,300)
- Trigger: Federal TV coverage required; board-level ИЦ reporting needed; state-adjacent relationships

**Crisis overlay (add when needed, not in advance):** V6 Signal AI single-brand tier
- Cost: $3,000/mo (2026) when contracted; not recurring
- Trigger: High-stakes product launch, funding announcement, or first negative narrative detection
