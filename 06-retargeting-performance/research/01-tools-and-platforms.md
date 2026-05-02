# Ретаргетинг / Performance — Tools & Platforms Landscape (Wave 01)

> Category: `06-retargeting-performance` | CSV group: 🔁 РЕТАРГЕТИНГ / PERFORMANCE

**Date:** April 2026
**Primary market:** Russia | **Secondary market:** Global

---

## Overview

Ретаргетинг — это «compounder» performance-маркетинга: пользователь уже проявил интерес, стоимость конверсии в 3–5 раз ниже холодного трафика, а ROI стабильно выше большинства каналов привлечения. В 2026 году ретаргетинг окончательно разделился на три технологических слоя: (1) кросс-канальные DSP и audience-платформы, управляющие показом рекламы на десятках площадок одновременно; (2) движки динамического ретаргетинга, генерирующие персонализированный рекламный креатив под каждого пользователя в реальном времени на основе продуктовых фидов; (3) CPA-сети как risk-adjusted канал дистрибуции — рекламодатель платит только за результат, перекладывая media-риск на паблишера.

Динамический ретаргетинг (Dynamic Product Ads / Dynamic Remarketing) стал наивысшим по ROI суб-каналом для e-commerce: автоматически показывая ровно те товары, которые пользователь просматривал или добавлял в корзину, он обеспечивает CTR в 2–4 раза выше статического баннера и конверсию, сопоставимую с брендовым поиском. Ключевые движки — Google Dynamic Remarketing, Meta Dynamic Ads, Яндекс.Директ динамические объявления — при правильной настройке фида и сигналов аудитории дают ROAS 600–1200% для зрелых интернет-магазинов.

CPA-сети решают другую задачу: масштабирование охвата без авансовых media-затрат. Глобальный рынок партнёрского маркетинга оценивается в $15,7 млрд в 2026 году и растёт на 7–10% ежегодно. Российский сегмент (Admitad, ActionPay, CityAds и др.) устойчив и прошёл санкционную реструктуризацию: рублёвые выплаты, локальные трекеры, глубокая интеграция с Яндексом и ВКонтакте. Между CPA-сетями и рекламными источниками обязательно размещается tracker/attribution-слой (Keitaro, Binom, Voluum) — он борется с клик-фродом, нормализует UTM-разметку и обеспечивает атрибуцию по нескольким касаниям.

---

## Subdirection 1 — Кросс-канальный ретаргетинг (≥12 tools)

