# Таргетированная Реклама (соцсети) — Tools & Platforms Landscape (Wave 01)

> Category: `05-social-targeting` | CSV group: 🎯 ТАРГЕТИРОВАННАЯ РЕКЛАМА (соцсети)

**Date:** April 2026
**Primary market:** Russia + СНГ | **Secondary market:** Global (EU/US/LATAM)

---

## Overview

Рынок таргетированной рекламы в соцсетях разделён на два принципиально разных операционных контура. **Глобальный контур** возглавляет Meta (Facebook/Instagram/Threads): рекламный инвентарь размером $130+ млрд в год, экосистема из 3+ млрд пользователей, наиболее зрелый алгоритм ML-оптимизации ставок и лучшие в индустрии инструменты для работы с Lookalike и Custom Audiences. LinkedIn занимает монопольную позицию в B2B: единственная платформа с таргетингом по должности, компании, отрасли и уровню стажа одновременно — стоимость клика выше в 5–10 раз, но качество лида несопоставимо. На третьем месте — TikTok Ads, Pinterest Ads, Snapchat Ads, быстро набирающие объём в D2C-сегменте.

**Российский контур** с марта 2022 года функционирует полностью автономно: Meta признана нежелательной организацией, Facebook/Instagram официально заблокированы на территории РФ. ВКонтакте консолидировала рекламные продукты под брендом «ВКонтакте Реклама» и поглотила myTarget (ОК, Mail.ru) — теперь это единая платформа с охватом 90+ млн пользователей внутри РФ. Telegram Ads — второй по значимости инструмент: 80–90 млн русскоязычных пользователей, минимальный бюджет для прямого входа снижен с €2 млн до €1,5 млн (через реселлеров — от €500). Парсеры аудиторий (TargetHunter, Pepper Ninja, Cerebro) — уникальный класс инструментов без аналогов на Западе: они позволяют собирать аудитории ВКонтакте по подписчикам конкурентов, активностям, пересечениям групп, покупательскому поведению.

Главный разделитель успешных кампаний на всех рынках — **качество аудитории**, а не только бюджет или креатив. Инструменты для построения аудиторий (парсеры, enrichment-сервисы, Lookalike-генераторы) обеспечивают бо́льший прирост ROAS, чем переход на следующий уровень ставок. В 2026 году тренд однозначен: AI-автоматизация на уровне ставок (Revealbot, Madgicx, Trapica) освобождает медиабайера от рутины, концентрируя внимание на стратегии аудиторий и качестве креатива.

---

## Subdirection 1 — Meta Ads (≥12 tools)

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 1 | **Meta Ads Manager** | Meta Ads | Global (кроме РФ) | Бесплатно (платите только рекламный бюджет) (2026) | Mature | Нативная платформа Meta: кампании, адсеты, объявления, Advantage+ Shopping, автоматический Placement |
| 2 | **Meta Business Suite** | Meta Ads | Global (кроме РФ) | Бесплатно (2026) | Mature | Единый хаб для управления страницами FB/IG, публикациями, сообщениями и рекламой |
| 3 | **Revealbot** | Meta Ads | Global | $199/mo (2026) | Mature | Automated rules engine для Meta/Google/TikTok Ads: условные правила, alerts, bulk editing |
| 4 | **Madgicx** | Meta Ads | Global | от $49/mo; AI Marketer $199/mo (2026) | Mature | AI-оптимизатор Meta Ads с Creative Insights, автобиддингом и Budget Optimizer |
| 5 | **AdEspresso (Hootsuite)** | Meta Ads | Global | входит в Hootsuite Professional $99/mo (2026) | Mature | A/B-тестирование Meta/Instagram/Google объявлений, multivariate split-test |
| 6 | **Smartly.io** | Meta Ads, Creative | Global | Custom enterprise; ~$2,000+/mo (2026) | Mature | Enterprise-автоматизация Meta/TikTok/Pinterest/Snap: dynamic creative, automated budget mgmt |
| 7 | **AdParlor** | Meta Ads | Global | Custom (managed service) (2026) | Mature | Managed Meta/TikTok Ads с AI-оптимизацией: полный цикл от стратегии до отчётности |
| 8 | **Trapica** | Meta Ads | Global | Custom; от ~$500/mo (2026) | Growing | AI audience discovery: автоматически находит новые аудитории Meta через ML-эксперименты |
| 9 | **AdLeaks** | Meta Ads | Global | $97/mo (2026) | Niche | Сообщество + инструменты для арбитражников: spy-аналитика Meta объявлений, лучшие практики |
| 10 | **Connectio** | Meta Ads | Global | $37–97/mo (2026) | Niche | Facebook Ads automation toolkit: target finder, audience insights, retargeting tools |
| 11 | **Skai (ex-Kenshoo)** | Meta Ads | Global | Custom enterprise (2026) | Mature | Omnichannel paid media platform: Meta + Search + Retail Media; AI bidding и attribution |
| 12 | **AdScale** | Meta Ads | Global (e-com) | от $149/mo (2026) | Growing | AI-биддинг для Meta/Google с фокусом на e-commerce: автобюджет, cross-channel оптимизация |
| 13 | **Zalster** | Meta Ads | Global | Custom (2026) | Niche | Meta Ads automation: automated A/B tests, budget rules, performance triggers |
| 14 | **Quartile** | Meta Ads | Global (Amazon+Meta) | Custom (2026) | Growing | Cross-channel AI bidding с акцентом на Amazon DSP + Meta; retail media focus |

