# impl-1 — n8n-First Dual-Track Email/SMS/Messengers Stack
## Category 09 · Growth Tier ($100–$2,000/mo) · e-com DTC + RU Consumer App Hybrid

**Blueprint:** Dual-track — **Track A (Global): Customer.io Product-Led** + **Track B (RU): Mindbox + Unisender + Wazzup24**  
**Orchestration:** n8n (self-hosted) as the single workflow engine bridging both tracks  
**Persona:** DTC e-commerce brand that sells internationally AND in Russia simultaneously  
**Date:** April 2026

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Stack Components](#2-stack-components)
3. [Dual-Track Data Flow](#3-dual-track-data-flow)
4. [Gmail / Yahoo Feb 2024 Compliance (MANDATORY)](#4-gmail--yahoo-feb-2024-compliance-mandatory)
5. [ERID / ОРД Integration (Russia)](#5-erid--орд-integration-russia)
6. [WhatsApp 24-Hour Session Window](#6-whatsapp-24-hour-session-window)
7. [Channel Coverage](#7-channel-coverage)
8. [Workflow Summaries](#8-workflow-summaries)
9. [AI-Powered Components](#9-ai-powered-components)
10. [Cost Breakdown (2026)](#10-cost-breakdown-2026)
11. [Deliverability Runbook](#11-deliverability-runbook)
12. [Quick Start](#12-quick-start)
13. [Security & Compliance Checklist](#13-security--compliance-checklist)

---

## 1. Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        DUAL-TRACK ARCHITECTURE                              │
│                                                                             │
│  TRACK A — Global (Customer.io + Postmark + Twilio)                         │
│  ┌──────────────────────────────────────────────────────┐                  │
│  │  Customer.io (lifecycle automation)                  │                  │
│  │  Postmark (transactional)                            │                  │
│  │  Twilio SMS + WhatsApp Business API                  │                  │
│  │  OneSignal (push)                                    │                  │
│  └──────────────────────────────────────────────────────┘                  │
│                     ▲                ▲                                      │
│                     │                │                                      │
│              ┌──────┴──────────────────────────┐                           │
│              │   n8n   (central orchestrator)   │                          │
│              │   + PostgreSQL + Redis            │                          │
│              └──────┬──────────────────────────┘                           │
│                     │                │                                      │
│  TRACK B — Russia (Mindbox / Unisender + Wazzup24 + SMS.ru)                 │
│  ┌──────────────────────────────────────────────────────┐                  │
│  │  Mindbox CDP (optional — if ₽200k+/mo budget)        │                  │
│  │  Unisender (bulk email RU)                           │                  │
│  │  SMS.ru (SMS RU)                                     │                  │
│  │  Wazzup24 (WhatsApp + Telegram routing)              │                  │
│  │  Pushwoosh (push RU)                                 │                  │
│  │  ERID middleware → VK ОРД / Яндекс ОРД               │                  │
│  └──────────────────────────────────────────────────────┘                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

**Key design decision:** n8n sits in the center and routes by `contact.geo_market` (`RU` vs `GLOBAL`). All contacts flow through the same Postgres `contacts` table; channel dispatch is handled at the n8n workflow level, not at the ESP level. This means a single welcome series workflow branches for RU vs Global automatically without duplicating logic in two separate ESPs.

---

## 2. Stack Components

### Global Track (Track A)

| Layer | Tool | Role | Monthly Cost (2026) |
|-------|------|------|---------------------|
| Lifecycle automation | Customer.io | Event-triggered email flows, segments, A/B | $400–800 (50k MTU) |
| Transactional email | Postmark | Order confirms, password reset, receipts | $15–75 (10k–100k sends) |
| SMS + WhatsApp | Twilio | SMS sequences, WhatsApp Business Cloud API | $50–300 (volume) |
| Push (web + mobile) | OneSignal | Browser push, iOS APNs, FCM Android | Free–$99/mo |
| AI personalization | Claude claude-haiku-4-5 | Subject line + body personalization | $5–40 (API) |

### Russia Track (Track B)

| Layer | Tool | Role | Monthly Cost (2026) |
|-------|------|------|---------------------|
| CDP (optional) | Mindbox | Profile unification, loyalty, RU compliance | ₽80,000–250,000 |
| Email RU | Unisender | Bulk email RU + Mail.ru/Yandex optimized IPs | ₽3,000–15,000 |
| SMS RU | SMS.ru | SMS Russia + CIS | ₽0.04–0.09/сообщение |
| WhatsApp + TG routing | Wazzup24 | WhatsApp Business + Telegram bot routing | ₽3,500–12,000 |
| Push RU | Pushwoosh | iOS + Android + web push, RU data residency | $19–99/mo |
| ОРД / ERID | VK ОРД (vk.com/ordfaq) | ERID token issuance per campaign | included in VK Ad account |

### Infrastructure

| Component | Purpose |
|-----------|---------|
| n8n (self-hosted, Docker) | Central workflow orchestration |
| PostgreSQL 16 | Contacts, messages, sequences, ERID tokens, audit |
| Redis 7 | n8n queue, rate-limit counters, session cache |
| Grafana + Prometheus | Deliverability dashboards, channel KPIs |
| Maildev (local only) | SMTP capture for local dev/testing |

---

## 3. Dual-Track Data Flow

### Signup / New Contact

```
User signs up (web form / Shopify webhook / app event)
      │
      ▼
n8n Webhook Trigger
      │
      ├── [Code: detect geo_market]
      │     ├── phone starts +7 or country_code=RU → market=RU
      │     └── else → market=GLOBAL
      │
      ├── [PostgreSQL: upsert contacts]
      │
      ├── market=GLOBAL ──▶ Customer.io: identify user
      │                     │
      │                     └── Customer.io triggers Welcome Series flow
      │
      └── market=RU ──────▶ Unisender: add to list "welcome-ru"
                            │
                            └── Wazzup24: create profile (if phone present)
                            │
                            └── n8n: schedule RU welcome sequence (see WF-1)
```

### Abandoned Cart

```
Cart abandonment event (Shopify / custom webhook)
      │
      ▼
n8n WF-2: Abandoned Cart Cascade
      │
      ├── Step 1: Email (30 min after abandon)
      │     ├── GLOBAL → Customer.io or Postmark API
      │     └── RU     → Unisender API
      │
      ├── Step 2: SMS (2h if no open/click)
      │     ├── GLOBAL → Twilio SMS
      │     └── RU     → SMS.ru
      │
      └── Step 3: Messenger (6h if no conversion)
            ├── GLOBAL → Twilio WhatsApp Business Cloud API
            └── RU     → Wazzup24 WhatsApp / Telegram (user preference)
```

---

## 4. Gmail / Yahoo Feb 2024 Compliance (MANDATORY)

> These rules are **hard requirements** — not optional. Non-compliance results in bulk delivery demotion (Gmail Promotions tab → Spam) or outright rejection.

### Four Mandatory Requirements

#### 4.1 SPF (Sender Policy Framework)

```dns
@ TXT "v=spf1 include:_spf.postmarkapp.com include:servers.mcsv.net include:_spf.unisender.com ~all"
```

- Postmark: `include:_spf.postmarkapp.com`
- Unisender (RU): `include:_spf.unisender.com`
- Rule: SPF must align with the `Return-Path` (envelope sender) domain.
- Test: `dig TXT yourdomain.com` → must resolve to SPF record.

#### 4.2 DKIM (DomainKeys Identified Mail)

- Minimum: 1024-bit RSA. **Recommended: 2048-bit RSA** (Google requires for >5,000 msgs/day).
- Configure DKIM on your custom sending domain in each ESP:
  - Postmark → Settings → Sender Signatures → DKIM key → copy TXT record to DNS
  - Customer.io → Settings → Sending Domains → add DKIM
  - Unisender → Settings → Sending Domains → DKIM
- Verify: `dig TXT postmark._domainkey.yourdomain.com`

#### 4.3 DMARC

```dns
_dmarc.yourdomain.com TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc-reports@yourdomain.com; ruf=mailto:dmarc-forensics@yourdomain.com; pct=100; adkim=s; aspf=s"
```

- Start with `p=none` (monitor mode) for 30 days, then escalate to `p=quarantine`, then `p=reject`.
- `adkim=s` (strict): DKIM d= tag must exactly match From domain. Set `adkim=r` (relaxed) if using subdomain sending.
- Subscribe to DMARC reports: use **Postmark DMARC** (free) or **dmarcian** ($99/mo) to parse aggregate XML reports.

#### 4.4 One-Click Unsubscribe (List-Unsubscribe-Post)

All bulk marketing mail (≥5,000 msg/day to Gmail) must include:

```
List-Unsubscribe: <https://yourdomain.com/unsubscribe?token={{token}}>, <mailto:unsub@yourdomain.com?subject=unsubscribe>
List-Unsubscribe-Post: List-Unsubscribe=One-Click
```

- Gmail renders a native "Unsubscribe" button in the UI when both headers are present.
- Postmark: add via `Headers` object in API call.
- Customer.io: native — enabled in Settings → Sending → One-click unsubscribe.
- Unisender: inject via custom header field in template settings.
- **Deadline for compliance:** Any domain sending ≥5k/day after February 1, 2024 must have this. No exceptions.

#### 4.5 Spam Rate Limits

| Threshold | Action Required |
|-----------|----------------|
| 0.08% | Pre-alert: pause campaign, investigate segment quality |
| 0.10% | Google Postmaster Tools warning; deliverability impact begins |
| 0.30% | Hard limit; exceeding this triggers Gmail bulk demotion |

Monitor via **Google Postmaster Tools** (free, requires DNS domain verification) at postmaster.google.com.

---

## 5. ERID / ОРД Integration (Russia)

> Under **Federal Law No. 38-FZ** (Advertising), as amended effective September 1, 2023, every commercial electronic advertising message distributed in Russia must carry an **ERID** (Electronic Registration Identifier). This applies to: email, SMS, Telegram broadcasts, WhatsApp campaigns, push notifications.

### ОРД Operator: VK ОРД

This implementation uses **VK ОРД** (`https://ord.vk.com/`) as the primary ОРД operator.

Alternative ОРД operators: Яндекс ОРД, ОРД МТС, ОРД Ozon, ОРД Weborama.

### ERID Workflow (implemented in WF-3)

```
1. Pre-campaign: Create ad creatives in n8n
        ↓
2. Register creative with VK ОРД API
   POST https://ord.vk.com/api/v1/creatives
   → Returns: erid_token (e.g. "LdtCK5vPk")
        ↓
3. Inject ERID token into message body
   Email footer: "Рекламодатель: [Brand]. ERID: LdtCK5vPk"
   SMS suffix:   " Реклама ERID:LdtCK5vPk"
   TG caption:   "Реклама. ERID: LdtCK5vPk"
        ↓
4. Send message via ESP / Wazzup24 / SMS.ru
        ↓
5. Post-send: Report impressions back to VK ОРД
   POST https://ord.vk.com/api/v1/statistics
   → Required within 30 days of campaign end
        ↓
6. Store: erid_tokens table in Postgres for audit
```

### ERID Token Format in Messages

- **Email:** Token in footer, minimum 8pt font, unambiguous: `Реклама. ИНН: 7707123456. ERID: LdtCK5vPk`
- **SMS:** Append to message: ` Рекл. ERID:LdtCK5vPk` (space-efficient format allowed for SMS)
- **WhatsApp/Telegram:** Include in caption or message body, same format as email footer
- **Push:** Include in push body or as URL parameter: `?erid=LdtCK5vPk`

> **Non-compliance penalty:** ₽100,000–500,000 (administrative fine per article 18.1 КоАП), plus reputational risk. As of 2026, Роскомнадзор is actively auditing advertising distributors.

---

## 6. WhatsApp 24-Hour Session Window

WhatsApp Business Cloud API enforces a **24-hour session window**:

- You may send **any message** (free-form or template) within 24 hours of the last user-initiated message.
- After 24 hours of user inactivity, you may ONLY send pre-approved **Message Templates** (HSM — Highly Structured Messages).
- Template messages require **WhatsApp Business Manager pre-approval** (24–72h review time).

### Cascade Design Implication (WF-2)

```
Cart abandon detected
  └── Step 1 (0-30min): Email ← NO session constraint
  └── Step 2 (2h): SMS ← NO session constraint  
  └── Step 3 (6h): WhatsApp
        ├── IF user messaged us in last 24h → send free-form cart recovery message
        └── IF no session (cold outreach) → send pre-approved template:
              Template name: "abandoned_cart_recovery_v1"
              Approved text: "Привет {{1}}! Вы забыли в корзине: {{2}}. 
                              Завершите покупку: {{3}} — скидка {{4}}% ещё {{5}} часов."
```

**Wazzup24 session handling:** Wazzup24 abstracts the 24h window check — use the `session_active` field in their contact API to check before sending free-form, or always use templates for cold outreach.

**Twilio WhatsApp:** Pass `StatusCallback` to track message delivery; implement template fallback in n8n code node if `MessageStatus = undelivered`.

---

## 7. Channel Coverage

| Channel | Global Track | RU Track | Notes |
|---------|-------------|----------|-------|
| Email (marketing) | Customer.io | Unisender | Dual delivery per geo_market |
| Email (transactional) | Postmark | Postmark (or Unisender) | Postmark has RU-accessible IPs |
| SMS | Twilio | SMS.ru | SMS.ru required for +7 numbers |
| WhatsApp | Twilio Business Cloud API | Wazzup24 | 24h session window applies both |
| Telegram | Custom bot (ai-scripts/telegram-bot.ts) | Wazzup24 | Wazzup24 for RU business routing |
| Push (web) | OneSignal | Pushwoosh | Pushwoosh has RU data residency |
| Push (mobile iOS) | OneSignal | Pushwoosh | APNs via both |
| Push (mobile Android) | OneSignal | Pushwoosh | FCM via both |

---

## 8. Workflow Summaries

### WF-1: Welcome Series (7-email nurture)
- **Trigger:** `contact.created` event or webhook from signup form
- **Duration:** 14 days
- **Emails:** D0, D1, D3, D5, D7, D10, D14
- **Re-engagement fork:** If no open by D7, switch to SMS + Telegram outreach
- **AI:** Claude claude-haiku-4-5 personalizes subject lines per contact profile
- **RU variant:** Unisender API, ERID token injected if promo content

### WF-2: Abandoned Cart Cascade
- **Trigger:** `cart.abandoned` webhook (Shopify / custom)
- **Steps:** Email (30min) → SMS (2h) → WhatsApp/Telegram (6h)
- **Stop condition:** `order.completed` event suppresses all steps
- **WhatsApp:** Template message if no active session; free-form if session active (last 24h)

### WF-3: ERID Promo Campaign
- **Trigger:** Manual or scheduled campaign launch
- **Steps:** Register creative with VK ОРД → inject ERID → send → report impressions
- **Channels:** Email (Unisender) + SMS (SMS.ru) + WhatsApp/TG (Wazzup24)
- **Audit:** All tokens and impression reports stored in `erid_tokens` table

---

## 9. AI-Powered Components

### deliverability-gate.ts
Pre-flight check before any bulk send:
1. DNS lookup: SPF, DKIM, DMARC records
2. Gmail Feb 2024 compliance: List-Unsubscribe-Post header validation
3. Postmaster Tools API: spam rate check (if >0.08%, block send)
4. Suppression list cross-check
5. Returns `{ pass: boolean, issues: string[], score: number }`

### personalization.ts
Uses **Claude claude-haiku-4-5** (Anthropic API):
- Input: contact profile (name, purchase history, last_open, category affinities, geo_market)
- Output: personalized subject line + preview text + first paragraph body
- Rate: ~$0.0004 per contact (Haiku 4.5 pricing, 2026)
- Batch size: 100 contacts per API call (prompt caching reduces cost ~70%)
- RU track: generates Russian-language copy if `geo_market=RU`

### telegram-bot.ts
TypeScript Telegram bot for lead capture:
- Commands: `/start`, `/subscribe`, `/unsubscribe`, `/promo`
- Webhook-based (not polling) for production
- Stores chat_id in Postgres `contacts` table
- Emits `contact.created` event to n8n webhook for welcome series trigger
- ERID: promotional messages include ERID token in caption

---

## 10. Cost Breakdown (2026)

### Scenario: 10,000 contacts, 50k email sends/mo, 2k SMS, 500 WhatsApp

#### Global Track (Track A)

| Component | Monthly USD (2026) |
|-----------|-------------------|
| Customer.io (10k MTU) | $100 |
| Postmark (50k sends) | $25 |
| Twilio SMS (2k SMS at $0.0079) | $16 |
| Twilio WhatsApp (500 msgs at $0.005) | $2.50 |
| OneSignal (up to 10k subs) | Free |
| Claude claude-haiku-4-5 AI (10k personalizations) | $4 |
| n8n self-hosted (VPS 2 vCPU/4GB) | $12 |
| **Track A Total** | **~$160/mo** |

#### RU Track (Track B, without Mindbox CDP)

| Component | Monthly RUB (2026) |
|-----------|-------------------|
| Unisender (50k sends) | ₽2,500 |
| SMS.ru (2k SMS at ₽4/сообщение) | ₽8,000 |
| Wazzup24 (500 WhatsApp/TG msgs) | ₽3,500 |
| Pushwoosh (10k devices) | ₽1,800 ($19) |
| VK ОРД (ERID issuance) | ₽0 (free with VK Ad account) |
| **Track B Total** | **~₽15,800/mo (~$175 at 90 RUB/USD)** |

#### **Total Both Tracks: ~$335/mo** (well within Growth tier $100–$2,000)

#### Scaling: 100k contacts, 500k email sends/mo

| Scenario | Cost |
|----------|------|
| Global Track A | ~$700/mo (Customer.io $600 + Postmark $75 + Twilio) |
| RU Track B (no Mindbox) | ~₽45,000/mo |
| RU Track B (with Mindbox) | ~₽100,000–250,000/mo |
| **Full dual-track at 100k** | **~$1,200–3,000/mo** |

---

## 11. Deliverability Runbook

### Domain Warm-Up Schedule (NEW sending domain)

| Week | Daily Send Volume | Segment |
|------|-------------------|---------|
| 1 | 500/day | Most engaged (opened <30 days) |
| 2 | 2,000/day | Engaged <60 days |
| 3 | 5,000/day | Engaged <90 days |
| 4 | 10,000/day | Full active list |
| 5+ | Scale by 50%/week | Monitor bounce + complaint rate |

**Never skip warm-up.** Sending to full cold list from a new domain guarantees spam folder placement.

### Bounce Rate Thresholds

| Rate | Action |
|------|--------|
| <1% | Normal |
| 1–2% | Investigate; clean hard bounces from list immediately |
| >2% | STOP sending; full list hygiene required before next send |

### Monitoring Checklist (Daily)

- [ ] Google Postmaster Tools: domain reputation + spam rate
- [ ] Grafana dashboard: bounce rate by ESP, complaint rate
- [ ] Unisender dashboard: Mail.ru/Yandex delivery rate (target >97%)
- [ ] SMS.ru: delivery rate by operator (target >95%)
- [ ] n8n execution log: no workflow failures

---

## 12. Quick Start

```bash
# 1. Clone / copy this impl
cd /path/to/your/project

# 2. Copy and fill environment variables
cp .env.example .env
nano .env   # Fill API keys (see .env.example for all required vars)

# 3. Run setup script
bash scripts/setup.sh

# 4. Start stack
docker-compose up -d

# 5. Health check
bash scripts/health-check.sh

# 6. Import n8n workflows
# Open http://localhost:5678
# Settings → Import from File → import each JSON from n8n-workflows/

# 7. Domain warm-up
bash scripts/warmup-domain.sh --domain yourdomain.com --daily-limit 500

# 8. Verify deliverability gate
npx ts-node ai-scripts/deliverability-gate.ts --domain yourdomain.com
```

---

## 13. Security & Compliance Checklist

- [ ] All API keys in `.env` — never committed to git (`.env` in `.gitignore`)
- [ ] Postgres: SSL enabled (`sslmode=require`), not exposed to public internet
- [ ] n8n: basic auth or SSO enabled (never expose port 5678 publicly without auth)
- [ ] DKIM private key: stored only in Postmark/Customer.io — never in this repo
- [ ] GDPR: opt-in consent stored in `contacts.consent_global` with timestamp + IP
- [ ] Russian FZ-152 (personal data): if storing RU user data, ensure data residency in Russia OR ensure consent for cross-border transfer
- [ ] ERID: all commercial RU campaign messages carry valid token (automated by WF-3)
- [ ] WhatsApp: never send template messages without prior user opt-in
- [ ] SMS: STOP keyword handler configured in both Twilio and SMS.ru
- [ ] Suppression list: globally synced across all ESPs via `suppressions` table
