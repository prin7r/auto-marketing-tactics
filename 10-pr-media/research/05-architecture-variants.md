# PR / Работа с Медиа — Architecture Variants (Wave 05)

**Date:** April 2026
**Context:** B2B marketing analytics company (marketing analytics, tactical/strategic services, reports)
**Markets:** Russia (primary), Global (secondary)
**Based on research:** files 01–04 (tools, APIs, templates, methodologies)

---

## Overview

This document describes 12 production-grade PR and media stack variants, ranging from zero-budget startup setups to enterprise war-room configurations. Each variant covers: media monitoring, influencer management, press release distribution, sentiment NLP, and reputation management — the five functional layers of a modern PR stack.

Each variant is scored on six axes (0–10):
- **Coverage** — breadth and depth of media/social signal collection
- **Cost** — inverse of monthly spend (10 = near-zero cost)
- **Speed of Detection** — time from publication to alert (10 = <1 min)
- **Response SLA** — how fast the stack enables a public response (10 = minutes)
- **Creator ROI** — measurable influencer/creator performance tracking (10 = granular)
- **Compliance** — readiness for 152-ФЗ, ERID/ФЗ-38, GDPR, SOC-2 (10 = full)

---

## Decision Matrix

| # | Name | Monthly Cost (2026) | Coverage | Cost Score | Speed | Response SLA | Creator ROI | Compliance | Best For |
|---|------|---------------------|----------|------------|-------|--------------|-------------|------------|---------|
| 1 | Cision+Meltwater Global Enterprise | $8,000–15,000 | 10 | 1 | 10 | 10 | 8 | 9 | Fortune-500, global brands |
| 2 | Brand24 SMB 🇷🇺+🌍 | $150–400 | 6 | 8 | 7 | 7 | 4 | 7 | SMB, early-stage, Russia+global |
| 3 | 🇷🇺 Медиалогия + Крибрум Full Stack | ₽120K–250K ($1,350–2,800) | 9 | 3 | 9 | 8 | 7 | 10 | Russian enterprise, state-adjacent |
| 4 | Startup Ultra-Budget | $0–40 | 4 | 10 | 5 | 6 | 2 | 5 | Solo founders, pre-seed |
| 5 | Influencer-First Creator Economy | $1,500–4,000 | 7 | 4 | 7 | 7 | 10 | 6 | DTC, consumer apps, lifestyle |
| 6 | Crisis Communications War Room | $5,000–12,000 | 10 | 2 | 10 | 10 | 5 | 8 | Crisis-prone brands, public co. |
| 7 | B2B Tech PR | $800–2,500 | 7 | 5 | 7 | 8 | 5 | 7 | SaaS, B2B software, DevTools |
| 8 | Podcast-First PR Distribution | $300–900 | 5 | 7 | 5 | 6 | 7 | 6 | Thought-leadership brands |
| 9 | Local PR Multi-Market | $2,000–5,000 | 8 | 4 | 7 | 8 | 4 | 8 | Franchise, regional expansion |
| 10 | Agency Client Multi-Brand Stack | $3,000–8,000 | 8 | 3 | 8 | 8 | 7 | 8 | PR agencies (5–30 clients) |
| 11 | Influencer Agency 🇷🇺 | ₽60K–180K ($670–2,000) | 7 | 5 | 7 | 7 | 10 | 10 | RU influencer agencies, ERID |
| 12 | AI-Augmented PR | $500–1,800 | 7 | 6 | 8 | 9 | 6 | 7 | Lean PR teams, scale without headcount |

---

## Variant 1: Cision + Meltwater Global Enterprise

### Description
The full-spectrum enterprise PR platform combining Cision's journalist database and distribution network with Meltwater's real-time social listening, Muck Rack for earned media tracking, GRIN for influencer management, and PR Newswire for wide-reach press release distribution. This is the gold standard for Fortune-500 communications teams with dedicated budget and dedicated staff.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        MEDIA MONITORING LAYER                            │
│  ┌────────────────────┐    ┌─────────────────────┐    ┌────────────────┐ │
│  │  Meltwater         │    │  Cision              │    │  Brandwatch    │ │
│  │  - Social listening│    │  - Print/online news │    │  (optional)    │ │
│  │  - 300M+ sources   │    │  - Broadcast clips   │    │  - Deep social │ │
│  │  - Real-time alerts│    │  - Share of Voice    │    │    analytics   │ │
│  └─────────┬──────────┘    └──────────┬──────────┘    └───────┬────────┘ │
│            └─────────────────────────┴───────────────────────┘          │
│                                       │                                  │
│                                       ▼                                  │
│               ┌───────────────────────────────────────────┐              │
│               │  Meltwater Unified Dashboard               │              │
│               │  (sentiment score, SoV, reach, AVE,       │              │
│               │   trend alerts, brand health score)        │              │
│               └────────────────────┬──────────────────────┘              │
└────────────────────────────────────┼─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   JOURNALIST + INFLUENCER RELATIONS                      │
│  ┌──────────────────────┐          ┌──────────────────────────────────┐  │
│  │  Muck Rack           │          │  GRIN                            │  │
│  │  - 300K+ journalist  │          │  - Influencer discovery          │  │
│  │    profiles          │          │  - Campaign management           │  │
│  │  - Pitch tracking    │          │  - Performance analytics         │  │
│  │  - Coverage reports  │          │  - Contract management           │  │
│  │  - Email open rates  │          │  - ROI attribution               │  │
│  └──────────┬───────────┘          └──────────┬───────────────────────┘  │
└─────────────┼────────────────────────────────┼──────────────────────────┘
              │                                │
              ▼                                ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   PRESS RELEASE DISTRIBUTION                             │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  PR Newswire (Cision)                                            │    │
│  │  - US national + international wire                              │    │
│  │  - Targeted industry verticals                                   │    │
│  │  - Multimedia (images, video embeds)                             │    │
│  │  - SEO-indexed distribution (AP, Reuters pickup network)         │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   REPORTING + REPUTATION MGMT                            │
│  ┌───────────────────────┐    ┌─────────────────────────────────────┐    │
│  │  Cision Impact        │    │  Meltwater Reputation Reports       │    │
│  │  - Earned media value │    │  - Exec media exposure              │    │
│  │  - Board-level decks  │    │  - Competitive SoV                  │    │
│  │  - Weekly PDF reports │    │  - Crisis trend alerts              │    │
│  └───────────────────────┘    └─────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Meltwater (social + online) + Cision (print + broadcast) |
| Influencer | GRIN (campaign mgmt, ROI) |
| Press release | PR Newswire via Cision |
| Sentiment NLP | Meltwater built-in (multilingual, entity-level) |
| Reputation mgmt | Cision Impact + Meltwater Reputation module |

### Data Flow
1. Meltwater crawls 300M+ online/social sources in real time → alerts in <5 min
2. Cision monitors print, broadcast, podcasts via clipping services
3. Unified dashboard aggregates both streams; sentiment scored per mention
4. PR team logs journalist contacts in Muck Rack; pitches tracked per journalist
5. Influencer campaigns run through GRIN: brief → contract → content approval → publish → track
6. Press releases drafted internally → uploaded to PR Newswire → distributed to 4,000+ outlets
7. Weekly automated coverage reports generated by Cision Impact for C-suite

### Cost (2026)
| Item | Cost |
|------|------|
| Meltwater (Enterprise plan) | $3,000–6,000/mo |
| Cision (Platform + PR Newswire) | $4,000–7,000/mo |
| Muck Rack (Pro) | $500–800/mo |
| GRIN (Influencer platform) | $1,000–1,500/mo |
| **Total** | **$8,000–15,000/mo (2026)** |

### Pros
- Unmatched coverage — print, broadcast, online, social, podcasts
- Single-vendor SLA with enterprise support
- Journalist database of 300K+ with verified contacts
- Board-level reporting and AVE (advertising value equivalency) built in

### Cons
- Extremely expensive — minimum $8K/month before any usage
- Long procurement cycle (6–12 weeks for enterprise contracts)
- Overkill for any team under 20 people
- RU market coverage in Meltwater is weaker than native Russian tools

### Not For
Startups, SMBs, solo PR practitioners, companies with <$1M ARR, Russian-market-only brands.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 10/10 |
| Cost | 1/10 |
| Speed of Detection | 10/10 |
| Response SLA | 10/10 |
| Creator ROI | 8/10 |
| Compliance | 9/10 |

---

## Variant 2: Brand24 SMB 🇷🇺+🌍