**Заметка:** Facebook и Instagram заблокированы в РФ с марта 2022 года. Использование Meta Ads из России возможно только через VPN/прокси — несёт правовые и репутационные риски. Большинство перечисленных инструментов не имеют русскоязычной поддержки и рублёвого биллинга.

---

## Subdirection 2 — Meta — аудитории (≥6 tools)

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 15 | **Meta Custom Audiences** | Meta — аудитории | Global (кроме РФ) | Бесплатно (в составе Meta Ads Manager) (2026) | Mature | Загрузка собственных данных (email, телефоны, IDFA/GAID) и создание аудиторий на основе пикселя |
| 16 | **Meta Lookalike Audiences** | Meta — аудитории | Global (кроме РФ) | Бесплатно (в составе Meta Ads Manager) (2026) | Mature | ML-генерация похожих аудиторий на базе seed-списка; 1%–10% от населения страны |
| 17 | **Audience Studio (Salesforce)** | Meta — аудитории | Global | Входит в Salesforce Marketing Cloud (custom) (2026) | Mature | DMP/CDP: сегментация 1st-party данных + синхронизация с Meta Audience API |
| 18 | **LiveRamp** | Meta — аудитории | Global | Custom enterprise; ~$50K+/yr (2026) | Mature | Identity resolution + audience distribution: синхронизация данных в Meta, TikTok, LiveRamp Clean Room |
| 19 | **Stirista** | Meta — аудитории | US/Global | Custom (2026) | Niche | B2B-ориентированное data onboarding: загрузка B2B-аудиторий в Meta Custom Audiences |
| 20 | **Clearbit / Breeze (HubSpot)** | Meta — аудитории | Global | Custom (входит в HubSpot Marketing Hub) (2026) | Mature | Обогащение контактов + автосинхронизация HubSpot-аудиторий в Meta |
| 21 | **Segment (Twilio)** | Meta — аудитории | Global | Developer от $120/mo; Business custom (2026) | Mature | CDP: реалтайм-аудитории из 1st-party событий с пушем в Meta Conversions API |
| 22 | **AdRoll** | Meta — аудитории, Retargeting | Global | Стартует от $0 (комиссия от рекламного бюджета); Pro $36/mo (2026) | Mature | Кросс-канальный ретаргетинг + синхронизация аудиторий: Meta, display, email в одном пайплайне |

---

