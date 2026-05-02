# Programmatic / RTB — Tools & Platforms Landscape (Wave 01)

> Category: `04-programmatic-rtb` | CSV group: 🤖 PROGRAMMATIC / RTB

**Date:** April 2026
**Primary market:** Russia / СНГ | **Secondary market:** Global

---

## Overview

Programmatic advertising — the automated buying and selling of digital ad inventory via real-time bidding (RTB) auctions — has become the highest-leverage tactical layer in the performance marketing stack, responsible for over 90% of global digital display spend in 2026. When data quality is in place (clean first-party audiences, proper pixel setup, frequency-capped retargeting lists), programmatic consistently outperforms manual media buying by 3–5× on cost-per-acquisition. The value proposition is simple: programmatic collapses the gap between "who to target" (data) and "where to reach them" (inventory) into a single automated loop operating at millisecond latency.

The landscape is mid-transition as the industry digests the death of third-party cookies on Chrome (rolled out in phases through 2024–2025 after years of delays). The stack is being reshaped around three pillars: (1) **first-party data activation** via CDPs and data clean rooms, replacing cookie-based audience syndication; (2) **identity resolution** through providers like LiveRamp, Neustar, and ID5 that stitch together logged-in, hashed-email, and contextual signals; (3) **contextual targeting** renaissance, where brand-safe, topic-aligned placements replace behavioral cookies. Retargeting — the gateway drug into programmatic for most performance marketers — is adapting through server-side pixel solutions and first-party CRM matching, keeping ROAS metrics largely intact despite cookie deprecation.

The global DSP landscape is consolidating around three tiers: **enterprise platforms** (Google DV360, The Trade Desk, Amazon DSP, Xandr/Microsoft Invest) that operate across all channels (display, video, CTV, audio, DOOH) with full data clean room capabilities; **self-serve mid-market DSPs** (StackAdapt, AdForm, Basis, Viant) offering managed + self-serve hybrids with lower minimums; and **regional/RU DSPs** (Yandex RTB, MyTarget/VK Ads, Hybrid.ai, Getintent, Segmento) built on local inventory and compliant with 152-ФЗ data localization requirements. In Russia, the closure of major Western programmatic platforms post-2022 has accelerated dominance of the Yandex + VK duopoly while creating space for independent RU programmatic players.

---

## Subdirection 1 — DSP-платформы (≥20 tools)

### 1.1 Global Enterprise DSPs

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 1 | **Google DV360** (Display & Video 360) | DSP, Retargeting | Global | % of media spend (~5–15%, negotiated); no self-serve floor | Dominant | Full-funnel programmatic DSP tightly integrated with Google Ads, Analytics, and Campaign Manager 360; best-in-class YouTube + CTV inventory |
| 2 | **The Trade Desk (TTD)** | DSP, Retargeting | Global | % of media spend (~10–15%); enterprise minimum spend | Dominant | Independent omnichannel DSP; Unified ID 2.0 creator; industry's strongest CTV + audio + DOOH reach; Kokai AI planning |
| 3 | **Amazon DSP** | DSP, Retargeting | Global (US-heavy) | % of media spend (~10–15% est.); $35K+ managed minimum | Dominant | Exclusive access to Amazon shopper intent data; strong retail media + OTT (Prime Video) targeting |
| 4 | **Xandr (Microsoft Invest)** | DSP | Global | % of media spend; Microsoft Advertising bundle | Mature | AppNexus-heritage DSP with open-stack philosophy; strong premium publisher relationships; Microsoft audiences via Bing/LinkedIn |
| 5 | **Yahoo DSP** (ex-Verizon Media / Oath) | DSP, Retargeting | Global (US-heavy) | % of media spend (~10%); $10K+ minimum | Mature | Access to Yahoo Mail + Finance + Sports first-party data; native + display + video; ConnectID for cookieless targeting |
| 6 | **Adobe Advertising Cloud (AAC)** | DSP, Retargeting | Global | % of spend + platform fee; enterprise only | Mature | Deep Adobe Experience Cloud integration; cross-channel attribution; TV + digital + search unified buying |

