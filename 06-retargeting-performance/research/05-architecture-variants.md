# Ретаргетинг / Performance — Architecture Variants (Wave 05)

**Date:** April 2026
**Category:** 06-retargeting-performance
**Markets:** Russia (primary), Global (secondary)
**Based on research:** files 01–04 (pixels, CPA networks, trackers, attribution platforms, fraud tools)

---

## Overview

Retargeting architecture sits at the intersection of two independent axes: **attribution truth** and **fraud tolerance**. Attribution truth determines how accurately you can close the loop between an ad impression and a conversion — from last-click (minimal) to identity-graph stitching with offline events (maximum). Fraud tolerance describes how much invalid traffic the stack can absorb before ROAS degrades: publisher fraud, bot sessions, click farms, and cookie-stuffing all eat CPA budget without delivering real customers. These two axes are largely independent — you can have a highly precise attribution layer that is completely blind to fraud injected at the pixel level, and you can have excellent fraud filtering on a stack whose attribution model is fatally wrong (e.g., last-touch on a 30-day window). Most teams optimise only one axis and suffer on the other.

CPA networks amplify reach but introduce a third dimension: **network integrity surface**. Every affiliate or sub-affiliate added to a CPA network is a new fraud vector — cookie stuffers, toolbar injectors, and last-click hijackers are endemic. The architectures below are differentiated not only by tooling but by how deliberately they manage each axis. Post-cookie identity — fingerprinting bans, third-party cookie deprecation across Chrome (completed Q1 2025), iOS ATT, Android Privacy Sandbox — has fundamentally changed what "retargeting" means. The only durable stacks now anchor on first-party signals (CAPI, enhanced conversions, hashed email/phone) or licensed identity graphs (LiveRamp, Experian, Neustar). Architectures that ignore this are marked accordingly.

---

## Decision Matrix

| # | Name | Attribution Axis | Fraud Axis | Post-Cookie Ready | Monthly Cost (2026) | Setup Time | Best For |
|---|------|-----------------|------------|------------------|---------------------|------------|----------|
| 1 | Meta Dynamic + Google Remarketing E-com | Medium-High | Medium | Yes (CAPI) | $400–900 | 3–5 d | D2C / Shopify e-com |
| 2 | Criteo-Centric D2C | High | High | Yes (Commerce Audiences) | $1,500–4,000 | 1–2 w | Mid-market retail |
| 3 | Yandex + Admitad Performance (RU) | Medium | Medium | Partial (no GDPR) | ₽40K–90K / mo | 3–5 d | RU-only e-com / services |
| 4 | Affiliate-Only CPA Stack | Low-Medium | Low (high risk) | No | $200–500 | 2–4 d | Lead-gen / performance agencies |
| 5 | Arbitrage Traffic Stack | Low | Low | No | $300–800 | 1–3 d | Media buyers, arb operators |
| 6 | Enterprise Attribution-First | Very High | High | Yes | $5,000–15,000 | 4–8 w | Enterprise DTC / omnichannel |
| 7 | Tracker-Neutral Affiliate Agency | Medium | High | Partial | $400–1,200 | 1–2 w | Multi-network performance agencies |
| 8 | Direct-Response Email Retargeting | Medium | Low | Yes (1P email) | $300–700 | 3–5 d | Email-heavy DTC / subscriptions |
| 9 | Dynamic Catalog 1000+ SKUs | Medium-High | Medium | Yes | $800–2,500 | 1–2 w | Large-catalog retailers |
| 10 | Local Business Retargeting | Low-Medium | Medium | Partial | $500–1,500 | 3–7 d | Local services, brick-and-mortar |
| 11 | Event-Based Remarketing B2B | High | High | Yes | $3,000–8,000 | 2–4 w | B2B SaaS / enterprise |
| 12 | Post-Cookie Identity-Graph Stack | Very High | Very High | Yes (native) | $8,000–25,000 | 6–12 w | Enterprise, regulated industries |

---

## Variant 1: Meta Dynamic + Google Remarketing E-com

### Name
**Meta Dynamic + Google Remarketing E-com** — Standard Shopify performance retargeting using Meta Pixel + CAPI + Dynamic Product Ads + Google Dynamic Remarketing + Klaviyo email.

### Best For
D2C e-commerce on Shopify with SKUs under ~1,000, $10K–$200K/mo ad spend, teams of 1–5 marketers. The default "first serious retargeting stack" for most funded DTC brands.

### Stack

| Layer | Tool |
|-------|------|
| Tag / Pixel | Meta Pixel (browser) + Meta Conversions API via Shopify native connector |
| Dynamic Ads | Meta Dynamic Product Ads (DPA) — catalog from Shopify product feed |
| Search Remarketing | Google Ads Dynamic Remarketing (RLSA + DSA) + Performance Max retargeting signals |
| Email Re-engagement | Klaviyo abandoned cart / browse-abandon flows |
| Attribution | Meta Advantage+ Attribution + Google Attribution (data-driven) |
| Fraud Protection | Meta Traffic Quality (built-in) + ClickCease (Google only, optional) |
| Analytics | GA4 + Shopify Analytics + Triple Whale (optional MTA layer) |

### Data Flow

```
Shopify Storefront
    │
    ├─► Meta Pixel (browser events: ViewContent, AddToCart, Purchase)
    │       + Meta CAPI (server-side events via Shopify connector — dedup by event_id)
    │
    ├─► Google Ads Tag / gtag.js (remarketing audiences: product viewers, cart abandoners)
    │       + Google Enhanced Conversions (hashed email on purchase)
    │
    └─► Klaviyo (email capture via Shopify — browse-abandon, cart-abandon, post-purchase)

Meta DPA Campaign
    ← Product Catalog (Shopify → Meta Commerce Manager, auto-sync)
    ← Custom Audiences: ViewContent (14d), AddToCart (7d), Initiate Checkout (3d)
    → Dynamic creative: product image + price + CTA from catalog

Google Dynamic Remarketing
    ← Audience: GA4 → Google Ads linked audiences (product page visitors 30d)
    ← Feed: Google Merchant Center (Shopify feed plugin)
    → Responsive Display Ads + Shopping retargeting

Attribution Close
    Meta: Click + View conversion window (7d click / 1d view recommended)
    Google: Data-driven attribution model in GA4
    → Reconciliation: Triple Whale or Northbeam (optional) for blended ROAS
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Meta Ads spend | $2,000–50,000/mo (variable) |
| Google Ads spend | $1,000–20,000/mo (variable) |
| Klaviyo (up to 10K contacts) | $150/mo |
| Triple Whale (optional) | $129–$299/mo |
| ClickCease (optional, Google) | $69/mo |
| Shopify + Meta CAPI connector | Included in Shopify |
| **Stack overhead (excl. spend)** | **~$350–550/mo (2026)** |

### Pros
- Fastest setup of any serious stack (1–3 days from zero)
- Native Shopify → Meta CAPI connector eliminates custom server-side work
- Meta DPA + Google retargeting covers ~80% of e-com retargeting surface
- Klaviyo email re-engagement is lower-CPA than paid retargeting for warm lists
- Strong community support, abundant playbooks

### Cons
- Attribution double-counting between Meta and Google is endemic; requires MTA layer to resolve
- Meta Pixel accuracy degraded on iOS 17+/Safari without CAPI; CAPI helps but event match quality varies
- No cross-device graph beyond Meta's own identity spine
- Google PMax "black box" makes bid optimization on retargeting segments opaque
- Not suitable for >1,000 SKUs without feed management layer

### Not For
Large enterprise with complex attribution needs; CPA/affiliate performance marketing; B2B; Russian-market-only operations.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 8 | Proven; Meta DPA is best-in-class for e-com retargeting ROAS |
| Attribution Quality | 6 | Double-counting risk; CAPI improves but doesn't eliminate browser/server dedup gaps |
| Fraud Resistance | 6 | Meta TQ built-in; Google needs ClickCease; no proactive IVT filtering |
| Cost | 8 | Low stack overhead; spend scales linearly |
| Scalability | 7 | Good to ~$100K/mo; catalog complexity caps out |
| Cross-Channel Coherence | 6 | Meta + Google + Klaviyo siloed; no unified ID layer |

---

## Variant 2: Criteo-Centric D2C

### Name
**Criteo-Centric D2C** — Commerce Growth platform with Criteo as the primary retargeting engine, Shopify or Magento feed, Meta Dynamic as secondary fallback.

### Best For
Mid-market retailers ($500K–$10M/mo GMV) wanting premium retargeting inventory beyond Meta's walled garden. Strong for fashion, electronics, home goods. Best fit when Meta CPMs are high and on-site return rates matter.

### Stack

| Layer | Tool |
|-------|------|
| Primary Retargeting | Criteo Commerce Growth (CRM Onboarding + Dynamic Retargeting) |
| Feed Management | Channable or DataFeedWatch → Criteo Catalog |
| Fallback Retargeting | Meta Dynamic Product Ads (secondary) |
| Attribution | Criteo Attribution (post-click 30d / post-view 1d) + GA4 |
| Fraud / Brand Safety | Criteo built-in IAS integration + DoubleVerify (optional) |
| Email | Klaviyo (cart-abandon + winback) |
| Server-Side | Criteo Events API (first-party data enrichment) |

### Data Flow

```
Shopify / Magento
    │
    ├─► Criteo Tag (OneTag — unified pixel for all Criteo products)
    │       + Criteo Events API (server-side — hashed email, Criteo user ID)
    │
    ├─► Product Catalog → Channable → Criteo Catalog (daily/hourly sync)
    │
    └─► Meta Pixel + CAPI (fallback; audiences shared via hashed email custom audiences)