### Description
A lean, cost-effective media monitoring stack suitable for SMBs operating in both Russia and global markets. Brand24 provides affordable social/web listening in Russian and English, Mention adds competitive benchmarking, Pressfeed connects directly with Russian journalists, and Claude Haiku provides on-demand sentiment classification at near-zero cost. This stack handles 80% of use cases for a fraction of enterprise pricing.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        MONITORING LAYER                                  │
│  ┌─────────────────────┐         ┌──────────────────────────────────┐   │
│  │  Brand24            │         │  Mention                         │   │
│  │  - Russian + EN     │         │  - Competitor tracking           │   │
│  │  - Social, forums,  │         │  - Share of voice vs competitors │   │
│  │    blogs, news      │         │  - Influencer discovery (basic)  │   │
│  │  - 1-hour latency   │         │  - Team collaboration            │   │
│  └──────────┬──────────┘         └──────────────────┬───────────────┘   │
│             └──────────────────────────────────────┘                    │
│                                   │                                      │
│                                   ▼                                      │
│               ┌───────────────────────────────────────┐                  │
│               │  Google Sheets / Notion (aggregation) │                  │
│               │  - Weekly coverage digest              │                  │
│               │  - Manual triage by PR team            │                  │
│               └──────────────────┬────────────────────┘                  │
└──────────────────────────────────┼──────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   SENTIMENT CLASSIFICATION (AI)                          │
│  ┌─────────────────────────────────────────────────────────────────┐     │
│  │  Claude Haiku (via Anthropic API)                               │     │
│  │  - Batch classify mentions: positive / neutral / negative /     │     │
│  │    crisis                                                        │     │
│  │  - Contextual understanding (sarcasm, RU slang)                │     │
│  │  - Input: Brand24 webhook → n8n → Haiku → write back to Sheets │     │
│  │  - Cost: ~$0.0003 per mention                                   │     │
│  └─────────────────────────────────────────────────────────────────┘     │
└──────────────────────────────────┼──────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────────┐
│              JOURNALIST OUTREACH (Russia-native)                         │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Pressfeed.ru                                                    │    │
│  │  - 50K+ российских журналистов по темам                         │    │
│  │  - Запросы журналистов (Request for Comments → expert answer)   │    │
│  │  - Прямая связь без холодных писем                              │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Brand24 (web + social, RU+EN) + Mention (competitive) |
| Influencer | Mention basic discovery + manual outreach |
| Press release | Pressfeed.ru requests (inbound) + email |
| Sentiment NLP | Claude Haiku via API (batch, $0.0003/mention) |
| Reputation mgmt | Manual triage + Google Sheets dashboard |

### Data Flow
1. Brand24 monitors brand keywords across VK, Telegram, Twitter/X, RuNet news sites, blogs
2. Mention tracks competitor mentions daily; weekly digest emailed to team
3. Brand24 webhooks fire on high-reach mentions → n8n workflow triggers Haiku classification
4. Crisis-flagged mentions (negative + high reach) trigger Slack alert within 1 hour
5. PR manager logs into Pressfeed.ru daily — answers journalist queries in their beat
6. Monthly Brand24 PDF report auto-generated and sent to stakeholders

### Cost (2026)
| Item | Cost |
|------|------|
| Brand24 (Pro plan) | $99/mo |
| Mention (Solo/Pro) | $41–99/mo |
| Pressfeed.ru (base) | ₽3,900/mo (~$43) |
| Claude Haiku (~10K mentions/mo) | ~$3/mo |
| n8n (self-hosted or cloud) | $0–20/mo |
| **Total** | **$150–270/mo (2026) / ₽13K–24K** |

### Pros
- Excellent price-to-coverage ratio for Russia + global
- Pressfeed is best native entry point to Russian journalists
- Haiku NLP adds sophisticated sentiment at near-zero cost
- No enterprise contracts — monthly subscriptions, cancel anytime
- Brand24 has solid VK and Telegram coverage (rare among Western tools)

### Cons
- 1-hour minimum latency for Brand24 (not real-time)
- No broadcast/print media monitoring
- Influencer management is manual; no dedicated influencer platform
- Mention's RU coverage is weaker than Brand24
- No press release wire distribution

### Not For
Brands that need TV/radio monitoring, companies requiring <5 min detection, influencer programs with >10 active creators.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 6/10 |
| Cost | 8/10 |
| Speed of Detection | 7/10 |
| Response SLA | 7/10 |
| Creator ROI | 4/10 |
| Compliance | 7/10 |

---

## Variant 3: 🇷🇺 Медиалогия + Крибрум Full Stack

### Description
The professional Russian-native PR intelligence stack. Медиалогия covers traditional and online media (federal TV, print, news aggregators, RuNet) with regulatory-grade archiving. Крибрум provides deep social media analytics on VK, Telegram, OK.ru, and Dzen. Pressfeed handles journalist relationships. СКАН-Интерфакс integrates into the financial/corporate information layer. LiveDune manages influencer analytics. This stack is the de-facto standard for large Russian enterprises, state corporations, and government-adjacent organizations.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│               TRADITIONAL + ONLINE MEDIA MONITORING                     │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Медиалогия                                                      │    │
│  │  - 100K+ СМИ источников (федеральные, региональные, отраслевые) │    │
│  │  - ТВ, радио, интернет-СМИ, печать                              │    │
│  │  - Индекс цитируемости (ИЦ) — официальный отраслевой рейтинг   │    │
│  │  - Архивирование по 149-ФЗ                                      │    │
│  │  - API для выгрузки в BI-системы                                │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               SOCIAL MEDIA + TELEGRAM INTELLIGENCE                       │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Крибрум                                                         │    │
│  │  - ВКонтакте, Telegram-каналы, Одноклассники, Дзен, TikTok RU  │    │
│  │  - Интонационный анализ (русскоязычный NLP)                     │    │
│  │  - Карта распространения материала (вирусный трекинг)           │    │
│  │  - Выявление фейков и ИПСО (нарратив-детектор)                 │    │
│  │  - Спецмодули: политика, финансы, медиа-персоны                 │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│              PRESS + INFLUENCER RELATIONS                                │
│  ┌────────────────────────┐    ┌───────────────────────────────────┐     │
│  │  Pressfeed.ru          │    │  LiveDune                         │     │
│  │  - Запросы редакций    │    │  - Instagram, TikTok, VK, Dzen    │     │
│  │  - База журналистов    │    │  - Engagement rate, охват, прирост│     │
│  │  - Публикация пресс-   │    │  - Рейтинг блогеров по нишам     │     │
│  │    релизов             │    │  - Динамика подписчиков           │     │
│  └────────────────────────┘    └───────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│              FINANCIAL/CORPORATE INTELLIGENCE LAYER                      │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  СКАН-Интерфакс                                                  │    │
│  │  - Новости по конкретным юрлицам (ИНН-привязка)                 │    │
│  │  - Арбитраж, реестр, проверки контрагентов                     │    │
│  │  - Мониторинг конкурентов в деловых СМИ                        │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring (media) | Медиалогия (TV + print + web, 100K+ sources) |
| Monitoring (social) | Крибрум (VK, Telegram, OK, Dzen) |
| Journalist outreach | Pressfeed.ru |
| Press release | ТАСС Press Release Wire / РИА новости пресс-служба |
| Sentiment NLP | Медиалогия built-in NLP + Крибрум интонационный анализ |
| Influencer mgmt | LiveDune (analytics + reporting) |
| Corporate intelligence | СКАН-Интерфакс |
| Reputation mgmt | Медиалогия Reputation module |

### Data Flow
1. Медиалогия indexes mentions in federal/regional/industry media within 15 min
2. Крибрум monitors social channels in real time (Telegram alert <10 min)
3. Both streams feed unified dashboard; NLP scores applied automatically
4. Viral content detected by Крибрум triggers Slack/email escalation
5. PR team uses Pressfeed to respond to journalist queries proactively
6. LiveDune generates weekly influencer performance reports
7. СКАН-Интерфакс alerts when competitors mentioned in business media

### Cost (2026)
| Item | Cost |
|------|------|
| Медиалогия (Professional) | ₽60,000–100,000/mo ($670–1,120) |
| Крибрум (Business) | ₽30,000–60,000/mo ($335–670) |
| Pressfeed.ru (Pro) | ₽9,900/mo ($110) |
| СКАН-Интерфакс | ₽15,000–30,000/mo ($170–335) |
| LiveDune (Brand) | ₽4,990/mo ($56) |
| **Total** | **₽120K–205K/mo ($1,340–2,300) (2026)** |

### Pros
- Best-in-class for Russian-language media monitoring — nothing comparable in global tools
- TV and radio clipping (critical for corporate reputation in Russia)
- Fully 152-ФЗ compliant — data stored in Russia
- Медиалогия ИЦ accepted as industry standard in RU press reports
- Крибрум detects narratives/disinformation campaigns

### Cons
- Not useful for non-Russian markets (minimal foreign coverage)
- Higher cost than Western SMB tools
- No native influencer contract management (LiveDune is analytics-only)
- Long onboarding for Медиалогия API integration

### Not For
Global-only brands, companies without Russian-language presence, budgets under ₽50K/month.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 9/10 |
| Cost | 3/10 |
| Speed of Detection | 9/10 |
| Response SLA | 8/10 |
| Creator ROI | 7/10 |
| Compliance | 10/10 |

---

## Variant 4: Startup Ultra-Budget

