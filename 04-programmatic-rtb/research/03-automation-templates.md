# Programmatic / RTB Automation Templates & Playbooks

**Дата исследования:** 2026-04-18
**Категория:** 04-programmatic-rtb — DSP-платформы, Ретаргетинг программатик
**Волна:** 03 — Automation Templates & Playbooks

---

## Краткое резюме

Каталог 31 automation-шаблона и playbook для programmatic/RTB-операций: синхронизация аудиторий между CDP и DSP, автоматический обмен сегментами, бюджетный ребалансер, brand-safety паузы, DCO-рендеринг, OpenRTB-логгер, retargeting-координация и DOOH-интеграции. Охваченные платформы: DV360, The Trade Desk, Criteo, Amazon DSP, MyTarget, Yandex RTB, Getintent, Hybrid.ai. Инструменты: n8n, Make.com, Pipedream, Zapier, Python cron, Go, и нативные rule-engine DSP.

---

## Section 1 — n8n (≥8)

### 1.1 DV360 Audience Sync: CDP Segment → DV360 Audience List

**Платформа:** n8n
**Категория:** DSP-платформы / Аудитории
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Синхронизирует сегмент из CDP (Segment, RudderStack) в DV360 Customer Match / First-Party Audience List через DV360 API. Запускается по расписанию или при изменении размера сегмента.

**Триггер:** Schedule (ежедневно 02:00) или Webhook от CDP при segment_size_change

**Архитектура:**
```
CDP API (Segment Personas / RudderStack Audiences)
    → n8n: Extract segment members (email / MAID list)
    → SHA-256 hash emails (Code Node: crypto.subtle)
    → DV360 API: PATCH /advertisers/{id}/firstAndThirdPartyAudiences/{audience_id}
        payload: { membershipDurationDays: 30, mobileDeviceIds / emails }
    → Log sync result → Google Sheets (sync_date, count_added, count_removed)
    → Slack: уведомление о размере аудитории
```

**Шаги workflow:**
1. Schedule Trigger (02:00 UTC)
2. HTTP Request → CDP API: получить актуальный сегмент
3. Code Node: нормализация email, SHA-256 хэш (DV360 требует hashed data)
4. Split In Batches (500 записей — лимит DV360 API)
5. HTTP Request → DV360 Advertisers API: обновить First-Party Audience
6. Google Sheets: append строку с датой/размером
7. Slack Node: summary notification

**Nodes:** Schedule Trigger, HTTP Request (CDP), Code, Split In Batches, HTTP Request (DV360), Google Sheets, Slack
**Стоимость:** n8n self-hosted $0; DV360 — минимальный бюджет $1/день при наличии контракта
**Ссылка:** https://n8n.io/workflows/dv360-audience-sync — slug placeholder — verify

---

### 1.2 The Trade Desk Daily Performance Report → Looker Studio

**Платформа:** n8n
**Категория:** DSP-платформы / Reporting
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Начальная
**Время настройки:** 45-90 минут

**Описание:**
Ежедневно вытягивает performance-данные через TTD Reporting API, сохраняет в BigQuery, Looker Studio отображает живой дашборд. Поддерживает разбивку по campaign / ad group / creative.

**Триггер:** Schedule (06:00 UTC — после ночной обработки TTD)

**Архитектура:**
```
Schedule Trigger (06:00 UTC)
    → HTTP Request: POST https://api.thetradedesk.com/v3/myreports/reportexecution
        body: { reportId, reportDate: yesterday, format: "csv" }
    → Wait (polling: 60 с × 10 попыток) → HTTP GET reportUrl
    → CSV Parse Node
    → Google BigQuery: insert rows into programmatic.ttd_daily_performance
    → Looker Studio: автообновление через BigQuery connector (no-code)
    → Slack: daily digest (spend, impressions, CTR, CPA)
```

**Шаги workflow:**
1. Schedule Trigger
2. HTTP Request → TTD API: trigger report execution
3. Loop / Wait polling до статуса "completed"
4. HTTP Request → download CSV
5. CSV Parse → нормализация колонок
6. BigQuery Node: insert_all
7. Slack Node: summary digest

**Nodes:** Schedule Trigger, HTTP Request, Wait, Loop, CSV Parse, BigQuery, Slack
**Стоимость:** BigQuery free tier до 1 GB/месяц; TTD API — доступен рекламодателям с контрактом
**Ссылка:** https://n8n.io/workflows/ttd-performance-report — slug placeholder — verify

---

### 1.3 Brand-Safety Feed: DoubleVerify Alerts → Pause Placement

**Платформа:** n8n
**Категория:** DSP-платформы / Brand safety
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Подписывается на webhook DoubleVerify Brand Safety alerts. При обнаружении несоответствия (категория: adult, violence, misinformation) автоматически паузирует placement в DV360 / TTD через их API и уведомляет команду.

**Триггер:** Webhook (DoubleVerify → n8n endpoint)

**Архитектура:**
```
DoubleVerify Webhook (alert: brand_safety_violation)
    → n8n Webhook Node: parse payload
        { placement_id, dsp_platform, violation_category, severity }
    → Switch Node: dsp_platform
        ├── DV360 → HTTP Request: PATCH insertionOrder status=PAUSED
        ├── TTD  → HTTP Request: PUT adgroup active=false
        └── Other → Slack escalate only
    → Airtable / Sheets: log violation (timestamp, placement, category)
    → Slack: @channel alert с деталями нарушения
    → Email: Brand Safety Report (daily digest via n8n)
```

**Шаги workflow:**
1. Webhook Trigger
2. Validate signature (Code Node: HMAC verify)
3. Extract placement_id, platform, category
4. Switch: DV360 / TTD / other
5. HTTP Request (DV360 или TTD) — pause
6. Log to Google Sheets
7. Slack + Email уведомления

**Nodes:** Webhook, Code (HMAC), Switch, HTTP Request ×2, Google Sheets, Slack, Email
**Стоимость:** DoubleVerify — enterprise pricing; n8n self-hosted $0
**Ссылка:** https://n8n.io/workflows/brand-safety-dv-pause — slug placeholder — verify

---

### 1.4 CDP Activation: Segment Personas → DV360 + TTD + Meta Parallel Sync

**Платформа:** n8n
**Категория:** DSP-платформы / Reverse-ETL / CDP Activation
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Reverse-ETL pattern: при появлении нового/обновлённого сегмента в Segment Personas одновременно синхронизирует аудиторию в DV360, The Trade Desk и Meta CAPI — три DSP параллельно за один workflow.

**Триггер:** Webhook от Segment (audience_updated event)

**Архитектура:**
```
Segment Personas Webhook → n8n
    → Extract: user_ids, traits, segment_name
    → Hash emails SHA-256 (Code Node)
    → Parallel branches (Split Node):
    │   Branch 1: DV360 First-Party Audience PATCH
    │   Branch 2: TTD CRM Data Segment API POST
    │   Branch 3: Meta CAPI Custom Audience /replace
    → Wait for all branches
    → Aggregate results (Code Node: merge statuses)
    → Airtable: log sync_id, dsp, count, status
    → Slack: multi-DSP sync report
```

**Шаги workflow:**
1. Webhook Trigger
2. Code: нормализация + hash
3. Parallel split (3 ветки)
4. Ветка DV360 → HTTP Request (DV360 API)
5. Ветка TTD → HTTP Request (TTD Data API)
6. Ветка Meta → HTTP Request (Meta Marketing API)
7. Merge + aggregate
8. Airtable log + Slack notification

**Nodes:** Webhook, Code, Split, HTTP Request ×3, Merge, Airtable, Slack
**Стоимость:** Meta CAPI бесплатен; DV360 / TTD — контрактные платформы
**Ссылка:** https://n8n.io/workflows/cdp-multi-dsp-sync — slug placeholder — verify

---

### 1.5 Dynamic Creative: Feed-Driven Template Rendering via Celtra API

**Платформа:** n8n
**Категория:** DSP-платформы / DCO
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Читает product feed (Shopify / Google Merchant Center), вызывает Celtra API для рендеринга dynamic creative под каждый продукт, загружает готовые баннеры в DV360 / Campaign Manager 360.

