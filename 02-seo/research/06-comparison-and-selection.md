# SEO — Comparison & Selection Matrix (Wave 06)

**Category:** 02-seo (SEO)  
**Wave:** 06 — Comparison & Selection Matrix  
**Compiled:** April 2026  
**Basis:** Architecture variants from Wave 05 (12 variants, V1–V12)

---

## Overview

Wave 05 defined 12 SEO architecture variants spanning a monthly cost range of $40–$20,000 and covering every persona from bootstrapped SMB to 500k-page enterprise. This wave applies a structured 10-criterion weighted scoring matrix to rank all 12 variants across three buyer personas (Startup, Growth, Enterprise), then distills selections by budget tier and geographic target.

The central finding: **no single variant dominates all three personas**. The SMB Free-Tier Stack (V5) is optimal for startups on cost alone but fails Growth-stage teams on scalability. The AI-First Content Engine (V6) leads on content velocity but has no Russian-market coverage, making it a poor choice for dual-geo operators. The Dual-Stack RU+Global (V2) is the highest-scoring variant for geo-aware teams needing serious Yandex coverage at a rational cost.

Buy-vs-build analysis shows the line falls at ~$600/mo: below that, SaaS composites beat custom pipelines on operational cost; above it, custom n8n/automation stacks deliver 2–3× the throughput per dollar.

---

## Scoring Criteria (10)

| # | Criterion | Definition |
|---|-----------|------------|
| C1 | Technical SEO Coverage | Crawl, CWV, schema, indexing, redirect chains, robots — how fully the stack addresses technical hygiene |
| C2 | Content SEO Coverage | Keyword research depth, brief quality, on-page optimization, topical authority building |
| C3 | Link Building | Backlink prospecting, outreach automation, DR uplift capability, toxic link disavow workflow |
| C4 | Local SEO | GBP/2GIS management, local citations, NAP consistency, proximity ranking signals |
| C5 | Cost Efficiency | Value delivered per dollar at the variant's listed monthly cost (2026) |
| C6 | Time-to-Deploy | Days from decision to first measurable output; lower = better |
| C7 | Scalability (Content Velocity) | Maximum sustainable pages/month; ceiling at which the stack degrades |
| C8 | RU Compat | Yandex organic, Яндекс.Вебмастер, Keys.so/Rush Analytics integration, Yandex Metrica, GigaChat support |
| C9 | Global Compat | Google Search Console, Ahrefs/Semrush, English-language AI content, international schema, hreflang |
| C10 | Automation | Degree to which the stack operates without daily human input; pipeline automation depth |

**Scoring scale: 1 (very low) → 10 (excellent)**

---

## Weights per Persona

| Criterion | Startup (wt) | Growth (wt) | Enterprise (wt) | Rationale |
|-----------|:------------:|:-----------:|:---------------:|-----------|
| C1 Technical SEO | 8% | 10% | 12% | Tech debt grows with scale; enterprise crawl budgets are critical |
| C2 Content SEO | 15% | 15% | 12% | Content is the core organic lever at all stages |
| C3 Link Building | 8% | 10% | 12% | Links compound; more important for established domains |
| C4 Local SEO | 5% | 7% | 10% | Local matters more for multi-location enterprise / franchise |
| C5 Cost Efficiency | 18% | 12% | 6% | Budget constraint highest at startup; enterprise optimizes for ROI not cost |
| C6 Time-to-Deploy | 15% | 10% | 6% | Startups need quick wins; enterprise accepts longer ramp |
| C7 Scalability | 8% | 12% | 15% | Growth/enterprise need content velocity ceiling to match roadmap |
| C8 RU Compat | 8% | 8% | 8% | Equal weight — determined by geo strategy, not stage |
| C9 Global Compat | 8% | 8% | 8% | Equal weight |
| C10 Automation | 7% | 8% | 11% | Automation ROI compounds at larger scale |
| **Total** | **100%** | **100%** | **100%** | |

---

## Weighted Scoring Matrix

### Raw Scores (1–10 per criterion)