Criteo Commerce Growth
    ← Product Catalog: real-time availability + pricing
    ← Audience: product page visitors, cart abandoners, purchasers (excluded)
    ← Commerce Audiences: Criteo Shopper Graph (2B+ shopper profiles)
    → Dynamic Ads: premium publisher network, retargeting + prospecting blend

Attribution
    Criteo → native last-touch post-click attribution
    GA4 → data-driven model
    → Discrepancy analysis: Criteo typically claims 15–30% overlap with Meta
    → Northbeam / Rockerbox recommended for cross-channel truth layer
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Criteo Commerce Growth (min spend) | $3,000/mo minimum spend |
| Channable feed management | $149–$399/mo |
| DoubleVerify (brand safety, optional) | $500–1,500/mo |
| Northbeam MTA (optional) | $499–$999/mo |
| Meta fallback spend | $500–5,000/mo (variable) |
| **Stack overhead (excl. spend)** | **$650–2,900/mo (2026)** |

### Pros
- Criteo Shopper Graph provides open-web retargeting beyond Meta/Google walled gardens
- Commerce Audiences extends reach to in-market shoppers who never visited your site
- Criteo Events API (server-side) is GDPR-compliant and iOS-resistant
- Strong performance for high-AOV categories (fashion, electronics)
- Built-in IAS/DoubleVerify integration for brand safety

### Cons
- High minimum spend ($3K/mo) makes it unviable for small brands
- Criteo inventory is "long tail" — quality variance is higher than Meta
- Attribution model is Criteo-proprietary; last-touch bias understates assist credit
- Feed management complexity for large catalogs (Channable adds cost + ops)
- Criteo CPM has risen significantly post-cookie deprecation (fewer signals)

### Not For
Small DTC (<$50K/mo spend); B2B; Russian-market-only (Criteo has limited RU publisher network); affiliate-only performance models.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 7 | Strong for mid-market; CPM pressure post-cookie |
| Attribution Quality | 6 | Proprietary last-touch; needs MTA overlay |
| Fraud Resistance | 8 | Criteo IAS integration + publisher vetting |
| Cost | 5 | High minimum spend barrier |
| Scalability | 8 | Handles large catalogs + international |
| Cross-Channel Coherence | 5 | Criteo + Meta siloed without MTA layer |

---

## Variant 3: Yandex + Admitad Performance (🇷🇺)

### Name
**Yandex + Admitad Performance** — Russian-market retargeting + CPA stack combining Yandex Директ ретаргетинг, Admitad affiliate network, Calltouch call tracking, and Voluum RU proxy tracker.

### Best For
Russian e-commerce or services companies with >50K Yandex Metrica monthly sessions, operating exclusively in RU/CIS markets, wanting both owned (Директ) and affiliate (Admitad) performance channels under one attribution roof.

### Stack

| Layer | Tool |
|-------|------|
| Primary Retargeting | Yandex Директ — Ретаргетинг (Metrica audiences) |
| Display Retargeting | Яндекс РСЯ (ретаргетинговые кампании) + Яндекс Медиасеть |
| CPA Network | Admitad (primary) + Где Слон? (secondary, optional) |
| Call Tracking | Calltouch (dynamic number insertion, session-level attribution) |
| Proxy Tracker | Voluum (RU-accessible, self-hosted option) or Keitaro (self-hosted VPS) |
| Analytics | Яндекс Метрика (pixel + goal tracking) + Roistat (optional) |
| Email | UniSender или SendSay (RU-hosted, compliant with ФЗ-152) |
| Fraud | Yandex Директ built-in fraud filter + Admitad anti-fraud panel |

### Data Flow

```
Сайт / Интернет-магазин
    │
    ├─► Яндекс Метрика Tag (цели: просмотр товара, корзина, заказ, звонок)
    │       + Calltouch (подмена номеров — call attribution)
    │
    ├─► Admitad Tracking Pixel (на странице подтверждения заказа)
    │       + Admitad Postback (server-to-server — preferred для Admitad)
    │
    └─► Voluum / Keitaro (прокси трекер для Admitad + арбитражных источников)

Яндекс Директ Ретаргетинг
    ← Аудитории Метрики: просмотрели товар (14д), добавили в корзину (7д), не оплатили (3д)
    ← CRM-аудитории: загрузка хешированных email/телефонов → Look-alike
    → Текстово-графические объявления + Смарт-баннеры (динамические, аналог DPA)

Admitad CPA
    ← Оффер: интернет-магазин с %CPS или фиксированный CPA
    ← Вебмастера: купонные сайты, кэшбэк, контентные сайты, email-рассылки
    → Postback при подтверждённом заказе → выплата вебмастеру

Attribution
    Calltouch: call → сессия → рекламный источник (включая Директ)
    Метрика: онлайн цели (вся воронка)
    Roistat (опционально): CRM-интеграция → ROI по каналам
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Yandex Директ (ретаргетинг spend) | ₽20,000–100,000/mo (variable) |
| Admitad (CPA % — обычно 3–8% от заказа) | ₽10,000–50,000/mo (variable) |
| Calltouch (до 10 номеров) | ₽5,990/mo |
| Keitaro (self-hosted, лицензия) | ₽3,900/mo (или $49) |
| UniSender (до 10K подписчиков) | ₽1,490/mo |
| Roistat (опционально) | ₽9,900/mo |
| **Stack overhead (без спенда)** | **₽11,380–21,280/mo (2026)** |

### Pros
- Полностью работает в РФ: все инструменты принимают российские платёжные методы
- Яндекс Смарт-баннеры = аналог Meta DPA, нативный для RU-аудитории
- Admitad даёт доступ к 800K+ вебмастеров в RU/CIS
- Calltouch закрывает attribution gap по телефонным конверсиям (критично для услуг)
- ФЗ-152 соответствие по умолчанию (данные хранятся на RU серверах)

### Cons
- Метрика — единственный источник истины по аудиториям, нет кросс-платформенного ID
- Admitad имеет высокий уровень fraud среди купонных вебмастеров (last-click hijacking)
- Нет нативной интеграции с международными платформами
- Voluum / Keitaro требуют технической поддержки и VPS
- Ограниченный reach в Telegram Ads (отдельный канал, не интегрирован)

### Not For
Международные операции; GDPR-рынки; B2B SaaS; стеки с Meta/Google как основными каналами.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 7 | Сильно для RU e-com при правильной сегментации |
| Attribution Quality | 6 | Calltouch закрывает звонки; онлайн-атрибуция в Метрике достаточная |
| Fraud Resistance | 5 | Admitad anti-fraud — базовый; купонный fraud — эндемичен |
| Cost | 8 | Низкий overhead; все инструменты RU-доступны |
| Scalability | 6 | Ограничен RU/CIS рынком; масштаб через Admitad |
| Cross-Channel Coherence | 5 | Метрика + Calltouch + Admitad слабо связаны без Roistat |

---

## Variant 4: Affiliate-Only CPA Stack

### Name
**Affiliate-Only CPA Stack** — Pure performance marketing via multiple CPA networks (Admitad + ActionPay + Impact.com) with Voluum + Binom as tracker layer. No owned media retargeting.

### Best For
Performance agencies, lead-gen companies, and direct advertisers who want to pay only for confirmed conversions and have no budget for owned-media retargeting infrastructure. Common in finance, insurance, gaming, and subscription verticals.

### Stack

| Layer | Tool |
|-------|------|
| Primary CPA Network | Admitad (RU/CIS + EU) |
| Secondary CPA Network | ActionPay (RU — finance, insurance heavy) |
| Global CPA Network | Impact.com (global brand partnerships + CPA) |
| Cloud Tracker | Voluum (cloud; cross-network reporting) |
| Self-Hosted Tracker | Binom (on VPS; for high-volume, privacy-sensitive flows) |
| Fraud Prevention | Adtector (Admitad built-in) + ClickCease (paid search protection) |
| Landing Pages | LanderLab or self-hosted (for A/B testing offer pages) |
| Attribution | Postback S2S (server-to-server) — preferred; pixel fallback only |

### Data Flow

```
Traffic Sources (affiliates / media buyers)
    │
    ├─► Voluum (cloud proxy) — receives click, assigns click_id, routes to offer
    │       OR
    ├─► Binom (self-hosted VPS) — same function, no per-click fees
    │
    ▼
