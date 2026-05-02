# Контент-маркетинг — Architecture Variants (Wave 05)

**Category:** `08-content-marketing` — 📰 КОНТЕНТ-МАРКЕТИНГ  
**Wave:** 05 — End-to-end content-marketing stack architectures  
**Markets:** Russia 🇷🇺 + Global 🌍  
**Compiled:** April 2026

---

## Overview

Content marketing in 2026 spans the full range from a solo creator armed with Notion and Claude to newsroom-scale editorial operations running programmatic SEO at millions of pages. The 12 variants below cover every realistic operating model — each is a self-contained stack from ideation through analytics, not a collection of isolated tool tips.

**How to read this document:**
- Each variant specifies: Name | Best-for | Full stack (planning → writing → visuals → distribution → analytics → UGC) | Data-flow | Monthly cost (USD, 2026) | Pros/Cons | Not-for | 6-axis scoring
- Scoring axes: **CV** = Content Velocity, **Q** = Quality, **C** = Cost-efficiency, **R** = Repurposing depth, **A** = Analytics depth, **TS** = Team Scalability (each 1–10)
- Russian-market-specific nuances flagged with 🇷🇺

---

## Decision Matrix

| # | Variant | Monthly Cost (2026) | Team Size | Automation | CV | Q | C | R | A | TS |
|---|---------|---------------------|-----------|------------|----|---|---|---|---|----|
| V1 | Notion + AI Solo-Creator Minimal | $50–120 | 1 | Low | 4 | 7 | 9 | 3 | 4 | 2 |
| V2 | Ghost + Newsletter-First | $80–200 | 1–2 | Medium | 5 | 8 | 8 | 5 | 6 | 4 |
| V3 | Headless CMS B2B Content Engine | $400–900 | 3–6 | High | 7 | 8 | 5 | 6 | 8 | 7 |
| V4 | AI Content Factory (Agency Scale) | $800–2,000 | 5–15 | Very High | 10 | 6 | 4 | 8 | 7 | 9 |
| V5 | Video-First Repurposing Studio | $300–700 | 2–4 | High | 8 | 7 | 6 | 10 | 6 | 6 |
| V6 | UGC + Commerce Shopify | $200–500 | 2–5 | Medium | 6 | 6 | 7 | 5 | 7 | 6 |
| V7 | Russian Multi-Platform 🇷🇺 | $150–400 | 2–4 | Medium-High | 7 | 7 | 8 | 7 | 5 | 5 |
| V8 | Enterprise Content Ops | $2,000–8,000 | 10–40 | High | 8 | 9 | 2 | 7 | 10 | 10 |
| V9 | Podcast-First B2B Thought Leadership | $250–600 | 2–4 | Medium | 5 | 9 | 6 | 9 | 6 | 5 |
| V10 | Gamma/Tome Slides-First | $100–250 | 1–3 | Medium | 6 | 7 | 8 | 7 | 4 | 4 |
| V11 | Programmatic Content Engine | $500–1,500 | 2–5 | Very High | 10 | 5 | 5 | 4 | 8 | 7 |
| V12 | News-Room Editorial Stack | $1,500–5,000 | 8–30 | High | 9 | 9 | 2 | 6 | 10 | 10 |

---

## Variant 1 — Notion + AI Solo-Creator Minimal

### Name
**Notion + AI Solo-Creator Minimal**

### Best For
Indie creators, bootstrapped founders, freelance consultants, and solopreneurs who publish 4–12 posts/month and need a zero-overhead pipeline that stays under $120/mo.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Planning & ideation | Notion (personal plan) + Claude 4.6 (claude.ai Pro) | $10 + $20/mo |
| Writing | Claude 4.6 via claude.ai or API | included above |
| Visuals | Canva Free / Pro | $0–$15/mo |
| Distribution | Buffer Free (3 channels) | $0 |
| Analytics | Plausible Analytics | $9/mo |
| UGC | Manual comment curation in Notion | $0 |
| SEO | Manual keyword research via Google Trends + free Ubersuggest | $0 |

**Total: ~$50–120/mo (2026)**

### Data-Flow

```
Notion (idea inbox, editorial calendar)
  → Claude 4.6: brief expansion → outline → draft (chat interface)
  → Human edit pass in Notion
  → Canva: header image / infographic (from Notion brief)
  → Copy-paste publish: personal blog / Medium / LinkedIn Article
  → Buffer: schedule 3 social snippets per post
  → Plausible: traffic dashboard embedded in Notion
  → Weekly: review Plausible top pages → feed back to idea inbox
```

### Pros
- Minimal cost, minimal tooling debt
- Claude 4.6 handles research + drafting in single context window
- Notion as single source of truth — brief, draft, publish checklist all in one DB
- Plausible is GDPR-friendly, lightweight, no sampling

### Cons
- Manual copy-paste publishing — no CMS API integration
- Buffer Free limits 3 channels; no auto-repost
- Zero team collaboration features
- Analytics are pageview-only — no funnel, no CRM

### Not For
Businesses needing >2 posts/week, multi-author workflows, or SEO at scale.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 4 | 7 | 9 | 3 | 4 | 2 |

---

## Variant 2 — Ghost + Newsletter-First

### Name
**Ghost + Newsletter-First**

### Best For
Thought leaders, B2B educators, indie media operators, and niche community builders who treat email as the primary distribution channel and want owned-audience compounding.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| CMS + newsletter | Ghost Pro (Creator plan) | $25/mo |
| Referral growth | Beehiiv (Grow plan) or SparkLoop | $49/mo |
| Writing assistance | Claude 4.6 API (via Ghost integration or copy-paste) | $20–40/mo |
| Visuals | Canva Pro | $15/mo |
| Distribution | Ghost native email + RSS → LinkedIn via Zapier | $20/mo (Zapier Starter) |
| Analytics | GA4 (free) + Ghost built-in subscriber analytics | $0 |
| UGC | Ghost member comments (paid) | included |
| Monetisation | Ghost memberships / Stripe | 3% transaction fee |

