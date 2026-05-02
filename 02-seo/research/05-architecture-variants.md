# SEO — Architecture Variants (Wave 05)

**Category:** 02-seo (SEO)  
**Wave:** 05 — Architecture Variants  
**Compiled:** April 2026  
**Scope:** End-to-end SEO stacks for 12 distinct personas — from solo blogger to 100-location franchise

---

## Overview

SEO architecture is fundamentally a function of four intersecting dimensions: **content velocity** (how many pages/posts you ship per month), **domain authority** (your backlink profile maturity and trust signals), **technical complexity** (JavaScript rendering, crawl budget, Core Web Vitals), and **localization** (single-language global vs. dual-market Russia+world). A stack optimized for one dimension will actively underperform on the others — a programmatic engine that ships 500 pages/month will collapse if it lacks link building infrastructure, while a link-building agency stack produces zero benefit if the technical foundation has crawl traps. Choosing the wrong architecture is not just a cost problem — it's a time-sink that can freeze a domain's growth for 6–18 months while you rebuild.

The twelve variants below span the full decision space: from a free-tier SMB stack that costs under $100/month to an enterprise OnCrawl+Botify+Looker deployment at $15,000+/month, from single-language global stacks to purpose-built dual-market Russian+international pipelines. Each variant is scored on six axes — Coverage (how completely the stack addresses technical+content+link+local SEO), Cost efficiency, Time-to-Deploy, Scalability ceiling, Moat quality (how hard it is to replicate), and Automation depth — so you can make an evidence-based selection rather than a brand-familiarity choice.

---

## Decision Matrix

| # | Variant Name | Persona | Monthly Cost (2026) | Automation | Complexity | RU-market? |
|---|-------------|---------|---------------------|------------|------------|-----------|
| V1 | Ahrefs-Centric Global Pro | Mid-market global SaaS | $800–1,400 | Medium | Medium | Partial |
| V2 | Dual-Stack RU+Global | B2B Russia+export | $900–1,600 | High | High | Primary |
| V3 | Programmatic SEO Astro Stack | Data-rich content sites | $600–1,200 | Very High | High | No |
| V4 | Enterprise OnCrawl+Botify+Looker | Enterprise 500k+ pages | $12,000–20,000 | High | Very High | No |
| V5 | SMB Free-Tier Stack | Bootstrapped SMB | $40–95 | Low | Low | Partial |
| V6 | AI-First Content Engine | Content-led SaaS | $1,200–2,200 | Very High | Medium | No |
| V7 | Local SEO Multi-Location | Franchise 100+ branches | $1,500–3,500 | High | High | Dual |
| V8 | Link-Building Agency Stack | Agency / DR50+ campaigns | $2,000–4,500 | Medium | High | No |
| V9 | Technical SEO Sentinel | Tech-heavy SaaS/ecomm | $700–1,400 | High | High | No |
| V10 | Russian-First Yandex-Heavy | RU e-commerce / services | $600–1,100 | High | Medium | Exclusive |
| V11 | Headless Ecomm Programmatic | D2C / marketplace | $1,000–2,500 | Very High | High | Partial |
| V12 | News/YMYL Editorial Stack | News, legal, health, finance | $900–1,800 | Medium | High | Partial |

---

## Variant 1 — Ahrefs-Centric Global Pro

### Best For
Mid-market B2B/SaaS companies targeting global English-speaking markets with a dedicated 1–3 person SEO team. Domain Rating 30–70, 50–200 blog posts/year target, no programmatic needs, but deep competitive research is core to strategy.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Tech SEO crawl | Screaming Frog SEO Spider (scheduled) | $25/mo (annual) |
| Tech SEO monitoring | Lighthouse CI via GitHub Actions | Free |
| Keyword + competitive intel | Ahrefs Standard | $249/mo |
| Secondary keyword research | Semrush Pro | $140/mo |
| Content optimization | Clearscope | $189/mo |
| CMS | WordPress (self-hosted) | $15/mo (hosting) |
| AI drafting | Claude Sonnet 4.6 API | $80–150/mo |
| Analytics | GA4 + GSC | Free |
| Reporting | Ahrefs + GA4 Looker Studio connector | Free |
| Link prospecting | Ahrefs Link Intersect + manual outreach | Included in Ahrefs |

**Estimated Total:** $720–800/mo tools + $80–150 AI = **$800–950/mo (2026)**

### Data-Flow Diagram

```
┌────────────────────────────────────────────────────────────────┐
│                   WEEKLY KEYWORD SPRINT                         │
│  SEO Lead → Ahrefs Keyword Explorer → export CSV               │
└───────────────────────┬────────────────────────────────────────┘
                        │ priority keywords
          ┌─────────────▼──────────────┐
          │    Clearscope Brief Gen     │ ← SERP analysis
          │    (content grade target)   │   competitor outline
          └─────────────┬──────────────┘
                        │ brief + NLP terms
          ┌─────────────▼──────────────┐
          │  Claude Sonnet 4.6 Draft   │ ← system prompt with
          │  (API, structured output)   │   brand voice + DoD
          └─────────────┬──────────────┘
                        │ raw draft
          ┌─────────────▼──────────────┐
          │  Human Editor Review        │ ← E-E-A-T enrichment
          │  + Clearscope score check   │   fact-check, SME quotes
          └─────────────┬──────────────┘
                        │ approved post
          ┌─────────────▼──────────────┐
          │  WordPress + Yoast/RankMath │ ← Schema markup
          │  (manual publish)           │   internal link audit
          └─────────────┬──────────────┘
                        │
          ┌─────────────▼──────────────┐
          │  Screaming Frog weekly scan │ ← broken links, 4xx,
          │  → Ahrefs rank tracking     │   Core Web Vitals
          └─────────────┬──────────────┘
                        │
          ┌─────────────▼──────────────┐
          │  Looker Studio Dashboard   │ ← GSC + GA4 + Ahrefs API
          │  (weekly stakeholder view) │
          └────────────────────────────┘
```

### Monthly Cost
**$800–1,400 (2026)** (lower end: 1-person team; upper end: Semrush Corporate + extra Clearscope seats)

### Pros
- Ahrefs is the deepest backlink index available globally (2026) — critical for competitive gap analysis
- Clearscope-driven briefs demonstrably improve content grade and ranking speed
- WordPress ecosystem has 60,000+ plugins covering virtually any SEO edge case
- Lighthouse CI in CI/CD means Core Web Vitals regressions are caught before deploy
- Human-in-the-loop keeps E-E-A-T signals authentic — low algorithmic penalty risk
- Screaming Frog scheduled crawls catch technical debt early without needing enterprise crawler budget

### Cons
- Semrush + Ahrefs overlap is ~40% redundant — double subscription cost hard to justify under $2M ARR
- Manual publish bottleneck caps output at 8–15 posts/month without headcount scaling
- No programmatic SEO capability — cannot generate 1k+ pages from data sources
- No Russian-market coverage (Yandex, 2GIS, Яндекс.Вебмастер absent)
- Clearscope alone insufficient for GEO/AEO optimization (no AI-search citation tracking)
- Lighthouse CI requires DevOps familiarity — pure marketers will struggle with setup

### Who It's NOT For
E-commerce sites with 10k+ product pages, Russian-primary markets, agencies managing 10+ clients simultaneously, or companies that need autonomous publishing at volume.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 7 | Strong tech + content; link + local thin |
| Cost | 6 | Mid-range; Semrush overlap expensive |
| Time-to-Deploy | 8 | 1–2 weeks to full operation |
| Scalability | 5 | Manual bottleneck caps at ~15 posts/mo |
| Moat Quality | 6 | Clearscope briefs + Ahrefs data = solid |
| Automation | 4 | Semi-manual workflow |

---

## Variant 2 — Dual-Stack RU+Global