Landing Page (tracked URL with {click_id} macro)
    │
    ▼
Advertiser Offer Page / Checkout
    │
    ├─► Conversion fires Postback URL to Voluum/Binom with click_id + payout
    │
    └─► CPA Network Pixel (backup — less reliable)

Network Settlement
    Admitad → confirms order → pays affiliate → charges advertiser CPS/CPA
    ActionPay → finance lead confirmed → CPA paid out
    Impact.com → brand partnership event tracked → revenue share paid

Fraud Checks
    Binom: IP blacklist + device fingerprint + conversion rate anomaly alerts
    Voluum: bot traffic filter + click quality score
    Admitad: own anti-fraud team reviews suspicious affiliates
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Admitad (advertiser fee — % of payout) | 20–30% of affiliate payouts |
| ActionPay (advertiser fee) | 15–25% of affiliate payouts |
| Impact.com (SaaS platform fee) | $500–$2,500/mo |
| Voluum (cloud tracker) | $149–$349/mo |
| Binom (self-hosted license) | $99/mo (or one-time $299) |
| VPS for Binom | $20–$50/mo |
| **Stack overhead (excl. CPA payouts)** | **$370–$820/mo (2026)** |

### Pros
- Zero media spend risk — pay only on confirmed conversions
- Scales horizontally by adding networks and affiliates
- S2S postback is cookie-independent — post-cookie-proof by design
- Binom self-hosted = full click data ownership, no per-click cost at scale
- Low barrier to entry for advertiser side

### Cons
- Fraud is endemic: last-click hijacking, cookie stuffing, fake leads are standard
- Attribution quality is lowest of all stacks — last-click only, no view-through
- Network fees (20–30% premium) make true CPA significantly higher than reported
- No owned audience buildup — you're renting traffic, building no retargeting list
- Management overhead: each network requires manual reconciliation

### Not For
Brands that care about attribution quality or audience ownership; B2B; premium product positioning; any stack requiring multi-touch attribution.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 6 | Pay-on-conversion looks great; hidden fraud inflates true CPA |
| Attribution Quality | 3 | Last-click S2S only; zero view-through or cross-device |
| Fraud Resistance | 4 | Trackers help; network-level fraud is structural |
| Cost | 7 | Low upfront; network fees are the real cost |
| Scalability | 8 | Add networks / affiliates horizontally |
| Cross-Channel Coherence | 2 | Each network is an island; no unified ID |

---

## Variant 5: Arbitrage Traffic Stack

### Name
**Arbitrage Traffic Stack** — Media buyer / traffic arbitrage setup using Voluum + Keitaro + native ad networks + Facebook media buying. Optimized for speed and margin, not attribution quality.

### Best For
Media buyers running direct-response offers (nutra, finance, gaming, sweepstakes), arbitrage operators, and performance marketers who buy traffic wholesale and resell conversions to CPA networks. Not for brand advertisers.

### Stack

| Layer | Tool |
|-------|------|
| Proxy Tracker (cloud) | Voluum DSP (click distribution, A/B landing rotator) |
| Self-Hosted Tracker | Keitaro (VPS — for cloaking-sensitive flows) |
| Secondary Tracker | TTrack (lightweight, low cost) |
| Traffic Sources | Facebook/Meta Ads (media buying accounts), Taboola, MGID, PropellerAds |
| Buyer Networks | MaxBounty, ClickBank, Leads.su, M1-shop (RU nutra) |
| Cloaking (where legal) | Keitaro geo/device filter + custom JS cloaker |
| Anti-Detect Browser | Dolphin Anty or AdsPower (for multi-account FB ops) |
| Payments | Binance Pay / crypto settlements (for gray-zone affiliates) |

### Data Flow

```
Ad Network (Meta/Taboola/PropellerAds)
    │
    ▼
Keitaro (self-hosted) — first hop
    ├─► Filter: bot, country, device, referrer whitelist/blacklist
    ├─► Cloak: show "white" page to reviewers, "black" page to traffic
    └─► Route to landing page rotator

Voluum DSP
    ← Receives traffic from Keitaro
    ← A/B tests: landing page variant × offer combination
    → Click_id tracked through to conversion postback

Offer Page / Advertiser
    │
    └─► Postback to Voluum/Keitaro on confirmed conversion

Settlement
    CPA network pays out on confirmed leads/sales
    Arbitrageur pockets margin between traffic CPM and CPA payout
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Voluum (Starter) | $149/mo |
| Keitaro (license + VPS) | $49/mo + $30/mo VPS |
| TTrack (optional secondary) | $29/mo |
| AdsPower / Dolphin Anty | $49–$99/mo |
| Facebook Ads (media buying) | $1,000–$50,000/mo (variable) |
| **Stack overhead (excl. spend)** | **$257–$357/mo (2026)** |

### Pros
- Extremely low overhead relative to spend volume
- Keitaro + Voluum together give complete click-level data
- Fast iteration: swap offers, landing pages, and traffic sources in minutes
- No long-term contracts with any platform (except tracker licenses)

### Cons
- High ban risk on Facebook (multi-account ops violate ToS)
- Attribution is purely last-click; zero insight into real conversion quality
- Post-cookie, fingerprinting bans reduce cloaker effectiveness
- Entirely dependent on CPA network integrity for payout accuracy
- Regulatory and legal risk in many jurisdictions for gray-zone verticals
- No audience ownership, no brand building, no retargeting list

### Not For
Brand advertisers; B2B; regulated industries (pharma, finance in EU); any business that cares about long-term customer relationships.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 7 | High ceiling when arbitrage margin is positive; volatile |
| Attribution Quality | 2 | Last-click postback only; conversion quality opaque |
| Fraud Resistance | 3 | You are often the fraud vector; internal controls minimal |
| Cost | 9 | Cheapest stack per dollar of throughput |
| Scalability | 8 | Scales with media buyer accounts |
| Cross-Channel Coherence | 1 | No coherence; single-funnel tunnel vision |

---

## Variant 6: Enterprise Attribution-First

### Name
**Enterprise Attribution-First** — Rockerbox multi-touch attribution + Impact partnership management + Segment Personas → paid activation (reverse-ETL to ad platforms). Truth layer anchors all spend decisions.

### Best For
Enterprise DTC brands ($5M+/mo revenue), omnichannel retailers, subscription businesses where marginal attribution accuracy translates directly to 7-figure spend optimization. Requires dedicated analytics engineer.

### Stack

| Layer | Tool |
|-------|------|
| Multi-Touch Attribution | Rockerbox (unified MTA + media mix modeling) |
| Partnership / Affiliate | Impact.com (brand partnerships + affiliate + influencer) |
| CDP / Identity | Segment (Personas — unified customer profile) |
| Reverse-ETL | Census or Hightouch (Segment audiences → Meta, Google, TikTok) |
| Paid Retargeting | Meta Advantage+ (CAPI via Segment) + Google DV360 + TikTok |
| Email / SMS | Klaviyo (audience sync from Segment) |
| Fraud | HUMAN Security (formerly White Ops) + DoubleVerify |
| Data Warehouse | Snowflake or BigQuery (Rockerbox + Segment events) |

### Data Flow

```
All Touchpoints (web, app, email, paid, organic, store)
    │
    ▼