**Total: ~$130–200/mo (2026)**

### Data-Flow

```
Claude 4.6: topic research + outline
  → Human writes in Ghost editor (markdown)
  → Claude 4.6: polish + subject-line variants
  → Ghost: publish post → auto-email to subscriber list
  → Beehiiv referral widget embedded in email footer
  → Zapier: Ghost RSS → LinkedIn Article auto-post
  → GA4: web traffic | Ghost dashboard: open rates, subscriber growth
  → Monthly: top-performing issues → repurpose to LinkedIn carousel (Canva)
```

### Pros
- Ghost is self-contained — CMS + email + payments + analytics in one
- Beehiiv referral loops compound subscriber acquisition organically
- Owned list insulates against algorithm changes
- Ghost member comments create lightweight community
- No vendor lock-in — export subscribers anytime

### Cons
- Ghost Pro pricing scales with subscriber count (expensive at 50k+)
- SEO on Ghost is good but not enterprise-grade without plugins
- Beehiiv and Ghost overlap in features — budget for both is inefficient at small scale
- No deep CRM integration out of box

### Not For
High-volume SEO content factories; teams needing editorial workflow with multiple approval stages.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 5 | 8 | 8 | 5 | 6 | 4 |

---

## Variant 3 — Headless CMS B2B Content Engine

### Name
**Headless CMS B2B Content Engine**

### Best For
B2B SaaS companies, agencies, and scale-ups with 3–6 person marketing teams running SEO-driven content at 8–20 posts/month with CRM-tied attribution.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| CMS | Contentful (Basic plan) | $300/mo |
| SEO optimisation | SurferSEO (Essential) | $99/mo |
| Writing | Claude 4.6 API (via n8n or direct) | $80–150/mo |
| Visuals | Canva for Teams | $30/mo |
| Distribution | HubSpot (Marketing Hub Starter) | $50/mo |
| Analytics | GA4 + HubSpot CRM attribution | $0 + included |
| UGC | HubSpot blog comments + LinkedIn reposts | included |
| Automation | n8n (self-hosted or Cloud Basic) | $20–50/mo |

**Total: ~$580–680/mo (2026)** (scales with Contentful seats and SurferSEO seats)

### Data-Flow

```
SurferSEO: keyword cluster research → content brief export
  → n8n workflow: brief → Claude 4.6 API → structured draft (JSON)
  → Contentful: draft ingested via Content Management API
  → Human SEO editor: review, add proprietary data, approve
  → SurferSEO: on-page score check → human adjusts
  → Contentful: publish → triggers CDN invalidation (Vercel / Netlify)
  → HubSpot: blog RSS sync → email newsletter to list
  → GA4 + HubSpot: UTM-tagged links → MQL attribution pipeline
  → Monthly: top-performing posts → HubSpot workflow: re-promote to relevant segments
```

### Pros
- Contentful decouples content from presentation — works with any front-end
- SurferSEO briefs + Claude 4.6 drafts cut research-to-draft time ~70%
- HubSpot attribution closes the loop from blog read → MQL → deal
- n8n automation is self-hostable — cost stays flat as volume grows

### Cons
- Contentful + SurferSEO + HubSpot = significant SaaS spend before results arrive
- Requires a technical resource to maintain n8n workflows and Contentful webhooks
- Claude 4.6 drafts need expert editing to hit E-E-A-T standards in competitive niches
- Contentful pricing jumps steeply at higher user/environment counts

### Not For
Solo creators; companies without dedicated SEO editorial capacity; budgets under $500/mo.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 7 | 8 | 5 | 6 | 8 | 7 |

---

## Variant 4 — AI Content Factory (Agency Scale)

### Name
**AI Content Factory (Agency Scale)**

### Best For
Content agencies, in-house teams at Series B+ companies, and growth operators who need 50–200+ pieces/month across multiple clients or product lines.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Brand voice + long-form | Writer (Team plan) | $200/mo |
| Deep research + reasoning | Claude Opus 4.7 API (via API, batch jobs) | $300–600/mo |
| Drafting at volume | Jasper (Business) + Claude 4.6 | $100 + included above |
| Visuals at volume | Canva Bulk Create + SDXL via Replicate | $55 + $100/mo |
| Distribution | Ayrshare (Pro — 15 profiles) | $50/mo |
| Analytics | Databox + GA4 + platform APIs | $100/mo |
| QA / brand compliance | Writer brand voice guardrails | included |
| UGC management | Ayrshare social inbox | included |
| Project management | ClickUp (Business) | $12/user/mo |

**Total: ~$900–1,200/mo (2026)** for a 5-person team, scales with Claude Opus 4.7 API usage

### Data-Flow

```
ClickUp: client brief → content calendar → assignment
  → Jasper: topic expansion → initial draft scaffold
  → Claude Opus 4.7 API: deep research pass → expert-level revision
  → Writer: brand voice check + compliance scan
  → Canva Bulk Create: auto-generate visuals from CSV brief data
  → SDXL (Replicate): custom illustration generation for premium posts
  → Writer: final QA gate
  → Ayrshare: batch schedule to 15 social profiles simultaneously
  → GA4 + Databox: real-time performance dashboard per client
  → Weekly: Databox alerts → ClickUp tasks for underperforming content refreshes
```

### Pros
- Opus 4.7 reasoning on complex research tasks delivers near-expert quality
- Writer brand guardrails prevent off-brand outputs at volume
- Ayrshare API supports all major networks including newer ones
- SDXL Replicate pay-per-image cost is far cheaper than stock at scale
- ClickUp workflow visible to all stakeholders — approval gates built in