### 1.2 Self-Serve / Mid-Market DSPs

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 7 | **StackAdapt** | DSP, Retargeting | US, CA, GB, AU, EU | % of media spend (~15%); no stated minimum; $5K/mo practical floor | Growing | Native + display + video + CTV + audio DSP with strong mid-market self-serve UX; audience intelligence + multi-touch attribution |
| 8 | **AdForm** | DSP, Retargeting | Global (EU-strong) | % of media spend; SaaS fee available | Mature | European-rooted full-stack: DSP + DMP + DCO + ad server; GDPR-first; contextual targeting suite |
| 9 | **Basis by Centro** | DSP | US, CA | Flat SaaS + % of media; $2,500/mo minimum | Mature | Agency-focused DSP with programmatic + search + social + direct IO in a single platform; workflow automation |
| 10 | **Viant (Adelphic)** | DSP, Retargeting | US, EU | % of media spend (~15%); $5K/mo minimum | Growing | People-based DSP (household IP mapping); cookieless by design; strong CTV + streaming audio |
| 11 | **Chalice Custom Algorithms** | DSP | US, CA, GB | % of media spend; custom | Niche | Custom-algorithm DSP for sophisticated advertisers; open API for proprietary bidding logic; ML-first |
| 12 | **AdTheorent** | DSP | US, CA | % of media spend; custom | Niche | Predictive ML DSP; health + retail verticals; cookieless machine learning targeting |
| 13 | **Bidtellect** | DSP | US, CA, UK | % of media spend; $10K+ | Niche | Native-first DSP; contextual precision; content distribution overlay |
| 14 | **MediaMath** (legacy) | DSP | Global (legacy) | Closed Q3 2023; legacy reference only | Deprecated | First independent DSP; closed due to payment chain issues 2023; no longer operable — historical benchmark only |

### 1.3 DOOH / CTV-Specialized DSPs

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 15 | **Vistar Media** | DSP (DOOH) | US, CA, GB, AU | CPM-based; $5K+ minimum | Leader | Programmatic DOOH DSP with 900K+ screens globally; audience + location + moment-based targeting |
| 16 | **Hivestack** | DSP (DOOH) | Global | CPM-based; platform fee | Growing | End-to-end programmatic DOOH platform (DSP + SSP + ad server); acquisition by Bell Media strengthens CAN inventory |
| 17 | **Place Exchange** | DSP (DOOH) | US, CA | CPM-based | Growing | OOH supply-side integration into standard DSPs via Place Exchange wrapper; SSP-native but DSP-accessible |
| 18 | **Innovid (CTV)** | DSP (CTV) | US, EU | CPM + platform fee; enterprise | Growing | CTV-native ad serving + analytics + interactive creative; measurement and personalization at scale |

### 1.4 RU/СНГ DSPs

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 19 | **Yandex RTB / Yandex Direct (Programmatic)** | DSP, Retargeting | RU, СНГ, частично global | CPM/CPC; % of spend; без фиксированного минимума | Dominant RU | Главная программатик-экосистема России: доступ к Яндекс.Новостям, Яндекс.Почте, партнёрской сети РСЯ + 152-ФЗ compliance |
| 20 | **MyTarget / VK Ads (программатик)** | DSP, Retargeting | RU, СНГ | CPM/CPC/oCPM; минимальный бюджет ₽100/сутки | Dominant RU | Программатик через экосистему VK: ВКонтакте, Одноклассники, Mail.ru — 100M+ RU-пользователей |
| 21 | **Hybrid.ai** | DSP, Retargeting | RU, СНГ, EU | CPM; % от бюджета; порог $1,000/mo | Growing RU | Российская независимая DSP-платформа с AI-оптимизацией ставок; аудиторные сегменты собственного DMP; 152-ФЗ |
| 22 | **Getintent** | DSP | RU, СНГ | CPM; self-serve или managed; от $500/mo | Mature RU | Programmatic DSP с акцентом на performance и brand-safety; real-time аналитика; собственная fraud-защита |
| 23 | **Segmento (Сбер)** | DSP, Retargeting | RU | CPM; managed; корпоративный | Mature RU | DSP на базе данных Сбербанка (финансовые + поведенческие); точный таргетинг по платёжному поведению; 152-ФЗ |
| 24 | **Auditorius** | DSP, Retargeting | RU, СНГ | CPM; managed; от ₽50,000/mo | Growing RU | Независимая RU programmatic-платформа; аудиторный таргетинг + look-alike моделирование; интеграция с локальными SSP |
| 25 | **Soloway** | DSP | RU, СНГ | CPM; managed service; от ₽100,000/mo | Mature RU | Старейшая независимая российская программатик-система; нативная + дисплейная реклама; работа с локальными паблишерами |
| 26 | **Between Exchange (Between Digital)** | DSP / SSP | RU, СНГ | CPM; % от оборота | Mature RU | Рекламная технологическая платформа (DSP+SSP); доступ к крупнейшим RU-паблишерам; brand-safety фильтрация |
| 27 | **AdRiver** | DSP / Ad server | RU, СНГ | CPM + лицензия; от ₽30,000/mo | Mature RU | Российский ad-сервер и RTB-платформа; настройка частоты показов; поддержка форматов rich media + 152-ФЗ |
| 28 | **Liveads** | DSP | RU, СНГ | CPM; managed | Niche RU | Нишевая RU-DSP для видео и мобильной программатики; интеграция с VOD-сервисами |