Segment (CDP) — collects all events via unified SDK
    ├─► Personas: builds unified customer profiles (cross-device, cross-channel)
    ├─► Warehouses: streams to Snowflake/BigQuery
    └─► Destinations: real-time event forwarding to Meta CAPI, Google Enhanced Conversions

Rockerbox
    ← Ingests all media spend data (Meta, Google, TikTok, Impact, email)
    ← Ingests Segment conversion events (unified purchase + lead data)
    ← Applies Shapley / Markov chain MTA model
    → Dashboard: true contribution per channel per campaign

Reverse-ETL (Census / Hightouch)
    ← Reads Segment Personas (e.g., "high-LTV customers who haven't purchased in 60d")
    → Syncs audience to Meta Custom Audiences, Google Customer Match, TikTok
    → Retargeting campaigns fire on first-party audience, not pixel-derived segments

Impact.com
    ← Tracks affiliate + influencer + partner conversions (S2S + pixel)
    → Attribution credit flows into Rockerbox unified model
    → Fraud filtering: Impact built-in + HUMAN Security API
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Rockerbox (Enterprise) | $3,000–$8,000/mo |
| Segment (Business tier) | $1,200–$3,000/mo |
| Census / Hightouch | $500–$2,000/mo |
| Impact.com | $500–$2,500/mo |
| HUMAN Security | $1,000–$3,000/mo |
| DoubleVerify | $500–$1,500/mo |
| Snowflake / BigQuery | $200–$1,000/mo |
| **Stack overhead (excl. spend)** | **$6,900–$21,000/mo (2026)** |

### Pros
- Most accurate attribution of any commercially available stack
- First-party audience activation via reverse-ETL is post-cookie-native
- Rockerbox MMM component accounts for brand / halo effects
- Impact fraud controls are best-in-class for partnership channel
- HUMAN Security provides pre-bid fraud filtering at enterprise scale
- Segment Personas enables hyper-segmented retargeting without pixel dependence

### Cons
- Very high cost — only justified at $5M+/mo revenue
- Requires dedicated analytics engineer (6+ months to full value)
- Snowflake/BigQuery data engineering required for Rockerbox ingestion
- Rockerbox MTA is probabilistic, not deterministic — still has model error
- Census/Hightouch audience sync latency (typically 24h) limits real-time use cases

### Not For
SMBs; startups; Russian-market-only operations (Rockerbox has limited CIS market data); pure CPA/affiliate models.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 9 | Spend optimization from MTA model yields measurable 15–30% ROAS lift |
| Attribution Quality | 10 | Best-in-class: MTA + MMM + first-party data |
| Fraud Resistance | 9 | HUMAN + DoubleVerify + Impact fraud suite |
| Cost | 3 | Highest cost stack; enterprise-only |
| Scalability | 10 | Designed for global enterprise scale |
| Cross-Channel Coherence | 10 | Segment unified ID + Rockerbox cross-channel model |

---

## Variant 7: Tracker-Neutral Affiliate Agency

### Name
**Tracker-Neutral Affiliate Agency** — RedTrack (cloud tracker) + Binom (self-hosted backup) + multiple CPA networks + ClickCease for paid search fraud protection. Designed for performance agencies managing multiple advertiser accounts.

### Best For
Performance marketing agencies running 5–50 advertiser accounts across multiple CPA networks. Need unified reporting across networks without being locked into any single network's tracking.

### Stack

| Layer | Tool |
|-------|------|
| Primary Tracker | RedTrack (cloud — multi-advertiser, white-label reports) |
| Backup Tracker | Binom (self-hosted VPS — high-volume fallback) |
| CPA Networks | Admitad + CityAds + Leads.su + ActionPay (RU); MaxBounty + PartnerStack (Global) |
| Paid Search Fraud | ClickCease (Google Ads + Meta invalid click filtering) |
| Landing Pages | LanderLab or WordPress + Elementor (per advertiser) |
| Attribution | S2S postback (primary); pixel fallback for web-only advertisers |
| Reporting | RedTrack dashboard + Google Looker Studio (client reports) |

### Data Flow

```
Traffic Source (SEO, paid, social, email)
    │
    ▼
RedTrack (primary cloud tracker)
    ├─► Click_id assigned → landing page URL with macro
    ├─► Bot filter: IP quality score + known bot list
    └─► Route to offer by: geo, device, time-of-day rules

Advertiser Offer Page
    │
    └─► S2S Postback → RedTrack (conversion confirmed)
            → CPA network notified → affiliate paid
            → Agency dashboard updated

ClickCease (parallel)
    ← Monitors Google Ads clicks in real-time
    ← Detects: repeat clickers, bot patterns, competitor IPs
    → Auto-blocks IPs in Google Ads / Meta Ads

Binom (self-hosted backup)
    ← Used for high-volume campaigns (>1M clicks/mo) to avoid cloud costs
    ← Used for cloaking-sensitive flows where cloud tracker is risky
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| RedTrack (Agency plan, 10 advertisers) | $249/mo |
| Binom (self-hosted license + VPS) | $99/mo + $40/mo |
| ClickCease (Pro, 5 domains) | $89/mo |
| LanderLab (10 landing pages) | $49/mo |
| CPA network fees | Built into advertiser CPA rates |
| **Stack overhead** | **$526/mo (2026)** |

### Pros
- RedTrack white-label reports per advertiser — agency-grade
- Network-agnostic: add or remove CPA networks without changing tracking setup
- ClickCease addresses the Google Ads invalid click problem (significant for performance agencies)
- Binom self-hosted eliminates per-click costs at high volume
- Flexible: works for both owned retargeting and pure affiliate campaigns

### Cons
- RedTrack + Binom redundancy requires ops overhead to keep in sync
- Attribution is still last-click; no MTA capability
- ClickCease can over-block (false positives on mobile users)
- CPA network fraud still present at network level
- No post-cookie audience activation — pixel-dependent for retargeting audiences

### Not For
In-house brand marketing teams; enterprise attribution needs; B2B SaaS; post-cookie-native audience strategies.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 6 | Agency-reported ROAS often includes attribution inflation |
| Attribution Quality | 4 | Last-click S2S; no cross-device or view-through |
| Fraud Resistance | 7 | ClickCease + RedTrack bot filter = solid for agency scale |
| Cost | 8 | Low overhead for agency managing multiple accounts |
| Scalability | 7 | Scales with Binom for high-volume; RedTrack caps |
| Cross-Channel Coherence | 4 | Each network siloed; RedTrack unifies reporting only |

---

## Variant 8: Direct-Response Email Retargeting

### Name
**Direct-Response Email Retargeting** — Klaviyo + SMSBump (now Yotpo SMS) + Meta CAPI (email-matched) + Flocktory on-site capture. Retargeting anchored entirely on first-party email/phone identity.

### Best For
Subscription e-commerce, beauty/wellness DTC, and high-repeat-purchase brands where email list is the primary CRM asset. ROAS on email retargeting is typically 3–5x higher than paid for same cohort.

### Stack

| Layer | Tool |
|-------|------|
| Email Platform | Klaviyo (flows: browse-abandon, cart-abandon, win-back, post-purchase) |
| SMS | Yotpo SMS / SMSBump (cart-abandon + promotional) |
| On-Site Capture | Flocktory (email pop-ups + on-exit intent + gamification) |
| Meta Sync | Meta CAPI + Custom Audiences from Customer List (hashed email) |
| Google Sync | Google Customer Match (hashed email → RLSA + YouTube) |
| Attribution | Klaviyo last-click (email) + GA4 (cross-channel) |
| Fraud | Klaviyo built-in deliverability + spam trap detection |

### Data Flow

```
Visitor lands on site
    │
    ├─► Flocktory triggers email capture (pop-up, exit intent, gamification)
    │       → Email stored in Klaviyo profile (+ consent flag)
    │
    └─► Klaviyo identifies known visitor (cookie + email match)