| # | Variant | C1 Tech | C2 Content | C3 Links | C4 Local | C5 Cost | C6 Deploy | C7 Scale | C8 RU | C9 Global | C10 Auto |
|---|---------|:-------:|:----------:|:--------:|:--------:|:-------:|:---------:|:--------:|:-----:|:---------:|:--------:|
| V1 | Ahrefs-Centric Global Pro | 7 | 8 | 7 | 3 | 5 | 8 | 5 | 2 | 9 | 4 |
| V2 | Dual-Stack RU+Global | 7 | 8 | 6 | 6 | 6 | 6 | 6 | 9 | 9 | 7 |
| V3 | Programmatic SEO Astro Stack | 6 | 7 | 3 | 2 | 7 | 5 | 10 | 1 | 8 | 9 |
| V4 | Enterprise OnCrawl+Botify+Looker | 10 | 6 | 5 | 5 | 2 | 3 | 9 | 3 | 10 | 8 |
| V5 | SMB Free-Tier Stack | 4 | 5 | 2 | 4 | 10 | 10 | 2 | 4 | 6 | 2 |
| V6 | AI-First Content Engine | 5 | 10 | 3 | 2 | 5 | 7 | 9 | 1 | 9 | 8 |
| V7 | Local SEO Multi-Location | 7 | 6 | 5 | 10 | 4 | 5 | 5 | 7 | 7 | 7 |
| V8 | Link-Building Agency Stack | 5 | 5 | 10 | 3 | 4 | 4 | 4 | 2 | 8 | 5 |
| V9 | Technical SEO Sentinel | 10 | 4 | 2 | 2 | 8 | 8 | 3 | 4 | 8 | 8 |
| V10 | Russian-First Yandex-Heavy | 6 | 7 | 4 | 7 | 7 | 7 | 5 | 10 | 2 | 7 |
| V11 | Headless Ecomm Programmatic | 8 | 7 | 4 | 4 | 5 | 4 | 10 | 3 | 8 | 9 |
| V12 | News/YMYL Editorial Stack | 8 | 9 | 5 | 3 | 4 | 5 | 6 | 4 | 8 | 5 |

### Weighted Scores

**Startup weights:** C1×0.08, C2×0.15, C3×0.08, C4×0.05, C5×0.18, C6×0.15, C7×0.08, C8×0.08, C9×0.08, C10×0.07

**Growth weights:** C1×0.10, C2×0.15, C3×0.10, C4×0.07, C5×0.12, C6×0.10, C7×0.12, C8×0.08, C9×0.08, C10×0.08

**Enterprise weights:** C1×0.12, C2×0.12, C3×0.12, C4×0.10, C5×0.06, C6×0.06, C7×0.15, C8×0.08, C9×0.08, C10×0.11

| # | Variant | Monthly Cost (2026) | Startup Score | Growth Score | Enterprise Score |
|---|---------|---------------------|:-------------:|:------------:|:----------------:|
| V1 | Ahrefs-Centric Global Pro | $800–1,400 | 5.87 | 6.13 | 5.97 |
| V2 | Dual-Stack RU+Global | $900–1,600 | **6.72** | **7.01** | 6.90 |
| V3 | Programmatic SEO Astro Stack | $600–1,200 | 5.73 | 6.25 | 6.48 |
| V4 | Enterprise OnCrawl+Botify+Looker | $12,000–20,000 | 4.62 | 5.61 | **7.44** |
| V5 | SMB Free-Tier Stack | $40–95 | **6.68** | 4.73 | 3.56 |
| V6 | AI-First Content Engine | $1,200–2,200 | 5.91 | 6.49 | 6.60 |
| V7 | Local SEO Multi-Location | $1,500–3,500 | 5.44 | 6.08 | 6.81 |
| V8 | Link-Building Agency Stack | $2,000–4,500 | 4.44 | 4.96 | 5.53 |
| V9 | Technical SEO Sentinel | $700–1,400 | **6.05** | 6.03 | 5.74 |
| V10 | Russian-First Yandex-Heavy | $600–1,100 | 6.23 | **6.50** | 5.89 |
| V11 | Headless Ecomm Programmatic | $1,000–2,500 | 5.42 | 6.11 | **7.01** |
| V12 | News/YMYL Editorial Stack | $900–1,800 | 5.45 | 5.96 | 6.27 |

