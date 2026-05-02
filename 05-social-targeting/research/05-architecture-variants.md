---
title: "Таргетированная реклама (соцсети) — Architecture Variants (Wave 05)"
date: 2026-04-18
scope: Social media targeted advertising — end-to-end stack variants
category: 05-social-targeting
based_on:
  - 01-tools-and-platforms.md
  - 02-libraries-apis-and-code.md
  - 03-automation-templates.md
  - 04-guides-and-methodologies.md
---

# Таргетированная реклама (соцсети) — Architecture Variants (Wave 05)

12 готовых end-to-end стеков таргетированной рекламы в соцсетях: от одноплатформенного SMB
до enterprise multichannel, от российского замкнутого контура до глобального DTC.
Каждый вариант содержит полный стек, поток данных, стоимость, сильные/слабые стороны
и 6-осевой рейтинг.

---

## Overview

### Глобальный контекст 2026

Ландшафт таргетированной рекламы в соцсетях претерпел фундаментальные изменения за последние
три года. **Запрет Meta в России (март 2022)** переструктурировал весь RU-рынок: ВКонтакте
поглотило значительную долю бюджетов, Telegram Ads вырос в самостоятельный канал, а myTarget
консолидировался под брендом VK Реклама. Параллельно, **iOS ATT (App Tracking Transparency)**
и деградация third-party cookies в Chrome 2024–2025 сделали первичные данные (first-party data)
критически важными — стеки без CAPI/server-side tracking теряют до 40% атрибуции конверсий.

На глобальном рынке **TikTok Shop** к 2026 году стал полноценной social-commerce платформой с
нативным атрибуционным контуром, отбирая долю у Meta в сегменте DTC e-commerce. **LinkedIn**
укрепил позиции в B2B-сегменте: Matched Audiences + Sales Navigator обеспечивают ABM-точность,
недостижимую для других платформ. Отдельной темой стала **ERID-маркировка** — с 1 сентября 2023
года все рекламные материалы в России обязаны содержать токен ERID (Единый реестр интернет-рекламы
ОРД), что добавляет операционный слой к любому RU-стеку. AI-генерация креативов (Claude 4.x,
GPT-5.x, SDXL) снизила стоимость A/B-тестирования в 5–10 раз, сместив узкое место с производства
на стратегию и аналитику.

---

## Decision Matrix

| # | Вариант | Рынок | Бюджет/мес | Команда | iOS-ATT resilience | Время запуска |
|---|---------|-------|-----------|---------|-------------------|---------------|
| 1 | Meta-Only SMB E-commerce | Global | $2K–50K | 1–2 чел | Высокая (CAPI) | 3–7 дней |
| 2 | Meta + TikTok Global DTC | Global | $10K–100K | 2–4 чел | Высокая | 7–14 дней |
| 3 | LinkedIn B2B Enterprise | Global | $5K–50K | 2–3 чел | Отличная | 7–14 дней |
| 4 | VK+Telegram 🇷🇺 Performance | RU | ₽100K–2M | 1–3 чел | Средняя | 3–7 дней |
| 5 | Multichannel Meta+LinkedIn+Twitter | Global | $15K–80K | 3–5 чел | Высокая | 14–21 день |
| 6 | Advantage+ First-Party Data | Global | $5K–100K | 1–2 чел | Отличная | 5–10 дней |
| 7 | AI Creative Factory | Global | $10K–60K | 2–3 чел | Высокая | 7–14 дней |
| 8 | Telegram Ads-First RU Startup | RU | ₽50K–500K | 1–2 чел | Низкая | 2–5 дней |
| 9 | Agency Multi-Brand Stack | Global | $30K–200K | 5–15 чел | Высокая | 21–30 дней |
| 10 | Pinterest + Reddit Niche Audiences | Global | $3K–20K | 1–2 чел | Средняя | 5–10 дней |
| 11 | Russia Alt-Meta Substitute Stack | RU | ₽200K–5M | 3–6 чел | Средняя | 14–21 день |
| 12 | TikTok Shop + Instagram Shopping | Global | $5K–80K | 2–4 чел | Высокая | 7–14 дней |

---

## Variant 1: Meta-Only SMB E-commerce

**Best for:** Интернет-магазины, DTC-бренды, подписочные сервисы с бюджетом $2K–50K/мес и
аудиторией за пределами России. Оптимально для команд 1–2 человека, которым нужна максимальная
отдача при минимальной операционной сложности.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Рекламная платформа | Meta Ads (Facebook + Instagram) | Основной канал |
| Server-side tracking | Meta CAPI (Conversions API) | iOS-ATT resilience |
| E-commerce | Shopify | Каталог + конверсии |
| Автоматизация кампаний | Revealbot | Rules + automated rules |
| Email/retention | Klaviyo | Ретаргетинг через Custom Audiences |
| Attribution | Meta Pixel + CAPI Gateway | Дедупликация событий |
| Reporting | Meta Ads Manager + DataStudio | Отчётность |

### Поток данных

```
Shopify (заказы/корзина) → Meta CAPI Gateway → Meta Ads (обучение)
       │
       ├─► Klaviyo (email-сегменты) → Meta Custom Audiences (LAL)
       │
       └─► Revealbot (rules engine) → пауза/масштабирование кампаний

Пользователь → Meta Pixel (browser) + CAPI (server) → дедупликация → атрибуция
```

**CAPI Gateway** разворачивается как serverless-функция (Cloudflare Workers или AWS Lambda),
принимает события с Shopify webhooks, обогащает user data (hashed email + phone) и отправляет
в Meta Events API. Event Match Quality (EMQ) цель ≥ 7.0.

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Meta Ads | $2K–50K (бюджет) |
| Revealbot | $99–299 USD (2026) |
| Klaviyo | $100–500 USD (2026) |
| CAPI Gateway (Cloudflare Workers) | $5–20 USD (2026) |
| Shopify | $79–299 USD (2026) |
| **Итого (инфраструктура)** | **~$280–1100 USD/мес** |

### Pros / Cons

**Pros:**
- Наименьшая операционная сложность при высокой эффективности
- Advantage+ Shopping Campaigns (ASC) автоматически оптимизируют placement и аудитории
- CAPI восстанавливает ~30–40% потерянных из-за iOS ATT конверсий
- Revealbot rules позволяют автоматически масштабировать winning адсеты
- Klaviyo LAL → Meta CustomAudience pipeline работает "из коробки"

**Cons:**
- Полная зависимость от Meta — изменение алгоритма или блокировка аккаунта = остановка
- Не работает в России (Meta запрещена с марта 2022)
- Ограниченные возможности для B2B
- Klaviyo дорожает с ростом базы

**Not for:** Российский рынок; B2B с длинным циклом сделки > 90 дней; нишевые аудитории < 50K.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★☆ | 3–8x типичный ROAS при правильном CAPI |
| Cost | ★★★★☆ | Низкие накладные расходы на инфраструктуру |
| Time-to-Deploy | ★★★★★ | 3–7 дней до первых продаж |
| Creative velocity | ★★★☆☆ | Revealbot тестирует, но производство ручное |
| iOS-ATT resilience | ★★★★★ | CAPI + EMQ ≥ 7.0 = отличная resilience |
| Compliance | ★★★★☆ | GDPR/CCPA — стандартный Meta consent |

