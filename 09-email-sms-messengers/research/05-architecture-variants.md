# Email / SMS / Messengers — Architecture Variants (Wave 05)

**Channel:** 09 — Email / SMS / Messengers  
**Wave:** 05 — End-to-End Direct-Channel Architecture Stacks  
**Date:** April 2026  
**Research basis:** Waves 01–04 (tools, APIs/libraries, templates, guides/methodologies)

---

## Overview

Modern direct-channel marketing operates across three distinct architectural layers that must work in concert: the **data/CDP layer** (who your audience is, what they did, what they're worth), the **orchestration layer** (when and how to trigger messages, sequences, branching, suppression), and the **channel delivery layer** (ESP, transactional mailer, SMS gateway, WhatsApp/Telegram BSP, push provider). These layers communicate via events — a purchase triggers a Klaviyo flow, a churn signal fires a Braze canvas, a support ticket resolved sends a Customer.io transactional email. The key architectural decision is whether you buy a vertically integrated platform (Klaviyo, Braze, Iterable) that owns all three layers, or assemble best-of-breed components connected by a CDP (Segment, mParticle, RudderStack). Integrated platforms trade flexibility for velocity; assembled stacks trade vendor lock-in for maximum control, at the cost of significant engineering time.

The Russian market operates as a distinct ecosystem. Global platforms — Klaviyo, Braze, ActiveCampaign — either lack Russian-language infrastructure (IP ranges, local SPF/DKIM records, Yandex.Mail deliverability optimization) or were effectively cut off post-2022. The dominant Russian stack centers on **Mindbox** (CDP + orchestration), **Unisender** / **SendPulse** / **Sendsay** (ESP), **Wazzup24** / **Salebot** (WhatsApp/Telegram routing), **SMS.ru** / **SMSint** (SMS), and **Push.world** / **Pushover** (push). Compliance differs too: Russia requires **ERID** (Electronic Registration Identifier for Advertising) on commercial messages under the amended Federal Law No. 38-FZ on Advertising (2023 enforcement), while global sends into EU must satisfy GDPR opt-in, and all bulk senders to Gmail/Yahoo must meet the **February 2024 bulk-sender mandates** (SPF+DKIM+DMARC, one-click unsubscribe List-Unsubscribe-Post, sub-0.3% spam rate). These compliance requirements are not optional — they are hard architectural constraints that must be baked in at the data and delivery layers, not bolted on later.

---

## Decision Matrix

| # | Variant | Best For | Monthly Cost (2026) | Complexity | Compliance Profile |
|---|---------|---------|---------------------|------------|-------------------|
| 1 | Klaviyo-Only E-commerce Shopify | DTC / Shopify e-com | $500–$3,000 USD | Low | Gmail/Yahoo Feb-2024 native |
| 2 | ActiveCampaign Mid-Market B2B | B2B SaaS / agencies | $300–$1,200 USD | Medium | Gmail/Yahoo, GDPR via consent fields |
| 3 | Enterprise Braze Multi-Channel | Enterprise, high volume | $5,000–$25,000 USD | High | SOC 2 / GDPR / CCPA native |
| 4 | Iterable Retail Omnichannel | Retail, loyalty, mobile | $2,500–$15,000 USD | High | GDPR / CCPA; iOS ATT aware |
| 5 | Mindbox + Unisender + Wazzup (RU) | Russian retail / e-com | ₽80,000–₽250,000 RUB | Medium | ERID, 38-FZ, Yandex.Mail optimized |
| 6 | Customer.io Product-Led | PLG SaaS, developer tools | $400–$2,500 USD | Medium | Gmail/Yahoo, GDPR via Segment |
| 7 | Open-Source Self-Hosted | Budget / privacy-first / EU | $80–$300 USD (infra) | Very High | Full control; GDPR by design |
| 8 | Telegram-First Community-Led (RU) | RU B2C / community | ₽15,000–₽60,000 RUB | Low-Medium | ERID on ads; Telegram ToS |
| 9 | WhatsApp Commerce LatAm/MENA | LatAm, MENA, SEA e-com | $300–$1,500 USD | Medium | WhatsApp Commerce Policy |
| 10 | Email-First Startup <$100/mo | Early-stage, bootstrapped | $20–$100 USD | Very Low | Manual Gmail/Yahoo compliance |
| 11 | iOS-ATT-Friendly Post-Cookie | Mobile-first, post-ATT world | $600–$3,000 USD | High | ATT, GDPR, Meta CAPI server-side |
| 12 | Mindbox Retail End-to-End (RU) | Russian retail enterprise | ₽200,000–₽600,000 RUB | High | ERID, 38-FZ, DLP, full RU stack |

---

## Variant 1: Klaviyo-Only E-Commerce Shopify

### Name
**Klaviyo-Only E-Commerce Shopify Stack**

### Best For
Direct-to-consumer (DTC) brands running on Shopify; fashion, beauty, supplements, home goods, food/beverage. Revenue $1M–$50M/yr. Primary audience: US, UK, AU, EU.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| E-commerce | Shopify Plus / Basic | Order, product, customer data source |
| Marketing automation + ESP | Klaviyo | Email flows, segmentation, campaigns, A/B test |
| Transactional email | Klaviyo transactional (or Klaviyo + Postmark fallback) | Order confirms, receipts, shipping |
| SMS | Attentive | SMS flows, abandoned cart, back-in-stock |
| Loyalty | Smile.io | Points, referrals; events feed into Klaviyo |
| Push (web) | Klaviyo web push (beta 2026) or PushOwl | Abandoned browse, price drop |
| Reviews | Okendo / Yotpo | Review request flows triggered from Klaviyo |
| Attribution | Klaviyo Attribution + Triple Whale | Revenue attribution per channel |
| Data/CDP | Klaviyo profiles (native) + Shopify customer data | No external CDP needed at this scale |

### Data Flow

```
Shopify event (order/browse/cart)
        │
        ▼
Klaviyo native Shopify integration (real-time sync)
        │
        ├──▶ Email flow triggered (abandoned cart, welcome, winback)
        │
        ├──▶ Attentive webhook → SMS sequence
        │
        ├──▶ Smile.io points event → Klaviyo segment update
        │
        └──▶ Triple Whale → revenue attribution dashboard
```

1. Shopify sends every order/cart/browse event to Klaviyo via native connector (real-time, <30s delay).
2. Klaviyo profile is enriched with purchase history, CLV, predicted next purchase.
3. Flow triggers fire: abandoned cart (20min, 1h, 24h), post-purchase (3d, 14d), winback (60d, 90d).
4. SMS flows in Attentive are triggered via Klaviyo webhook or Attentive's own Shopify connector.
5. Smile.io fires loyalty events (points earned, tier up) into Klaviyo via API; triggers reward emails.
6. Triple Whale cross-references Klaviyo email clicks + Attentive SMS clicks against Shopify revenue.

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| Klaviyo (50k contacts, email + SMS) | $400–$700 |
| Attentive SMS (10k subs, ~50k sends/mo) | $300–$600 |
| Smile.io Starter | $49 |
| Triple Whale | $129–$249 |
| Okendo | $29–$299 |
| **Total** | **$900–$1,900** |

*Note: Klaviyo pricing is contact-volume-based; 100k contacts reaches $800–$1,400/mo email alone.*

### Compliance
- Gmail/Yahoo Feb-2024 bulk-sender: native — Klaviyo auto-configures DKIM, manages List-Unsubscribe-Post header, suppresses unsubscribers.
- CAN-SPAM: handled via Klaviyo footer compliance settings.
- GDPR: requires opt-in consent field + Klaviyo GDPR consent form; not automatic.
- SMS: Attentive manages TCPA opt-in double-confirm; keyword STOP/HELP handled.

### Pros
- Native Shopify integration — zero engineering for core flows.
- Klaviyo's ML-powered predictive CLV, churn score, and next-purchase date baked in.
- Single platform for email + SMS + analytics — one vendor, one support line.
- Largest library of Shopify-specific email templates in the industry.
- Attentive has industry-leading SMS deliverability and compliance.

### Cons
- Expensive at scale: 200k contacts costs $2,000+/mo for email alone.
- Klaviyo SMS lags Attentive in MMS richness and conversational flows.
- Zero native WhatsApp or Telegram support.
- Locked into Klaviyo's data model — migrating out is painful (flows, segments, profiles).
- Not suitable for complex B2B nurturing (no CRM-style deal tracking).

### Not For
B2B companies; non-Shopify platforms (requires custom integration effort); markets where WhatsApp is the dominant channel (MENA, LatAm, India); Russian-market companies.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 9 | Klaviyo IP reputation strong; dedicated IPs from 50k sends/day |
| Cost | 5 | Premium pricing; justified for $1M+ revenue brands |
| Velocity (time-to-live) | 9 | Shopify plugin install → first flow live in <1 day |
| Multi-channel Unity | 6 | Email + SMS unified; push/WA bolted on |
| Compliance | 8 | Feb-2024 native; GDPR needs configuration |
| Automation Depth | 8 | 200+ flow triggers; predictive branching; A/B within flows |

---

## Variant 2: ActiveCampaign Mid-Market B2B

### Name
**ActiveCampaign Mid-Market B2B Stack**

### Best For
B2B SaaS companies, professional services, agencies, consultancies. Deal cycles 30–120 days. 500–10,000 contacts. Revenue $500k–$10M. Teams without dedicated RevOps engineers.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| Marketing automation + ESP | ActiveCampaign | Email sequences, lead scoring, automation flows |
| CRM | HubSpot (Marketing Hub Free / Starter) or AC native CRM | Deal pipeline, contact ownership |
| Transactional email | Postmark | Receipts, password resets, notifications; guaranteed delivery |
| SMS | Twilio SMS (direct API) | Appointment reminders, deal alerts, nurture touchpoints |
| LinkedIn outreach | LinkedIn Sales Navigator + Expandi.io | Social warm-up + InMail sequences |
| Lead enrichment | Clearbit (now Breeze by HubSpot) or Clay | Company/role enrichment on form submit |
| Attribution | UTM + ActiveCampaign deal attribution + HubSpot reporting | Pipeline influenced by email |
| Data | ActiveCampaign contact model + HubSpot sync via native connector | Contact = source of truth in AC |

### Data Flow

```
Lead captured (form / ad / import)
        │
        ▼
ActiveCampaign contact created
        │
        ├──▶ Clearbit enrichment (company size, industry, title)
        │         │
        │         └──▶ Lead score update → segment tag
        │
        ├──▶ Welcome sequence (email day 1, 3, 7, 14)
        │
        ├──▶ Twilio webhook: SMS appointment reminder at Day 2
        │
        ├──▶ HubSpot deal created on positive reply (AC webhook → HubSpot API)
        │
        └──▶ LinkedIn Expandi sequence runs parallel (warm channel)
```

1. Form/ad submit → ActiveCampaign contact created in <1 min.
2. Clearbit API enriches: company revenue, headcount, industry, seniority.
3. Lead score computed: role match (+20), company size (+15), page visits (+5 each).
4. Score threshold hit → automation branches to "hot lead" sequence vs. "nurture track".
5. Twilio sends SMS for demo reminders or webinar alerts via AC webhook trigger.
6. HubSpot deal stage updates re-enter the AC automation: "Demo done" → follow-up sequence.
7. Postmark sends transactional SaaS product emails independently (no marketing mix risk).

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| ActiveCampaign Professional (2,500 contacts) | $149 |
| HubSpot Starter CRM | $20–$50 |
| Postmark (25k transactional/mo) | $15 |
| Twilio SMS (2k messages/mo) | $20–$40 |
| Clearbit / Breeze enrichment | $50–$200 |
| Expandi.io LinkedIn automation | $99 |
| **Total** | **$350–$550** |

### Compliance
- Gmail/Yahoo Feb-2024: ActiveCampaign manages DKIM/SPF, unsubscribe headers, bounce suppression. Must verify sending domain; warm up new domains manually.
- GDPR: AC has consent fields and GDPR mode; must configure double opt-in for EU contacts.
- LinkedIn: Expandi rate-limits by design to avoid LI bans (50 invites/day max).
- Twilio SMS: TCPA compliance for US numbers — must collect written consent; use Twilio's Messaging Service Compliance tools.

### Pros
- AC automation builder is the most powerful in its price tier — conditional waits, goal-based exits, deal-stage triggers.
- Native CRM avoids HubSpot dependency for smaller teams.
- Postmark separation keeps transactional reputation clean from marketing IP.
- Twilio direct API = maximum SMS flexibility (custom sender IDs, MMS, voice fallback).
- Best ROI for <5,000 contact B2B lists.

### Cons
- AC UI is dated; onboarding takes 1–2 weeks to master.
- No native WhatsApp or push channel.
- HubSpot + AC sync can lag and conflict on contact ownership.
- Twilio requires custom code (webhooks, Twilio Studio, or Zapier glue) — not no-code.
- LinkedIn automation (Expandi) violates LinkedIn ToS in strict reading; managed risk.

### Not For
High-volume e-commerce (use Klaviyo); enterprise requiring SSO/SCIM (use Braze/Iterable); RU-market companies; companies where WhatsApp is primary channel.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 7 | Shared IPs at base tier; dedicated available at $500+/mo |
| Cost | 8 | Best value in mid-market B2B segment |
| Velocity | 7 | Setup 3–5 days; custom Twilio integration +2 days |
| Multi-channel Unity | 5 | Email + SMS functional; social is parallel, not unified |
| Compliance | 7 | GDPR opt-in manual; CAN-SPAM/Feb-2024 auto |
| Automation Depth | 9 | Conditional branches, goal exits, CRM-triggered sequences |

---

## Variant 3: Enterprise Braze Multi-Channel

### Name
**Enterprise Braze Multi-Channel Stack**

### Best For
Large enterprises with 100k–10M users, multiple product lines, mobile apps, and dedicated MarTech/data engineering teams. Gaming, fintech, travel, streaming, telecom. Revenue $50M+.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| CDP / Data | Segment (Twilio) | Single customer profile; event routing to Braze |
| Marketing orchestration | Braze | Canvas journeys, A/B test, email, push, in-app, SMS |
| ESP (bulk email) | Braze Email | Managed IP pools; Mailjet for EU fallback |
| SMS | Braze SMS (via Sinch/Twilio carrier partnership) | Marketing + transactional SMS |
| Push | Braze Push (iOS APNs + Android FCM) + OneSignal (web push) | Mobile + web push unified |
| WhatsApp | Braze WhatsApp (Meta Business API via Braze partnership) | Conversational + broadcast |
| Transactional | Braze Transactional Email or SparkPost | Product-critical emails via separate IP |
| Attribution | Meta CAPI (server-side) + AppsFlyer + Braze Revenue Event | Cross-channel revenue attribution |
| Data warehouse | Snowflake / BigQuery ← Braze Currents | Full event export for BI |

### Data Flow

```
User action (app / web / product)
        │
        ▼
Segment Source (client-side + server-side)
        │
        ├──▶ Braze destination (identify + track events, real-time)
        │         │
        │         ├──▶ Canvas Journey: email → push → SMS cascade
        │         │
        │         ├──▶ WhatsApp broadcast (opt-in segment)
        │         │
        │         └──▶ In-app message at next app open
        │
        ├──▶ Snowflake (Segment data lake) → BI reporting
        │
        └──▶ Meta CAPI server event (purchase, registration) → ad optimization
```

1. Segment collects every client + server event; normalizes to Segment Spec.
2. Braze destination receives real-time user profile updates (LTV, last active, lifecycle stage).
3. Braze Canvas evaluates entry conditions every 15 minutes (near-real-time).
4. Message cascade: email → if not opened in 24h → push → if no click in 12h → SMS.
5. WhatsApp template messages broadcast to opted-in segment (Meta approval required per template).
6. Braze Currents stream raw events to Snowflake for attribution + BI dashboards.
7. Meta CAPI receives server-side purchase events for iOS ATT-resilient ad optimization.

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| Braze (1M MAU, full channels) | $15,000–$25,000 |
| Segment Team (1M MTUs) | $1,200–$3,000 |
| Snowflake (modest usage) | $500–$2,000 |
| AppsFlyer | $500–$2,000 |
| OneSignal web push | $99–$599 |
| **Total** | **$17,000–$32,000** |

*Braze is contract-based; enterprise discounts apply at >5M MAU. 2026 pricing indexed to 2025 base rates.*

### Compliance
- Gmail/Yahoo Feb-2024: Braze auto-configures List-Unsubscribe-Post, manages dedicated IP warm-up, provides deliverability consulting at enterprise tier.
- GDPR: Braze is certified under EU-US DPF; supports data deletion via REST API; DPA available.
- CCPA: Braze privacy controls support "do not sell" propagation.
- WhatsApp: Meta Business Policy compliance; template pre-approval mandatory; 24-hour session window rules enforced by Braze.
- SOC 2 Type II certified; HIPAA BAA available for health customers.

### Pros
- Most sophisticated Canvas journey builder on the market — multi-step, multi-channel, AI-driven send-time optimization.
- First-party WhatsApp integration via Meta's official Business API partner.
- Braze Currents (event streaming to warehouse) enables gold-standard attribution.
- Enterprise SLAs: 99.9% uptime, dedicated CSM, onboarding services.
- Braze AI features (2026): Winning Variant auto-rollout, Intelligent Timing, Predictive Churn native.

### Cons
- Cost is prohibitive for companies under $10M ARR.
- 3–6 month implementation for full value; requires MarTech engineer + Segment data eng.
- Segment adds significant cost and complexity; simpler alternatives (RudderStack OSS) exist.
- Braze pricing model (MAU-based) can spike unpredictably with viral growth.
- WhatsApp template approval adds 24–72h latency to new campaigns.

### Not For
Startups; B2B companies <10k contacts; any business without a data engineering capability; Russian-market primary (poor CIS infrastructure + post-2022 access issues).

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 10 | Dedicated IPs, deliverability team, ISP feedback loops |
| Cost | 2 | Enterprise pricing; ROI only at scale |
| Velocity | 4 | 3–6 month implementation; significant onboarding |
| Multi-channel Unity | 10 | Email + SMS + push + WhatsApp + in-app in single canvas |
| Compliance | 10 | SOC 2, GDPR, CCPA, HIPAA BAA all available |
| Automation Depth | 10 | Most sophisticated journey orchestration available |

---

## Variant 4: Iterable Retail Omnichannel

### Name
**Iterable Retail Omnichannel Stack**

### Best For
Mid-to-large retail and e-commerce brands with loyalty programs, mobile apps, and complex cross-channel attribution needs. Companies already using mParticle for mobile data. Revenue $10M–$200M.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| CDP / Mobile data | mParticle | Mobile + web event collection; identity resolution |
| Marketing orchestration | Iterable | Workflow builder, email, SMS, push, in-app |
| ESP | Iterable (SendGrid infrastructure) | Bulk marketing email |
| Transactional | SendGrid Transactional | Order confirms, shipping, receipts on separate IP |
| SMS | Iterable SMS (Twilio carrier) | Marketing sequences + transactional |
| Push | OneSignal (web) + Iterable push (mobile) | Omnichannel push |
| Paid retargeting | TikTok Conversions API + Meta CAPI | Server-side event sync for retargeting |
| Analytics | Amplitude + Iterable Analytics | Behavioral cohort analysis + campaign performance |
| Loyalty | LoyaltyLion or Yotpo Loyalty | Loyalty events back into Iterable workflows |

### Data Flow

```
Mobile / web event
        │
        ▼
mParticle (identity stitching — device + email + user_id)
        │
        ├──▶ Iterable user update (real-time event forwarding)
        │         │
        │         ├──▶ Email journey (welcome, abandoned, winback)
        │         ├──▶ Push notification (personalized, geo-triggered)
        │         ├──▶ SMS (opt-in subscribers only)
        │         └──▶ In-app message (next session)
        │
        ├──▶ Amplitude (behavioral analysis, cohort export)
        │
        └──▶ TikTok + Meta CAPI (server-side purchase event)
```

1. mParticle stitches anonymous device ID → known user_id → email on login/register.
2. Identity graph resolves cross-device journeys — cart on mobile, checkout on desktop, single profile.
3. Iterable receives enriched user profile; evaluates workflow entry conditions.
4. Cross-channel cascade: push first (cheapest) → email (if no open 24h) → SMS (high-value users only).
5. TikTok and Meta CAPI receive server-side events for attribution accuracy post-iOS-ATT.
6. Amplitude behavioral cohorts sync to Iterable as audience segments weekly.

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| Iterable (250k contacts, all channels) | $2,000–$5,000 |
| mParticle (500k MTUs) | $1,500–$3,000 |
| SendGrid transactional (100k sends/mo) | $89–$249 |
| OneSignal web push (100k subs) | $99 |
| Amplitude Growth | $995 |
| **Total** | **$4,700–$9,300** |

### Compliance
- Gmail/Yahoo Feb-2024: Iterable configures DKIM/DMARC/SPF; List-Unsubscribe-Post auto-appended; suppression list sync.
- iOS ATT: mParticle + server-side CAPI avoids ATT restrictions on attribution.
- GDPR: mParticle supports data subject requests; Iterable supports profile deletion API.
- CCPA: mParticle opt-out signals propagated across destinations.

### Pros
- mParticle best-in-class for mobile data collection and identity resolution.
- Iterable's Workflow Studio supports complex multi-path journeys with real user-data branching.
- Server-side CAPI integration solves iOS ATT attribution gap.
- Amplitude integration gives behavioral cohort → campaign feedback loop.
- Strong for loyalty-driven retail: points events, tier changes, birthday flows.

### Cons
- Two major platforms (mParticle + Iterable) = two vendor relationships, two pricing negotiations.
- Higher complexity than Braze's integrated approach at similar price.
- Iterable's AI features less mature than Braze in 2026.
- No native WhatsApp; requires custom Twilio integration.
- mParticle MTU pricing can be a shock for viral mobile apps.

### Not For
Pure B2B; companies without mobile app; markets where WhatsApp > push (MENA, LatAm); Russian market.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 8 | SendGrid infrastructure; dedicated IP available |
| Cost | 4 | Mid-high; justified for $20M+ retail brands |
| Velocity | 5 | 4–8 week implementation with mParticle |
| Multi-channel Unity | 8 | Email + SMS + push + in-app; WA missing |
| Compliance | 8 | ATT-resilient via mParticle; GDPR/CCPA supported |
| Automation Depth | 8 | Powerful workflow builder; good branching logic |

---

## Variant 5: Mindbox + Unisender + Wazzup (RU)

### Name
**Mindbox + Unisender + Wazzup24 Russian Mid-Market Stack**

### Best For
Russian e-commerce, retail, or subscription brands. Primary audience Russia + CIS. Revenue ₽50M–₽500M. Needs Yandex.Mail deliverability, Russian SMS carriers, WhatsApp via local BSP, and Telegram bot integration.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| CDP + orchestration | Mindbox | Segmentation, triggers, loyalty, personalization engine |
| ESP (marketing email) | Unisender | Bulk email; Yandex.Mail + Mail.ru optimized delivery |
| Transactional email | UniOne (by Unisender) or Sendsay | Order confirms, password resets; guaranteed delivery |
| SMS | SMS.ru or SMSint | Transactional + marketing SMS, Russian carriers |
| WhatsApp | Wazzup24 (official WhatsApp BSP) | WhatsApp marketing templates + dialog routing |
| Telegram | Telegram Bot API + Salebot.pro | Telegram bot sequences, broadcast, CRM sync |
| Push | Push.world or SendPulse push | Web push; VKontakte push |
| VK | VKontakte API / SMMplanner | VK messaging for under-35 audience |
| Attribution | Mindbox campaign analytics + Yandex.Metrica | CIS-market attribution |

### Data Flow

```
Purchase / site event (Bitrix24 / 1C / custom)
        │
        ▼
Mindbox CDP (customer profile unification)
        │
        ├──▶ Unisender: marketing email campaign (Mindbox segment export)
        │
        ├──▶ UniOne: transactional email (order confirm, shipping)
        │
        ├──▶ SMS.ru: transactional SMS (OTP, delivery status)
        │
        ├──▶ Wazzup24: WhatsApp template → dialog routing to manager
        │         │
        │         └──▶ Salebot CRM sync (WhatsApp chat → deal)
        │
        ├──▶ Telegram Bot: newsletter broadcast + support bot
        │
        └──▶ Push.world: web push re-engagement
```

1. Mindbox ingests events from website, 1C ERP, Bitrix24 CRM via REST API or native connectors.
2. Mindbox segments: RFM, lifecycle stage, product affinity, geographic region.
3. Mindbox triggers Unisender bulk sends via API on segment entry (not direct send — API integration).
4. Wazzup24 distributes WhatsApp business messages; incoming dialogs routed to sales team in Wazzup24 inbox or Salebot CRM widget.
5. Telegram bot handles FAQ, order status, promo code distribution via Salebot.pro no-code builder.
6. SMS.ru handles OTP, delivery notifications via Russian carrier aggregator (Beeline, MTS, Megafon).
7. Yandex.Metrica goals track email-to-conversion attribution in Yandex ecosystem.

### Cost (2026)

| Component | Monthly (RUB, 2026) |
|-----------|---------------------|
| Mindbox (50k active customers) | ₽45,000–₽80,000 |
| Unisender (100k emails/mo) | ₽3,500–₽8,000 |
| UniOne transactional (30k sends) | ₽2,000–₽4,000 |
| SMS.ru (5k SMS) | ₽2,500–₽5,000 |
| Wazzup24 (500 dialogs/mo) | ₽3,500–₽6,000 |
| Salebot.pro | ₽2,500 |
| Push.world | ₽2,000–₽4,000 |
| **Total** | **₽61,000–₽109,500** (~$670–$1,200 USD) |

### Compliance
- **ERID (38-FZ, 2023+):** All commercial email, SMS, and WhatsApp messages must carry ERID token issued by ОРД (Operator of Advertising Data). Unisender and Mindbox provide ERID embedding in message footers. Wazzup24 templates must include ERID in approved template text.
- **152-FZ (Personal Data):** All customer data must be stored on Russian servers. Mindbox, Unisender, SMS.ru are all data-localized. No foreign CDPs (Segment, mParticle) in this stack.
- **Anti-spam (FZ-38):** Opt-in required; unsubscribe link mandatory. Mindbox manages suppression lists.
- **WhatsApp Business Policy:** Template messages pre-approved by Meta; 24h session window for free-form messages. Wazzup24 manages compliance documentation.
- **Yandex.Mail deliverability:** Domain authentication (DKIM/SPF/DMARC) required for inbox delivery; Unisender provides dedicated IP pools with Yandex postmaster integration.

### Pros
- Full Russian data residency — compliant with 152-FZ.
- Mindbox is the most powerful RU-market CDP + orchestration platform; used by Lamoda, M.Video, Leroy Merlin.
- Wazzup24 is leading Russian WhatsApp BSP with native CRM integrations (AmoCRM, Bitrix24).
- SMS.ru aggregates all major Russian carriers; fallback routing included.
- Salebot handles Telegram bot + WhatsApp no-code without developer resources.
- ERID compliance tooling built into Unisender and Mindbox.

### Cons
- Mindbox pricing is high for companies under ₽100M revenue; minimum contract ~₽30,000/mo.
- No global coverage — cannot send to US/EU at scale with this stack.
- Mindbox → Unisender integration is API-based, not native; requires technical setup.
- WhatsApp template approval takes 24–72h and rejection rate is high for promotional content.
- Limited analytics beyond Mindbox + Yandex.Metrica (no Amplitude/Mixpanel equivalents in RU ecosystem at this level).

### Not For
Global-first companies; B2B SaaS; companies with EU/US primary audience; startups under ₽20M revenue (Mindbox pricing prohibitive).

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 9 | Yandex.Mail + Mail.ru optimized; RU carrier aggregation |
| Cost | 6 | High Mindbox base; value at ₽100M+ revenue |
| Velocity | 6 | 4–8 weeks to integrate Mindbox + all channels |
| Multi-channel Unity | 8 | Email + SMS + WA + TG + push all coordinated |
| Compliance | 10 | ERID, 152-FZ, 38-FZ fully addressed |
| Automation Depth | 9 | Mindbox trigger engine is enterprise-grade |

---

## Variant 6: Customer.io Product-Led

### Name
**Customer.io Product-Led Growth Stack**

### Best For
Product-led growth (PLG) SaaS companies, developer tools, B2B SaaS with product-triggered messaging. User counts 10k–500k. Focus on behavioral triggers: trial activation, feature adoption, churn prevention.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| CDP / data pipeline | Segment (Personas for audience) | Server-side event collection; user traits |
| Marketing automation + ESP | Customer.io | Behavior-triggered email, SMS, push, in-app |
| Transactional email | Postmark | Product emails (alerts, reports, receipts) on dedicated IP |
| SMS | Twilio (via Customer.io native integration) | High-value user SMS; activation nudges |
| Push (mobile) | Customer.io push (APNs/FCM) | Mobile product notifications |
| Push (web) | OneSignal (Customer.io webhook trigger) | Web push re-engagement |
| In-app | Customer.io In-App (2026 GA) | Tooltip, modal, banner inside product |
| Attribution | Segment + Customer.io campaign metrics | Email-to-trial-conversion, feature adoption |
| Data warehouse | BigQuery / Redshift ← Segment warehouses | SQL access to full event history |

### Data Flow

```
Product event (server-side or client SDK)
        │
        ▼
Segment Track() → Customer.io Destination
        │
        ├──▶ Campaign triggered by event:
        │       • "trial_started" → onboarding sequence (7 emails)
        │       • "feature_skipped_3x" → activation nudge email + in-app
        │       • "usage_drop_7d" → churn prevention email + SMS
        │       • "subscription_upgraded" → expansion upsell sequence
        │
        ├──▶ Postmark: product-critical transactional emails
        │       (password reset, invoice, API limit alert)
        │
        └──▶ Segment Warehouse → BigQuery (full behavioral analytics)
```

1. Every product action is a `track()` call to Segment — server-side for data integrity.
2. Segment forwards events to Customer.io; user profile updated with traits and event count.
3. Customer.io evaluates campaign entry conditions in real-time (<1 min for event-triggered).
4. Onboarding sequence: event-driven progression, not time-based — next email triggered by previous action or 48h timeout.
5. Churn prevention: Segment cohort of "usage drop >30% week-over-week" → Customer.io audience → daily campaign.
6. Postmark handles transactional emails independently — never in marketing IP pools.
7. BigQuery SQL queries on full event history enable custom attribution analysis.

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| Customer.io (50k profiles, all channels) | $450–$750 |
| Segment Team (50k MTUs) | $120–$300 |
| Postmark (50k transactional/mo) | $25–$74 |
| Twilio SMS (3k messages/mo) | $30–$60 |
| OneSignal web push (free tier) | $0–$99 |
| **Total** | **$625–$1,280** |

### Compliance
- Gmail/Yahoo Feb-2024: Customer.io auto-configures List-Unsubscribe-Post; dedicated IPs available at higher tiers; DKIM setup guided.
- GDPR: Customer.io supports data deletion API, consent attribute on profiles, DPA available; Segment also DPF certified.
- CCPA: Segment opt-out forwarding; Customer.io profile suppression API.
- CAN-SPAM: unsubscribe links auto-included; preference center available.

### Pros
- Most developer-friendly platform: full API, webhooks, Liquid templating, custom attributes.
- Event-driven progression (not time-based) is best-in-class for PLG onboarding sequences.
- Segment integration gives full behavioral context in every message.
- Postmark separation keeps transactional deliverability pristine.
- Pricing is MTU-based (not contact-count) — cost-efficient for large DB with low active users.
- Visual + code editor in same campaign — marketers and engineers both productive.

### Cons
- Less marketing-friendly than Klaviyo/ActiveCampaign — steeper learning curve for non-technical marketers.
- No native loyalty, reviews, or e-commerce plugins (built for product, not commerce).
- WhatsApp requires custom Twilio build.
- Customer.io in-app is 2026 GA but still less mature than Intercom.
- Segment adds cost; RudderStack OSS is free alternative but requires engineering.

### Not For
E-commerce DTC; non-SaaS businesses; teams without technical marketer or developer; Russian-market companies.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 8 | Dedicated IPs available; good reputation management |
| Cost | 8 | MTU pricing scales well for PLG with large inactive DB |
| Velocity | 7 | 1 week setup; Segment integration +3 days |
| Multi-channel Unity | 7 | Email + SMS + push + in-app; WA custom |
| Compliance | 8 | GDPR/CCPA well-supported; Feb-2024 native |
| Automation Depth | 9 | Event-driven logic is best-in-class for PLG |

---

## Variant 7: Open-Source Self-Hosted Stack

### Name
**Open-Source Self-Hosted Direct-Channel Stack**

### Best For
Privacy-first companies, EU companies with strict GDPR data-residency requirements, bootstrapped startups, agencies building on behalf of clients, teams with Deno/Node engineering capacity.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| Marketing automation + ESP | Mautic (self-hosted) | Email campaigns, lead scoring, forms, CRM-lite |
| Bulk email sender | Listmonk (self-hosted) | High-performance newsletter + broadcast email |
| SMTP relay | Postal (self-hosted) or Amazon SES | MTA with bounce/complaint tracking |
| SMS | Vonage / Twilio API (no platform layer) | Direct API SMS send |
| Messenger/multi-channel | Chatwoot (self-hosted) | WhatsApp, Telegram, email inbox; agent handoff |
| Push notifications | Novu (self-hosted) | Multi-channel notification orchestration OSS |
| Event bus | N8n (self-hosted) or Temporal | Workflow automation connecting all systems |
| CRM | Twenty CRM (self-hosted, open-source) | Contact management, deal pipeline |
| Analytics | Plausible (self-hosted) or Umami | Privacy-respecting web analytics |

### Data Flow

```
Web form / product event / CSV import
        │
        ▼
N8n workflow (trigger: webhook / schedule / form)
        │
        ├──▶ Mautic: contact created / segment update
        │         │
        │         └──▶ Email campaign sequence (Postal SMTP)
        │
        ├──▶ Listmonk: newsletter broadcast (SES or Postal)
        │
        ├──▶ Novu: SMS via Vonage + push via FCM
        │
        ├──▶ Chatwoot: WhatsApp / Telegram conversation inbox
        │
        └──▶ Twenty CRM: deal created / contact updated
```

1. N8n acts as the integration glue — every system is connected via webhooks or API calls in N8n flows.
2. Mautic handles automated email sequences (drip campaigns, lead nurturing) using its campaign builder.
3. Listmonk handles high-volume newsletter sends more efficiently than Mautic — purpose-built for broadcast.
4. Postal provides full SMTP with bounce tracking, DKIM signing, spam filter integration; or route through SES for deliverability.
5. Chatwoot receives WhatsApp messages via official WhatsApp Business API (still requires Meta BSP approval), routes to human agents or bots.
6. Novu orchestrates multi-channel notifications (SMS, push, in-app) via pluggable provider abstraction.

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| VPS hosting (4-core, 8GB, 2× for HA) | $40–$80 |
| Amazon SES (100k emails) | $10 |
| Twilio / Vonage SMS (2k messages) | $20–$40 |
| WhatsApp BSP fee (via 360dialog) | $20–$49 |
| Engineering time (amortized setup) | $500–$2,000 (one-time) |
| **Recurring total** | **$90–$180** |

### Compliance
- GDPR: Full data residency on your infrastructure; no third-party data processors unless explicitly added (SES, Twilio). Data deletion is database query. Best GDPR posture of any architecture listed.
- Gmail/Yahoo Feb-2024: Must configure DKIM/SPF/DMARC manually; Postal provides tooling. List-Unsubscribe-Post header must be added manually in Mautic/Listmonk templates.
- ERID (if needed for RU): Must add ERID to templates manually; no platform automation. Not recommended for RU-market heavy usage.
- CAN-SPAM / CASL: Manual implementation via template footers and Mautic unsubscribe handling.

### Pros
- Near-zero SaaS cost after setup ($80–$180/mo for full stack).
- Complete data ownership — no data leaves your infrastructure (except SES/Twilio API calls).
- No vendor lock-in; swap any component without data migration.
- GDPR gold standard — single-jurisdiction data residency.
- Unlimited contacts, sends, and automations — no pricing tiers to outgrow.

### Cons
- Massive engineering investment: 2–4 weeks to set up properly; ongoing DevOps required.
- Deliverability is self-managed — IP reputation, warming, bounce processing; real risk of inbox placement issues without expertise.
- No native mobile push (Novu abstracts it but still requires FCM/APNs developer accounts).
- Mautic UX is dated; steep learning curve for non-technical marketers.
- No support SLA — community support only for OSS components.
- WhatsApp still requires a Meta-approved BSP (360dialog, etc.) — not fully self-hosted.

### Not For
Non-technical teams; companies needing sub-week time-to-live; high-volume transactional email (>1M/mo) without strong deliverability engineering; companies that need vendor SLAs.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 5 | Self-managed IP reputation; high risk without expertise |
| Cost | 10 | Near-zero SaaS spend; infra cost only |
| Velocity | 2 | 3–6 weeks setup; requires DevOps and developer |
| Multi-channel Unity | 6 | All channels possible; integration is manual glue |
| Compliance | 10 | Best GDPR posture; full data residency |
| Automation Depth | 7 | Mautic + N8n cover most cases; less ML/AI than commercial |

---

## Variant 8: Telegram-First Community-Led (RU)

### Name
**Telegram-First Russian Community-Led Stack**

### Best For
Russian B2C brands, media companies, content creators, niche communities, influencer-backed businesses. Audience primarily 18–45, Telegram-native. No need for email-first approach.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| Primary channel | Telegram Channel (official) | Content broadcast; community anchor |
| Bot + automation | Telegram Bot API + Salebot.pro | Welcome flow, quiz, promo distribution, FAQ |
| CRM / subscriber DB | Salebot CRM or AmoCRM + Telegram integration | Subscriber database, funnel stages |
| Email (supplementary) | Unisender or SendPulse | Confirmations, receipts, non-Telegram nurture |
| WhatsApp | Wazzup24 (supplementary) | Users who prefer WhatsApp over Telegram |
| SMS | SMS.ru (transactional only) | OTP, critical alerts; no marketing SMS |
| Payments | Telegram Payments API + Stripe / YooKassa | In-bot purchase; no redirect to web |
| Analytics | Telemetr.io + Yandex.Metrica | Telegram channel analytics + UTM tracking |
| Advertising | Telegram Ads (official platform) + VK Ads | Channel growth acquisition |

### Data Flow

```
User discovers channel (Telegram Ads / organic / referral)
        │
        ▼
Joins channel → triggers Salebot welcome bot
        │
        ├──▶ Quiz / qualification flow (3 questions)
        │         │
        │         └──▶ Segment tag assigned in Salebot CRM
        │
        ├──▶ Promo sequence: Day 1 coupon → Day 3 content → Day 7 offer
        │
        ├──▶ Channel broadcasts (curated content 2–3×/week)
        │
        ├──▶ Telegram Payments: purchase inside bot
        │         │
        │         └──▶ Unisender: order confirm email (fallback)
        │
        └──▶ Telemetr.io: growth + engagement analytics
```

1. Telegram Ads or organic content drives users to channel.
2. Channel join triggers Salebot welcome bot via chat_member update webhook.
3. Salebot's no-code bot builder runs qualification quiz and assigns CRM tags.
4. Segmented broadcast campaigns sent to tagged subscriber groups (not whole channel).
5. Telegram Payments API processes purchases in-bot with YooKassa (Russia) or Stripe (CIS).
6. Order confirmation sent via Unisender email as fallback receipt.
7. Telemetr.io tracks channel subscriber growth, view rates, post engagement.

### Cost (2026)

| Component | Monthly (RUB, 2026) |
|-----------|---------------------|
| Salebot.pro (Pro plan) | ₽3,500 |
| Unisender (20k emails/mo) | ₽1,500 |
| Wazzup24 (100 dialogs) | ₽1,500 |
| SMS.ru (500 OTP) | ₽500 |
| Telemetr.io | ₽990 |
| Telegram Ads budget | ₽15,000–₽50,000 |
| **Total (excl. ads)** | **₽8,000–₽10,000** (~$85–$110 USD) |

### Compliance
- **ERID (38-FZ):** All paid promotion posts in Telegram channel must carry ERID. Telegram itself does not auto-insert ERID; must be added manually to post text or via Salebot automation.
- **152-FZ:** Salebot, Unisender, SMS.ru all data-resident in Russia. Telegram servers are outside Russia (legally grey zone; Roskomnadzor has not enforced blocking since 2020 unblock).
- **Telegram ToS:** Channel broadcasting is compliant; bot sequences with commercial intent must be opt-in. No mass unsolicited messages.
- **WhatsApp:** Wazzup24 manages template compliance for supplementary WA sends.

### Pros
- Lowest cost of any production-grade stack (₽8k–₽10k/mo excluding ad spend).
- Telegram channel + bot creates owned audience with zero algorithm risk (no Facebook/Instagram feed suppression).
- Salebot enables sophisticated bot flows without developer resources.
- In-bot purchases via Telegram Payments eliminate conversion drop-off from redirects.
- Community dynamics: channel members interact, share, refer — organic viral coefficient.

### Cons
- Telegram is RU/CIS-dominant; weak channel for global audiences.
- No email-first deliverability control; relies on Telegram infrastructure stability.
- Channel growth requires ongoing Telegram Ads budget or strong organic content.
- Telegram Ads minimum budget: €2/day (Telegram official ad platform).
- ERID manual insertion is error-prone; each paid post must be registered individually.
- No sophisticated segmentation by behavior beyond Salebot CRM tags.

### Not For
Global markets; B2B enterprise; companies with EU/US-primary audience; businesses requiring rich HTML email marketing; any use case where inbox placement metrics matter.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 8 | Telegram: 100% delivery to subscribers (no spam filter) |
| Cost | 10 | Ultra-low SaaS cost; only Ads are variable |
| Velocity | 9 | Salebot no-code; live in 2–3 days |
| Multi-channel Unity | 4 | Telegram-centric; email/WA supplementary only |
| Compliance | 7 | ERID manual; 152-FZ covered; ToS compliance risk low |
| Automation Depth | 6 | Salebot covers 80% of flows; advanced logic requires dev |

---

## Variant 9: WhatsApp Commerce LatAm / MENA

### Name
**WhatsApp-First Conversational Commerce (LatAm / MENA / SEA)**

### Best For
E-commerce and D2C brands in Brazil, Mexico, Colombia, UAE, Saudi Arabia, India, Indonesia where WhatsApp penetration exceeds 85% of smartphones. Conversational selling; high-touch purchase flows.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| WhatsApp Business API | 360dialog (official BSP, global) or Wati (SMB-focused) | WA template broadcasts + session routing |
| Conversational AI | Yalo or Landbot | AI-driven sales conversation flows |
| E-commerce | Shopify (global) or VTEX (LatAm) | Product catalog, order management |
| CRM | Kommo (LatAm-popular) or HubSpot | Deal pipeline; WA chat history in CRM |
| SMS (fallback) | Vonage / Twilio | Delivery notifications if WA undelivered |
| Email (supplementary) | MailerLite or Klaviyo | Order receipts; non-WA nurture |
| Payments | Stripe / Mercado Pago (LatAm) / PayTabs (MENA) | In-conversation payment link |
| Attribution | Meta Business Suite + UTM | WA campaign → purchase attribution |
| Catalog | WhatsApp Product Catalog (via Meta Commerce Manager) | In-chat product browsing |

### Data Flow

```
Customer clicks WA button (ad / link / QR code)
        │
        ▼
360dialog / Wati receives session open
        │
        ├──▶ Yalo / Landbot conversational flow:
        │       "Looking for X? Here are our options 👇"
        │       Product catalog cards sent
        │       Customer selects product → quantity → size
        │         │
        │         └──▶ Payment link generated (Mercado Pago)
        │                   │
        │                   └──▶ Shopify order created on payment confirm
        │
        ├──▶ Order updates via WA (confirmed, shipped, delivered)
        │
        └──▶ Kommo CRM: full conversation log + deal stage
```

1. Meta Ad (click-to-WhatsApp) or QR code initiates conversation.
2. 24-hour free-form session begins; Yalo bot presents curated product options.
3. Customer selects via button template; conversational upsell for related products.
4. Payment link sent in-chat; customer pays without leaving WhatsApp.
5. Shopify order created via webhook on payment confirmation.
6. Order status updates sent via WA template messages (outside 24h session).
7. Post-purchase: review request, loyalty points update, reorder nudge via template.

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| 360dialog (5k conversations/mo) | $80–$150 |
| Yalo / Landbot (conversational AI) | $200–$500 |
| Kommo CRM (5 users) | $45–$90 |
| MailerLite (10k contacts) | $15–$30 |
| Meta WA conversation charges (~5k) | $100–$200 |
| **Total** | **$440–$970** |

*Meta charges per conversation type: marketing ~$0.04–$0.06, utility ~$0.02, service ~$0.01 (2026 rates vary by country).*

### Compliance
- **WhatsApp Business Policy:** All broadcast messages require pre-approved Meta templates; marketing templates require explicit opt-in. Session messages (24h window) are free-form.
- **LGPD (Brazil):** WhatsApp opt-in records must be maintained; deletion requests honored.
- **PDPL (Saudi Arabia / UAE):** Similar opt-in requirements; data residency considerations.
- **Meta Commerce Policy:** Product catalog messages must comply with restricted goods categories.
- **GDPR (if EU customers):** 360dialog is EU-based and GDPR-compliant.

### Pros
- WhatsApp is the default messaging app in target markets — meets customers where they are.
- In-chat purchase reduces friction dramatically vs. email-to-web-to-checkout funnel.
- 98% open rates on WA messages (vs. 20–40% email open rates).
- Conversational AI enables 24/7 sales coverage without human agents for standard flows.
- Meta catalog integration allows product browsing inside WhatsApp.

### Cons
- Entirely dependent on Meta's platform — policy changes, account bans, and template rejections create fragility.
- Meta's per-conversation charges add up at scale; cost model is unpredictable vs. flat ESP pricing.
- Template approval process (24–72h) slows campaign launches.
- Limited analytics compared to email; no native A/B testing on templates.
- No email-grade deliverability controls; suppression lists managed manually.

### Not For
B2B SaaS; markets where WhatsApp penetration is low (Japan, South Korea, US); companies needing rich HTML email; Russian market (Telegram dominates; WA has business restrictions).

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 9 | WA: near-100% delivery if phone active |
| Cost | 6 | Per-conversation Meta charges unpredictable at scale |
| Velocity | 7 | Template approval adds lag; bot build 1–2 weeks |
| Multi-channel Unity | 5 | WA-centric; email/SMS supplementary only |
| Compliance | 7 | Template opt-in enforced; LGPD/PDPL manual |
| Automation Depth | 7 | Conversational flows powerful; broadcast logic limited |

---

## Variant 10: Email-First Startup (<$100/mo)

### Name
**Email-First Bootstrap Startup Stack (<$100/mo)**

### Best For
Pre-revenue or early-stage startups, solo founders, indie hackers, bootstrapped B2B/B2C companies <1,000 subscribers. Primary goal: validate messaging, build list, send weekly newsletter.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| Marketing email | MailerLite (free tier → $10/mo) | Newsletter, automations, landing pages |
| Transactional email | SendGrid Free (100 sends/day) or Resend ($0/mo for 3k/mo) | Product emails, welcomes, password reset |
| SMS | Twilio free trial → $0.0079/SMS | Occasional SMS; not primary channel |
| Messenger | Telegram bot (DIY with grammY) or ManyChat free | Basic bot for lead capture / FAQ |
| CRM | HubSpot Free CRM | Contact management; deal pipeline |
| Forms | MailerLite forms or Tally (free) | Lead capture; newsletter subscribe |
| Analytics | Google Analytics 4 (free) + MailerLite reports | Email + web analytics |
| Attribution | UTM parameters + GA4 | Manual campaign tracking |

### Data Flow

```
Blog post / ad / cold outreach
        │
        ▼
MailerLite form → subscriber created
        │
        ├──▶ Welcome automation (3-email sequence, 7 days)
        │
        ├──▶ Weekly newsletter (manual send, Tuesdays)
        │
        ├──▶ SendGrid: transactional product email (on free tier)
        │
        └──▶ HubSpot CRM: manual tag + follow-up for hot leads
```

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| MailerLite (up to 1,000 subscribers) | $0 (free tier) |
| SendGrid (up to 100/day) or Resend (3k/mo) | $0 |
| Twilio SMS (occasional) | $5–$20 |
| HubSpot Free CRM | $0 |
| **Total** | **$5–$20** |

*Scaling to 5,000 subscribers: MailerLite $15/mo + Resend $20/mo = $35/mo total.*

### Compliance
- **Gmail/Yahoo Feb-2024:** MailerLite auto-configures DKIM/SPF/DMARC during domain setup wizard; List-Unsubscribe-Post added automatically. Must verify sending domain (takes 15 min).
- **CAN-SPAM:** Unsubscribe link auto-included; physical address required in footer (use virtual mailbox service at $10/mo if needed).
- **GDPR:** MailerLite has GDPR mode with double opt-in; EU customers require explicit consent checkbox on forms.
- **CASL (Canada):** Implied vs. express consent rules apply; MailerLite consent timestamp tracking helps.

### Pros
- Free until meaningful list size — zero risk to validate.
- MailerLite free tier includes automations, A/B testing, landing pages — more than competitors at same price.
- Resend (2024-launched) has best developer DX for transactional email; React Email template support.
- HubSpot free CRM covers basic contact management indefinitely.
- Gmail/Yahoo Feb-2024 compliance is automatic — no technical knowledge needed.

### Cons
- MailerLite free tier branding on emails; upgrade needed for white-label.
- SendGrid free tier (100/day) is too low for any product with active users.
- No SMS automation; Twilio requires code or Zapier glue.
- No WhatsApp, Telegram, or push channels — pure email.
- No advanced segmentation or behavioral triggers at free tier.

### Not For
Companies with >1k active users (transactional limit too low); businesses needing WhatsApp/SMS/push; any marketing team beyond solo founder stage.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 7 | MailerLite shared IPs; adequate for small lists |
| Cost | 10 | Near-zero; free until $1M ARR milestone |
| Velocity | 10 | Live in <1 hour; no engineering required |
| Multi-channel Unity | 2 | Email only; SMS/push/messenger manual |
| Compliance | 8 | Feb-2024 auto; GDPR configured; CASL manual |
| Automation Depth | 5 | Basic drip sequences; no behavioral triggers on free |

---

## Variant 11: iOS-ATT-Friendly Post-Cookie Stack

### Name
**iOS-ATT-Resilient Server-Side Attribution Stack**

### Best For
Mobile-first consumer apps, subscription businesses, e-commerce with significant iOS user base post-ATT (Apple App Tracking Transparency). Companies struggling with Meta/TikTok campaign performance since iOS 14.5+.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| Server-side event collection | Customer.io (server-side track API) | All purchase/conversion events sent server-side |
| CDP / identity | Segment (server-side sources only) | No client-side JS; IDFA not captured |
| Email | Customer.io | ATT-compliant email; no pixel-based open tracking |
| Push (mobile) | Customer.io Push + OneSignal | APNs direct; push token management |
| SMS | Twilio via Customer.io | Server-triggered SMS for high-value actions |
| Meta advertising | Meta CAPI (Conversions API) | Server-side purchase + lead events to Meta |
| TikTok advertising | TikTok Events API | Server-side events for TikTok ad optimization |
| Attribution | Northbeam or Triple Whale (MTA model) | Modeled multi-touch attribution without IDFA |
| Push (RU supplementary) | Yoppi.ru or Push.world | Russian web push via local provider |

### Data Flow

```
Purchase event (server-side trigger — no client pixel)
        │
        ├──▶ Customer.io campaign trigger (post-purchase sequence)
        │
        ├──▶ Meta CAPI: purchase event with hashed email/phone
        │         │
        │         └──▶ Meta optimizes ad delivery without IDFA
        │
        ├──▶ TikTok Events API: same event, same hashing
        │
        └──▶ Northbeam / Triple Whale: unified attribution model
                    │
                    └──▶ Channel-level ROI without deterministic tracking
```

1. Every conversion event is fired server-side (no pixel, no client-side JS dependency).
2. Events hashed with SHA-256 (email, phone) before sending to Meta CAPI and TikTok — no raw PII transmitted.
3. Meta uses hashed identifiers to match conversions to ad exposures even without IDFA.
4. Customer.io receives same server events; triggers post-purchase email/SMS/push sequences.
5. Northbeam aggregates all channel spend + all server-side conversion events; runs probabilistic MTA model.
6. Push tokens managed via OneSignal (iOS push requires APNs certificate, not IDFA).

### Cost (2026)

| Component | Monthly (USD, 2026) |
|-----------|---------------------|
| Customer.io (100k profiles) | $750–$1,200 |
| Segment (100k MTUs, server-side only) | $300–$600 |
| OneSignal (web + mobile push) | $99–$599 |
| Twilio SMS (5k messages) | $50–$100 |
| Northbeam / Triple Whale | $200–$500 |
| **Total** | **$1,400–$3,000** |

### Compliance
- **iOS ATT:** Fully compliant — no IDFA, no client-side tracking, no fingerprinting.
- **Gmail/Yahoo Feb-2024:** Customer.io auto-compliant (see Variant 6).
- **GDPR:** Server-side collection; hashed data to Meta CAPI (contractual with Meta data processing terms); Segment DPF certified.
- **CCPA:** No client-side IDFA; server-side data subject to consent management (OneTrust or similar CMP).
- **Russian ERID:** Yoppi.ru (Russian push) manual ERID; not suitable as primary stack for RU.

### Pros
- Restores 60–80% of Meta/TikTok attribution lost after iOS 14.5 ATT.
- Server-side events are more accurate than pixel (no ad blocker interference, no browser privacy mode).
- Customer.io + server-side events = highly accurate behavioral triggers.
- No dependency on third-party cookies (cookie deprecation fully mitigated).
- Northbeam/Triple Whale modeled attribution works for cross-channel budget allocation.

### Cons
- High engineering investment: server-side event instrumentation takes 2–4 weeks.
- Northbeam/Triple Whale require minimum ~$50k/mo ad spend for modeled MTA to be meaningful.
- No native WhatsApp in this stack.
- Complex to debug: server-side events + hashing + CAPI matching rate must all be monitored.
- No RU-market optimized email delivery.

### Not For
Companies without server-side engineering capability; early-stage companies (<$50k/mo ad spend); B2B with no paid social budget; Russian-market primary.

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 8 | Customer.io strong; server-side push reliable |
| Cost | 5 | Premium stack; attribution tools add cost |
| Velocity | 4 | 4–8 weeks server-side instrumentation |
| Multi-channel Unity | 7 | Email + SMS + push unified; WA missing |
| Compliance | 10 | Gold standard: ATT, GDPR, CCPA, no fingerprinting |
| Automation Depth | 8 | Server-event triggers highly accurate |

---

## Variant 12: Mindbox Retail End-to-End (RU)

### Name
**Mindbox Full Russian Retail Enterprise Stack**

### Best For
Russian retail chains, large e-commerce, FMCG brands with loyalty programs, omnichannel (online + offline). Revenue ₽500M+. Existing 1C/Bitrix ecosystem. Needs ERID compliance at scale.

### Stack

| Layer | Component | Role |
|-------|-----------|------|
| CDP + orchestration | Mindbox | Master customer profile, segmentation, loyalty, triggers |
| Email (marketing) | Enkod.io | Email campaigns with AMP Email support; RU-market optimized |
| Transactional email | UniOne (Unisender) | Order confirms, logistics, receipts |
| SMS | SMS.ru + SMSint (backup) | Transactional + marketing SMS via Russian carriers |
| WhatsApp | Wazzup24 (BSP) | Marketing templates + CRM dialog routing |
| Telegram | Salebot.pro + custom bot | Bot sequences + channel broadcast |
| Push notifications | Push.world | Web push; Huawei push (HMS) for Chinese handsets |
| Personalization | Retail Rocket | On-site product recommendations integrated with Mindbox |
| Loyalty | Mindbox native loyalty (points, tiers, certificates) | Full loyalty program with physical store integration |
| Anti-churn | Flocktory (retain module) | Exit-intent capture + email winback |
| POS integration | 1C: Retail / Bitrix24 | Offline purchase events fed into Mindbox |
| Attribution | Mindbox campaign analytics + Yandex.Metrica 2.0 | Full RU-market attribution |

### Data Flow

```
Purchase event (online or offline via 1C POS)
        │
        ▼
Mindbox CDP (real-time profile update)
        │
        ├──▶ Loyalty: points accrued → tier check → upgrade notification
        │         │
        │         ├──▶ Enkod: "You've reached Gold status!" email
        │         └──▶ Telegram bot: loyalty balance notification
        │
        ├──▶ Post-purchase sequence:
        │       Day 1: order confirm (UniOne transactional)
        │       Day 3: review request (Enkod email + SMS.ru)
        │       Day 14: cross-sell recommendation (Retail Rocket)
        │       Day 45: winback if no repeat (Flocktory email)
        │
        ├──▶ Retail Rocket: homepage + category page personalized
        │
        └──▶ Push.world: back-in-stock alert when wishlist item available
```

1. Mindbox receives events from Shopify/custom site, 1C Retail (offline POS), Bitrix24 CRM.
2. Single customer view: online + offline purchases merged by email/phone/loyalty card.
3. Loyalty engine: points calculated per purchase, tier upgrades triggered instantly.
4. Enkod email campaigns use AMP Email for interactive elements (carousels, forms inside email — supported by Mail.ru and Yandex.Mail since 2023).
5. Retail Rocket personalization reads Mindbox segments to tailor homepage/category recommendations.
6. Flocktory exit-intent popup captures email + triggers Mindbox re-engagement automation.
7. Wazzup24 WhatsApp templates sent for order-status updates and high-value promo events.
8. Push.world handles both web push and Huawei HMS push (significant on Russian Android market).

### Cost (2026)

| Component | Monthly (RUB, 2026) |
|-----------|---------------------|
| Mindbox (200k active customers, full modules) | ₽120,000–₽200,000 |
| Enkod.io (500k emails/mo) | ₽15,000–₽30,000 |
| UniOne transactional (100k sends) | ₽5,000–₽10,000 |
| SMS.ru (20k SMS) | ₽8,000–₽15,000 |
| Wazzup24 (2k dialogs) | ₽8,000–₽15,000 |
| Retail Rocket | ₽30,000–₽80,000 |
| Flocktory | ₽20,000–₽40,000 |
| Push.world | ₽5,000–₽10,000 |
| **Total** | **₽211,000–₽400,000** (~$2,300–$4,400 USD) |

### Compliance
- **ERID (38-FZ, mandatory):** Mindbox and Enkod both support ERID embedding in email, SMS, and push templates. Mindbox can auto-insert ERID from ОРД registration into each campaign send. Wazzup24 templates include ERID field.
- **152-FZ (data residency):** All components (Mindbox, Enkod, UniOne, SMS.ru, Wazzup24, Salebot, Push.world) are registered Russian legal entities with data on Russian servers.
- **38-FZ (anti-spam):** Mindbox manages opt-in records with timestamp; suppression lists synced across all channels automatically.
- **PCI DSS:** Mindbox does not store card data; payments flow through 1C or Shopify separately.
- **Huawei HMS:** Push.world supports HMS for Chinese-brand devices (Huawei, Honor) common in Russia since Google ban — overlooked by most global stacks.

### Pros
- Most complete Russian retail automation stack available — proven at Lamoda, Ozon sellers, M.Video scale.
- AMP Email in Enkod enables interactive emails (carousel, form, countdown) inside Yandex.Mail and Mail.ru — unique to RU market.
- Mindbox loyalty + offline POS integration eliminates card-program silos (loyalty tracked online + in-store).
- Retail Rocket personalization generates measurable +5–15% conversion lift.
- Flocktory exit-intent captures abandons that neither email nor push would recover.
- HMS push coverage fills Huawei device gap.

### Cons
- Highest cost stack in this document; requires ₽200M+ revenue to justify ROI.
- Mindbox implementation: 8–12 week onboarding with dedicated implementation manager.
- Retail Rocket + Flocktory add vendor complexity; integration requires dedicated developer.
- Zero global coverage; entire stack unusable for non-CIS audiences.
- ERID registration per-campaign at ОРД is manual process; automated Mindbox ERID requires custom ОРД connector setup.

### Not For
Startups; B2B; global-market companies; any company with revenue under ₽500M/yr; non-retail sectors (hospitality, SaaS, professional services).

### 6-Axis Scoring

| Axis | Score (1–10) | Notes |
|------|-------------|-------|
| Deliverability | 10 | Enkod + Yandex.Mail optimization; HMS push |
| Cost | 3 | Premium enterprise pricing; RU market only |
| Velocity | 3 | 8–12 week Mindbox implementation |
| Multi-channel Unity | 10 | Email + SMS + WA + TG + push + on-site in one engine |
| Compliance | 10 | ERID auto, 152-FZ resident, 38-FZ managed |
| Automation Depth | 10 | Mindbox trigger engine; Retail Rocket ML; Flocktory |

---

## Comparison Table

| # | Variant | Email | SMS | WhatsApp | Telegram | Push | In-App | Cost/mo | Time-to-Live | Best Market |
|---|---------|-------|-----|----------|----------|------|--------|---------|--------------|-------------|
| 1 | Klaviyo Shopify | Klaviyo | Attentive | — | — | PushOwl | — | $900–$1,900 USD | US/UK/AU DTC |
| 2 | ActiveCampaign B2B | AC | Twilio | — | — | — | — | $350–$550 USD | Global B2B |
| 3 | Braze Enterprise | Braze | Braze/Sinch | Braze/Meta | — | Braze | Braze | $17k–$32k USD | Global enterprise |
| 4 | Iterable Retail | Iterable/SG | Iterable/Twilio | Custom | — | OneSignal | Iterable | $4,700–$9,300 USD | US/EU retail |
| 5 | Mindbox + Unisender (RU) | Unisender | SMS.ru | Wazzup24 | Salebot | Push.world | — | ₽61k–₽109k RUB | Russia/CIS |
| 6 | Customer.io PLG | Customer.io | Twilio | Custom | — | CIO/OneSignal | Customer.io | $625–$1,280 USD | Global PLG SaaS |
| 7 | Open-Source | Mautic/Listmonk | Vonage API | Chatwoot | Chatwoot | Novu | Novu | $90–$180 USD | EU privacy-first |
| 8 | Telegram-First (RU) | Unisender | SMS.ru | Wazzup24 | Salebot | Push.world | — | ₽8k–₽10k RUB | Russia B2C |
| 9 | WhatsApp Commerce | MailerLite | Vonage | 360dialog/Wati | — | — | — | $440–$970 USD | LatAm/MENA/SEA |
| 10 | Email-First Startup | MailerLite | Twilio | — | — | — | — | $5–$20 USD | Global early-stage |
| 11 | Post-Cookie ATT | Customer.io | Twilio | — | — | OneSignal | — | $1,400–$3,000 USD | US/EU mobile apps |
| 12 | Mindbox Enterprise (RU) | Enkod | SMS.ru | Wazzup24 | Salebot | Push.world | — | ₽211k–₽400k RUB | Russian enterprise |

---

## Selection Guide

### Choose by company stage

```
Pre-revenue / <$100k ARR
    └──▶ Variant 10 (Email-First Startup <$100/mo)

$100k–$1M ARR (global)
    ├──▶ E-commerce on Shopify  → Variant 1 (Klaviyo)
    ├──▶ B2B SaaS               → Variant 2 (ActiveCampaign)
    └──▶ PLG SaaS               → Variant 6 (Customer.io)

$1M–$10M ARR (global)
    ├──▶ DTC e-commerce         → Variant 1 (Klaviyo) or Variant 4 (Iterable)
    ├──▶ Mobile app             → Variant 11 (Post-Cookie ATT)
    ├──▶ WhatsApp-market        → Variant 9 (WhatsApp Commerce)
    └──▶ Budget-constrained     → Variant 7 (Open-Source)

$10M+ ARR (global enterprise)
    └──▶ Variant 3 (Braze) or Variant 4 (Iterable)

Russian market:
    ├──▶ <₽100M revenue         → Variant 8 (Telegram-First)
    ├──▶ ₽100M–₽500M revenue    → Variant 5 (Mindbox + Unisender + Wazzup)
    └──▶ ₽500M+ retail/e-com    → Variant 12 (Mindbox Enterprise)
```

### Choose by primary concern

| Priority | Recommended Variant |
|----------|---------------------|
| Lowest cost | 10 (startup) → 8 (RU) → 7 (OSS) |
| Fastest to live | 10 → 1 → 8 |
| Best deliverability | 3 (Braze) → 12 (Mindbox RU) → 1 (Klaviyo) |
| Most channels unified | 3 (Braze) → 12 (Mindbox) → 5 (Mindbox+) |
| GDPR / data residency | 7 (OSS) → 6 (Customer.io + Segment) |
| ERID / Russian compliance | 12 → 5 → 8 |
| Post-cookie attribution | 11 (ATT-resilient) → 3 (Braze + CAPI) |
| WhatsApp-primary | 9 (LatAm/MENA) → 5 (RU via Wazzup) |
| Telegram-primary | 8 (RU community) → 5 (RU mid-market) |

### Gmail / Yahoo February 2024 Bulk-Sender Compliance Checklist

All variants sending >5,000 emails/day to Gmail/Yahoo must satisfy:

- [ ] SPF record published for sending domain
- [ ] DKIM signing enabled (2048-bit recommended)
- [ ] DMARC record with `p=quarantine` or `p=reject` (not `p=none`)
- [ ] `List-Unsubscribe` and `List-Unsubscribe-Post` headers on every marketing email
- [ ] One-click unsubscribe honored within 2 business days
- [ ] Spam complaint rate below 0.3% (monitor in Google Postmaster Tools)
- [ ] No sending from free domains (gmail.com, yahoo.com) as From address

**Variants with auto-compliance:** 1 (Klaviyo), 3 (Braze), 6 (Customer.io), 10 (MailerLite)  
**Variants requiring manual setup:** 7 (Open-Source — Postal + manual headers), 5/8/12 (Unisender/Enkod — domain verification wizard handles DKIM/SPF)

---

## Russian-Market Deep Picks

### Mindbox — Market-Dominant CDP (Variants 5 and 12)

Mindbox occupies the same position in Russia that Braze holds globally: it is the de facto standard for retail and e-commerce CDP + orchestration above ₽100M revenue. Its key differentiators in the Russian context:

- **Offline integration:** Native 1C Retail connector means loyalty cards, cashier POS events, and physical store purchases feed into the same profile as online events — something no global platform handles well for 1C-based retailers.
- **Loyalty module:** Mindbox's loyalty engine supports multi-tier points programs, certificate issuance, coalition programs, and gift card activation — without third-party tools.
- **ERID automation:** Mindbox is the only CDP in Russia with ОРД (OOO "Yandex" or VKID operating as ОРД) direct API integration for automated ERID assignment to campaigns. Manual ERID registration at scale (100+ campaigns/month) is operationally prohibitive without this.
- **Pricing model:** Per active customer per month (~₽0.40–₽0.80/active customer at standard tiers). Predictable for stable retail customer bases; spiky for seasonal businesses.

### Enkod.io — AMP Email Pioneer (Variant 12)

Enkod is the leading Russian ESP with full AMP Email support — a significant differentiator because Yandex.Mail and Mail.ru (the two dominant Russian email clients) support AMP Email, while most Western clients (Gmail, Apple Mail) have partial or no AMP support. AMP Email enables:
- Interactive product carousels inside the email (no click-through required)
- Real-time inventory status in email (AMP dynamic data fetch)
- Form submission inside email (quiz, feedback, RSVP)

For Russian retail with Yandex.Mail as the primary client, AMP Email can increase on-email engagement by 30–50% vs. static HTML email.

### Wazzup24 — WhatsApp BSP for Russian Business (Variants 5, 8, 12)

Wazzup24 is the dominant WhatsApp Business Solution Provider (BSP) for Russian companies. Key features:
- Native integrations with AmoCRM, Bitrix24, RetailCRM (the three dominant Russian CRMs)
- ERID embedding in WhatsApp template messages (unique requirement for Russian advertising law)
- Multi-agent inbox with 24/7 routing — useful for customer support teams
- Pricing in RUB with Russian legal entity invoicing (critical for Russian companies' accounting)

### SMS.ru — Russian SMS Aggregator (Variants 5, 8, 12)

SMS.ru aggregates direct connections to MTS, Beeline, Megafon, Tele2, and regional carriers. The key advantage is **Sender Name (alpha-name) registration** — Russian law requires brand sender names (e.g., "Lamoda") to be registered with Roskomnadzor via carrier. SMS.ru provides the carrier submission process. Global providers (Twilio, Vonage) cannot register Russian alpha-names through this regulatory process.

### Salebot.pro — Telegram + WhatsApp No-Code Bot Builder (Variants 8, 5, 12)

Salebot is the leading Russian no-code bot builder for Telegram and WhatsApp. Unlike Western alternatives (ManyChat, Chatfuel), Salebot:
- Supports Russian-language interface and support
- Native AmoCRM + Bitrix24 CRM integration
- Can generate and send ERID-tagged messages via template
- Processes payments via YooKassa, CloudPayments (Russian payment gateways) inside Telegram

---

## Global-Market Deep Picks

### Klaviyo — The DTC Email Standard (Variant 1)

Klaviyo's 2025–2026 platform evolution has solidified its position as the default DTC email platform. The key advantage is not the feature set but the ecosystem: 350+ native integrations (reviews, loyalty, subscription, ad platforms), a marketplace of certified Klaviyo agencies, and a community of 130k+ brands sharing benchmark data. For a Shopify brand, the question is not whether to use Klaviyo but when to supplement it with Attentive (SMS) and Postmark (transactional separation).

**2026 notable additions:** Klaviyo CDP module (launched Q4 2025) allows ingesting warehouse data directly — reduces need for Segment at mid-market scale.

### Braze — Enterprise Multi-Channel Gold Standard (Variant 3)

Braze's 2026 competitive moat is its Canvas Flow journey builder combined with the breadth of native channel integrations. The WhatsApp integration (via Meta Business API partnership) is the cleanest enterprise WA implementation available — template approval, session management, and opt-out handling all managed within Braze without separate BSP contracts. Braze AI Personalization (launched 2025) uses in-platform ML for subject line generation, send-time optimization, and next-best-action recommendations without requiring external AI tools.

**Total cost of ownership note:** Braze's contract negotiation is critical — enterprise discounts of 30–50% are available at >5M MAU or multi-year contracts. The published pricing is rarely the actual cost for enterprise customers.

### Customer.io — Developer-First Behavioral Messaging (Variant 6)

Customer.io's defining advantage in 2026 is its event-driven trigger architecture combined with developer-grade flexibility. Unlike Klaviyo (optimized for e-commerce) or Braze (optimized for mobile), Customer.io is channel-agnostic and data-model-agnostic. You can send email based on any server-side event — a Stripe charge, a GitHub commit, a database row change — without mapping to a commerce data model. This makes it the preferred choice for:
- Developer tools (Vercel, Netlify profile)
- B2B SaaS with complex trial/onboarding flows
- Companies with non-standard data models (marketplaces, platforms, APIs)

### Meta CAPI + Server-Side Attribution — Cross-Platform Pattern (Variants 3, 4, 11)

Meta Conversions API server-side event sending is not a single variant but a cross-cutting architectural pattern applicable to any stack with paid social budget. The ROI case: companies that implemented server-side CAPI in 2022–2024 recovered 40–70% of the attributed conversions lost after iOS ATT. In 2026, CAPI is no longer optional for any business spending >$10k/mo on Meta — it is table stakes. The same pattern applies to TikTok Events API and Pinterest API for Conversions. All three require the same server-side infrastructure: event hash pipeline, deduplication key, and payload validation.

---

*End of Wave 05 — Architecture Variants*  
*Category: 09-email-sms-messengers | Document type: research | Created: April 2026*
