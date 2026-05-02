# Reputation / Reviews — Architecture Variants (Wave 05)

**Date:** April 2026
**Category:** 15-reputation-reviews (Репутация / Отзывы)
**Markets:** Russia (primary), Global (secondary)
**Based on research:** files 01–04 (tools, platforms, APIs, methodologies)

---

## Overview

This document maps 12 production-grade reputation stacks across B2B SaaS, e-commerce, local/multi-location, enterprise, Russian consumer, healthcare/legal, and AI-driven segments. Each variant specifies the full toolchain (review collection → monitoring → response → widget → analytics), data flow, 2026 cost in local currency, and a 6-axis score.

**6-axis scoring scale (1–10):**
- **Coverage** — breadth of review platforms captured
- **Cost** — affordability (10 = cheapest)
- **Response SLA** — speed of triage + response workflow
- **Social Proof Leverage** — ability to embed/distribute proof in sales/marketing
- **Case-Study Velocity** — speed from customer win → published case study
- **Compliance** — GDPR, ФЗ-152, ФЗ-38 маркировка, industry-specific (HIPAA etc.)

---

## Decision Matrix

| # | Name | Best For | Monthly Cost | Response SLA | AI Level | Market |
|---|------|----------|-------------|--------------|----------|--------|
| 1 | B2B SaaS G2-First | SaaS with $1K+ ACV | $350–700 (2026) | 24–48 h | Medium | Global |
| 2 | E-commerce Shopify UGC | DTC / online retail | $200–500 (2026) | 4–8 h | Light | Global |
| 3 | Multi-Location Local | Chains, franchises | $400–900 (2026) | 1–4 h | Medium | Both |
| 4 | Enterprise Reputation | Corp 500+ employees | $2,000–6,000 (2026) | <1 h | Heavy | Global |
| 5 | 🇷🇺 Consumer Ops | RU consumer brands | ₽15K–35K (2026) | 2–6 h | Light | Russia |
| 6 | Startup Ultra-Budget | Pre-revenue / seed | $0–80 (2026) | 12–24 h | None | Both |
| 7 | Podium SMB All-in-One | SMB local service biz | $299–500 (2026) | 30 min | Medium | US/EU |
| 8 | Case-Study-First B2B | Consulting, agencies | $100–250 (2026) | N/A | Heavy | Global |
| 9 | Healthcare / Legal | Regulated industries | $500–1,500 (2026) | <2 h | Light | Global |
| 10 | AI Sentiment + Response | High-volume ops | $600–1,200 (2026) | <15 min | Full AI | Both |
| 11 | Multi-Geo Consumer | Global CPG / retail | $800–2,000 (2026) | 2–8 h | Medium | Global |
| 12 | Product-Led SaaS Social Proof | PLG / self-serve SaaS | $150–400 (2026) | 6–12 h | Medium | Global |

---

## Variant 1: B2B SaaS G2-First

### Description

The canonical reputation stack for B2B SaaS companies with deal sizes of $1K+ ACV. Optimized for the software-buyer research journey: prospects independently read G2/Capterra before talking to sales. The G2 profile functions as a persistent, algorithm-ranked landing page. Testimonial.to closes the loop by syndicating verified quotes to the website and sales decks without manual design work.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                     REVIEW COLLECTION                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────────┐  │
│  │  G2          │  │  Capterra    │  │  TrustRadius             │  │
│  │  (primary    │  │  (secondary  │  │  (enterprise buyer       │  │
│  │   anchor)    │  │   coverage)  │  │   audience)              │  │
│  └──────┬───────┘  └──────┬───────┘  └────────────┬─────────────┘  │
│         └─────────────────┴──────────────────────── │               │
│                           ▼                                         │
│              ┌────────────────────────┐                             │
│              │  G2 Buyer Intent API   │  → CRM enrichment signal    │
│              └────────────────────────┘                             │
└─────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                     COLLECTION AUTOMATION                           │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  HubSpot Workflow → trigger review request email             │   │
│  │  (event: deal closed-won, 14-day delay, NPS ≥ 8 filter)      │   │
│  └───────────────────────────┬──────────────────────────────────┘   │
│                              │ personalized review-ask email        │
│                              ▼                                       │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  Testimonial.to                                               │   │
│  │  • Video + text testimonial capture                          │   │
│  │  • Auto-generated highlight reel                             │   │
│  │  • Wall of Love embed widget                                 │   │
│  └──────────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  MONITORING & RESPONSE                               │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  G2 / Capterra email alerts → Slack #reputation channel       │ │
│  │  Assigned owner responds within 48 h (SLA)                    │ │
│  │  Response templates stored in Notion                          │ │
│  └────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    SOCIAL PROOF SYNDICATION                         │
│  Testimonial.to Widget → Website homepage + pricing page           │
│  G2 Badge SVG → Email signatures + sales decks                     │
│  HubSpot CRM → Buyer intent alerts to AE when prospect views G2    │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews (primary) | G2 |
| B2B reviews (secondary) | Capterra, TrustRadius |
| Consumer reviews | N/A |
| Case studies | Testimonial.to (video) |
| Social proof widget | Testimonial.to Wall of Love embed |
| NLP / sentiment | G2 native analytics dashboard |
| CRM / automation | HubSpot (workflow triggers) |
| Monitoring | G2 alerts + Slack |

### Data Flow

1. Deal closes in HubSpot → Workflow waits 14 days → sends personalized review-ask to champion
2. Champion clicks link → lands on G2 / Capterra review form (deep-link) or Testimonial.to capture page
3. New review published → G2 email alert fires → Slack #reputation → owner responds within 48 h
4. Monthly: pull G2 Buyer Intent signals into HubSpot as enrichment (prospect viewed competitors)
5. CS team exports 4-star+ quotes quarterly → Testimonial.to "Wall of Love" auto-refreshes
6. Marketing uses G2 badges + Testimonial.to iframe on website, pricing page, and demo request CTA

### Cost (2026)

| Item | Cost |
|------|------|
| G2 Essentials plan | $300/mo (2026) |
| Capterra (pay-per-click listing boost optional) | $0–150/mo (2026) |
| TrustRadius (free profile) | $0 (2026) |
| Testimonial.to Growth | $50/mo (2026) |
| HubSpot (if already in stack) | $0 incremental |
| **Total** | **$350–500/mo (2026)** |

### Pros

- G2 Buyer Intent is the highest-ROI signal in B2B SaaS — prospects researching you show up in CRM before they fill a form
- Testimonial.to automates the entire video testimonial funnel with zero design work
- Badge widgets convert cold traffic to warm leads on pricing pages
- Low manual effort once HubSpot workflow is set up

### Cons

- G2 minimum contract is often annual; $300+/mo is significant for early-stage
- Response SLA is 48 h — negative reviews can sit visible for two days
- No RU-market coverage (Яндекс.Карты, Flamp, etc.)
- G2 Buyer Intent requires premium tier; base plan lacks it

### Not For

- Companies with <10 customers (too few reviews to matter)
- Russian-only B2B market (G2 has low RU buyer penetration)
- Businesses needing <4 h response SLA

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 7 |
| Cost | 5 |
| Response SLA | 6 |
| Social Proof Leverage | 9 |
| Case-Study Velocity | 7 |
| Compliance | 8 |

---

## Variant 2: E-commerce Shopify UGC

### Description

Purpose-built for DTC brands running on Shopify. UGC (user-generated content) in the form of photo reviews and star ratings is the primary conversion driver — injected directly into product pages, emails, and ad creatives. Yotpo anchors the stack with its Shopify-native integration; Judge.me provides affordable redundancy; Loox specializes in photo/video UGC; Klaviyo automates the post-purchase review ask.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                POST-PURCHASE TRIGGER                                 │
│  Shopify Order Fulfilled event                                       │
│       → Klaviyo flow (delay: 7 days after delivery)                 │
│       → Review request email with product photo + one-click rating  │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────┐
          ▼               ▼               ▼
   ┌─────────────┐ ┌──────────────┐ ┌──────────────┐
   │  Yotpo      │ │  Judge.me    │ │  Loox         │
   │  (star+text │ │  (fallback / │ │  (photo/video │
   │   reviews,  │ │   price-sens │ │   UGC widget) │
   │   Q&A,      │ │   segments)  │ │               │
   │   loyalty)  │ └──────────────┘ └──────────────┘
   └──────┬──────┘
          │
          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                SOCIAL PROOF SYNDICATION                              │