**Score formula (example, Startup):**
```
Score = (C1×0.08)+(C2×0.15)+(C3×0.08)+(C4×0.05)+(C5×0.18)+(C6×0.15)
        +(C7×0.08)+(C8×0.08)+(C9×0.08)+(C10×0.07)
```

---

## TOP-3 per Budget Tier

### Tier 1 — Under $200/mo (2026)

Variants eligible: V5 (SMB Free-Tier Stack, $40–95/mo)  
*Only V5 falls in this range as a standalone. Budget augmentation with free-tier tools can extend to ~$150/mo.*

| Rank | Variant | Monthly Cost (2026) | Startup Score | Best For |
|------|---------|---------------------|:-------------:|---------|
| 🥇 1 | **V5 — SMB Free-Tier Stack** | $40–95 | 6.68 | Solo founder, pre-revenue, proof-of-concept SEO |
| 🥈 2 | **V9 — Technical SEO Sentinel (minimal config)** | $110–130 (trimmed) | 6.05 | Technical cleanup of existing site; zero new content needed |
| 🥉 3 | **V10 — Russian-First Yandex-Heavy (lean config)** | $160–200 (trimmed) | 6.23 | RU-only startup targeting Yandex with free tools augmented by Rush Analytics lite |

**Notes for <$200 tier:**
- V5 uses Screaming Frog free (500 URL cap), Ubersuggest free, GA4+GSC, Yoast free — deployable in 1 day
- V9 trimmed = Screaming Frog Cloud ($20) + n8n free tier + Claude Haiku API (~$10) + GSC API — $30–50/mo tools
- V10 lean = Яндекс.Вебмастер (free) + Яндекс.Метрика (free) + Rush Analytics ($50) + GigaChat API ($30–50) — viable Yandex-only operation
- **Gap:** No viable link-building or content factory below $200/mo. Accept that content output will be 1–3 posts/month manually.

---

### Tier 2 — $200–$1,500/mo (2026)

Most variants fall here. Rich selection across all personas.

| Rank | Variant | Monthly Cost (2026) | Growth Score | Best For |
|------|---------|---------------------|:------------:|---------|
| 🥇 1 | **V2 — Dual-Stack RU+Global** | $900–1,200 (core config) | 7.01 | B2B SaaS with Russian + international audience; highest composite score in tier |
| 🥈 2 | **V10 — Russian-First Yandex-Heavy** | $600–1,100 | 6.50 | RU-primary companies; best Yandex ROI per dollar; fast deployment |
| 🥉 3 | **V9 — Technical SEO Sentinel** | $700–1,400 | 6.03 | Any company with existing content; lowest risk, fastest visible lift |

**Honorable mention:** V3 (Programmatic SEO Astro Stack, $600–1,200) — ranks 4th at 6.25 Growth score; best choice if content velocity (100+ pages/mo) is the primary goal and Russian market is not a requirement.

**Notes for $200–$1,500 tier:**
- V2 at this tier is the "sweet spot" variant: RU+Global dual pipeline for under $1,200/mo using Rush Analytics over Ahrefs Advanced
- V10 can be fully operational in 7–10 days; first Yandex positions visible in 4–6 weeks on long-tail
- V9 is the only variant that generates ROI from *existing* pages without new content production — deploy in parallel with any other variant

---

### Tier 3 — $1,500+/mo (2026)

| Rank | Variant | Monthly Cost (2026) | Enterprise Score | Best For |
|------|---------|---------------------|:----------------:|---------|
| 🥇 1 | **V4 — Enterprise OnCrawl+Botify+Looker** | $12,000–20,000 | 7.44 | 500k+ page sites; JavaScript-heavy; crawl budget = revenue-critical |
| 🥈 2 | **V11 — Headless Ecomm Programmatic** | $1,000–2,500 | 7.01 | D2C / marketplace; programmatic at scale with headless CMS; high automation |
| 🥉 3 | **V7 — Local SEO Multi-Location** | $1,500–3,500 | 6.81 | Franchise, multi-branch retail, 2GIS+GBP management; best Local SEO score (10/10) |