### Best For
B2B companies with significant Russian-speaking audience (Russia, Kazakhstan, Belarus, Ukraine diaspora) plus English-language international growth target. Requires team fluency in both Google and Yandex ranking signals, which differ substantially (Yandex weights behavioral factors and text relevance more heavily than links vs. Google's link-authority model).

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Global keyword research | Ahrefs Advanced | $449/mo |
| Russian keyword research | Rush Analytics | $80–120/mo |
| Yandex webmaster | Яндекс.Вебмастер | Free |
| Google Search Console | GSC | Free |
| RU text quality/uniqueness | Text.ru + Glavred | $30/mo |
| Content optimization (global) | SurferSEO | $129/mo |
| CMS | WordPress (Polylang for dual-lang) | $20/mo |
| AI drafting (RU) | GigaChat Pro + Claude Sonnet 4.6 | $60–100/mo |
| AI drafting (EN) | Claude Sonnet 4.6 API | $80/mo |
| Analytics | GA4 + Яндекс.Метрика | Free |
| Local RU listings | 2ГИС Business | $40/mo |
| Reporting | DataLens (Yandex) + Looker Studio | Free |

**Estimated Total:** $890–1,000/mo tools + $140–180 AI = **$1,030–1,180/mo (2026)**

### Data-Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    DUAL-MARKET KEYWORD PIPELINE                      │
│                                                                       │
│   Ahrefs (EN)          Rush Analytics (RU)                           │
│   Keywords CSV    ←→   Keywords CSV          ← weekly scheduled      │
└───────┬───────────────────────┬─────────────────────────────────────┘
        │ EN cluster            │ RU cluster
        ▼                       ▼
┌───────────────┐     ┌─────────────────────┐
│  SurferSEO    │     │  Text.ru + Главред  │
│  EN brief     │     │  RU uniqueness check│
└───────┬───────┘     └──────────┬──────────┘
        │                        │
        ▼                        ▼
┌───────────────┐     ┌──────────────────────┐
│ Claude        │     │ GigaChat Pro /        │
│ Sonnet 4.6    │     │ Claude Sonnet 4.6 RU  │
│ EN draft      │     │ RU draft              │
└───────┬───────┘     └──────────┬────────────┘
        │                        │
        └───────────┬────────────┘
                    ▼
        ┌───────────────────────┐
        │  Human bilingual edit  │
        │  + E-E-A-T enrichment  │
        └───────────┬───────────┘
                    ▼
        ┌───────────────────────┐
        │  WordPress + Polylang  │ ← hreflang tags
        │  (dual publish)        │   RU + EN URLs
        └─────────┬─────────────┘
                  │
        ┌─────────▼──────────────┐
        │ Яндекс.Вебмастер       │ ← sitemap submission
        │ + GSC                  │   indexing ping
        └─────────┬──────────────┘
                  │
        ┌─────────▼──────────────┐
        │ GA4 + Яндекс.Метрика   │ ← split behavioral
        │ DataLens + Looker      │   analytics by market
        └────────────────────────┘
```

### Monthly Cost
**$900–1,600 (2026)** (lower: lean team; upper: Ahrefs Enterprise + extra Rush Analytics seats + freelance RU copyeditors)

### Pros
- Full coverage of both Google (PageRank model) and Yandex (behavioral signals model) — no market left unaddressed
- Rush Analytics provides Yandex-specific cluster data that Ahrefs/Semrush miss entirely
- Text.ru uniqueness check is essential for Yandex — reuse above 50% uniqueness threshold risks Яндекс filter
- GigaChat Pro trained on Russian internet data produces more idiomatic RU copy than Claude for consumer-facing content
- Polylang hreflang implementation keeps language signals clean across both search engines
- 2ГИС integration covers local search in RU cities where Google Maps penetration is low

### Cons
- Maintaining true expertise in two SEO ecosystems (Google + Yandex) requires rare team skill sets
- Polylang + WordPress multi-language creates significant editorial workflow complexity
- GigaChat Pro output requires heavier human editing than Claude for technical B2B content
- Ahrefs Advanced tier required to cover both RU and global keyword volumes (Standard tier throttles)
- Dual analytics stacks (GA4 + Метрика) require reconciliation — behavioral metrics rarely align 1:1
- Yandex algorithm updates are poorly documented in English — requires Russian-language SEO community monitoring

### Who It's NOT For
English-only businesses, markets where Yandex has under 5% share, companies without any Russian-speaking editorial capacity.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 9 | Best dual-market coverage in this list |
| Cost | 5 | Dual-tool overhead is real |
| Time-to-Deploy | 5 | 3–4 weeks; Polylang setup non-trivial |
| Scalability | 6 | Manual bilingual edit is the cap |
| Moat Quality | 8 | Few competitors run dual-stack effectively |
| Automation | 6 | AI drafting both markets; edit still human |

---

## Variant 3 — Programmatic SEO Astro Stack

### Best For
Data-rich businesses that can generate 1,000–50,000 unique pages from structured datasets: SaaS with comparison pages ("Tool A vs Tool B"), directories, real estate listings, job boards, financial data sites, travel aggregators. High technical sophistication required — this is an engineering-led SEO strategy.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Frontend framework | Astro (SSG/SSR hybrid) | Free (OSS) |
| Data source | Airtable Pro + API | $54/mo |
| Headless CMS | Contentful or Sanity | $105/mo |
| Page templates | Astro components + MDX | Free |
| Deployment/CDN | Netlify or Cloudflare Pages | $25–50/mo |
| Monitoring | Ahrefs API (rank tracking 10k KWs) | $449/mo |
| Crawl validation | Screaming Frog CLI (scheduled) | $25/mo |
| Internal linking engine | Custom n8n workflow | $50/mo |
| Schema markup | JSON-LD via Astro components | Free |
| Content generation | Claude Sonnet 4.6 (bulk via API) | $200–500/mo |
| Analytics | GA4 + Plausible | $9/mo |

**Estimated Total:** $720–970/mo tools + $200–500 AI = **$920–1,470/mo (2026)**

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                     DATA INGESTION PIPELINE                       │
│                                                                    │
│  Airtable (structured data)  +  Contentful (editorial content)   │
│  [products, locations, comparisons, pricing tables]               │
└─────────────────────┬────────────────────────────────────────────┘
                      │ API fetch at build time
          ┌───────────▼───────────┐
          │  Astro getStaticPaths  │ ← generates URL slug list
          │  (build-time SSG)      │   from data records
          └───────────┬───────────┘
                      │ 10k+ page build
          ┌───────────▼───────────┐
          │  Astro MDX templates   │ ← parameterized content
          │  + JSON-LD schema      │   slots filled from data
          └───────────┬───────────┘
                      │
          ┌───────────▼───────────┐
          │  Claude Sonnet 4.6    │ ← per-page unique
          │  (bulk generation)    │   intro + meta desc
          │  via n8n batch loop   │   (~200 tokens/page)
          └───────────┬───────────┘
                      │
          ┌───────────▼───────────┐
          │  Netlify / Cloudflare  │ ← edge CDN, ISR for
          │  deploy (CI/CD)        │   dynamic data refresh
          └───────────┬───────────┘
                      │
          ┌───────────▼───────────┐
          │  Screaming Frog CLI   │ ← weekly crawl validation
          │  (headless, scheduled) │   orphan page detection
          └───────────┬───────────┘
                      │
          ┌───────────▼───────────┐
          │  Ahrefs API           │ ← rank tracking 10k KWs
          │  + GSC bulk export     │   impression delta weekly
          └───────────────────────┘
```

### Monthly Cost
**$600–1,200 (2026)** (lower: small data set, low AI token volume; upper: 50k pages, heavy AI generation, Ahrefs Enterprise)

### Pros
- Can deploy 10,000+ indexed pages in a single build cycle — unmatched content velocity
- Astro SSG produces near-zero JS by default → excellent Core Web Vitals out of the box
- Airtable as data source allows non-engineers to add rows → new pages without code deploys
- Claude Sonnet 4.6 bulk generation cost-effective at scale: $200/mo covers 100k unique descriptions
- Schema markup baked into templates — every page gets structured data automatically
- Netlify/Cloudflare edge CDN means global TTFB under 100ms with zero infrastructure ops

### Cons
- Zero value if dataset is thin — 500 near-duplicate pages triggers thin content penalties
- Requires senior frontend engineer familiar with Astro + headless CMS architecture
- No link-building component — programmatic pages rank poorly without authority acquisition strategy
- Yandex handles JavaScript-heavy builds poorly — Astro's SSG mitigates but not eliminates concern
- Content uniqueness per page must be genuine — Claude summaries that differ by <20% risk clustering
- Airtable API rate limits can cause partial build failures on very large datasets

### Who It's NOT For
Businesses without structured data assets, editorial content sites, companies without engineering resources, Russian-primary markets without separate Yandex strategy.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 6 | Strong tech + content; link absent |
| Cost | 8 | Very cost-efficient per-page |
| Time-to-Deploy | 4 | 4–6 weeks engineering build |
| Scalability | 10 | 50k pages same cost as 500 |
| Moat Quality | 9 | Data asset + architecture = hard to copy |
| Automation | 9 | Near-autonomous after build |

---

## Variant 4 — Enterprise OnCrawl + Botify + Looker

### Best For
Enterprise websites with 500,000+ pages (large e-commerce, news publishers, government portals, global media brands). Technical SEO at this scale requires log-file analysis, JavaScript rendering at crawl time, crawl budget modeling, and executive-grade BI dashboards. Only relevant above ~$5M annual revenue with dedicated SEO engineering team.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Log-file analysis + crawl | OnCrawl Enterprise | $2,000–4,000/mo |
| JavaScript crawl + analytics | Botify Analytics | $3,000–6,000/mo |
| Enterprise content audit | Lumar (formerly DeepCrawl) | $1,500–3,000/mo |
| Enterprise keyword + competitive | Semrush Business | $500/mo |
| UX + behavioral signals | ContentSquare | $2,000–4,000/mo |
| BI layer | Looker (Google Cloud) | $1,500–3,000/mo |
| CMS | Headless (Contentful Enterprise) | $1,500/mo |
| AI content ops | Claude Opus 4.6 + Sonnet 4.6 | $500–1,500/mo |
| CDN + performance | Fastly or Cloudflare Enterprise | $1,000/mo |

**Estimated Total:** **$13,500–24,000/mo (2026)**

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                      LOG FILE + CRAWL FUSION                          │
│                                                                        │
│  CDN/Server logs ──► OnCrawl (log analysis)                          │
│  JS-rendered crawl ─► Botify (rendering + crawl budget)              │
│  Full-site crawl ───► Lumar (issue taxonomy)                         │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │ unified crawl graph
               ┌─────────────────▼────────────────────┐
               │     Botify Intelligence Platform       │
               │  (crawl budget optimization model)     │
               │  (orphan page identification)          │
               │  (JS rendering budget prioritization)  │
               └─────────────────┬────────────────────┘
                                 │ priority fix list
               ┌─────────────────▼────────────────────┐
               │    Jira / Linear tickets               │
               │  (auto-generated by Botify API)        │
               └─────────────────┬────────────────────┘
                                 │
               ┌─────────────────▼────────────────────┐
               │  Contentful Enterprise                 │
               │  (content ops + editorial calendar)    │
               │  + Claude Opus 4.6 content strategy    │
               └─────────────────┬────────────────────┘
                                 │
               ┌─────────────────▼────────────────────┐
               │  ContentSquare behavioral data        │
               │  (scroll depth, rage clicks, UX)      │
               └─────────────────┬────────────────────┘
                                 │
               ┌─────────────────▼────────────────────┐
               │  Looker Enterprise Dashboard           │
               │  Semrush + GSC + Botify + ContentSq   │
               │  C-suite SEO performance reporting     │
               └───────────────────────────────────────┘
```

### Monthly Cost
**$12,000–20,000 (2026)** (Botify + OnCrawl pricing is negotiated annually; listed are realistic mid-tier enterprise contracts)

### Pros
- Log-file analysis (OnCrawl) reveals actual Googlebot crawl behavior — only way to fix crawl budget leaks
- Botify's JavaScript rendering at crawl time identifies pages hidden from Google entirely
- ContentSquare links behavioral UX signals to organic landing pages — direct SEO-to-UX correlation
- Looker dashboards enable C-suite SEO reporting without analyst bottlenecks
- Lumar issue taxonomy integrates with JIRA → SEO issues become engineering sprint tickets automatically
- At 500k+ pages, cost per page is fractions of a cent — justified ROI for top-tier e-commerce

### Cons
- Absolutely unjustifiable below $5M revenue — monthly tool cost exceeds small company total marketing budgets
- Botify and OnCrawl have 90-day+ onboarding ramp-up — not a fast-deploy solution
- Requires dedicated SEO Engineer + SEO Data Analyst + SEO Program Manager minimum
- ContentSquare's behavioral signals are probabilistic — correlation to ranking factors debated
- Looker build requires BI engineer — not plug-and-play
- No Russian-market coverage without separate Yandex tooling addition ($500–800/mo extra)

### Who It's NOT For
Any company under $5M ARR, companies without engineering SEO resources, Russian-primary markets, content-led SaaS without product catalog scale.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 10 | Complete enterprise coverage |
| Cost | 2 | Only justifiable at enterprise scale |
| Time-to-Deploy | 1 | 3–6 month implementation |
| Scalability | 10 | Built for 10M+ page sites |
| Moat Quality | 10 | Near-impossible to replicate quickly |
| Automation | 8 | High automation, requires human oversight |

---

## Variant 5 — SMB Free-Tier Stack

### Best For
Early-stage startups, bootstrapped founders, local businesses, and solo operators who need basic SEO infrastructure without budget commitment. Maximum output: 4–8 posts/month, 1–5 page improvements/month. Priority: get indexed, establish keyword presence, monitor basic health.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Keyword research | Google Keyword Planner + GSC | Free |
| Keyword supplemental | Ubersuggest Free / Moz Free | Free |
| Content optimization | Yoast SEO Free | Free |
| CMS | WordPress.com Free / Ghost Free | Free–$9/mo |
| Site audit | Google Search Console | Free |
| Tech crawl (manual, monthly) | Screaming Frog Free (500 URLs) | Free |
| Analytics | GA4 + Plausible Lite | Free–$9/mo |
| AI drafting | Claude claude-haiku-4-5 API | $10–30/mo |
| Schema markup | Schema Pro free / Yoast | Free |
| Backlink check | Ahrefs Webmaster Tools (free tier) | Free |

**Estimated Total:** **$40–95/mo (2026)** (upper end adds Plausible + Ghost paid + AI token costs)

### Data-Flow Diagram

```
┌─────────────────────────────────────────────────────┐
│               WEEKLY MANUAL WORKFLOW                  │
└────────────────────┬────────────────────────────────┘
                     │
         ┌───────────▼──────────────┐
         │  GSC Performance report  │ ← identify low-hanging fruit
         │  (queries near position  │   keywords at pos 8–20
         │   10, high impressions)  │
         └───────────┬──────────────┘
                     │
         ┌───────────▼──────────────┐
         │  Google Keyword Planner  │ ← related keyword ideas
         │  (seed terms → expand)   │   search volume estimates
         └───────────┬──────────────┘
                     │
         ┌───────────▼──────────────┐
         │  Claude Haiku 4.5 API    │ ← brief + draft generation
         │  (low-cost model)        │   ($0.001/1k tokens)
         └───────────┬──────────────┘
                     │
         ┌───────────▼──────────────┐
         │  WordPress + Yoast Free  │ ← on-page score check
         │  (manual publish)        │   meta title/desc
         └───────────┬──────────────┘
                     │
         ┌───────────▼──────────────┐
         │  Ahrefs Webmaster Tools  │ ← monthly backlink check
         │  + GSC Coverage report   │   index coverage check
         └─────────────────────────┘
```

### Monthly Cost
**$40–95 (2026)** — effectively zero commitment; scale to paid tools when ROI is demonstrated

### Pros
- Zero financial risk — all core tools are free-tier
- GSC "near-top" query method (positions 8–20) is the highest ROI SEO tactic at this stage
- Claude Haiku 4.5 costs ~$0.001 per 1k tokens — 30 articles/month for under $20
- Yoast free covers 80% of on-page SEO needs for sites under 50 pages
- No infrastructure to maintain — can launch in under 2 hours
- Ahrefs Webmaster Tools free tier provides legitimate backlink data for your own domain

### Cons
- No competitive intelligence — Keyword Planner shows only your own GSC data well
- Screaming Frog free caps at 500 URLs — unusable for sites over that threshold
- No content optimization scoring (Clearscope/Surfer) — content quality relies on human judgment
- Claude Haiku quality gap — Sonnet/Opus produce noticeably better topical authority content
- No rank tracking beyond GSC position estimates — imprecise, 3-day lag
- No link prospecting or outreach tools — backlink growth is purely organic/passive

### Who It's NOT For
Any company with more than 3 months of SEO runway, competitive markets, e-commerce sites, companies with programmatic content needs.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 3 | Bare minimum; many gaps |
| Cost | 10 | Near-zero cost |
| Time-to-Deploy | 10 | 2 hours to live |
| Scalability | 2 | Hits ceiling fast |
| Moat Quality | 1 | Easily replicated |
| Automation | 2 | Mostly manual |

---

## Variant 6 — AI-First Content Engine

### Best For
Content-led SaaS companies and information businesses that need to publish 50–200 high-quality SEO articles/month at scale. The entire workflow is automated from keyword brief to publish, with human review gates only for E-E-A-T-sensitive content. Primary moat is content velocity × quality compound.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Keyword + competitive | Ahrefs Standard | $249/mo |
| Content scoring | Clearscope | $189/mo |
| Content scoring secondary | SurferSEO | $129/mo |
| AI drafting (primary) | Claude Sonnet 4.6 API | $300–800/mo |
| AI drafting (secondary) | GPT-5-mini API | $50–100/mo |
| Workflow orchestration | n8n (self-hosted) | $50/mo server |
| CMS | Ghost Pro | $199/mo |
| Auto-publishing | Ghost Admin API via n8n | Included |
| Image generation | DALL-E 4 / Midjourney API | $50–100/mo |
| Analytics | Plausible + GSC | $19/mo |
| Rank tracking | Ahrefs + SERPWatcher | Included in Ahrefs |
| Quality review | Human editor (1 day/week) | Variable |

**Estimated Total:** $1,100–1,700/mo tools + $350–900 AI = **$1,450–2,600/mo (2026)**

### Data-Flow Diagram

```
┌────────────────────────────────────────────────────────────────────┐
│              AUTOMATED CONTENT PIPELINE (n8n orchestrated)          │
└─────────────────────┬──────────────────────────────────────────────┘
                      │ weekly trigger
          ┌───────────▼────────────────┐
          │  Ahrefs API               │ ← keyword volume, KD,
          │  (keyword gap + explorer) │   SERP features, intent
          └───────────┬───────────────┘
                      │ approved keyword list (CSV)
          ┌───────────▼────────────────┐
          │  Clearscope API           │ ← NLP terms, content grade
          │  (brief generation)       │   competitor outline depth
          └───────────┬───────────────┘
                      │ brief JSON
          ┌───────────▼────────────────┐
          │  Claude Sonnet 4.6 API    │ ← structured output
          │  (section-by-section gen) │   5,000-8,000 word articles
          │  + GPT-5-mini for TOC     │   with citations
          └───────────┬───────────────┘
                      │ draft markdown
          ┌───────────▼────────────────┐
          │  SurferSEO API score check │ ← automated score gate
          │  (must be ≥ 75 to proceed) │   reject + regenerate if low
          └───────────┬───────────────┘
                      │ passed content
          ┌───────────▼────────────────┐
          │  Human Review Queue        │ ← YMYL / EEAT gate
          │  (Google Sheets + Slack)   │   only for sensitive topics
          └───────────┬───────────────┘
                      │ approved
          ┌───────────▼────────────────┐
          │  Ghost Admin API (n8n)     │ ← auto-publish
          │  (structured post data)    │   scheduled for optimal time
          └───────────┬───────────────┘
                      │
          ┌───────────▼────────────────┐
          │  Ahrefs rank tracking      │ ← weekly position delta
          │  + Plausible traffic view  │   content decay alerting
          └────────────────────────────┘
```

### Monthly Cost
**$1,200–2,200 (2026)** (lower: 50 articles/mo; upper: 150+ articles/mo with full DALL-E image generation)

### Pros
- 50–200 articles/month feasible with 1 SEO manager + 1 part-time editor
- Clearscope + SurferSEO dual scoring catches content quality gaps automatically
- Claude Sonnet 4.6 produces genuinely competitive long-form content — not detectable as AI with light edit
- Ghost headless CMS is built for performance — excellent Core Web Vitals default
- n8n self-hosted = full data control + no per-execution pricing at scale
- Compound moat: content library grows monthly → topical authority accumulates → rankings compound

### Cons
- Clearscope + SurferSEO overlap is expensive — most teams can choose one (SurferSEO more cost-effective)
- No link building component — high-volume content without DR growth stalls at plateau
- Ghost Pro at $199/mo is overpriced vs. self-hosted Ghost ($10/mo VPS)
- AI-generated content at volume increases brand risk if editorial quality gates are missed
- No Russian-market coverage
- Rank decay monitoring requires human review of alerts — cannot be fully automated

### Who It's NOT For
Local businesses, companies with tight E-E-A-T requirements (YMYL niches), organizations without dedicated content operations, Russian-primary markets.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 7 | Strong content + tech; weak link + local |
| Cost | 6 | Mid-high; scales well per article |
| Time-to-Deploy | 6 | 2–3 weeks pipeline build |
| Scalability | 9 | 200 articles/mo same cost as 50 |
| Moat Quality | 8 | Topical authority compound |
| Automation | 9 | Near-fully automated |

---

## Variant 7 — Local SEO Multi-Location (100+ Branches)

### Best For
Franchise networks, multi-location service businesses, retail chains, healthcare networks, restaurant groups, and financial services with physical presence across multiple Russian and/or global cities. Managing 100+ locations requires automation — manual GBP/Yandex updates at scale are operationally infeasible.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Global local listings | BrightLocal | $290/mo (100 locations) |
| RU local listings | Rocket Data (Yandex.Business aggregator) | $200–400/mo |
| RU supplemental | Яндекс.Бизнес bulk API | $50/mo |
| Global business listings | Synup | $500/mo (100 locations) |
| Review management | BrightLocal + Flamp (RU) | Included + $50/mo |
| Local keyword research | Semrush Local | $50/mo |
| CMS (location pages) | WordPress Multisite or Webflow | $100/mo |
| Schema markup (LocalBusiness) | Schema Pro | $79/yr |
| AI location page generation | Claude Sonnet 4.6 API | $100–200/mo |
| Analytics (per-location) | GA4 (location segments) + Metrica | Free |

**Estimated Total:** $1,290–1,620/mo tools + $100–200 AI = **$1,390–1,820/mo (2026)**  
Additional: setup cost $5,000–15,000 for bulk location data migration.

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│              LOCATION DATA MASTER SOURCE                          │
│  (Google Sheets / Airtable: name, address, phone, hours, photos) │
└────────────────────────────┬─────────────────────────────────────┘
                             │ API sync (nightly)
              ┌──────────────▼───────────────────────┐
              │  Synup (global listings sync)          │
              │  → Google Business Profile API        │
              │  → Apple Maps Connect                 │
              │  → Bing Places                        │
              │  → Facebook Locations                 │
              └──────────────┬───────────────────────┘
                             │
              ┌──────────────▼───────────────────────┐
              │  Rocket Data (RU listings sync)        │
              │  → Яндекс.Бизнес                      │
              │  → 2ГИС                               │
              │  → Zoon / Flamp                       │
              └──────────────┬───────────────────────┘
                             │
              ┌──────────────▼───────────────────────┐
              │  BrightLocal Rank Tracker             │
              │  (per-location local pack rankings)   │
              └──────────────┬───────────────────────┘
                             │
              ┌──────────────▼───────────────────────┐
              │  Claude Sonnet 4.6 API                │
              │  (unique location page generation)    │
              │  → WordPress location pages (bulk)    │
              │  → LocalBusiness schema JSON-LD       │
              └──────────────┬───────────────────────┘
                             │
              ┌──────────────▼───────────────────────┐
              │  Review aggregation dashboard         │
              │  (BrightLocal + Flamp API)            │
              │  → Slack alerts for 1–2 star reviews  │
              └──────────────────────────────────────┘
```

### Monthly Cost
**$1,500–3,500 (2026)** (lower: 100 locations, RU-only; upper: 200+ locations, dual RU+global, review response automation)

### Pros
- Rocket Data is the only reliable bulk-sync solution for Яндекс.Бизнес at 100+ location scale
- Synup NAP (Name/Address/Phone) consistency across 50+ directories is impossible to maintain manually — prevents ranking drops from data conflicts
- BrightLocal per-location rank tracking reveals which branches need SEO attention
- LocalBusiness schema auto-generated per location = rich snippets without manual markup
- Claude-generated unique location pages (not duplicates) pass Google's thin content filters
- Review centralization enables brand reputation management at scale

### Cons
- Rocket Data pricing is opaque — requires sales negotiation above 50 locations
- NAP conflicts from historic manual submissions can take 6+ months to resolve even after bulk sync
- Location page uniqueness requires sufficient data per location — generic cities produce duplicate content risk
- BrightLocal and Synup overlap on some directory submissions — double-billing risk without audit
- 2ГИС business API requires Russian entity verification — unavailable to foreign companies
- Photo management at 100+ locations is a human operations problem — not fully automatable

### Who It's NOT For
Single-location businesses, pure digital companies, B2B SaaS without physical presence, international companies without Russian legal entity (for RU components).

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 8 | Local SEO comprehensive; organic thin |
| Cost | 5 | Justified at 100+ locations; not below |
| Time-to-Deploy | 4 | 6–12 weeks for full location sync |
| Scalability | 9 | 500 locations same architecture |
| Moat Quality | 7 | NAP consistency at scale is hard to reverse |
| Automation | 8 | Near-fully automated after setup |

---

## Variant 8 — Link-Building Agency Stack

### Best For
SEO agencies running outreach campaigns for 5–30 clients simultaneously, or in-house teams at DR30–70 domains executing aggressive link acquisition at scale. Link building is the highest-ROI SEO lever for sites with solid technical foundations — this stack maximizes outreach throughput and relationship management.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Prospect research | Ahrefs (link intersect + explorer) | $449/mo |
| Email finding | Hunter.io Team | $149/mo |
| Outreach automation | Pitchbox | $550/mo |
| Outreach secondary | Respona | $199/mo |
| CRM for link tracking | HubSpot Starter | $50/mo |
| Email deliverability | Instantly.ai | $97/mo |
| Content for links | Claude Sonnet 4.6 API (guest posts) | $150–300/mo |
| Prospecting verification | NeverBounce email validation | $30/mo |
| Backlink monitoring | Ahrefs + LinkResearchTools | Included + $149/mo |
| Reporting | Ahrefs + Google Sheets | Included |

**Estimated Total:** $1,673–1,823/mo tools + $150–300 AI = **$1,823–2,123/mo (2026)**

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                    PROSPECT IDENTIFICATION                         │
│                                                                    │
│  Ahrefs Link Intersect → competitors' backlinks not yours         │
│  Ahrefs Content Explorer → pages linking to topic                │
│  Target: DR30+, traffic>500/mo, topically relevant               │
└─────────────────────────────┬────────────────────────────────────┘
                              │ prospect URL list
              ┌───────────────▼──────────────────┐
              │  Hunter.io API                    │
              │  (email discovery per domain)     │
              │  + NeverBounce validation         │
              └───────────────┬──────────────────┘
                              │ verified email list
              ┌───────────────▼──────────────────┐
              │  Pitchbox Campaigns               │
              │  (personalized sequence)          │
              │  email 1 → follow-up D3 → D7      │
              └───────────────┬──────────────────┘
                              │ positive replies
              ┌───────────────▼──────────────────┐
              │  Claude Sonnet 4.6                │ ← guest post drafts
              │  (guest post + data piece gen)    │   tailored to target
              │  + Respona relationship tracking   │   site guidelines
              └───────────────┬──────────────────┘
                              │ accepted + published
              ┌───────────────▼──────────────────┐
              │  HubSpot CRM                      │
              │  (contact history, deal tracking) │
              │  link status: prospect→live       │
              └───────────────┬──────────────────┘
                              │
              ┌───────────────▼──────────────────┐
              │  Ahrefs + LinkResearchTools       │
              │  (new backlink monitoring)        │
              │  + lost link alerting             │
              └──────────────────────────────────┘
```

### Monthly Cost
**$2,000–4,500 (2026)** (lower: 1 client / in-house; upper: 20+ client agency with dedicated outreach team)

### Pros
- Pitchbox personalisation engine dramatically outperforms manual outreach — 3–5× reply rates reported
- Ahrefs link intersect identifies the highest-probability prospects (competitors' linkers already interested in topic)
- Hunter.io + NeverBounce combination keeps deliverability above 95% — critical for domain reputation
- HubSpot CRM provides relationship continuity — publishers who link once will link again if nurtured
- Claude Sonnet 4.6 guest post drafts reduce content production time from days to hours per target
- Instantly.ai warmup + sending infrastructure bypasses Gmail/Outlook throttling at agency volume

### Cons
- Pitchbox + Respona is redundant for most teams — Pitchbox alone covers the workflow
- High-volume outreach risks GSuite/Outlook account suspension if warming is insufficient
- Link quality highly dependent on prospect list quality — garbage in, garbage out
- Guest post link value declining as Google's HCU (Helpful Content Update) devalues thin guest posts
- HubSpot Starter lacks native SEO integration — requires manual data entry for link status tracking
- Russian-language link building not covered — requires separate Russian blogger outreach workflow

### Who It's NOT For
Single-person operations without outreach bandwidth, Russian-primary market campaigns, YMYL niches with editorial link acquisition requirements, companies opposed to proactive link building.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 6 | Link-focused; tech/content thin |
| Cost | 5 | High cost; high ROI when DR grows |
| Time-to-Deploy | 7 | 1–2 weeks to first outreach |
| Scalability | 7 | Scales with headcount |
| Moat Quality | 8 | DR is durable competitive advantage |
| Automation | 7 | Outreach automated; content semi-auto |

---

## Variant 9 — Technical SEO Sentinel

### Best For
Engineering-led SaaS and e-commerce companies where technical debt causes organic ranking problems: excessive JavaScript rendering, poor Core Web Vitals, crawl budget waste, broken structured data, hreflang errors, canonical mismatches. Technical SEO debt often blocks ranking gains that content investment cannot overcome.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Deep crawl | Sitebulb Desktop | $19/mo |
| Scheduled crawl | Screaming Frog CLI (headless) | $25/mo |
| Enterprise-level crawl | Lumar (formerly DeepCrawl) | $400–800/mo |
| Performance CI | Lighthouse CI (GitHub Actions) | Free |
| Edge performance | Netlify Edge / Cloudflare Workers | $25–200/mo |
| Log analysis | OnCrawl Starter | $500/mo |
| Structured data validation | Google Rich Results Test + Schema.org validator | Free |
| Schema markup | JSON-LD via code (not plugin) | Free |
| JS rendering check | Rendertron self-hosted | $10/mo server |
| GSC integration | GSC API → BigQuery | $10/mo BigQuery |
| Monitoring dashboard | Looker Studio + BigQuery | Free |
| Keyword tracking | Ahrefs Standard | $249/mo |

**Estimated Total:** $1,238–1,828/mo tools = **$700–1,400 (2026)** (Sitebulb replaces Lumar for teams without enterprise budget)

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                   CONTINUOUS TECHNICAL AUDIT LOOP                 │
└──────────────────────────┬───────────────────────────────────────┘
                           │ triggered: deploy + weekly schedule
           ┌───────────────▼─────────────────────┐
           │  Lighthouse CI (GitHub Actions)      │
           │  → CWV: LCP, INP, CLS thresholds    │
           │  → fail build if regression detected │
           └───────────────┬─────────────────────┘
                           │ post-deploy
           ┌───────────────▼─────────────────────┐
           │  Screaming Frog CLI (scheduled)      │
           │  → 4xx / 5xx status codes            │
           │  → duplicate titles/meta             │
           │  → missing canonical tags            │
           │  → hreflang consistency              │
           └───────────────┬─────────────────────┘
                           │ weekly
           ┌───────────────▼─────────────────────┐
           │  Sitebulb / Lumar deep crawl         │
           │  → orphan pages                      │
           │  → internal PageRank flow            │
           │  → JS rendering gap detection        │
           └───────────────┬─────────────────────┘
                           │
           ┌───────────────▼─────────────────────┐
           │  GSC API → BigQuery (daily export)   │
           │  → index coverage delta              │
           │  → Core Web Vitals field data        │
           │  → structured data errors            │
           └───────────────┬─────────────────────┘
                           │
           ┌───────────────▼─────────────────────┐
           │  Looker Studio Dashboard             │
           │  → technical health score           │
           │  → issue priority queue             │
           │  → Jira auto-ticket via webhook     │
           └─────────────────────────────────────┘
```

### Monthly Cost
**$700–1,400 (2026)** (lower: Sitebulb replaces Lumar; upper: Lumar + OnCrawl + BigQuery at scale)

### Pros
- Lighthouse CI in CI/CD pipeline prevents Core Web Vitals regressions from ever reaching production
- Screaming Frog CLI headless mode enables scheduled crawls without desktop dependency
- GSC → BigQuery pipeline enables historical trend analysis not possible in GSC UI
- Sitebulb provides exceptional internal PageRank flow visualization — identifies link equity leaks
- Rendertron self-hosted enables JS rendering audit without paying Botify enterprise pricing
- Technical SEO fixes are permanent — unlike content, fixed architecture stays fixed

### Cons
- Heavy focus on technical layer means content SEO is entirely absent from the stack
- No AI content generation component — technical fixes without content investment stalls growth
- OnCrawl Starter at $500/mo is expensive for what it provides vs. Screaming Frog at $25/mo
- Lumar's issue taxonomy is excellent but requires SEO engineering background to act on
- BigQuery costs can surprise teams not monitoring query costs — set budget alerts
- No Russian-market coverage (Яндекс.Вебмастер technical audits require separate tooling)

### Who It's NOT For
Content-led blogs without technical complexity, companies under 10,000 pages, Russian-primary markets as primary concern, link-building campaigns.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 6 | Deep tech; weak content + link |
| Cost | 7 | Mid-range; high value per dollar |
| Time-to-Deploy | 6 | 2–3 weeks CI/CD integration |
| Scalability | 8 | Handles 1M+ pages |
| Moat Quality | 7 | Technical foundation is durable |
| Automation | 8 | CI/CD gates + scheduled crawls |

---

## Variant 10 — Russian-First Yandex-Heavy

### Best For
Russian e-commerce, service businesses, and content sites whose primary organic traffic source is Yandex (typically 60–90% of searches in Russia). Google is secondary or explicitly excluded. Yandex SEO differs fundamentally from Google: behavioral factors (dwell time, bounce rate, CTR) weigh more heavily, commercial intent queries have a Яндекс.Директ bias, and the Баден-Баден filter penalizes overoptimized text.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Yandex Webmaster | Яндекс.Вебмастер | Free |
| Russian keyword research | Key Collector | $50 (one-time) |
| RU SEO analytics | Rush Analytics | $80–120/mo |
| Competitive analysis | Serpstat (RU focus) | $70–119/mo |
| Technical crawl | Netpeak Spider | $35/mo |
| Text SEO optimization | Advego / TextAnalyzer | $15/mo |
| Text uniqueness | Text.ru | $30/mo |
| RU behavioral analytics | Яндекс.Метрика | Free |
| Local search (cities) | 2ГИС | $40/mo |
| Review platform | Flamp + Otzovik monitoring | $50/mo |
| AI content (RU) | GigaChat Pro / YandexGPT | $50–80/mo |

**Estimated Total:** $370–479/mo tools + $50–80 AI = **$420–560 (2026)**

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                    YANDEX-FIRST KEYWORD PIPELINE                  │
│                                                                    │
│  Key Collector (bulk Яндекс.Wordstat parsing)                     │
│  → cluster by morphology + commercial intent                      │
│  → Rush Analytics cluster validation                              │
└─────────────────────────────┬────────────────────────────────────┘
                              │ keyword clusters
              ┌───────────────▼──────────────────────┐
              │  Serpstat RU competitive analysis     │
              │  → top 10 Yandex competitor pages     │
              │  → text length, density, structure    │
              └───────────────┬──────────────────────┘
                              │ brief parameters
              ┌───────────────▼──────────────────────┐
              │  GigaChat Pro / YandexGPT             │
              │  (Russian-language content gen)       │
              │  → natural text, no keyword stuffing  │
              └───────────────┬──────────────────────┘
                              │ draft
              ┌───────────────▼──────────────────────┐
              │  Text.ru uniqueness check             │
              │  + Advego keyword density check       │
              │  (must be >90% unique, <3% density)  │
              └───────────────┬──────────────────────┘
                              │ validated text
              ┌───────────────▼──────────────────────┐
              │  CMS (WordPress / 1С-Битрикс)         │
              │  + Яндекс.Вебмастер sitemap ping      │
              └───────────────┬──────────────────────┘
                              │
              ┌───────────────▼──────────────────────┐
              │  Яндекс.Метрика behavioral monitor   │
              │  (dwell time, bounce rate per page)   │
              │  → low-metric pages flagged for edit  │
              └───────────────┬──────────────────────┘
                              │
              ┌───────────────▼──────────────────────┐
              │  Netpeak Spider weekly crawl          │
              │  + Rush Analytics rank tracking       │
              └──────────────────────────────────────┘
```

### Monthly Cost
**$600–1,100 (2026)** (lower: solo operator; upper: small team with GigaChat API volume + Serpstat Business)

### Pros
- Key Collector is the definitive Russian keyword research tool — Яндекс.Wordstat data at scale unavailable elsewhere
- Яндекс.Метрика behavioral data directly informs Yandex ranking factors — unique advantage vs. GA4
- Netpeak Spider has better Cyrillic URL handling than Screaming Frog — fewer encoding errors
- Text.ru + Advego combo is industry-standard for Russian content quality validation
- GigaChat Pro output is more idiomatic for Russian consumer content than Western LLMs
- Stack cost is 30–50% lower than equivalent Google-focused stack

### Cons
- Essentially useless for Google SEO — no PageRank or link-building focus
- Serpstat and Rush Analytics have significant feature overlap — consider dropping one
- 1С-Битрикс CMS (common in RU e-commerce) has poor technical SEO defaults — requires custom configuration
- YandexGPT quality for technical B2B content lags behind Claude Sonnet 4.6 significantly
- Flamp + Otzovik review monitoring requires manual response workflow — no automation
- Yandex algorithm opaque to non-Russian-speaking SEOs — community knowledge locked in RU forums (SEOnews, vc.ru)

### Who It's NOT For
International companies, English-language sites, businesses outside Russia/CIS, any company needing Google organic traffic.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 8 | Best-in-class for Yandex specifically |
| Cost | 8 | Very cost-effective for RU market |
| Time-to-Deploy | 7 | 1–2 weeks to operational |
| Scalability | 6 | Limited by RU market size ceiling |
| Moat Quality | 7 | Yandex behavioral data flywheel |
| Automation | 7 | Good automation for RU workflow |

---

## Variant 11 — Headless Ecommerce Programmatic

### Best For
D2C e-commerce brands and online marketplaces with structured product catalogs. Every product, category, brand, and attribute combination can be a unique SEO landing page. Shopify Hydrogen or Next.js commerce enables SSR/SSG for product pages, while Merchant Center integration captures Shopping carousel rankings.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Frontend framework | Shopify Hydrogen + Oxygen hosting | $1,000/mo (Shopify Advanced) |
| Alternative | Next.js Commerce + Vercel | $20–150/mo (Vercel Pro) |
| Product data | Shopify Admin API / PIM | Included |
| Faceted URL management | Next.js middleware (noindex logic) | Free |
| Merchant Center | Google Merchant Center | Free |
| Structured data | JSON-LD (Product, BreadcrumbList) | Custom code |
| Keyword research | Ahrefs + SEMrush | $389/mo |
| Rank tracking | Ahrefs (product category KWs) | Included |
| Content gen (categories) | Claude Sonnet 4.6 API | $150–300/mo |
| Technical crawl | Screaming Frog + Sitebulb | $44/mo |
| Analytics | GA4 Enhanced Ecommerce + GSC | Free |
| Page speed | Vercel Edge / Cloudflare | Included |

**Estimated Total:** $882–1,682/mo tools + $150–300 AI = **$1,032–1,982/mo (2026)**

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│                    PRODUCT CATALOG AS SEO ASSET                   │
│                                                                    │
│  Shopify / PIM → product JSON (name, attrs, price, images)       │
└────────────────────────────────┬─────────────────────────────────┘
                                 │ getStaticPaths / ISR
                  ┌──────────────▼───────────────────┐
                  │  Next.js / Hydrogen SSG           │
                  │  → /category/{slug}               │
                  │  → /brand/{slug}                  │
                  │  → /product/{sku}                 │
                  │  → /compare/{A}-vs-{B}            │
                  └──────────────┬───────────────────┘
                                 │
                  ┌──────────────▼───────────────────┐
                  │  Claude Sonnet 4.6 API            │
                  │  (category page descriptions)     │
                  │  (~300 words unique per category) │
                  └──────────────┬───────────────────┘
                                 │
                  ┌──────────────▼───────────────────┐
                  │  JSON-LD injection               │
                  │  (Product, Offer, Review,        │
                  │   BreadcrumbList per page)        │
                  └──────────────┬───────────────────┘
                                 │
                  ┌──────────────▼───────────────────┐
                  │  Google Merchant Center feed      │
                  │  (Shopping tab + rich snippets)   │
                  └──────────────┬───────────────────┘
                                 │
                  ┌──────────────▼───────────────────┐
                  │  Faceted URL control              │
                  │  (noindex /filter/ URLs)          │
                  │  (canonical consolidation)        │
                  └──────────────┬───────────────────┘
                                 │
                  ┌──────────────▼───────────────────┐
                  │  Screaming Frog weekly audit      │
                  │  + GA4 Enhanced Ecommerce        │
                  │  + GSC Shopping performance tab   │
                  └──────────────────────────────────┘
```

### Monthly Cost
**$1,000–2,500 (2026)** (lower: Next.js + Vercel; upper: Shopify Advanced + Hydrogen + full tool stack)

### Pros
- Every product becomes an organic landing page — unmatched content scale from existing catalog
- SSR/SSG product pages achieve Google page experience signals without custom optimization effort
- JSON-LD Product schema enables rich results (price, availability, reviews) in SERP
- Google Merchant Center integration means product pages capture Shopping carousel traffic independently
- Faceted URL noindex strategy prevents crawl budget waste on filter parameter URLs
- ISR (Incremental Static Regeneration) keeps product pages fresh without full site rebuild

### Cons
- Shopify Hydrogen is a significant engineering investment — requires React + Remix expertise
- No meaningful link acquisition built in — product pages rarely earn organic links
- Russian e-commerce requires 1С-Битрикс or custom stack — Hydrogen has minimal RU market traction
- Category description uniqueness is challenging at 10,000+ categories — AI summaries risk duplication
- Merchant Center feed management is an ongoing operations burden — pricing/availability errors cause listing suspension
- Faceted URL logic errors can accidentally noindex important product pages

### Who It's NOT For
Service businesses, B2B SaaS, companies without structured product catalogs, Russian-primary e-commerce (poor Hydrogen/Next.js ecosystem support for RU payment + logistics integrations).

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 7 | Strong tech + content; link absent |
| Cost | 6 | Shopify Advanced is expensive |
| Time-to-Deploy | 3 | 6–12 weeks engineering build |
| Scalability | 10 | 1M product pages same cost |
| Moat Quality | 8 | Catalog scale + schema = durable |
| Automation | 8 | Near-autonomous post-build |

---

## Variant 12 — News / YMYL Editorial Stack

### Best For
News publishers, legal content sites, health information platforms, financial advisory sites, and any content operating under Google's Your Money or Your Life (YMYL) guidelines. These niches require demonstrable E-E-A-T (Experience, Expertise, Authority, Trust) — AI-generated content without heavy human editorial oversight creates significant algorithmic penalty risk.

### Stack

| Layer | Tool | Monthly Cost (2026) |
|-------|------|---------------------|
| Keyword + news research | Ahrefs Content Explorer + News tab | $449/mo |
| Google News performance | GSC (Search type: News filter) | Free |
| Article schema | NewsArticle JSON-LD (custom code) | Free |
| RSS optimization | FeedBurner alternative / custom RSS | $10/mo |
| Core Web Vitals | Lighthouse CI + CrUX API | Free |
| News sitemap | WordPress News SEO by Yoast | $99/yr |
| Author page schema | Person + author markup (code) | Free |
| YMYL editorial audit | Marie Haynes Consulting framework | ~$5,000 (audit, one-time) |
| Analytics | GA4 + GSC News performance | Free |
| AI editorial assist | Claude Sonnet 4.6 API (research assist) | $100–200/mo |
| Fact-check workflow | CMS editorial workflow (WordPress) | Free |
| Backlink monitoring | Ahrefs | Included |

**Estimated Total:** $558–608/mo tools + $100–200 AI = **$658–808 (2026)** + one-time audit

### Data-Flow Diagram

```
┌──────────────────────────────────────────────────────────────────┐
│               EDITORIAL-FIRST NEWS SEO PIPELINE                   │
└──────────────────────────────┬───────────────────────────────────┘
                               │ journalist/editor trigger
               ┌───────────────▼──────────────────────┐
               │  Ahrefs Content Explorer (news)       │
               │  → trending topics in niche           │
               │  → competitor content gaps            │
               └───────────────┬──────────────────────┘
                               │ story brief
               ┌───────────────▼──────────────────────┐
               │  Claude Sonnet 4.6 (research assist)  │
               │  → source identification              │
               │  → angle suggestions                  │
               │  → NOT article generation             │
               └───────────────┬──────────────────────┘
                               │ human-written article
               ┌───────────────▼──────────────────────┐
               │  Editorial review + fact-check gate   │
               │  (editor approval, source cited)      │
               └───────────────┬──────────────────────┘
                               │ approved article
               ┌───────────────▼──────────────────────┐
               │  WordPress + Yoast News SEO           │
               │  → NewsArticle JSON-LD                │
               │  → News sitemap auto-submit           │
               │  → author page (Person schema)        │
               └───────────────┬──────────────────────┘
                               │ published
               ┌───────────────▼──────────────────────┐
               │  GSC News performance tracking        │
               │  → Top stories CTR                   │
               │  → article indexing speed (<5min)     │
               └───────────────┬──────────────────────┘
                               │
               ┌───────────────▼──────────────────────┐
               │  Marie Haynes E-E-A-T audit checklist │
               │  → author page quality                │
               │  → About page signals                 │
               │  → editorial policy visibility        │
               └──────────────────────────────────────┘
```

### Monthly Cost
**$900–1,800 (2026)** (lower: lean editorial team; upper: Ahrefs Enterprise + dedicated SEO editor + periodic E-E-A-T audits)

### Pros
- NewsArticle schema dramatically improves Top Stories carousel eligibility — critical for news publishers
- Yoast News SEO auto-generates Google News XML sitemap — articles indexed within minutes of publish
- Claude Sonnet 4.6 as research assistant (not content generator) keeps E-E-A-T intact while accelerating editorial
- RSS optimization ensures syndication partners pick up fresh content correctly
- Person schema on author pages builds author entity recognition in Google's knowledge graph
- Marie Haynes framework is the most evidence-based YMYL E-E-A-T audit available (2026)

### Cons
- AI-generated YMYL content without heavy editorial oversight carries high algorithmic penalty risk — DO NOT automate
- Ahrefs News Content Explorer is limited vs. dedicated news monitoring tools (Meltwater, Mention)
- Article indexing speed depends on crawl budget allocation — requires GSC fetch-as-Google tuning
- Author entity building takes 6–18 months of consistent publication to take effect
- Marie Haynes audits are expensive ($5,000+) — budget must be planned annually
- News SEO is highly time-sensitive — 6-hour publication delays can mean missing breaking story traffic entirely

### Who It's NOT For
E-commerce, SaaS, agencies, anyone who cannot guarantee human editorial oversight, non-English or non-Russian publishers without localized E-E-A-T signals.

### 6-Axis Score

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Coverage | 7 | Strong news/YMYL coverage; link thin |
| Cost | 7 | Moderate; justified for news publishers |
| Time-to-Deploy | 6 | 2–3 weeks; audit 6–8 weeks |
| Scalability | 6 | Editorial bottleneck is inherent |
| Moat Quality | 9 | E-E-A-T and author trust very durable |
| Automation | 3 | Intentionally low — YMYL requires humans |

---

## Comparison Table

| # | Variant | Coverage | Cost (1–10) | Deploy Speed | Scalability | Moat | Automation | Total (avg) |
|---|---------|---------|-------------|-------------|-------------|------|------------|-------------|
| V1 | Ahrefs-Centric Global Pro | 7 | 6 | 8 | 5 | 6 | 4 | **6.0** |
| V2 | Dual-Stack RU+Global | 9 | 5 | 5 | 6 | 8 | 6 | **6.5** |
| V3 | Programmatic SEO Astro | 6 | 8 | 4 | 10 | 9 | 9 | **7.7** |
| V4 | Enterprise OnCrawl+Botify | 10 | 2 | 1 | 10 | 10 | 8 | **6.8** |
| V5 | SMB Free-Tier | 3 | 10 | 10 | 2 | 1 | 2 | **4.7** |
| V6 | AI-First Content Engine | 7 | 6 | 6 | 9 | 8 | 9 | **7.5** |
| V7 | Local SEO Multi-Location | 8 | 5 | 4 | 9 | 7 | 8 | **6.8** |
| V8 | Link-Building Agency | 6 | 5 | 7 | 7 | 8 | 7 | **6.7** |
| V9 | Technical SEO Sentinel | 6 | 7 | 6 | 8 | 7 | 8 | **7.0** |
| V10 | Russian-First Yandex-Heavy | 8 | 8 | 7 | 6 | 7 | 7 | **7.2** |
| V11 | Headless Ecomm Programmatic | 7 | 6 | 3 | 10 | 8 | 8 | **7.0** |
| V12 | News/YMYL Editorial | 7 | 7 | 6 | 6 | 9 | 3 | **6.3** |

**Highest automation:** V3 (Programmatic Astro) + V6 (AI Content Engine)  
**Highest coverage:** V4 (Enterprise) + V2 (Dual-Stack RU+Global)  
**Best cost efficiency:** V5 (free), V10 (RU-first), V3 (programmatic)  
**Best moat:** V4 (enterprise), V12 (YMYL E-E-A-T), V3 (data + architecture)

---

## Selection Guide

Use this decision flowchart to identify your variant:

```
START
│
├─ Is your primary market Russia / CIS?
│   ├─ YES → Is Google secondary market also important?
│   │          ├─ YES → V2 (Dual-Stack RU+Global)
│   │          └─ NO  → V10 (Russian-First Yandex-Heavy)
│   │
│   └─ NO (global/English primary)
│       │
│       ├─ Do you have 500k+ pages OR $5M+ revenue?
│       │   └─ YES → V4 (Enterprise OnCrawl+Botify+Looker)
│       │
│       ├─ Do you have a structured data asset (catalog/directory)?
│       │   └─ YES → V3 (Programmatic Astro) OR V11 (Headless Ecomm)
│       │            └─ E-commerce specifically? → V11
│       │
│       ├─ Is your budget under $100/mo?
│       │   └─ YES → V5 (SMB Free-Tier)
│       │
│       ├─ Do you need 50–200 articles/month at scale?
│       │   └─ YES → V6 (AI-First Content Engine)
│       │
│       ├─ Do you have 100+ physical locations?
│       │   └─ YES → V7 (Local SEO Multi-Location)
│       │
│       ├─ Is link building your primary SEO lever (DR < 40)?
│       │   └─ YES → V8 (Link-Building Agency Stack)
│       │
│       ├─ Are technical issues blocking your rankings?
│       │   └─ YES → V9 (Technical SEO Sentinel)
│       │
│       ├─ Is your content YMYL (health/legal/finance/news)?
│       │   └─ YES → V12 (News/YMYL Editorial Stack)
│       │
│       └─ Default (mid-market SaaS/B2B, no special constraints)
│           └─ V1 (Ahrefs-Centric Global Pro)
```

### Combination Patterns (Real-World)

Most production SEO stacks are **hybrids** combining two variants:

| Primary | Add-on | When |
|---------|--------|------|
| V1 (Global Pro) | + V8 (Link Building) | DR < 40, competitive niche |
| V3 (Programmatic) | + V9 (Technical Sentinel) | 10k+ pages, JS framework |
| V6 (AI Content) | + V8 (Link Building) | Content plateau, need authority |
| V10 (RU-First) | + V2 (Dual-Stack) | Scaling to international markets |
| V11 (Ecomm) | + V7 (Local) | Omnichannel D2C with stores |

---

## Russian-Market Deep Picks

### Why Yandex SEO Differs from Google SEO

Yandex's Матрикснет algorithm (machine learning ranking) weights factors differently from Google's systems:

1. **Behavioral signals are direct ranking factors** — Яндекс.Метрика data feeds back into rankings. Low dwell time and high bounce rates *directly* suppress rankings. This means content quality optimization must prioritize user satisfaction, not just keyword density.
2. **Commercial queries are heavily monetized** — top 4 positions on commercial queries in major cities are often paid (Директ). Organic positions 5–10 are the realistic ceiling for most commercial SEO.
3. **Regional specificity** — Yandex geo-restricts search results much more aggressively than Google. Optimizing for Moscow rankings does not transfer to Novosibirsk without separate regional signals.
4. **Text relevance model** — Yandex's Баден-Баден filter penalizes text that reads as "written for robots" more aggressively than Google's HCU equivalent. Natural language and LSI variety are critical.
5. **Link building is lower ROI** — Yandex links are lower value relative to behavioral factors. Domain trust and citation signals matter, but less than on Google.

### Top Tools for Russian SEO (2026)

| Tool | Category | Why It's Best-in-Class for RU |
|------|----------|-------------------------------|
| Key Collector | Keyword research | Direct Яндекс.Wordstat API parsing at bulk scale |
| Rush Analytics | Rank tracking + clustering | Yandex-specific cluster logic, regional rank tracking |
| Netpeak Spider | Technical crawl | Best Cyrillic URL + encoding handling |
| Text.ru | Content uniqueness | Industry standard for Yandex uniqueness threshold |
| Яндекс.Метрика | Analytics | Behavioral signals that influence Yandex rankings |
| Serpstat | Competitive analysis | Strong RU domain database |
| Rocket Data | Local listings | Only reliable Яндекс.Бизнес bulk aggregator |
| 2ГИС Business | Local/maps | Dominant maps platform in RU cities |
| GigaChat Pro | AI content | Sber LLM trained on Russian internet corpus |
| Главред | Text quality | Ilyakhov's readability scorer — Yandex-favored writing style |

### Recommended Starter Stack for RU Market (Budget: $500–800/mo)

1. Key Collector (one-time $50) + Rush Analytics ($100/mo) for keyword research
2. Яндекс.Вебмастер + Яндекс.Метрика (free) for webmaster + behavioral analytics
3. Netpeak Spider ($35/mo) for technical crawl
4. Text.ru ($30/mo) for uniqueness validation
5. GigaChat Pro ($50–80/mo) for Russian-language content drafts
6. 2ГИС Business ($40/mo) for local search
7. Claude Sonnet 4.6 API ($80–100/mo) for technical/B2B content (better than GigaChat for complex topics)

**Total: ~$335–435/mo** — lean but complete RU-first stack.

---

## Global-Market Deep Picks

### Why Global SEO Architecture Prioritizes Different Factors

Google's ranking algorithm (2026) weights factors that diverge significantly from Yandex:

1. **PageRank / link authority is foundational** — without domain-level link authority, content investment has low ceiling. DR30+ is the minimum viable threshold for competitive commercial niches.
2. **Core Web Vitals as ranking signal** — Google's page experience update made LCP, INP, and CLS direct ranking factors. Headless frameworks (Astro, Next.js) dominate performance-first SEO builds.
3. **E-E-A-T for YMYL content** — Experience, Expertise, Authority, Trust signals are algorithmically evaluated via author entity signals, citation patterns, and About page quality.
4. **Programmatic SEO at scale** — Google handles large-scale structured content well when uniqueness is genuine. Programmatic strategies that would trigger Yandex filters often perform excellently on Google.
5. **AI-generated content policy** — Google explicitly evaluates content helpfulness, not origin. Claude Sonnet 4.6 content with genuine depth ranks comparably to human-written content in most non-YMYL niches.

### Top Tools for Global (Google-Primary) SEO (2026)

| Tool | Category | Why It's Best-in-Class for Global |
|------|----------|-----------------------------------|
| Ahrefs | Backlink + keyword | Deepest global backlink index |
| Clearscope | Content optimization | NLP semantic term scoring |
| Screaming Frog | Technical crawl | Industry-standard; full-featured |
| Lighthouse CI | Performance | Google-native CWV measurement |
| GSC | Search performance | Direct Google data, no proxy |
| Pitchbox | Link outreach | Best personalization engine for scale |
| Claude Sonnet 4.6 | AI content | Best long-form content quality (2026) |
| Botify | Enterprise crawl | Only tool combining log files + JS crawl |
| Surfer SEO | On-page optimization | Best SERP-correlated scoring model |
| BrightLocal | Local SEO | Best per-location local rank tracking |

### Recommended Starter Stack for Global English Market (Budget: $600–1,000/mo)

1. Ahrefs Standard ($249/mo) — keyword research + rank tracking + backlink monitoring
2. Screaming Frog ($25/mo) — technical crawl + scheduled audits
3. Lighthouse CI (free) — Core Web Vitals gate in CI/CD
4. Claude Sonnet 4.6 API ($100–200/mo) — content drafting
5. Clearscope or Surfer SEO ($129–189/mo) — on-page optimization scoring
6. GSC → BigQuery pipeline ($10/mo) — historical search performance
7. Plausible Analytics ($9/mo) — privacy-first traffic analytics

**Total: ~$522–682/mo** — solid mid-market global stack with clear upgrade path to V1 or V6 as team scales.

---

*Document compiled: April 2026. Pricing reflects annual subscription rates as of Q2 2026. Tool availability and pricing change frequently — verify with vendor before budget commitment.*