### Description
The absolute minimum viable PR monitoring stack for pre-seed or bootstrapped companies. Uses only free tiers or pay-per-use tools. Google Alerts as the backbone, Feedly for RSS aggregation, Awario free plan for social mention tracking, HARO/Connectively for inbound journalist opportunities, and Claude Sonnet 4.6 for pitch drafting and press release writing. Total cost: under $40/month. Designed for founders who cannot yet justify a PR budget.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                        MONITORING (FREE)                                 │
│  ┌───────────────────┐   ┌──────────────┐   ┌────────────────────────┐  │
│  │  Google Alerts    │   │  Feedly Free │   │  Awario (Free tier)    │  │
│  │  - Brand name     │   │  - Industry  │   │  - Social + web        │  │
│  │  - CEO name       │   │    blogs     │   │  - 500 mentions/mo cap │  │
│  │  - Product name   │   │  - Competitor│   │  - 3-day delay         │  │
│  │  - Competitors    │   │    RSS feeds │   │                        │  │
│  └────────┬──────────┘   └──────┬───────┘   └──────────┬─────────────┘  │
│           └────────────────────┴──────────────────────┘                 │
│                                 │                                        │
│                                 ▼                                        │
│               ┌─────────────────────────────────────┐                   │
│               │  Gmail + Google Sheets              │                   │
│               │  (manual triage, coverage log)      │                   │
│               └────────────────────┬────────────────┘                   │
└────────────────────────────────────┼─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               INBOUND JOURNALIST OPPORTUNITIES                           │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  HARO / Connectively (free plan)                                 │    │
│  │  - 3x daily email digest with journalist queries                 │    │
│  │  - Founder or expert responds to relevant queries                │    │
│  │  - Typical outcomes: Forbes, TechCrunch, Inc. mentions           │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────┼──────────────────────────────────────┘
                                   │
                                   ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               AI-ASSISTED CONTENT + PITCH WRITING                       │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Claude Sonnet 4.6 (Anthropic API or claude.ai)                  │    │
│  │  - Press release drafting from bullet points                     │    │
│  │  - HARO response personalization per journalist                  │    │
│  │  - Pitch email variants (A/B testing)                            │    │
│  │  - Media kit copy                                                │    │
│  │  Cost: ~$5–15/mo at typical PR writing volume                   │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Google Alerts (free) + Feedly Free + Awario free |
| Influencer | Manual DM outreach; no platform |
| Press release | Email + free PR Newswire alternatives (EIN Presswire, PRLog) |
| Sentiment NLP | Manual reading + Claude Sonnet 4.6 on-demand |
| Reputation mgmt | Google Search console + manual monitoring |

### Data Flow
1. Google Alerts sends daily digest for brand/competitor keywords to Gmail
2. Feedly aggregates 20–50 RSS feeds: tech blogs, industry publications, competitor newsrooms
3. Awario free plan surfaces social mentions 3× per week
4. Founder opens HARO digest 3× daily, identifies relevant queries (takes ~10 min/day)
5. Claude drafts HARO responses using company one-pager as context
6. For press releases: Claude drafts from founder bullet points → founder edits → distributed via EIN Presswire ($0–25/release)
7. Monthly: Google Sheets updated with coverage log manually

### Cost (2026)
| Item | Cost |
|------|------|
| Google Alerts | $0 |
| Feedly Free | $0 |
| Awario Free | $0 |
| HARO/Connectively (free) | $0 |
| Claude API (Sonnet 4.6, ~50K tokens/mo) | ~$8/mo |
| EIN Presswire (per release) | $0–25/release |
| **Total** | **$0–40/mo (2026)** |

### Pros
- Effectively free — no subscription commitment
- Claude provides enterprise-quality pitch writing at negligible cost
- HARO/Connectively is one of the highest-ROI PR tactics for early-stage companies
- Google Alerts covers major news publications very reliably

### Cons
- Awario free tier has severe caps (500 mentions, 3-day delay)
- No TV/radio/print monitoring at all
- Google Alerts misses social media (Twitter/X, Telegram, VK, TikTok)
- No influencer management — fully manual
- Requires high manual effort: 30–60 min/day for proper execution
- Press release distribution reach is minimal with free wires

### Not For
Series A+ companies, brands in crisis, teams needing real-time alerts, Russian-market brands needing VK/Telegram monitoring.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 4/10 |
| Cost | 10/10 |
| Speed of Detection | 5/10 |
| Response SLA | 6/10 |
| Creator ROI | 2/10 |
| Compliance | 5/10 |

---

## Variant 5: Influencer-First Creator Economy

### Description
A stack built entirely around creator relationships, designed for direct-to-consumer brands, consumer apps, lifestyle products, and gaming companies. GRIN manages the full creator lifecycle. AspireIQ (now Aspire) handles discovery and marketplace. TikTok Creator Marketplace and Meta Creator Studios provide first-party data. HypeAuditor provides independent fraud detection and ROI validation. Media monitoring is secondary — this stack optimizes for creator ROI above all else.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   CREATOR DISCOVERY + VETTING                            │
│  ┌──────────────────┐   ┌────────────────────┐   ┌────────────────────┐ │
│  │  HypeAuditor     │   │  AspireIQ (Aspire) │   │  TikTok Creator    │ │
│  │  - Audience      │   │  - Marketplace     │   │  Marketplace       │ │
│  │    authenticity  │   │  - Discovery by    │   │  - Native TikTok   │ │
│  │  - Fraud score   │   │    niche/audience  │   │    creator data    │ │
│  │  - Engagement    │   │  - Brief + collab  │   │  - In-platform     │ │
│  │    rate quality  │   │    workflow        │   │    campaign setup  │ │
│  └─────────┬────────┘   └─────────┬──────────┘   └────────┬───────────┘ │
│            └─────────────────────┴──────────────────────┘              │
│                                   │                                      │
│                                   ▼                                      │
│               ┌───────────────────────────────────────┐                  │
│               │  GRIN (Creator Relationship Platform) │                  │
│               │  - Central source of truth for all    │                  │
│               │    creators                           │                  │
│               │  - Contracts + payment management     │                  │
│               │  - Content approval workflow          │                  │
│               │  - UTM + promo code tracking          │                  │
│               └────────────────────┬──────────────────┘                  │
└────────────────────────────────────┼─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   CONTENT PUBLICATION + TRACKING                         │
│  ┌──────────────────────┐         ┌──────────────────────────────────┐   │
│  │  Meta Creator Studio │         │  TikTok Ads Manager              │   │
│  │  - IG + FB posts     │         │  - Spark Ads (boost creator      │   │
│  │  - Reel performance  │         │    content as paid)              │   │
│  │  - Story analytics   │         │  - Creator content licensing     │   │
│  └──────────┬───────────┘         └──────────────────────┬───────────┘   │
└─────────────┼──────────────────────────────────────────┼─────────────────┘
              │                                          │
              └──────────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   ROI REPORTING + PERFORMANCE LAYER                      │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  HypeAuditor Analytics + GRIN Reports                           │    │
│  │  - EMV (Earned Media Value) per creator                         │    │
│  │  - CPM, CPC, CPE by platform                                    │    │
│  │  - Promo code conversion tracking                               │    │
│  │  - Audience overlap analysis across creator roster              │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | GRIN + HypeAuditor (creator-centric, not brand mention monitoring) |
| Influencer | GRIN (CRM) + AspireIQ (discovery) + TikTok Creator Marketplace |
| Press release | Not primary; creator content replaces traditional press |
| Sentiment NLP | GRIN comment sentiment + HypeAuditor audience analysis |
| Reputation mgmt | Creator content audit + brand safety scoring (HypeAuditor) |

### Data Flow
1. HypeAuditor vets creator candidates: audience authenticity >85%, engagement rate benchmark check
2. AspireIQ marketplace surfaces nano/micro/macro creators by vertical
3. Vetted creators added to GRIN CRM; brief assigned, contract generated
4. Creator produces content → submitted through GRIN for approval
5. Approved content published; UTM links + promo codes added
6. TikTok: Spark Ads boost top-performing creator posts (1.5–3× organic reach)
7. GRIN + HypeAuditor weekly reports show EMV, conversions, CPE by creator

### Cost (2026)
| Item | Cost |
|------|------|
| GRIN (scaling plan, ~50 creators) | $1,000–1,500/mo |
| HypeAuditor (Professional) | $399–599/mo |
| AspireIQ (Brand plan) | $500–1,000/mo |
| TikTok Creator Marketplace | Free (platform fee) |
| Meta Creator Studio | Free |
| **Total (platform costs)** | **$1,900–3,100/mo (2026)** |
| + Creator fees (budget-dependent) | $2,000–20,000/mo |

### Pros
- Best-in-class creator ROI tracking — granular CPE, EMV, conversion attribution
- HypeAuditor's fraud detection prevents budget waste on fake audiences
- GRIN scales from 10 to 1,000+ creators without process change
- TikTok Spark Ads integration multiplies creator content reach at low CPM

### Cons
- No traditional media monitoring (no press/TV/news)
- Not suitable for B2B brands where creators are not a primary channel
- Requires dedicated influencer manager (not a tool you can run solo)
- Creator fees on top of platform costs quickly push to $5K–25K/mo total