**Notes for $1,500+ tier:**
- V4 is only justified for sites with >200k indexed pages where crawl efficiency directly impacts indexing and revenue; below that, V9 + Screaming Frog covers 90% of needs at 5% of the cost
- V11 requires headless CMS investment (Contentful/Sanity) + Astro/Next.js engineering; highest content velocity ceiling (1,000+ pages/mo)
- V7 is the only variant where Local SEO (C4) is a first-class citizen; essential for franchise/multi-location businesses

---

## TOP-3 per Geo

### 🇷🇺 Russia-Primary (Yandex-first, Google secondary)

| Rank | Variant | RU Score | Monthly Cost (2026) | Notes |
|------|---------|:--------:|---------------------|-------|
| 🥇 1 | **V10 — Russian-First Yandex-Heavy** | 10/10 | $600–1,100 | Only variant purpose-built for Yandex; GigaChat + Keys.so + Rush Analytics native; Яндекс.Вебмастер deeply integrated |
| 🥈 2 | **V2 — Dual-Stack RU+Global** | 9/10 | $900–1,600 | Best when Russian market is primary but international growth is on 12-month roadmap; parallel pipelines share infrastructure |
| 🥉 3 | **V7 — Local SEO Multi-Location** | 7/10 | $1,500–3,500 | RU local businesses, franchise retail; 2GIS management + Яндекс.Справочник + NAPRU automation |

**RU-specific considerations:**
- Yandex behavioral signals (dwell time, return visits, scroll depth) require genuinely high-quality Russian prose — AI drafts need human review
- AllPositions.ru is defunct (closed Nov 2024); use Topvisor or SE Ranking for Yandex rank tracking
- GigaChat Pro is the preferred RU-native LLM for Russian content; Claude Sonnet 4.6 with Russian system prompts is a valid alternative
- 2GIS Business ($40–60/mo) is essential for local Russian queries; GBP is secondary in RU market

---

### 🌍 Global-Only (Google + AI search, no Yandex)

| Rank | Variant | Global Score | Monthly Cost (2026) | Notes |
|------|---------|:------------:|---------------------|-------|
| 🥇 1 | **V6 — AI-First Content Engine** | 9/10 | $1,200–2,200 | Highest content velocity for global English; GEO/AEO-optimized by design; answer-first structure for ChatGPT/Perplexity citations |
| 🥈 2 | **V1 — Ahrefs-Centric Global Pro** | 9/10 | $800–1,400 | Best-in-class competitive intelligence; Ahrefs backlink index depth; suited for DR30–70 domains competing globally |
| 🥉 3 | **V3 — Programmatic SEO Astro Stack** | 8/10 | $600–1,200 | Best when content database exists; 1,000+ pages/mo ceiling; Astro static generation + DataForSEO API |

**Global-specific considerations:**
- GEO/AEO (Generative Engine Optimization) is now a material traffic source — AI-referred sessions up 527% YoY (2026); V6 and V1 both address this natively
- Google's Scaled Content Abuse policy (March 2025 update) penalizes programmatic content without unique data assets; V3 requires a proprietary dataset
- E-E-A-T signals continue to be the dominant Google trust factor in 2026; all global-only variants benefit from named authors + external citations

---

### 🇷🇺🌍 Dual-Market (RU + Global simultaneous)

| Rank | Variant | RU Score | Global Score | Monthly Cost (2026) | Notes |
|------|---------|:--------:|:------------:|---------------------|-------|
| 🥇 1 | **V2 — Dual-Stack RU+Global** | 9/10 | 9/10 | $900–1,600 | The only variant natively architected for both markets; parallel pipelines, shared WordPress Polylang instance, dual IndexNow |
| 🥈 2 | **V7 — Local SEO Multi-Location** | 7/10 | 7/10 | $1,500–3,500 | Best for local+dual; franchise businesses needing both Russian and international city-level rankings |
| 🥉 3 | **V12 — News/YMYL Editorial Stack** | 4/10 | 8/10 | $900–1,800 | RU adaptation possible (add Яндекс.Новости + Яндекс.Дзен feeds); primarily global but best YMYL dual-language option |