> Seed: Google Ads RLSA, Meta Dynamic Ads, Яндекс.Директ ретаргетинг

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 1 | **Google Ads RLSA** | Кросс-канал, Динамика | 🌍 Global | % от бюджета / аукцион (2026) | Mature | Ремаркетинг в поиске и КМС с корректировкой ставок для аудиторий из Google Analytics и тегов |
| 2 | **Meta Ads (Custom Audiences + Retargeting)** | Кросс-канал, Динамика | 🌍 Global | % от бюджета / аукцион (2026) | Mature | Кросс-канальный ретаргетинг по Pixel, CAPI, спискам e-mail на Facebook, Instagram, Messenger, Audience Network |
| 3 | **Яндекс.Директ ретаргетинг** | Кросс-канал, Динамика | 🇷🇺 RU/CIS | CPС / аукцион + НДС (2026) | Mature | Ретаргетинг на поиске и в РСЯ по сегментам Метрики, пикселю и загруженным спискам |
| 4 | **Criteo Commerce Growth** | Кросс-канал, Динамика | 🌍 Global | CPC / CPM hybrid; % of revenue (2026) | Mature | Commerce-DSP с открытым интернет-каталогом 725M+ покупателей; динамические баннеры + offsite retail media |
| 5 | **AdRoll** | Кросс-канал, Динамика | 🌍 Global | % of ad spend (min $40/mo, 2026) | Mature | Омниканальный ретаргетинг (web, email, соцсети) с AI-оптимизацией и встроенным e-mail ретаргетингом |
| 6 | **RTB House** | Кросс-канал, Динамика | 🌍 Global + 🇷🇺 RU | CPС / performance-fee (2026) | Mature | Deep Learning DSP специально для ретаргетинга; работает с Яндексом и российскими паблишерами |
| 7 | **Perfect Audience** | Кросс-канал | 🌍 Global | CPM + % of spend (2026) | Stable | Self-serve ретаргетинг на web, Facebook, Twitter/X; удобен для SMB |
| 8 | **Retargeting.biz** | Кросс-канал, Динамика | 🇷🇺 RU/CIS | CPM / CPC; contract (2026) | Stable | Российская платформа динамического ретаргетинга для e-commerce с автогенерацией баннеров из фида |
| 9 | **Rockerbox** | Кросс-канал | 🌍 Global | SaaS от $2 000/mo (2026) | Growing | Multi-touch attribution + audience routing; связывает ретаргетинговые каналы в единый attribution view |
| 10 | **Segment → Audience (CDP-driven)** | Кросс-канал | 🌍 Global | SaaS от $120/mo (2026) | Mature | CDP Twilio Segment строит аудитории и синхронизирует их во все рекламные системы (Google, Meta, TikTok, Criteo) |
| 11 | **TikTok Ads Retargeting** | Кросс-канал | 🌍 Global | CPM / аукцион (2026) | Growing | Ретаргетинг через TikTok Pixel и Custom Audiences; видеоформаты + Spark Ads для ретаргетинга |
| 12 | **ВКонтакте Ретаргетинг (VK Реклама)** | Кросс-канал | 🇷🇺 RU/CIS | CPС / CPM + НДС (2026) | Mature | Ретаргетинг по пикселю, спискам, QR-кодам в рамках VK Рекламы; охват 100M+ пользователей РФ |
| 13 | **MyTarget (VK Ads)** | Кросс-канал | 🇷🇺 RU/CIS | CPС / CPM + НДС (2026) | Mature | Ретаргетинг на Mail.ru, ОК, ВКонтакте через единый кабинет; look-alike и пиксельные аудитории |
| 14 | **Spiralyze** | Кросс-канал | 🌍 Global | Outcome-based / custom (2026) | Niche | A/B-тестирование лендингов для улучшения конверсии ретаргетинговых кампаний |

---

## Subdirection 2 — Динамический ретаргетинг (≥10 tools, strong ecommerce focus)

> Seed: Google Dynamic Remarketing, Meta Dynamic Ads, Яндекс.Директ динамические

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 15 | **Google Dynamic Remarketing** | Динамика | 🌍 Global | % от бюджета / аукцион (2026) | Mature | Автоматическая генерация адаптивных объявлений из Google Merchant Center фида; охват КМС 90%+ аудитории |
| 16 | **Meta Dynamic Ads (Advantage+ Catalog)** | Динамика | 🌍 Global | % от бюджета / аукцион (2026) | Mature | Динамические объявления из каталога товаров на Facebook/Instagram с ML-оптимизацией под ROAS |
| 17 | **Яндекс.Директ Динамические объявления** | Динамика | 🇷🇺 RU/CIS | CPC + НДС (2026) | Mature | Генерация объявлений из YML-фида или сайта; Smart-баннеры в РСЯ для брошенных корзин |
| 18 | **Criteo Dynamic Retargeting** | Динамика | 🌍 Global | CPC performance-fee (2026) | Mature | Движок динамических объявлений с Shopper Graph 725M+ пользователей; мультиформатные баннеры из фида |
| 19 | **Nosto** | Динамика | 🌍 Global | % от GMV / SaaS (2026) | Mature | Персонализация e-commerce + Dynamic Product Ads; синхронизирует онсайт-рекомендации с рекламными каналами |
| 20 | **Dynamic Yield (Mastercard)** | Динамика | 🌍 Global | Enterprise SaaS; custom (2026) | Mature | Омниканальная персонализация с Dynamic Ads; ML-движок для создания персонализированных баннеров из каталога |
| 21 | **Bloomreach** | Динамика | 🌍 Global | Enterprise SaaS; custom (2026) | Mature | Commerce Experience Cloud: поиск + мерч + CDP; синхронизирует аудитории с динамическими рекламными форматами |
| 22 | **Fresh Relevance** | Динамика | 🌍 Global | SaaS от £800/mo (2026) | Stable | Real-time персонализация e-commerce + триггерные динамические баннеры на основе поведенческих данных |
| 23 | **RTB House Dynamic Ads** | Динамика | 🌍 Global + 🇷🇺 RU | Performance-fee (2026) | Mature | Deep Learning движок для DPA; автоматически A/B-тестирует форматы баннеров из фида без участия человека |
| 24 | **Klaviyo (email retargeting)** | Динамика, Кросс-канал | 🌍 Global | Free до 500 контактов; от $20/mo (2026) | Mature | Email ретаргетинг с динамическими блоками товаров из фида; брошенные просмотры/корзины; синхронизация с Facebook |
| 25 | **Justuno (onsite)** | Динамика | 🌍 Global | От $59/mo (2026) | Stable | Онсайт-ретаргетинг: поп-апы и баннеры с персонализированными предложениями для возвращения уходящих посетителей |
| 26 | **REES46 (Dynamic recommendations)** | Динамика | 🇷🇺 RU/CIS | Custom / % от GMV (2026) | Mature | Российский e-commerce CDP с динамическими товарными рекомендациями и ретаргетинговыми email-триггерами |