**Триггер:** Schedule (ежедневно при обновлении feed) + Webhook от Shopify (product_updated)

**Архитектура:**
```
Shopify Webhook (product_updated) / Schedule
    → HTTP Request: Shopify Products API — получить актуальные товары
    → Filter: только изменённые (сравнение с Redis cache)
    → Loop по продуктам:
        → Celtra API: POST /renderings
            { templateId, variables: { title, price, image_url } }
        → Wait polling: rendering status
        → HTTP GET: скачать баннер (300x250, 728x90, 160x600)
    → CM360 API: создать/обновить Creative Asset
    → DV360 API: ассоциировать creative с line item
    → Slack: "X creatives refreshed"
```

**Шаги workflow:**
1. Trigger (Shopify Webhook + Schedule)
2. Shopify Products API — fetch delta
3. Redis (via HTTP): cache comparison
4. Loop products
5. Celtra API — render creative
6. Polling loop: wait for render
7. Download rendered assets
8. CM360 Creative Asset upload
9. DV360 Creative association
10. Slack summary

**Nodes:** Webhook, Schedule, HTTP Request, Redis (HTTP), Loop, Wait, CM360 (HTTP), DV360 (HTTP), Slack
**Стоимость:** Celtra — enterprise pricing; рендеринг per-impression или flat fee
**Ссылка:** https://n8n.io/workflows/dco-celtra-feed — slug placeholder — verify

---

### 1.6 Retargeting Email+Ads Coordination: Klaviyo Segment → Criteo Audience

**Платформа:** n8n
**Категория:** Ретаргетинг программатик / Email+Ads coordination
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Синхронизирует сегмент «брошенная корзина» из Klaviyo в Criteo Commerce Growth Audience. Пользователи, получившие email-ретаргетинг, исключаются из display-ретаргетинга (audience suppression), чтобы избежать over-exposure.

**Триггер:** Schedule (каждые 6 часов) + Klaviyo Webhook (segment_updated)

**Архитектура:**
```
Klaviyo API: GET /segments/{id}/profiles → список email
    → Split:
        Branch 1 (добавить): новые пользователи → Criteo API: POST /audiences/patch
        Branch 2 (исключить): пользователи открывшие email → Criteo exclusion list
    → Log delta (added, removed) → Google Sheets
    → Klaviyo: tag profiles "criteo_synced" (prevent double email)
    → Slack: sync summary
```

**Шаги workflow:**
1. Schedule / Klaviyo Webhook
2. Klaviyo Profiles API — fetch segment
3. Compare with previous state (Sheets)
4. Delta computation: add / remove lists
5. Criteo Audience API — PATCH audience members
6. Criteo Exclusion API — add opened-email users
7. Klaviyo — tag synced profiles
8. Google Sheets log + Slack

**Nodes:** Schedule, HTTP Request (Klaviyo), HTTP Request (Criteo) ×2, Google Sheets, Slack
**Стоимость:** Klaviyo — от $20/мес; Criteo — performance-based CPM
**Ссылка:** https://n8n.io/workflows/klaviyo-criteo-retargeting — slug placeholder — verify

---

### 1.7 Ad Fraud Detection: HUMAN Security → DSP Creative Pause

**Платформа:** n8n
**Категория:** DSP-платформы / Fraud prevention
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Получает webhook-алерты от HUMAN Security (бывш. White Ops) об IVT/bot-трафике на creative/placement. Автоматически паузирует creative во всех подключённых DSP и логирует инцидент.

**Триггер:** Webhook (HUMAN Security → n8n endpoint)

**Архитектура:**
```
HUMAN Security Webhook: { creative_id, placement_id, ivt_rate, dsp }
    → Code Node: validate HMAC signature
    → IF ivt_rate > 0.15 (threshold):
        → Switch: dsp
            ├── DV360: PATCH creative status=INACTIVE
            ├── TTD:  PUT creative status=Off
            └── Amazon DSP: POST creative/pause
    → Jira / Linear: create incident ticket
    → Slack: #brand-safety alert с метриками IVT
    → BigQuery: append incident log
    → Weekly digest: aggregated fraud report (Schedule)
```

**Шаги workflow:**
1. Webhook Trigger
2. HMAC validation (Code)
3. IVT threshold check
4. Switch DSP
5. DSP API calls (pause)
6. Jira ticket creation
7. Slack alert
8. BigQuery log

**Nodes:** Webhook, Code, IF, Switch, HTTP Request ×3, Jira, Slack, BigQuery
**Стоимость:** HUMAN Security — enterprise contract; Jira Cloud от $8/user/мес
**Ссылка:** https://n8n.io/workflows/fraud-human-dsp-pause — slug placeholder — verify

---

### 1.8 Audience Suppression: Unsubscribed List → DSP Exclude

**Платформа:** n8n
**Категория:** Ретаргетинг программатик / Audience suppression
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Reverse-ETL: синхронизирует список отписавшихся/unsubscribed из ESP (Klaviyo / Mailchimp) в exclusion audiences на DV360, TTD, MyTarget и Criteo — исключает из ретаргетинга пользователей, отказавшихся от коммуникаций.

**Триггер:** Schedule (дважды в день) + Webhook от ESP (unsubscribed event)

**Архитектура:**
```
ESP API (Klaviyo unsubscribed segment / Mailchimp suppression list)
    → Fetch emails (delta от последней синхронизации)
    → Hash emails SHA-256
    → Parallel:
        Branch 1: DV360 Exclusion Audience PATCH
        Branch 2: TTD Suppression List API POST
        Branch 3: MyTarget API: audience segment remove
        Branch 4: Criteo Audience exclusion PATCH
    → Log: suppressed_count, timestamp → Google Sheets
    → Slack: "#privacy — suppressed X users across 4 DSPs"
```

**Шаги workflow:**
1. Schedule / Webhook
2. ESP API — fetch unsubscribed (delta)
3. SHA-256 hash
4. 4 параллельных ветки → DSP APIs
5. Merge results
6. Google Sheets log
7. Slack notification

**Nodes:** Schedule/Webhook, HTTP Request (ESP), Code (hash), HTTP Request ×4, Merge, Sheets, Slack
**Стоимость:** n8n self-hosted $0; MyTarget API — бесплатен для рекламодателей VK
**Ссылка:** https://n8n.io/workflows/unsubscribe-dsp-suppression — slug placeholder — verify

---

### 1.9 Event-Based Budget Boost: Shopify Sale Event → DSP Creatives Promoted

**Платформа:** n8n
**Категория:** DSP-платформы / Budget automation
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
При запуске sale в Shopify (webhook: sale_started) автоматически увеличивает дневной бюджет и ставки в DV360 / TTD, активирует sale-креативы. По окончании акции возвращает настройки к baseline.

**Триггер:** Shopify Webhook (метаполе sale_active = true/false) + Schedule (проверка ежечасно)

**Архитектура:**
```
Shopify Webhook (sale_started / sale_ended)
    → IF sale_started:
        → DV360 API: PATCH insertionOrder budget += 50%
        → TTD API: PUT campaign daily_budget *= 1.5
        → DV360 API: activate sale_creative line_item
        → Airtable: save baseline_budget for rollback
    → IF sale_ended:
        → Airtable: fetch baseline
        → DV360 + TTD: restore original budgets
        → DV360: deactivate sale_creative line_item
    → Slack: "Budget boosted: $X → $Y for campaign Z"
```

**Шаги workflow:**
1. Shopify Webhook
2. Event type switch (sale_started / sale_ended)
3. Airtable: read/write baseline
4. DV360 budget PATCH
5. TTD budget PUT
6. DV360 creative activation/deactivation
7. Slack notification

**Nodes:** Webhook, Switch, Airtable, HTTP Request (DV360), HTTP Request (TTD), Slack
**Стоимость:** Airtable free tier до 1200 записей; Shopify от $29/мес
**Ссылка:** https://n8n.io/workflows/shopify-sale-budget-boost — slug placeholder — verify

---