Browse Abandon Flow (Klaviyo)
    ← Trigger: viewed product > X seconds, no add-to-cart
    → Email 1 (1h later): product + social proof
    → Email 2 (24h later): urgency + related products
    → SMS 1 (48h later, opted-in only): discount code

Cart Abandon Flow (Klaviyo + Yotpo SMS)
    ← Trigger: AddToCart event, no purchase within 30 min
    → Email 1 (30 min): cart reminder
    → SMS 1 (2h, opted-in): "Still thinking it over?"
    → Email 2 (24h): FOMO + reviews
    → Email 3 (72h): final reminder + discount

Meta CAPI Sync
    ← Klaviyo → exports hashed email list (purchasers, high-LTV segment)
    → Meta Custom Audience from Customer List
    → Meta shows paid retargeting ONLY to non-email-openers (suppression list)

Google Customer Match
    ← Same hashed email list → Google Ads RLSA
    → YouTube remarketing to known customers
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Klaviyo (up to 50K contacts) | $400/mo |
| Yotpo SMS (up to 10K sends/mo) | $99/mo |
| Flocktory (basic capture) | $199/mo |
| Meta paid spend (suppression-optimized) | $500–5,000/mo (variable) |
| **Stack overhead (excl. spend)** | **$698/mo (2026)** |

### Pros
- Email is the most post-cookie-proof retargeting channel (first-party identity)
- Klaviyo flows generate 3–5x ROAS vs. equivalent paid retargeting cohort
- Flocktory on-site capture builds owned audience continuously
- Meta CAPI + Customer Match activates email list in paid channels (zero pixel dependency)
- Yotpo SMS adds high-intent recovery for cart abandons (SMS open rate 95%+)

### Cons
- Requires substantial email list to generate meaningful scale
- Klaviyo cost scales sharply above 50K contacts
- Flocktory pop-ups reduce on-site UX if misconfigured
- SMS compliance (TCPA in US, ФЗ-38 in RU) adds legal overhead
- No new audience acquisition — purely re-engagement of known contacts

### Not For
B2B; low-repeat-purchase categories; brands with <5K email subscribers; new businesses without email list.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 9 | Email retargeting ROAS is consistently highest of all channels |
| Attribution Quality | 7 | Klaviyo last-click is clean for email; cross-channel needs GA4 |
| Fraud Resistance | 9 | First-party identity = no pixel fraud possible |
| Cost | 8 | Low cost relative to revenue at scale |
| Scalability | 6 | Capped by email list size; acquisition not included |
| Cross-Channel Coherence | 7 | Klaviyo + Meta CAPI sync creates coherence for known users |

---

## Variant 9: Dynamic Catalog 1000+ SKUs

### Name
**Dynamic Catalog 1000+ SKUs** — Multi-platform dynamic product advertising across Meta Catalog, Google Merchant Center, Pinterest Shopping, and TikTok Shop with Channable as the feed sync hub.

### Best For
Large-catalog retailers (fashion, electronics, home goods) with 1,000–500,000 SKUs needing dynamic creative across all major platforms from a single feed source.

### Stack

| Layer | Tool |
|-------|------|
| Feed Management | Channable (master feed → all platforms) |
| Primary Dynamic Ads | Meta Dynamic Product Ads (DPA) — catalog from Channable |
| Search Dynamic | Google Shopping + Performance Max (Merchant Center via Channable) |
| Social Dynamic | Pinterest Shopping Ads (catalog sync) + TikTok Shop ads |
| Retargeting Pixels | Meta Pixel + CAPI / Google Tag / Pinterest Tag / TikTok Pixel |
| Attribution | GA4 (cross-channel) + Triple Whale or Northbeam (DTC MTA) |
| Fraud | DoubleVerify (programmatic) + ClickCease (Google Shopping) |
| Price / Availability | Channable rules engine (auto-pause OOS items, update prices) |

### Data Flow

```
Product Catalog (ERP / Shopify / Magento / WooCommerce)
    │
    ▼
Channable (master feed hub)
    ├─► Transformation rules: title optimization, category mapping, GTIN enrichment
    ├─► Auto-pause: out-of-stock items excluded from all feeds
    ├─► Price sync: real-time or scheduled (hourly/daily)
    │
    ├─► Meta Commerce Manager (DPA catalog)
    ├─► Google Merchant Center (Shopping + PMax)
    ├─► Pinterest Catalog
    └─► TikTok Catalog

Retargeting Campaigns (each platform)
    ← Audience: product page viewers (14d), cart abandoners (7d), purchasers (excluded 30d)
    ← Dynamic creative: pulled from catalog (image, title, price, URL)
    → Platform-specific ad format: Carousel / Collection / Shopping

Attribution
    GA4 → cross-platform last-click (default)
    Triple Whale → blended ROAS across Meta + Google + TikTok
    → Channable feed performance report: CTR, conversion rate per product
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| Channable (up to 50K products, 5 channels) | $249/mo |
| Meta DPA spend | $2,000–30,000/mo (variable) |
| Google Shopping + PMax spend | $1,000–15,000/mo (variable) |
| Pinterest Shopping spend | $300–3,000/mo (variable) |
| TikTok Shop ads | $500–5,000/mo (variable) |
| Triple Whale / Northbeam | $299–$999/mo |
| ClickCease | $69/mo |
| **Stack overhead (excl. spend)** | **$617–$1,317/mo (2026)** |

### Pros
- Channable as single source of truth eliminates feed desync across platforms
- Auto-pause on OOS items prevents wasted spend on unavailable products
- TikTok Shop integration captures Gen-Z audience not reachable via Meta
- Pinterest Shopping is underpriced relative to intent (high purchase-intent audience)
- Multi-platform dynamic ads reduce dependency on any single platform

### Cons
- Channable adds cost + complexity vs. native feed management
- Each platform has different catalog spec requirements (GTIN, image size, title length)
- Attribution across 4 platforms without MTA layer creates significant double-counting
- TikTok Shop ads require TikTok seller account (not available in all markets)
- Pinterest Shopping has limited scale outside US/UK/DE markets

### Not For
Small-catalog brands (<100 SKUs); B2B; service businesses; Russian-market-only (Pinterest/TikTok Shop penetration is low in RU).

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 8 | Multi-platform reach maximizes retargeting coverage |
| Attribution Quality | 5 | Heavy double-counting without MTA layer |
| Fraud Resistance | 6 | Platform-native fraud controls + ClickCease for Google |
| Cost | 6 | Channable adds meaningful cost; justified for 1K+ SKUs |
| Scalability | 9 | Designed for large catalog + multi-market scale |
| Cross-Channel Coherence | 6 | Channable unifies feed; attribution still siloed |

---

## Variant 10: Local Business Retargeting

### Name
**Local Business Retargeting** — Google Business Profile + local display via DV360 Audience Targeting + GA4 Store Visits + geofenced retargeting. For brick-and-mortar with physical conversion goals.

### Best For
Local service businesses, restaurant chains, fitness studios, auto dealerships, and retail stores with physical locations. Conversion goal is in-store visit or local service booking, not online purchase.

### Stack

| Layer | Tool |
|-------|------|
| Local Presence | Google Business Profile (GBP) + Yandex Business (RU) |
| Store Visit Attribution | GA4 Store Visits + Google Ads Store Visit Conversions |
| Local Display Retargeting | DV360 Audience Targeting (geo radius + local intent) |
| Search Retargeting | Google Ads RLSA (local keyword + site visitor combo) |
| Geofencing | Foursquare Attribution (US/Global) or Getintent (RU) |
| Call Tracking | CallRail (Global) or Calltouch (RU) |
| CRM | HubSpot Local (small business) or Bitrix24 (RU) |
| Review Management | Podium or Reputa (RU reviews aggregator) |

### Data Flow

```
Customer visits local search (Google Maps / Yandex Maps)
    │
    ├─► GBP listing impression → "Get Directions" / "Call" click (tracked)
    │
    └─► Website visit (if clicked through)
            │
            ├─► GA4 tag fires → Google Ads remarketing audience
            └─► DV360 pixel → local display retargeting audience