### Not For
B2B companies, brands without a visual/video product, crisis communication, companies needing traditional press coverage.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 7/10 |
| Cost | 4/10 |
| Speed of Detection | 7/10 |
| Response SLA | 7/10 |
| Creator ROI | 10/10 |
| Compliance | 6/10 |

---

## Variant 6: Crisis Communications War Room

### Description
A purpose-built crisis detection and response stack for companies with significant reputation exposure: public companies, controversial sectors (fintech, crypto, pharma, energy), or brands that have experienced prior crises. Signal AI provides early warning at institutional grade. Talkwalker's ViralAlert detects viral negative content within minutes. A dedicated Slack #pr-war-room channel with pre-defined escalation runbooks enables coordinated response in under 30 minutes from incident detection.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│               EARLY WARNING SYSTEM (INSTITUTIONAL GRADE)                 │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Signal AI                                                       │    │
│  │  - 4M+ sources (news, broadcast, podcasts, social)               │    │
│  │  - AI narrative detection (tracks emerging story angles)         │    │
│  │  - Regulatory/government document monitoring                     │    │
│  │  - Country/language-specific crisis scoring                      │    │
│  │  - Integration: Slack webhook + PagerDuty for on-call escalation │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │ Alert: Risk score > threshold
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               VIRAL DETECTION + SOCIAL MONITORING                        │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Talkwalker                                                      │    │
│  │  - ViralAlert: detects content going viral before peak           │    │
│  │  - 150M+ websites, forums, social                                │    │
│  │  - Sentiment velocity tracking (rate of change, not just score) │    │
│  │  - Custom crisis dashboards with pre-built KPI widgets           │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   RESPONSE COORDINATION                                  │
│  ┌─────────────────────────────┐     ┌──────────────────────────────┐    │
│  │  Slack #pr-war-room         │     │  Zoom (Crisis Bridge)        │    │
│  │  - Auto-post Signal AI      │     │  - Standing crisis call room │    │
│  │    alerts                   │     │  - Auto-dial on P1 alert     │    │
│  │  - Runbook links by crisis  │     │  - External comms team       │    │
│  │    type (data breach /      │     │    looped in                 │    │
│  │    exec controversy /       │     └──────────────────────────────┘    │
│  │    product failure)         │                                         │
│  │  - Approval flow:           │                                         │
│  │    Draft → Legal → CEO →    │                                         │
│  │    Publish                  │                                         │
│  └─────────────────────────────┘                                         │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   DISTRIBUTION + REPUTATION RECOVERY                     │
│  ┌──────────────────────────┐    ┌──────────────────────────────────┐    │
│  │  Cision Distribution     │    │  Reputation.com / Mention        │    │
│  │  - Crisis statement wire │    │  - Search result monitoring      │    │
│  │  - Stakeholder email list│    │  - Google autocomplete tracking  │    │
│  │  - Journalist direct push│    │  - Review response management    │    │
│  └──────────────────────────┘    └──────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Signal AI (primary) + Talkwalker (social/viral) |
| Influencer | Cision journalist direct list (rapid outreach) |
| Press release | Cision wire (crisis statement) |
| Sentiment NLP | Talkwalker AI (real-time velocity tracking) |
| Reputation mgmt | Reputation.com + ongoing Talkwalker post-crisis monitoring |

### Data Flow
1. Signal AI monitors 4M+ sources continuously; narrative risk scored every 15 min
2. Risk score crosses threshold → Slack #pr-war-room alert posted automatically
3. Talkwalker ViralAlert fires if content acceleration >3× baseline in 30 min
4. On-call PR lead receives PagerDuty page for P1 events
5. Zoom crisis bridge auto-scheduled; participants notified via Slack
6. Draft statement prepared (pre-approved templates) → Slack approval flow
7. Approved statement: distributed via Cision wire + journalist direct pitch within 30 min
8. Post-crisis: 30-day Talkwalker reputation recovery dashboard; weekly SoV reports

### Cost (2026)
| Item | Cost |
|------|------|
| Signal AI (Enterprise) | $3,000–5,000/mo |
| Talkwalker (Professional) | $2,000–3,500/mo |
| Cision (Distribution + contacts) | $800–2,000/mo |
| Zoom (Business) | $25–50/mo |
| Reputation.com (Pro) | $500–1,500/mo |
| **Total** | **$6,325–12,050/mo (2026)** |

### Pros
- Response time from incident to published statement: <30 minutes
- Signal AI detects regulatory and government signals before they become news
- Talkwalker ViralAlert is industry-leading for early viral detection
- Pre-built crisis runbooks eliminate decision paralysis
- PagerDuty integration ensures 24/7 on-call coverage

### Cons
- Extremely high cost for most companies
- Overkill for companies without genuine crisis exposure
- Requires dedicated PR crisis manager who knows the tooling
- Talkwalker and Signal AI have significant contract minimums

### Not For
Startups, B2B niche companies with low public profile, companies in non-regulated industries without reputational risk.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 10/10 |
| Cost | 2/10 |
| Speed of Detection | 10/10 |
| Response SLA | 10/10 |
| Creator ROI | 5/10 |
| Compliance | 8/10 |

---

## Variant 7: B2B Tech PR

### Description
A stack optimized for software companies, SaaS, developer tools, and B2B tech brands where the PR goal is analyst engagement, G2/Capterra review generation, LinkedIn thought leadership, and enterprise media (TechCrunch, VentureBeat, The Information). Muck Rack manages journalist relationships. HubSpot CRM tracks media coverage as a sales touch. Pitchbook provides investor/analyst intelligence. G2 announcements and Product Hunt launches function as PR events.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   MEDIA + ANALYST INTELLIGENCE                           │
│  ┌───────────────────────────┐      ┌────────────────────────────────┐  │
│  │  Muck Rack                │      │  Pitchbook                     │  │
│  │  - Tech journalist DB     │      │  - Analyst coverage tracking   │  │
│  │  - Beat-based filtering   │      │  - VC/investor mentions        │  │
│  │    (cloud, AI, security)  │      │  - Competitor funding news     │  │
│  │  - Email tracking         │      │  - M&A signals                 │  │
│  │  - Coverage reports       │      └────────────────────────────────┘  │
│  └──────────────┬────────────┘                                           │
└─────────────────┼────────────────────────────────────────────────────────┘
                  │
                  ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   CRM-INTEGRATED MEDIA PIPELINE                          │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  HubSpot (Marketing + CRM)                                       │    │
│  │  - Log journalist contacts as HubSpot contacts                   │    │
│  │  - Track: "Journalist John @ TechCrunch opened pitch"            │    │
│  │  - Coverage links auto-added to deal records                     │    │
│  │  - Media coverage as "top-of-funnel influence" in pipeline       │    │
│  │  - LinkedIn integration: publish thought-leadership articles     │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   B2B PR DISTRIBUTION CHANNELS                           │
│  ┌─────────────────────┐   ┌────────────────────┐   ┌─────────────────┐ │
│  │  PR Newswire        │   │  G2 Crowd          │   │  Product Hunt   │ │
│  │  (tech vertical     │   │  - Announcement    │   │  - Launch event │ │
│  │   distribution)     │   │    posts           │   │  - #1 Product   │ │
│  │                     │   │  - Review request  │   │    of the Day   │ │
│  │                     │   │    campaigns       │   │    coverage     │ │
│  └─────────────────────┘   └────────────────────┘   └─────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Muck Rack (journalist tracking) + Google Alerts (brand mentions) |
| Influencer | LinkedIn (analyst + expert) — no traditional influencer platform |
| Press release | PR Newswire (tech vertical) + direct pitch via Muck Rack |
| Sentiment NLP | Muck Rack sentiment + manual review |
| Reputation mgmt | G2/Capterra review management + HubSpot coverage tracking |

### Data Flow
1. Muck Rack daily digest: who covered competitors, what topics tech journalists are writing about
2. HubSpot holds master journalist contact list; pitch sent via HubSpot tracked email
3. G2 review request campaigns sent to closed customers monthly (5-star reviews → PR proof points)
4. Product Hunt launch scheduled; coverage brief sent to 20 relevant tech journalists via Muck Rack 48h before
5. Press release → PR Newswire tech vertical → 200+ tech publications
6. Coverage links logged in HubSpot deals: influence on pipeline measured quarterly
7. Pitchbook alerts on competitor funding → PR team prepares "David vs Goliath" narrative if applicable

### Cost (2026)
| Item | Cost |
|------|------|
| Muck Rack (Pro, 1 user) | $400–600/mo |
| HubSpot (Marketing Starter) | $50–200/mo |
| Pitchbook (quarterly license) | $500–1,000/mo amortized |
| PR Newswire (per release) | $300–700/release |
| G2 (review management) | $200–400/mo |
| **Total** | **$850–2,500/mo (2026)** |