---

## Subdirection 3 — CPA-сети (≥20 tools, both 🇷🇺 and 🌍)

> Seed: Admitad, ActionPay, Google Affiliate Network

| # | Name | Subdirection(s) | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------------|----------|---------------------|
| 27 | **Admitad** | CPA-сети | 🇷🇺 RU/Global | CPA / RevShare; 0% комиссия для рекл. (2026) | Mature | Крупнейшая CPA-сеть СНГ; 120K+ партнёров, 1800+ программ; универсальная платформа |
| 28 | **ActionPay** | CPA-сети | 🇷🇺 RU/CIS | CPA / CPL / RevShare (2026) | Mature | Российская CPA-сеть с фокусом на финансы, e-commerce, туризм; прямые рекламодатели |
| 29 | **CityAds** | CPA-сети | 🇷🇺 RU/CIS + Global | CPA / CPL (2026) | Mature | Международная performance-сеть с офисами в РФ; мобайл, e-commerce, финансы |
| 30 | **Kma.biz** | CPA-сети | 🇷🇺 RU/CIS | CPA (2026) | Stable | Нутра/товарная CPA-сеть; высокие ставки за лид в нише здоровья, красоты, утилит |
| 31 | **Leadgid** | CPA-сети | 🇷🇺 RU/CIS | CPL / CPA (2026) | Stable | Финансовая CPA-сеть РФ: банки, МФО, страхование; прямые офферы, быстрые выплаты |
| 32 | **Advcake** | CPA-сети | 🇷🇺 RU/CIS | CPA / RevShare (2026) | Stable | Российская e-commerce CPA-сеть; специализация — онлайн-ритейл; продвинутая аналитика |
| 33 | **ePN (e-commerce Partners Network)** | CPA-сети | 🇷🇺 RU/CIS | CPA / RevShare (2026) | Stable | CPA-сеть для Wildberries, Ozon, AliExpress Россия; монетизация купонных и кэшбэк-трафик |
| 34 | **M1-Shop** | CPA-сети | 🇷🇺 RU/CIS | CPA (2026) | Stable | Товарная CPA-сеть РФ; COD-офферы, физические товары, мобайл-трафик |
| 35 | **Where.money** | CPA-сети | 🇷🇺 RU/CIS | CPL / CPA (2026) | Growing | Финансовая агрегирующая платформа + CPA-сеть; сравнение кредитов/вкладов + реферальная монетизация |
| 36 | **CJ Affiliate (Conversant)** | CPA-сети | 🌍 Global | CPA / RevShare; publisher-pay model (2026) | Mature | Один из старейших мировых affiliate-маркетплейсов; B2B, retail, travel, 3800+ программ |
| 37 | **Rakuten Advertising** | CPA-сети | 🌍 Global | CPA / RevShare + SaaS fee (2026) | Mature | Premium affiliate-платформа с контролируемой верификацией издателей; Fashion, Luxury, Travel |
| 38 | **Impact.com** | CPA-сети | 🌍 Global | SaaS $500+/mo + CPA (2026) | Mature | Partnership automation: affiliate + influencer + B2B partnerships в одной платформе |
| 39 | **Awin** | CPA-сети | 🌍 Global (EU фокус) | CPA + £5 per publisher (2026) | Mature | 25 000+ рекламодателей, 225 000+ издателей; сильная позиция в Европе, Германии, UK |
| 40 | **ShareASale (Awin company)** | CPA-сети | 🌍 Global (US фокус) | CPA + $625 deposit (2026) | Mature | Американская affiliate-платформа с 4 000+ программами; сильна в retail и B2C |
| 41 | **PartnerStack** | CPA-сети | 🌍 Global | SaaS от $800/mo (2026) | Growing | B2B SaaS affiliate-платформа; партнёрские каналы для tech-компаний, реселлеров |
| 42 | **Tune (HasOffers)** | CPA-сети | 🌍 Global | SaaS от $499/mo (2026) | Mature | Белая SaaS-платформа для создания собственной CPA-сети; трекинг, выплаты, fraud-защита |
| 43 | **Affise** | CPA-сети | 🌍 Global | SaaS от $299/mo (2026) | Mature | Performance marketing platform; white-label CPA-сеть, S2S traking, smart-ротация офферов |
| 44 | **Scaleo** | CPA-сети | 🌍 Global | SaaS от $299/mo (2026) | Growing | Affiliate tracking SaaS с AI fraud-detection; white-label, быстрый запуск CPA-сети |
| 45 | **Everflow** | CPA-сети | 🌍 Global | SaaS $750/mo (2026) | Growing | Partner marketing платформа; affiliate + influencer + media buying трекинг в одной системе |
| 46 | **Offerslook** | CPA-сети | 🌍 Global | SaaS от $179/mo (2026) | Stable | Облачная affiliate-платформа; простой интерфейс, API-трекинг, smart-link ротация |
| 47 | **Skimlinks (Taboola)** | CPA-сети | 🌍 Global | RevShare 75/25 (2026) | Mature | Автоматическая монетизация контентных ссылок; affiliate-инфраструктура для медиа и блогов |
| 48 | **VigLink (Sovrn Commerce)** | CPA-сети | 🌍 Global | RevShare (retired as brand, now Sovrn, 2026) | Legacy/Active | Бывший VigLink: автоматическая замена ссылок на affiliate-версии; теперь под брендом Sovrn Commerce |