---

## Subdirection 2 — Ретаргетинг в программатике (≥10 tools)

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 29 | **Criteo** | Retargeting, DSP | Global | CPC/ROAS-target; % of spend; $1K/mo minimum | Dominant | Пионер динамического ретаргетинга; Commerce Growth Platform покрывает retail media + open web + app; обработка 5B+ событий/день |
| 30 | **RTB House** | Retargeting | Global | CPC/CPO; performance-based; % of revenue | Growing | Deep learning-only ретаргетинг; каждый объявление оптимизировано под конкретного пользователя; сильная позиция в e-com |
| 31 | **AdRoll** | Retargeting, DSP | US, EU, AU | % of ad spend (~15%); $0 platform fee (Starter); custom Enterprise | Mature | Платформа ретаргетинга для SMB/e-com: web + social + email; прозрачная атрибуция; интеграция с HubSpot/Shopify |
| 32 | **Google DV360 (Retargeting)** | DSP, Retargeting | Global | % of media spend | Dominant | Ретаргетинг через GA4 аудитории + Customer Match; охват YouTube + GDN; cookieless через Enhanced Conversions |
| 33 | **MyTarget / VK Ads (ретаргетинг)** | DSP, Retargeting | RU, СНГ | CPM/oCPM; от ₽100/сутки | Dominant RU | Ретаргетинг по пикселю, CRM-спискам, look-alike в экосистеме VK/Mail; динамические товарные объявления |
| 34 | **Yandex RTB (ретаргетинг)** | DSP, Retargeting | RU, СНГ | CPM/CPC | Dominant RU | Ретаргетинг через Яндекс.Аудитории + Яндекс Метрику; сегменты по действиям, целям, CRM-загрузке |
| 35 | **Hybrid.ai (ретаргетинг)** | DSP, Retargeting | RU, СНГ, EU | CPM; % от бюджета | Growing RU | Программатик-ретаргетинг с AI-оптимизацией ставок и CRM-сегментами; 152-ФЗ compliant |
| 36 | **Segmento (ретаргетинг)** | DSP, Retargeting | RU | CPM; managed | Mature RU | Ретаргетинг на базе банковских данных Сбера — самый точный поведенческий сигнал в RU |
| 37 | **StackAdapt (Retargeting)** | DSP, Retargeting | US, CA, GB, AU, EU | % of media spend | Growing | Нативный + видео ретаргетинг с поддержкой first-party аудиторий и lookalike по CRM |
| 38 | **AdForm (Retargeting)** | DSP, Retargeting | EU, Global | % of media spend; SaaS tier | Mature | Ретаргетинг + динамические креативы (DCO) в одной платформе; cookieless через Adform ID Fusion |
| 39 | **Criteo Retail Media** | Retargeting | Global (retail) | CPC; % of ad revenue | Growing | Специализированный ретаргетинг внутри retail-сетей (магазинные аудитории + sponsored products) |
| 40 | **Perfect Audience** (legacy → acquired by Marin) | Retargeting | US, EU | % of spend; legacy pricing | Mature (legacy) | Один из первых платформ web-ретаргетинга; поглощён Marin Software; базовый функционал сохранён |