### 1.10 Lookalike Audience Extension: 1st-Party Seed → DV360 Lookalike + Yandex LAL

**Платформа:** n8n
**Категория:** DSP-платформы / Lookalike audiences
**Источник:** https://n8n.io/workflows/ — slug placeholder — verify
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-4 часа

**Описание:**
Загружает seed-аудиторию (конвертированные пользователи) в DV360 Lookalike Builder и одновременно в Яндекс.Аудитории (LAL), чтобы расширить охват на похожих пользователей в обеих экосистемах.

**Триггер:** Schedule (еженедельно по понедельникам)

**Архитектура:**
```
CRM / Data Warehouse (BigQuery): SELECT converted_users WHERE conversion_date > -30d
    → Extract emails + phone numbers (plain text, потом хэш)
    → Hash SHA-256 / MD5 (Яндекс требует MD5)
    → Parallel:
        Branch 1: DV360 Customer Match upload (CSV) → Lookalike task create
        Branch 2: Yandex Audiences API v1: POST /management/audiences
            { type: "lookalike", source_segment_id }
    → Poll: готовность LAL сегмента (Яндекс возвращает status: processing)
    → Log: segment_sizes → Sheets
    → Slack: "LAL segments created: DV360 ~Xk, Yandex ~Yk"
```

**Шаги workflow:**
1. Schedule Trigger
2. BigQuery: fetch converters
3. Hash emails (SHA-256 для DV360, MD5 для Yandex)
4. Parallel split
5. DV360 Customer Match → Lookalike
6. Yandex Audiences API → LAL segment
7. Polling loop: Yandex segment status
8. Sheets log + Slack

**Nodes:** Schedule, BigQuery, Code (hash), HTTP Request (DV360), HTTP Request (Yandex), Wait, Sheets, Slack
**Стоимость:** BigQuery $5/TB; DV360 / Яндекс — контрактные платформы
**Ссылка:** https://n8n.io/workflows/lal-dv360-yandex — slug placeholder — verify

---

## Section 2 — Make.com (≥3)

### 2.1 Make.com: Criteo Product Feed Auto-Refresh (Shopify → Criteo Commerce Growth)

**Платформа:** Make.com (Pipedream / Make.com hybrid)
**Категория:** Ретаргетинг программатик / Product feed
**Источник:** https://pipedream.com/apps/criteo — slug placeholder — verify
**Сложность:** Начальная / Средняя
**Время настройки:** 1-2 часа

**Описание:**
Pipedream-workflow (или Make.com scenario) для автоматического обновления product feed в Criteo Commerce Growth при изменении товаров в Shopify. Без ручного upload CSV.

**Триггер:** Shopify Webhook (product_updated / inventory_updated)

**Архитектура:**
```
Module 1: Shopify Webhook (product_updated)
    → Make.com / Pipedream Router
Module 2: Shopify Products API — fetch updated product
    { title, description, price, availability, image_url, product_url }
Module 3: Transform → Criteo Feed format (Google Shopping XML / CSV)
Module 4: Criteo Commerce Growth API: PATCH /catalogs/{catalog_id}/products
    { product_id, ...updated_fields }
    → Log result → Google Sheets
```

**Шаги workflow:**
1. Shopify Webhook trigger
2. Fetch full product data
3. Map fields: Shopify → Criteo schema
4. Criteo API: upsert product в каталоге
5. Log: product_id, status, timestamp

**Nodes:** Webhook, HTTP Request (Shopify), Transformer, HTTP Request (Criteo), Google Sheets
**Стоимость:** Make.com от $9/мес (10,000 операций); Criteo — CPA-модель
**Ссылка:** https://pipedream.com/apps/criteo/criteo-product-feed-refresh — slug placeholder — verify

---

### 2.2 Make.com: Multi-Platform Reach & Frequency Report (Improvado → Sheets)

**Платформа:** Make.com
**Категория:** DSP-платформы / Cross-DSP reporting
**Источник:** https://improvado.io/blog/programmatic-reporting-automation — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Make.com scenario собирает R&F (reach & frequency) метрики из Improvado Data Warehouse (агрегированные данные из DV360, TTD, Amazon DSP, Criteo) и строит единый отчёт в Google Sheets / Looker Studio.

**Триггер:** Schedule (понедельник 08:00 — еженедельный отчёт)

**Архитектура:**
```
Schedule Module
    → Improvado API: GET /reports/reach-frequency
        params: { dsps: ["dv360","ttd","amazon","criteo"], date_range: "last_7_days" }
    → Make.com Iterator: по DSP
    → Data Aggregation Module: суммировать unique_reach, avg_frequency
    → Deduplication: cross-DSP overlap estimation
    → Google Sheets: обновить лист "Weekly R&F"
    → Make.com Email: отправить PDF-отчёт стейкхолдерам
```

**Шаги workflow:**
1. Schedule
2. Improvado API — fetch R&F data
3. Iterate по DSP сегментам
4. Aggregate + deduplicate overlap
5. Sheets write
6. PDF email report

**Nodes:** Schedule, HTTP Request (Improvado), Iterator, Aggregator, Google Sheets, Email
**Стоимость:** Improvado от $500/мес; Make.com от $9/мес
**Ссылка:** https://improvado.io/integrations/make — slug placeholder — verify

---

### 2.3 Make.com: Mobile Measurement — AppsFlyer Postback → DSP (S2S)

**Платформа:** Make.com
**Категория:** Ретаргетинг программатик / Mobile measurement
**Источник:** https://support.appsflyer.com/hc/en-us/articles/211477766 — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Server-to-server postback: Make.com промежуточный слой, принимает постбэк от AppsFlyer (install, in-app event), трансформирует и пересылает в DSP (TTD, DV360, Amazon DSP) для атрибуции конверсий programmatic-кампаний.

**Триггер:** Webhook (AppsFlyer → Make.com endpoint)

**Архитектура:**
```
AppsFlyer S2S Postback → Make.com Webhook
    { event_type, device_id, idfa/gaid, revenue, app_id, campaign_id }
    → Router Module: event_type
        ├── install → DSP install conversion pixel
        ├── purchase → DSP revenue event
        └── custom → DSP custom conversion
    → HTTP Request: TTD S2S Conversion API
    → HTTP Request: DV360 Floodlight Activity (via CM360)
    → HTTP Request: Amazon DSP Conversion API
    → Log → Airtable (postback_id, status, dsp)
```

**Шаги workflow:**
1. Webhook: AppsFlyer postback
2. Parse payload
3. Router: event type
4. HTTP ×3: TTD / DV360 / Amazon
5. Airtable log

**Nodes:** Webhook, Router, HTTP Request ×3, Airtable
**Стоимость:** AppsFlyer от $0.05/install для малого бизнеса; Make.com от $9/мес
**Ссылка:** https://support.appsflyer.com/hc/en-us/articles/dsp-postback — slug placeholder — verify

---

## Section 3 — Zapier / Pipedream (≥3)

### 3.1 Zapier: Holiday Schedule — Auto-Pause Campaigns on Russian Holidays

**Платформа:** Zapier
**Категория:** DSP-платформы / Scheduling
**Источник:** https://zapier.com/apps/schedule/integrations — slug placeholder — verify
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Использует Google Calendar (РФ праздники) + Zapier Schedule: в канун каждого российского государственного праздника паузирует кампании в MyTarget и Yandex Direct/RTB, по окончании праздника — возобновляет.

**Триггер:** Google Calendar Event Start (calendar: Russian Holidays)

**Архитектура:**
```
Google Calendar Trigger (праздник tomorrow)
    → Zapier Filter: event_type = "Russian National Holiday"
    → Path A (вечер накануне):
        → MyTarget API: PATCH /campaigns/{id} — status=blocked
        → Yandex Direct API: campaigns.suspend
    → Path B (день после):
        → MyTarget API: status=active
        → Yandex Direct API: campaigns.resume
    → Slack: "Кампании приостановлены/возобновлены по графику праздников"
```

**Шаги workflow:**
1. Calendar Trigger
2. Filter: is_holiday check
3. Path A / B routing (pause/resume)
4. MyTarget API call
5. Yandex Direct API call
6. Slack notification