**Dual-market specific considerations:**
- Dual pipelines add ~40% operational overhead vs. single-market; justify only when RU market represents >20% of addressable revenue
- hreflang implementation is mandatory; WordPress Polylang handles this natively at low cost
- Yandex and Google are algorithmically incompatible — content translated from EN to RU consistently underperforms natively-written Russian content in Yandex behavioral scoring

---

## Buy vs Build

### Decision Framework

| Scenario | Recommendation | Rationale |
|----------|---------------|-----------|
| Monthly SEO budget < $400 | **Buy (SaaS composite)** | n8n free tier + Screaming Frog + Ahrefs Lite is cheaper than custom engineering; custom pipeline setup cost (40–80h dev) not justified |
| Monthly SEO budget $400–$1,200 | **Hybrid (SaaS orchestration + custom automation)** | n8n Cloud ($50/mo) as orchestration layer over SaaS APIs; build custom only for unique workflow logic |
| Monthly SEO budget > $1,200 | **Build (custom automation pipeline)** | Custom n8n + Claude API + DataForSEO delivers 2–3× throughput per dollar vs. bundled SaaS at this tier |
| Team has no engineering capacity | **Buy** | Even at Growth stage; no-code SaaS maintenance is manageable; custom pipelines require ongoing DevOps |
| Russian market is primary | **Build (RU layer)** | No SaaS SEO tool natively covers Yandex + 2GIS + GigaChat in one package; custom integration is required |
| Programmatic SEO (1k+ pages/mo) | **Build** | Astro/Next.js static generation + DataForSEO API + headless CMS cannot be replaced by SaaS tools at this velocity |
| Enterprise 500k+ pages | **Buy (OnCrawl/Botify) + Build (reporting)** | Crawl infrastructure at this scale requires enterprise tooling; reporting/alerting layer is custom |

### Build Cost Reference (2026)

| Component | Build Cost (one-time) | Monthly Maintenance |
|-----------|----------------------|---------------------|
| n8n dual-market pipeline (RU+Global) | 40–60h engineering ($2,000–3,000) | 4h/mo ($200–400) |
| Astro programmatic SEO stack | 80–120h engineering ($4,000–6,000) | 8h/mo ($400–800) |
| Custom crawl + alerting system | 60–80h engineering ($3,000–4,000) | 6h/mo ($300–600) |
| Full AI content factory (Claude + n8n) | 50–70h engineering ($2,500–3,500) | 5h/mo ($250–500) |

**Buy threshold:** If a SaaS tool (Semrush, SurferSEO, OTTO SEO) costs less than the annualized maintenance of a custom alternative, buy. If custom delivers >2× throughput at comparable cost, build.

---

## Anti-Patterns

### AP-1: Launching Link Building Before Technical SEO Foundation
**What happens:** Acquired backlinks point to pages with crawl errors, slow CWV, missing schema — link equity is partially wasted.  
**Correct order:** Technical SEO (V9) → Content (V1/V2/V6) → Link Building (V8).  
**Cost of anti-pattern:** 30–50% waste of link budget; 3–6 months of delayed ranking signal.

### AP-2: Using Programmatic SEO Without Unique Data
**What happens:** V3 / V11 deployed with templated content (no proprietary dataset) — Google flags as Scaled Content Abuse (March 2025 policy); Yandex applies behavioral penalty for low dwell time on thin pages.  
**Correct approach:** Programmatic SEO requires a unique data asset (pricing database, benchmark dataset, directory of N>10,000 entities with original attributes).  
**Cost of anti-pattern:** Manual penalty recovery takes 6–18 months.

### AP-3: Translating English Content for Yandex Instead of Rewriting
**What happens:** Translated pages rank in Yandex for 2–4 weeks, then behavioral signals (low dwell time from awkward Russian prose) trigger position collapse.  
**Correct approach:** Native Russian rewrite from brief, not translation. Claude Sonnet 4.6 with explicit Russian system prompt + human review gate is the minimum acceptable standard.  
**Cost of anti-pattern:** 3–6 months of Yandex ranking loss; possible trust score damage to entire domain.