---

## Tracker / Click-Attribution Layer

> Инструменты, которые размещаются между источниками трафика и CPA-сетями: нормализуют UTM, борются с клик-фродом, дают multi-touch attribution

| # | Name | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----|----------------------|----------|---------------------|
| 49 | **Voluum** | 🌍 Global | От $149/mo (2026) | Mature | Облачный трекер #1 для арбитражников: S2S постбэки, автоправила, анти-фрод, встроенный DSP |
| 50 | **BeMob** | 🌍 Global | Free до 100K событий; от $25/mo (2026) | Stable | Облачный трекер с щедрым фри-планом; правила ротации, split-тесты, S2S, мобайл-редиректы |
| 51 | **RedTrack** | 🌍 Global | От $124/mo (2026) | Growing | Трекер + attribution для медиабайеров и агентств; автоматическая синхронизация конверсий в Google/Meta |
| 52 | **Binom** | 🌍 Global + 🇷🇺 RU | От $99/mo (2026) | Stable | Серверный self-hosted трекер с миллисекундной скоростью; популярен в RU арбитраже |
| 53 | **Keitaro** | 🌍 Global + 🇷🇺 RU | От €109/mo (2026) | Mature | Серверный трекер, широко используется в RU CPA-рынке; мощные правила, интеграция с Directы/VK |
| 54 | **AdsBridge** | 🌍 Global | От $29/mo (2026) | Stable | Облачный лендинг-трекер + конструктор страниц; всё в одном для небольших арбитражных команд |
| 55 | **Trackier** | 🌍 Global | SaaS от $299/mo (2026) | Growing | Performance marketing платформа; трекинг + affiliate management + автоматизация выплат |
| 56 | **CPV Lab Pro** | 🌍 Global | Самохостинг от $47/mo (2026) | Stable | Self-hosted трекер с оплатой за сервер; низкая стоимость для больших объёмов трафика |