**Nodes:** Calendar Trigger, Filter, Paths, HTTP Request ×2, Slack
**Стоимость:** Zapier Professional от $49/мес; MyTarget / Яндекс API бесплатны
**Ссылка:** https://zapier.com/apps/google-calendar/integrations/webhooks/holiday-pause — slug placeholder — verify

---

### 3.2 Pipedream: OpenRTB Bid-Request Logger → BigQuery

**Платформа:** Pipedream
**Категория:** DSP-платформы / OpenRTB tooling
**Источник:** https://pipedream.com/apps/google-bigquery — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Pipedream workflow принимает bid requests от Prebid Server (или собственного SSP), парсит OpenRTB 2.6 JSON, сохраняет в BigQuery для аудита и анализа win-rate / lost auctions.

**Триггер:** HTTP Webhook (Prebid Server bid request log sink)

**Архитектура:**
```
Prebid Server → HTTP log sink → Pipedream Webhook
    { BidRequest: { id, imp[], site, user, device } }
    → Pipedream Step 1 (Node.js): parse OpenRTB fields
        { request_id, floor_price, auction_type, user_agent, geo }
    → Step 2: BigQuery streaming insert
        table: rtb_analytics.bid_requests
        schema: request_id, timestamp, floor, won, win_price, dsp_seat
    → Step 3 (conditional): IF floor_price anomaly → Slack alert
```

**Шаги workflow:**
1. Webhook Trigger
2. Node.js: OpenRTB parse
3. BigQuery: streaming insert
4. Conditional: anomaly alert

**Nodes:** Webhook, Code (Node.js), BigQuery, Slack
**Стоимость:** Pipedream от $0 (500k events/мес free); BigQuery $5/TB
**Ссылка:** https://pipedream.com/apps/google-bigquery/openrtb-logger — slug placeholder — verify

---

### 3.3 Zapier: Attribution Export — TTD → OWOX BI → Looker Studio

**Платформа:** Zapier
**Категория:** DSP-платформы / Attribution / ETL
**Источник:** https://www.owox.com/blog/articles/google-looker-studio-connectors/ — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
ETL-pipeline: The Trade Desk Attribution Report → OWOX BI (промежуточный data lake) → Looker Studio дашборд с cross-channel attribution (TTD + GA4 + Criteo).

**Триггер:** Schedule (ежедневно 07:00)

**Архитектура:**
```
Zapier Schedule (07:00)
    → HTTP Request: TTD Attribution API
        GET /v3/advertisers/{id}/reports/attribution
    → CSV Parse
    → OWOX BI API: POST /pipelines/{id}/runs/trigger (запустить ingestion)
    → Wait: poll OWOX run status (retry 5×60с)
    → OWOX BI: data loaded to BigQuery
    → Looker Studio: auto-refresh via scheduled extract
    → Email: отчёт директору по маркетингу
```

**Шаги workflow:**
1. Schedule
2. TTD API — export attribution
3. CSV parse
4. OWOX BI trigger
5. Poll OWOX status
6. Email stakeholders

**Nodes:** Schedule, HTTP Request (TTD), CSV, HTTP Request (OWOX), Delay/Wait, Email
**Стоимость:** OWOX BI от $19/мес; Zapier Professional от $49/мес
**Ссылка:** https://zapier.com/apps/webhooks/integrations/owox-bi — slug placeholder — verify

---

## Section 4 — Custom Python/Go (≥6)

### 4.1 Python: MyTarget Аудитория Segment Sync из CRM (Python Cron)

**Платформа:** Python + cron
**Категория:** Ретаргетинг программатик / MyTarget / CRM sync
**Источник:** https://target.my.com/adv/api/v2/doc — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Python-скрипт, запускаемый по cron ежедневно: читает список клиентов из CRM (AmoCRM / Bitrix24), хэширует email/phone, создаёт или обновляет сегмент в MyTarget через Audience API.

**Триггер:** cron (0 3 * * *)

**Архитектура:**
```python
# Архитектура:
# 1. CRM API → pandas DataFrame (email, phone)
# 2. Normalize: lower, strip, +7 для телефонов
# 3. Hash SHA-256 (MyTarget требует хэшированные данные)
# 4. MyTarget API v2:
#    POST /api/v2/remarketing/user_lists/{id}.json
#    { content_type: "hashed_email", content: [...] }
# 5. Log: rows_synced, segment_id, timestamp → файл / Telegram
```

**Шаги:**
1. `amocrm_api.get_contacts()` — fetch CRM contacts
2. `pandas`: нормализация + хэширование
3. Batch (MyTarget лимит 5000 записей/запрос)
4. `requests.post()` → MyTarget API
5. `logging` + Telegram Bot API: отчёт

**Зависимости:** `requests`, `pandas`, `hashlib`, `schedule` / cron
**Стоимость:** MyTarget API бесплатен; AmoCRM от 499 руб/мес
**Ссылка:** https://target.my.com/adv/api/v2/doc#tag/Remarketing — slug placeholder — verify

---

### 4.2 Python: Yandex RTB Ретаргетинг — Метрика Segment → RTB Audience

**Платформа:** Python + Yandex Metrika API + Yandex Audience API
**Категория:** Ретаргетинг программатик / Yandex RTB
**Источник:** https://yandex.ru/dev/metrika/doc/api2/audience/index.html — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 3-5 часов

**Описание:**
Создаёт ретаргетинговую аудиторию в Яндекс RTB на основе сегмента из Яндекс.Метрики (например, пользователи, просмотревшие карточку товара). Сегмент используется в Яндекс.Директ / DSP.

**Триггер:** cron (0 4 * * *)

**Архитектура:**
```python
# 1. Yandex Metrika API: GET /management/v1/client/segments
#    → выбрать сегмент "viewed_product_page" (id: 12345)
# 2. Yandex Audience API: POST /v1/management/segments
#    { segment_type: "metrika", metrika_segment_id: 12345 }
# 3. Poll: GET /v1/management/segments/{id} — status=processed
# 4. Yandex Direct API: adgroups.get → добавить ретаргетинг условие
#    bids.setAuto для ретаргетинговых групп
# 5. Отчёт: telegram_bot.send_message()
```

**Шаги:**
1. Metrika API: получить список сегментов
2. Audience API: создать/обновить RTB-аудиторию
3. Polling: ждать `status=processed`
4. Direct API: привязать аудиторию к группам объявлений
5. Telegram: отправить отчёт

**Зависимости:** `requests`, `time`, `logging`, Yandex OAuth token
**Стоимость:** Yandex API бесплатен; Яндекс RTB — CPC/CPM по аукциону
**Ссылка:** https://yandex.ru/dev/audience/doc/dg/concepts/about.html — slug placeholder — verify

---

### 4.3 Go: OpenRTB Simulator — Testing Bid Response Latency

**Платформа:** Go + openrtb-tools
**Категория:** DSP-платформы / OpenRTB testing
**Источник:** https://github.com/mxmCherry/openrtb — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-8 часов

**Описание:**
Go-инструмент для нагрузочного тестирования DSP bid endpoint: генерирует synthetic OpenRTB 2.6 bid requests, измеряет latency, win-rate, error rate. Используется перед production-запуском кампании.

**Триггер:** CLI (`./openrtb-sim --dsp-url=... --rps=1000 --duration=60s`)

**Архитектура:**
```go
// Структура:
// cmd/sim/main.go — CLI entry point (cobra)
// internal/generator/request.go — synthetic BidRequest builder
//   { id: uuid, imp: [{id, banner:{w,h}, floor_price}], site: {...}, user: {...} }
// internal/sender/http.go — goroutine pool (N workers), каждый:
//   POST https://dsp-endpoint/bid
//   measure: start_time → response_time, parse BidResponse
// internal/metrics/collector.go — latency p50/p95/p99, win_rate, timeout_rate
// output: CSV + terminal table + Prometheus metrics endpoint
```

**Шаги:**
1. Parse CLI flags (dsp_url, rps, duration, concurrency)
2. Launch goroutine pool (N=concurrency)
3. Each worker: generate BidRequest → POST → parse BidResponse
4. Metrics collector: histogram latencies
5. Reporter: print summary table + write CSV