### Pros
- HubSpot-PR integration makes media coverage measurable as pipeline influence
- Muck Rack tech journalist database is the best in class for B2B coverage
- G2 reviews create persistent SEO-ranked social proof
- Pitchbook gives competitive intelligence unavailable elsewhere
- Most tools integrate natively with Slack, Salesforce, HubSpot

### Cons
- Limited social media monitoring (Google Alerts only)
- No crisis detection capability
- B2B PR is slow — typical TechCrunch story takes 6–12 weeks from pitch
- Pitchbook is expensive and primarily valuable for funded companies

### Not For
Consumer brands, companies that sell to individuals (not businesses), companies without a PR/comms person to manage journalist relationships.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 7/10 |
| Cost | 5/10 |
| Speed of Detection | 7/10 |
| Response SLA | 8/10 |
| Creator ROI | 5/10 |
| Compliance | 7/10 |

---

## Variant 8: Podcast-First PR Distribution

### Description
A modern PR distribution approach that treats podcast appearances as the primary earned media channel. Podcorn and PodPitch automate the podcast booking pipeline. Muck Rack supplements for traditional media. ListenNotes provides podcast intelligence and competitive tracking. Claude Sonnet 4.6 drafts personalized pitch emails for each show's audience. Suitable for thought-leadership brands, professional services, consultants, and executive personal brands.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   PODCAST DISCOVERY + TARGETING                          │
│  ┌──────────────────────────┐       ┌──────────────────────────────────┐ │
│  │  ListenNotes API         │       │  Podcorn.com                     │ │
│  │  - 4.5M+ podcast DB      │       │  - Marketplace: hosts seeking    │ │
│  │  - Filter by category,   │       │    guests                        │ │
│  │    listener count, freq  │       │  - Automated match algorithm     │ │
│  │  - Competitor guest       │       │  - Brief submission + negotiation│ │
│  │    tracking               │       │  - Native scheduling             │ │
│  └──────────────┬────────────┘       └──────────────────────┬──────────┘ │
│                 └────────────────────────────────────────────┘           │
│                                      │                                   │
│                                      ▼                                   │
│               ┌────────────────────────────────────────────┐             │
│               │  PodPitch.com                              │             │
│               │  - AI-assisted matching                    │             │
│               │  - Podcast audience overlap analysis       │             │
│               │  - Direct booking workflow                 │             │
│               └────────────────────────────────────────────┘             │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   AI-PERSONALIZED PITCH ENGINE                           │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Claude Sonnet 4.6                                               │    │
│  │  Input: Podcast name + host name + recent 3 episode summaries   │    │
│  │         + guest bio + talking points                             │    │
│  │  Output: Personalized 150-word pitch email per show             │    │
│  │  Volume: 20–50 pitches/week                                      │    │
│  │  Cost: ~$0.02/pitch                                              │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   TRACKING + AMPLIFICATION                               │
│  ┌───────────────────────────┐      ┌──────────────────────────────┐    │
│  │  Muck Rack                │      │  Post-episode repurposing    │    │
│  │  - Track episode releases │      │  - Audiogram clips           │    │
│  │  - Traditional media      │      │  - LinkedIn article summary  │    │
│  │    supplemental           │      │  - Twitter/X thread          │    │
│  └───────────────────────────┘      └──────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | ListenNotes (podcast tracking) + Muck Rack (media mentions) |
| Influencer | Podcast hosts as micro-influencers (Podcorn/PodPitch managed) |
| Press release | Email direct pitches (AI-personalized) |
| Sentiment NLP | Manual + Claude for episode feedback analysis |
| Reputation mgmt | Google Alerts + Muck Rack |

### Data Flow
1. ListenNotes query: podcasts in target vertical, 5,000–100,000 listeners, published weekly
2. Shortlist 20 shows/week; researcher pulls recent episode topics
3. Claude drafts personalized pitch per show using episode context
4. Pitches sent via Podcorn marketplace + direct email for non-Podcorn shows
5. Bookings tracked in Airtable or Notion; prep dossier prepared per show
6. Post-episode: audiogram clip created → distributed to LinkedIn + Twitter/X
7. Muck Rack monitors if episode coverage spawns traditional media mentions

### Cost (2026)
| Item | Cost |
|------|------|
| Podcorn.com (Pro) | $49/mo |
| PodPitch (Starter) | $99/mo |
| ListenNotes API (Basic) | $99/mo |
| Muck Rack (Solo) | $250–400/mo |
| Claude API (50 pitches/week) | ~$5/mo |
| **Total** | **$502–652/mo (2026)** |

### Pros
- Podcast appearances generate long-form SEO-indexed content (show notes)
- Audience trust transfer: listeners trust host recommendations
- Claude personalizes 50 pitches/week at near-zero cost
- Podcast ROI compounds: episodes live in perpetuity vs. news articles
- Lower competition than traditional press pitching

### Cons
- No real-time monitoring capability
- Results are slow — booking cycle 4–12 weeks, episode release another 2–8 weeks
- Not effective for breaking news or crisis response
- Russian market has fewer B2B podcasts than US/EU markets
- Requires strong guest (executive must be compelling on audio)

### Not For
Companies needing fast media coverage, brands without a compelling executive spokesperson, crisis communications, Russian-language-primary markets.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 5/10 |
| Cost | 7/10 |
| Speed of Detection | 5/10 |
| Response SLA | 6/10 |
| Creator ROI | 7/10 |
| Compliance | 6/10 |

---

## Variant 9: Local PR Multi-Market

### Description
A wire-and-syndication stack optimized for companies expanding across multiple geographic markets simultaneously — US, Canada, UK, DACH, France. Uses market-specific wire services to ensure local newsroom pickup. Muck Rack provides journalist databases per market. Cision US combined with CNW (Canada) and regional European wires ensures local credibility. Suitable for franchise systems, SaaS expanding internationally, or retail chains entering new markets.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   MARKET-SPECIFIC WIRE DISTRIBUTION                      │
│  ┌────────────────┐  ┌────────────────┐  ┌───────────────┐  ┌─────────┐ │
│  │  PR Newswire   │  │  CNW Group     │  │  Business Wire│  │  dpa-AFX│ │
│  │  (USA)         │  │  (Canada)      │  │  (UK/EU)      │  │  (DACH) │ │
│  │  - AP/Reuters  │  │  - French/EN   │  │  - FTSE media │  │  - DAX  │ │
│  │    pickup       │  │    distribution│  │  - BBC wires  │  │  media  │ │
│  └───────┬─────────┘  └───────┬────────┘  └──────┬────────┘  └────┬────┘ │
│          └──────────────────┴────────────────────┴───────────────┘      │
│                               │                                          │
│                               ▼                                          │
│               ┌───────────────────────────────────────────┐              │
│               │  Cision Campaign Manager                  │              │
│               │  (unified release management, market-     │              │
│               │   specific scheduling, language variants) │              │
│               └────────────────────┬──────────────────────┘              │
└────────────────────────────────────┼─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   JOURNALIST RELATIONS (PER MARKET)                      │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Muck Rack (Multi-market journalist database)                    │    │
│  │  - US tech/business beat journalists                             │    │
│  │  - Canadian media contacts (English + French)                   │    │
│  │  - UK broadsheets + trade press                                  │    │
│  │  - German business press (Handelsblatt, WirtschaftsWoche)        │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   MONITORING (MULTI-MARKET)                              │
│  ┌───────────────────────────┐      ┌──────────────────────────────┐    │
│  │  Cision Media Monitoring  │      │  Meltwater (social layer)    │    │
│  │  - Market-segmented       │      │  - Per-country social        │    │
│  │    coverage reports       │      │    listening (Twitter, IG,   │    │
│  │  - Competitor SoV by      │      │    LinkedIn) per market      │    │
│  │    market                 │      │                              │    │
│  └───────────────────────────┘      └──────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Cision (market-specific) + Meltwater (social, per market) |
| Influencer | Local micro-influencer discovery via Muck Rack + manual |
| Press release | PR Newswire (US) + CNW (CA) + Business Wire (UK/EU) + dpa-AFX (DACH) |
| Sentiment NLP | Cision built-in (multilingual) |
| Reputation mgmt | Cision Reputation + market-specific review platforms |

### Data Flow
1. Single press release written in English → translated to French/German by in-house or AI
2. Cision Campaign Manager schedules release on market-specific timetables
3. Wires distribute simultaneously across US/CA/EU markets
4. Muck Rack journalist lists segmented by market; personal follow-up pitches sent after wire
5. Cision monitoring dashboard provides per-market coverage breakdown
6. Meltwater flags social reactions per country in real-time
7. Monthly: competitive SoV report by market — share of voice vs. local competitors

### Cost (2026)
| Item | Cost |
|------|------|
| Cision (Multi-market platform) | $1,500–3,000/mo |
| PR Newswire US (5 releases/mo) | $500–1,500/mo |
| CNW Canada (2 releases/mo) | $300–600/mo |
| Business Wire UK/EU | $400–800/mo |
| Meltwater (Social, 5 markets) | $800–1,500/mo |
| Muck Rack (Team) | $600–1,000/mo |
| **Total** | **$4,100–8,400/mo (2026)** |