---

## Supporting Ecosystem

### DMP / CDP feeding programmatic (≥5 tools)

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 41 | **Adobe Audience Manager (AAM)** | DMP | Global | SaaS; enterprise pricing (est. $50K+/yr) | Mature (legacy DMP) | Enterprise DMP — сегментация, look-alike, onboarding в Adobe DSP и сторонние DSPs; уступает CDPs, но используется крупными холдингами |
| 42 | **Lotame** | DMP / Data Exchange | Global | SaaS; % of activated data; custom | Mature | Independent DMP + data marketplace; cookieless Panorama ID; cross-device данные для сторонних DSPs |
| 43 | **BlueConic** | CDP | Global (EU/US) | SaaS; $75K+/yr enterprise | Growing | B2C CDP с акцентом на first-party data activation в programmatic; unified customer profiles + ML-сегментация |
| 44 | **Tealium AudienceStream** | CDP | Global | SaaS; $50K+/yr | Mature | CDP + tag management; real-time аудиторный экспорт в DSPs через коннекторы; GDPR-compliant |
| 45 | **Twilio Segment** | CDP | Global | Usage-based; Connections $120+/mo; Engage $30K+/yr | Dominant | Крупнейшая в мире CDP: сборка first-party данных + отправка в DSPs, email, push — 400+ интеграций |
| 46 | **mParticle** | CDP | Global | Consumption-based; enterprise | Growing | Mobile-first CDP; real-time audience sync с DSPs (TTD, DV360, Amazon); GDPR/CCPA compliant |
| 47 | **Weborama** | DMP / Data Provider | EU, RU | SaaS + data licensing; custom | Mature EU/RU | Французская DMP с присутствием в RU; данные по интересам + семантический таргетинг; работает с Яндекс, Between |

### Ad verification / brand safety (≥4 tools)

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 48 | **DoubleVerify (DV)** | Brand Safety, Verification | Global | CPM surcharge (~$0.20–0.50 CPM); SaaS tier | Dominant | Лидер верификации: viewability + brand safety + IVT + MFA detection; real-time pre-bid + post-bid фильтрация |
| 49 | **Integral Ad Science (IAS)** | Brand Safety, Verification | Global | CPM surcharge; SaaS | Dominant | Конкурент DV: viewability + fraud + contextual targeting (Total Visibility); TikTok и CTV coverage |
| 50 | **Oracle Moat** | Brand Safety, Viewability | Global | SaaS; enterprise | Mature | Oracle-owned viewability + attention измерение; Moat Pro для brand + Moat Analytics для publishers |
| 51 | **Adloox** | Brand Safety, Verification | EU, Global | CPM surcharge; SaaS | Growing | Европейский верификатор (FR-rooted); pre-bid brand safety + fraud scoring; GDPR-first архитектура |

### Audience data providers (≥4 tools)

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 52 | **Bombora** | B2B Intent Data | Global (US-strong) | SaaS; $3K–24K+/yr по объёму | Growing | B2B intent data из 5K+ B2B сайтов; surge signals для DSP-таргетинга на in-market аккаунты |
| 53 | **LiveRamp** | Identity / Data Onboarding | Global | % of activated data + SaaS; custom | Dominant | Лидер identity resolution + data onboarding; RampID для cookieless; Clean Room (Data Collaboration) |
| 54 | **Acxiom** | Audience Data | Global | Licensing + activation fee; custom | Mature | Один из старейших data brokers; демографические + транзакционные + lifestyle сегменты для DSP |
| 55 | **Neustar (TransUnion)** | Identity / Audience | Global (US-strong) | Licensing; custom | Mature | Identity resolution + audience data; Fabrick ID для cookieless; AdAdvisor сегменты для DSPs |