│  Yotpo → Shopify PDP widget (star rating + recent reviews)          │
│  Loox → Photo carousel on homepage + collection pages               │
│  Yotpo Reviews API → Facebook/Instagram ads (dynamic social proof)  │
│  Klaviyo → Abandoned cart emails include best review snippet        │
└─────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                MONITORING & RESPONSE                                 │
│  Yotpo dashboard → 1-click public response                          │
│  Negative review (<3 stars) → Klaviyo internal alert → CS ticket    │
│  Monthly NPS digest → Yotpo Analytics report                        │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | N/A |
| Consumer reviews (primary) | Yotpo |
| Consumer reviews (secondary) | Judge.me, Loox |
| Case studies | N/A |
| Social proof widget | Yotpo widget + Loox photo carousel |
| NLP / sentiment | Yotpo Analytics (built-in) |
| Email automation | Klaviyo |
| Monitoring | Yotpo dashboard alerts |

### Data Flow

1. Order fulfilled in Shopify → Klaviyo flow activates
2. Day 7 post-delivery: review request email sent (Klaviyo → Yotpo deep-link)
3. Customer leaves review → Yotpo publishes after moderation (<24 h)
4. <3-star review → Klaviyo alert → CS team response within 8 h
5. Photo reviews from Loox → auto-added to homepage UGC carousel
6. Yotpo Reviews API feeds Facebook/Instagram dynamic ads (social proof overlay)
7. Quarterly: export best reviews → use in paid ad copy and email headers

### Cost (2026)

| Item | Cost |
|------|------|
| Yotpo Reviews (Growth plan) | $199/mo (2026) |
| Loox (Basic) | $9.99/mo (2026) |
| Judge.me (Awesome plan, optional) | $15/mo (2026) |
| Klaviyo (if existing) | $0 incremental |
| **Total** | **$224–$374/mo (2026)** |

### Pros

- Yotpo ↔ Klaviyo native integration: post-purchase review flow is 30-minute setup
- Loox photo reviews increase conversion 15–25% on PDPs (platform-reported)
- Facebook/Instagram ad social proof overlay reduces CPAs measurably
- Judge.me is near-free backup with unlimited reviews on Awesome plan

### Cons

- Yotpo pricing scales with orders — can become $500+/mo at high GMV
- Limited B2B utility; no LinkedIn or G2-style audience
- Response tooling is basic; no AI-draft response feature on base plan
- Minimal NLP beyond aggregate sentiment

### Not For

- B2B or SaaS companies
- Markets where Shopify penetration is low (Russia — prefer WooCommerce or custom)
- Companies needing case study production automation

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 5 |
| Cost | 6 |
| Response SLA | 7 |
| Social Proof Leverage | 9 |
| Case-Study Velocity | 2 |
| Compliance | 7 |

---

## Variant 3: Multi-Location Local

### Description

Designed for franchise networks, retail chains, clinic groups, and service businesses operating across 5–200+ physical locations. The stack must unify review management across Google Business Profile, Яндекс.Карты, 2ГИС simultaneously — a challenge that generic tools solve poorly. Birdeye is the strongest global aggregator with GBP integration; the Russian layer requires direct API wiring to Яндекс and 2ГИС.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              REVIEW SOURCES (per location)                          │
│  ┌──────────┐ ┌──────────────┐ ┌──────────┐ ┌────────────────────┐ │
│  │  Google  │ │  Яндекс      │ │  2ГИС    │ │  Reviews.io        │ │
│  │  Business│ │  Карты       │ │          │ │  (global collect.) │ │
│  │  Profile │ │              │ │          │ │                    │ │
│  └────┬─────┘ └──────┬───────┘ └────┬─────┘ └────────┬───────────┘ │
│       └──────────────┴──────────────┴─────────────────┘             │
│                                  │                                   │
└──────────────────────────────────┼───────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    UNIFIED MANAGEMENT LAYER                          │
│  ┌───────────────────────────────────────────────────────────────┐  │
│  │  Birdeye                                                       │  │
│  │  • Centralized inbox (all platforms + all locations)          │  │
│  │  • Review request SMS/email automation                        │  │
│  │  • Response templates per location type                       │  │
│  │  • Location-level scoring dashboard                           │  │
│  └───────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
                                   │
                     ┌─────────────┴──────────────┐
                     ▼                             ▼
        ┌────────────────────┐       ┌──────────────────────────┐
        │  Review Response   │       │  Reporting Dashboard     │
        │  Queue (Birdeye)   │       │  (per-location NPS,      │
        │  SLA: <4 h         │       │   avg rating trend,      │
        │  templates + AI    │       │   response rate %)       │
        │  draft suggestions │       └──────────────────────────┘
        └────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | N/A |
| Consumer reviews (global) | Birdeye (aggregates GBP, Facebook, Yelp) |
| Consumer reviews (Russia) | Яндекс.Карты API, 2ГИС API (direct) |
| Case studies | N/A |
| Social proof widget | Birdeye widget (location-specific embeds) |
| NLP / sentiment | Birdeye Insights (built-in AI summarization) |
| Review collection | Birdeye SMS/email campaigns |
| Monitoring | Birdeye unified inbox + Slack alerts |

### Data Flow

1. Staff triggers review request via Birdeye (POS integration or manual) immediately after service
2. Customer receives SMS link → one-tap GBP review (preferred) or Яндекс/2ГИС deep-link
3. Review published → Birdeye unified inbox → assigned to location manager
4. Manager responds using Birdeye template + AI draft within 4 h SLA
5. Яндекс.Карты and 2ГИС reviews pulled via API every 15 min → displayed in same inbox
6. Weekly: Birdeye generates per-location performance report → sent to HQ dashboard
7. Locations below threshold (avg < 4.2) flagged for intervention workflow

### Cost (2026)

| Item | Cost |
|------|------|
| Birdeye (per location, Starter) | $299/location/mo (2026) — discounts for 10+ locations |
| Reviews.io (optional global collect.) | $89/mo (2026) |
| 2ГИС API access | Бесплатно для ответов; ₽0 (2026) |
| Яндекс.Бизнес (verified listing) | Бесплатно (базовый) (2026) |
| **Total (5 locations)** | **~$1,500–1,800/mo (2026)** |

### Pros

- Birdeye unified inbox eliminates platform-hopping for multi-location teams
- SMS review requests get 3–5× higher response rates than email
- Per-location scoring drives accountability for franchise managers
- Яндекс and 2ГИС coverage critical for Russian market

### Cons

- Birdeye per-location pricing is expensive at scale (50+ locations → negotiate enterprise)
- Яндекс.Карты API read access is rate-limited; large chains need official API partner status
- No native case-study production tooling
- Setup requires location data migration (typically 8–20 h for large networks)

### Not For

- Single-location businesses (Variant 7 Podium is cheaper)
- Pure online/digital businesses with no physical address
- Ultra-budget setups

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 9 |
| Cost | 4 |
| Response SLA | 8 |
| Social Proof Leverage | 6 |
| Case-Study Velocity | 2 |
| Compliance | 7 |

---

## Variant 4: Enterprise Reputation

### Description