Local Display Retargeting (DV360)
    ← Audience: website visitors + geo-radius targeting (1–5 km radius)
    ← Contextual: local news, community sites, local sports content
    → Display ads: "You visited us before — we have a new offer"

Geofencing (Foursquare / Getintent)
    ← Draws geofence around competitor locations or high-traffic areas
    → Serves mobile ads to people who entered competitor zones
    → Attribution: measures which ad-exposed users visited your location

CallRail / Calltouch
    ← Dynamic number insertion on site + ads
    → Attributes phone calls to specific ad campaign + keyword
    → Feeds offline conversion data back to Google Ads / Yandex Директ

Store Visit Conversions (Google Ads)
    ← GA4 signals + Google Maps location history (opted-in users)
    → Closes loop: ad impression → store visit measurement
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| DV360 (min managed spend + tech fee) | $2,000/mo minimum |
| GA4 + Google Ads (standard) | Free (within Google ecosystem) |
| Foursquare Attribution | $500–$2,000/mo |
| CallRail (5 numbers) | $75/mo |
| Calltouch RU (10 numbers) | ₽5,990/mo |
| Podium (reviews + messaging) | $300/mo |
| **Stack overhead (excl. spend)** | **$875–$2,375/mo (2026)** |

### Pros
- GBP + store visit conversions close the online-to-offline attribution gap
- Geofencing competitor locations is a powerful local competitive tactic
- DV360 geo-radius targeting is more precise than standard Google Display
- CallRail/Calltouch make phone calls attributable (critical for local services)
- Podium adds review-driven trust signal to retargeting audience

### Cons
- DV360 minimum spend and complexity is overkill for single-location businesses
- Store Visit Conversions only work for businesses with sufficient footfall (Google threshold: ~50+ weekly visits in a geo)
- Foursquare Attribution requires panel-based methodology (not deterministic)
- Limited scale: local market caps retargeting audience size
- No online conversion loop — unsuitable for e-commerce component

### Not For
Pure e-commerce; B2B; national/global brands; any business without physical locations; Russian-only stack (Foursquare minimal RU coverage — use Getintent + Yandex Business instead).

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 6 | Hard to measure true ROAS for in-store visits |
| Attribution Quality | 6 | Store visits + CallRail close key gaps; still probabilistic |
| Fraud Resistance | 7 | Local display fraud is lower than open-web programmatic |
| Cost | 5 | DV360 minimum spend is proportionally high for small local businesses |
| Scalability | 4 | Bounded by physical location footprint |
| Cross-Channel Coherence | 6 | GBP + GA4 + DV360 reasonably integrated via Google ecosystem |

---

## Variant 11: Event-Based Remarketing B2B

### Name
**Event-Based Remarketing B2B** — HubSpot CRM + LinkedIn Matched Audiences + Demandbase ABM + Meta Custom Audiences from CRM. Retargeting anchored on account-level intent signals, not pixel-level cookie pools.

### Best For
B2B SaaS companies ($1M+ ARR), enterprise software vendors, and professional services firms targeting named accounts. Conversion cycles are long (90–180 days); retargeting must be persistent and account-aware.

### Stack

| Layer | Tool |
|-------|------|
| CRM / Marketing Hub | HubSpot (Marketing Hub Pro/Enterprise) |
| Primary B2B Retargeting | LinkedIn Matched Audiences (contact + account list upload) |
| ABM Platform | Demandbase (account-level intent + ad activation) |
| Meta B2B Retargeting | Meta Custom Audiences from HubSpot CRM (decision-maker persona) |
| Content Distribution | LinkedIn Thought Leader Ads + Document Ads |
| Attribution | HubSpot Revenue Attribution (multi-touch) + LinkedIn Attribution |
| Fraud | LinkedIn built-in (verified professional identity) + Demandbase IVT filtering |
| Intent Data | Bombora (Company Surge) → Demandbase → HubSpot workflow |

### Data Flow

```
Website Visitor / Form Fill / Event Registrant
    │
    ├─► HubSpot CRM (contact record created/updated)
    │       Properties: company, title, lifecycle stage, deal stage
    │
    └─► HubSpot tracking code → GA4 → LinkedIn Insight Tag

HubSpot → LinkedIn Matched Audiences
    ← Contact list export (hashed email) → LinkedIn CIAM match (~50–70% match rate)
    → LinkedIn ads target matched contacts by lifecycle stage:
        - MQL: Thought Leadership content ads
        - SQL: Demo / case study retargeting
        - Opportunity: ROI / competitive ads

Demandbase ABM
    ← Bombora Intent: companies researching relevant topics (e.g., "CRM software") spike detected
    ← IP-to-account resolution: site visitors → company identified (no cookie required)
    → Account-level retargeting: all employees at target account see coordinated ads
    → HubSpot workflow: high-intent account → alert sales rep → create task

Meta Custom Audiences (B2B)
    ← HubSpot → Meta Business Manager (hashed email list sync)
    ← Persona targeting: C-suite / VP titles at companies matching ICP
    → LinkedIn content repurposed as Facebook video retargeting

Attribution
    HubSpot: First-touch, Last-touch, Linear, U-shaped, W-shaped (all configurable)
    Demandbase: account-level pipeline influence report
    LinkedIn: view-through + click attribution for sponsored content
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| HubSpot Marketing Hub Enterprise | $3,600/mo |
| Demandbase (ABM platform) | $2,000–$5,000/mo |
| Bombora Company Surge | $1,500–$3,000/mo |
| LinkedIn Ads spend | $3,000–$30,000/mo (variable) |
| Meta B2B retargeting spend | $500–$3,000/mo (variable) |
| **Stack overhead (excl. spend)** | **$7,100–$11,600/mo (2026)** |

### Pros
- LinkedIn Matched Audiences is the highest-precision B2B retargeting available
- Demandbase IP-to-account resolution works post-cookie (no pixel dependency)
- HubSpot multi-touch attribution closes the loop between marketing spend and pipeline
- Bombora intent data enables proactive retargeting before contact is made
- LinkedIn professional identity verification eliminates most bot fraud

### Cons
- LinkedIn CPM is 5–10x higher than Meta (but audience precision justifies it in B2B)
- HubSpot Enterprise is expensive; only justified at $3M+ ARR
- Demandbase has minimal RU/CIS market coverage
- Meta B2B targeting is imprecise compared to LinkedIn (job title targeting unreliable)
- Bombora requires US/Global company data; weak for RU/APAC markets

### Not For
B2C; SMB advertisers; Russian-market B2B (use Bitrix24 + СБИС + LinkedIn limited RU reach instead); any business with <3-month sales cycles.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 7 | Long cycle makes ROAS measurement difficult; pipeline influence is the real KPI |
| Attribution Quality | 8 | HubSpot multi-touch + Demandbase account-level = best B2B attribution |
| Fraud Resistance | 9 | LinkedIn verified identity + Demandbase IVT = minimal fraud |
| Cost | 3 | Most expensive stack after Enterprise Attribution-First |
| Scalability | 6 | LinkedIn audience pools are small; ABM is inherently account-limited |
| Cross-Channel Coherence | 8 | HubSpot as CRM hub unifies all touchpoints |

---

## Variant 12: Post-Cookie Identity-Graph Stack

### Name
**Post-Cookie Identity-Graph Stack** — Hightouch (reverse-ETL) + LiveRamp RampID + DV360 + Criteo. First-party data resolved to universal ID graph, activated across open web without third-party cookies.

### Best For
Large enterprise retailers and publishers operating in cookie-deprecation-complete environments (Chrome + Firefox + Safari). Requires existing first-party data asset (100K+ hashed emails or phone numbers) to be viable.

### Stack

| Layer | Tool |
|-------|------|
| Identity Resolution | LiveRamp RampID (universal identity spine) |
| Customer Data Activation | Hightouch (reverse-ETL: data warehouse → ad platforms) |
| Data Warehouse | Snowflake or BigQuery (stores first-party profiles + event data) |
| Open-Web Retargeting | DV360 (LiveRamp Authenticated Traffic Solution — ATS) |
| Commerce Retargeting | Criteo (LiveRamp integration — Commerce Audiences) |
| Social | Meta CAPI (hashed email → Meta's own graph, not RampID) |
| Email | Iterable or Braze (Hightouch audience sync) |
| Fraud | IAS + HUMAN Security (pre-bid, integrated with DV360) |
| Consent Management | OneTrust (GDPR/CCPA consent signals to LiveRamp) |

### Data Flow

```
First-Party Data Asset
    (purchases, registrations, subscriptions, loyalty — hashed email/phone)
    │
    ▼