---

## Fraud Protection

> Инструменты защиты от клик-фрода и invalid traffic в платных каналах

| # | Name | Geo | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----|----------------------|----------|---------------------|
| 57 | **ClickCease** | 🌍 Global | От $68/mo (2026) | Mature | Автоматическая блокировка клик-фрода в Google Ads и Facebook; IP-блэклисты, детекция ботов |
| 58 | **CHEQ (Essentials + Paradome)** | 🌍 Global | Custom (2026) | Growing | Enterprise click-fraud + IVT-защита для programmatic, paid search, affiliates; AI-детекция |
| 59 | **PPC Protect** | 🌍 Global | От $39/mo (2026) | Stable | Защита Google Ads от конкурентных кликов и ботов; простой скрипт, без сложной настройки |
| 60 | **Fraudlogix** | 🌍 Global | CPM / API; custom (2026) | Stable | Anti-fraud API для рекламных сетей и DSP; real-time scoring трафика, SDK для мобайла |
| 61 | **DataDome (Ads protection)** | 🌍 Global | От $3 190/mo (2026) | Mature | Bot protection platform с модулем защиты рекламных пикселей и конверсионных API от скрапинга |

---

## 🇷🇺 Russian-Market Deep Picks

> Особенности: ФЗ-152 о персональных данных требует хранения данных россиян на серверах в РФ; рублёвые расчёты; глубокая интеграция с Яндексом, ВКонтакте, myTarget

| # | Name | Тип | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----|----------------------|----------|---------------------|
| 1 | **Яндекс.Директ ретаргетинг** | DSP / ретаргетинг | CPC аукцион + НДС 20% (2026) | Mature | Ретаргетинг в поиске Яндекса и РСЯ (50 000+ сайтов); аудитории из Метрики, пикселя и CRM-списков |
| 2 | **Яндекс.Аудитории** | DMP / lookalike | Бесплатно (входит в экосистему, 2026) | Mature | Создание look-alike аудиторий из CRM, AppMetrica, геосегментов; синхронизация с Директом |
| 3 | **Яндекс.Метрика сегменты** | Audience builder | Бесплатно (2026) | Mature | Построение ретаргетинговых сегментов из веб-аналитики без пикселя; передача в Директ напрямую |
| 4 | **Admitad** | CPA-сеть | CPA / RevShare; комиссия 7-12% (2026) | Mature | Крупнейшая CPA-платформа СНГ; прошла реструктуризацию 2022–2024; 1800+ программ |
| 5 | **ActionPay** | CPA-сеть | CPA / CPL (2026) | Mature | Сильная в финансах и телекоме; прямые договоры с банками и операторами связи |
| 6 | **CityAds** | CPA-сеть | CPA / CPL (2026) | Mature | Международный охват при российских реалиях; агрессивные ставки в нутре и финансах |
| 7 | **Kma.biz** | CPA-сеть (нутра) | CPA (2026) | Stable | Нутра и товарные офферы; COD-доставка; работает с RU/CIS/TIER2-странами |
| 8 | **Leadgid** | CPA-сеть (финансы) | CPL / CPA (2026) | Stable | Специализация: МФО, банки, страховые; гарантированные выплаты в рублях |
| 9 | **Advcake** | CPA-сеть (e-comm) | CPA / RevShare (2026) | Stable | Ориентирована на Wildberries, Lamoda, Леруа Мерлен; атрибуция по last-click + post-view |
| 10 | **ePN** | CPA-сеть | CPA / RevShare (2026) | Stable | Монетизация трафика через Wildberries/Ozon/AliExpress; инструменты для купонных сайтов |
| 11 | **M1-Shop** | CPA-сеть (товарка) | CPA (2026) | Stable | Товарные COD-офферы; собственный call-center; высокие ставки за подтверждённый заказ |
| 12 | **Retargeting.biz** | Динамика (платформа) | CPM contract (2026) | Stable | Российский движок динамических баннеров; автогенерация из YML-фида; интеграция с РСЯ и ВКонтакте |
| 13 | **Keitaro** | Трекер | €109/mo (2026) | Mature | Самый популярный серверный трекер в RU арбитраже; правила для Директа, VK, push-сеток |
| 14 | **Binom** | Трекер | $99/mo (2026) | Stable | Self-hosted трекер с русскоязычной поддержкой; используется командами 5–50 байеров |