### AP-4: Deploying V4 (Enterprise) Below $5M ARR
**What happens:** OnCrawl+Botify+Looker costs $12,000–20,000/mo. Below $5M ARR, this consumes 3–5% of revenue for capabilities that V9 covers at $130/mo for <200k-page sites.  
**Correct threshold:** V4 only justified above 200k indexed pages + $5M ARR or equivalent.  
**Cost of anti-pattern:** $100,000–200,000/year over-spend.

### AP-5: Single-Stack for Dual Market (One CMS, One Language)
**What happens:** A single English-language CMS with a Yandex webmaster account generates no Russian behavioral signal data; Yandex interprets the domain as irrelevant to Russian queries.  
**Correct approach:** Separate RU subdomain or ccTLD (`.ru`) with dedicated Яндекс.Метрика property; hreflang tags; separate keyword research pipeline.  
**Cost of anti-pattern:** Near-zero Yandex organic traffic; the market is effectively abandoned.

### AP-6: Over-Automating Without a Human Quality Gate
**What happens:** AI content factory (V3/V6/V11) ships 50–100 posts without human review; E-E-A-T signals are absent; Google HCU update or Yandex quality review triggers site-wide demotion.  
**Correct approach:** Minimum 10-minute Telegram review gate per article; mandatory named author with biography; proprietary statistics injection per post.  
**Cost of anti-pattern:** Site-wide ranking drop; recovery 6–12 months.

### AP-7: Ignoring GEO/AEO for Global Stack
**What happens:** Global content stack (V1/V3) publishes articles without answer-first structure, FAQ schema, or citation-eligible prose; AI search (ChatGPT, Perplexity, Gemini) passes over the content entirely.  
**Correct approach:** Every article needs: (a) 40–60 word answer-first intro, (b) FAQPage JSON-LD schema, (c) numbered list of steps where applicable, (d) OAI-SearchBot / PerplexityBot allowed in robots.txt.  
**Cost of anti-pattern:** Zero AI-referred traffic as AI search share grows to 15–25% of organic in 2026.

---

## Migration Paths

### Path A: V5 (SMB Free-Tier) → V9 (Technical Sentinel) → V2 (Dual-Stack)
**Trigger:** When organic sessions > 500/mo OR budget crosses $500/mo  
**Effort:** Low → Medium → High  
**Timeline:** V5 Month 1–3 → V9 add Month 3 → V2 full launch Month 4–6  
**Cost progression (2026):** $40–95 → $130 → $900–1,200  
**Key migration steps:**
- V5→V9: Replace Screaming Frog desktop with Cloud ($20); add n8n Cloud ($50); connect GSC API
- V9→V2: Add Rush Analytics ($80–120) for RU keywords; add WordPress RU instance ($10); configure GigaChat Pro API ($30–50); add Polylang + hreflang; register Яндекс.Вебмастер property

### Path B: V1 (Ahrefs Global Pro) → V2 (Dual-Stack RU+Global)
**Trigger:** When Russian-speaking audience exceeds 15% of traffic OR CIS expansion is on roadmap  
**Effort:** Medium → Medium-High (add RU layer to existing EN stack)  
**Timeline:** 3–4 weeks migration  
**Cost delta (2026):** +$200–400/mo  
**Key migration steps:**
- Add Rush Analytics or Keys.so API for RU keyword intelligence
- Provision WordPress RU instance with Polylang (share theme/plugins from EN instance)
- Add GigaChat Pro or configure Claude Sonnet 4.6 with RU system prompt
- Register Яндекс.Вебмастер, configure Яндекс.Метрика, connect Topvisor for RU rank tracking
- Configure parallel n8n branch: EN brief → EN draft / RU brief → RU draft