## Subdirection 3 — LinkedIn Ads (≥12 tools; включая LinkedIn-outreach инструменты, питающие аудитории)

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 23 | **LinkedIn Campaign Manager** | LinkedIn Ads | Global | Бесплатно (минимум $10/день бюджета) (2026) | Mature | Нативная B2B-платформа LinkedIn Ads: Sponsored Content, Message Ads, Lead Gen Forms, Matched Audiences |
| 24 | **LinkedIn Sales Navigator** | LinkedIn Ads | Global | $99/mo Core; $179/mo Advanced; $369/mo Advanced Plus (2026) | Mature | B2B-проспектинг: расширенные фильтры по должности/компании/активностям + TeamLink |
| 25 | **LinkedIn Recruiter** | LinkedIn Ads | Global | ~$825+/mo (2026) | Mature | Поиск кандидатов + InMail-реклама; может использоваться для B2B-outreach в talent-intensive нишах |
| 26 | **Phantombuster** | LinkedIn Ads | Global | $56/mo Starter; $128/mo Pro (2026) | Mature | No-code LinkedIn automation: scraping профилей/участников групп/лайкеров + экспорт для Custom Audiences |
| 27 | **Expandi** | LinkedIn Ads | Global | $99/mo/аккаунт (2026) | Mature | Cloud-based LinkedIn автоматизация: smart sequences (connection → message → follow-up) для прогрева до рекламы |
| 28 | **Linked Helper 2** | LinkedIn Ads | Global | $15/mo Personal; $45/mo Pro (2026) | Mature | Desktop LinkedIn автоматизатор: mass connect, message campaigns, CRM sync; более мощный, чем Phantombuster |
| 29 | **Dux-Soup** | LinkedIn Ads | Global | $14.99/mo Starter; $55/mo Pro (2026) | Mature | Chrome extension для LinkedIn prospectin: автовизит профилей, скачивание данных, drip-сообщения |
| 30 | **Waalaxy** | LinkedIn Ads | Global (EU-focus) | Freemium; €112/mo Business (2026) | Mature | LinkedIn + email sequences с европейским фокусом; простая UX для не-технарей |
| 31 | **We-Connect** | LinkedIn Ads | Global | $49/mo Starter (2026) | Growing | Облачная LinkedIn автоматизация: персонализированные кампании, A/B тесты сообщений, analytics dashboard |
| 32 | **Zopto** | LinkedIn Ads | Global | $195/mo; Agency от $895/mo (2026) | Growing | Cloud LinkedIn outreach с AI ICP-based targeting; интеграция с HubSpot/Salesforce |
| 33 | **LaGrowthMachine (LGM)** | LinkedIn Ads | Global | €60/mo Basic; Pro/Ultimate выше (2026) | Mature | Мультиканальные последовательности: LinkedIn + email + X/Twitter; 3x reply rate vs email-only |
| 34 | **Meet Alfred** | LinkedIn Ads | Global | $59/mo Personal; $99/mo Business (2026) | Growing | All-in-one LinkedIn + email + Twitter автоматизация; built-in CRM, team collaboration |
| 35 | **Closely** | LinkedIn Ads | Global | $49/mo (2026) | Growing | LinkedIn automation + встроенный email finder: visit/connect/message sequences + данные для Matched Audiences |
| 36 | **Octopus CRM** | LinkedIn Ads | Global | $9.99/mo Starter; $24.99/mo Pro (2026) | Niche | LinkedIn маркетинг-воронка: автоконнект → сообщение → endorsement + аналитика конверсий |

**B2B-контекст:** LinkedIn Ads — стандарт де-факто для B2B-таргетинга с CAC от $100–300 (Content) до $500+ (InMail). LinkedIn-outreach инструменты (Phantombuster, Expandi, LGM) используются для прогрева аудиторий перед запуском Matched Audiences — это снижает CPL в Sponsored Content на 30–60%.

---