### Cons
- Claude Opus 4.7 API costs spike unpredictably with long research prompts
- Jasper + Writer overlap in functionality — evaluate whether both are needed
- SDXL images need human aesthetic review; not always publication-ready
- Agency-scale operational overhead: prompt library maintenance, QA processes, onboarding

### Not For
Small teams; companies without content ops muscle; budgets under $600/mo.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 10 | 6 | 4 | 8 | 7 | 9 |

---

## Variant 5 — Video-First Repurposing Studio

### Name
**Video-First Repurposing Studio**

### Best For
Brands, creators, and B2B companies where video is the primary content format — and written + audio + social formats are all derived from that single video asset.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Recording + transcription | Riverside.fm (Standard) | $19/mo |
| Video editing + transcript cleanup | Descript (Creator) | $24/mo |
| Short-clip extraction | Opus Clip (Pro) | $29/mo |
| Short-form editing + reels | CapCut for Teams | $10/mo |
| Distribution | YouTube + LinkedIn + Twitter/X (native) + cross-post via Zapier | $20/mo Zapier |
| Long-form article repurposing | Claude 4.6 API (transcript → article) | $30–80/mo |
| Analytics | YouTube Analytics + LinkedIn Native + Sprout Social Lite | $0 + $0 + $49/mo |
| UGC | YouTube comments + LinkedIn reactions monitored in Sprout | included |

**Total: ~$180–230/mo (2026)**

### Data-Flow

```
Riverside.fm: record interview / solo video (4K + separate audio tracks)
  → Descript: auto-transcribe → remove filler words → text-based edit
  → Descript: export master video + transcript (VTT + TXT)
  → Opus Clip: auto-detect 10–20 viral clip candidates from transcript
  → CapCut: apply brand template to Opus Clip exports → reels/shorts
  → YouTube: upload full video (manual) + auto-captions from Descript VTT
  → Zapier: YouTube publish → auto-post notification to LinkedIn + Twitter/X
  → Claude 4.6: transcript → SEO blog article + email newsletter version
  → Publish article to blog CMS + send email
  → Sprout Social: monitor comments + DMs across channels
  → Monthly: Sprout analytics → identify top-performing clip topics → plan next recording
```

### Pros
- One recording session → 10+ content pieces across 5+ channels
- Descript text-based editing drastically cuts post-production time
- Opus Clip AI clip selection reduces manual clip hunting
- Claude 4.6 transcript-to-article is remarkably clean with good prompting
- Riverside records studio-quality remotely — no on-site studio needed

### Cons
- Heavy dependency on recording quality — bad audio = bad everything downstream
- Opus Clip auto-clips are often good but rarely perfect — still need human curation
- YouTube algorithm favours channels that post consistently; irregular cadence hurts
- Sprout Social Lite is limited; full Sprout is expensive

### Not For
Text-first SEO strategies; brands without on-camera confidence; products where showing > telling is not a natural fit.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 8 | 7 | 6 | 10 | 6 | 6 |

---

## Variant 6 — UGC + Commerce Shopify

### Name
**UGC + Commerce Shopify**

### Best For
E-commerce brands on Shopify needing a content engine that funnels UGC (reviews, photos, videos) directly into marketing collateral, product pages, and email flows.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| E-commerce platform | Shopify (Basic or Advanced) | $39–399/mo |
| Review + photo UGC | Judge.me (Awesome plan) | $15/mo |
| Video UGC + loyalty | Yotpo (Growth) | $119/mo |
| Email + SMS marketing | Klaviyo (Starter) | $45/mo |
| Social UGC syndication | Instagram Shopping (native) | $0 |
| Visuals — AI product imagery | Canva + Gemini 2.5 Flash image gen | $15 + $30/mo |
| AI product descriptions | Claude 4.6 API | $20–40/mo |
| Analytics | Shopify Analytics + Klaviyo + GA4 | included + included + $0 |

**Total: ~$280–650/mo (2026)** depending on Shopify tier and email list size

### Data-Flow

```
Customer purchases → Klaviyo: post-purchase email sequence triggers
  → Day 3: Judge.me review request (star rating + photo/video upload)
  → Judge.me: auto-publish approved reviews to product page
  → Yotpo: high-quality video reviews flagged for marketing team
  → Instagram Shopping: product tagged posts from customers → feed syndicated to Shopify
  → Canva + Gemini 2.5 Flash: generate lifestyle product images from UGC briefs
  → Claude 4.6: rewrite product descriptions using review language signals
  → Klaviyo: segment best reviewers → loyalty email campaign with UGC as social proof
  → Shopify Analytics: conversion rate per product page → identify UGC-boosted SKUs
  → Monthly: Yotpo UGC library → export top 10 assets → use in paid social creatives
```

### Pros
- UGC is zero-cost content at scale — customers create for you
- Judge.me + Yotpo review signals directly lift product page conversion
- Klaviyo post-purchase flows are automated — no ongoing human input
- Instagram Shopping organic reach is meaningful for visual products
- Gemini 2.5 Flash image generation is fast and cost-effective for lifestyle imagery

### Cons
- UGC quality is unpredictable — requires moderation workflow
- Yotpo growth plan is expensive relative to alternatives like Okendo
- Klaviyo cost scales sharply with list size — budget for growth
- Only relevant for product-led businesses; service/SaaS brands get minimal value

### Not For
B2B SaaS, service businesses, or any company without a customer base generating organic UGC.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 6 | 6 | 7 | 5 | 7 | 6 |

---

## Variant 7 — Russian Multi-Platform 🇷🇺

### Name
**Russian Multi-Platform Stack**