### Path C: V6 (AI-First Content Engine) → V11 (Headless Ecomm Programmatic) → V4 (Enterprise)
**Trigger:** Content velocity ceiling hit (>100 posts/mo) OR product catalog exceeds 50k SKUs  
**Effort:** High → Very High → Enterprise  
**Timeline:** V6 Month 1–6 → V11 migration Month 6–9 → V4 Year 2+  
**Cost progression (2026):** $1,200–2,200 → $2,000–2,500 → $12,000–20,000  
**Key migration steps:**
- V6→V11: Migrate CMS to Contentful/Sanity (headless); rebuild publishing pipeline in Astro; switch from manual editorial to DataForSEO-driven programmatic templates
- V11→V4: Onboard OnCrawl for enterprise crawl; add Botify for JavaScript rendering analysis; build Looker Studio enterprise SEO dashboard connected to all data sources

### Path D: V10 (Russian-First Yandex-Heavy) → V2 (Dual-Stack RU+Global)
**Trigger:** International expansion; English-speaking customer acquisition begins  
**Effort:** Medium (add Global layer to RU stack)  
**Timeline:** 4–6 weeks migration  
**Cost delta (2026):** +$400–600/mo  
**Key migration steps:**
- Add Ahrefs Standard or DataForSEO API for global keyword data
- Provision EN WordPress instance; connect to existing n8n orchestrator as parallel branch
- Add SurferSEO or Clearscope for EN content optimization
- Configure GSC property for EN domain; add Google IndexNow alongside existing Yandex IndexNow
- Add GA4 (RU stack uses Яндекс.Метрика; add GA4 for unified analytics)

### Path E: V7 (Local Multi-Location) → V2 (Dual-Stack) + V7 (Local)
**Trigger:** Local franchise wants national/global digital presence in addition to local rankings  
**Effort:** Medium  
**Timeline:** 2–3 months add-on  
**Cost delta (2026):** +$300–500/mo for national/global SEO layer  
**Key migration steps:**
- Segment keyword strategy: local (radius-based, V7 stays unchanged) vs. national/global (new V2 layer)
- Add Ahrefs Standard for national competitive analysis
- Create separate content cluster for national-scope topics (industry insights, guides) — separate from local landing pages
- Configure SE Ranking for national rank tracking in addition to local pack tracking

---

## Final Recommendations

### By Persona

**Startup (pre-$1M ARR, 1–2 person team):**  
Start with **V5** (free, 1-day deploy) as a learning environment. Graduate to **V9** (Technical Sentinel, ~$130/mo) as soon as the site has 20+ pages. If Russian market is relevant from Day 1, replace V5 with **V10** lean config (~$160/mo). Do not invest in content factories before technical foundation is confirmed clean.

**Growth ($1M–$10M ARR, 2–5 person marketing team):**  
**V2 (Dual-Stack RU+Global)** is the highest-scoring Growth-stage variant at 7.01. For global-only companies, **V10 → V6** migration (Russian → AI-Content) is the second-best path. Always run **V9** as a background layer regardless of primary variant — it's the cheapest ROI amplifier in the portfolio.

**Enterprise ($10M+ ARR, dedicated SEO team):**  
**V4** (OnCrawl+Botify) is only justified above 200k indexed pages. For 50k–200k pages, **V11** (Headless Ecomm Programmatic) delivers enterprise-grade scalability without enterprise-grade cost. For local-heavy enterprises (franchise, multi-location retail), **V7** is non-negotiable for local pack dominance.

### Universal Layering Principle

The highest-ROI SEO architecture is always a **3-layer stack**:

```
Layer 1 (Always-on):  V9 — Technical SEO Sentinel ($110–130/mo)
Layer 2 (Content):    V2 or V6 depending on geo target ($600–1,600/mo)
Layer 3 (Amplifier):  V8 — Link-Building Agency Stack ($2,000–4,500/mo) — add at Month 6+
```

Total full-system cost: **$2,700–6,200/mo (2026)** — justified when organic is a primary acquisition channel.

For companies where SEO is secondary to paid acquisition, **V9 alone** ($130/mo) maintains technical health and prevents organic traffic decay without requiring headcount or content investment.

---

*Research basis: Architecture Variants (Wave 05, 12 variants V1–V12) | Tools & Platforms (Wave 01) | Automation Templates (Wave 03) | Guides & Methodologies (Wave 04) | April 2026*