**Зависимости:** `github.com/mxmCherry/openrtb/v3`, `cobra`, `prometheus/client_golang`
**Стоимость:** $0 (open-source)
**Ссылка:** https://github.com/mxmCherry/openrtb — slug placeholder — verify

---

### 4.4 Python: Frequency Cap Enforcement Across DSPs

**Платформа:** Python
**Категория:** DSP-платформы / Frequency management
**Источник:** собственная разработка / — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 6-10 часов

**Описание:**
Агрегирует impression logs из нескольких DSP (DV360, TTD, Criteo) в единое хранилище (BigQuery / Redis), вычисляет фактическую cross-DSP частоту для каждого user ID и при превышении порога (напр., 10 показов/7 дней) добавляет пользователя в exclusion audience каждого DSP.

**Триггер:** cron (каждый час)

**Архитектура:**
```python
# 1. Fetch impression logs:
#    DV360 Data Transfer Files (GCS bucket) → pandas
#    TTD Log API → S3 → pandas
#    Criteo Event API → pandas
# 2. Merge on user_id / hashed_email / cookie_id
# 3. GROUP BY user_id: SUM(impressions) WHERE date > -7d
# 4. Filter: freq > threshold (10)
# 5. Push to exclusion audiences:
#    DV360: exclusion audience PATCH
#    TTD: suppression list API
#    Criteo: exclusion PATCH
# 6. BigQuery: log frequency_cap_actions
# 7. Slack: daily over-freq report
```

**Зависимости:** `pandas`, `google-cloud-bigquery`, `boto3`, `requests`
**Стоимость:** BigQuery $5/TB; S3 storage; разработка ~40-80 часов
**Ссылка:** https://developers.google.com/display-video/api/guides/retrieving-data — slug placeholder — verify

---

### 4.5 Python: Geo-Fence Retargeting — Store Visit → MyTarget Audience

**Платформа:** Python + Google Places API + MyTarget API
**Категория:** Ретаргетинг программатик / Geo-fencing
**Источник:** https://target.my.com/adv/api/v2/doc#tag/GeoSegments — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 5-8 часов

**Описание:**
Пользователь посетил физический магазин (геолокация из мобильного приложения) → событие попадает в Google Firebase / Places API → Python-скрипт добавляет device ID в MyTarget аудиторию «посетители магазина» для ретаргетинга.

**Триггер:** Firebase Realtime Database event (geofence_enter) → Pub/Sub → Python

**Архитектура:**
```python
# 1. Google Pub/Sub subscriber: получить geofence_enter event
#    { device_id, store_id, timestamp, lat, lon }
# 2. Google Places API: verify store_id (place_id) — проверить корректность геолокации
# 3. Filter: dwell_time > 3 минуты (убрать проезжающих мимо)
# 4. MyTarget Geo Segment API:
#    POST /api/v2/remarketing/user_lists/{id}/add.json
#    { content_type: "idfa" или "gaid", content: [device_id_hashed] }
# 5. Expiry: сегмент живёт 30 дней (параметр MyTarget)
# 6. Log: BigQuery table geo_retargeting_events
```

**Зависимости:** `google-cloud-pubsub`, `googlemaps`, `requests`, `hashlib`
**Стоимость:** Google Places API $0.017/запрос; Firebase free tier
**Ссылка:** https://target.my.com/adv/api/v2/doc#tag/GeoSegments — slug placeholder — verify

---

### 4.6 Python: Cross-Device Stitch Verification — LiveRamp → DSP

**Платформа:** Python
**Категория:** DSP-платформы / Identity / Cross-device
**Источник:** https://developers.liveramp.com/rampid-api — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 5-10 часов

**Описание:**
Верифицирует качество cross-device graph: получает RampID от LiveRamp для seed-аудитории, проверяет матчинг в DV360 / TTD (match_rate), логирует деградацию и алертирует при падении match_rate ниже порога (70%).

**Триггер:** cron (еженедельно)

**Архитектура:**
```python
# 1. Fetch seed list: BigQuery → hashed emails (SHA-256)
# 2. LiveRamp Transcoding API: POST /v1/identity/translate
#    input: sha256_email, output: rampid
# 3. DV360 Customer Match: upload RampID list → check match_rate
# 4. TTD UID2 API: resolve email → UID2 → check segment match_rate
# 5. Compare: expected_match_rate vs actual
# 6. IF actual < 0.70: Slack alert + PagerDuty
# 7. BigQuery: log match_rate_history (date, dsp, rate)
# 8. Weekly Looker Studio report: match_rate trends
```

**Зависимости:** `google-cloud-bigquery`, `requests`, `pagerduty-api-client`
**Стоимость:** LiveRamp — enterprise pricing; разработка ~20-40 часов
**Ссылка:** https://developers.liveramp.com/rampid-api/docs/getting-started — slug placeholder — verify

---

## Section 5 — DSP-Native Playbooks (Rule Engines Inside DV360/TTD/MyTarget) (≥5)

### 5.1 DV360: Budget Rebalancer — TTD Underperforming → Shift to DV360 (Rule Engine)

**Платформа:** DV360 Automated Rules + Custom Scripts
**Категория:** DSP-платформы / Budget optimization
**Источник:** https://support.google.com/displayvideo/answer/6021064 — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
DV360 Automated Rule + внешний скрипт (n8n / Python): если кампания в TTD показывает CPA > target × 1.3 за 3 дня, правило автоматически снижает TTD budget на 20% и перекидывает освободившийся бюджет в DV360.

**Триггер:** DV360 Automated Rule (triggered каждые 24 часа) + TTD scheduled report webhook

**Rule Logic (DV360):**
```
Если: TTD CPA > target_cpa × 1.3
      AND TTD spend_last_3d > $500
Тогда: уменьшить TTD campaign budget × 0.8
       → webhook → n8n:
           DV360 Insertion Order budget += освободившийся бюджет
```

**Шаги:**
1. TTD Report (automated): CPA за последние 3 дня
2. Rule check: CPA threshold
3. TTD API: reduce budget
4. Webhook → n8n / Python
5. DV360 API: increase IO budget
6. Log → Sheets

**Стоимость:** DV360 Automated Rules бесплатны в рамках платформы
**Ссылка:** https://support.google.com/displayvideo/answer/6021064 — slug placeholder — verify

---

### 5.2 TTD: Contextual Targeting — URL List → DV360 Deal ID (Keywords + URLs Upload)

**Платформа:** The Trade Desk + DV360 Deal ID workflow
**Категория:** DSP-платформы / Contextual targeting
**Источник:** https://partner.thetradedesk.com/v3/portal/api/doc — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Загружает whitelist URL (brand-safe inventory) и keyword-таргетинг через TTD API. Параллельно создаёт DV360 Deal ID для private marketplace (PMP) с теми же URL для cross-DSP контекстного таргетинга.

**Триггер:** Manual + Weekly refresh (Schedule)

**Playbook (TTD):**
```
1. Prepare URL list: CSV (domain, content_category, brand_safe=true)
2. TTD Contextual API: POST /v3/advertisers/{id}/contextualcontents
   { urls: [...], keywords: ["finance","investing","stock"], negative_keywords: [...] }
3. TTD: создать Audience (contextual) → attach to campaign
4. DV360: Inventory Source → Private Deal
   { dealId, publisherName, inventoryType: "DISPLAY", rateType: "CPM" }
5. DV360: Line Item → attach deal
6. Verify: impression volume check (24 ч после активации)
```

**Стоимость:** TTD / DV360 — контрактные; разработка 2-3 часа
**Ссылка:** https://partner.thetradedesk.com/v3/portal/api/doc#tag/Contextual — slug placeholder — verify

---

### 5.3 MyTarget: Автоматические Правила Управления Ставками (Rule Engine)

**Платформа:** MyTarget (VK Реклама) — встроенные автоматические правила
**Категория:** DSP-платформы / MyTarget / Bid management
**Источник:** https://target.my.com/pro/cabinet/automatic-rules — slug placeholder — verify
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
MyTarget встроенный rule engine для автоматической оптимизации ставок и бюджетов. Не требует кода — настраивается через интерфейс или API.