---

## Variant 2: Meta + TikTok Global DTC

**Best for:** DTC-бренды (beauty, fashion, gadgets, health), нацеленные на аудиторию 18–35,
с бюджетом $10K–100K/мес, присутствующие на глобальных рынках (US/EU/APAC).
Максимальная охватность при кросс-платформенной синергии.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Платформы | Meta Ads + TikTok Ads | Основные каналы |
| Creative automation | Smartly.io | Кросс-платформенный creative hub |
| Server-side tracking | Meta CAPI + TikTok Events API | Дедупликация |
| E-commerce | Shopify + TikTok Shop | Нативная commerce |
| Attribution | Triple Whale / Northbeam | Unified MTA |
| Bid management | Smartly.io bidding rules | Автоматика |
| Reporting | Smartly.io Dashboard | Кросс-платформа |

### Поток данных

```
Shopify → Triple Whale (MTA) → распределение бюджета Meta vs TikTok
       │
       ├─► Meta CAPI → Meta Ads (ASC + Retargeting)
       │
       └─► TikTok Events API → TikTok Ads (Smart Performance Campaigns)

Smartly.io → генерация вариантов креативов (text overlays, format adaption) →
          → Meta (Stories/Reels) + TikTok (In-Feed/TopView) одновременно

TikTok Shop → нативная атрибуция покупок → TikTok ROAS dashboard
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Meta Ads + TikTok Ads | $10K–100K (бюджет) |
| Smartly.io | $800–3000 USD (2026) |
| Triple Whale | $300–1200 USD (2026) |
| TikTok Events API setup | $0 (самостоятельно) |
| Shopify + TikTok Shop | $79–299 USD (2026) |
| **Итого (инфраструктура)** | **~$1200–4500 USD/мес** |

### Pros / Cons

**Pros:**
- TikTok Spark Ads + UGC-контент — нативный формат с высоким CTR
- Smartly.io унифицирует креативный workflow под оба формата одновременно
- TikTok Shop нативная атрибуция решает cookie-проблему для покупок
- Triple Whale даёт единый вид ROAS с учётом канальной атрибуции
- Аудиторная диверсификация снижает зависимость от одной платформы

**Cons:**
- Smartly.io дорог ($800+/мес), оправдывает себя от $20K+ рекламного бюджета
- TikTok в ряде стран ограничен/запрещён (US — неопределённость 2025–2026)
- Сложнее операционно: 2 рекламных кабинета, 2 пикселя, 2 Events API
- Triple Whale не покрывает офлайн-атрибуцию

**Not for:** B2B; российский рынок; аудитории 45+; товары с чеком > $500.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★★ | 4–12x при синергии UGC + retargeting |
| Cost | ★★★☆☆ | Высокие накладные на инфраструктуру |
| Time-to-Deploy | ★★★☆☆ | 7–14 дней: 2 кабинета + TikTok Shop |
| Creative velocity | ★★★★★ | Smartly.io = быстрое кросс-адаптирование |
| iOS-ATT resilience | ★★★★★ | CAPI + TikTok Events API + TikTok Shop |
| Compliance | ★★★☆☆ | GDPR + TikTok regional restrictions |

---

## Variant 3: LinkedIn B2B Enterprise

**Best for:** SaaS-компании, IT-консалтинг, финансовые сервисы, HR-tech. ABM-кампании
с чётко определёнными ICP (Ideal Customer Profile) на уровне компании и должности.
Бюджет $5K–50K/мес. Цикл сделки 30–180 дней.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Рекламная платформа | LinkedIn Ads Campaign Manager | Основной канал |
| Данные о компаниях | LinkedIn Sales Navigator | Account intelligence |
| Audience matching | LinkedIn Matched Audiences | CRM sync + ABM |
| ABM Intelligence | Demandbase / 6sense | Intent data + account scoring |
| CRM | HubSpot (или Salesforce) | Pipeline + lifecycle |
| Attribution | LinkedIn Insight Tag + HubSpot | Multi-touch |
| Retargeting | LinkedIn Retargeting + LeadGen Forms | Нижняя воронка |
| Reporting | HubSpot Revenue Attribution | ROI по воронке |

### Поток данных

```
Demandbase (intent signals) → HubSpot (hot accounts) → LinkedIn Matched Audiences
                                      │
                          HubSpot CRM (contact list) → LinkedIn Contact Targeting
                                      │
                                      └─► LinkedIn Ads (Sponsored Content + Message Ads)
                                                │
                                                ▼
                                    LeadGen Form → HubSpot (лид) → Sales sequence
                                                │
                                    LinkedIn Insight Tag → HubSpot attribution
```

**ABM-цикл:** Demandbase выявляет accounts с высоким intent → HubSpot создаёт сегмент →
LinkedIn Matched Audiences получает список → кастомный контент по account tier (T1/T2/T3).

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| LinkedIn Ads | $5K–50K (бюджет; CPM $8–15, CPC $5–12) |
| LinkedIn Sales Navigator | $99–149 USD/seat (2026) |
| Demandbase / 6sense | $3000–8000 USD (2026) |
| HubSpot Marketing Hub Pro | $800–3200 USD (2026) |
| **Итого (инфраструктура)** | **~$4000–11500 USD/мес** |

### Pros / Cons

**Pros:**
- Единственная платформа с targeting по Job Title + Company Size + Industry одновременно
- LinkedIn Matched Audiences: sync CRM → ≤ 48 часов до активации
- LeadGen Forms конвертируют без лендинга, заполняются из профиля LinkedIn
- Sales Navigator + Demandbase = знание кто активно исследует решение прямо сейчас
- Не подвержен iOS ATT (web-based B2B journey, не мобильные приложения)

**Cons:**
- Самый дорогой CPM/CPC среди всех платформ ($5–12 CPC vs $0.5–2 в Meta)
- Медленный цикл обучения алгоритма (нужно ≥ 50 конверсий/неделю)
- Demandbase/6sense дороги и оправданы от ACV $10K+
- Ограниченные форматы для brand awareness

**Not for:** B2C; ecommerce; российский рынок (LinkedIn заблокирован с 2016); стартапы с бюджетом < $3K/мес.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★☆☆ | ROI высокий в long-run, но не быстрый |
| Cost | ★★☆☆☆ | Самая дорогая платформа |
| Time-to-Deploy | ★★★☆☆ | 7–14 дней: CRM sync + Matched Audiences |
| Creative velocity | ★★★☆☆ | Форматы ограничены, итерации медленные |
| iOS-ATT resilience | ★★★★★ | Не затронут iOS ATT (B2B web) |
| Compliance | ★★★★☆ | GDPR-compliant, Data Processing Agreement |

---

## Variant 4: VK+Telegram 🇷🇺 Performance

**Best for:** Российские бренды, e-commerce, финтех, образование, недвижимость. Основной
рабочий стек для RU-рынка после блокировки Meta. Бюджет ₽100K–2M/мес. Требует ERID-маркировку
всех рекламных материалов.

> ⚠️ **ERID обязателен** для всех рекламных материалов в России с 1.09.2023.
> Токен ERID получается через ОРД (операторов рекламных данных): Яндекс ОРД, VK ОРД, МТС ОРД.
> Без ERID — штраф до 500 000 ₽ за каждое объявление.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Рекламная платформа | VK Реклама (vk.com/ads) | Основной канал |
| Telegram-реклама | Telegram Ads (Telegram Promote) | Supplemental channel |
| Аналитика аудиторий | TargetHunter | Парсинг VK-аудиторий |
| Telegram-аналитика | Telemetr.me / TGStat | Каналы + размещение |
| CRM | amoCRM | Pipeline + интеграции |
| Пиксель/трекинг | VK Пиксель + Яндекс.Метрика | Конверсии |
| ERID | VK ОРД / Яндекс ОРД | Маркировка рекламы |
| Отчётность | amoCRM аналитика + Яндекс.Метрика | ROI |

### Поток данных

```
TargetHunter (парсинг групп/активных пользователей) →
    → VK Реклама (Custom Audiences) → Smart-кампании VK