Data Warehouse (Snowflake / BigQuery)
    ├─► dbt models: unify customer profiles, compute segments, LTV scoring
    └─► Hightouch reads segments and syncs to destinations

LiveRamp RampID Resolution
    ← Ingests hashed emails/phones from warehouse (via Hightouch)
    → Resolves to RampID (pseudonymous, cross-device, cookieless ID)
    → RampID distributed to DV360 + Criteo via LiveRamp Data Marketplace

DV360 (Authenticated Traffic Solution — ATS)
    ← Publishers with ATS integration pass RampID in bid stream
    ← DV360 matches against LiveRamp audience segment
    → Cookieless retargeting ad served to matched user on publisher site

Criteo (LiveRamp Integration)
    ← Criteo Shopper Graph enriched with LiveRamp-matched audiences
    → Dynamic product ads served cookieless on Criteo network

Post-Cookie Attribution
    ← Hightouch syncs conversion events (purchases) back to warehouse
    ← LiveRamp matches conversion IDs to impression IDs
    → Closed-loop attribution without cookies: impression → conversion linkage via RampID

Consent Layer (OneTrust)
    ← User consent signals passed to LiveRamp via Consent Transparency Framework
    → Non-consented users excluded from RampID resolution (GDPR compliance)
```

### Cost

| Item | Cost (2026) |
|------|-------------|
| LiveRamp (ATS + Distribution) | $5,000–$15,000/mo |
| Hightouch (Enterprise) | $2,000–$5,000/mo |
| Snowflake / BigQuery | $500–$2,000/mo |
| DV360 (managed + tech fee) | $3,000–$10,000/mo |
| Criteo Commerce Growth | $3,000–$8,000/mo |
| IAS + HUMAN Security | $1,500–$4,000/mo |
| OneTrust (GDPR/CCPA platform) | $500–$1,500/mo |
| **Stack overhead (excl. spend)** | **$15,500–$45,500/mo (2026)** |

### Pros
- Only stack that is fully post-cookie-proof at the infrastructure level (not adaptation, native design)
- LiveRamp RampID covers ~90% of US authenticated digital population (2026 panel)
- DV360 ATS integration enables open-web retargeting without any third-party cookies
- Consent-aware by design: OneTrust signals flow through LiveRamp pipeline
- Cross-device resolution without fingerprinting (compliant with Apple/Chrome privacy policies)
- Closed-loop impression-to-conversion attribution via RampID graph

### Cons
- Extremely high cost — viable only for Fortune 500 / top DTC brands
- LiveRamp ATS publisher penetration is ~60% of premium inventory (not universal)
- Requires 6–12 months implementation and data engineering investment
- RampID match rates degrade in markets with low authenticated traffic (RU, APAC)
- Not viable for small first-party data assets (<100K contacts)
- Snowflake/BigQuery data engineering is a hard requirement

### Not For
SMBs; startups; Russian-market operations (LiveRamp has minimal CIS publisher coverage); any business without substantial first-party data and data engineering resources.

### 6-Axis Scoring

| Axis | Score (1–10) | Note |
|------|-------------|------|
| ROAS | 8 | Cookieless targeting maintains reach post-deprecation; some scale loss vs. cookie era |
| Attribution Quality | 10 | Closed-loop via RampID is the gold standard for post-cookie attribution |
| Fraud Resistance | 10 | HUMAN + IAS pre-bid + authenticated traffic = lowest IVT rate available |
| Cost | 1 | Most expensive stack available; enterprise-exclusive |
| Scalability | 8 | Global scale; limited by RampID publisher coverage in non-US markets |
| Cross-Channel Coherence | 9 | RampID as universal spine + Hightouch reverse-ETL = near-perfect coherence |

---

## Comparison Table

| # | Variant | ROAS | Attribution | Fraud Resist. | Cost | Scalability | Cross-Channel | Total /60 |
|---|---------|------|-------------|---------------|------|-------------|---------------|-----------|
| 1 | Meta Dynamic + Google E-com | 8 | 6 | 6 | 8 | 7 | 6 | **41** |
| 2 | Criteo-Centric D2C | 7 | 6 | 8 | 5 | 8 | 5 | **39** |
| 3 | Yandex + Admitad (RU) | 7 | 6 | 5 | 8 | 6 | 5 | **37** |
| 4 | Affiliate-Only CPA | 6 | 3 | 4 | 7 | 8 | 2 | **30** |
| 5 | Arbitrage Traffic Stack | 7 | 2 | 3 | 9 | 8 | 1 | **30** |
| 6 | Enterprise Attribution-First | 9 | 10 | 9 | 3 | 10 | 10 | **51** |
| 7 | Tracker-Neutral Affiliate Agency | 6 | 4 | 7 | 8 | 7 | 4 | **36** |
| 8 | Email Retargeting Direct-Response | 9 | 7 | 9 | 8 | 6 | 7 | **46** |
| 9 | Dynamic Catalog 1000+ SKUs | 8 | 5 | 6 | 6 | 9 | 6 | **40** |
| 10 | Local Business Retargeting | 6 | 6 | 7 | 5 | 4 | 6 | **34** |
| 11 | Event-Based B2B Remarketing | 7 | 8 | 9 | 3 | 6 | 8 | **41** |
| 12 | Post-Cookie Identity-Graph | 8 | 10 | 10 | 1 | 8 | 9 | **46** |

---

## Selection Guide

### By Business Type

| Business Type | Recommended Variant | Why |
|--------------|--------------------|----|
| D2C e-com, Shopify, <1K SKUs | Variant 1 (Meta + Google) | Fastest setup, proven ROAS, native Shopify integration |
| D2C e-com, 1K+ SKUs | Variant 9 (Dynamic Catalog) | Feed sync hub required for catalog scale |
| Mid-market retail, high AOV | Variant 2 (Criteo-Centric) | Criteo Shopper Graph adds open-web reach beyond Meta |
| Email-heavy subscription DTC | Variant 8 (Email Retargeting) | Highest ROAS channel for repeat-purchase brands |
| Performance / lead-gen agency | Variant 7 (Tracker-Neutral Agency) | Multi-network management without lock-in |
| B2B SaaS enterprise | Variant 11 (Event-Based B2B) | LinkedIn + Demandbase ABM is the B2B standard |
| Enterprise DTC ($5M+/mo) | Variant 6 (Attribution-First) | MTA accuracy justifies cost at this scale |
| Post-cookie pioneers | Variant 12 (Identity-Graph) | Future-proof; requires large 1P data asset |
| Local brick-and-mortar | Variant 10 (Local Business) | Store visit attribution + geofencing |
| Russian e-com / services | Variant 3 (Yandex + Admitad) | RU-native tools, payment methods, ФЗ-152 compliant |
| CPA arbitrage operators | Variant 5 (Arbitrage Traffic) | Lowest overhead; highest risk |
| Pure affiliate advertiser | Variant 4 (Affiliate-Only CPA) | Zero media spend risk; fraud management required |

### By Budget

| Monthly Stack Budget (excl. spend) | Recommended Start |
|------------------------------------|------------------|
| Under $500/mo | Variant 1, 3, 4, or 5 |
| $500–$1,500/mo | Variant 7, 8, or 9 |
| $1,500–$5,000/mo | Variant 2 or 10 |
| $5,000–$15,000/mo | Variant 6 or 11 |
| $15,000+/mo | Variant 12 |

### By Post-Cookie Readiness

| Readiness Level | Variants |
|----------------|---------|
| Fully post-cookie native | 6, 8, 11, 12 |
| Mostly ready (CAPI + 1P) | 1, 2, 3, 9 |
| Partial (S2S but no identity) | 7, 10 |
| Not ready (pixel/cookie dependent) | 4, 5 |

---

## 🇷🇺 Russian-Market Deep Picks

### Primary Choice: Variant 3 — Yandex + Admitad Performance

Для российского рынка Вариант 3 является наиболее полным и практичным стеком. Яндекс Директ ретаргетинг через Метрику-аудитории покрывает основную часть RU-интернета. Смарт-баннеры — нативный аналог Meta Dynamic Product Ads, работающий без зависимости от Meta/Google. Admitad с 800K+ вебмастеров обеспечивает CPA-охват в недорогой e-com и финансовых вертикалях.

**Ключевые RU-специфичные факторы:**

- **Calltouch** критичен: телефонные конверсии составляют 30–60% всех конверсий в российском e-com и услугах; без call tracking attribution неполный
- **ФЗ-152 и 149-ФЗ**: все данные должны хранится на серверах РФ → UniSender / SendSay вместо Klaviyo; AmoCRM / Bitrix24 вместо HubSpot
- **Yandex Business (бывш. Яндекс.Справочник)** = обязательный компонент для локального ретаргетинга и SEO в Яндекс.Картах
- **Рекомендуемые RU CPA-сети** по вертикали: Admitad (общий e-com), ActionPay (финансы, страхование), Где Слон? (малый e-com), Leads.su (лидогенерация)
- **Волюм vs Keitaro**: Keitaro self-hosted предпочтительнее для RU-операторов с учётом нестабильности облачного доступа к Voluum

**Стек расширения для среднего RU-бизнеса ($100K+/mo выручка):**

1. Вариант 3 как база
2. Добавить Telegram Ads (ретаргетинг по базе контактов / custom audiences) — CPM существенно ниже VK и Яндекса
3. myTarget (ВКонтакте + Одноклассники + Mail.ru) как третий канал
4. Roistat как единый attribution dashboard поверх всех каналов

**Типичная воронка ретаргетинга в RU e-com:**

```
Посетитель сайта (не купил)
    ↓ 1–3 дня: Яндекс Директ ретаргетинг (ТГО + Смарт-баннеры)
    ↓ 3–7 дней: myTarget ретаргетинг (ВКонтакте)
    ↓ 7–14 дней: Telegram Ads (если собран контакт)
    ↓ 14–30 дней: UniSender email (если email в базе)
    → Конверсия или исключение из аудитории