### Best For
Russian-market B2B and consumer brands that need to dominate Habr, VC.ru, Яндекс.Дзен, and Telegram channels simultaneously, using Russian-language AI and Russian-compliant analytics.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Planning + editorial | Notion (личный) или Яндекс.Трекер | $10/mo или ₽590/mo |
| Russian-language AI writing | YandexGPT 5 (Yandex Cloud, pay-per-token) | ₽1,000–5,000/mo |
| Content enhancement | Claude 4.6 API (English structure → RU translation) | $30–60/mo |
| Russian-market SEO | Яндекс.Вебмастер (бесплатно) + Rush Analytics | $0 + $50/mo |
| Visuals | Canva (работает в РФ через VPN при необходимости) + Kandinsky 3.1 (Сбер, бесплатно) | $15 + $0/mo |
| Distribution | Buffer (VPN) или SMMplanner (РФ) + ручная публикация Habr/VC.ru | $0–18/mo |
| Аналитика | Яндекс.Метрика (бесплатно) | $0 |
| Telegram | Telegram каналы (ручная публикация или Combot) | $0–15/mo |
| UGC / комментарии | Мониторинг в VC.ru/Habr + ручная модерация | $0 |

**Total: ~$120–200/mo или ₽8,000–15,000/mo (2026)**

### Data-Flow

```
Rush Analytics: поиск ключевых слов и кластеризация (Яндекс SERP)
  → YandexGPT 5: черновик статьи на русском языке
  → Claude 4.6: структурная доработка, логика аргументации
  → Ручная редактура: добавление экспертизы, кейсов, цифр
  → Kandinsky 3.1: генерация иллюстраций для статьи (бесплатно, Сбер)
  → Публикация: Habr (вручную) → VC.ru (вручную) → личный блог (WordPress/Tilda)
  → SMMplanner / ручная публикация: анонс в Telegram-канал
  → Яндекс.Дзен: кросс-постинг (через RSS или вручную)
  → Яндекс.Метрика: мониторинг трафика, глубины просмотра, конверсий
  → Еженедельно: анализ комментариев на Habr/VC.ru → темы для новых статей
```

### Pros
- YandexGPT 5 нативно понимает российский деловой контекст, термины и реалии
- Kandinsky 3.1 — бесплатная генерация изображений без VPN
- Яндекс.Метрика значительно точнее GA4 для RU-аудитории (отслеживает Яндекс.Браузер, не блокируется adblock)
- Habr и VC.ru дают органический трафик без платного продвижения при качественном контенте
- SMMplanner — российский сервис, стабильно работающий без VPN
- Telegram-каналы в России — основной B2B-канал коммуникации

### Cons
- Ручная публикация на Habr/VC.ru — нет API автоматизации
- YandexGPT 5 уступает Claude Opus 4.7 по глубине аргументации — нужна доработка
- Canva может требовать VPN; Figma заблокирована — ограниченный выбор инструментов
- Аналитика фрагментирована: Метрика + встроенная аналитика Habr + Telegram-статистика не интегрированы
- Международный охват минимален

### Not For
Глобальные кампании; компании без русскоязычных редакторов; SaaS с аудиторией преимущественно за пределами СНГ.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 7 | 7 | 8 | 7 | 5 | 5 |

---

## Variant 8 — Enterprise Content Ops

### Name
**Enterprise Content Ops**

### Best For
Enterprise marketing departments (100+ person companies), agencies managing 20+ brand accounts, or media divisions needing governance, approvals, compliance, and Power BI-level analytics.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| CMS | Contentful (Scale plan, 25 users) | $2,000/mo |
| Interactive / experience content | Ceros (Studio) | $800/mo |
| Editorial calendar + workflow | CoSchedule (Marketing Suite) | $400/mo |
| Social management | Sprout Social (Advanced, 5 users) | $400/mo |
| Creative production | Adobe Creative Cloud (Teams, 10 licenses) | $600/mo |
| AI writing assistant | Claude 4.6 API + Claude Opus 4.7 for strategy | $200–500/mo |
| Business intelligence | Power BI Pro (10 users) | $100/mo |
| DAM (Digital Asset Management) | Bynder (Enterprise) | $1,500/mo |
| Analytics | GA4 360 + Sprout + CoSchedule | $12,500/mo GA4 360 or GA4 free |
| UGC | Sprout Social Listening + Ceros embeds | included |

**Total: ~$6,000–17,000/mo (2026)** — upper end with GA4 360

### Data-Flow

```
CoSchedule: quarterly content plan → campaign briefs → assignments to teams
  → Adobe CC: design assets → Bynder DAM (tagged, version-controlled)
  → Claude 4.6 API: copy drafts from brief → human copywriter refines
  → Contentful: copy + assets ingested via API → multi-stage approval workflow
  → Claude Opus 4.7: strategic content audit, competitive gap analysis (monthly)
  → Ceros: interactive content pieces (calculators, quizzes) embedded in Contentful pages
  → CoSchedule: publish orchestration → Contentful publish trigger → Sprout social posts
  → Sprout Social: social publishing + community management + UGC monitoring
  → Power BI: Contentful engagement + Sprout social analytics + GA4 → executive dashboards
  → Monthly: Power BI insights → CoSchedule planning meeting agenda
```

### Pros
- Bynder DAM eliminates asset chaos at enterprise scale — single source of creative truth
- Contentful workflow rules enforce review gates before any content goes live
- Ceros interactive content (calculators, assessments) drives 3–5× higher engagement than static
- Power BI cross-platform dashboard gives CMO single view of all content ROI
- CoSchedule Marketing Suite includes social, email, and content calendar unified