**Замечания по ФЗ и данным:**
- Хранение cookie-аудиторий и CRM-сегментов российских пользователей подпадает под ФЗ-152: данные должны изначально обрабатываться на серверах в РФ
- Яндекс.Аудитории и myTarget полностью соответствуют ФЗ-152 как российские платформы
- Зарубежные CPA-платформы (CJ, Rakuten, Impact) технически доступны, но расчёты в валюте затруднены после 2022 года; используйте Admitad Global (ОАЭ-юрисдикция) как мост

---

## 🌍 Global-Market Deep Picks

> Топовые мировые платформы для работы с глобальной аудиторией

| # | Name | Тип | Pricing-model (2026) | Maturity | One-line capability |
|---|------|-----|----------------------|----------|---------------------|
| 1 | **Criteo Commerce Growth** | DSP / динамика | CPC performance-fee + % spend (2026) | Mature | Ведущий commerce-DSP; 725M+ покупательских профилей; Dynamic Ads + Retail Media для brend |
| 2 | **AdRoll** | Кросс-канал | % of ad spend (min $40/mo, 2026) | Mature | Простой омниканальный ретаргетинг для SMB; web + email + соцсети в одном кабинете |
| 3 | **RTB House** | DSP / динамика | Performance-fee (2026) | Mature | Полностью Deep Learning DSP; специализируется на full-funnel ретаргетинге для ритейла |
| 4 | **CJ Affiliate** | CPA-сеть | CPA / RevShare (2026) | Mature | Один из первых и самых зрелых affiliate-маркетплейсов; сильна в Travel, Retail, Finance |
| 5 | **Impact.com** | Partnership platform | SaaS $500+/mo + CPA (2026) | Mature | Единая платформа для affiliate, influencer, B2B-партнёрств; автоматизация контрактов и выплат |
| 6 | **Awin** | CPA-сеть | CPA + £5/publisher (2026) | Mature | 25K рекламодателей, фокус на Европу; Fashion, Travel, Finance; сильная верификация паблишеров |
| 7 | **ShareASale** | CPA-сеть | CPA + $625 deposit (2026) | Mature | US-ориентированная сеть Awin; 4000+ программ; e-commerce, подписки, B2C SaaS |
| 8 | **Rakuten Advertising** | CPA-сеть | CPA + RevShare (2026) | Mature | Premium-сеть с белой верификацией издателей; подходит для Luxury, Fashion, Travel-брендов |
| 9 | **Klaviyo** | Email retargeting | Free до 500; от $20/mo (2026) | Mature | Email-движок с динамическими товарными блоками; лучший в классе для e-commerce ретаргетинга |
| 10 | **Segment (Twilio)** | CDP → retargeting | SaaS от $120/mo (2026) | Mature | CDP для синхронизации аудиторий между веб-аналитикой и 450+ рекламными назначениями |

---

## Appendix: Landscape Stats

- **Total tools documented:** 61
- 🇷🇺 Russian-market specific / primary: 14
- 🌍 Global / international: 47
- Retargeting-specific DSPs & audience platforms: 14
- CPA networks (both platforms & white-label): 22
- Tracker / click-attribution layer: 8
- Fraud protection: 5
- Dynamic retargeting engines: 12
- Email & onsite retargeting: 4

### Market Context (2026)

| Metric | Value |
|--------|-------|
| Global affiliate marketing market size | $15.7B (2026) |
| YoY growth rate | ~8% |
| Average ROAS for dynamic retargeting (e-commerce) | 600–1200% |
| CTR lift: dynamic vs static banner | 2–4x |
| Cost-per-conversion: retargeting vs prospecting | 3–5x lower |
| CPA-сети: доля Admitad на рынке СНГ | ~45% |
| Российский рынок партнёрского маркетинга | ~$350M (2026) |