amoCRM (клиенты) → CSV/API → VK Реклама Lookalike → новые лиды
                └─► Telegram-бот уведомления о лидах

Telemetr.me (топ-каналы по теме) → ручное размещение постов + Telegram Ads →
    → Telegram-бот (CTA) → форма в amoCRM

VK Пиксель → события конверсии → VK алгоритм обучения
Яндекс.Метрика → цели → cross-channel атрибуция (VK + Telegram)

ERID-поток: создание объявления → запрос токена в VK ОРД →
    → добавление "Реклама. Erid: XXXX" в материал → публикация
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| VK Реклама | ₽100K–2M (бюджет) |
| Telegram Ads | €2–20 EUR минимальный депозит; €50+ (2026) |
| TargetHunter | ₽2500–6000 RUB (2026) |
| Telemetr.me Pro | ₽3000–7000 RUB (2026) |
| amoCRM | ₽6000–15000 RUB/мес (2026) |
| VK ОРД ERID | бесплатно для базовых операций |
| **Итого (инфраструктура)** | **~₽11500–28000 RUB/мес** |

### Pros / Cons

**Pros:**
- Единственный легальный массовый social-ads стек в России
- TargetHunter даёт гиперточные аудитории: конкуренты, активные покупатели, look-alike по базе
- VK Smart-кампании конкурируют с Meta Advantage+ по quality алгоритма
- amoCRM нативно интегрирован с VK Leads Ads и Telegram
- Telegram Ads через Telemetr — прямой доступ к тематическим каналам

**Cons:**
- ERID добавляет операционный overhead на каждое объявление
- Telegram Ads требует минимум €2 евро на аккаунт, часто нужен посредник для пополнения
- Меньше аудиторных данных vs Meta (ATT на iOS не так актуален, но VK-экосистема замкнута)
- Ограниченные форматы для видеорекламы vs TikTok/Instagram

**Not for:** Международные кампании; LinkedIn B2B; аудитория вне России/СНГ.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★☆ | 3–7x при правильной сегментации TargetHunter |
| Cost | ★★★★★ | Самый дешёвый RU-стек |
| Time-to-Deploy | ★★★★☆ | 3–7 дней (ERID занимает 1–2 дня) |
| Creative velocity | ★★★☆☆ | Ручное производство или базовые AI-инструменты |
| iOS-ATT resilience | ★★★☆☆ | VK экосистема, iOS ATT менее критичен для VK |
| Compliance | ★★★☆☆ | ERID обязателен, штрафы реальны |

---

## Variant 5: Multichannel Meta+LinkedIn+Twitter/X

**Best for:** B2B SaaS, IT-продукты, консалтинг с mixed-аудиторией (decision makers + practitioners).
Нужна одновременная работа с brand awareness (LinkedIn), demand gen (Meta) и community/thought leadership (X).
Бюджет $15K–80K/мес. Команда 3–5 человек.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Платформы | Meta Ads + LinkedIn Ads + X Ads | Три канала |
| Автоматизация | Revealbot | Meta + X rules |
| Управление соцсетями | Buffer | Scheduling + cross-posting |
| CRM | HubSpot | B2B pipeline |
| Attribution | HubSpot Multi-Touch + UTM | Воронка |
| Retargeting | LinkedIn + Meta Custom Audiences | Нижняя воронка |
| Reporting | HubSpot + Google Looker Studio | Кросс-платформа |

### Поток данных

```
LinkedIn (awareness/ABM) → LeadGen Forms → HubSpot (MQL)
                                                │
Meta (demand gen/retargeting) → лендинг → HubSpot форма → pipeline
                                                │
X/Twitter (thought leadership) → organic traffic → лендинг → HubSpot
                                                │
                                     Revealbot (rules) ──────────────┐
                                                                      ▼
HubSpot (по стадии сделки) → Matched Audiences → Meta/LinkedIn ретаргетинг

UTM-структура: utm_source=linkedin/meta/twitter + utm_campaign + utm_content →
    → Google Analytics 4 + HubSpot → attribution report
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Meta Ads + LinkedIn Ads + X Ads | $15K–80K (бюджет) |
| Revealbot | $199–499 USD (2026) |
| Buffer Business | $100–200 USD (2026) |
| HubSpot Marketing Hub Pro | $800–3200 USD (2026) |
| Looker Studio | $0 (бесплатно) |
| **Итого (инфраструктура)** | **~$1100–3900 USD/мес** |

### Pros / Cons

**Pros:**
- Охватывает весь B2B buyer journey: LinkedIn (TOFU) → Meta (MOFU) → retargeting (BOFU)
- X/Twitter organic синергирует с X Ads: thought leadership usкоряет конверсию
- Revealbot унифицирует правила по Meta и X из одного интерфейса
- HubSpot даёт единый вид на pipeline независимо от источника

**Cons:**
- X Ads деградировали по quality после 2023: высокий CPM, низкая конверсия vs Meta
- Три кабинета = три billing cycles, три analytics экосистемы
- LinkedIn дорог: средний CPC $5–12 против $1–3 Meta
- Требует опытного media buyer для каждой платформы

**Not for:** Российский рынок; B2C e-commerce; команды менее 3 человек; бюджет < $10K/мес.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★☆☆ | Зависит от правильной атрибуции по каналам |
| Cost | ★★★☆☆ | Средние накладные, LinkedIn дорог |
| Time-to-Deploy | ★★★☆☆ | 14–21 день: 3 кабинета + HubSpot sync |
| Creative velocity | ★★★☆☆ | Revealbot ускоряет, но 3 формата |
| iOS-ATT resilience | ★★★★☆ | B2B web-based, меньше мобильной проблемы |
| Compliance | ★★★★☆ | GDPR + X ToS + LinkedIn policy |

---

## Variant 6: Advantage+ First-Party Data

**Best for:** Зрелые DTC/e-commerce бренды с собственной базой данных (CRM 50K+ контактов,
email-список, CDP). Максимальное использование first-party data в связке с Meta Advantage+.
Устойчив к деградации cookies и iOS ATT. Бюджет $5K–100K/мес.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Рекламная платформа | Meta Advantage+ Shopping Campaigns | Основной канал |
| First-party data | CDP (Segment / Amplitude) | Unified customer data |
| Server-side | Meta CAPI Gateway (Cloudflare Workers) | Events API |
| Email/CDP sync | Klaviyo → Meta Custom Audiences | Аудитории из CRM |
| UTM consistency | UTM.io / автоматический tagger | Единая UTM-таксономия |
| Attribution | Meta CAPI + Northbeam MTA | Дедупликация + MTA |
| Lookalike engine | Meta Advantage Lookalike | Расширение аудиторий |
| Reporting | Northbeam / TripleWhale | Unified attribution |

### Поток данных

```
CDP (Segment) ─────────────────────────────────────────────────────────────┐
       │                                                                    │
       ├─► Klaviyo (email segments: purchased, active, churned)            │
       │          │                                                         │
       │          └─► Meta Custom Audiences (email hash match)             │
       │                      │                                            │
       │                      ▼                                            │
       │          Meta Advantage+ Shopping Campaigns                       │
       │          (ASC автоматически распределяет: prospecting/retargeting)│
       │                      │                                            ▼
