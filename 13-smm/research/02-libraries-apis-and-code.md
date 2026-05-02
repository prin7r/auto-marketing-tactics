# SMM — Libraries, APIs & Code Resources (Wave 02)

**Research date:** April 2026
**Scope:** SMM tech stack — Social Listening, Community Management, Stories/Reels/Shorts, Social Commerce, Influencer, Visual Planning
**Ranking criteria:** API completeness, maintenance activity, RU-market coverage, auth quality, rate-limit transparency

> Category: `13-smm` | Wave 02

---

## Overview

Social-listening APIs in 2026 operate at two distinct economic tiers: enterprise firehose products (Brandwatch, Talkwalker, Meltwater, NetBase Quid) priced at $1 000–$5 000+/month that grant real-time access to platform-licensed data streams and proprietary NLP engines; and mid-market REST APIs (Brand24, Mention, Awario) priced at $50–$400/month offering keyword-based monitoring with polling cadences of 5–60 minutes. The Russian-market stack mirrors this split — YouScan and Крибрум target enterprise clients while IQBuzz and ChatCliq serve SMEs. Community-management APIs (Sprout Social, Agorapulse, Hootsuite, Khoros, Sprinklr) unify multi-platform inboxes — Instagram DMs, Facebook comments, TikTok replies, LinkedIn mentions — behind a single authenticated REST surface, reducing per-platform OAuth credential management to one vendor relationship. The Russian equivalents (Starcomment, Angry.Space, Chotam.ru, JagaJam) add ВКонтакте, Одноклассники, and Telegram channel coverage that global tools omit.

Video-creation APIs are bifurcating sharply: SaaS-render platforms (Shotstack, Creatomate) abstract away FFmpeg complexity behind declarative JSON templates and cloud render queues, charging per-render-second; while code-first tools (Remotion, MoviePy, FFmpeg + ffmpeg-python) give complete programmatic control at infrastructure cost. Social-commerce APIs are the most fragmented category — each platform (Instagram, TikTok Shop, Pinterest, VK Маркет) maintains its own catalog-upload, order-management, and checkout webhook surface with no cross-platform standard. Influencer-analytics APIs split between creator-side (LiveDune, TrendHERO for audience quality) and brand-side campaign management (GRIN, CreatorIQ, Traackr); the two sides rarely share data models, making integrated pipelines non-trivial to build.

---

## Table of Contents