### Cons
- Total cost is enterprise-grade — not appropriate for <$5M ARR companies
- Contentful Scale + Bynder + Ceros require dedicated content ops headcount to manage
- GA4 360 is only justified at 10M+ monthly sessions
- Adobe CC Teams is expensive relative to Canva at this level of output
- Implementation and onboarding time measured in months, not weeks

### Not For
Any company under 50 marketing headcount; teams that prefer agility over governance; startups.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 8 | 9 | 2 | 7 | 10 | 10 |

---

## Variant 9 — Podcast-First B2B Thought Leadership

### Name
**Podcast-First B2B Thought Leadership**

### Best For
B2B founders, consultants, and category creators who build authority through long-form expert conversations — and want to extract maximum written + social content from each episode.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Remote recording | Riverside.fm (Standard) | $19/mo |
| Editing + transcript | Descript (Creator) | $24/mo |
| Podcast hosting | Captivate (Podcaster plan, unlimited downloads) | $19/mo |
| Backup hosting | Buzzsprout or Transistor (as RSS fallback) | $12–19/mo |
| Transcript repurposing | Claude 4.6 API (transcript → article / newsletter / LinkedIn posts) | $30–60/mo |
| Visuals | Canva Pro (episode art + audiograms) | $15/mo |
| Distribution | Captivate → all major apps (Spotify, Apple, Amazon) auto + LinkedIn native | included |
| Analytics | Captivate built-in + Spotify for Podcasters + LinkedIn Analytics | included |
| UGC | Listener questions via Captivate forms or Telegram community | $0 |

**Total: ~$120–160/mo (2026)**

### Data-Flow

```
Guest research: Claude 4.6 → generate 20 questions from guest's published work + LinkedIn
  → Riverside.fm: 45–60 min recorded conversation (4K video + separate tracks)
  → Descript: auto-transcribe → remove filler words + long pauses → export transcript (TXT)
  → Claude 4.6 prompt chain:
       transcript → executive summary (newsletter issue)
       transcript → 5 key quotes (LinkedIn text posts)
       transcript → full SEO blog post (structured)
       transcript → Twitter/X thread
  → Canva: episode artwork + 2 audiogram clips (Descript → Canva)
  → Captivate: upload MP3 + show notes (from Claude summary) → distribute to all platforms
  → LinkedIn: manual post with key quote + episode link
  → Transistor: backup RSS ensures continuity if Captivate has issues
  → Captivate analytics: downloads per episode → identify high-engagement topics
  → Monthly: top 3 episodes → extended Claude 4.6 repurpose → whitepaper / lead magnet
```

### Pros
- One 60-minute conversation → 10+ content pieces (article, newsletter, 5 LinkedIn posts, thread, audiograms)
- Riverside studio-quality video enables repurposing to YouTube Shorts / Reels
- Captivate analytics show listener geography, device, completion rate per episode
- Claude 4.6 transcript-to-article quality is exceptionally high — guest's own words, structured
- Guest relationship doubles as distribution (guests share the episode to their networks)

### Cons
- Guest booking and coordination is a non-trivial time investment
- Podcast SEO is slow — takes 6–12 months of consistent output to build search visibility
- Audio/video production quality floor is higher than text — bad audio kills listenership
- Transistor and Captivate overlap — one is sufficient; budget for one

### Not For
Brands without clear POV worth 45+ minutes of expert conversation; companies needing immediate SEO traffic; teams with no on-camera/on-mic confidence.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 5 | 9 | 6 | 9 | 6 | 5 |

---

## Variant 10 — Gamma/Tome Slides-First

### Name
**Gamma/Tome Slides-First**

### Best For
Consultants, SaaS companies, and B2B marketers where decks and visual narratives are the primary content format — and LinkedIn carousel posts are the core distribution mechanism.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Deck creation | Gamma (Plus plan) | $15/mo |
| Micro-site / landing decks | Tome (Pro) | $20/mo |
| LinkedIn carousel export | Gamma → PDF → LinkedIn native upload | $0 |
| Content research + scripting | Claude 4.6 API | $20–40/mo |
| Visuals enhancement | Canva Pro (for deck asset polish) | $15/mo |
| Distribution | LinkedIn native + Twitter/X + Telegram (manual) | $0 |
| Analytics | LinkedIn Analytics (native) + Plausible on Tome micro-sites | $0 + $9/mo |
| Newsletter | Resend (email infrastructure) + custom HTML | $20/mo |
| UGC | LinkedIn comments harvested manually | $0 |

**Total: ~$100–120/mo (2026)**

### Data-Flow

```
Claude 4.6: research topic → generate slide-by-slide outline (10–15 slides)
  → Gamma: paste outline → auto-generate full deck with AI layout
  → Human: review + edit narrative flow, swap in brand colours
  → Canva: export individual hero slides for use as standalone graphics
  → Tome: convert key deck → interactive micro-site (for gated lead gen)
  → LinkedIn: upload Gamma PDF → carousel post (10 slides max visibility)
  → Twitter/X: thread version of the same deck (Claude 4.6 → thread format)
  → Telegram channel: share Gamma link or PDF
  → Resend: monthly newsletter with top 3 decks → link to Tome micro-sites
  → Plausible: track Tome micro-site visits + newsletter CTA clicks
  → Monthly: LinkedIn Analytics → top-performing carousel topics → expand to full article
```

### Pros
- Gamma AI deck generation from outline is the fastest high-quality deck creation available in 2026
- LinkedIn carousels from PDFs consistently outperform plain text posts in reach
- Tome micro-sites are higher-converting than plain landing pages for content upgrades
- Claude 4.6 outline → Gamma is a <15 minute pipeline from idea to publishable deck
- Low cost — under $120/mo for the full stack