### Creative optimization (≥4 tools)

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 56 | **Celtra** | DCO / Creative Optimization | Global | SaaS; $30K+/yr | Growing | Dynamic Creative Optimization (DCO) платформа; AI-генерация вариаций под аудиторные сегменты DSP |
| 57 | **Smartly.io** | Creative Optimization | Global | % of ad spend (~1–3%) | Growing | Social + programmatic creative automation; A/B тестирование + performance-linked DCO; Meta + TikTok + DV360 |
| 58 | **Flashtalking (Mediaocean)** | Ad Serving / DCO | Global | CPM + SaaS; enterprise | Mature | Independent ad server с DCO; cross-channel personalization; интеграция с TTD, DV360, Amazon DSP |
| 59 | **Innovid (Creative + CTV)** | DCO / CTV Creative | Global | CPM + platform fee; enterprise | Growing | CTV-нативный creative serving + interactive ads + measurement; сильная интеграция с TTD и Roku |

---

## 🇷🇺 Russian-Market Deep Picks

### MyTarget / VK Ads

**Тип:** DSP + ретаргетинговая платформа | **Ценообразование:** CPM/CPC/oCPM, минимальный бюджет ₽100/сутки (2026)

Крупнейшая независимая от Яндекса программатик-платформа России. Охватывает ВКонтакте (87M+ MAU), Одноклассники (37M+ MAU), Mail.ru, проекты VK Ecosystem. В 2025 году переименована в VK Ads с обновлённым интерфейсом и единым кабинетом. Поддерживает пиксельный ретаргетинг, CRM-загрузку, look-alike, динамические товарные объявления (DPA) и программатик-закупку через RTB. **152-ФЗ:** данные хранятся в России, GDPR не применяется, собственные terms защищены от западных санкций.

### Yandex RTB / Рекламная сеть Яндекса (РСЯ)

**Тип:** DSP + retargeting | **Ценообразование:** CPM/CPC, аукционная модель, без фиксированного минимума (2026)

Экосистема программатик-закупки Яндекса: Яндекс.Директ для поисковой рекламы + РСЯ для медийного/RTB инвентаря. Доступ к 50K+ сайтам-партнёрам, Яндекс.Новостям, Яндекс.Почте, Smart TV. Аудитории Яндекс.Аудиторий позволяют загружать CRM-сегменты и строить look-alike. Метрика — нативный инструмент трекинга с поведенческими сегментами для ретаргетинга. **152-ФЗ:** полное соответствие; данные обрабатываются в RU-инфраструктуре.

### Between Exchange (Between Digital)

**Тип:** DSP + SSP (двусторонняя платформа) | **Ценообразование:** CPM, % от оборота (2026)

Одна из старейших независимых российских ad-tech компаний, работающая как «мост» между рекламодателями и premium RU-паблишерами. Прямые отношения с крупными российскими медиа (РБК, Лента.ру, Авто.ру и др.). Обеспечивает brand-safe инвентарь с верификацией контекста. **152-ФЗ:** данные обрабатываются в России.

### Soloway

**Тип:** DSP | **Ценообразование:** CPM, managed service, от ₽100,000/mo (2026)

Старейшая независимая российская программатик-система, основанная в 2003 году. Специализируется на нативной и дисплейной рекламе с прямыми размещениями у российских паблишеров. Работает как managed-only платформа, что подходит для брендов без in-house programmatic-экспертизы. **152-ФЗ:** compliant.

### Getintent

**Тип:** DSP | **Ценообразование:** CPM, self-serve или managed, от $500/mo (2026)

Российская независимая DSP с акцентом на performance-маркетинг и brand-safety. Собственная антифрод-система, real-time отчётность, поддержка форматов display + video + mobile. Один из немногих игроков с self-serve опцией на российском рынке — снижает порог входа для средних рекламодателей. **152-ФЗ:** compliant.

### Segmento (Сбер Маркетинг)

**Тип:** DSP + Retargeting | **Ценообразование:** CPM, managed, корпоративный (2026)

Программатик-платформа на базе данных Сбербанка — крупнейшего розничного банка России. Уникальный актив: реальные транзакционные данные по 100M+ клиентам позволяют таргетировать аудитории по финансовому поведению, категориям покупок, уровню дохода. Самый точный поведенческий сигнал для e-com и финансового сектора в РФ. Только managed-формат. **152-ФЗ:** полное соответствие.

### Hybrid.ai

**Тип:** DSP + Retargeting | **Ценообразование:** CPM, % от бюджета, порог $1,000/mo (2026)