### Pros
- Local wire distribution generates authentic in-market media pickup
- Single Cision platform manages all market releases and monitoring
- Multilingual journalist database covers major global markets
- Market-by-market SoV reporting supports localized strategy decisions

### Cons
- Expensive — each market's wire adds $300–800/release
- Requires translation process (AI or professional) for each market
- RU/CIS markets not well covered by Western wires
- Complexity scales with number of markets; needs dedicated PR coordinator

### Not For
Russia-only brands, companies in a single market, budgets under $2,000/month.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 8/10 |
| Cost | 4/10 |
| Speed of Detection | 7/10 |
| Response SLA | 8/10 |
| Creator ROI | 4/10 |
| Compliance | 8/10 |

---

## Variant 10: Agency Client Multi-Brand Stack

### Description
A stack designed for PR agencies managing 5–30 client accounts simultaneously. Cision provides the underlying journalist database and distribution. Prowly enables white-label newsroom pages per client and branded pitch emails. Muck Rack handles per-client coverage reporting. Slack with whitelabel client dashboards gives clients real-time visibility without agency tool access. This variant optimizes for agency operational efficiency: one team, many brands, clear client reporting.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│                   MULTI-CLIENT NEWSROOM LAYER                            │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Prowly                                                          │    │
│  │  - Branded newsroom per client (custom domain)                  │    │
│  │  - Press release CMS: create, approve, publish                  │    │
│  │  - Journalist email tracking (opens, clicks per pitch)          │    │
│  │  - Media contact segmentation by client + beat                  │    │
│  │  - Client-facing reporting portal                               │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   JOURNALIST INTELLIGENCE + PITCHING                     │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Muck Rack (Agency Plan)                                         │    │
│  │  - Shared media lists across all agency accounts                │    │
│  │  - Per-client coverage reports (exportable to PDF)              │    │
│  │  - Journalist signal: who's writing about client's vertical now │    │
│  │  - Pitch drafts tracked per journalist per client               │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   DISTRIBUTION + MONITORING                              │
│  ┌────────────────────────────┐    ┌──────────────────────────────────┐  │
│  │  Cision (Distribution)     │    │  Cision Media Monitoring         │  │
│  │  - Per-client distribution │    │  - Per-client dashboards         │  │
│  │  - PR Newswire access      │    │  - Sentiment + SoV per brand     │  │
│  │  - Clipping + archiving    │    │  - White-label report exports    │  │
│  └────────────────────────────┘    └──────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                   CLIENT COMMUNICATION LAYER                             │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Slack (Connect / Shared Channels)                               │    │
│  │  - Client invited to shared Slack channel: #client-brandname    │    │
│  │  - Coverage alerts auto-posted (Cision → Zapier → Slack)        │    │
│  │  - Monthly report PDF posted automatically                       │    │
│  │  - No direct tool access for client — Slack is the interface    │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Cision (per client) + Mention (supplemental social) |
| Influencer | Muck Rack (journalist-focused) |
| Press release | Prowly (newsroom CMS) + Cision (distribution) |
| Sentiment NLP | Cision built-in + manual client reviews |
| Reputation mgmt | Cision Reputation + client-specific alerts |

### Data Flow
1. New client onboarded: Prowly newsroom created at client-newsroom.com
2. Muck Rack media list built for client's beat + target publications
3. Press release created in Prowly → approved by client via portal → published + distributed via Cision
4. Cision monitoring starts: all client mentions auto-tagged and scored
5. Coverage alert → Zapier → Slack #client-brandname post (real-time for client)
6. Monthly: Muck Rack coverage report + Cision report merged into PDF → posted to Slack
7. Quarterly: agency reviews SoV trend, recommends new coverage targets

### Cost (2026)
| Item | Cost |
|------|------|
| Prowly (Agency plan, 10 newsrooms) | $400–800/mo |
| Muck Rack (Agency, 5 users) | $1,500–2,500/mo |
| Cision (Agency group plan) | $2,000–4,000/mo |
| Slack Connect (Business+) | $50–100/mo |
| Zapier (Pro, 10K tasks) | $50–100/mo |
| **Total (agency internal cost)** | **$4,000–7,500/mo (2026)** |
| Billable to clients at 3–5× | **$12,000–37,500 MRR** |

### Pros
- Prowly's white-label newsrooms impress clients and reduce ad-hoc requests
- Slack Connect gives clients real-time transparency without tool sprawl
- Muck Rack agency plan scales across all clients with shared journalist data
- Cision per-client billing isolates costs; easy to charge-through

### Cons
- High upfront cost for small agencies under 5 clients
- Cision's agency licensing model can be rigid; contract negotiations slow
- No dedicated influencer management (GRIN/AspireIQ not included)
- Social monitoring (Cision) weaker than Meltwater for social-heavy clients