Shopify ──► Webhook events ──► CAPI Gateway (Cloudflare Workers) ──► Meta Events API
                              (server-side: Purchase, AddToCart,           │
                               ViewContent + хэш email/phone)              │
                                                                           ▼
                                                                  Northbeam MTA
                                                               (attribution across
                                                                email + paid social)

UTM.io автоматически тегирует все Meta-ссылки → GA4 → Northbeam
```

**Ключевой принцип:** Advantage+ Shopping Campaigns самостоятельно выбирают аудиторию из
всего пула (custom + lookalike + broad). CAPI с хэшированными данными восстанавливает
атрибуцию iOS-конверсий. Задача команды — поставлять качественные first-party сигналы.

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Meta Ads | $5K–100K (бюджет) |
| Segment CDP | $120–1000 USD (2026) |
| Klaviyo | $150–800 USD (2026) |
| Northbeam | $500–2000 USD (2026) |
| CAPI Gateway (Cloudflare) | $5–30 USD (2026) |
| UTM.io | $50–150 USD (2026) |
| **Итого (инфраструктура)** | **~$825–3980 USD/мес** |

### Pros / Cons

**Pros:**
- Лучшая iOS-ATT resilience среди Meta-only вариантов
- ASC автоматически балансирует prospecting/retargeting — меньше ручного управления
- First-party data создаёт долгосрочный competitive moat
- CAPI Gateway + EMQ > 7.5 = Meta видит "скрытые" конверсии
- Northbeam MTA показывает реальный вклад каждого канала (email + paid)

**Cons:**
- Требует наличия CDP и чистой базы данных (≥50K записей для эффективного LAL)
- Segment + Northbeam = высокие накладные расходы
- Advantage+ ASC "чёрный ящик" — ограниченный контроль над аудиторией
- Долгий setup для CAPI Gateway с правильным event matching

**Not for:** Новые бренды без базы данных; российский рынок; B2B с длинным циклом.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★★ | 5–15x при зрелой first-party базе |
| Cost | ★★★☆☆ | Средние накладные, CDP/Northbeam дорогие |
| Time-to-Deploy | ★★★☆☆ | 5–10 дней, но CDP уже должен быть |
| Creative velocity | ★★★☆☆ | ASC оптимизирует, но производство ручное |
| iOS-ATT resilience | ★★★★★ | Лучший вариант: CAPI + first-party data |
| Compliance | ★★★★☆ | GDPR consent + хэширование PII |

---

## Variant 7: AI Creative Factory

**Best for:** Бренды с высокой потребностью в вариациях креативов: ритейл с большим
каталогом, сезонные кампании, мультисегментный targeting, когда нужно 50–200 вариантов
объявлений в месяц. Бюджет $10K–60K/мес. Подходит как Meta, так и Pinterest/TikTok.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Рекламные платформы | Meta Ads + Pinterest Ads | Визуальные каналы |
| AI-копирайтинг | Claude 4.6 Sonnet / Haiku | Текст объявлений |
| AI-генерация изображений | DALL-E 3 / SDXL (Stability AI) | Visual creatives |
| Creative management | Madgicx | Creative Intelligence + AI |
| Автоматизация | Make.com (Integromat) | Orchestration pipeline |
| Attribution | Meta CAPI + Pinterest Tag | Конверсии |
| CRM/e-commerce | Klaviyo + Shopify | Данные и аудитории |
| Reporting | Madgicx Creative Insights | Creative performance |

### Поток данных

```
Madgicx Creative Insights → выявление winning/losing creative patterns
          │
          ├─► Make.com pipeline → Claude 4.6 (генерация копий ad copy)
          │                    → DALL-E 3 / SDXL (генерация изображений)
          │                    → Madgicx (upload + тестирование)
          │
          └─► Автоматически: pause underperformers, scale winners

Shopify product catalog → Make.com → автогенерация product ads →
    → Meta Dynamic Ads + Pinterest Shopping Ads

A/B-цикл:
1. Madgicx определяет winning hook/angle
2. Claude 4.6 генерирует 10 вариантов текста по шаблону
3. SDXL генерирует 5 вариантов фона/визуала
4. Make.com собирает 50 комбинаций, загружает в Meta
5. Meta Advantage+ тестирует, Madgicx агрегирует insights
6. Повтор через 2 недели
```

**AI Creative Stack:**
- **Claude 4.6 Haiku** — быстрая генерация вариантов ad copy ($0.00025/1K tokens)
- **Claude 4.6 Sonnet** — стратегические копи-брифы, персонализация по сегменту
- **DALL-E 3** (OpenAI API) — фотореалистичные lifestyle изображения
- **SDXL** (Stability AI / Replicate) — кастомные visual стили, продуктовые фоны

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Meta Ads + Pinterest Ads | $10K–60K (бюджет) |
| Madgicx | $49–499 USD (2026) |
| Claude API (4.6 Haiku + Sonnet) | $50–300 USD (2026) |
| DALL-E 3 / Stability AI API | $50–200 USD (2026) |
| Make.com | $29–99 USD (2026) |
| Klaviyo + Shopify | $200–600 USD (2026) |
| **Итого (инфраструктура)** | **~$378–1698 USD/мес** |

### Pros / Cons

**Pros:**
- 10–20x ускорение производства креативов vs ручной подход
- Madgicx Creative Intelligence выявляет winning patterns автоматически
- Claude 4.6 сохраняет brand voice при генерации сотен вариантов
- SDXL позволяет генерировать product visuals без фотосессий
- Make.com связывает весь pipeline без кода

**Cons:**
- AI-генерированные изображения требуют human QA (brand safety, accuracy)
- Madgicx лучше работает от $10K+ бюджета/мес
- DALL-E 3 / SDXL не заменяют видеоконтент (растущий формат)
- Claude API costs растут при высоком объёме генерации

**Not for:** Luxury-бренды с жёсткими brand guidelines; B2B с текстовыми форматами;
российский рынок (Pinterest заблокирован в РФ).

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★☆ | Высокий от непрерывного A/B-тестирования |
| Cost | ★★★★☆ | AI резко снижает стоимость производства |
| Time-to-Deploy | ★★★☆☆ | 7–14 дней: настройка Make.com pipeline |
| Creative velocity | ★★★★★ | Максимальная: 100+ вариантов/неделю |
| iOS-ATT resilience | ★★★★☆ | Зависит от CAPI setup |
| Compliance | ★★★☆☆ | AI content disclosure laws (EU AI Act) |

---

## Variant 8: Telegram Ads-First RU Startup

**Best for:** Российские стартапы, медиапроекты, инфобизнес, B2C-сервисы с аудиторией
активных Telegram-пользователей. Минимальный бюджет для входа в paid социальную рекламу.
Бюджет ₽50K–500K/мес (или €1000–10K для Telegram Ads).

> ⚠️ **ERID обязателен** для всех рекламных постов в Telegram-каналах на аудиторию в России.
> Telegram Ads через официальный кабинет использует VK ОРД для ERID-маркировки.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Основной канал | Telegram Ads (Promote) | Paid реклама |
| Каналы/размещение | Telemetr.me + TGStat | Подбор и покупка размещений |
| Собственный канал | Telegram-бот / канал | CRM-touchpoint |
| CRM | amoCRM / Битрикс24 | Pipeline |
| Трекинг | UTM + Telegram-бот аналитика | Конверсии |
| ERID | VK ОРД / Яндекс ОРД | Маркировка |
| Автоматизация | n8n (self-hosted) | Бот → CRM интеграция |
| Аналитика | TGStat + amoCRM аналитика | ROI |

### Поток данных

```
Telemetr.me → топ-каналы по теме → ручная покупка постов (ERID обязателен)
                                            │