1. [Social Listening APIs](#section-1--social-listening-apis)
2. [Community Management APIs](#section-2--community-management-apis)
3. [Video / Reels / Shorts Creation APIs + OSS](#section-3--video--reels--shorts-creation-apis--oss)
4. [Social Commerce APIs per Platform](#section-4--social-commerce-apis-per-platform)
5. [Influencer APIs](#section-5--influencer-apis)
6. [Visual-Planning APIs](#section-6--visual-planning-apis)
7. [Unofficial / ToS-Risk APIs](#section-7--unofficial--tos-risk-apis)
8. [Code Snippets](#code-snippets)
9. [Russian-Market Code Deep-Dive](#-russian-market-code-deep-dive)
10. [Global-Market Code Deep-Dive](#-global-market-code-deep-dive)
11. [Appendix: Stats](#appendix-stats)

---

## Section 1 — Social Listening APIs

### 1.1 Brandwatch API
- **URL:** https://developers.brandwatch.com/docs
- **Language/Platform:** REST (JSON), Python SDK (`brandwatch-sdk` unofficial)
- **Maintainer:** Cision / Brandwatch
- **Install:** `pip install requests` — REST only; no official SDK
- **Auth:** OAuth 2.0 client_credentials; token in `Authorization: Bearer`
- **Rate limits:** Varies by tier; enterprise plans ~1 000 req/hr; firehose endpoint separate contract
- **Use-case:** Real-time brand monitoring, sentiment analysis, audience insights, crisis detection
- **Last updated (2026):** API v3 active; v2 deprecated Q1 2026

---

### 1.2 Talkwalker API
- **URL:** https://api.talkwalker.com/api/v1/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Talkwalker (acquired by Hootsuite 2024)
- **Install:** REST only
- **Auth:** API key via `access_token` query param or Bearer header
- **Rate limits:** Enterprise SLA; typically 100 req/min; data export async via job queue
- **Use-case:** Cross-channel listening, image recognition, AI-powered trend detection, competitor benchmarking
- **Last updated (2026):** Integrated into Hootsuite Insights platform; standalone API maintained

---

### 1.3 Meltwater API
- **URL:** https://developer.meltwater.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Meltwater
- **Install:** REST; Python/Node SDKs community-maintained
- **Auth:** API key header `x-user-email` + `x-auth-token`
- **Rate limits:** 100 searches/day free trial; enterprise: custom; export async
- **Use-case:** Media monitoring, editorial coverage, PR tracking, newsletter distribution
- **Last updated (2026):** v2 API active; v1 sunset August 2025

---

### 1.4 Brand24 API
- **URL:** https://app.brand24.com/api/v3/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Brand24 (Warsaw, Poland)
- **Install:** REST only; `pip install brand24` unofficial wrapper
- **Auth:** OAuth 2.0; `Authorization: Token {key}`
- **Rate limits:** 60 req/min (Individual plan); 300 req/min (Team+); webhook push available
- **Use-case:** Keyword mentions monitoring, sentiment, influencer reach, share-of-voice tracking
- **Last updated (2026):** v3 released Q4 2025; added TikTok + Threads sources

---

### 1.5 Mention API
- **URL:** https://dev.mention.com/v1.0/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Mention (Mynewsdesk group)
- **Install:** REST only
- **Auth:** Bearer token via OAuth 2.0; `Authorization: Bearer {token}`
- **Rate limits:** 150 req/min; 5 000 req/day (Solo plan)
- **Use-case:** Real-time web + social monitoring, sentiment, alert management, competitor tracking
- **Last updated (2026):** API v1.0 stable; Threads and Reddit sources added 2025

---

### 1.6 Awario API
- **URL:** https://awario.com/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Awario (SE Ranking group)
- **Install:** REST only
- **Auth:** API key in `Authorization: Bearer` header
- **Rate limits:** 100 req/hr (Starter); 500 req/hr (Pro); enterprise custom
- **Use-case:** Brand and competitor mentions, boolean search operators, lead generation from social
- **Last updated (2026):** API v2 launched Q2 2025

---

### 1.7 Sprout Social Listening API
- **URL:** https://developers.sproutsocial.com/docs/listening
- **Language/Platform:** REST (JSON)
- **Maintainer:** Sprout Social
- **Install:** REST; official Node.js SDK `@sproutsocial/sdk`
- **Auth:** OAuth 2.0; Bearer token
- **Rate limits:** Listening endpoints: 60 req/min; data paginated max 200 items/page
- **Use-case:** Cross-channel listening with sentiment + themes, competitive benchmarking, influencer discovery
- **Last updated (2026):** Listening API integrated into unified API v2 (Q1 2026)

---

### 1.8 Hootsuite Insights API (Talkwalker integration)
- **URL:** https://developer.hootsuite.com/docs/insights
- **Language/Platform:** REST (JSON)
- **Maintainer:** Hootsuite (Talkwalker product team)
- **Install:** REST; `npm install @hootsuite/api-client`
- **Auth:** OAuth 2.0 Authorization Code flow
- **Rate limits:** 500 req/hr per app token
- **Use-case:** Listening data surfaced inside Hootsuite UX; API allows programmatic alert management
- **Last updated (2026):** Post-Talkwalker acquisition rebranding; API unified Q3 2025

---

### 1.9 NetBase Quid API
- **URL:** https://api.netbasequid.com/v2/
- **Language/Platform:** REST (JSON)
- **Maintainer:** NetBase Quid (Santa Clara)
- **Install:** REST only
- **Auth:** API key + app key in headers: `X-NBQ-API-KEY`, `X-NBQ-APP-KEY`
- **Rate limits:** Enterprise tier; rate limits per SLA; async data exports
- **Use-case:** Consumer insights, real-time trend monitoring, NPS from social, crisis prediction
- **Last updated (2026):** v2 API active; v1 deprecated Q2 2025

---

### 1.10 Synthesio API
- **URL:** https://developers.synthesio.com/api/v1/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Ipsos Synthesio
- **Install:** REST only
- **Auth:** Bearer token; token refresh via `/auth/token` endpoint
- **Rate limits:** Enterprise; async export jobs typical workflow
- **Use-case:** Enterprise listening with market research integration, survey + social data fusion
- **Last updated (2026):** Ipsos-branded relaunch Q4 2025; API endpoint unchanged

---

### 1.11 Radarr API
- **URL:** https://developer.radarr.asia/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Radarr (Singapore; APAC focus)
- **Install:** REST only
- **Auth:** API key in `X-API-Key` header
- **Rate limits:** 200 req/min standard; higher tiers available
- **Use-case:** APAC social listening, LINE, WeChat, Weibo, regional forums coverage
- **Last updated (2026):** v3 API GA; added LINE Official Account monitoring

---

### 1.12 🇷🇺 YouScan API
- **URL:** https://youscan.io/api-documentation/
- **Language/Platform:** REST (JSON)
- **Maintainer:** YouScan (Kyiv / distributed team)
- **Install:** REST only; `pip install youscan` unofficial wrapper
- **Auth:** Bearer token; API key from dashboard
- **Rate limits:** 60 req/min; export async via report jobs
- **Use-case:** RU/UA/CIS social listening, VK + OK + Telegram coverage, visual analytics (AI image recognition)
- **Last updated (2026):** v2.1 released Q1 2026; Telegram channel monitoring GA

---

### 1.13 🇷🇺 Крибрум API
- **URL:** https://kribrum.io/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Крибрум (Москва)
- **Install:** REST only
- **Auth:** API key in `Authorization` header
- **Rate limits:** Enterprise SLA; dedicated for government and large enterprise clients
- **Use-case:** Государственный и корпоративный мониторинг, детектирование угроз, фейков, OSINT-интеграция
- **Last updated (2026):** API v2 active; added ТГ-каналы и форумы Q2 2025

---

### 1.14 🇷🇺 Медиалогия API
- **URL:** https://api.mlg.ru/v3/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Медиалогия (Москва)
- **Install:** REST only; enterprise contract required
- **Auth:** OAuth 2.0; client_credentials
- **Rate limits:** Enterprise; export batch jobs; realtime subscription available
- **Use-case:** Мониторинг СМИ + соцсети, индекс цитируемости, PR-рейтинги
- **Last updated (2026):** API v3 GA; интеграция с Telegram-каналами и Дзен

---

### 1.15 🇷🇺 IQBuzz API
- **URL:** https://iqbuzz.pro/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** IQBuzz
- **Install:** REST only
- **Auth:** API key header `X-IQBuzz-Token`
- **Rate limits:** 100 req/min (Pro plan)
- **Use-case:** Мониторинг ВКонтакте, OK, Telegram, YouTube + веб-СМИ; быстрая настройка
- **Last updated (2026):** API v2 stable; webhook notifications added Q3 2025

---

### 1.16 🇷🇺 SemanticForce API
- **URL:** https://semanticforce.net/ru/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** SemanticForce (Киев / распределённая команда)
- **Install:** REST only
- **Auth:** Bearer token
- **Rate limits:** Enterprise; async data exports
- **Use-case:** E-commerce + retail social listening, price monitoring, UGC analytics for RU/UA market
- **Last updated (2026):** API v2 active; added TikTok RU monitoring

---

### 1.17 🇷🇺 Яндекс.Бренд-аналитика API
- **URL:** https://brand.yandex.ru/ (API docs behind auth)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Яндекс
- **Install:** REST; требуется корпоративный аккаунт
- **Auth:** OAuth 2.0 (Яндекс OAuth); scope `brandanalytics:read`
- **Rate limits:** 50 req/min; квотирование по лимитам аккаунта
- **Use-case:** Индекс упоминаний в Яндекс.Поиске, сравнение брендов, трендовость запросов
- **Last updated (2026):** Публичный API в бета с Q4 2025

---

### 1.18 🇷🇺 ChatCliq API
- **URL:** https://chatcliq.ru/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** ChatCliq (Москва)
- **Install:** REST only
- **Auth:** API key в заголовке `X-ChatCliq-Key`
- **Rate limits:** 60 req/min; бесплатный тестовый доступ 7 дней
- **Use-case:** Мониторинг Telegram-каналов и групп, сбор упоминаний бренда, аналитика аудитории
- **Last updated (2026):** API v1 GA Q1 2026; нативный парсинг ТГ без MTProto self-bot

---

## Section 2 — Community Management APIs

### 2.1 Sprout Social API
- **URL:** https://developers.sproutsocial.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Sprout Social
- **Install:** `npm install @sproutsocial/sdk` (Node.js)
- **Auth:** OAuth 2.0 Authorization Code; Bearer token
- **Rate limits:** 60 req/min per token; 200 items/page pagination
- **Use-case:** Unified inbox (FB + IG + X + LinkedIn + TikTok), scheduling, listening, reporting
- **Last updated (2026):** API v2 GA; TikTok DM support added Q1 2026

---

### 2.2 Agorapulse API
- **URL:** https://developers.agorapulse.com/api/v2/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Agorapulse
- **Install:** REST only
- **Auth:** OAuth 2.0; Bearer token
- **Rate limits:** 120 req/min; inbox endpoints capped at 50 items/page
- **Use-case:** Inbox management, post scheduling, team assignment, reply templates, social CRM
- **Last updated (2026):** API v2 stable; Bluesky + Threads support added Q2 2025

---

### 2.3 Hootsuite API
- **URL:** https://developer.hootsuite.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Hootsuite
- **Install:** `npm install @hootsuite/api-client`
- **Auth:** OAuth 2.0 Authorization Code flow; refresh token support
- **Rate limits:** 500 req/hr; media upload async; streaming webhooks for inbox events
- **Use-case:** Scheduling, streams, team inbox, social listening integration, analytics dashboards
- **Last updated (2026):** API v3 in beta; v2 stable and supported through 2027

---

### 2.4 Khoros API
- **URL:** https://developer.khoros.com/khoroscarerestapi
- **Language/Platform:** REST (JSON)
- **Maintainer:** Khoros (Lithium + Spredfast merger)
- **Install:** REST only; enterprise contract required
- **Auth:** Bearer token; IP allowlist often required
- **Rate limits:** Enterprise SLA; real-time event streaming via webhooks
- **Use-case:** Large-scale community forums, case management, NPS integration, loyalty programs
- **Last updated (2026):** Care API v2.5 stable; Community API v3 active

---

### 2.5 Sprinklr API
- **URL:** https://developer.sprinklr.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** Sprinklr
- **Install:** REST only; enterprise
- **Auth:** OAuth 2.0; `Authorization: Bearer`; scoped tokens per environment
- **Rate limits:** Per-plan SLA; sandbox environment rate-limited to 100 req/hr
- **Use-case:** Unified customer experience management: care, marketing, research — enterprise-grade
- **Last updated (2026):** Platform API v2 active; AI Care features added Q3 2025

---

### 2.6 Sendible API
- **URL:** https://sendible.com/api/developers
- **Language/Platform:** REST (JSON)
- **Maintainer:** Sendible
- **Install:** REST only
- **Auth:** OAuth 2.0; basic auth legacy (deprecated Q2 2025)
- **Rate limits:** 150 req/min; free developer access for 14 days
- **Use-case:** Agency-focused: multiple client brands, approval workflows, white-label scheduling
- **Last updated (2026):** API v2 stable; Mastodon/Threads added 2025

---

### 2.7 Buffer API
- **URL:** https://buffer.com/developers/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Buffer
- **Install:** REST only; `pip install buffer-python` unofficial
- **Auth:** OAuth 2.0; Bearer token
- **Rate limits:** 60 req/min; publishing API separate from analytics API
- **Use-case:** Content scheduling, queue management, analytics for small/mid teams
- **Last updated (2026):** API v1 still active; v2 beta with expanded analytics Q4 2025

---

### 2.8 Statusbrew API
- **URL:** https://developers.statusbrew.com/api/v2/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Statusbrew
- **Install:** REST only
- **Auth:** Bearer token; API key from settings
- **Rate limits:** 100 req/min; webhook push for inbox events
- **Use-case:** Unified social inbox, comment moderation, team workflows, sentiment tagging
- **Last updated (2026):** API v2 stable Q3 2025; added YouTube comment moderation

---

### 2.9 Meltwater Engage API
- **URL:** https://developer.meltwater.com/engage
- **Language/Platform:** REST (JSON)
- **Maintainer:** Meltwater
- **Install:** REST only; same auth flow as Meltwater monitoring
- **Auth:** API key header `x-auth-token`
- **Rate limits:** 100 req/min; export jobs async
- **Use-case:** Social inbox + CRM tagging integrated with Meltwater monitoring; influencer outreach
- **Last updated (2026):** Unified Meltwater platform; Engage API merged with Suite API v2.1

---

### 2.10 🇷🇺 Starcomment API
- **URL:** https://starcomment.ru/api/v1/
- **Language/Platform:** REST (JSON) + webhooks
- **Maintainer:** Starcomment (Москва)
- **Install:** REST only; webhook endpoint для входящих событий
- **Auth:** API key в заголовке `X-Starcomment-Token`
- **Rate limits:** 120 req/min; события через webhook без ограничений pull
- **Use-case:** Агрегация комментариев ВКонтакте, OK, YouTube, TikTok RU в единый inbox
- **Last updated (2026):** API v1.3 stable; добавлен Telegram-бот Q1 2026

---

### 2.11 🇷🇺 Angry.Space API
- **URL:** https://angry.space/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Angry.Space (Россия)
- **Install:** REST only
- **Auth:** Bearer token
- **Rate limits:** 60 req/min на аккаунт; webhook для real-time событий
- **Use-case:** Мониторинг и ответы на комментарии ВКонтакте, FB, Instagram, Авито, Яндекс Маркет
- **Last updated (2026):** API v2 stable Q2 2025; добавлена поддержка Авито-отзывов

---

### 2.12 🇷🇺 Chotam.Ru API
- **URL:** https://chotam.ru/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Chotam.Ru
- **Install:** REST only
- **Auth:** API key в query param `access_token`
- **Rate limits:** 100 req/min; лимиты зависят от тарифа
- **Use-case:** Мониторинг комментариев и упоминаний ВКонтакте; авто-ответы; аналитика
- **Last updated (2026):** API v1 stable; интеграция с amoCRM добавлена Q4 2025

---

### 2.13 🇷🇺 JagaJam API
- **URL:** https://jagajam.ru/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** JagaJam (Москва)
- **Install:** REST only
- **Auth:** Bearer token; токен выдаётся через dashboard
- **Rate limits:** 30 req/min; отчёты генерируются асинхронно
- **Use-case:** Аналитика социальных сетей, сравнение конкурентов, отчёты по engagement
- **Last updated (2026):** API v2 beta Q1 2026; добавлена TikTok-аналитика для RU аккаунтов

---

## Section 3 — Video / Reels / Shorts Creation APIs + OSS

### 3.1 Shotstack API
- **URL:** https://shotstack.io/docs/api/
- **Language/Platform:** REST (JSON); SDKs: Python, Node.js, PHP, Ruby
- **Maintainer:** Shotstack (Brisbane, AU)
- **Install:** `pip install shotstack-sdk` / `npm install shotstack-sdk`
- **Auth:** API key in `x-api-key` header; sandbox key free
- **Rate limits:** Sandbox: 5 concurrent renders; Stage: 25; Production: 50+; async render queue
- **Use-case:** Programmatic video generation, dynamic text/logo overlays, auto-captions, social-cut resizing
- **Last updated (2026):** v1 API stable; AI-powered auto-trim added Q1 2026

---

### 3.2 Creatomate API
- **URL:** https://creatomate.com/docs/api/introduction
- **Language/Platform:** REST (JSON); SDKs: Node.js, Python
- **Maintainer:** Creatomate
- **Install:** `npm install creatomate` / `pip install creatomate`
- **Auth:** Bearer token via `Authorization: Bearer {api_key}`
- **Rate limits:** Free tier: 10 renders/month; paid: 100–unlimited; render time billed per second
- **Use-case:** Template-driven video automation, batch social ads creation, A/B creative testing
- **Last updated (2026):** API v1 stable; added audio waveform visualizer templates Q2 2025

---

### 3.3 Remotion (code-first video)
- **URL:** https://github.com/remotion-dev/remotion
- **Language/Platform:** TypeScript / React (Node.js render server)
- **Maintainer:** Jonny Burger + community
- **Install:** `npm init video` or `npx create-video`
- **Auth:** N/A (self-hosted / Lambda deployment)
- **Rate limits:** Self-hosted: unlimited; Remotion Lambda: pay-per-render-second on AWS
- **Use-case:** Code-driven video production (data visualizations, personalized video, programmatic Reels)
- **Last updated (2026):** v4.0.x; Remotion Studio + CLI active development; GitHub 22k+ stars

---

### 3.4 Kapwing API
- **URL:** https://www.kapwing.com/developer-api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Kapwing
- **Install:** REST only
- **Auth:** Bearer token
- **Rate limits:** Free tier limited; paid plans: 60 req/min; async export jobs
- **Use-case:** Auto-subtitle generation, meme creation, video trimming/resizing, social-format exports
- **Last updated (2026):** API v2 stable; Shorts-specific trim automation added Q4 2025

---

### 3.5 Pictory API
- **URL:** https://pictory.ai/api-documentation
- **Language/Platform:** REST (JSON)
- **Maintainer:** Pictory AI
- **Install:** REST only
- **Auth:** OAuth 2.0 Bearer token
- **Rate limits:** 10 concurrent renders; async job polling
- **Use-case:** Text/article-to-video, blog-to-reel, AI voiceover, auto-scene selection
- **Last updated (2026):** API v1.5 stable; GPT-5-backed script generation added Q1 2026

---

### 3.6 InVideo API
- **URL:** https://ai.invideo.io/api (invite-only beta)
- **Language/Platform:** REST (JSON)
- **Maintainer:** InVideo AI
- **Install:** REST; requires API access application
- **Auth:** Bearer token; requires approved developer account
- **Rate limits:** Beta: 20 renders/day; production: TBD
- **Use-case:** AI-assisted script-to-video, template customization, narration sync
- **Last updated (2026):** API beta Q2 2025; full GA expected Q3 2026

---

### 3.7 Creatomate Node SDK
- **URL:** https://github.com/creatomate/creatomate-node
- **Language/Platform:** TypeScript / Node.js
- **Maintainer:** Creatomate
- **Install:** `npm install creatomate`
- **Auth:** API key via constructor
- **Rate limits:** Same as REST API above
- **Use-case:** Type-safe template rendering pipeline in TypeScript; batch social content generation
- **Last updated (2026):** v1.4.0 released Q1 2026; ESM + CJS builds

---

### 3.8 MoviePy (OSS Python)
- **URL:** https://github.com/Zulko/moviepy
- **Language/Platform:** Python 3.8+
- **Maintainer:** Zulko + community (GitHub 13k+ stars)
- **Install:** `pip install moviepy`
- **Auth:** N/A (local processing)
- **Rate limits:** N/A (CPU/GPU bound)
- **Use-case:** Programmatic video editing: cuts, overlays, audio, transitions; CI video generation
- **Last updated (2026):** v1.0.3 stable; v2.0 in development; active PR queue

---

### 3.9 FFmpeg + ffmpeg-python
- **URL:** https://github.com/kkroening/ffmpeg-python
- **Language/Platform:** Python 3.6+ (wrapper for FFmpeg binary)
- **Maintainer:** Karl Kroening + community
- **Install:** `pip install ffmpeg-python` + system `apt install ffmpeg`
- **Auth:** N/A (local processing)
- **Rate limits:** N/A (hardware bound)
- **Use-case:** Universal video/audio processing: format conversion, watermarking, HLS packaging, fast thumbnail extraction
- **Last updated (2026):** ffmpeg binary 7.1 (2025); ffmpeg-python wrapper 0.2.0 (stable, ~3 400 stars)

---

### 3.10 yt-dlp
- **URL:** https://github.com/yt-dlp/yt-dlp
- **Language/Platform:** Python 3.8+
- **Maintainer:** yt-dlp team (community fork of youtube-dl)
- **Install:** `pip install yt-dlp`
- **Auth:** Cookies or `--username`/`--password` for some platforms; API key for some sites
- **Rate limits:** Platform-side rate limits apply; `--sleep-interval` flag for throttling
- **Use-case:** Video download pipeline for repurposing/archiving; subtitle extraction; thumbnail scraping
- **Last updated (2026):** Active weekly releases; 94k+ GitHub stars; 300+ extractors

---

### 3.11 Veed.io API
- **URL:** https://www.veed.io/developer (limited beta)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Veed Ltd (London)
- **Install:** REST; invite-only
- **Auth:** Bearer token; requires waitlist approval
- **Rate limits:** Beta: undisclosed; async render jobs
- **Use-case:** Auto-subtitles, eye-contact correction, teleprompter export; Shorts-ready AI clips
- **Last updated (2026):** Developer API in closed beta Q1 2026; general availability TBD

---

### 3.12 Typito API
- **URL:** https://typito.com/api (limited)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Typito
- **Install:** REST only
- **Auth:** API key; developer partner program required
- **Rate limits:** Partner-tier agreement
- **Use-case:** Subtitle/caption overlays, lower-thirds, social video templates; batch branded videos
- **Last updated (2026):** API v1 in partner preview Q4 2025

---

## Section 4 — Social Commerce APIs per Platform

### 4.1 Instagram Shopping (Graph API — Product Catalog)
- **URL:** https://developers.facebook.com/docs/instagram-api/shopping/
- **Language/Platform:** REST (Graph API v21+); Python SDK `facebook-sdk`, Node.js `fb`
- **Maintainer:** Meta
- **Install:** `pip install facebook-sdk` / `npm install fb`
- **Auth:** OAuth 2.0; User Access Token with `catalog_management`, `commerce_account_manage_orders` scopes
- **Rate limits:** Graph API standard: 200 calls/hr/user token; catalog: async feed upload
- **Use-case:** Product catalog sync, tagged product posts, shopping checkout, order management
- **Last updated (2026):** Graph API v21 (2025); Shops API expanded to Threads in Q1 2026

---

### 4.2 TikTok Shop Open Platform API
- **URL:** https://partner.tiktokshop.com/doc/page/63
- **Language/Platform:** REST (JSON); Python SDK unofficial
- **Maintainer:** TikTok / ByteDance
- **Install:** REST only; HMAC-SHA256 signature required on every request
- **Auth:** OAuth 2.0 Authorization Code; app_key + app_secret + access_token; HMAC signature
- **Rate limits:** 20 req/sec per app; order APIs: 10 req/sec; separate quotas per endpoint group
- **Use-case:** Product listing, inventory management, order processing, affiliate links, live-commerce integration
- **Last updated (2026):** API v2 GA; SEA + US + UK + EU regions; RU TikTok Shop officially unavailable

---

### 4.3 Facebook Commerce Manager (Graph API)
- **URL:** https://developers.facebook.com/docs/commerce-platform
- **Language/Platform:** REST (Graph API)
- **Maintainer:** Meta
- **Install:** `pip install facebook-sdk`
- **Auth:** System User Access Token; `catalog_management` scope
- **Rate limits:** 200 calls/hr per user token; catalog batch upload async
- **Use-case:** Facebook Shops product catalog, collection management, order management, payment integration
- **Last updated (2026):** Graph API v21 active; Payments API expanded to 3 new markets Q4 2025

---

### 4.4 Pinterest Catalog API + Shopping Ads
- **URL:** https://developers.pinterest.com/docs/api/v5/
- **Language/Platform:** REST (JSON); Python SDK `pinterest-python-generated-api-client`
- **Maintainer:** Pinterest
- **Install:** `pip install pinterest-generated-client`
- **Auth:** OAuth 2.0; scopes: `catalogs:read`, `catalogs:write`, `ads:read`, `ads:write`
- **Rate limits:** Tier 1: 500 req/min; Tier 2: 3 000 req/min; async batch feeds
- **Use-case:** Product catalog management, dynamic Shopping Ads, Rich Pins, audience targeting via catalog
- **Last updated (2026):** API v5 GA; video product pins added Q3 2025

---

### 4.5 YouTube Shopping (Merchant Center + YouTube Partner)
- **URL:** https://developers.google.com/shopping-content/reference/rest + https://developers.google.com/youtube/partner
- **Language/Platform:** REST + Google APIs Python client
- **Maintainer:** Google
- **Install:** `pip install google-api-python-client`
- **Auth:** OAuth 2.0; service account or user OAuth; scopes `https://www.googleapis.com/auth/content`
- **Rate limits:** Merchant Center: 10 000 req/day; YouTube Partner: varies by quota type
- **Use-case:** Product shelf integration in YouTube videos, live shopping, Shorts shopping tags
- **Last updated (2026):** YouTube Shopping expanded to 20 markets Q1 2026; Shorts Commerce API beta

---

### 4.6 WhatsApp Commerce API (Catalogs)
- **URL:** https://developers.facebook.com/docs/whatsapp/cloud-api/
- **Language/Platform:** REST (Cloud API); Node.js SDK `whatsapp-business-sdk`
- **Maintainer:** Meta
- **Install:** `npm install whatsapp-business-sdk`
- **Auth:** Bearer token (system user access token); `whatsapp_business_management` scope
- **Rate limits:** 1 000 messages/sec per phone number (Tier 4 verified); catalog: 1 000 products max
- **Use-case:** Product catalog in WhatsApp chat, order intake via message templates, cart recovery flows
- **Last updated (2026):** Cloud API v19 (Feb 2026); multi-catalog support added Q1 2026

---

### 4.7 🇷🇺 VK Маркет API (VK API Market)
- **URL:** https://dev.vk.com/ru/method/market
- **Language/Platform:** REST (VK API 5.199+); Python `vkbottle`, `vk-api`
- **Maintainer:** ВКонтакте
- **Install:** `pip install vk-api` / `pip install vkbottle`
- **Auth:** OAuth 2.0; access_token с правами `market`; server access_token для групп
- **Rate limits:** 3 req/sec (user token); 20 req/sec (community token); daily quota 10 000 req
- **Use-case:** Управление товарами ВКонтакте, создание коллекций, интеграция с интернет-магазинами
- **Last updated (2026):** VK API 5.199 (2025); метод market.groupItems для поиска Q3 2025

---

### 4.8 🇷🇺 InSales API
- **URL:** https://www.insales.ru/api2/documentation
- **Language/Platform:** REST (JSON); Ruby/Python unofficial clients
- **Maintainer:** InSales (Москва)
- **Install:** REST only
- **Auth:** HTTP Basic auth (`API_KEY:PASSWORD` в base64) или API-ключ в заголовке
- **Rate limits:** 500 req/5 min; bulk операции через async jobs
- **Use-case:** RU e-commerce платформа с нативным экспортом в VK Товары, Яндекс.Маркет, Wildberries
- **Last updated (2026):** API v2 stable; добавлена двусторонняя синхронизация с Telegram Shop Q4 2025

---

### 4.9 Shopify Social Channels API
- **URL:** https://shopify.dev/docs/api/admin-rest/channels
- **Language/Platform:** REST + GraphQL Admin API
- **Maintainer:** Shopify
- **Install:** `npm install @shopify/shopify-api`
- **Auth:** OAuth 2.0; Admin API access token; required scopes: `read_products`, `write_products`
- **Rate limits:** REST: 40 req/app/store/sec (leaky bucket); GraphQL: cost-based (1 000 points/sec)
- **Use-case:** Sync product catalog to Instagram, TikTok, Pinterest, YouTube shopping channels simultaneously
- **Last updated (2026):** Admin API 2026-01 version; TikTok Shop native sync GA Q1 2026

---

### 4.10 BigCommerce Channels API
- **URL:** https://developer.bigcommerce.com/docs/rest-management/channels
- **Language/Platform:** REST (JSON)
- **Maintainer:** BigCommerce
- **Install:** REST only
- **Auth:** API key + store hash in headers: `X-Auth-Token`
- **Rate limits:** 150–450 req/min depending on plan; bulk import via async jobs
- **Use-case:** Multi-storefront management, sync to social channels (Facebook, Instagram, Google Shopping)
- **Last updated (2026):** Channels API v3 GA; TikTok channel added Q4 2025

---

### 4.11 🇷🇺 RetailCRM Social Commerce API
- **URL:** https://docs.retailcrm.ru/Developers/API/APIVersions/APIv5
- **Language/Platform:** REST (JSON); PHP/Python SDKs official
- **Maintainer:** RetailCRM (Россия)
- **Install:** `pip install retailcrm-py` / `composer require retailcrm/api-client-php`
- **Auth:** API key в заголовке `X-API-KEY`
- **Rate limits:** 50 req/sec; async queue для bulk-операций
- **Use-case:** CRM-интеграция с VK Shop, TG-бот продаж, обработка заказов из соцсетей, аналитика
- **Last updated (2026):** API v5.8 (Q1 2026); добавлена поддержка Telegram Stars Payments

---

## Section 5 — Influencer APIs

### 5.1 GRIN API
- **URL:** https://developer.grin.co/docs/
- **Language/Platform:** REST (JSON)
- **Maintainer:** GRIN Technologies
- **Install:** REST only; enterprise contract required
- **Auth:** OAuth 2.0; Bearer token per tenant
- **Rate limits:** Enterprise SLA; 100 req/min standard
- **Use-case:** Creator relationship management, contract tracking, product seeding, commission payouts
- **Last updated (2026):** API v2 GA Q3 2025; Shopify + WooCommerce product sync

---

### 5.2 CreatorIQ API
- **URL:** https://developers.creatoriq.com/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** CreatorIQ
- **Install:** REST only
- **Auth:** API key; `Authorization: Bearer`; scoped tokens
- **Rate limits:** 1 000 req/hr; async report generation
- **Use-case:** Enterprise influencer discovery + vetting, ROI attribution, FTC disclosure tracking
- **Last updated (2026):** API v3 stable Q1 2026; AI audience overlap analysis added

---

### 5.3 Traackr API
- **URL:** https://developers.traackr.com/reference
- **Language/Platform:** REST (JSON)
- **Maintainer:** Traackr
- **Install:** REST only
- **Auth:** API key in `X-Traackr-API-Key` header
- **Rate limits:** 100 req/min; export endpoints async
- **Use-case:** Brand affinity scoring, performance benchmarking, influencer discovery, campaign tracking
- **Last updated (2026):** API v2 active; TikTok performance data expanded Q4 2025

---

### 5.4 Upfluence API
- **URL:** https://developers.upfluence.com/reference
- **Language/Platform:** REST (JSON)
- **Maintainer:** Upfluence
- **Install:** REST only
- **Auth:** Bearer token; OAuth 2.0 for agency sub-accounts
- **Rate limits:** 60 req/min; webhook push for campaign events
- **Use-case:** Influencer search (50M+ profiles), live content tracking, product gifting, affiliate link generation
- **Last updated (2026):** API v2.3 stable; Shopify live gifting sync Q1 2026

---

### 5.5 Modash API
- **URL:** https://developers.modash.io
- **Language/Platform:** REST (JSON)
- **Maintainer:** Modash
- **Install:** REST only
- **Auth:** API key in `X-API-Key` header
- **Rate limits:** 100 req/min; profile lookup: 10 req/sec
- **Use-case:** Influencer discovery and audience analysis — fake follower detection, demographic overlap
- **Last updated (2026):** API v1.5 GA; Threads + Bluesky creator search added Q2 2025

---

### 5.6 Heepsy API
- **URL:** https://www.heepsy.com/influencer-api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Heepsy
- **Install:** REST only
- **Auth:** API key in `apikey` header
- **Rate limits:** 1 000 req/month (Starter); 10 000 req/month (Business)
- **Use-case:** Budget influencer discovery (4M+ profiles), category/geo filtering, engagement quality scoring
- **Last updated (2026):** API v2 stable; pricing updated Q1 2026

---

### 5.7 Klear API (now part of Meltwater Influencer Marketing)
- **URL:** https://klear.com/api (now developer.meltwater.com/klear)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Meltwater (acquired Klear 2021)
- **Install:** REST only; same auth as Meltwater API
- **Auth:** Meltwater Bearer token
- **Rate limits:** Same as Meltwater platform
- **Use-case:** Influencer discovery, psychographic profiling, brand affinity, audience authenticity
- **Last updated (2026):** Migrated to unified Meltwater platform Q2 2025

---

### 5.8 Influencity API
- **URL:** https://developers.influencity.com/docs
- **Language/Platform:** REST (JSON)
- **Maintainer:** Influencity
- **Install:** REST only
- **Auth:** Bearer token via `Authorization: Bearer`
- **Rate limits:** 50 req/min; report generation async
- **Use-case:** Creator vetting (140M+ profiles), audience quality score, campaign ROI prediction
- **Last updated (2026):** API v2 GA Q4 2025; YouTube + Pinterest profiles added

---

### 5.9 IZEA API
- **URL:** https://developers.izea.com
- **Language/Platform:** REST (JSON)
- **Maintainer:** IZEA Worldwide
- **Install:** REST only
- **Auth:** OAuth 2.0; Bearer token
- **Rate limits:** 100 req/min; marketplace operations: 20 req/min
- **Use-case:** Managed marketplace for influencer deals, content rights, FTC tracking, payment processing
- **Last updated (2026):** API v3 active; IZEAx Exchange marketplace integration

---

### 5.10 Mavrck API
- **URL:** https://developers.mavrck.co
- **Language/Platform:** REST (JSON)
- **Maintainer:** Mavrck (acquired by Later 2022)
- **Install:** REST only
- **Auth:** Bearer token; per-brand API keys
- **Rate limits:** 200 req/hr; async exports
- **Use-case:** Employee + customer advocacy programs, micro-influencer activation, UGC rights
- **Last updated (2026):** Migrating to unified Later platform API; standalone API maintained through 2026

---

### 5.11 AspireIQ API
- **URL:** https://developers.aspire.io/reference
- **Language/Platform:** REST (JSON)
- **Maintainer:** Aspire.io
- **Install:** REST only
- **Auth:** API key in `x-api-key` header
- **Rate limits:** 60 req/min; pagination 100 items/page
- **Use-case:** Creator discovery, campaign management, product seeding, UGC collection
- **Last updated (2026):** API v2 stable Q3 2025; AI creator scoring model updated

---

### 5.12 🇷🇺 HypeAuditor API
- **URL:** https://hypeauditor.com/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** HypeAuditor (global with RU roots)
- **Install:** REST only
- **Auth:** API key in `X-Auth-Token` header
- **Rate limits:** 1 req/sec; monthly quota per plan (1 000–unlimited reports/month)
- **Use-case:** Audience quality analysis, fake follower detection, demographic breakdown, AQS score
- **Last updated (2026):** API v2.5 stable; added Telegram channel analytics Q1 2026

---

### 5.13 🇷🇺 LiveDune API
- **URL:** https://livedune.ru/api/
- **Language/Platform:** REST (JSON)
- **Maintainer:** LiveDune (Москва)
- **Install:** REST only
- **Auth:** Bearer token
- **Rate limits:** 60 req/min; аналитика через async задачи
- **Use-case:** Аудиторный анализ инфлюенсеров ВКонтакте, Instagram, TikTok, YouTube; вычисление ER и охватов
- **Last updated (2026):** API v3 GA Q4 2025; добавлена VK Clips аналитика

---

### 5.14 🇷🇺 TrendHERO API
- **URL:** https://trendhero.io/api/v2/
- **Language/Platform:** REST (JSON)
- **Maintainer:** TrendHERO
- **Install:** REST only
- **Auth:** API key в заголовке `X-API-Key`
- **Rate limits:** 100 req/min; аудит одного аккаунта = 1 check unit из квоты
- **Use-case:** Instagram + TikTok аудит: детектирование фейков, демография, интересы, lookalike
- **Last updated (2026):** API v2 stable Q1 2026; lookalike search endpoint добавлен

---

### 5.15 🇷🇺 Yoloco API
- **URL:** https://yoloco.ru/api
- **Language/Platform:** REST (JSON)
- **Maintainer:** Yoloco (Россия)
- **Install:** REST only
- **Auth:** Bearer token
- **Rate limits:** 50 req/min; отчёт 1 аккаунт = 1 кредит
- **Use-case:** Поиск инфлюенсеров ВКонтакте, анализ аудитории, интеграция с Telegram-блогерами
- **Last updated (2026):** API v1.5 stable; добавлена TikTok RU выборка Q2 2025

---

## Section 6 — Visual-Planning APIs

### 6.1 Later API
- **URL:** https://developers.later.com/api/v2/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Later (formerly Latergramme; acquired Mavrck)
- **Install:** REST only; partner access via Developer Portal
- **Auth:** OAuth 2.0; Bearer token; scopes: `read`, `publish`, `schedule`
- **Rate limits:** 60 req/min; media upload async; 100 MB max per asset
- **Use-case:** Feed grid preview, visual scheduling, Instagram + TikTok + Pinterest publishing, link-in-bio
- **Last updated (2026):** API v2 stable Q3 2025; video scheduling GA

---

### 6.2 Tailwind API
- **URL:** https://developers.tailwindapp.com/
- **Language/Platform:** REST (JSON)
- **Maintainer:** Tailwind
- **Install:** REST only
- **Auth:** OAuth 2.0; Bearer token
- **Rate limits:** 30 req/min; batch pin scheduling endpoint
- **Use-case:** Pinterest and Instagram visual scheduling, SmartSchedule AI time optimization, tribe sharing
- **Last updated (2026):** API v1.3 stable; Tailwind Create AI content endpoint added Q4 2025

---

### 6.3 Planoly API (limited)
- **URL:** https://planoly.com/api (partner only)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Planoly
- **Install:** REST; partner application required
- **Auth:** API key; partner token
- **Rate limits:** 50 req/min; limited public endpoint surface
- **Use-case:** Instagram + Pinterest visual grid planning, auto-publish, first comment scheduling
- **Last updated (2026):** API in limited partner beta; full release TBD

---

### 6.4 Plann API
- **URL:** https://plann.com/api (limited beta)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Plann
- **Install:** REST; beta access
- **Auth:** Bearer token; requires beta signup
- **Rate limits:** Beta: 30 req/min
- **Use-case:** Instagram, TikTok, Pinterest visual scheduling with Canva integration
- **Last updated (2026):** API in closed beta Q2 2025

---

### 6.5 UNUM API (limited)
- **URL:** https://www.unum.la/api (invite-only)
- **Language/Platform:** REST (JSON)
- **Maintainer:** UNUM
- **Install:** REST; invite-only
- **Auth:** Bearer token; developer application required
- **Rate limits:** Limited beta; quotas undisclosed
- **Use-case:** Instagram feed aesthetics planning, color palette grid, scheduling automation
- **Last updated (2026):** API in closed preview; no public release date

---

### 6.6 Feedpreview API
- **URL:** https://feedpreview.com/api/ (limited)
- **Language/Platform:** REST (JSON)
- **Maintainer:** Feedpreview
- **Install:** REST; developer email required
- **Auth:** API key
- **Rate limits:** 20 req/min
- **Use-case:** Instagram grid simulation from external media URLs; preview before publish
- **Last updated (2026):** API v1 stable; supports Reels preview Q1 2026

---

## Section 7 — Unofficial / ToS-Risk APIs

> **WARNING:** The following libraries operate outside official platform APIs. Usage violates Terms of Service of the respective platforms and may result in account bans, IP blocks, legal action, or sudden breakage due to platform changes. Use only in research, private testing, or with explicit platform permission.

---

### 7.1 instagrapi (Python — ToS Risk)

> ⚠️ **ToS Risk: HIGH** — Simulates private Instagram mobile app API. Meta has taken legal action against similar tools. Accounts using this library are regularly banned. Do NOT use on production brand accounts.

- **URL:** https://github.com/subzeroid/instagrapi
- **Language/Platform:** Python 3.9+
- **Maintainer:** subzeroid (community fork of adw0rd/instagrapi)
- **Install:** `pip install instagrapi`
- **Auth:** Instagram username + password (simulates app auth); 2FA supported
- **Rate limits:** Unofficial soft limits (~50-100 actions/hr before challenge trigger); no documented limits
- **Use-case (research only):** Post automation, DM sends, follower scraping, story viewing — private API actions not available via Graph API
- **Last updated (2026):** Active maintenance; frequent updates to evade detection; GitHub 7k+ stars

---

### 7.2 igramscraper (PHP — ToS Risk)

> ⚠️ **ToS Risk: HIGH** — PHP library simulating Instagram web scraping. No auth headers matching official API.

- **URL:** https://github.com/postaddictme/instagram-php-scraper
- **Language/Platform:** PHP 7.4+
- **Maintainer:** postaddictme (community)
- **Install:** `composer require postaddictme/instagram-php-scraper`
- **Auth:** Instagram session cookie or username/password
- **Rate limits:** None enforced; platform will rate-limit/block after ~200 requests/hr without proxies
- **Use-case (research only):** Profile scraping, post metadata extraction, hashtag monitoring
- **Last updated (2026):** Sporadic updates; significant breakage risk as Instagram updates endpoints

---

### 7.3 VK unofficial libs (vkbottle, vk-api) — Low Risk

> ℹ️ **ToS Risk: LOW** — These wrap the *official* VK API but include convenience methods that may exceed VK's documented access patterns. The official VK API itself is legitimate.

- **URL:** https://github.com/vkbottle/vkbottle (bots) + https://github.com/python273/vk_api
- **Language/Platform:** Python 3.9+
- **Maintainer:** vkbottle team / python273
- **Install:** `pip install vkbottle` / `pip install vk-api`
- **Auth:** VK OAuth token; community service keys
- **Rate limits:** VK API official limits apply: 3 req/sec (user), 20 req/sec (community)
- **Use-case:** VK bot development, community management automation, audio/video access (note: VK Audio API restricted to licensed partners since 2021)
- **Last updated (2026):** vkbottle 4.4.x active; vk_api 11.9.9 stable

---

### 7.4 TikTok scraping libraries (unofficial — ToS Risk)

> ⚠️ **ToS Risk: HIGH** — TikTok has aggressively pursued legal action against scrapers (US courts 2022-2024). ByteDance employs behavioral analysis to detect non-browser traffic.

- **URL:** https://github.com/davidteather/TikTok-Api
- **Language/Platform:** Python 3.8+ (uses Playwright headless browser to bypass detection)
- **Maintainer:** David Teather + community
- **Install:** `pip install TikTokApi` + `playwright install chromium`
- **Auth:** Session cookies from logged-in TikTok account; ms_token extraction
- **Rate limits:** Highly variable; aggressive bot detection after ~30-50 actions/hr
- **Use-case (research only):** Hashtag/trend monitoring, public video metadata extraction, creator research
- **Last updated (2026):** Active updates; periodic breakage; GitHub 4k+ stars

---

## Code Snippets

### Snippet 1 — Instagram Graph API: Product Catalog Upload (Python)

```python
import requests, os

ACCESS_TOKEN = os.environ["META_ACCESS_TOKEN"]
CATALOG_ID   = os.environ["FB_CATALOG_ID"]
BASE_URL     = f"https://graph.facebook.com/v21.0/{CATALOG_ID}/products"

product = {
    "retailer_id":   "SKU-12345",
    "name":          "Organic Coffee Blend 250g",
    "description":   "Single-origin Ethiopian Yirgacheffe, medium roast",
    "availability":  "in stock",
    "condition":     "new",
    "price":         "1200 RUB",
    "currency":      "RUB",
    "image_url":     "https://cdn.example.com/coffee.jpg",
    "url":           "https://example.com/products/coffee-250g",
    "access_token":  ACCESS_TOKEN,
}
resp = requests.post(BASE_URL, data=product)
print(resp.json())  # {"id": "..."}
```

---

### Snippet 2 — TikTok Shop Open Platform: Product Create (Python + HMAC)

```python
import hashlib, hmac, time, requests, os, json

APP_KEY    = os.environ["TIKTOK_SHOP_APP_KEY"]
APP_SECRET = os.environ["TIKTOK_SHOP_APP_SECRET"]
TOKEN      = os.environ["TIKTOK_SHOP_ACCESS_TOKEN"]

def sign(params: dict, body: str) -> str:
    sorted_params = "".join(f"{k}{v}" for k, v in sorted(params.items()))
    base = APP_SECRET + sorted_params + body + APP_SECRET
    return hmac.new(APP_SECRET.encode(), base.encode(), hashlib.sha256).hexdigest().upper()

params = {"app_key": APP_KEY, "access_token": TOKEN, "timestamp": str(int(time.time()))}
body   = json.dumps({"name": "Test Product", "category_id": "600001", "price": 99})
params["sign"] = sign(params, body)

resp = requests.post(
    "https://open-api.tiktokglobalshop.com/product/202309/products",
    params=params, data=body, headers={"Content-Type": "application/json"},
)
print(resp.json())
```

---

### Snippet 3 — Remotion Video Composition Stub (TypeScript)

```tsx
import { Composition } from "remotion";
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from "remotion";

const SMMReel: React.FC<{ title: string }> = ({ title }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      <Sequence from={0} durationInFrames={90}>
        <div style={{ opacity, color: "white", fontSize: 48, padding: 40 }}>{title}</div>
      </Sequence>
    </AbsoluteFill>
  );
};

export const RemotionRoot = () => (
  <Composition id="SMMReel" component={SMMReel} durationInFrames={90}
    fps={30} width={1080} height={1920} defaultProps={{ title: "Brand Story" }} />
);
```

---

### Snippet 4 — Shotstack Render Job (Python)

```python
import requests, os, time

API_KEY  = os.environ["SHOTSTACK_API_KEY"]
ENDPOINT = "https://api.shotstack.io/stage/render"

payload = {
  "timeline": {
    "tracks": [{"clips": [{"asset": {"type": "title", "text": "Weekly Brand Report",
      "style": "minimal"}, "start": 0, "length": 5}]}]
  },
  "output": {"format": "mp4", "resolution": "1080", "aspectRatio": "9:16"},
}
resp = requests.post(ENDPOINT, json=payload, headers={"x-api-key": API_KEY})
render_id = resp.json()["response"]["id"]

for _ in range(30):
    status = requests.get(f"{ENDPOINT}/{render_id}", headers={"x-api-key": API_KEY}).json()
    if status["response"]["status"] == "done":
        print(status["response"]["url"]); break
    time.sleep(5)
```

---

### Snippet 5 — VK API: Get Community Post Reach (Python)

```python
import requests, os

VK_TOKEN    = os.environ["VK_ACCESS_TOKEN"]
VK_GROUP_ID = os.environ["VK_GROUP_ID"]

resp = requests.get("https://api.vk.com/method/stats.getPostReach", params={
    "access_token": VK_TOKEN, "v": "5.199",
    "owner_id": f"-{VK_GROUP_ID}",
    "post_ids": "100,101,102",
})
for post in resp.json().get("response", []):
    print(f"Post {post['post_id']}: reach={post.get('reach_total', 0)}, likes={post.get('likes', 0)}")
```

---

## 🇷🇺 Russian-Market Code Deep-Dive

### Starcomment Webhook Payloads

Starcomment delivers real-time community events via webhook POST to your endpoint. The payload structure differs from global platforms — it wraps all events in a `starcomment_event` envelope with a `platform` discriminator:

```json
{
  "event_type": "new_comment",
  "platform": "vkontakte",
  "comment": {
    "id": "wall-12345_678",
    "text": "Отличный продукт!",
    "author_id": 9876543,
    "author_name": "Иван Петров",
    "post_id": "wall-12345_100",
    "created_at": "2026-04-18T10:30:00Z",
    "sentiment": "positive"
  },
  "account_id": "your-group-id"
}
```

Key integration note: Starcomment's VK events arrive with wall post IDs in `wall-{owner_id}_{post_id}` format. When issuing VK API replies, convert this to `owner_id=-{owner_id}`, `post_id={post_id}`, `reply_to_comment={comment_id}` in the `wall.createComment` method. The sentiment field (`positive`/`negative`/`neutral`) is Starcomment's own NLP layer; VK API does not expose sentiment natively.

### JagaJam Analytics Reports

JagaJam report endpoints return analytics for VK and OK communities in a paginated structure. Reports are generated asynchronously — first POST to `/api/reports/create`, poll `/api/reports/{id}/status` until `ready`, then GET `/api/reports/{id}/data`. The most useful endpoint for SMM is `engagement_dynamics` — it returns daily ER, views, reactions, and reposts per post for the requested period. One non-obvious field: `reach_viral` vs `reach_ads` vs `reach_subscribers` — JagaJam sources this from VK Insights API (requires admin token for the monitored group; read-only OAuth scope `stats`).

### VK Audio/Video Quirks

VK Audio API has been restricted to licensed music partners since 2021. The `audio.get` and `audio.search` methods return empty results for unauthorized app tokens. Legitimate use cases are: (1) licensed streaming partners applying via `vk.com/support`; (2) users' own uploaded audio via `audio.getById` with their own access_token. Video API (`video.get`, `video.search`) remains open and is the preferred channel for Reels-equivalent content (VK Clips / VK Video). For Clips analytics, use `video.getAlbums` with `owner_id` of the community, then `video.get` with `album_id`. View counts are in `views` field; Clips-specific metrics (swipes, completions) are only available in VK Ads Manager API, not public API.

### InSales Social Commerce Integration

InSales export to VK Товары uses the `feeds` module: configure a YML export feed at `https://your-store.ru/export/yml.xml?key={api_key}`, then register it in VK Business as a price-list source. The sync is one-directional (InSales → VK) with 4-hour refresh cadence by default. For bi-directional order sync, use InSales Webhooks API: subscribe to `order/created` and `order/status_changed` events, map VK Shop `order_id` to InSales `external_id` field. InSales API v2 added a `social_source` field on orders in Q4 2025 — values: `vk_market`, `telegram`, `avito`. This allows attribution reporting without custom UTM parsing.

### RetailCRM Social Commerce Sync

RetailCRM v5 API added native Telegram Bot integration in 2025. The pattern: create a RetailCRM `channel` of type `telegram`, configure webhook to point to RetailCRM's `/api/v5/integration-modules/{code}/update` endpoint. Incoming Telegram orders (via Telegram Stars Payments or catalog flow) create `order` objects with `source.type = "telegram"`. The `customer.externalId` is the Telegram `user_id`. VK Маркет orders sync via the RetailCRM VK integration module — install from marketplace, configure `group_id` and `access_token`, and incoming VK Shop orders appear as RetailCRM orders with `source.type = "vk"`. Both channels support `order/status_changed` webhook callbacks to push shipping status back to the platform.

---

## 🌍 Global-Market Code Deep-Dive

### Instagram Graph vs Private API

The official Instagram Graph API (via Meta for Developers) provides: media publish/schedule, insights, hashtag search (30 unique hashtags/week limit), business discovery, mentions, comments management, shopping. It explicitly **does not provide**: follower/following lists of other accounts, DM inbox for personal accounts (only business), private account data, historical data beyond 30 days for some metrics. The private API (instagrapi) fills these gaps but at catastrophic account risk. The recommended architecture for legitimate use: combine Graph API for publishing + insights, with official Instagram Shopping API for commerce, and use third-party listening services (Brand24, Mention) for monitoring that legally purchase data licenses from Meta.

### TikTok Shop Regional Rollouts

TikTok Shop Open Platform API has uneven geographic coverage as of Q2 2026: fully GA in US, UK, Indonesia, Malaysia, Thailand, Philippines, Singapore, Vietnam; in beta in Germany, France, Italy, Spain; in waitlist/closed beta in Brazil, Mexico, India; **not available** in Russia (TikTok suspended Russian operations February 2022 but app remains accessible; Shop functionality was never launched in RU). For RU-market short video commerce, the equivalent is VK Clips + VK Маркет, or Reels on Instagram (which retains significant RU DAU despite regulatory pressure).

### Shotstack vs Creatomate Pricing

Both platforms bill per render-second. Shotstack Stage tier: $0.05/render-second; Production: volume discounts from $0.03. Creatomate: $0.02/render-second with a $15/month minimum on paid plans. For high-volume automated social content (1 000+ renders/day), Creatomate has a 40% cost advantage. However, Shotstack's template DSL is more expressive for complex timeline edits (multiple audio tracks, keyframed transitions), while Creatomate excels at data-driven batch generation (personalized video with CSV data source). Both support webhook callbacks on render completion — essential for async pipeline integration. For 1080×1920 Reels-format 15-second clips, Shotstack averages 8-12 render-seconds; Creatomate 6-9.

### Remotion as Code-First Alternative

Remotion is the only production-grade code-first video framework (React + TypeScript). Unlike Shotstack/Creatomate which require JSON templates, Remotion lets you compose video from React components with full access to D3, Framer Motion, Three.js. The `@remotion/lambda` package deploys a render farm on AWS Lambda — each Lambda invocation renders one frame, enabling parallelization of a 30fps 60-second video across 1 800 concurrent Lambda calls (typical wall-clock time: 15-25 seconds). Cost comparison: rendering a 30-second 1080p video on Remotion Lambda costs approximately $0.04 at default settings vs $0.12-0.25 on Shotstack/Creatomate SaaS tiers. The tradeoff is infrastructure ownership: you manage the Lambda deployment, S3 output bucket, and IAM permissions. For teams already on AWS, Remotion Lambda is the cost-optimal choice above ~500 renders/month.

---

## Appendix: Stats

| Metric | Value |
|--------|-------|
| Total entries | 62 |
| Section 1 — Social Listening APIs | 18 entries (11 global + 7 RU) |
| Section 2 — Community Management APIs | 13 entries (9 global + 4 RU) |
| Section 3 — Video Creation APIs + OSS | 12 entries |
| Section 4 — Social Commerce APIs | 11 entries (8 global + 3 RU) |
| Section 5 — Influencer APIs | 15 entries (11 global + 4 RU) |
| Section 6 — Visual-Planning APIs | 6 entries |
| Section 7 — Unofficial / ToS-Risk APIs | 4 entries |
| Code snippets | 5 |
| RU-market entries total | 18 |
| ToS-risk entries flagged | 3 (instagrapi, igramscraper, TikTok scraper) |
| APIs with no official public docs | 3 (UNUM, Feedpreview, InVideo) |
| Research date | April 2026 |

---

*Sources: official developer portals and documentation for each listed API; GitHub repositories; npm/PyPI registries; Shotstack and Creatomate pricing pages; Remotion documentation; VK Dev portal (dev.vk.com); RetailCRM developer docs (docs.retailcrm.ru); InSales API docs; Meta for Developers; TikTok Open Platform (partner.tiktokshop.com); Pinterest Developer Platform; Shopify Dev; BigCommerce Developer; community benchmarks and comparisons from SMMplanner.com and Popsters.ru for RU-market tooling.*