### Not For
Agencies focused on influencer marketing (need GRIN), agencies with <5 clients (doesn't amortize), pure social media agencies.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 8/10 |
| Cost | 3/10 |
| Speed of Detection | 8/10 |
| Response SLA | 8/10 |
| Creator ROI | 7/10 |
| Compliance | 8/10 |

---

## Variant 11: Influencer Agency 🇷🇺

### Description
The professional Russian influencer marketing stack for agencies and brands with significant creator budgets in the Russian market. LiveDune provides analytics and audience quality scoring. TrendHERO adds deep fake-follower detection. Yoloco offers competitive influencer research. HypeAuditor provides international cross-market benchmarking. Upfluence handles CRM and campaign management. Telegram Ads (TG Ads) enables paid amplification through the Telegram ecosystem. **All influencer contracts involving paid promotion on Russian platforms must comply with ERID marking requirements under ФЗ-38 (Law on Advertising).**

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│               INFLUENCER DISCOVERY + AUDIENCE VETTING                   │
│  ┌─────────────────┐  ┌──────────────────┐  ┌────────────────────────┐  │
│  │  LiveDune       │  │  TrendHERO       │  │  Yoloco                │  │
│  │  - Instagram,   │  │  - Fake follower │  │  - RU influencer       │  │
│  │    TikTok,VK,   │  │    deep analysis │  │    competitive DB      │  │
│  │    Dzen, Shorts │  │  - Engagement    │  │  - Audience overlap    │  │
│  │  - Analytics,   │  │    quality score │  │  - Category rankings   │  │
│  │    reach, ER    │  │  - Mass-follow   │  │  - Cost benchmarks     │  │
│  │  - Dynamic      │  │    detection     │  │    by reach tier       │  │
│  │    subscriber   │  │  - 0–100 risk    │  └────────────────────────┘  │
│  │    tracking     │  │    score         │                              │
│  └────────┬────────┘  └────────┬─────────┘                              │
│           └──────────────────┘                                          │
│                     │                                                    │
│                     ▼                                                    │
│          ┌────────────────────────────┐                                 │
│          │  HypeAuditor               │                                 │
│          │  - International benchmark │                                 │
│          │  - Cross-platform audience │                                 │
│          │    overlap (deduplicate)   │                                 │
│          └────────────────────────────┘                                 │
└──────────────────────────────────────────────────────────────────────────┘
              │ Approved influencer list
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               CAMPAIGN MANAGEMENT + ERID COMPLIANCE                     │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Upfluence                                                       │    │
│  │  - CRM: influencer profiles, history, rates, contracts          │    │
│  │  - Campaign brief distribution + content approval               │    │
│  │  - Payment processing (international + RU)                      │    │
│  └──────────────────────────────────────────────────────────────────┘    │
│                                                                          │
│  ⚠️  ERID / ФЗ-38 COMPLIANCE LAYER (mandatory for Russian market)       │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  ОРД (Оператор Рекламных Данных) — e.g. ОРД-А (VK), MTS, Яндекс│    │
│  │  1. Бренд регистрирует рекламный материал в ОРД                 │    │
│  │  2. Получает токен ERID (уникальный идентификатор)              │    │
│  │  3. ERID добавляется в описание поста: "Реклама. Erid: XXXX"    │    │
│  │  4. Репортинг в ЕРИР (Единый реестр интернет-рекламы)           │    │
│  │  Deadline: маркировка ОБЯЗАТЕЛЬНА для всех paid placements       │    │
│  │  Штраф за нарушение: от ₽100K до ₽500K за пост                 │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               PAID AMPLIFICATION                                         │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Telegram Ads (TG Ads — tgads.telegram.org)                      │    │
│  │  - Minimum €2/CPM, minimum €2 budget per ad                     │    │
│  │  - Boosting organic influencer posts in Telegram channels       │    │
│  │  - Targeting by channel category, language, geography           │    │
│  │  Note: Telegram Ads also subject to ERID marking since 2023     │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | LiveDune (performance) + TrendHERO (quality) |
| Influencer | Upfluence (CRM + campaigns) + Yoloco (discovery) + HypeAuditor (benchmarks) |
| Press release | Not primary |
| Sentiment NLP | LiveDune comment analysis (basic) |
| Reputation mgmt | Yoloco brand safety + manual content review |
| Compliance | ОРД ERID registration + ЕРИР reporting |

### Data Flow
1. Brand or client brief defined: niche, geography, reach tier (nano/micro/macro), budget
2. Yoloco provides shortlist of 50–200 vetted Russian creators by category
3. TrendHERO scores each creator: fake follower %, engagement quality, risk score
4. LiveDune cross-checks: subscriber growth velocity, ER vs. niche benchmark
5. HypeAuditor deduplicates audience overlap if running multi-creator campaign
6. Selected creators added to Upfluence; brief sent, rates negotiated, contract signed
7. **ERID flow**: content approved → brand registers ad creative in ОРД → receives ERID token → influencer adds "Реклама. Erid: [TOKEN]" to post description → post published
8. Telegram Ads: top-performing organic posts boosted with paid budget
9. Post-campaign: LiveDune + Upfluence ROI report; CPM, CPE, reach delivered vs. estimated

### Cost (2026)
| Item | Cost |
|------|------|
| LiveDune (Brand, 10 profiles) | ₽4,990/mo ($56) |
| TrendHERO (Pro, 100 checks/mo) | ₽3,900/mo ($43) |
| Yoloco (Professional) | ₽9,900/mo ($110) |
| HypeAuditor (Professional) | $399/mo |
| Upfluence (Growth plan) | $800–1,500/mo |
| Telegram Ads (budget) | €500–5,000/mo (campaign-dependent) |
| **Total (platform costs)** | **₽55K–130K/mo / $610–1,760/mo (2026)** |

### Pros
- TrendHERO + LiveDune combination is best-in-class for RU fake audience detection
- Yoloco has the deepest native Russian influencer database (200K+ profiles)
- Upfluence scales from 10 to 500+ active creators in one workflow
- Full ERID workflow support protects brand from ФЗ-38 fines

### Cons
- ERID compliance adds 1–3 days overhead per campaign post
- Telegram Ads minimum €2 CPM is higher than expected for Telegram ecosystem
- No traditional media monitoring (this is influencer-only)
- International creators require additional compliance review (GDPR for EU)

### Not For
B2B brands, brands targeting audiences over 45 (not active on RU influencer platforms), budgets under ₽30K/month.

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 7/10 |
| Cost | 5/10 |
| Speed of Detection | 7/10 |
| Response SLA | 7/10 |
| Creator ROI | 10/10 |
| Compliance | 10/10 |

---

## Variant 12: AI-Augmented PR

### Description
A modern hybrid stack where AI does the high-volume, time-consuming work: pitch personalization, HARO response triage, press release drafting, and journalist research enrichment. Muck Rack provides the journalist database backbone. Claude Sonnet 4.6 handles pitch writing at scale. A lightweight n8n workflow automates the enrichment pipeline. This stack lets a 1–2 person PR team achieve the output of a 5-person team by eliminating manual copywriting and triage. Costs scale with output, not headcount.

### Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────┐
│               JOURNALIST INTELLIGENCE BASE                               │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Muck Rack (Pro / Solo)                                          │    │
│  │  - Journalist database with recent articles + beat tags          │    │
│  │  - Pitch sent/open tracking                                      │    │
│  │  - Coverage report generation                                    │    │
│  │  - Export: journalist name, outlet, recent 5 articles, email    │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │ JSON export: journalist profile per row
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               n8n ENRICHMENT + AI PITCH PIPELINE                        │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  n8n Workflow                                                    │    │
│  │  1. Read Muck Rack journalist list (CSV/webhook)                 │    │
│  │  2. For each journalist: fetch recent 3 article headlines        │    │
│  │     (Muck Rack API or web scrape)                                │    │
│  │  3. Call Claude Sonnet 4.6:                                      │    │
│  │     Input: journalist name + outlet + 3 recent headlines +      │    │
│  │            company brief + story angle                           │    │
│  │     Output: personalized 200-word pitch email with subject line │    │
│  │  4. Write pitch to Airtable / Google Sheets                     │    │
│  │  5. Human reviews + selects top 30% → sends via Muck Rack       │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               HARO RESPONSE TRIAGE                                       │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Automated HARO Workflow                                         │    │
│  │  - HARO email digest (3× daily) parsed by n8n email trigger     │    │
│  │  - Each query sent to Claude: "Is this relevant to [company]?"  │    │
│  │  - Score 0–10 + reasoning                                        │    │
│  │  - Score >7: draft 150-word expert response automatically        │    │
│  │  - Draft posted to Slack #pr-haro for human review + send       │    │
│  │  - Response time target: <45 min from HARO digest receipt        │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               PRESS RELEASE + CONTENT GENERATION                        │
│  ┌──────────────────────────────────────────────────────────────────┐    │
│  │  Claude Sonnet 4.6 (Direct via claude.ai or API)                │    │
│  │  - Press release from founder bullet points (~10 min)           │    │
│  │  - A/B test subject lines for pitch emails (3 variants)         │    │
│  │  - Blog post from press release (repurposing)                   │    │
│  │  - Russian-language press release translation + localization    │    │
│  │  - Executive quote generation (draft, human approves)           │    │
│  └──────────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────────┘
              │
              ▼
┌──────────────────────────────────────────────────────────────────────────┐
│               MONITORING + DISTRIBUTION                                  │
│  ┌──────────────┐   ┌────────────────┐   ┌──────────────────────────┐   │
│  │  Brand24     │   │  Google Alerts │   │  EIN Presswire / PRLog   │   │
│  │  (social +   │   │  (news backup) │   │  (free distribution)     │   │
│  │  web, ~$99)  │   │                │   │                          │   │
│  └──────────────┘   └────────────────┘   └──────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────────┘
```

### Technology Stack
| Layer | Tool |
|-------|------|
| Monitoring | Brand24 (web + social) + Google Alerts |
| Influencer | Manual outreach; AI drafts influencer briefs |
| Press release | Claude Sonnet 4.6 drafting + EIN Presswire distribution |
| Sentiment NLP | Claude Haiku batch (Brand24 webhooks → n8n → Haiku) |
| Reputation mgmt | Muck Rack coverage tracking + Brand24 |

### Data Flow
1. Muck Rack exports journalist list matching story angle → n8n pipeline fires
2. n8n calls Claude Sonnet 4.6 for each journalist → 50 personalized pitches in 20 min
3. Human reviews AI pitches → filters 15 best → sends via Muck Rack
4. HARO digest arrives → n8n triage → high-score queries → Claude drafts response → Slack review → human sends
5. New product launch: Claude drafts full press release in 10 min from structured brief
6. Brand24 webhooks trigger Haiku classification for all mentions >500 reach
7. Monthly: Muck Rack report + Brand24 report → Claude summarizes into 1-page executive brief

### Cost (2026)
| Item | Cost |
|------|------|
| Muck Rack (Solo/Pro) | $300–500/mo |
| Brand24 (Pro) | $99/mo |
| Claude API (Sonnet 4.6, ~500K tokens/mo) | ~$75/mo |
| n8n (cloud, starter) | $20/mo |
| HARO/Connectively (free) | $0 |
| EIN Presswire (5 releases) | $0–125/mo |
| **Total** | **$494–819/mo (2026)** |

### Pros
- 1 PR person achieves 5× output using AI for pitch writing and HARO triage
- HARO response under 45 min dramatically improves placement rates (journalists close within 24h)
- Press release drafting time reduced from 4 hours to 15 minutes
- Claude handles Russian-English bilingual output natively
- n8n automation is reusable across multiple PR campaigns

### Cons
- AI pitches require human review — zero quality control = journalistic spam
- Muck Rack is the biggest cost driver; cheaper alternatives have worse data quality
- Brand24 does not monitor TV/radio/print
- n8n setup requires 4–8 hours of technical configuration

### Not For
Teams that cannot invest 4–8 hours in initial n8n setup, companies needing TV/print monitoring, pure Russian-language brands (Muck Rack has weak RU journalist coverage).

### 6-Axis Score
| Axis | Score |
|------|-------|
| Coverage | 7/10 |
| Cost | 6/10 |
| Speed of Detection | 8/10 |
| Response SLA | 9/10 |
| Creator ROI | 6/10 |
| Compliance | 7/10 |

---

## Comparison Table

| # | Variant | Monthly Cost (2026) | Coverage | Cost Score | Speed | Response SLA | Creator ROI | Compliance |
|---|---------|---------------------|----------|------------|-------|--------------|-------------|------------|
| 1 | Cision+Meltwater Enterprise | $8K–15K | 10 | 1 | 10 | 10 | 8 | 9 |
| 2 | Brand24 SMB 🇷🇺+🌍 | $150–400 | 6 | 8 | 7 | 7 | 4 | 7 |
| 3 | 🇷🇺 Медиалогия+Крибрум | ₽120K–205K | 9 | 3 | 9 | 8 | 7 | 10 |
| 4 | Startup Ultra-Budget | $0–40 | 4 | 10 | 5 | 6 | 2 | 5 |
| 5 | Influencer-First Creator Economy | $1.9K–3.1K (+creators) | 7 | 4 | 7 | 7 | 10 | 6 |
| 6 | Crisis War Room | $6.3K–12K | 10 | 2 | 10 | 10 | 5 | 8 |
| 7 | B2B Tech PR | $850–2.5K | 7 | 5 | 7 | 8 | 5 | 7 |
| 8 | Podcast-First Distribution | $500–650 | 5 | 7 | 5 | 6 | 7 | 6 |
| 9 | Local PR Multi-Market | $4.1K–8.4K | 8 | 4 | 7 | 8 | 4 | 8 |
| 10 | Agency Multi-Brand | $4K–7.5K internal | 8 | 3 | 8 | 8 | 7 | 8 |
| 11 | Influencer Agency 🇷🇺 | ₽55K–130K | 7 | 5 | 7 | 7 | 10 | 10 |
| 12 | AI-Augmented PR | $494–819 | 7 | 6 | 8 | 9 | 6 | 7 |

---

## Selection Guide

### By Budget

**Under $100/month:** Variant 4 (Ultra-Budget)
**$100–500/month:** Variant 2 (Brand24 SMB), Variant 8 (Podcast-First)
**$500–2,000/month:** Variant 7 (B2B Tech), Variant 12 (AI-Augmented)
**$2,000–8,000/month:** Variant 5 (Creator Economy), Variant 9 (Multi-Market), Variant 10 (Agency)
**$8,000+/month:** Variant 1 (Enterprise), Variant 6 (Crisis War Room)
**Russian market (₽):** Variant 3 (Медиалогия+Крибрум), Variant 11 (Influencer Agency RU)

### By Company Stage

| Stage | Recommended Variants |
|-------|---------------------|
| Pre-seed / bootstrapped | 4 (Ultra-Budget) |
| Seed / Series A (global) | 2 (Brand24 SMB) or 12 (AI-Augmented) |
| Seed / Series A (Russia) | 2 (Brand24 + Pressfeed) or 11 (if creator-heavy) |
| Growth (B2B SaaS) | 7 (B2B Tech PR) or 12 (AI-Augmented) |
| Growth (DTC/consumer) | 5 (Creator Economy) |
| Russian enterprise | 3 (Медиалогия+Крибрум) |
| Global enterprise | 1 (Cision+Meltwater) |
| Crisis-exposed | 6 (War Room) as add-on |
| PR agency | 10 (Agency Multi-Brand) |
| Podcast thought leadership | 8 (Podcast-First) |
| International expansion | 9 (Multi-Market) |

### By Primary Goal

| Goal | Best Variant |
|------|-------------|
| Maximum RU media coverage | 3 (Медиалогия+Крибрум) |
| Maximum global coverage | 1 (Cision+Meltwater) |
| Creator/influencer ROI | 5 or 11 |
| Crisis detection speed | 6 (War Room) |
| Cheapest viable setup | 4 (Ultra-Budget) |
| AI-assisted scale | 12 (AI-Augmented) |
| Agency efficiency | 10 (Agency Multi-Brand) |
| B2B journalist relations | 7 (B2B Tech PR) |
| Podcast distribution | 8 (Podcast-First) |

### Critical Decision Dimensions

**Russian market required?**
- Yes → Variants 2, 3, 11 have native RU platform coverage (VK, Telegram, Dzen)
- State-adjacent / regulated → Variant 3 only (Медиалогия ИЦ + 149-ФЗ archiving)

**Influencer program >10 active creators?**
- Global → Variants 5, 10, 12
- Russian → Variant 11 (ERID compliance included)

**Existing PR team size?**
- Solo founder → Variants 4, 12
- 1–3 person team → Variants 2, 7, 8, 12
- 3–10 person team → Variants 5, 9, 10
- Dedicated PR department → Variants 1, 3, 6

---

## 🇷🇺 Russian-Market Deep Picks

### Primary Recommendation: Variant 3 (Медиалогия + Крибрум)

**Why:** The only stack with full федеральные СМИ coverage including ТВ и радио. The Медиалогия Индекс Цитируемости (ИЦ) is the accepted industry benchmark for PR ROI reporting to Russian stakeholders. Крибрум uniquely covers Telegram channels — the dominant news distribution channel in Russia since 2022.

**Key integrations:**
- Медиалогия API → BI (Tableau / Power BI) for executive dashboards
- СКАН-Интерфакс → CRM (AmoCRM) alerts when competitors get business press mentions
- LiveDune → weekly creator performance Slack digest

**ERID / ФЗ-38 Compliance (critical for all RU influencer variants):**

Under ФЗ-38 «О рекламе» (amendment effective 01.09.2023), all paid influencer placements on Russian internet platforms require:

1. **ERID токен** — уникальный идентификатор рекламного материала, выдаётся через ОРД (Операторы Рекламных Данных):
   - ОРД-А (VK): ord.vk.com
   - МТС ОРД: ord.mts.ru
   - Яндекс ОРД: ord.yandex.ru
   - Ozon ОРД: ord.ozon.ru

2. **Маркировка в посте** — каждый рекламный пост должен содержать:
   `Реклама. ИП/ООО [Рекламодатель]. ERID: [TOKEN]`

3. **Отчётность в ЕРИР** — данные о показах, расходах, охвате передаются через ОРД в Единый реестр интернет-рекламы (ЕРИР) Роскомнадзора в течение 30 дней после публикации.

4. **Ответственность:** При отсутствии маркировки — штраф от ₽100,000 до ₽500,000 за каждое нарушение (статья 14.3 КоАП). Ответственность несут рекламодатель, ОРД и распространитель.

**Variant 11 compliance checklist:**
- [ ] Договор с блогером содержит обязательство по маркировке
- [ ] ОРД выбран и договор заключён
- [ ] ERID получен до публикации
- [ ] Маркировка добавлена в подпись поста
- [ ] Отчётность в ЕРИР подана в течение 30 дней
- [ ] Хранение документации: 1 год

### Secondary Recommendation: Variant 2 (Brand24 + Pressfeed)

**Why for Russia:** Brand24 has notably better VK and Telegram coverage than Meltwater or Mention for the Russian market. Pressfeed is the only tool that gives direct access to Russian journalist query flow (аналог HARO, но для рунета). Together they cover 80% of SMB PR needs at $200/month.

**RU-specific configuration:**
- Brand24: add keywords in Cyrillic (brand name in Russian, CEO name, product name)
- Pressfeed categories: IT и телеком / Маркетинг / Ритейл (depending on vertical)
- Add competitor brand names as tracked keywords

---

## 🌍 Global-Market Deep Picks

### Primary Recommendation: Variant 12 (AI-Augmented PR)

**Why for global:** Muck Rack has the best English-language journalist database (300K+ profiles with verified beats). Claude Sonnet 4.6 personalizes pitches with full cultural and vertical context. HARO/Connectively gives access to journalists from Forbes, NYT, WSJ, TechCrunch — impossible to reach via cold pitch. This stack achieves global tier-1 media placement at 10× lower cost than enterprise alternatives.

**ROI benchmark (2026 market rates):**
- HARO placement in Forbes/TechCrunch: equivalent PR value $5K–50K/mention
- Stack cost: $500–800/month
- Breakeven: 1 major placement per 6 months

**Claude Sonnet 4.6 pitch personalization template:**
```
System: You are a PR specialist writing journalist pitch emails.
Context: [Company brief, 200 words]
Input: Journalist: {name}, Outlet: {outlet}, Beat: {beat}
Recent articles:
  1. {headline_1}
  2. {headline_2}
  3. {headline_3}
Story angle: {angle}
Task: Write a 180-word personalized pitch email with subject line.
Requirements: Reference one recent article specifically. Be direct. No fluff.
```

### Secondary Recommendation: Variant 7 (B2B Tech PR)

**Why for global B2B:** Muck Rack + HubSpot integration is the only configuration that closes the loop between PR coverage and revenue pipeline. Pitchbook's competitor funding alerts create PR trigger moments (e.g., "Competitor raised $50M — your company has the scrappier alternative" narrative). G2 reviews compound as SEO-ranked social proof.

**Recommended launch sequence:**
1. Month 1: Build Muck Rack media lists (50 journalists per vertical)
2. Month 2: Run Product Hunt launch (generates 100–500 G2 review requests)
3. Month 3: First press release via PR Newswire (tech vertical)
4. Month 4: HARO cadence established (3× daily triage, 2–5 responses/week)
5. Month 6: First coverage report to board showing pipeline influence

### When to Layer in Variant 6 (Crisis War Room)

Any company in the following categories should add Signal AI + Talkwalker as a standing overlay on top of their primary stack:
- Publicly traded or pre-IPO (6–18 months before listing)
- Financial services, crypto, lending
- Healthcare / pharma with consumer-facing products
- Brands that have had a prior crisis in the last 3 years
- Companies with >50 employees where exec behavior is PR risk
- Estimated layering cost: +$5,000–8,000/month

---

*Last updated: April 2026 | Category: 10-pr-media | Wave: 05-architecture-variants*