Fortune 500 and large enterprise reputation management stack. Priorities shift from "collect reviews" to "understand brand perception at scale across 100+ sources, respond with governance controls, and feed insights into product and CX strategy." Reputation.com anchors the platform layer; Bazaarvoice handles syndication of product reviews across retailer networks; Sprout Social closes the social listening loop.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────┐
│                    LISTENING LAYER (100+ sources)                    │
│  Reputation.com ingests: GBP, Facebook, Yelp, TripAdvisor,          │
│  industry-specific sites, app stores, social mentions               │
│  Bazaarvoice: product reviews syndicated from/to retailer network   │
│  PowerReviews: brand.com + in-store QR review collection            │
│  Sprout Social: Twitter/X, Instagram, LinkedIn, TikTok mentions     │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│                  TRIAGE & GOVERNANCE                                  │
│  Reputation.com AI triage → routes by severity + category           │
│  Approval workflow: drafted response → manager review → publish      │
│  Escalation rules: <2-star + brand keyword → VP CX notified         │
│  SLA dashboard: <1 h target, breach alerts                          │
└────────────────────────────────┬─────────────────────────────────────┘
                                 │
                                 ▼
┌──────────────────────────────────────────────────────────────────────┐
│                  INSIGHTS & REPORTING                                 │
│  Reputation Score™ (Reputation.com proprietary composite)           │
│  NPS trends by product line / geography / channel                   │
│  Competitive benchmarking (vs. named competitors on same platforms) │
│  Bazaarvoice Insights: review-to-conversion correlation by SKU      │
│  Executive monthly PDF report (auto-generated)                      │
└──────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | Reputation.com (aggregator) |
| Consumer reviews | Reputation.com + Bazaarvoice + PowerReviews |
| Case studies | Sprout Social advocacy module |
| Social proof widget | Bazaarvoice rating widget (retailer syndication) |
| NLP / sentiment | Reputation.com AI + Sprout Social Listening AI |
| Social monitoring | Sprout Social (5 networks) |
| Governance | Reputation.com approval workflows |

### Data Flow

1. All review sources stream into Reputation.com via native connectors (15-min polling)
2. AI triage scores severity + assigns category → routes to correct team queue
3. Agent drafts response using Reputation.com template + AI assist
4. Response optionally routed through manager approval (configurable by brand/platform)
5. Published response logged with timestamp → SLA compliance tracked
6. Bazaarvoice syndicates product reviews to/from major retailer product pages
7. Weekly: Reputation Score report sent to brand leadership
8. Monthly: competitive benchmark report pulled from Reputation.com

### Cost (2026)

| Item | Cost |
|------|------|
| Reputation.com Enterprise | $2,000–4,000/mo (2026) (negotiated annual) |
| Bazaarvoice Connections | $800–1,500/mo (2026) |
| PowerReviews | $500–1,000/mo (2026) |
| Sprout Social Advanced | $399/user/mo (2026) |
| **Total** | **$4,000–8,000/mo (2026)** |

### Pros

- Most comprehensive coverage of any stack in this list
- Governance workflows required for regulated industries and large teams
- Reputation Score is a recognized board-level KPI
- Bazaarvoice retailer syndication has no equivalent in other stacks

### Cons

- Extremely expensive; requires enterprise procurement cycle (3–6 months)
- Overkill for any company under $50M ARR or 200 employees
- Customization requires professional services (onboarding $10K–$50K)
- Slow to respond to Russian-market-specific platforms (limited Яндекс support)

### Not For

- SMBs, startups, or any company with <100 locations or <$10M ARR
- Budget-constrained teams
- Fast-moving organizations needing rapid tool iteration

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 10 |
| Cost | 1 |
| Response SLA | 9 |
| Social Proof Leverage | 8 |
| Case-Study Velocity | 5 |
| Compliance | 10 |

---

## Variant 5: 🇷🇺 Consumer Ops (Russian Market)

### Description