## Subdirection 4 — VK Реклама (≥12 tools; парсеры + VK Ads + myTarget merger context)

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 37 | **ВКонтакте Реклама (VK Ads)** | VK Реклама | РФ/СНГ | Бесплатно (минимальный депозит ₽500) (2026) | Mature | Единая платформа VK Group: FB/IG-аналог для РФ; охват ВКонтакте + ОК + Mail.ru, ML-автоставки |
| 38 | **myTarget (объединён с VK Ads)** | VK Реклама | РФ/СНГ | Полностью слит в VK Ads (2026) | Legacy/Merged | Исторически отдельная платформа; в 2024–2025 окончательно интегрирована в VK Ads; отдельный кабинет поддерживается для legacy-клиентов |
| 39 | **TargetHunter** | VK Реклама | РФ/СНГ | ₽499/mo Base; ₽1,499/mo Pro; ₽4,999/mo Boss (2026) | Mature | Крупнейший парсер ВКонтакте: 100+ инструментов сбора аудиторий по подписчикам, активностям, пересечениям |
| 40 | **Pepper Ninja** | VK Реклама | РФ/СНГ | ₽299–1,499/mo (2026) | Mature | Парсер ВКонтакте с акцентом на скорость и удобство: поиск целевой аудитории по группам, гео, интересам |
| 41 | **Cerebro Target** | VK Реклама | РФ/СНГ | от ₽800/mo (2026) | Mature | Ветеран ВК-парсинга: анализ аудиторий конкурентов, пересечения групп, репостеры/лайкеры |
| 42 | **Hunter ЦА** | VK Реклама | РФ/СНГ | от ₽350/mo (2026) | Growing | Парсер ВКонтакте: поиск по интересам, геотаргетинг, быстрый экспорт для VK Ads Custom Audiences |
| 43 | **Allsocial** | VK Реклама | РФ/СНГ | от ₽1,500/mo (2026) | Growing | Мониторинг ВКонтакте + аналитика сообществ: рост аудиторий, рекламные размещения, спай на конкурентов |
| 44 | **eLama** | VK Реклама | РФ/СНГ | Бесплатно (комиссия 0–5% от бюджета); расширенный функционал от ₽3,000/mo (2026) | Mature | Агрегатор рекламных кабинетов (VK, Google, Яндекс, myTarget): единый биллинг, автоправила, reporting |
| 45 | **Segmento (Сбер)** | VK Реклама | РФ | Custom (enterprise) (2026) | Mature | DSP/DMP Сбербанка: оффлайн-данные Сбера + онлайн-аудитории ВК/ОК/myTarget; B2C-сегментация |
| 46 | **Getuniq** | VK Реклама | РФ/СНГ | Бесплатно (кэшбэк сервис; 1–5% комиссия) (2026) | Niche | Агрегатор рекламных бюджетов: пополнение VK/Яндекс/Google через единый кошелёк с кэшбэком |
| 47 | **Aori** | VK Реклама | РФ/СНГ | Freemium; платные функции от ₽1,000/mo (2026) | Niche | Автоматизация ВКонтакте и Яндекс рекламы: шаблоны кампаний, автоправила по CPA/CTR/CPM |
| 48 | **Promopult (VK модуль)** | VK Реклама | РФ/СНГ | от ₽1,000/mo (2026) | Growing | Автоматизированное управление ВКонтакте рекламой: AI-подбор ставок, быстрое масштабирование |
| 49 | **VK Mini Apps Ads** | VK Реклама | РФ | По модели VK Ads (2026) | Growing | Реклама внутри VK Mini Apps: таргетинг пользователей мини-приложений ВКонтакте |

**Контекст слияния myTarget + VK Ads:** Объединение было анонсировано в 2023 году и финализировано к 2025 году. Рекламодатели, работавшие через myTarget (ОК, Mail.ru), были переведены в единый кабинет VK Ads. Охват объединённой платформы — 90+ млн пользователей в РФ. Парсеры (TargetHunter, Cerebro, Pepper Ninja) работают только с ВКонтакте; данные из ОК в Custom Audiences загружаются напрямую через VK Ads.

---