Telegram Ads (официальный кабинет) → таргетинг по интересам + каналам
                                            │
                                     CTA → Telegram-бот
                                            │
                              n8n: новый пользователь бота →
                                    → amoCRM (создание контакта)
                                    → Telegram уведомление менеджеру
                                    │
                              amoCRM воронка → конверсия в клиента

TGStat → аналитика охватов размещённых постов → ROI расчёт
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Telegram Ads | €50–10K EUR (2026) |
| Размещения в каналах | ₽20K–300K RUB (2026) |
| Telemetr.me Pro | ₽3000–7000 RUB (2026) |
| TGStat Pro | ₽1000–3000 RUB (2026) |
| amoCRM | ₽6000–15000 RUB/мес (2026) |
| n8n (self-hosted VPS) | ₽500–2000 RUB (2026) |
| ERID (VK ОРД) | бесплатно |
| **Итого (инфраструктура)** | **~₽10500–27000 RUB/мес** |

### Pros / Cons

**Pros:**
- Самый низкий порог входа в RU paid social
- Telegram-аудитория: высокое доверие, высокий engagement vs VK
- Telemetr.me/TGStat позволяют точно выбрать каналы по ER и тематике
- Telegram-бот как CRM-touchpoint: нативный UX, высокий retention
- n8n (self-hosted) = $0 за автоматизацию бота → CRM

**Cons:**
- Telegram Ads пополнение: нет прямой RU-оплаты, нужен посредник
- Ограниченный таргетинг в Telegram Ads (интересы и каналы, нет соцдем-точности VK)
- Нет pixel-tracking в Telegram — только UTM + бот-аналитика
- ERID для каждого поста в каналах = операционная нагрузка
- Малые бюджеты: Telegram Ads требует минимум €2, лучше от €500/кампанию

**Not for:** E-commerce с каталогом; бренды вне России/СНГ; B2B с чёткими firmographic-таргетингами.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★☆☆ | Зависит от качества подбора каналов |
| Cost | ★★★★★ | Минимальная стоимость входа |
| Time-to-Deploy | ★★★★★ | 2–5 дней до первых лидов |
| Creative velocity | ★★★☆☆ | Текстово-изображения, ограниченный A/B |
| iOS-ATT resilience | ★★☆☆☆ | Нет pixel: только UTM + bot events |
| Compliance | ★★☆☆☆ | ERID на каждый пост — высокий риск штрафов |

---

## Variant 9: Agency Multi-Brand Stack

**Best for:** Digital-агентства, управляющие 5–50+ клиентскими аккаунтами. Нужна
централизованная инфраструктура с white-label отчётностью, мультиаккаунтным управлением
и масштабируемой автоматизацией. Бюджет под управлением $30K–200K/мес total.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Meta management | Meta Business Manager (MBM) | Мультиаккаунт |
| LinkedIn | LinkedIn Campaign Manager | B2B клиенты |
| Автоматизация | Revealbot (Agency план) | Rules across accounts |
| Reporting | Whatagraph / Supermetrics + Looker Studio | White-label dashboards |
| CRM агентства | HubSpot / Pipedrive | Клиентский pipeline |
| Asset storage | Canva Teams / Figma | Creative collaboration |
| Attribution клиентов | UTM + GA4 + Meta CAPI per client | Per-client attribution |
| Budget pacing | Revealbot budget scheduler | Авто-пауза при overspend |

### Поток данных

```
Meta Business Manager → N клиентских Ad Accounts
    │
    ├─► Revealbot (Agency) → единые правила автоматизации for all accounts
    │       │                 (pause if CPA > threshold, scale if ROAS > target)
    │       │
    │       └─► Slack/Email уведомления команде агентства
    │
    └─► Supermetrics → Google Sheets / Looker Studio (white-label dashboard)
                     → автоматический weekly report клиентам

Каждый клиент:
  собственный Meta Pixel + CAPI → изолированные данные
  собственный LinkedIn Campaign Manager аккаунт
  собственный GA4 property
  └─► Whatagraph объединяет в один white-label дашборд для клиента

HubSpot (агентство) → клиентский onboarding → task tracking → billing
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Revealbot Agency | $499–999 USD (2026) |
| Supermetrics (Multi-channel) | $399–999 USD (2026) |
| Whatagraph Agency | $299–799 USD (2026) |
| HubSpot (Agency) | $500–1600 USD (2026) |
| Canva Teams | $30–150 USD (2026) |
| LinkedIn Campaign Manager | $0 (pay per ad budget) |
| **Итого (инфраструктура)** | **~$1727–4547 USD/мес** |

### Pros / Cons

**Pros:**
- Revealbot Agency позволяет управлять 50+ аккаунтами из одного интерфейса
- Supermetrics / Whatagraph white-label = professional клиентская отчётность без ручной работы
- Meta Business Manager: изоляция данных клиентов, гибкое управление правами доступа
- Budget pacing rules предотвращают overspend (критично для агентской ответственности)

**Cons:**
- Высокие накладные расходы ($1700–4500/мес) требуют minimum ~8–10 клиентов для окупаемости
- Revealbot Agency: сложная настройка cross-account правил
- Supermetrics дорогой при большом количестве коннекторов
- LinkedIn Campaign Manager не имеет аналогичного Agency Hub vs Meta

**Not for:** Фрилансеры или агентства < 5 клиентов; Russian-only клиенты; стеки без Meta/LinkedIn.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★☆☆ | Зависит от клиентских вертикалей |
| Cost | ★★☆☆☆ | Высокие накладные для агентского стека |
| Time-to-Deploy | ★★☆☆☆ | 21–30 дней: onboarding + настройка per client |
| Creative velocity | ★★★☆☆ | Canva Teams + шаблоны |
| iOS-ATT resilience | ★★★★☆ | CAPI per client |
| Compliance | ★★★☆☆ | GDPR DPA с каждым клиентом |

---

## Variant 10: Pinterest + Reddit Niche Audiences

**Best for:** Нишевые D2C-бренды в категориях home décor, DIY, beauty, food, gaming, tech-enthusiasts.
Аудитории с высоким intent, относительно невысокий CPM vs Meta/LinkedIn. Бюджет $3K–20K/мес.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Платформы | Pinterest Ads + Reddit Ads | Нишевые каналы |
| Email/retention | Klaviyo | Custom Audiences + email |
| E-commerce | Shopify | Каталог + конверсии |
| Attribution | Pinterest Tag + Reddit Pixel + UTM | Конверсии |
| Creative | Canva Pro | Визуальные форматы |
| Automation | n8n / Zapier | Аудитории из Klaviyo |
| Reporting | Google Looker Studio | Кросс-платформа |

### Поток данных

```
Shopify (каталог) → Pinterest Shopping Ads (автоматическая синхронизация)
                 → Reddit Product Ads (ручной upload CSV)