### Key Trends 2026

| Trend | Impact |
|-------|--------|
| **Cookie-less retargeting** | Server-side CAPI, first-party data cohorts заменяют third-party cookies во всех браузерах |
| **AI-generated creatives in DPA** | Meta Advantage+, Google Performance Max генерируют баннеры без участия дизайнера |
| **CDP-driven audience sync** | Segment, mParticle синхронизируют аудитории в real-time во все каналы |
| **Retail Media Networks** | Wildberries, Ozon, Яндекс.Маркет открывают ретаргетинг внутри своих площадок |
| **Incrementality testing** | Ghost A/B тесты на контрольных группах стали стандартом измерения ретаргетинга |

---

## Sources

- [Criteo Commerce Growth Platform — criteo.com](https://www.criteo.com)
- [AdRoll Retargeting 2026 — adroll.com](https://www.adroll.com)
- [RTB House Deep Learning Retargeting — rtbhouse.com](https://www.rtbhouse.com)
- [Яндекс.Директ: ретаргетинг и подбор аудитории](https://yandex.ru/support/direct/targeting/retargeting.html)
- [Яндекс.Аудитории — справочный центр](https://yandex.ru/support/audience/)
- [Admitad Global — admitad.com](https://www.admitad.com)
- [ActionPay — actionpay.ru](https://www.actionpay.ru)
- [CityAds — cityads.com](https://cityads.com)
- [Impact Partnership Cloud — impact.com](https://impact.com)
- [Awin Network Stats 2026 — awin.com](https://www.awin.com)
- [CJ Affiliate — cj.com](https://www.cj.com)
- [Rakuten Advertising — rakutenadvertising.com](https://rakutenadvertising.com)
- [PartnerStack — partnerstack.com](https://partnerstack.com)
- [Tune (HasOffers) — tune.com](https://www.tune.com)
- [Affise Performance Marketing — affise.com](https://affise.com)
- [Scaleo Affiliate Software — scaleo.io](https://www.scaleo.io)
- [Everflow Partner Platform — everflow.io](https://www.everflow.io)
- [Voluum Tracker 2026 — voluum.com](https://voluum.com)
- [Keitaro Tracker — keitaro.io](https://keitaro.io)
- [Binom Tracker — binom.org](https://binom.org)
- [RedTrack — redtrack.io](https://redtrack.io)
- [BeMob Cloud Tracker — bemob.com](https://bemob.com)
- [Klaviyo Email Retargeting — klaviyo.com](https://www.klaviyo.com)
- [Dynamic Yield (Mastercard) — dynamicyield.com](https://www.dynamicyield.com)
- [Nosto Commerce Experience Cloud — nosto.com](https://www.nosto.com)
- [Bloomreach — bloomreach.com](https://www.bloomreach.com)
- [Fresh Relevance — freshrelevance.com](https://www.freshrelevance.com)
- [Justuno Onsite Retargeting — justuno.com](https://www.justuno.com)
- [ClickCease Click Fraud Protection — clickcease.com](https://www.clickcease.com)
- [CHEQ Paradome — cheq.ai](https://cheq.ai)
- [Fraudlogix — fraudlogix.com](https://www.fraudlogix.com)
- [Rockerbox Attribution — rockerbox.com](https://www.rockerbox.com)
- [Segment CDP — segment.com](https://segment.com)
- [Retargeting.biz — retargeting.biz](https://retargeting.biz)
- [Advcake — advcake.ru](https://www.advcake.ru)
- [Leadgid — leadgid.ru](https://leadgid.ru)
- [ePN — epn.bz](https://epn.bz)
- [M1-Shop — m1-shop.ru](https://m1-shop.ru)
- [Global Affiliate Marketing Statistics 2026 — Influencer Marketing Hub](https://influencermarketinghub.com/affiliate-marketing-statistics/)
- [Dynamic Retargeting ROI Benchmarks 2026 — Criteo Insights](https://www.criteo.com/insights/)
- [VK Реклама — ads.vk.com](https://ads.vk.com)
- [MyTarget — target.my.com](https://target.my.com)
- [CPA-рынок России 2026 — Adindex](https://adindex.ru)