## Subdirection 5 — Telegram Ads (≥8 tools; включая каталоги Tgstat, Telemetr, AdGram)

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 50 | **Telegram Ads Manager** | Telegram Ads | Global/РФ | Прямой вход: €1,5 млн бюджет (2026); через реселлеров — от €500 | Growing | Официальная платформа Telegram: спонсорские сообщения в каналах 1000+ подписчиков; CPM-модель |
| 51 | **Telemetr** | Telegram Ads | РФ/СНГ | Freemium; Pro от ₽1,990/mo (2026) | Mature | Аналитика Telegram-каналов: охваты, вовлечённость, история рекламных размещений; каталог для подбора площадок |
| 52 | **Tgstat** | Telegram Ads | Global/РФ | Бесплатно базово; PRO от ₽490/mo (2026) | Mature | Крупнейший каталог Telegram-каналов: поиск по тематике/гео/подписчикам, статистика каналов |
| 53 | **Combot** | Telegram Ads | Global/РФ | Freemium; Pro от $15/mo (2026) | Mature | Аналитика и модерация Telegram-групп/каналов: метрики активности, антиспам, статистика для рекламодателей |
| 54 | **Socialjet** | Telegram Ads | РФ/СНГ | CPM-модель; вход от ₽5,000 бюджета (2026) | Growing | Рекламная сеть Telegram-каналов: маркетплейс размещений, автоматическое управление кампаниями |
| 55 | **AdGram** | Telegram Ads | РФ/СНГ | CPM от ₽100/1000 показов; минимум ₽3,000 (2026) | Growing | Нативная рекламная сеть в Telegram Mini Apps и ботах: таргетинг по интересам и гео |
| 56 | **TelegramBotFather + Реклама через ботов** | Telegram Ads | Global/РФ | Переменная (зависит от договорённостей с владельцами ботов) (2026) | Niche | Органическое/нативное размещение в Telegram-ботах: custom B2B-outreach через чат-боты |
| 57 | **Elama (Telegram модуль)** | Telegram Ads | РФ/СНГ | Входит в eLama; от ₽3,000/mo (2026) | Growing | Управление Telegram Ads через единый eLama кабинет: единый биллинг с VK/Яндекс |
| 58 | **TGStat Advertising Catalog** | Telegram Ads | Global/РФ | Бесплатный каталог; реклама через direct с владельцами (2026) | Mature | Маркетплейс прямых размещений в Telegram: поиск каналов по нише + прямые договорённости |
| 59 | **Telega.in** | Telegram Ads | РФ/СНГ | от ₽500 за размещение (2026) | Growing | Биржа Telegram-рекламы: подбор каналов по нише, бюджету, CPM; автоматизация закупки постов |

---

## Cross-Platform Creative & Testing

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 60 | **Madgicx Creative Insights** | Meta Ads, Creative | Global | Входит в Madgicx (от $49/mo) (2026) | Growing | AI-анализ эффективности креативов Meta: автоматическое A/B-тестирование, Creative Scoring, автопауза убыточных объявлений |
| 61 | **AdCreative.ai** | Creative | Global | $21/mo Starter; $141/mo Professional (2026) | Growing | AI-генератор рекламных баннеров и текстов: 200+ шаблонов, A/B тесты, интеграция с Meta/Google Ads |
| 62 | **Pencil** | Creative | Global | от $119/mo (2026) | Growing | AI-предсказание и генерация видеокреативов для performance-рекламы: ранжирование по прогнозному CTR |
| 63 | **Creatopy** | Creative | Global | $45/mo Pro; $99/mo Scale (2026) | Growing | Онлайн-дизайн + автоматизация production рекламных баннеров: brand kit, animated ads, HTML5 export |
| 64 | **Smartly.io Creative** | Creative, Meta Ads | Global | Custom enterprise (2026) | Mature | Dynamic Creative Optimization (DCO): автосборка тысяч вариантов баннеров из шаблонов + feed-данных |
| 65 | **VidMob** | Creative | Global | Custom enterprise (2026) | Mature | AI creative intelligence: анализ видеоконтента и предсказание performance до запуска кампании |
| 66 | **Shakr** | Creative | Global | Custom; от ~$500/mo (2026) | Niche | Видеопроизводство в масштабе для e-commerce: автосборка product-видео из каталога + localization |

---

## Mobile Attribution (социальная реклама + мобайл)

| # | Name | Subdirection(s) | Geo | Pricing (2026) | Maturity | One-line capability |
|---|------|-----------------|-----|----------------|----------|---------------------|
| 67 | **AppsFlyer** | Meta Ads, Mobile | Global | Freemium (до 12K конверсий/mo); Growth/Enterprise custom (2026) | Mature | Лидер мобильной атрибуции: SKAdNetwork поддержка, Deep Linking, Audience Builder для Meta/TikTok |
| 68 | **Adjust** | Meta Ads, Mobile | Global | Freemium (до 3K конверсий/mo); Enterprise custom (2026) | Mature | Mobile attribution + fraud protection: интеграция с Meta CAPI, Audience Segmentation API |
| 69 | **Branch** | Meta Ads, Mobile | Global | Freemium до $250/mo; Essentials $150/mo (2026) | Mature | Deep linking + mobile attribution: кросс-платформенные воронки с отслеживанием install → purchase |
| 70 | **Kochava** | Meta Ads, Mobile | Global | Freemium; Enterprise custom (2026) | Mature | Independent mobile attribution: unified audience platform, free-forever plan для стартапов |
| 71 | **Bidease** | Mobile, Meta Ads | Global | Custom (performance-based) (2026) | Growing | Programmatic DSP для мобильного user acquisition в социальных сетях и мобильных приложениях |