```

---

### Secondary RU Pick: Variant 7 адаптированный для агентства (RU)

Для российских performance-агентств RedTrack заменяется на Keitaro self-hosted + Binom. CPA-сети: Admitad + CityAds + ActionPay. Calltouch обязателен для клиентов из услуг. Интеграция с AmoCRM/Bitrix24 через API для передачи offline-конверсий обратно в Яндекс Директ.

---

## 🌍 Global-Market Deep Picks

### Tier 1: High-Growth D2C (Global) — Variant 1 → Variant 8 Evolution Path

Для глобального D2C-бренда на этапе 0→$1M ARR оптимальный путь:

**Phase 1 ($0–$50K/mo spend):** Вариант 1 (Meta + Google) — самый быстрый старт, доказанный ROAS, нативная Shopify интеграция. Добавить Triple Whale с первого месяца для отслеживания blended ROAS.

**Phase 2 ($50K–$200K/mo spend):** Добавить Вариант 8 (Email Retargeting) поверх — Klaviyo + Flocktory + Meta CAPI from email list. Email retargeting стоит в 3–5x дешевле paid при той же аудитории.

**Phase 3 ($200K+/mo spend):** Перейти к Варианту 6 (Enterprise Attribution-First) — Rockerbox + Segment + Census. В этой точке 1–2% улучшение в attribution accuracy стоит $50K–$200K в год.

---

### Tier 2: Enterprise Post-Cookie Pioneer — Variant 12

Для крупных глобальных ритейлеров и паблишеров, завершивших migration away от third-party cookies, Вариант 12 — единственная long-term sustainable архитектура. LiveRamp RampID к 2026 году покрывает ~90% US authenticated web traffic; ATS-интеграция с DV360 делает cookieless retargeting практически неотличимым от cookie-based по reach в US/UK/EU рынках.

**Критический порог для Варианта 12:** Минимум 100K hashed emails / phone numbers в first-party базе для приемлемого match rate. Ниже этого — ROI на LiveRamp не оправдан; используйте Вариант 8 (email retargeting) как bridge.

---

### Tier 3: B2B Global — Variant 11

LinkedIn Matched Audiences + Demandbase — стандарт для глобального B2B SaaS. **Ключевое отличие от конкурентов:** использование Bombora intent data для опережающего ретаргетинга — таргетировать аккаунт ДО того, как он посетил ваш сайт, на основании intent-сигналов на третьих ресурсах. Это меняет retargeting из реактивного инструмента в проактивный.

**Global B2B Stack Evolution:**

| ARR | Primary Stack | Addition |
|-----|--------------|----------|
| $0–$1M | LinkedIn Insight Tag + HubSpot Free | Manual list uploads |
| $1M–$3M | Variant 11 base (HubSpot Pro + LinkedIn matched) | Bombora intent |
| $3M–$10M | Full Variant 11 + Demandbase | 6sense (predictive) |
| $10M+ | Variant 6 + Variant 11 combined | Full enterprise suite |

---

### Post-Cookie Readiness Roadmap (Global, 2026)

Chrome completed third-party cookie deprecation in Q1 2025. The market has bifurcated:

| Approach | Maturity | Recommended |
|----------|----------|-------------|
| Meta CAPI (server-side events) | Production-ready | Yes — mandatory |
| Google Enhanced Conversions | Production-ready | Yes — mandatory |
| LiveRamp RampID / ATS | Production-ready | Yes for enterprise |
| Google Privacy Sandbox Topics API | Early adoption | Test, not primary |
| Fingerprinting (browser) | Banned / degraded | No |
| Third-party cookies | Deprecated in Chrome | No |

**Minimum viable post-cookie readiness for any global stack (2026):**
1. Meta CAPI with server-side event dedup (event_id matching)
2. Google Enhanced Conversions (hashed email on all conversion events)
3. First-party email capture strategy (pop-up + loyalty + checkout)
4. Customer Match lists in both Meta and Google updated weekly