**Правила (примеры MyTarget Automatic Rules):**
```
Правило 1: Повысить ставку
  Если: CTR > 0.8% AND CPA < target_cpa × 0.9
  Тогда: ставка += 15% (максимум: 2× initial_bid)

Правило 2: Снизить ставку
  Если: CPA > target_cpa × 1.2 AND impressions > 10000
  Тогда: ставка -= 20%

Правило 3: Пауза кампании
  Если: budget_spent >= daily_limit × 0.95 AND hour < 20
  Тогда: кампания → статус "остановлена"

Правило 4: Расширить охват
  Если: reach < target_reach × 0.7 AND CPC < max_cpc
  Тогда: добавить похожие аудитории (LAL)
```

**API (для программного создания правил):**
```
POST /api/v2/campaigns/{id}/automatic_rules.json
{ condition: "ctr > 0.8", action: "increase_bid", modifier: 0.15 }
```

**Стоимость:** MyTarget встроенный функционал — бесплатен
**Ссылка:** https://target.my.com/pro/cabinet/automatic-rules — slug placeholder — verify

---

### 5.4 DV360: Programmatic DOOH — Weather API → Creative Variant (Vistar Media)

**Платформа:** DV360 + Vistar Media + Weather API
**Категория:** DSP-платформы / DOOH / Dynamic creative
**Источник:** https://www.vistarmedia.com/programmatic-dooh — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-8 часов

**Описание:**
Real-time weather-triggered creative swap для программатик DOOH: при изменении погоды (OpenWeatherMap API) триггерится смена creative варианта в Vistar Media DSP (DOOH inventory). Тёплая погода → летний креатив, дождь → внутренние товары.

**Триггер:** Weather API polling (каждые 15 минут) + cron

**Архитектура:**
```
n8n / Python: cron каждые 15 мин
    → OpenWeatherMap API: GET /weather?city=Moscow
        { temp, condition: "rain"|"clear"|"snow" }
    → Decision logic:
        temp > 20 AND clear → creative_variant = "summer_outdoor"
        rain → creative_variant = "indoor_comfort"
        temp < 0  → creative_variant = "winter_sale"
    → Compare with current_variant (Redis cache)
    → IF variant_changed:
        → Vistar Media API: PUT /creatives/{campaign_id}/active_variant
          { variant_id: creative_map[condition] }
        → DV360 Connected TV / DOOH: update creative assignment
    → Log: weather_condition, creative_served, timestamp → BigQuery
```

**Шаги:**
1. Weather API poll
2. Decision tree → variant selection
3. Redis cache comparison
4. Vistar Media API — swap creative
5. BigQuery log

**Стоимость:** OpenWeatherMap free tier (1000 calls/day); Vistar Media — CPM-based
**Ссылка:** https://www.vistarmedia.com/programmatic-dooh — slug placeholder — verify

---

### 5.5 Amazon DSP: CTV Retargeting — Roku Audience Sync

**Платформа:** Amazon DSP + Amazon Marketing Cloud (AMC)
**Категория:** Ретаргетинг программатик / CTV / Amazon DSP
**Источник:** https://advertising.amazon.com/API/docs/en-us — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Синхронизирует аудиторию Roku (просмотревшие определённый контент/канал) в Amazon DSP через Amazon Marketing Cloud для CTV ретаргетинга. Используется для reach телезрителей на Amazon Fire TV, IMDb TV, Twitch.

**Триггер:** Schedule (еженедельно)

**Playbook:**
```
1. Roku OneView DSP: экспорт аудитории (segment: "watched_brand_show")
   → CSV с hashed device IDs (SHA-256 Roku device IDs)
2. Amazon Marketing Cloud (AMC):
   POST /amc/audiences — создать custom audience из CSV
   { audienceName: "roku_viewers_retarget", externalAudienceId: ... }
3. Amazon DSP API: GET /audiences → найти созданный сегмент
4. Amazon DSP API: PUT /lineitems/{id} — добавить audience targeting
5. Attribution: AMC SQL query — cross-device conversion path
   SELECT path_to_conversion FROM conversions WHERE audience='roku_retarget'
6. Report: Looker Studio ← BigQuery ← AMC export
```

**Стоимость:** Amazon DSP — минимальный бюджет от $10,000/мес managed service или самостоятельно через API
**Ссылка:** https://advertising.amazon.com/API/docs/en-us/dsp-audience — slug placeholder — verify

---

## 🇷🇺 Russian-Market Playbooks (≥4)

### RU-1 Getintent: Segment-Based RTB Campaign Setup via API

**Платформа:** Getintent DSP (Россия)
**Категория:** DSP-платформы / Getintent
**Источник:** https://getintent.com/ru/api-documentation — slug placeholder — verify
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Автоматизированное создание RTB-кампании в Getintent на основе сегмента аудитории из внутренней DMP. Getintent — российская programmatic-платформа с доступом к инвентарю Рунета.

**Триггер:** Webhook от DMP (segment_ready event) + Manual API call

**Архитектура:**
```
DMP (внутренняя / AmberData / Aidata): сегмент готов
    → Python/n8n webhook
    → Getintent API: POST /v2/campaigns
        { name, budget, date_start, date_end,
          targeting: { segment_id: DMP_segment_id,
                       geo: ["RU"], device: ["mobile","desktop"],
                       frequency_cap: { impressions: 5, period: "day" } } }
    → Getintent API: POST /v2/campaigns/{id}/banners
        { banner_urls: [...], sizes: ["240x400","300x250","728x90"] }
    → Activate: PATCH /v2/campaigns/{id} { status: "active" }
    → Monitor: GET /v2/campaigns/{id}/stats (cron каждый час)
    → Slack: daily performance report
```

**Шаги:**
1. DMP webhook: segment_ready
2. Getintent API: создать кампанию
3. Загрузить баннеры
4. Активировать кампанию
5. Hourly monitoring
6. Slack report

**Стоимость:** Getintent — CPM от 60 руб; минимальный бюджет от 50,000 руб
**Ссылка:** https://getintent.com/ru/api-documentation — slug placeholder — verify

---

### RU-2 Hybrid.ai: Programmatic Buying Automation (Python + Hybrid API)

**Платформа:** Hybrid.ai DSP (Россия/СНГ)
**Категория:** DSP-платформы / Hybrid.ai
**Источник:** https://hybrid.ai/ru/documentation/api — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Python-обёртка над Hybrid.ai API для автоматического управления programmatic-кампаниями: создание, оптимизация ставок, A/B тест креативов, автопауза по KPI-порогам. Hybrid.ai — ведущая независимая programmatic-платформа в РФ/СНГ.

**Триггер:** Schedule (hourly) + Campaign Manager webhook

**Архитектура:**
```python
# hybrid_manager.py
class HybridAIManager:
    def create_campaign(self, config: dict) -> str:
        # POST /api/v1/campaigns
        # config: name, budget, targeting, creatives, kpi_target

    def optimize_bids(self, campaign_id: str):
        # GET /api/v1/campaigns/{id}/performance (last 3 days)
        # IF cpa > target × 1.2: reduce bid 15%
        # IF cpa < target × 0.85: raise bid 10%
        # PATCH /api/v1/campaigns/{id}/bids

    def ab_test_creatives(self, campaign_id: str, creative_ids: list):
        # Автоматически отключить underperforming creatives
        # (CTR < median - 1σ)

    def auto_pause(self, threshold_multiplier: float = 1.5):
        # Пауза если CPA > target × threshold
```

**Зависимости:** `requests`, `pandas`, `scipy` (для статистики A/B), `schedule`
**Стоимость:** Hybrid.ai — CPM/CPC аукцион, минимальный бюджет от 50,000 руб/мес
**Ссылка:** https://hybrid.ai/ru/documentation/api — slug placeholder — verify

---

### RU-3 MyTarget: Geo-Segment из Google Places → Аудитория VK Рекламы