---

## 🇷🇺 Russian-Market Deep Picks

### Приоритетный инструментарий для работы на рынке РФ/СНГ

**ВКонтакте Реклама — основная платформа:**
- **VK Ads (ВКонтакте Реклама)** — единственная mass-reach платформа в РФ после блокировки Meta. Охват 90+ млн пользователей. Поддерживает кабинеты малого, среднего и крупного бизнеса с ML-автоставками (аналог Meta Advantage+). Рублёвый биллинг, НДС-документы, полная поддержка на русском.
- **myTarget → VK Ads:** аудитории ОК и Mail.ru теперь полностью доступны внутри кабинета VK Ads. Отдельный кабинет myTarget сохраняется как legacy, новые проекты рекомендуется открывать сразу в VK Ads.

**Парсеры аудиторий (уникальный класс инструментов, аналогов нет на Западе):**
- **TargetHunter** — лидер рынка, 100+ инструментов, лучшая документация и обучающие материалы. Для профессионалов.
- **Pepper Ninja** — фокус на UX и скорость, удобнее для новичков; быстрый сбор аудиторий по конкурентам.
- **Cerebro Target** — исторически первый ВК-парсер; всё ещё актуален для глубокого анализа пересечений аудиторий.
- **Hunter ЦА** — бюджетная альтернатива, хорошо работает для геотаргетинга и нишевых групп.

**Биллинг и агрегация:**
- **eLama** — для агентств, ведущих несколько клиентов: единый биллинг VK + Яндекс + Telegram, автоправила, UTM-генерация.
- **Getuniq** — кэшбэк-сервис для пополнения рекламных кабинетов; позволяет экономить 2–5% от бюджета.

**Telegram Ads:**
- **Telemetr** + **Tgstat** — необходимы для аналитики Telegram-каналов перед закупкой рекламы: проверка накруток, оценка реального охвата, история рекламных размещений.
- **Socialjet** и **Telega.in** — для массовой закупки рекламы в Telegram-каналах без прямых переговоров с каждым владельцем.

**Ограничения Meta в РФ:**
- Facebook и Instagram признаны нежелательными организациями (март 2022); за использование грозит административная и потенциально уголовная ответственность для публичных фигур и компаний.
- LinkedIn заблокирован Роскомнадзором с 2016 года (закон 152-ФЗ, требование локализации данных).
- Технически работа через VPN возможна, но несёт правовые и репутационные риски. Рекомендуется только для компаний, не имеющих российской юрисдикции.

---

## 🌍 Global-Market Deep Picks

### Tier 1 — Core Stack (глобальный B2C/B2B)

**Meta Ads (основа глобального таргетинга):**
- **Meta Ads Manager** — нативная платформа, бесплатна. Advantage+ Shopping и Advantage+ Audiences (2026) автоматически оптимизируют размещение и аудитории с ML. Стандарт для e-commerce и B2C lead gen.
- **Revealbot** — лучший автоматизатор правил для Meta/Google/TikTok: если CTR < X → пауза, если ROAS > Y → увеличить бюджет. Незаменим для масштабирования.
- **Madgicx** — AI-аудит аудиторий и креативов: "One-Click Boost" для масштабирования лучших объявлений, Creative Insights для выявления усталости аудитории.

**LinkedIn (B2B must-have):**
- **LinkedIn Campaign Manager** — единственный способ таргетироваться по Job Title + Company Size + Industry одновременно. Lead Gen Forms дают CR выше лендингов на 20–40%.
- **Sales Navigator** — проспектинг для ABM-кампаний: списки из Sales Nav → LinkedIn Matched Audiences → Account-Based реклама.