### Cons
- Gamma and Tome have overlapping micro-site features — evaluate consolidation
- LinkedIn carousel algorithm rewards visual quality heavily — low-quality slides underperform
- Limited SEO value — decks are not indexed well; needs companion article strategy
- Gamma AI layouts are good but occasionally generic — human brand polish required

### Not For
Brands without strong visual identity; SEO-first strategies; products where data and depth > visual narrative.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 6 | 7 | 8 | 7 | 4 | 4 |

---

## Variant 11 — Programmatic Content Engine

### Name
**Programmatic Content Engine**

### Best For
SaaS companies, marketplaces, and platforms that can generate hundreds or thousands of SEO-optimised pages from structured data — location pages, comparison pages, use-case pages, integration pages.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| Front-end / SSG | Next.js (App Router) + Vercel | $0–20/mo (Vercel Pro) |
| Content data source | Airtable (Teams) or Notion API as CMS | $20–45/mo |
| AI content generation | Claude 4.6 API (batch processing) | $200–800/mo (volume-dependent) |
| SEO schema | schema.org JSON-LD (hand-coded templates) | $0 |
| Internal linking | Custom Next.js link graph logic | $0 (engineering time) |
| Site search + analytics | Algolia (Search, Build plan) + GA4 | $50/mo + $0 |
| Performance monitoring | Vercel Analytics + Sentry | $20/mo |
| Sitemap + indexing | Next-sitemap + Google Search Console + Bing WMT | $0 |
| UGC / social proof | Embedded Trustpilot widgets or custom review API | $0–100/mo |

**Total: ~$300–1,000/mo (2026)** — Claude API cost is the primary variable

### Data-Flow

```
Airtable / Notion: structured content database (entities, locations, categories, integrations)
  → n8n / custom script: iterate over database rows
  → Claude 4.6 API: for each row, generate unique page content from template prompt
       (avoids duplicate content — each page is meaningfully differentiated)
  → Claude 4.6: generate schema.org JSON-LD for each page type
  → Next.js: static page generation from content + JSON-LD at build time
  → Vercel: deploy → CDN-cached pages (sub-100ms TTFB globally)
  → Next-sitemap: auto-generate XML sitemap → submit to GSC + Bing
  → GA4 + Vercel Analytics: track organic traffic per page cluster
  → Monthly: GSC query data → identify high-impression / low-CTR pages → Claude 4.6 title/meta rewrites
  → Quarterly: Airtable data audit → retire thin pages, expand winning clusters
```

### Pros
- Scales from 100 to 100,000+ pages without proportional cost increase
- Claude 4.6 with good templating produces meaningfully differentiated pages at volume
- schema.org structured data enables rich snippets — CTR lift of 20–40% in SERPs
- Next.js static generation = excellent Core Web Vitals scores
- Algolia enables site-internal search that compounds with page volume

### Cons
- Significant engineering investment upfront — not a no-code solution
- Google's helpful content systems flag low-quality programmatic content aggressively in 2026
- Claude API cost for initial generation of large page sets can be $500–2,000 one-time
- Requires ongoing data quality maintenance in Airtable/Notion
- No social / community component — purely SEO-driven, zero relationship building

### Not For
Businesses without structured data assets; teams without engineering resources; brands needing brand voice + authority content (not commodity SEO).

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 10 | 5 | 5 | 4 | 8 | 7 |

---

## Variant 12 — News-Room Editorial Stack

### Name
**News-Room Editorial Stack**

### Best For
Digital media companies, trade publications, news divisions of enterprises, and research-driven content organisations publishing 5–20+ articles per day with full editorial governance.

### Stack

| Layer | Tool | Cost (2026) |
|-------|------|-------------|
| CMS | WordPress VIP (Go plan) or Arc Publishing (Arc XP) | $2,000–5,000/mo |
| Real-time analytics | Chartbeat (Editorial Analytics) | $500–1,500/mo |
| Google News optimisation | schema.org NewsArticle (hand-coded + Yoast News SEO) | $99/yr Yoast |
| Social distribution | Sprout Social (Advanced) | $400/mo |
| AI assist (writing) | Claude Haiku 4.5 (fast, low-cost draft assist) | $100–300/mo |
| AI assist (editing) | Claude 4.6 (copy editing, headline variants) | $50–100/mo |
| AI assist (strategy) | Claude Opus 4.7 (editorial strategy, trend analysis) | $100–200/mo |
| SEO / news SEO | Google Search Console (News tab) + Ahrefs (Advanced) | $0 + $449/mo |
| Visuals | Getty Images (Editorial subscription) or AP Images | $500–2,000/mo |
| Email newsletter | Mailchimp (Standard) or Sailthru | $150–500/mo |
| Video / multimedia | Mux (video hosting + analytics) | $20–200/mo |
| Paywall | Piano (Analytics + Paywall) | $1,500/mo+ |
| UGC | Civil Comments (moderated) or native WP comments | $0–500/mo |

**Total: ~$5,000–12,000/mo (2026)** — heavily dependent on tier and audience scale

### Data-Flow

```
Editorial meeting: story list prioritised by Chartbeat real-time trending + editor judgement
  → Assigned reporter: research + interview
  → Claude Haiku 4.5: rapid background brief from public sources (fact-check assistant)
  → Reporter writes draft in WordPress VIP / Arc XP editor
  → Claude 4.6: copy editing pass (grammar, style guide compliance, headline A/B variants)
  → Desk editor: review, fact-check, approve
  → schema.org NewsArticle: auto-applied via Yoast News → Google News indexing (sub-5 min)
  → WordPress VIP / Arc XP: publish → CDN push globally
  → Sprout Social: auto-schedule social posts across platforms
  → Mailchimp / Sailthru: breaking news alert → subscriber segment
  → Chartbeat: real-time monitoring → editorial team notified of viral stories
  → Mux: video embeds with adaptive bitrate streaming
  → Piano: paywall gate after X free articles → subscription conversion funnel
  → Claude Opus 4.7: weekly editorial strategy brief — trending topics, competitive gaps
```