Российская независимая DSP-платформа с AI-оптимизацией ставок. Работает как на RU, так и на международных рынках (EU, MENA). Собственный DMP с аудиторными сегментами, поддержка first-party данных, look-alike моделирование. Один из немногих RU-игроков с нормальной международной экспансией. **152-ФЗ:** compliant для RU-трафика; EU-трафик обрабатывается на EU-серверах.

### AdRiver

**Тип:** Ad Server + RTB-платформа | **Ценообразование:** CPM + лицензия, от ₽30,000/mo (2026)

Российский независимый ad-сервер с RTB-функциональностью, работающий с 2001 года. Поддерживает rich media, видео, управление частотой показов. Используется крупными российскими паблишерами и рекламодателями как альтернатива Google Campaign Manager. Важен для тех, кому критична локализация ad-serving инфраструктуры. **152-ФЗ:** полное соответствие.

---

## 🌍 Global-Market Deep Picks

### Google DV360 (Display & Video 360)

**Тип:** Enterprise DSP + Retargeting | **Ценообразование:** % of media spend (~5–15%, negotiated); только через Google Sales или certified partners (2026)

Крупнейший по охвату enterprise DSP, встроенный в Google Marketing Platform. Предоставляет единый доступ к GDN, YouTube, программатик-видео, CTV, аудио и DOOH. Интеграция с GA4, Campaign Manager 360, BigQuery и Google Ads обеспечивает замкнутый attribution loop. Cookieless roadmap: Enhanced Conversions + PPID + Privacy Sandbox. Идеален для компаний, у которых уже есть Google-стек. Слабые стороны: сложность управления для малых команд, минимальный реальный бюджет от $50K/мес.

### The Trade Desk

**Тип:** Enterprise Independent DSP | **Ценообразование:** % of media spend (~10–15%); enterprise agreement; $100K+/мес для full-service (2026)

Крупнейший независимый (не аффилированный с publisher-экосистемой) DSP. Создатель Unified ID 2.0 — open-source решения для cookieless identity. Kokai AI — система планирования кампаний на основе ML. Сильнейший охват CTV (Hulu, Peacock, Paramount+), streaming audio (Spotify через открытую торговлю), DOOH. Популярен у агентств за прозрачность и независимость от медиахолдингов.

### Xandr / Microsoft Invest

**Тип:** Enterprise DSP | **Ценообразование:** % of media spend; входит в Microsoft Advertising (2026)

AppNexus-наследство, приобретённое Microsoft в 2021. Сильна открытой архитектурой (Invest + Monetize + Curate) и прямыми отношениями с premium publishers. Microsoft Advertising экосистема добавляет LinkedIn B2B аудитории и Bing-сигналы. Invest DSP особенно силён в curation и Private Marketplace (PMP) сделках с отдельными паблишерами.

### StackAdapt

**Тип:** Self-serve DSP | **Ценообразование:** % of media spend (~15%); практический минимум ~$5K/mo (2026)

Быстро растущий mid-market DSP, особенно популярный среди агентств. Покрывает native + display + video + CTV + audio + DOOH в одном интерфейсе. Сильная аналитика аудиторий + multi-touch attribution. Более доступный, чем DV360/TTD, при сохранении enterprise-класса inventory. Высокая оценка за UX в категории «лучший DSP для агентств» по G2 в 2026.

### Amazon DSP

**Тип:** Enterprise DSP | **Ценообразование:** % of media spend (~10–15%); managed от $35K, self-serve от $10K (2026)

Уникальная ценность — эксклюзивный доступ к Amazon shopper intent data: поисковые запросы, история покупок, просмотры товаров. Позволяет таргетировать аудитории по «намерению купить» со значительно более высокой точностью, чем у других DSPs. Особенно эффективен для FMCG, e-commerce, потребительской электроники. Inventory: Amazon.com + IMDb + Twitch + Fire TV + Prime Video.

### AdForm

**Тип:** Full-stack DSP (EU-strong) | **Ценообразование:** % of media spend или SaaS-лицензия; custom (2026)

Европейская full-stack платформа: DSP + DMP + DCO + независимый ad server. Особенно силён в GDPR-compliant programmatic для EU-рынков. Adform ID Fusion обеспечивает cookieless identity через first-party данные. Высоко ценится у паблишеров и рекламодателей, которым важен контроль над data flow без зависимости от Google-стека.

---