**Enterprise автоматизация:**
- **Smartly.io** — для брендов с бюджетами $100K+/mo: Dynamic Creative Optimization (DCO) на Meta + TikTok + Pinterest + Snap с единой дашбордой.

**Attribution (обязательно для mobile/app):**
- **AppsFlyer** — стандарт для мобильных приложений: iOS SKAdNetwork + Android атрибуция, Deep Linking, Audience Builder.

---

## Appendix: Landscape Stats

- **Total tools documented:** 71
- **🇷🇺 Russian-market (primary/native):** 18 (VK Ads, myTarget legacy, TargetHunter, Pepper Ninja, Cerebro Target, Hunter ЦА, Allsocial, Segmento, Getuniq, Aori, Promopult, eLama, Socialjet, AdGram, Telemetr, Tgstat, Combot, Telega.in)
- **🌍 Global-market (primary):** 35
- **Multi-geo (RF + Global):** 18

**По функциональным классам:**
- Рекламные платформы (нативные): 5 (Meta Ads Manager, LinkedIn Campaign Manager, VK Ads, myTarget legacy, Telegram Ads Manager)
- Audience-building & парсеры: 12
- Bidding-автоматизация / оптимизация: 9
- LinkedIn outreach (питают аудитории): 9
- Telegram-аналитика и каталоги: 6
- Creative generation & testing: 7
- Mobile attribution: 5
- Агрегаторы & биллинг: 4
- Managed services: 2
- Spy-инструменты & community: 2

---

## Sources

- [Meta Ads Manager — официальная документация](https://www.facebook.com/business/ads)
- [LinkedIn Campaign Manager Guide 2026](https://business.linkedin.com/marketing-solutions)
- [VK Ads Help Center](https://ads.vk.com/help)
- [TargetHunter — официальный сайт](https://targethunter.ru/)
- [Pepper Ninja — официальный сайт](https://pepper.ninja/)
- [Cerebro Target](https://cerebroapp.ru/)
- [eLama — официальный сайт](https://elama.ru/)
- [Tgstat — Telegram каталог](https://tgstat.ru/)
- [Telemetr — аналитика Telegram](https://telemetr.io/)
- [Revealbot Pricing 2026](https://revealbot.com/pricing)
- [Madgicx Pricing 2026](https://madgicx.com/pricing)
- [Smartly.io Platform Overview](https://www.smartly.io/)
- [LinkedIn Sales Navigator Plans 2026](https://business.linkedin.com/sales-solutions/sales-navigator)
- [Phantombuster Pricing 2026](https://phantombuster.com/pricing)
- [Expandi.io Overview](https://expandi.io/)
- [Waalaxy Pricing 2026](https://waalaxy.com/pricing)
- [AdCreative.ai Pricing](https://www.adcreative.ai/pricing)
- [AppsFlyer — Mobile Attribution Platform](https://www.appsflyer.com/)
- [Adjust MMP Overview 2026](https://www.adjust.com/)
- [Branch Pricing 2026](https://www.branch.io/pricing/)
- [Kochava Free App Analytics](https://www.kochava.com/free-app-analytics/)
- [AdRoll Pricing 2026](https://www.adroll.com/pricing)
- [Socialjet — Telegram Ad Network](https://socialjet.pro/)
- [AdGram — Telegram Ads](https://adgram.ai/)
- [Telega.in — Telegram Marketplace](https://telega.in/)
- [myTarget + VK Ads merger — VK Group announcement 2024](https://vk.company/)
- [Segmento DSP — Сбер](https://segmento.ru/)
- [Creatopy Pricing 2026](https://www.creatopy.com/pricing/)
- [VidMob AI Creative Intelligence](https://www.vidmob.com/)
- [Shakr — Video at Scale](https://www.shakr.com/)
- [Skai (ex-Kenshoo) — Omnichannel Platform](https://skai.io/)
- [LiveRamp Identity Resolution](https://liveramp.com/)
- [Bidease — Mobile DSP](https://bidease.com/)
- [Getuniq — рекламный агрегатор](https://getuniq.me/)
- [Zapier / LaGrowthMachine 2026](https://lagrowthmachine.com/)