**Платформа:** MyTarget / VK Реклама + Google Places API
**Категория:** Ретаргетинг программатик / MyTarget / Geo
**Источник:** https://target.my.com/adv/api/v2/doc#tag/GeoSegments — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 3-5 часов

**Описание:**
Загружает список точек интереса (магазины конкурентов, торговые центры) из Google Places API, строит geo-сегмент в MyTarget для таргетинга пользователей, бывавших рядом с этими точками.

**Триггер:** Manual + Monthly refresh

**Архитектура:**
```python
# 1. Google Places API: nearby_search (radius 500м, competitor store names)
#    → список { place_id, lat, lon, name, address }
# 2. Filter: только РФ, rating > 3.5
# 3. MyTarget Geo Segment API:
#    POST /api/v2/geo_segments.json
#    { name: "competitor_visitors", geo_type: "poi",
#      points: [{ lat, lon, radius: 200 }] }
# 4. Ожидание: GET /api/v2/geo_segments/{id}.json
#    until status = "processed"
# 5. Create remarketing campaign targeting geo_segment_id
# 6. Telegram: отчёт о создании сегмента + охват
```

**Зависимости:** `googlemaps`, `requests`, `time`
**Стоимость:** Google Places API $0.032/запрос; MyTarget API бесплатен
**Ссылка:** https://target.my.com/adv/api/v2/doc#tag/GeoSegments — slug placeholder — verify

---

### RU-4 Yandex RTB + MyTarget: Cross-Platform Frequency Cap (Python агрегатор)

**Платформа:** Python + Yandex RTB API + MyTarget API
**Категория:** Ретаргетинг программатик / Cross-platform frequency
**Источник:** собственная разработка
**Сложность:** Продвинутая
**Время настройки:** 5-8 часов

**Описание:**
Российский аналог cross-DSP frequency cap: агрегирует показы из Яндекс RTB и MyTarget по user ID (Яндекс UID + VK ID), при превышении общей частоты добавляет пользователя в exclusion списки обеих платформ.

**Триггер:** cron (каждые 2 часа)

**Архитектура:**
```python
# 1. Yandex RTB: GET /v5/reports/ad-performance
#    → DataFrame: yandex_uid, impressions_7d
# 2. MyTarget: GET /api/v2/statistics/campaigns/day.json
#    → DataFrame: vk_uid, impressions_7d
# 3. Identity bridge: Яндекс.Метрика → VK ID (через пересечение cookie)
#    (или LiveRamp RU / AmberData ID graph)
# 4. Merge DataFrames on identity key
# 5. Filter: total_impressions > 8 (порог = 8 за 7 дней)
# 6. Yandex Audience API: добавить в exclusion segment
#    POST /v1/management/segments/{excl_id}/users
# 7. MyTarget API: PATCH exclusion audience
#    POST /api/v2/remarketing/user_lists/{id}/remove.json
# 8. BigQuery log + Telegram report
```

**Зависимости:** `pandas`, `requests`, `google-cloud-bigquery`
**Стоимость:** Yandex/MyTarget API бесплатны; разработка ~30-50 часов
**Ссылка:** собственная разработка — slug placeholder — verify

---

## 🌍 Global-Market Playbooks (≥4)

### GL-1 DV360: Creative Trafficking CM360 → DV360 (File-Based)

**Платформа:** DV360 + Campaign Manager 360
**Категория:** DSP-платформы / Creative trafficking
**Источник:** https://developers.google.com/display-video/api/guides/creatives/overview — slug placeholder — verify
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Автоматизированный trafficking: новый creative в CM360 (approved) → автоматически ассоциируется с нужными Line Items в DV360. Использует Google Ads Transfer Service + DV360 API.

**Триггер:** CM360 Pub/Sub notification (creative_status_changed: APPROVED)

**Архитектура:**
```
CM360 Pub/Sub → Cloud Run function
    → Parse: creative_id, advertiser_id, size (300x250, etc.)
    → DV360 API: GET /advertisers/{id}/creatives?filter=status=ACTIVE
    → Match size → Line Items targeting same size
    → DV360 API: PATCH /lineItems/{id} — add creative association
    → CM360 Placement Association: auto-link placement
    → BigQuery: trafficking_log (creative_id, line_item_id, timestamp)
    → Slack: "#trafficking — creative X associated with Y line items"
```

**Стоимость:** Cloud Run $0.00004/vCPU-second; DV360/CM360 — контракт Google
**Ссылка:** https://developers.google.com/display-video/api/guides/creatives/overview — slug placeholder — verify

---

### GL-2 Criteo: DCO Spotify Playlist → Ad Swap (Smartly.io Workflow)

**Платформа:** Criteo + Smartly.io
**Категория:** Ретаргетинг программатик / DCO / Audio-visual sync
**Источник:** https://docs.smartly.io/docs/dynamic-ads — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Dynamic Creative Optimization: Smartly.io workflow следит за топовыми треками Spotify (Spotify API), и при появлении трека из плейлиста бренда в Top 50 автоматически активирует тематический creative вариант в Criteo ретаргетинге.

**Триггер:** Spotify API polling (каждые 30 мин) + Smartly.io webhook

**Архитектура:**
```
n8n (cron 30 мин) → Spotify API: GET /playlists/{brand_playlist}/tracks
    → Compare with Top 50 Chart (Spotify Featured Playlists)
    → IF brand_track in top_50:
        creative_theme = "chart_moment"
        → Smartly.io API: POST /creatives/swap
          { campaign_id, variant: "chart_hit", active: true }
        → Criteo API: activate creative variant "chart_hit"
    → ELSE:
        → Smartly.io: restore default creative variant
    → Log: track_name, chart_position, creative_served, impressions
    → Slack: "#creative-ops — Chart moment activated for '{track}'"
```

**Стоимость:** Smartly.io — enterprise pricing; Spotify API — бесплатен для разработчиков
**Ссылка:** https://docs.smartly.io/docs/dynamic-ads — slug placeholder — verify

---

### GL-3 Amazon DSP: Lookalike + Retargeting Funnel (AMC SQL)

**Платформа:** Amazon DSP + Amazon Marketing Cloud
**Категория:** DSP-платформы / Amazon DSP / Lookalike
**Источник:** https://advertising.amazon.com/API/docs/en-us/amc — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-8 часов

**Описание:**
Полный programmatic funnel через Amazon DSP: 1) Lookalike от покупателей Amazon → top-of-funnel awareness; 2) Ретаргетинг product page viewers → mid-funnel; 3) Cart abandoners → bottom-funnel. AMC SQL для attribution reporting.

**Триггер:** Schedule (еженедельно — обновление аудиторий)

**Playbook:**
```
Phase 1 — Audience Build (AMC SQL):
  SELECT customer_id FROM purchases
  WHERE purchase_date > -90d AND product_category = 'electronics'
  → Amazon DSP: create lookalike (1-5% similarity)

Phase 2 — Mid-Funnel (product_page_viewers):
  Amazon DSP Rule: retarget users who viewed product page
  {  lookback_window: 14d, frequency_cap: 3/day }

Phase 3 — Bottom-Funnel (cart_abandoners):
  Amazon DSP Rule: retarget add-to-cart without purchase
  { lookback_window: 7d, bid_multiplier: 1.5 }

Attribution Query (AMC):
  SELECT path_to_conversion, revenue
  FROM conversions
  WHERE audience IN ('lookalike','product_view','cart_abandon')
  GROUP BY path_to_conversion
```

**Стоимость:** Amazon DSP managed service от $10k/мес; AMC — бесплатен с DSP
**Ссылка:** https://advertising.amazon.com/API/docs/en-us/amc/overview — slug placeholder — verify

---

### GL-4 TTD: Programmatic Audio — Spotify + Pandora Audience Sync

**Платформа:** The Trade Desk + Audio DSP integrations
**Категория:** DSP-платформы / TTD / Programmatic Audio
**Источник:** https://partner.thetradedesk.com/v3/portal/api/doc — slug placeholder — verify
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Активирует аудиторию в TTD для programmatic audio (Spotify Audience Network, Pandora, SiriusXM): синхронизирует CRM-сегмент в TTD, настраивает audio line item с targeting по жанру/моменту (workday commute, workout).