Klaviyo (email segments) → Pinterest Custom Audiences (email match)
                         → Reddit Custom Audiences (email match)

Pinterest Tag → Purchase/AddToCart events → Pinterest algorithm
Reddit Pixel → View/Click events → Reddit algorithm

n8n: Klaviyo new segment → автоматически обновляет Pinterest Custom Audience

UTM: utm_source=pinterest/reddit + utm_campaign → GA4 + Looker Studio
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| Pinterest Ads + Reddit Ads | $3K–20K (бюджет) |
| Klaviyo | $100–400 USD (2026) |
| Shopify | $79–299 USD (2026) |
| Canva Pro | $17–55 USD (2026) |
| n8n (cloud) | $24–100 USD (2026) |
| Looker Studio | $0 |
| **Итого (инфраструктура)** | **~$220–854 USD/мес** |

### Pros / Cons

**Pros:**
- Pinterest CPM $2–5 vs Meta $8–15 — значительно дешевле для визуальных категорий
- Reddit targeting по subreddit = точечный доступ к нишевым communities
- Pinterest Shopping Ads нативно интегрируются с Shopify каталогом
- Меньшая конкуренция рекламодателей vs Meta/TikTok

**Cons:**
- Маленькие аудитории для ряда ниш (Pinterest US-centric, Reddit EN-centric)
- Reddit Ads конвертируют слабее Meta при прямом response (больше подходит для awareness)
- Pinterest алгоритм медленнее обучается (нужно ≥ 50 конверсий/неделю)
- Ограниченные retargeting возможности vs Meta

**Not for:** Российский рынок (оба сервиса заблокированы); B2B; FMCG-масс; вертикали 18+.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★☆☆ | Хорошо для Pinterest Shopping, Reddit слабее |
| Cost | ★★★★★ | Самый дешёвый глобальный стек |
| Time-to-Deploy | ★★★★☆ | 5–10 дней: Pinterest quick setup |
| Creative velocity | ★★★☆☆ | Canva Pro + шаблоны |
| iOS-ATT resilience | ★★★☆☆ | Pinterest Tag менее устойчив vs CAPI |
| Compliance | ★★★★☆ | GDPR стандартный |

---

## Variant 11: Russia Alt-Meta Substitute Stack

**Best for:** Крупные российские бренды (FMCG, retail, banking, telecom), которым нужно
полноценно заменить мощность Meta Ads + Instagram на российские альтернативы. Комплексный
стек максимального охвата с ERID-маркировкой по всем каналам. Бюджет ₽200K–5M/мес.

> ⚠️ **ERID обязателен** для ВСЕХ каналов в этом стеке без исключений.
> Каждый рекламный материал, в каждом канале, требует отдельного ERID-токена через ОРД.
> Рекомендуется: Яндекс ОРД или МТС ОРД для централизованной маркировки.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Основной канал | VK Реклама (vk.com/ads) | Заменяет Facebook Ads |
| Видео/Stories | ВКонтакте клипы + Одноклассники | Заменяет Instagram Stories/Reels |
| Мессенджер | Telegram Ads + размещения в каналах | Заменяет Instagram DM engagement |
| Контентная сеть | Яндекс.Дзен (Яндекс АУРА) | Заменяет Facebook Articles/Instant Articles |
| Одноклассники | myTarget / VK Реклама для ОК | Аудитория 35–65 лет |
| Аналитика | Яндекс.Метрика + VK Пиксель | Трекинг конверсий |
| CRM | amoCRM / Битрикс24 | Pipeline |
| ERID | Яндекс ОРД / МТС ОРД | Централизованная маркировка |
| Парсинг аудиторий | TargetHunter | VK + ОК аудитории |
| Аналитика Telegram | Telemetr.me + TGStat | Telegram-размещения |
| Reporting | Яндекс.Метрика + DataLens | Сводный дашборд |

### Поток данных

```
Сегментация:
  amoCRM/Битрикс → CSV → VK Custom Audiences + ОК Аудитории
  TargetHunter → специфичные VK-сегменты → VK кампании

Охват:
  VK Реклама (Facebook-замена) → таргетинг 18–45 → конверсионные кампании
  Одноклассники через VK Реклама → аудитория 35–65 → brand awareness
  Яндекс.Дзен → нативный контент → трафик на сайт/лидформы
  Telegram Ads → точечный охват по интересам

Ретаргетинг:
  VK Пиксель (сайт) + Яндекс.Метрика → ретаргетинговые аудитории →
    → VK Реклама ретаргетинг + Telegram-бот уведомления

ERID-поток (централизованный через Яндекс ОРД):
  1. Подготовка макета → заявка в Яндекс ОРД API
  2. Получение ERID → интеграция в каждый материал
  3. Размещение + отчётность в ОРД об охватах
  4. Яндекс ОРД → Роскомнадзор (автоматически)

Аналитика:
  Яндекс.Метрика → цели → VK конверсии + Telegram UTM-трекинг
  Яндекс DataLens → единый дашборд по всем каналам
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| VK Реклама | ₽200K–4M RUB (бюджет) |
| Telegram Ads | €200–5000 EUR (2026) |
| Яндекс.Дзен размещения | ₽50K–500K RUB (бюджет) |
| TargetHunter Pro | ₽6000–12000 RUB (2026) |
| Telemetr.me Pro | ₽3000–7000 RUB (2026) |
| amoCRM | ₽6000–30000 RUB/мес (2026) |
| Яндекс ОРД | бесплатно (базовые операции) |
| Яндекс DataLens | ₽0–5000 RUB (2026) |
| **Итого (инфраструктура)** | **~₽15000–54000 RUB/мес** |

### Pros / Cons

**Pros:**
- Максимальный охват российской аудитории без нарушения законодательства
- VK Реклама + Одноклассники покрывают 85%+ интернет-аудитории России
- Яндекс ОРД автоматически передаёт данные в Роскомнадзор — минимизация штрафного риска
- Яндекс DataLens — бесплатный аналог Looker Studio с нативными коннекторами к Метрике
- TargetHunter + VK = возможности аудиторного таргетинга, сопоставимые с Meta pre-2022

**Cons:**
- ERID-операционная нагрузка: каждый материал в каждом канале = отдельный токен
- Яндекс.Дзен резко ограничил возможности продвижения внешних ссылок в 2024
- Меньше алгоритмических "умных" кампаний vs Meta Advantage+
- Telegram Ads: сложности с пополнением из России, курсовые риски EUR

**Not for:** Международные бренды; аудитория вне России/СНГ; e-commerce с иностранными платёжными шлюзами.

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★☆ | 3–8x при правильной сегментации |
| Cost | ★★★☆☆ | Средние инфраструктурные расходы |
| Time-to-Deploy | ★★★☆☆ | 14–21 день: ERID + 4+ кабинета |
| Creative velocity | ★★★☆☆ | Ручное или базовое AI-производство |
| iOS-ATT resilience | ★★★☆☆ | VK экосистема, iOS ATT менее критичен |
| Compliance | ★★☆☆☆ | ERID compliance сложный, штрафы реальны |

---

## Variant 12: TikTok Shop + Instagram Shopping Unified

**Best for:** Social-commerce бренды с визуальным продуктом (beauty, fashion, food, gadgets),
нацеленные на аудиторию 18–35 на глобальных рынках (US, EU, APAC, MENA). Commerce-first подход:
покупка не покидает платформу. Бюджет $5K–80K/мес.

### Стек

| Слой | Инструмент | Роль |
|------|-----------|------|
| Commerce платформы | TikTok Shop + Instagram Shopping | Нативный checkout |
| Реклама | TikTok Ads + Meta Ads (Instagram) | Paid promotion |
| Каталог | Shopify + TikTok Shop Feed + Instagram Catalog | Product sync |
| UGC/Creators | TikTok Creator Marketplace + Meta Brand Collabs | Influencer ads |
| Attribution | TikTok Events API + Meta CAPI | Server-side |
| Email | Klaviyo | Post-purchase + retention |
| Creative | CapCut Business (TikTok) + Canva | Video + static |
| Analytics | TikTok Business Center + Meta Commerce Manager | Unified view |

### Поток данных

```
Shopify каталог ─────────────────────────────────────────┐
       │                                                  │
       ├─► TikTok Shop Feed (авто-sync) → TikTok Shopping │
       │      │                                           │
       │      └─► TikTok Ads (Shopping Ads)               │
       │                                                  │
       └─► Instagram Product Catalog → Instagram Shopping ─┘
                  │
                  └─► Meta Ads (Instagram Shopping Ads + Reels)