### Pros
- Chartbeat real-time data enables editors to amplify breaking stories within minutes
- schema.org NewsArticle ensures Google News inclusion — often highest traffic source for publishers
- Arc XP (Washington Post's platform) is purpose-built for high-velocity publishing
- Claude multi-model tiering: Haiku 4.5 for speed, 4.6 for quality, Opus 4.7 for strategy — cost-optimised
- Piano paywall is industry-standard for subscription media conversion

### Cons
- WordPress VIP and Arc XP are expensive and require dedicated engineering teams
- Chartbeat cost scales with traffic — can be prohibitive for smaller publishers
- Getty editorial images are expensive at volume; public domain + AI alternatives reduce cost
- Piano paywall implementation and A/B testing requires specialist expertise
- AI-assisted journalism requires strict editorial policies to avoid misinformation risk

### Not For
Brands, B2B companies, or any organisation that is not a media business by nature; teams without trained journalists; budgets under $3,000/mo.

### 6-Axis Scoring
| CV | Q | C | R | A | TS |
|----|---|---|---|---|----|
| 9 | 9 | 2 | 6 | 10 | 10 |

---

## Comparison Table

| # | Variant | Monthly Cost (2026) | CV | Q | C | R | A | TS | Top AI Model |
|---|---------|---------------------|----|---|---|---|---|----|--------------|
| V1 | Notion + AI Solo-Creator | $50–120 | 4 | 7 | 9 | 3 | 4 | 2 | Claude 4.6 |
| V2 | Ghost + Newsletter-First | $130–200 | 5 | 8 | 8 | 5 | 6 | 4 | Claude 4.6 |
| V3 | Headless CMS B2B Engine | $580–680 | 7 | 8 | 5 | 6 | 8 | 7 | Claude 4.6 |
| V4 | AI Content Factory | $900–1,200 | 10 | 6 | 4 | 8 | 7 | 9 | Claude Opus 4.7 |
| V5 | Video-First Repurposing | $180–230 | 8 | 7 | 6 | 10 | 6 | 6 | Claude 4.6 |
| V6 | UGC + Commerce Shopify | $280–650 | 6 | 6 | 7 | 5 | 7 | 6 | Claude 4.6 + Gemini 2.5 Flash |
| V7 | Russian Multi-Platform 🇷🇺 | $120–200 | 7 | 7 | 8 | 7 | 5 | 5 | YandexGPT 5 + Claude 4.6 |
| V8 | Enterprise Content Ops | $6,000–17,000 | 8 | 9 | 2 | 7 | 10 | 10 | Claude Opus 4.7 |
| V9 | Podcast-First B2B | $120–160 | 5 | 9 | 6 | 9 | 6 | 5 | Claude 4.6 |
| V10 | Gamma/Tome Slides-First | $100–120 | 6 | 7 | 8 | 7 | 4 | 4 | Claude 4.6 |
| V11 | Programmatic Content Engine | $300–1,000 | 10 | 5 | 5 | 4 | 8 | 7 | Claude 4.6 (batch) |
| V12 | News-Room Editorial Stack | $5,000–12,000 | 9 | 9 | 2 | 6 | 10 | 10 | Claude Haiku 4.5 + 4.6 + Opus 4.7 |

**6-Axis Key:** CV = Content Velocity, Q = Quality, C = Cost-efficiency, R = Repurposing depth, A = Analytics depth, TS = Team Scalability (1–10)

---

## Selection Guide

### By Budget

| Budget/mo (2026) | Recommended Variants |
|------------------|---------------------|
| < $150 | V1, V9, V10 |
| $150–300 | V2, V5, V7 |
| $300–700 | V3, V6, V11 |
| $700–2,000 | V4 |
| $2,000–8,000 | V8 |
| $5,000+ | V12 |

### By Team Size

| Team | Recommended Variants |
|------|---------------------|
| Solo (1 person) | V1, V2, V10 |
| Small (2–4) | V5, V7, V9 |
| Mid-market (3–8) | V3, V4, V6, V11 |
| Enterprise (10+) | V8, V12 |

### By Primary Goal

| Goal | Recommended Variants |
|------|---------------------|
| SEO traffic (organic) | V3, V11, V12 |
| Email subscriber growth | V2, V9 |
| Brand authority / thought leadership | V2, V9, V10 |
| E-commerce conversion | V6 |
| Social reach + virality | V5, V10 |
| Russian market dominance 🇷🇺 | V7 |
| Agency / multi-client scale | V4 |
| News / media publishing | V12 |
| Enterprise governance | V8 |

### By AI Model Tier

| Need | Model | Variant |
|------|-------|---------|
| Fast cheap drafts | Claude Haiku 4.5 | V12 (assistant role) |
| Balanced quality/cost | Claude 4.6 | V1–V11 (primary workhorse) |
| Deep reasoning, strategy | Claude Opus 4.7 | V4, V8, V12 |
| Russian language | YandexGPT 5 | V7 |
| Image generation (RU) | Kandinsky 3.1 | V7 |
| Image generation (Global) | Gemini 2.5 Flash / SDXL | V4, V6 |
| Speed + volume | Gemini 2.5 Flash | V6 |

---

## 🇷🇺 Russian-Market Deep Picks

### Why Russian market differs

In 2026, the Russian content marketing landscape has specific constraints and opportunities not present globally:

- **Search:** Яндекс holds ~60% search share in Russia; Google optimisation alone misses half the audience
- **Analytics:** Яндекс.Метрика is more accurate for RU audiences than GA4 (tracks Яндекс.Браузер users properly)
- **AI:** YandexGPT 5 and GigaChat (Сбер) are the primary Russian-language LLMs; both understand Russian idioms, business context, and cultural references that foreign models miss
- **Social:** VK and Telegram dominate; Instagram banned (accessible via VPN); LinkedIn audience in Russia is smaller but high-value B2B
- **Payment:** International tools require VPN or alternative billing; prefer Russian-first tools where quality is adequate
- **Platforms:** Habr (tech B2B), VC.ru (startup/business), Яндекс.Дзен (mass consumer/traffic), Spark.ru (SMB), Телеграф (long-form Telegram posts)

### Top Pick: V7 — Russian Multi-Platform Stack

**Why it wins for 🇷🇺:**
- Native Russian AI (YandexGPT 5) + Claude 4.6 for structure = best quality/price ratio
- Kandinsky 3.1 provides free, high-quality Russian image generation without VPN
- SMMplanner is Russian-hosted and works stably without VPN for social scheduling
- Яндекс.Метрика gives true analytics for Russian audiences
- Habr + VC.ru content drives organic B2B traffic in Russia better than any paid channel

**Russian stack upgrade path:**
1. Start: YandexGPT 5 + Notion + SMMplanner + Яндекс.Метрика (~$100/mo)
2. Add: Rush Analytics for Яндекс SEO keyword research (~$150/mo total)
3. Scale: Add Claude 4.6 API for structural editing + Canva Pro for visuals (~$200/mo total)
4. Mature: Add Dzen monetisation (RPM-based income) + Telegram ads for growth

### Runner-up for 🇷🇺: V4 (Russian-adapted)

For agency-scale Russian content production, V4 (AI Content Factory) adapted with:
- Replace Jasper → YandexGPT 5 for initial RU drafts
- Keep Claude Opus 4.7 for structural quality passes
- Replace SDXL → Kandinsky 3.1 for images
- Replace Ayrshare → SMMplanner for Russian social networks
- Estimated adapted cost: ~$600–1,000/mo at agency scale

---

## 🌍 Global-Market Deep Picks

### Why global-market stacks differ

- **Search:** Google dominates; schema.org markup + E-E-A-T are non-negotiable for ranking
- **Distribution:** LinkedIn, Twitter/X, Substack/Ghost newsletters, YouTube are primary organic B2B channels in 2026
- **AI:** Claude 4.6 is the workhorse; Opus 4.7 reserved for strategy/deep research; Gemini 2.5 Pro for multi-modal tasks
- **Analytics:** GA4 + Looker Studio for unified reporting; HubSpot/Salesforce for CRM attribution
- **UGC:** Reviews and testimonials on G2, Capterra, Trustpilot feed directly into content

### Top Pick for Global Solo/Small Teams: V9 — Podcast-First B2B Thought Leadership

**Why it wins for 🌍 small teams:**
- One recording session → 10+ pieces of content (maximum ROI per hour invested)
- Podcast guest relationships = organic distribution network (guests share to their audiences)
- Transcript → Claude 4.6 → article quality is consistently high
- Low cost ($120–160/mo) with no engineering overhead
- Builds genuine authority signal valued by Google's E-E-A-T systems

**Global upgrade path from V9:**
1. Start: Riverside.fm + Descript + Captivate + Claude 4.6 (~$120/mo)
2. Add: Beehiiv newsletter for subscriber compounding (~$180/mo)
3. Scale: Add SurferSEO for article SEO optimisation (~$280/mo)
4. Mature: Add HubSpot CRM attribution to track podcast → leads → revenue (~$400/mo)

### Top Pick for Global Mid-Market: V3 — Headless CMS B2B Content Engine

**Why it wins for 🌍 mid-market B2B:**
- SurferSEO briefs + Claude 4.6 = efficient production of high-ranking SEO content
- Contentful decouples content from code — marketing can publish without engineering
- HubSpot CRM attribution closes the content → revenue loop that every CMO needs
- Scales from 8 to 30+ posts/month without architectural changes

### Top Pick for Global Scale: V11 — Programmatic Content Engine

**Why it wins for 🌍 at scale:**
- Next.js + Airtable + Claude 4.6 batch processing can generate 10,000+ unique pages
- schema.org coverage on every page enables rich snippets at scale
- For SaaS with integrations, comparisons, or location pages — programmatic content is the highest-ROI SEO investment
- Claude 4.6's instruction-following on structured templates is precise enough to avoid duplicate-content penalties

---

## Notes on AI Model Selection (2026)

All variants in this document comply with the following model policy:

| Use Case | Recommended Model | Rationale |
|----------|------------------|-----------|
| High-volume drafting, repurposing | **Claude 4.6** | Best quality/cost balance for content tasks |
| Deep research, strategy, complex editing | **Claude Opus 4.7** | Strongest reasoning; reserve for high-value tasks |
| Fast draft assistance in newsroom | **Claude Haiku 4.5** | Low latency, low cost, good for assist-not-replace |
| Russian-language content | **YandexGPT 5** | Native RU context; pair with Claude 4.6 for structure |
| Russian image generation | **Kandinsky 3.1** | Free, high quality, no VPN required |
| Multi-modal / image gen (global) | **Gemini 2.5 Flash** | Fast, cost-effective for image-from-brief tasks |
| Advanced reasoning + image | **Gemini 2.5 Pro** | For complex multi-modal content pipelines |
| Custom illustration at scale | **SDXL (Replicate)** | Pay-per-image, suitable for agency volume |

**Banned models:** GPT-4 (any variant), GPT-3.5, any model from 2023/2024 generation. All LLM calls must omit `max_tokens` and `temperature` unless directly required by the task.