Optimized for Russian consumer brands that must operate within the domestic platform ecosystem. Key constraint: Яндекс.Карты and 2ГИС are the dominant local discovery channels; Flamp is the largest standalone review aggregator in Russia; Otzovik is read-only (brands cannot officially respond, only monitor). Flocktory covers the widget/loyalty layer with deep Russian payment and e-commerce integrations. All data processing must comply with ФЗ-152 (personal data localization) and review solicitation messaging must include ФЗ-38 маркировка if incentivized.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              РОССИЙСКИЕ ПЛАТФОРМЫ ОТЗЫВОВ                           │
│  ┌─────────────────┐ ┌──────────────┐ ┌──────────┐ ┌────────────┐  │
│  │  Яндекс.Карты   │ │  2ГИС        │ │  Flamp   │ │  Otzovik   │  │
│  │  (respond via   │ │  (respond    │ │  (respond│ │  (monitor  │  │
│  │  Я.Бизнес)      │ │  via 2ГИС    │ │  via     │ │  only —    │  │
│  │                 │ │  Кабинет)    │ │  API)    │ │  read-only │  │
│  └────────┬────────┘ └──────┬───────┘ └────┬─────┘ └────┬───────┘  │
└───────────┼─────────────────┼──────────────┼─────────────┼──────────┘
            └─────────────────┴──────────────┴─────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  АГРЕГАЦИЯ И МОНИТОРИНГ                             │
│  n8n self-hosted (или Make) — polling Яндекс + 2ГИС API каждые 30м  │
│  Flamp Webhook → n8n → Telegram бот уведомления команде             │
│  Otzovik RSS-монитор → новые упоминания бренда                      │
│  Все отзывы → Notion database (датa, платформа, оценка, статус)     │
└─────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  ОТВЕТЫ И КОЛЛЕКЦИЯ                                 │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │  Flocktory                                                     │ │
│  │  • Post-purchase review widget (нативный для RU e-comm)        │ │
│  │  • Triggered email/SMS сбор отзывов через eSputnik / Unisender │ │
│  │  • Интеграция с Wildberries, Ozon (маркетплейс-отзывы)         │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                     │
│  Ответы: менеджер отвечает из Я.Бизнес + 2ГИС Кабинет + Flamp     │
│  Шаблоны ответов в Notion → копипаст                               │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B отзывы | Flamp (ограниченно) |
| Consumer отзывы | Яндекс.Карты + 2ГИС + Flamp + Otzovik (мониторинг) |
| Case studies | N/A |
| Social proof widget | Flocktory widget |
| NLP / sentiment | Ручной анализ + опционально Yandex DataSphere |
| Маркетплейсы | Wildberries / Ozon отзывы через Flocktory |
| Мониторинг | n8n polling + Telegram уведомления |
| Automation | n8n (self-hosted) или Make |

### Data Flow

1. Покупатель завершает заказ → Flocktory триггер → email/SMS с просьбой оставить отзыв (задержка 5–7 дней после доставки)
2. **ФЗ-38 маркировка:** если за отзыв предлагается скидка/бонус — письмо содержит обязательную пометку «Реклама» + ОГРН рекламодателя
3. Новый отзыв на Яндекс.Картах → Я.Бизнес уведомление → менеджер отвечает в течение 4 ч
4. 2ГИС новый отзыв → уведомление в 2ГИС Кабинет → ответ шаблоном из Notion
5. Flamp: webhook → n8n → Telegram бот → менеджер выбирает шаблон ответа → публикует
6. Otzovik: n8n парсит RSS-ленту раз в час → выводит новые упоминания в Telegram (без возможности официального ответа)
7. Еженедельно: экспорт всех оценок в Google Sheets → визуализация тренда рейтинга

### Cost (2026)

| Статья | Стоимость |
|--------|-----------|
| Яндекс.Бизнес (базовый) | ₽0 / мес (2026) |
| 2ГИС Кабинет (базовый) | ₽0 / мес (2026) |
| Flamp Pro (ответы + аналитика) | ₽4,900 / мес (2026) |
| Flocktory (минимальный пакет) | ₽8,000 / мес (2026) |
| n8n self-hosted (VPS ₽500/мес) | ₽500 / мес (2026) |
| eSputnik / Unisender рассылка | ₽1,500 / мес (2026) |
| **Итого** | **₽15,000–20,000 / мес (2026)** |

### Pros

- Полное покрытие топовых российских отзывных платформ
- Flocktory — нативный для российского e-commerce, поддерживает WB и Ozon
- n8n self-hosted → все данные на российских серверах (ФЗ-152 compliance)
- Минимальная зависимость от иностранных SaaS

### Cons

- Otzovik остаётся «чёрным ящиком» — ответить официально невозможно
- Отсутствие глобальных платформ (G2, Trustpilot)
- Ручная работа с шаблонами ответов (нет AI-драфтинга на русском)
- Flocktory требует 2–4 недели интеграции

### Not For

- Компании с глобальной аудиторией
- B2B SaaS без физических точек
- Бюджеты менее ₽10K/мес

### Compliance Notes

- **ФЗ-152:** все персональные данные (email, телефон) обрабатываются на российских серверах (n8n self-hosted + eSputnik RU)
- **ФЗ-38:** любое сообщение с вознаграждением за отзыв = реклама → обязательная маркировка «Реклама», ОГРН, ФИО/название рекламодателя

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 8 (для RU рынка) |
| Cost | 7 |
| Response SLA | 7 |
| Social Proof Leverage | 6 |
| Case-Study Velocity | 2 |
| Compliance | 9 |

---

## Variant 6: Startup Ultra-Budget

### Description

Zero-subscription reputation stack for pre-revenue or seed-stage startups. Relies entirely on free tiers and manual processes. The goal is to establish a review presence and start collecting testimonials before committing to paid tools. Proven Source (formerly Proof) provides the social proof notification widget on a free tier; Testimonial.to free plan handles video testimonial capture.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                   FREE REVIEW PLATFORMS                             │
│  ┌─────────────────────┐    ┌────────────────────────────────────┐  │
│  │  Google Business    │    │  Trustpilot (Free — invite only,  │  │
│  │  Profile (free)     │    │  up to 100 reviews/yr)             │  │
│  └──────────┬──────────┘    └────────────────┬───────────────────┘  │
└─────────────┼───────────────────────────────┼───────────────────────┘
              └───────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│               MANUAL COLLECTION WORKFLOW                            │
│  Founder sends personal email post-onboarding / post-purchase       │
│  Template: "2 sentences + GBP link + Trustpilot link"              │
│  Testimonial.to free page → video/text testimonials                 │
│  ProvenSource free widget → "X people signed up this week" notifs  │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│                MANUAL MONITORING                                    │
│  Google Alerts ("brand name" + "review") → email digest            │
│  GBP email notifications → founder responds personally             │
│  Trustpilot free dashboard → manual check 2×/week                  │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | Trustpilot (free, limited) |
| Consumer reviews | Google Business Profile (free) |
| Case studies | Testimonial.to (free, 1 space) |
| Social proof widget | ProvenSource (free tier) |
| NLP / sentiment | Manual |
| Monitoring | Google Alerts + email notifications |
| Automation | None (manual founder workflow) |

### Data Flow

1. New customer onboards / purchases → founder manually sends 2-sentence review request email within 48 h
2. Customer clicks GBP or Trustpilot link → leaves review
3. GBP sends email notification → founder responds personally within 24 h
4. Best written reviews copy-pasted to Testimonial.to page
5. Testimonial.to iframe embedded on website homepage
6. ProvenSource widget shows recent signups/purchases → increases conversion on landing page
7. Monthly: founder exports review data to Google Sheets for tracking

### Cost (2026)

| Item | Cost |
|------|------|
| Google Business Profile | $0 (2026) |
| Trustpilot Free | $0 (2026) |
| Testimonial.to Free | $0 (2026) |
| ProvenSource Free | $0 (2026) |
| Google Alerts | $0 (2026) |
| **Total** | **$0/mo (2026)** |

### Pros

- Zero cost — appropriate for pre-revenue
- Founder-personal responses build authentic brand voice
- GBP reviews have direct impact on local SEO
- Testimonial.to free tier is genuinely functional

### Cons

- 100% manual — does not scale beyond ~20 customers/month
- No aggregation: platforms must be checked individually
- Trustpilot free plan severely restricts review collection (invite-only)
- No response SLA enforcement
- No RU-market coverage

### Not For

- Companies with >30 new customers/month (manual effort becomes unsustainable)
- Businesses needing formal SLA / response governance
- Multi-location or marketplace sellers

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 3 |
| Cost | 10 |
| Response SLA | 4 |
| Social Proof Leverage | 5 |
| Case-Study Velocity | 4 |
| Compliance | 6 |

---

## Variant 7: Podium SMB All-in-One

### Description

Podium is an all-in-one messaging + reviews platform purpose-built for US/Canada SMBs in local services (auto dealers, dental, HVAC, legal, restaurants). Its killer feature is SMS-first review collection: Podium texts customers 30 minutes after service completion and gets 3–5× higher review rates than email. The platform combines reviews, webchat, payments, and team messaging in one monthly fee.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              SERVICE COMPLETION TRIGGER                             │
│  POS / booking system integration (or manual trigger by staff)      │
│       → Podium sends automated SMS to customer                      │
│       → "How was your experience? Leave us a quick review: [link]" │
│       → Smart routing: GBP link preferred, Facebook as fallback    │
└─────────────────────────────┬───────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              UNIFIED PODIUM INBOX                                   │
│  All reviews (GBP + Facebook) + webchat + SMS → single inbox       │
│  Mobile app for staff response on-the-go                           │
│  AI-drafted response suggestions (Podium AI, included)             │
│  Response goal: <30 minutes (Podium default SLA alert)             │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              REPORTING                                              │
│  Average star rating trend (GBP + Facebook)                        │
│  Review velocity report (reviews per week)                         │
│  Response rate % + avg response time                               │
│  Competitor comparison (optional add-on)                           │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | N/A |
| Consumer reviews | Google Business Profile + Facebook Reviews (via Podium) |
| Case studies | N/A |
| Social proof widget | Podium Reviews widget (embedable) |
| NLP / sentiment | Podium AI (basic sentiment tagging) |
| Collection | Podium SMS automation |
| Monitoring | Podium unified inbox |

### Data Flow

1. Staff marks job complete in POS/booking system → Podium webhook fires
2. SMS sent to customer 20–45 min post-service with review link (GBP preferred)
3. Customer leaves GBP review → Podium ingests within 5 min
4. Notification to staff app → AI-draft response shown → agent edits + sends
5. Negative review → escalation flag → manager review within 30 min
6. Weekly: Podium sends email digest with star rating + review count to owner
7. Podium Reviews widget on website auto-updates with latest reviews

### Cost (2026)

| Item | Cost |
|------|------|
| Podium Core (reviews + messaging) | $299/mo (2026) |
| Additional locations | $100/location/mo (2026) |
| **Total (1 location)** | **$299/mo (2026)** |

### Pros

- SMS review collection: highest collection rate of any channel (~25–30% response)
- Single app for reviews + customer messaging + payments — reduces tool sprawl
- Podium AI drafts responses — no separate AI subscription needed
- 30-minute SLA target is enforced by app notification pressure

### Cons

- US/Canada/Australia primary market — no Яндекс/2ГИС support
- $299/mo is high relative to feature set for very small businesses
- Limited B2B or case-study capability
- Weak analytics compared to enterprise platforms

### Not For

- Russian or Eastern European markets
- B2B SaaS or enterprise customers
- Businesses needing multi-platform review aggregation beyond GBP + Facebook

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 4 |
| Cost | 5 |
| Response SLA | 9 |
| Social Proof Leverage | 6 |
| Case-Study Velocity | 1 |
| Compliance | 7 |

---

## Variant 8: Case-Study-First B2B

### Description

For consulting firms, agencies, and professional services companies where a single published case study generates more pipeline than 50 star-rating reviews. The stack automates the journey from "customer win" to "published case study + testimonial video" in under 5 business days. Claude 4.6 drafts the case study from a structured intake form; Vocal Video captures the video testimonial; SenjaIO syndicates across the website; HubSpot stores the asset for sales enablement.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                  WIN DETECTION                                      │
│  HubSpot deal stage → "Closed Won" → triggers workflow             │
│       Day 1: CS sends Typeform intake (results, metrics, story)    │
│       Day 3: Vocal Video link sent for 3-minute video testimonial  │
└─────────────────────────────┬───────────────────────────────────────┘
                              │ Typeform response (JSON)
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  AI DRAFT LAYER                                     │
│  n8n webhook receives Typeform data                                 │
│  Calls Claude Sonnet 4.6 API with structured prompt:               │
│    • Context: client industry, pain point, solution, results        │
│    • Output: 800-word case study (problem / approach / results)    │
│    • Output: 3 pull-quote candidates                               │
│  Draft stored in Notion "Case Study Pipeline" database             │
└─────────────────────────────┬───────────────────────────────────────┘
                              │ human review + edit (30–60 min)
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│                  PUBLISH & SYNDICATE                                │
│  ┌────────────────┐  ┌─────────────────┐  ┌────────────────────┐   │
│  │  Notion        │  │  SenjaIO        │  │  HubSpot           │   │
│  │  (internal +   │  │  (website wall  │  │  (sales asset,     │   │
│  │  public page   │  │   of love /     │  │  CRM attachment    │   │
│  │  if desired)   │  │   testimonials) │  │  on company rec.)  │   │
│  └────────────────┘  └─────────────────┘  └────────────────────┘   │
│                                                                     │
│  Vocal Video → auto-edited highlight clip → LinkedIn post          │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | SenjaIO (testimonials) |
| Consumer reviews | N/A |
| Case studies | Claude Sonnet 4.6 (draft) + Notion (store/publish) |
| Video testimonials | Vocal Video |
| Social proof widget | SenjaIO embed widget |
| NLP | Claude Sonnet 4.6 (summarization + pull-quote extraction) |
| CRM | HubSpot (sales asset management) |
| Automation | n8n (Typeform → Claude → Notion) |

### Data Flow

1. Deal closes → HubSpot workflow triggers → CS sends Typeform intake link to client champion
2. Client fills Typeform (metrics, before/after story, team quotes) — typically Day 1–3
3. Typeform webhook → n8n → Claude Sonnet 4.6 generates 800-word case study draft + 3 quotes
4. Draft saved to Notion "Case Study Pipeline" → assigned to content editor
5. Editor reviews + minor edits (30–60 min) → approves in Notion
6. Vocal Video link sent to champion for 3-minute async video testimonial (Day 3–5)
7. SenjaIO ingests approved text quotes + Vocal Video clip → syndicates to website widget
8. HubSpot attaches final case study PDF to company record → AEs can share in outreach
9. Vocal Video highlight clip exported → LinkedIn post drafted + published

### Cost (2026)

| Item | Cost |
|------|------|
| Notion Plus (team) | $16/user/mo (2026) |
| Claude Sonnet 4.6 API (~50 case studies/mo) | ~$15/mo (2026) |
| Vocal Video (Starter) | $59/mo (2026) |
| SenjaIO (Growth) | $49/mo (2026) |
| n8n Cloud (Starter) | $24/mo (2026) |
| HubSpot (if existing) | $0 incremental |
| **Total** | **~$163–200/mo (2026)** |

### Pros

- Fastest path from customer win to published case study (5 business days)
- Claude 4.6 draft cuts content production time by 70% compared to manual
- SenjaIO + Vocal Video creates genuinely compelling sales assets
- Low cost relative to the pipeline value of a single strong case study

### Cons

- Requires customer willingness to participate (champion engagement critical)
- No star-rating platform management (GBP, Trustpilot, etc.)
- Not useful for high-volume consumer businesses
- Claude API drafts are good, not perfect — human edit still required

### Not For

- E-commerce or consumer brands
- Businesses with <5 customer wins per month
- Companies where customers refuse to be publicly referenced

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 3 |
| Cost | 8 |
| Response SLA | 2 |
| Social Proof Leverage | 9 |
| Case-Study Velocity | 10 |
| Compliance | 7 |

---

## Variant 9: Healthcare / Legal (High-Regulation)

### Description

Reputation management in healthcare and legal is governed by strict sector-specific regulations: HIPAA (US), ФЗ-323 (RU healthcare), bar association rules (legal), and consumer protection law on testimonial accuracy. This stack uses only compliant, sector-vetted platforms and enforces a response workflow that prevents inadvertent PHI (protected health information) disclosure in public replies. Platforms: Healthgrades and WebMD (healthcare), Zocdoc (appointment-context reviews), Avvo (legal).

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              SECTOR-SPECIFIC REVIEW PLATFORMS                       │
│  Healthcare:                                                        │
│  ┌────────────────┐ ┌──────────────┐ ┌──────────────────────────┐  │
│  │  Healthgrades  │ │  WebMD Doctor│ │  Zocdoc (appointment     │  │
│  │  (claim +      │ │  Profile     │ │   survey → publish)      │  │
│  │  respond)      │ │              │ │                          │  │
│  └────────────────┘ └──────────────┘ └──────────────────────────┘  │
│  Legal:                                                             │
│  ┌────────────────┐ ┌──────────────────────────────────────────┐   │
│  │  Avvo          │ │  Google Business Profile (general)       │   │
│  │  (attorney     │ │                                          │   │
│  │   rating)      │ │                                          │   │
│  └────────────────┘ └──────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│              COMPLIANCE-FIRST RESPONSE WORKFLOW                     │
│  RULE 1: Never confirm patient/client identity in public reply     │
│  RULE 2: Never discuss treatment, diagnosis, or case details       │
│  RULE 3: Invite offline resolution only ("Call our office at...")  │
│  RULE 4: All responses reviewed by compliance officer before pub.  │
│                                                                     │
│  Tool: Birdeye or Reputation.com with approval workflow enabled    │
│  Template library: pre-approved HIPAA-safe responses               │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│              COMPLIANT REVIEW COLLECTION                            │
│  Post-appointment: survey via Zocdoc or practice-owned survey      │
│  (NPS-style, not testimonial-style — avoids HIPAA disclosure risk) │
│  Opt-in: patient explicitly chooses to publish to platform         │
│  Written consent obtained where state law requires                 │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| Healthcare reviews | Healthgrades, WebMD Doctor Profile, Zocdoc |
| Legal reviews | Avvo |
| General reviews | Google Business Profile |
| Case studies | Anonymized outcome summaries only (compliance review) |
| Social proof widget | Birdeye Healthcare widget (HIPAA BAA available) |
| NLP / sentiment | Birdeye (HIPAA compliant) |
| Compliance workflow | Approval layer in Birdeye/Reputation.com |
| Monitoring | Birdeye + Google Alerts |

### Data Flow

1. Post-appointment: automated survey sent via Zocdoc or practice management system
2. Patient opts-in to publish review → selects platform (Healthgrades, Zocdoc, GBP)
3. New review detected → compliance officer queue (before any response drafted)
4. Compliance officer reviews response template → approves → publishes
5. Response never confirms patient identity, diagnosis, or treatment (HIPAA safe harbor)
6. Negative reviews (<3 star): practice manager calls patient offline within 24 h
7. Monthly: star rating aggregate reported to practice leadership
8. Annual: legal compliance audit of all published responses

### Cost (2026)

| Item | Cost |
|------|------|
| Birdeye Healthcare (HIPAA BAA) | $500–800/mo (2026) |
| Healthgrades Provider profile (claimed) | $0 (2026) |
| WebMD Doctor (claimed) | $0 (2026) |
| Zocdoc Practitioner plan | $300/provider/mo (2026) |
| Avvo (legal — claimed profile) | $0–250/mo (2026) |
| **Total (small practice)** | **$800–1,500/mo (2026)** |

### Pros

- Sector-vetted platforms are where patients/clients actually search
- Birdeye HIPAA BAA provides compliance cover for the aggregation layer
- Approval workflow prevents accidental PHI disclosure
- Zocdoc reviews are high-trust (appointment-verified)

### Cons

- Expensive per-provider (Zocdoc) pricing model
- Compliance overhead adds 24–72 h to response SLA
- Limited marketing use of reviews (can't quote patients without consent)
- Avvo has faced criticism over algorithm transparency (attorney community)

### Not For

- Non-regulated industries
- B2B SaaS or e-commerce
- Teams without a compliance officer or legal review capacity

### Compliance Notes

- **HIPAA (US):** Birdeye signs BAA; response templates pre-cleared; no PHI in public text
- **Bar Rules (Legal):** no fabricated testimonials; state bar rules on attorney advertising vary — check jurisdiction
- **ФЗ-323 (RU Healthcare):** patient data processing requires explicit written consent; rating systems for medical providers regulated

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 6 |
| Cost | 3 |
| Response SLA | 5 |
| Social Proof Leverage | 4 |
| Case-Study Velocity | 2 |
| Compliance | 10 |

---

## Variant 10: AI Sentiment + Response Automation

### Description

A hybrid stack where AI handles first-pass triage, sentiment scoring, and draft response generation — reducing human response time from hours to minutes at volume. Claude Haiku handles the low-cost, high-volume classification; Reputation.com provides the platform layer; a custom ML triage layer (Python + Supabase) routes reviews by sentiment severity and category. Best for businesses receiving 500+ reviews/month across multiple platforms.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              REVIEW INGESTION (all platforms)                       │
│  Reputation.com API → all review sources streamed in real-time     │
│  Яндекс.Карты + 2ГИС polling (every 15 min via n8n)               │
└─────────────────────────────┬───────────────────────────────────────┘
                              │ raw review JSON
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              AI TRIAGE LAYER                                        │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Claude Haiku API call per review:                           │   │
│  │    Input: review text + star rating + platform              │   │
│  │    Output JSON:                                             │   │
│  │      sentiment: positive | neutral | negative | crisis      │   │
│  │      category: product | delivery | service | pricing | UX  │   │
│  │      urgency: 1-5                                           │   │
│  │      draft_response: string (200 chars max)                 │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  Routing rules (Python):                                           │
│    urgency >= 4 → human queue (Slack DM to manager, <15 min SLA)  │
│    urgency 2-3 → human review queue (2 h SLA)                     │
│    urgency 1 + positive → auto-publish AI draft (if confidence>90%)│
└─────────────────────────────┬───────────────────────────────────────┘
                              │ routed response or auto-publish
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              RESPONSE LAYER                                         │
│  Human queue: Reputation.com inbox with AI draft pre-loaded        │
│  Auto-publish: Reputation.com API publishes directly               │
│  All responses logged: Supabase (review_id, response, confidence,  │
│   ai_draft_used, edit_distance, human_edited, published_at)        │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              ANALYTICS FEEDBACK LOOP                                │
│  Weekly: analyze edit_distance between AI draft and final response │
│  Retrain prompt / few-shot examples based on most-edited reviews   │
│  Dashboard: % auto-published, avg confidence, human edit rate      │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | Reputation.com |
| Consumer reviews | Reputation.com + Яндекс.Карты + 2ГИС (n8n polling) |
| Case studies | N/A |
| Social proof widget | Reputation.com widget |
| NLP / sentiment | Claude Haiku API (primary) + custom Python routing |
| Platform management | Reputation.com |
| Data store | Supabase (review + response audit log) |
| Automation | n8n (ingestion) + Python service (routing) |

### Data Flow

1. Review published on any platform → ingested to Reputation.com or n8n poller
2. Forwarded to Python service → Claude Haiku call (avg latency: 800ms, cost ~$0.0003/review)
3. Triage output stored in Supabase → routing decision applied
4. Crisis/high-urgency → Slack DM to manager → human responds using AI draft in <15 min
5. Low-urgency positive → AI draft auto-published if confidence ≥ 90%
6. Weekly feedback: edit distance analysis → prompt refinement
7. Monthly: auto-publish rate target 40–60%; human edit rate target <30% for routine reviews

### Cost (2026)

| Item | Cost |
|------|------|
| Reputation.com (mid-tier) | $1,200/mo (2026) |
| Claude Haiku API (500 reviews/mo) | ~$15/mo (2026) |
| Supabase Pro | $25/mo (2026) |
| n8n Cloud (Starter) | $24/mo (2026) |
| Python service hosting (Fly.io) | $20/mo (2026) |
| **Total** | **~$1,284/mo (2026)** |

### Pros

- Sub-15-minute response SLA for high-urgency reviews (fastest in this list)
- AI auto-publish for routine positives reduces team workload by 40–60%
- Full audit log enables compliance and quality review
- Feedback loop continuously improves AI draft quality
- Claude Haiku is the cheapest high-quality model for classification at scale (~$0.0003/call)

### Cons

- Requires Python developer to build and maintain routing service
- Auto-published AI responses carry brand risk if confidence threshold miscalibrated
- Reputation.com base cost is high regardless of AI layer
- Not suitable for healthcare/legal (auto-publish compliance risk)

### Not For

- Regulated industries (healthcare, legal, finance) — auto-publish is a compliance risk
- Companies with <100 reviews/month (cost/complexity not justified)
- Teams without engineering capacity to maintain the Python routing service

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 8 |
| Cost | 3 |
| Response SLA | 10 |
| Social Proof Leverage | 6 |
| Case-Study Velocity | 2 |
| Compliance | 6 |

---

## Variant 11: Multi-Geo Consumer Reviews

### Description

Designed for CPG brands, global retailers, or marketplaces operating simultaneously in Western Europe, North America, and CIS. The challenge is maintaining consistent brand voice and response SLA across Trustpilot (DE/UK/US), Bazaarvoice (retailer syndication), Flamp (CIS), Yotpo (North America / e-commerce), and Feefo (UK). No single platform covers all regions natively — an aggregation layer (typically Reputation.com or custom n8n) is required.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              REGIONAL REVIEW PLATFORMS                              │
│  ┌───────────────┐ ┌───────────────┐ ┌──────────────────────────┐  │
│  │  Trustpilot   │ │  Feefo (UK)   │ │  Bazaarvoice             │  │
│  │  (EU/US/INTL) │ │               │ │  (retailer syndication)  │  │
│  └───────┬───────┘ └───────┬───────┘ └────────────┬─────────────┘  │
│          │                 │                       │                │
│  ┌───────┴───────┐ ┌───────┴───────┐               │               │
│  │  Yotpo        │ │  Flamp (CIS)  │               │               │
│  │  (NA e-comm)  │ │               │               │               │
│  └───────┬───────┘ └───────┬───────┘               │               │
└──────────┼─────────────────┼───────────────────────┼───────────────┘
           └─────────────────┴───────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│              AGGREGATION LAYER                                      │
│  Reputation.com (Trustpilot, Bazaarvoice, Yotpo native connectors) │
│  n8n poller: Flamp API + Feefo webhook → unified Notion database    │
│  Regional queues: EU team / NA team / CIS team (separate Slack ch.) │
└─────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│              RESPONSE & SYNDICATION                                 │
│  Trustpilot + Feefo: responses via platform native tools           │
│  Bazaarvoice: syndicated to 1,200+ retailer product pages          │
│  Yotpo: embeds on brand.com PDPs + Facebook/Instagram ads          │
│  Flamp: CIS team responds in Russian via Flamp portal              │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | N/A |
| Consumer reviews (Global) | Trustpilot, Feefo, Yotpo |
| Consumer reviews (CIS) | Flamp |
| Retailer syndication | Bazaarvoice |
| Case studies | N/A |
| Social proof widget | Yotpo (NA) + Trustpilot TrustBox (EU) |
| NLP / sentiment | Reputation.com AI |
| Aggregation | Reputation.com + n8n |
| Monitoring | Reputation.com unified inbox |

### Data Flow

1. Reviews published on all 5 platforms → aggregated via Reputation.com + n8n
2. Routed to regional teams (EU/NA/CIS) based on platform origin
3. Responses drafted in regional language → published via platform tools
4. Bazaarvoice syndicates star ratings and review text to all retailer partners
5. Yotpo embeds on brand.com → also feeds Facebook/Instagram dynamic ads
6. Monthly: Reputation.com generates cross-region benchmark report
7. Quarterly: identify top-performing reviews → translate for cross-region syndication

### Cost (2026)

| Item | Cost |
|------|------|
| Reputation.com (multi-region) | $1,500/mo (2026) |
| Trustpilot Business (Standard) | $250/mo (2026) |
| Feefo (SME plan) | $150/mo (2026) |
| Yotpo Reviews (Growth) | $199/mo (2026) |
| Flamp Pro | ₽4,900/mo (~$55) (2026) |
| Bazaarvoice Connections | $400/mo (2026) |
| n8n Cloud (Growth) | $50/mo (2026) |
| **Total** | **~$2,604/mo (2026)** |

### Pros

- True multi-geo coverage: EU + NA + CIS in one architecture
- Bazaarvoice retailer syndication unique advantage for CPG/retail
- Regional teams respond in native language — maintains brand voice
- Trustpilot + Feefo scores carry significant weight in EU purchasing decisions

### Cons

- High total cost — justified only at $10M+ GMV
- CIS layer (Flamp) has no full API; some manual portal work remains
- 5 platforms × 3 regions = significant coordination overhead without AI triage
- Яндекс.Карты/2ГИС not included; needs Variant 5 stack added for full RU coverage

### Compliance Notes

- **GDPR (EU):** Trustpilot and Feefo are GDPR-compliant; data processor agreements required
- **ФЗ-38 (RU):** incentivized review requests in CIS must carry маркировка «Реклама»

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 9 |
| Cost | 2 |
| Response SLA | 7 |
| Social Proof Leverage | 8 |
| Case-Study Velocity | 2 |
| Compliance | 8 |

---

## Variant 12: Product-Led SaaS Social Proof

### Description

For PLG (product-led growth) SaaS companies where the primary trust signal is community momentum and peer adoption — not formal reviews. The proof stack is Product Hunt launch performance, G2 crowd review velocity, a community forum (Supabase-style Discord/GitHub Discussions), and Twitter/X social mentions. The widget layer (SenjaIO + Testimonial.to) closes the loop by converting community praise into structured embeds on the pricing page and onboarding flows.

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│              SOCIAL PROOF SOURCES                                   │
│  ┌──────────────────┐ ┌───────────────┐ ┌───────────────────────┐  │
│  │  Product Hunt    │ │  G2 (crowd    │ │  Twitter/X mentions   │  │
│  │  (launch reviews │ │   reviews     │ │  (brand + feature     │  │
│  │  + upvotes)      │ │   + badges)   │ │  keyword search)      │  │
│  └──────┬───────────┘ └───────┬───────┘ └────────────┬──────────┘  │
│         │                     │                      │              │
│  ┌──────┴───────────────────────────────────────────┘              │
│  │  Community Platform (Discord / GitHub Discussions)              │
│  │  → positive testimonial posts tracked manually                  │
│  └──────────────────────────────────────────────────────────────────┘
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              CURATION & SYNDICATION                                 │
│  Twitter/X Embed tool → curate top tweets → SenjaIO import        │
│  G2 reviews (4–5 star) → SenjaIO auto-import via G2 integration   │
│  Community quotes → Testimonial.to manual add                      │
│  Product Hunt review snippets → SenjaIO                           │
│                                                                     │
│  SenjaIO → Wall of Love widget on:                                 │
│    • Pricing page (highest-conversion placement)                   │
│    • Onboarding email sequence (social proof at activation point)  │
│    • Demo request page                                             │
└─────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────┐
│              MONITORING                                             │
│  Twitter/X: Brand24 free tier or Mention.com → Slack alerts        │
│  G2: email alerts → respond within 48 h                            │
│  Product Hunt: direct notification → founder responds personally   │
└─────────────────────────────────────────────────────────────────────┘
```

### Stack

| Layer | Tool |
|-------|------|
| B2B reviews | G2 (free profile) |
| Consumer / community | Product Hunt, Twitter/X, GitHub Discussions |
| Case studies | Community highlights (Testimonial.to) |
| Social proof widget | SenjaIO (primary) + Testimonial.to |
| NLP / sentiment | Manual curation + Brand24 alerts |
| Monitoring | Brand24 free / Mention.com + G2 alerts |
| CRM | HubSpot (optional) |

### Data Flow

1. User posts positive tweet/thread → Brand24 alert → founder responds personally → tweet nominated for SenjaIO
2. Customer leaves G2 review → G2 alert → respond within 48 h → 4–5 star auto-pulled into SenjaIO
3. Community post (Discord/GitHub) with praise → manually added to Testimonial.to page
4. Monthly: refresh SenjaIO "Wall of Love" widget — remove stale, add fresh proof
5. Product Hunt launch: all review comments manually curated → best quotes added to SenjaIO
6. SenjaIO widget on pricing page auto-rotates: highest-rated proof shown first
7. SenjaIO API → inject quote into onboarding email sequence at Day 3 (activation nudge)

### Cost (2026)

| Item | Cost |
|------|------|
| G2 (free profile) | $0 (2026) |
| Product Hunt (free) | $0 (2026) |
| SenjaIO (Startup plan) | $79/mo (2026) |
| Testimonial.to (Essential) | $25/mo (2026) |
| Brand24 (Individual) | $49/mo (2026) |
| **Total** | **$153/mo (2026)** |

### Pros

- Product Hunt upvotes and community momentum are uniquely credible to PLG buyers
- Twitter/X social proof is the highest-velocity channel for viral SaaS (zero cost to collect)
- SenjaIO is the best pure-social-proof widget tool in this segment
- Very low cost relative to the impact on pricing page conversion

### Cons

- Zero structured review platform penetration outside G2 (no Capterra, Trustpilot)
- Twitter/X is algorithmically volatile — proof quality varies widely
- Manual curation required; no automated review-request flow
- Not suitable for enterprise buyers who rely on Gartner/Forrester/G2 formal rankings

### Not For

- Enterprise sales cycles where formal analyst coverage matters
- Companies without an active community or Twitter/X following
- Markets (Russia, MENA) where Twitter/X and Product Hunt have low penetration

### 6-Axis Score

| Axis | Score |
|------|-------|
| Coverage | 4 |
| Cost | 8 |
| Response SLA | 5 |
| Social Proof Leverage | 10 |
| Case-Study Velocity | 6 |
| Compliance | 7 |

---

## Comparison Table

| # | Variant | Coverage | Cost | Response SLA | Social Proof | Case-Study | Compliance | Monthly Cost |
|---|---------|----------|------|-------------|-------------|------------|------------|-------------|
| 1 | B2B SaaS G2-First | 7 | 5 | 6 | 9 | 7 | 8 | $350–500 (2026) |
| 2 | E-commerce Shopify UGC | 5 | 6 | 7 | 9 | 2 | 7 | $224–374 (2026) |
| 3 | Multi-Location Local | 9 | 4 | 8 | 6 | 2 | 7 | $1,500–1,800 (2026) |
| 4 | Enterprise Reputation | 10 | 1 | 9 | 8 | 5 | 10 | $4,000–8,000 (2026) |
| 5 | 🇷🇺 Consumer Ops | 8 | 7 | 7 | 6 | 2 | 9 | ₽15K–20K (2026) |
| 6 | Startup Ultra-Budget | 3 | 10 | 4 | 5 | 4 | 6 | $0 (2026) |
| 7 | Podium SMB All-in-One | 4 | 5 | 9 | 6 | 1 | 7 | $299 (2026) |
| 8 | Case-Study-First B2B | 3 | 8 | 2 | 9 | 10 | 7 | $163–200 (2026) |
| 9 | Healthcare / Legal | 6 | 3 | 5 | 4 | 2 | 10 | $800–1,500 (2026) |
| 10 | AI Sentiment + Response | 8 | 3 | 10 | 6 | 2 | 6 | $1,284 (2026) |
| 11 | Multi-Geo Consumer | 9 | 2 | 7 | 8 | 2 | 8 | $2,604 (2026) |
| 12 | Product-Led SaaS | 4 | 8 | 5 | 10 | 6 | 7 | $153 (2026) |

---

## Selection Guide

### By Primary Goal

| Goal | Recommended Variant |
|------|-------------------|
| Collect B2B reviews fast | 1 (G2-First) |
| Maximize e-commerce conversion via UGC | 2 (Shopify UGC) |
| Manage 5–200 physical locations | 3 (Multi-Location) |
| Enterprise brand governance | 4 (Enterprise) |
| Russian consumer market coverage | 5 (🇷🇺 Consumer Ops) |
| Zero budget, just start | 6 (Ultra-Budget) |
| US/Canada local service business | 7 (Podium SMB) |
| Turn wins into case studies fast | 8 (Case-Study-First) |
| Healthcare or legal practice | 9 (Healthcare/Legal) |
| High volume, fast automated response | 10 (AI Automation) |
| CPG / global multi-region | 11 (Multi-Geo) |
| PLG SaaS with community | 12 (PLG Social Proof) |

### By Budget

| Budget | Variants |
|--------|---------|
| $0/mo | 6 |
| <$200/mo | 6, 8, 12 |
| $200–500/mo | 1, 2, 7 |
| $500–1,500/mo | 5 (RU), 9 |
| $1,500–3,000/mo | 3, 10, 11 |
| $3,000+/mo | 4, 11 |

### By Market

| Market | Primary Variants | Secondary |
|--------|----------------|-----------|
| Russia (consumer) | 5 | 3 (Birdeye + Яндекс layer) |
| Russia (B2B) | 5 + 1 | 8 |
| USA/Canada local | 7 | 3 |
| Global B2B SaaS | 1, 8, 12 | 10 |
| Global e-commerce | 2, 11 | 4 |
| EU / multi-region | 11 | 4 |
| Healthcare | 9 | 7 |
| Legal | 9 | 6 |

### Hybrid Combinations

Most production stacks combine 2 variants:

- **RU B2B SaaS:** Variant 5 (Russian consumer monitoring) + Variant 1 (G2 for global B2B)
- **Global e-commerce with RU:** Variant 2 (Shopify UGC) + Variant 5 (Flamp/Яндекс layer)
- **Scale-up B2B:** Variant 1 (G2-First) → upgrade to Variant 10 (AI Automation) at 200+ reviews/mo
- **Agency/Consulting:** Variant 8 (Case-Study-First) + Variant 6 (free review baseline)
- **Multi-location RU chain:** Variant 5 (Russian platforms) + Variant 3 (Birdeye for global locations)

---

## 🇷🇺 Russian-Market Deep Picks

### Platform Coverage Priority

| Platform | Response Possible | API | Priority |
|----------|-----------------|-----|----------|
| Яндекс.Карты | Yes (Я.Бизнес) | Yes (read + respond) | ⭐⭐⭐⭐⭐ |
| 2ГИС | Yes (2ГИС Кабинет) | Yes (read + respond) | ⭐⭐⭐⭐⭐ |
| Flamp | Yes | Yes (webhook available) | ⭐⭐⭐⭐ |
| Otzovik | No (read-only) | RSS only | ⭐⭐⭐ (monitor only) |
| Wildberries | Seller response (in WB seller portal) | Via WB API | ⭐⭐⭐⭐ |
| Ozon | Seller response (Ozon Seller) | Via Ozon API | ⭐⭐⭐⭐ |
| Отзовик (brand) | No | RSS only | ⭐⭐ |
| iRecommend | No | RSS only | ⭐⭐ |

### ФЗ-38 Маркировка — Mandatory Rules for Incentivized Reviews

Any communication that offers a benefit (discount, bonus points, gift) in exchange for posting a review is classified as **advertising (реклама)** under ФЗ-38 and requires:

1. The label **«Реклама»** prominently displayed in the message
2. Name of advertiser (legal entity name + ОГРН)
3. If sent digitally (email, SMS, push): the message must be registered with **ЕРИР (Единый реестр интернет-рекламы)** via an ОРД (Оператор рекламных данных) — mandatory since September 2023
4. Organic review requests (no benefit offered) are **not** classified as advertising and do not require маркировка

**Compliant vs. Non-Compliant Examples:**

| Type | Message | Compliant? |
|------|---------|-----------|
| Organic ask | "Поделитесь вашим мнением о нашем продукте" | ✅ No маркировка needed |
| Incentivized | "Оставьте отзыв и получите скидку 10%" | ❌ Requires «Реклама» + ОГРН + ОРД |
| Loyalty bonus | "За отзыв начислим 100 бонусов" | ❌ Requires маркировка |

### Recommended RU Stack by Business Type

| Бизнес-тип | Стек |
|-----------|------|
| Интернет-магазин | Variant 5 + Wildberries/Ozon integration + Flocktory |
| Локальный сервис (1 точка) | Яндекс.Бизнес + 2ГИС Кабинет (бесплатно) + Telegram-уведомления |
| Сеть (5–50 точек) | Variant 3 (Birdeye) + Variant 5 (RU layer) |
| B2B (Россия) | Flamp B2B profile + Habr (tech audience) + кейс-статьи на VC.ru |
| SaaS (глобальный из РФ) | Variant 1 (G2) + Variant 5 (для RU market) |
| Маркетплейс-seller | Wildberries Seller + Ozon Seller (встроенные отзывы) |

---

## 🌍 Global-Market Deep Picks

### Platform Trust Signals by Region

| Region | Highest-Trust Platform | Secondary | Notes |
|--------|----------------------|-----------|-------|
| USA | Google Business Profile | Yelp, Trustpilot | GBP = #1 local trust signal |
| UK | Trustpilot | Feefo, Google | Feefo higher brand trust (verified) |
| Germany | Trusted Shops | Trustpilot | Trusted Shops = dominant e-comm |
| France | Avis Vérifiés | Trustpilot | AFNOR-certified review platforms preferred |
| Australia | Google Business | Trustpilot | ProductReview.com.au for consumer electronics |
| B2B Global | G2 | Capterra, TrustRadius | Gartner Peer Insights for enterprise |
| E-commerce | Yotpo | Bazaarvoice | Bazaarvoice for retailer syndication |
| Healthcare | Healthgrades (US) | Doctoralia (EU) | Country-specific required |

### Social Proof Velocity by Platform

| Platform | Avg time to collection | Avg time to first 10 reviews |
|----------|----------------------|------------------------------|
| Google Business Profile | 1–3 days | 2–4 weeks (organic) |
| G2 | 7–14 days | 4–8 weeks |
| Trustpilot (free) | 1–3 days | 3–6 weeks |
| Yotpo (e-commerce) | 3–7 days | 2–3 weeks |
| Testimonial.to | 1–3 days | 1–2 weeks |
| Product Hunt | Launch day | Launch day |

### Decision Tree: Global Stack Selection

```
Is this B2B or B2C?
├── B2B
│   ├── ACV > $5K → Variant 1 (G2-First)
│   ├── ACV < $5K, PLG → Variant 12 (PLG Social Proof)
│   └── Consulting/Agency → Variant 8 (Case-Study-First)
└── B2C
    ├── E-commerce (Shopify) → Variant 2 (UGC)
    ├── Multi-location physical → Variant 3 (Birdeye)
    ├── Healthcare/Legal → Variant 9
    ├── High-volume (500+ reviews/mo) → Variant 10 (AI Automation)
    └── Multi-geo (EU+US+CIS) → Variant 11 (Multi-Geo)

Budget < $200/mo → start with Variant 6 (Ultra-Budget)
Russian market primary → always include Variant 5 layer
```