TikTok Creator Marketplace → Creator-сгенерированные SparkAds →
    → TikTok Ads Manager (Spark Ads от имени creator)

TikTok Shop purchase → TikTok Events API (server-side) → TikTok ROAS attribution
Instagram purchase → Meta CAPI → Meta Commerce Manager attribution

Klaviyo: TikTok Shop order → email/SMS post-purchase sequence →
         → повторная покупка → LTV увеличение

CapCut Business: batch video creation для product showcase →
    → автоматический upload в TikTok + Instagram Reels
```

### Стоимость (2026)

| Компонент | Стоимость/мес |
|-----------|--------------|
| TikTok Ads + Meta/Instagram Ads | $5K–80K (бюджет) |
| TikTok Shop (комиссия) | 2–8% от продаж (2026) |
| Klaviyo | $150–800 USD (2026) |
| CapCut Business | $0–60 USD (2026) |
| Shopify | $79–299 USD (2026) |
| TikTok Creator Marketplace | $0 (% бюджет creators) |
| **Итого (инфраструктура)** | **~$229–1159 USD/мес** |

### Pros / Cons

**Pros:**
- Native checkout в TikTok Shop / Instagram Shopping = минимум friction для покупки
- TikTok Shop нативная атрибуция = решение iOS ATT для commerce-событий
- SparkAds от creators = нативный UGC с платной дистрибуцией
- CapCut Business бесплатно производит product-видео с шаблонами
- Самый низкий cost-per-purchase среди всех форматов TikTok

**Cons:**
- TikTok Shop недоступен во всех странах; в US под угрозой регуляторного запрета (2025–2026)
- Высокая зависимость от алгоритмического органического трафика TikTok
- Instagram Shopping требует Meta Commerce Manager + одобрение каталога (3–5 дней)
- TikTok Shop комиссия 2–8% снижает маржу

**Not for:** Российский рынок; B2B; товары с чеком > $1000; категории с ограничениями (алкоголь, табак).

### 6-axis Score

| Ось | Оценка | Комментарий |
|-----|--------|-------------|
| ROAS | ★★★★★ | 5–20x при нативном checkout + UGC |
| Cost | ★★★★★ | Минимальная инфраструктура, нативные инструменты |
| Time-to-Deploy | ★★★☆☆ | 7–14 дней: TikTok Shop approval + Meta catalog |
| Creative velocity | ★★★★★ | CapCut + SparkAds = максимальная скорость |
| iOS-ATT resilience | ★★★★★ | TikTok Shop нативная атрибуция |
| Compliance | ★★★☆☆ | TikTok regional restrictions + EU Digital Markets Act |

---

## Comparison Table

| # | Вариант | ROAS | Cost | Deploy | Creative vel. | iOS-ATT | Compliance |
|---|---------|------|------|--------|---------------|---------|------------|
| 1 | Meta-Only SMB E-com | ★★★★☆ | ★★★★☆ | ★★★★★ | ★★★☆☆ | ★★★★★ | ★★★★☆ |
| 2 | Meta + TikTok DTC | ★★★★★ | ★★★☆☆ | ★★★☆☆ | ★★★★★ | ★★★★★ | ★★★☆☆ |
| 3 | LinkedIn B2B Enterprise | ★★★☆☆ | ★★☆☆☆ | ★★★☆☆ | ★★★☆☆ | ★★★★★ | ★★★★☆ |
| 4 | VK+Telegram 🇷🇺 | ★★★★☆ | ★★★★★ | ★★★★☆ | ★★★☆☆ | ★★★☆☆ | ★★★☆☆ |
| 5 | Multichannel Meta+LI+X | ★★★☆☆ | ★★★☆☆ | ★★★☆☆ | ★★★☆☆ | ★★★★☆ | ★★★★☆ |
| 6 | Advantage+ 1st-Party | ★★★★★ | ★★★☆☆ | ★★★☆☆ | ★★★☆☆ | ★★★★★ | ★★★★☆ |
| 7 | AI Creative Factory | ★★★★☆ | ★★★★☆ | ★★★☆☆ | ★★★★★ | ★★★★☆ | ★★★☆☆ |
| 8 | Telegram Ads-First RU | ★★★☆☆ | ★★★★★ | ★★★★★ | ★★★☆☆ | ★★☆☆☆ | ★★☆☆☆ |
| 9 | Agency Multi-Brand | ★★★☆☆ | ★★☆☆☆ | ★★☆☆☆ | ★★★☆☆ | ★★★★☆ | ★★★☆☆ |
| 10 | Pinterest + Reddit | ★★★☆☆ | ★★★★★ | ★★★★☆ | ★★★☆☆ | ★★★☆☆ | ★★★★☆ |
| 11 | RU Alt-Meta Substitute | ★★★★☆ | ★★★☆☆ | ★★★☆☆ | ★★★☆☆ | ★★★☆☆ | ★★☆☆☆ |
| 12 | TikTok Shop + IG Shop | ★★★★★ | ★★★★★ | ★★★☆☆ | ★★★★★ | ★★★★★ | ★★★☆☆ |

---

## Selection Guide

### По типу бизнеса

```
E-commerce DTC (global)
  ├─ Новый бренд, бюджет < $10K → Вариант 1 (Meta-Only SMB)
  ├─ Молодая аудитория 18–35 → Вариант 12 (TikTok Shop + Instagram Shopping)
  ├─ Зрелый бренд с CRM → Вариант 6 (Advantage+ First-Party Data)
  └─ Нишевая категория (décor, DIY) → Вариант 10 (Pinterest + Reddit)