## Appendix: Landscape Stats

| Metric | Count |
|--------|-------|
| **Total tools documented** | **59** |
| 🇷🇺 Russian-market / RU-primary | 10 |
| 🌍 Global-market | 32 |
| 🌐 Multi-geo (both RU + global) | 17 |
| **By category** | |
| DSPs (enterprise + self-serve + RU) | 28 |
| Retargeting specialists | 12 |
| DMP / CDP | 7 |
| Ad verification / brand safety | 4 |
| Audience data providers | 4 |
| Creative optimization / DCO | 4 |

---

## Notes on Data Localization (152-ФЗ)

Закон 152-ФЗ «О персональных данных» обязывает хранить персональные данные российских граждан на серверах в России. Для programmatic это означает:

- **Compliant (RU-hosted):** Yandex RTB, MyTarget/VK Ads, Segmento, Hybrid.ai (RU traffic), Getintent, Between, Soloway, AdRiver, Weborama (RU instance)
- **Non-compliant / blocked:** Google DV360, The Trade Desk, Amazon DSP, DoubleVerify, IAS, LiveRamp, Lotame — не работают напрямую с российскими рекламодателями с 2022 года
- **Partial workarounds:** Некоторые международные рекламодатели с RU-аудиторией используют прокси-решения или EU-субсидиарии — юридически рискованно

---

## Sources

- [The Trade Desk Kokai AI Platform 2026](https://www.thetradedesk.com/us/news)
- [Google DV360 Product Overview 2026](https://marketingplatform.google.com/about/display-video-360/)
- [StackAdapt G2 DSP Rankings 2026](https://www.g2.com/categories/demand-side-platforms)
- [Amazon DSP Getting Started 2026](https://advertising.amazon.com/solutions/products/amazon-dsp)
- [Xandr / Microsoft Invest Platform](https://invest.xandr.com/)
- [AdForm Full-Stack Platform 2026](https://site.adform.com/)
- [Criteo Commerce Growth 2026](https://www.criteo.com/)
- [RTB House Deep Learning Retargeting](https://www.rtbhouse.com/)
- [DoubleVerify Brand Safety 2026](https://doubleverify.com/)
- [IAS Total Visibility 2026](https://integralads.com/)
- [Oracle Moat Analytics](https://moat.com/)
- [LiveRamp RampID Cookieless 2026](https://liveramp.com/)
- [Twilio Segment CDP Pricing](https://segment.com/pricing/)
- [mParticle Mobile CDP](https://www.mparticle.com/)
- [Bombora B2B Intent Data](https://bombora.com/)
- [Celtra DCO Platform](https://www.celtra.com/)
- [Innovid CTV Creative + Measurement](https://www.innovid.com/)
- [Flashtalking by Mediaocean](https://www.flashtalking.com/)
- [Smartly.io Creative Automation](https://www.smartly.io/)
- [Vistar Media DOOH DSP](https://www.vistarmedia.com/)
- [Hivestack Programmatic DOOH](https://hivestack.com/)
- [Viant / Adelphic People-Based DSP](https://www.viantinc.com/)
- [Lotame Panorama ID 2026](https://www.lotame.com/)
- [Weborama Data Platform](https://weborama.com/)
- [VK Ads (MyTarget) 2026 Overview](https://ads.vk.com/)
- [Яндекс Директ / РСЯ 2026](https://direct.yandex.ru/)
- [Hybrid.ai Programmatic Platform](https://hybrid.ai/)
- [Segmento (Сбер) Programmatic](https://segmento.ru/)
- [Getintent DSP Platform](https://getintent.com/)
- [Between Exchange About](https://betweenx.com/)
- [Soloway Programmatic](https://soloway.ru/)
- [AdRiver Ad Server](https://www.adriver.ru/)
- [Auditorius Programmatic RU](https://auditorius.ru/)
- [152-ФЗ compliance overview — Роскомнадзор](https://rkn.gov.ru/)
- [Programmatic Advertising Landscape 2026 — eMarketer](https://www.emarketer.com/)
- [Global Programmatic Spend Forecast 2026 — WARC](https://www.warc.com/)
- [Cookieless Targeting Landscape 2026 — IAB Tech Lab](https://iabtechlab.com/)