**Триггер:** Schedule (еженедельно) + Campaign launch manual

**Playbook:**
```python
# 1. TTD CRM Data Segment: POST /v3/crmdata/segment
#    { name: "premium_customers", emails: [sha256_list] }
# 2. TTD Line Item: POST /v3/lineitems
#    { campaignId, name: "audio_premium_retarget",
#      channel: "Audio",
#      targeting: {
#        audienceSegments: [segment_id],
#        contextualGenres: ["pop","hip-hop"],
#        listeningMoment: "commute"
#      },
#      supply: ["spotify_an", "pandora", "siriusxm"],
#      format: { type: "audio_15s" }
#    }
# 3. Creative upload: POST /v3/creatives/audio
#    { mp3_url, duration: 15 }
# 4. Monitor: GET /v3/lineitems/{id}/performance
# 5. BigQuery: log audio_impressions, completes, VCR
```

**Стоимость:** TTD Audio — CPM от $10-25; разработка 4-6 часов
**Ссылка:** https://partner.thetradedesk.com/v3/portal/api/doc#tag/AudioAdvertising — slug placeholder — verify

---

## Appendix: Stats

| # | Название | Платформа | Категория | Триггер | Сложность | Стоимость |
|---|----------|-----------|-----------|---------|-----------|-----------|
| 1.1 | DV360 Audience Sync (CDP → DV360) | n8n | DSP / Аудитории | Schedule / Webhook | Средняя | $0 (self-hosted n8n) |
| 1.2 | TTD Daily Performance → Looker Studio | n8n | DSP / Reporting | Schedule | Начальная | BigQuery free tier |
| 1.3 | Brand-Safety: DV Alert → Pause | n8n | Brand Safety | Webhook | Продвинутая | DoubleVerify enterprise |
| 1.4 | CDP → DV360+TTD+Meta Parallel Sync | n8n | CDP Activation | Webhook | Продвинутая | $0 (n8n) |
| 1.5 | DCO: Feed-Driven Celtra Render | n8n | DCO | Webhook + Schedule | Продвинутая | Celtra enterprise |
| 1.6 | Klaviyo → Criteo Retargeting | n8n | Ретаргетинг | Schedule + Webhook | Средняя | Klaviyo от $20/мес |
| 1.7 | HUMAN Fraud → DSP Creative Pause | n8n | Fraud prevention | Webhook | Продвинутая | HUMAN enterprise |
| 1.8 | Unsubscribe Suppression → 4 DSPs | n8n | Audience suppression | Schedule + Webhook | Средняя | $0 (n8n) |
| 1.9 | Shopify Sale → DSP Budget Boost | n8n | Budget automation | Webhook + Schedule | Средняя | Shopify $29/мес |
| 1.10 | LAL Seed → DV360+Yandex Lookalike | n8n | Lookalike | Schedule | Продвинутая | BigQuery $5/TB |
| 2.1 | Criteo Product Feed Auto-Refresh | Make/Pipedream | Product feed | Webhook | Начальная | Make от $9/мес |
| 2.2 | Cross-DSP R&F Report (Improvado) | Make.com | Reporting | Schedule | Средняя | Improvado $500+/мес |
| 2.3 | AppsFlyer Postback → DSP (S2S) | Make.com | Mobile measurement | Webhook | Средняя | AppsFlyer от $0.05/install |
| 3.1 | Holiday Auto-Pause (RU) | Zapier | Scheduling | Calendar Trigger | Начальная | Zapier $49/мес |
| 3.2 | OpenRTB Bid Logger → BigQuery | Pipedream | OpenRTB tooling | Webhook | Продвинутая | BigQuery $5/TB |
| 3.3 | TTD Attribution → OWOX → Looker | Zapier | ETL / Attribution | Schedule | Средняя | OWOX $19/мес |
| 4.1 | MyTarget Audience Sync из CRM | Python cron | MyTarget | Cron | Средняя | $0 (open-source) |
| 4.2 | Yandex RTB: Метрика → RTB Audience | Python cron | Yandex RTB | Cron | Средняя | $0 (Yandex API) |
| 4.3 | OpenRTB Simulator (Go) | Go | OpenRTB testing | CLI | Продвинутая | $0 (open-source) |
| 4.4 | Frequency Cap Cross-DSP | Python | Frequency management | Cron | Продвинутая | разработка ~40-80ч |
| 4.5 | Geo-Fence: Store Visit → MyTarget | Python | Geo-fencing | Pub/Sub event | Продвинутая | Google Places $0.017/req |
| 4.6 | LiveRamp Cross-Device Verification | Python | Identity / CTV | Cron | Продвинутая | LiveRamp enterprise |
| 5.1 | DV360 Budget Rebalancer Rule | DV360-native | Budget optimization | Rule Engine | Средняя | DV360 контракт |
| 5.2 | TTD Contextual URL → Deal ID | TTD-native | Contextual targeting | Manual + Schedule | Средняя | TTD контракт |
| 5.3 | MyTarget Auto Bid Rules | MyTarget-native | Bid management | Rule Engine | Начальная | $0 (встроено) |
| 5.4 | DOOH: Weather API → Vistar Creative | DV360 + Vistar | DOOH / DCO | Cron | Продвинутая | Vistar CPM |
| 5.5 | Amazon DSP CTV: Roku Audience Sync | Amazon DSP | CTV retargeting | Schedule | Продвинутая | Amazon DSP $10k+ |
| RU-1 | Getintent RTB Campaign from DMP | Getintent | Getintent DSP (RU) | Webhook | Продвинутая | Getintent от 50k руб |
| RU-2 | Hybrid.ai Programmatic Automation | Hybrid.ai | Hybrid.ai DSP (RU) | Schedule | Продвинутая | Hybrid.ai $$ |
| RU-3 | MyTarget Geo Segment из Google Places | Python+MyTarget | MyTarget Geo | Manual + Monthly | Средняя | Places $0.032/req |
| RU-4 | Yandex+MyTarget Cross-Platform Freq Cap | Python | Cross-platform RU | Cron | Продвинутая | $0 (API бесплатны) |
| GL-1 | CM360 → DV360 Creative Trafficking | DV360+CM360 | Creative trafficking | Pub/Sub | Средняя | Cloud Run micro-cost |
| GL-2 | Criteo DCO: Spotify Chart → Ad Swap | Criteo+Smartly | DCO / Audio-sync | Cron | Продвинутая | Smartly enterprise |
| GL-3 | Amazon DSP: LAL+Retargeting Funnel | Amazon DSP+AMC | Amazon DSP / LAL | Schedule | Продвинутая | Amazon DSP $10k+ |
| GL-4 | TTD Programmatic Audio (Spotify/Pandora) | TTD | Programmatic Audio | Schedule | Продвинутая | TTD CPM $10-25 |

**Итого шаблонов:** 31

**Распределение по секциям:**
- Section 1 (n8n): 10 шаблонов
- Section 2 (Make.com): 3 шаблона
- Section 3 (Zapier/Pipedream): 3 шаблона
- Section 4 (Python/Go): 6 шаблонов
- Section 5 (DSP-native): 5 шаблонов
- 🇷🇺 Russian-Market: 4 шаблона
- 🌍 Global-Market: 4 шаблона

**Платформы охват:** DV360, The Trade Desk, Criteo, Amazon DSP, MyTarget, Yandex RTB, Getintent, Hybrid.ai, Vistar Media (DOOH), Smartly.io

**Ключевые паттерны:**
- Reverse-ETL / CDP Activation → parallel DSP sync (шаблоны 1.4, 1.8)
- Event-driven budget boost (шаблон 1.9)
- Brand-safety + fraud auto-pause (шаблоны 1.3, 1.7)
- Cross-DSP frequency cap enforcement (шаблоны 1.8, 4.4, RU-4)
- Weather / contextual real-time creative swap (шаблоны 5.4, GL-2)
- Russian-market specifics: Getintent, Hybrid.ai, MyTarget geo-segments, Yandex LAL