B2B SaaS / IT
  ├─ ABM, чёткие ICP по должности → Вариант 3 (LinkedIn B2B Enterprise)
  ├─ Mixed B2B audience → Вариант 5 (Multichannel Meta+LinkedIn+X)
  └─ Агентство, несколько клиентов → Вариант 9 (Agency Multi-Brand)

Российский рынок
  ├─ Стартап, минимальный бюджет → Вариант 8 (Telegram Ads-First RU)
  ├─ SMB, основной RU performance → Вариант 4 (VK+Telegram Performance)
  └─ Крупный бренд, максимальный охват → Вариант 11 (Russia Alt-Meta Substitute)

Масштабирование и автоматизация
  ├─ Нужны 100+ вариантов креативов → Вариант 7 (AI Creative Factory)
  └─ Максимальная iOS-ATT resilience → Вариант 6 или Вариант 2
```

### По бюджету

| Бюджет/мес | Рекомендованный вариант |
|-----------|-------------------------|
| < $5K / < ₽100K | Вариант 1, 8, 10 |
| $5K–20K / ₽100K–500K | Вариант 1, 4, 7, 12 |
| $20K–80K | Вариант 2, 5, 6, 7 |
| > $80K / корпоративный | Вариант 3, 9, 11 |

### По скорости запуска

| Нужен запуск | Рекомендованный вариант |
|-------------|-------------------------|
| 2–5 дней | Вариант 8 (Telegram Ads-First) |
| 3–7 дней | Варианты 1, 4 |
| 7–14 дней | Варианты 2, 7, 12 |
| 14–30 дней | Варианты 3, 5, 9, 11 |

---

## 🇷🇺 Russian-Market Deep Picks

### Ситуация после блокировки Meta (2022–2026)

После признания Meta экстремистской организацией и блокировки Facebook/Instagram в марте 2022
года российский рынок digital-рекламы прошёл через полную реструктуризацию:

- **VK Реклама** (бывший VK Ads + myTarget объединились) стал главной paid social платформой
- **Telegram Ads** вырос в полноценный рекламный канал с 2023 года
- **Яндекс.Дзен** трансформировался в контент-платформу "Яндекс АУРА"
- **ERID-маркировка** стала обязательной с сентября 2023 года (Закон о рекламе)
- Instagram сохраняется как organic-канал через VPN, но paid-реклама невозможна

### Топ-3 RU варианта

**1. Вариант 4 (VK+Telegram Performance)** — базовый рабочий стек для большинства RU-брендов.
Соотношение мощность/стоимость оптимально. TargetHunter даёт аудиторные возможности,
сопоставимые с Meta pre-2022. Рекомендован как first choice.

**2. Вариант 8 (Telegram Ads-First RU Startup)** — для стартапов и инфобизнеса с минимальным
бюджетом. Telegram-аудитория — самая вовлечённая и платёжеспособная в RU-интернете. Быстрый
запуск без сложной инфраструктуры.

**3. Вариант 11 (Russia Alt-Meta Substitute Stack)** — для крупных брендов с бюджетом ₽1M+/мес.
Максимальный охват российской интернет-аудитории через все доступные легальные каналы.

### ERID Compliance Quick Reference

```
Кто обязан: все рекламодатели с таргетом на российскую аудиторию
Что маркировать: все рекламные материалы (посты, баннеры, видео, нативная реклама)
Как получить: через ОРД (операторы рекламных данных)
Рекомендованные ОРД: Яндекс ОРД, VK ОРД, МТС ОРД
Обязательно в материале: "Реклама. Erid: [токен]" или "Рекламодатель: [название]"
Штраф за нарушение: до 500 000 ₽ за материал
Дедлайн подачи отчётности: до 30-го числа следующего месяца
```

---

## 🌍 Global-Market Deep Picks

### Тренды 2026

**iOS ATT zрелость:** Экосистема адаптировалась. CAPI + first-party data стали де-факто
стандартом. Стеки без server-side tracking теряют 30–50% атрибуции — это теперь операционный
риск, не технологическая опция.

**TikTok Shop — новый Meta for commerce:** В US, EU, APAC TikTok Shop формирует новый
паттерн покупательского поведения. Бренды, не присутствующие в TikTok Shop, теряют
долю рынка в аудитории 18–30.

**AI Creative — commodity:** Claude 4.6 + SDXL снизили стоимость производства рекламных
материалов на 80%. Competitive advantage сместился от "кто может произвести больше вариантов"
к "кто лучше интерпретирует данные об эффективности".

**LinkedIn B2B — premium, не premiums:** LinkedIn стал незаменимым для B2B с ACV > $10K,
но дорогим для SMB. Граница применимости: бюджет > $5K/мес и LTV клиента > $5K.

### Топ-3 Global варианта

**1. Вариант 12 (TikTok Shop + Instagram Shopping)** — максимальный ROAS для commerce-брендов
в 2026. Native checkout + нативная атрибуция решают два главных барьера (конверсия + iOS ATT)
одновременно. Рекомендован для всех DTC-брендов с аудиторией 18–35.

**2. Вариант 6 (Advantage+ First-Party Data)** — "forever stack" для зрелых e-commerce брендов.
Чем больше first-party data, тем лучше работает. Compound effect: каждый год алгоритм
становится умнее на ваших данных. Долгосрочный конкурентный ров.

**3. Вариант 7 (AI Creative Factory)** — для брендов, чьё главное узкое место — скорость
производства креативов. Mадgicx + Claude 4.6 + SDXL = 10–20x ускорение без потери качества.
Особенно эффективен в связке с Вариантом 1 или 6.

### Platform Maturity Matrix 2026

| Платформа | Алгоритм | First-party data | Commerce | B2B targeting | RU доступность |
|-----------|---------|-----------------|---------|---------------|----------------|
| Meta | ★★★★★ | ★★★★★ | ★★★★☆ | ★★★☆☆ | ❌ Заблокирована |
| TikTok | ★★★★★ | ★★★★★ | ★★★★★ | ★★☆☆☆ | ❌ Недоступна |
| LinkedIn | ★★★☆☆ | ★★★★☆ | ★★☆☆☆ | ★★★★★ | ❌ Заблокирована |
| VK Реклама | ★★★★☆ | ★★★★☆ | ★★★☆☆ | ★★★☆☆ | ✅ Основная |
| Telegram Ads | ★★★☆☆ | ★★★☆☆ | ★★☆☆☆ | ★★★☆☆ | ✅ Доступна |
| Pinterest | ★★★☆☆ | ★★★☆☆ | ★★★★☆ | ★★☆☆☆ | ❌ Заблокирована |
| Reddit | ★★★☆☆ | ★★★☆☆ | ★★☆☆☆ | ★★★☆☆ | ❌ Заблокирована |
| X/Twitter | ★★☆☆☆ | ★★★☆☆ | ★★☆☆☆ | ★★★☆☆ | ⚠️ Ограничена |

---

*Дата составления: 2026-04-18 | Версия: 1.0 | Следующий пересмотр: Q3 2026*
