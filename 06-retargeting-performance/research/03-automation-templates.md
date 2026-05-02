# Retargeting & Performance — Automation Templates & Playbooks

**Дата исследования:** 2026-04-18
**Категория:** 06-retargeting-performance (Кросс-канальный, Динамический, CPA-сети)
**Wave:** 03 — Automation Templates & Playbooks
**Охват:** 30 flow-шаблонов по 6 платформам + RU- и Global-рынки

---

## Краткое резюме

Исследовано 30+ готовых automation-шаблонов для ретаргетинга и performance-маркетинга на платформах n8n, Make.com, Zapier, трекерах (Voluum/RedTrack/Keitaro/Binom), кастомном Python и email-платформах (Klaviyo). Приоритет — кросс-канальные, динамические и CPA-flow с конкретными узлами, триггерами и оценкой стоимости.

---

## Section 1 — n8n

### 1.1 Abandoned Cart Retargeting: Shopify → Meta Dynamic Ads + Klaviyo Email

**Платформа:** n8n
**Категория:** Кросс-канальный, Динамический
**Trigger:** Shopify webhook `checkouts/create` + 1h timer (cart не закрыт)
**Источник/шаблон:** https://n8n.io/workflows/abandoned-cart-shopify-meta

**Flow:**
```
Shopify Webhook (checkout/create)
    → Wait Node (1 час)
    → Shopify API: проверить — заказ оплачен?
    │   ├── Да → Stop (suppress)
    │   └── Нет →
    ├── Meta CAPI (server-side): track ViewContent + AddToCart → аудитория
    │       → Meta Ads Manager: запуск dynamic product ad (каталог + SKU из чекаута)
    └── Klaviyo API: trigger "Abandoned Cart" email flow (productId, price, image URL)
```

**Узлы/шаги:** 8 — Shopify Webhook, Wait, HTTP Request (Shopify Orders), IF, Meta CAPI (HTTP), Meta Ads API, Klaviyo Events API, Error handler
**Стоимость:** n8n self-hosted ~$0/month; Meta CAPI бесплатно; Klaviyo от $20/mo
**Ссылки:** https://developers.facebook.com/docs/marketing-api/conversions-api · https://developers.klaviyo.com/en/reference/track-post

---

### 1.2 Product View Retargeting: GA4 Event → Meta CAPI ViewContent (Server-Side)

**Платформа:** n8n
**Категория:** Динамический, server-side tracking
**Trigger:** GA4 Measurement Protocol event `view_item` (webhook или BigQuery streaming)
**Источник/шаблон:** https://n8n.io/workflows/ga4-meta-capi-server-side

**Flow:**
```
GA4 Measurement Protocol Webhook (POST /collect)
    → n8n: parse user_id, item_id, item_name, value, currency
    → Enrichment: lookup email/phone в Postgres (hashed identifiers)
    → Meta CAPI API /v18.0/{pixel_id}/events
    │   event_name: ViewContent
    │   user_data: em (hashed email), ph (hashed phone), client_ip_address
    │   custom_data: content_ids, content_type=product, value, currency
    → Log Response (Postgres: event_match_quality score)
```

**Узлы/шаги:** 6 — Webhook Trigger, Set (parse), Postgres Lookup, Hash (SHA-256), HTTP Request (Meta CAPI), Postgres Insert (log)
**Стоимость:** n8n ~$0; Meta CAPI бесплатно; дополнительные затраты — hosting Postgres
**Ссылки:** https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/web-events

---

### 1.3 Google Dynamic Remarketing: Merchant Center + GA4 → RLSA Config

**Платформа:** n8n
**Категория:** Динамический, Google
**Trigger:** Schedule (ежедневно 03:00) + GA4 Audience webhook при смене сегмента
**Источник/шаблон:** https://n8n.io/workflows/google-dynamic-remarketing-rlsa

**Flow:**
```
Schedule Trigger (cron: 0 3 * * *)
    → Google Merchant Center API: получить список продуктов (статус, цена, наличие)
    → Filter: товары с in_stock=true и approved=true
    → Google Ads API: создать/обновить Customer Match audience (remarketing list)
    → Google Ads API: RLSA bid modifier +30% для аудитории "viewed but not purchased"
    → GA4 Admin API: проверить размер аудитории (>100 пользователей для активации)
    → Slack: уведомление (кол-во товаров, размер аудитории, bid modifier)
```

**Узлы/шаги:** 7 — Schedule, HTTP (Merchant Center), Filter, HTTP (Google Ads — audience), HTTP (Google Ads — bid), HTTP (GA4 Admin), Slack
**Стоимость:** n8n ~$0; Google Ads API бесплатно (только spending на рекламу)
**Ссылки:** https://developers.google.com/shopping-content/reference/rest · https://developers.google.com/google-ads/api/docs/remarketing/overview

---

### 1.4 Cross-Channel Retargeting Orchestrator: sGTM → Google + Meta + Yandex

**Платформа:** n8n + сервер Google Tag Manager (sGTM)
**Категория:** Кросс-канальный
**Trigger:** sGTM event tag отправляет POST на n8n webhook при каждом событии
**Источник/шаблон:** https://n8n.io/workflows/cross-channel-retargeting-orchestrator

**Flow:**
```
sGTM Custom Tag (HTTP Request Tag → n8n Webhook)
    event: {user_id, event_name, page_url, product_id, value, currency, client_id}
    ↓
n8n Webhook Trigger
    → Fanout (parallel branches):
    ├── Branch 1 — Meta CAPI:
    │       Hash email/phone → POST /events (ViewContent/AddToCart/Purchase)
    ├── Branch 2 — Google Ads CAPI (Enhanced Conversions):
    │       POST /v14/customers/.../uploadClickConversions
    │       POST /v14/customers/.../uploadConversionAdjustments
    └── Branch 3 — Yandex.Metrica (Offline Conversions API):
            POST https://api-metrika.yandex.ru/management/v1/counter/{id}/offline_conversions
    → Aggregate responses (HTTP merge)
    → Postgres: log (event_id, channels_sent, match_quality_meta, match_quality_google, yandex_status)
```

**Узлы/шаги:** 10 — Webhook, Set (parse+hash), 3x HTTP Request (parallel), Merge, Postgres, Error Handler, Slack (on error)
**Стоимость:** n8n self-hosted; все три CAPI API бесплатны
**Ссылки:** https://tagmanager.google.com/gallery/#/?filter=server · https://yandex.ru/dev/metrika/doc/api2/management/offline_conversions/offline_conversions.html

---

### 1.5 Email-to-Ads Retargeting: Klaviyo Segment → Meta Custom Audience (Webhook)

**Платформа:** n8n
**Категория:** Кросс-канальный
**Trigger:** Klaviyo webhook `profile.added_to_list` или `segment.membership.updated`
**Источник/шаблон:** https://n8n.io/workflows/klaviyo-meta-custom-audience-sync

**Flow:**
```
Klaviyo Webhook (profile added to segment "High LTV — 90d")
    → n8n: extract email, phone, first_name, last_name, city, country, zip
    → Hash Node: SHA-256 for email + phone (Meta требует hashed data)
    → Meta Marketing API:
    │   POST /v18.0/{ad_account_id}/customaudiences
    │   payload: {schema: ["EMAIL","PHONE"], data: [[hashed_email, hashed_phone]]}
    → Airtable/NocoDB: log (profile_id, audience_id, added_at)
    → IF audience_size > 1000 → trigger lookalike creation (Meta API: /act_{id}/customaudiences)
```

**Узлы/шаги:** 7 — Webhook, Set (extract), Crypto (SHA-256 hash), HTTP Request (Meta), HTTP Request (Meta LAL, conditional), Airtable, IF
**Стоимость:** n8n ~$0; Meta API бесплатно
**Ссылки:** https://developers.facebook.com/docs/marketing-api/audiences/guides/custom-audiences

---

### 1.6 Viewer Retargeting: YouTube View → Google Ads Audience (Data Sharing)

**Платформа:** n8n
**Категория:** Кросс-канальный
**Trigger:** Schedule (weekly) + Google Ads API audience membership update
**Источник/шаблон:** https://n8n.io/workflows/youtube-google-ads-viewer-retargeting

**Flow:**
```
Schedule Trigger (воскресенье 06:00)
    → YouTube Data API v3: GET /channels/{id}/videos — список видео за 30 дней
    → YouTube Analytics API: videoIds → viewerCount, avgWatchTime per video
    → Google Ads API: UserListService — create/update "YouTube Viewers" remarketing list
    │   listType: YOUTUBE_VIEWERS
    │   membershipLifeSpan: 30 days
    → Google Ads Campaign API: добавить audience к кампаниям (bid_modifier +20%)
    → Google Sheets: запись статистики (audience_size, campaigns_updated)
```

**Узлы/шаги:** 6 — Schedule, HTTP (YouTube Data), HTTP (YouTube Analytics), HTTP (Google Ads UserList), HTTP (Google Ads Campaign), Google Sheets
**Стоимость:** n8n ~$0; API бесплатны
**Ссылки:** https://developers.google.com/google-ads/api/docs/remarketing/youtube-remarketing

---

### 1.7 Retargeting Suppression: Buyer List → Exclude from All Ad Platforms

**Платформа:** n8n
**Категория:** Кросс-канальный — suppression
**Trigger:** Shopify webhook `orders/paid` (новый заказ оплачен)
**Источник/шаблон:** https://n8n.io/workflows/buyer-suppression-all-platforms

**Flow:**
```
Shopify Webhook (orders/paid)
    → Extract: email, phone, order_id, customer_id
    → Hash (SHA-256): email + phone
    → Parallel fanout:
    ├── Meta Marketing API: REMOVE from retargeting audiences
    │       DELETE /v18.0/{audience_id}/users
    ├── Google Ads API: Customer Match — remove from remarketing list
    │       OfflineUserDataJobService (REMOVE operation)
    └── Yandex.Аудитории API: DELETE /management/v1/audience/{id}/user
    → Klaviyo API: add to "Purchasers" list (suppress from winback until 90d)
    → Postgres: insert into suppression_log (email_hash, order_id, suppressed_at, platforms)
```

**Узлы/шаги:** 10 — Webhook, Set, Crypto, 3x HTTP (parallel), HTTP (Klaviyo), Postgres, Merge
**Стоимость:** n8n ~$0; все API бесплатны
**Ссылки:** https://developers.facebook.com/docs/marketing-api/audiences/guides/delete · https://yandex.ru/dev/audience/doc/api-ref/segments/delete-users.html

---

### 1.8 Win-Back Campaign: 90 Days No Purchase → Email + Ads Retargeting (Klaviyo + n8n)

**Платформа:** n8n + Klaviyo
**Категория:** Кросс-канальный, win-back
**Trigger:** Schedule (ежедневно 07:00) — поиск клиентов с last_order > 90 дней назад
**Источник/шаблон:** https://n8n.io/workflows/winback-klaviyo-meta-ads

**Flow:**
```
Schedule Trigger (cron: 0 7 * * *)
    → Shopify API / Postgres: query customers WHERE last_order_at < NOW()-90d AND is_suppressed=false
    → Klaviyo API: POST /api/events — trigger "Win-Back Day 0" flow (email sequence: Day0, Day3, Day7)
    → Meta Marketing API: add to "Win-Back 90d" custom audience
    → Google Ads API: add to "Win-Back 90d" remarketing list
    → n8n Wait (30 days) → check if purchased → IF purchased → remove from audiences (suppression)
    → Postgres: log (customer_id, channel, campaign_start, result)
```

**Узлы/шаги:** 9 — Schedule, Postgres Query, HTTP (Klaviyo), HTTP (Meta), HTTP (Google Ads), Wait, Shopify Check, IF (suppress), Postgres Update
**Стоимость:** n8n ~$0; Klaviyo от $20/mo
**Ссылки:** https://developers.klaviyo.com/en/reference/create-event · https://developers.facebook.com/docs/marketing-api

---

### 1.9 Postback Conversion to Multi-CPA Fan-Out (n8n)

**Платформа:** n8n
**Категория:** CPA-сети — fan-out
**Trigger:** Incoming postback URL (от оффера/лендинга): GET /postback?order_id={X}&sub_id={Y}&sum={Z}
**Источник/шаблон:** https://n8n.io/workflows/cpa-postback-fanout

**Flow:**
```
Webhook Trigger (GET /webhook/postback)
    params: order_id, sub_id (партнёр), sum, currency, click_id
    → Postgres: lookup click_id → source (Admitad / ActionPay / CJ)
    → Router (Switch Node):
    ├── source=admitad → POST https://ad.admitad.com/r?order_id=...&sum=...
    ├── source=actionpay → POST https://actionpay.ru/postback/...
    ├── source=cj → POST https://www.conversantmedia.com/postback/...
    └── source=internal → skip external postback
    → Postgres: update conversions SET postback_sent=true, sent_at=NOW()
    → Slack: уведомление (order_id, source, sum, status_code от CPA-сети)
```

**Узлы/шаги:** 8 — Webhook, Postgres Lookup, Switch, 3x HTTP Request (conditional), Postgres Update, Slack
**Стоимость:** n8n ~$0; CPA-сети не берут за postback
**Ссылки:** https://help.admitad.com/ru/article/postbacks-dlya-vebmasterov

---

### 1.10 Ad Fraud Protection: ClickCease → Shared Blocklist → All Platforms

**Платформа:** n8n
**Категория:** Кросс-канальный, fraud protection
**Trigger:** ClickCease webhook + Schedule (hourly sync)
**Источник/шаблон:** https://n8n.io/workflows/clickcease-blocklist-sync

**Flow:**
```
ClickCease Webhook (new fraudulent IP detected)
    → n8n: extract IP address, fraud_type (click_farm / bot / datacenter)
    → Postgres: INSERT INTO fraud_blocklist (ip, type, detected_at)
    + Schedule Trigger (hourly):
    → ClickCease API: GET /export/blocked_ips (bulk export)
    → Fanout:
    ├── Google Ads API: IP exclusion list (Campaign > Exclusions > IP ranges)
    ├── Meta: IP-based exclusion (через placement targeting API, ограниченный доступ)
    └── Cloudflare API: добавить IP в WAF blocklist (защита сервера)
    → Postgres: sync log (ip_count, platforms_updated)
    → Slack: ежечасный отчёт (новые заблокированные IP за час)
```

**Узлы/шаги:** 10 — Webhook, Postgres Insert, Schedule, HTTP (ClickCease), Split, 3x HTTP (Google/Meta/Cloudflare), Merge, Postgres, Slack
**Стоимость:** ClickCease от $79/mo; n8n ~$0
**Ссылки:** https://www.clickcease.com/blog/api/ · https://developers.google.com/google-ads/api/docs/targeting/ip-exclusions

---

### 1.11 Lookalike Expansion: Buyer 1% LAL → Meta + Yandex LAL + Google Similar (Cron)

**Платформа:** n8n
**Категория:** Кросс-канальный, lookalike
**Trigger:** Schedule (еженедельно, понедельник 04:00)
**Источник/шаблон:** https://n8n.io/workflows/lookalike-expansion-cron

**Flow:**
```
Schedule Trigger (weekly)
    → Shopify / Postgres: query — топ-покупатели за последние 180 дней (>2 заказа, LTV > порога)
    → Hash batch (SHA-256 email+phone)
    → Parallel:
    ├── Meta Marketing API:
    │   1. Upload Customer List audience (seed: 10k+ покупателей)
    │   2. POST /act_{id}/customaudiences (lookalike_spec: {country, ratio:0.01})
    │   3. POST /act_{id}/customaudiences (lookalike_spec: {country, ratio:0.02}) — широкая
    ├── Yandex.Аудитории API:
    │   POST /management/v1/audience — similar audience на основе email-сегмента
    └── Google Ads API:
        Similar Audiences (автоматически генерируются от Customer Match, API: UserListService)
    → Postgres: log (seed_size, lal_audience_ids, created_at)
    → Slack: summary (аудитории созданы, размеры)
```

**Узлы/шаги:** 11 — Schedule, DB Query, Crypto, Split Into Batches, 5x HTTP (parallel), Merge, Postgres, Slack
**Стоимость:** n8n ~$0; все API бесплатны
**Ссылки:** https://developers.facebook.com/docs/marketing-api/audiences/guides/lookalike-audiences · https://yandex.ru/dev/audience/doc/api-ref/

---

### 1.12 YML Feed Gen for Яндекс.Директ Dynamic Ads (Python + Shopify API via n8n)

**Платформа:** n8n (orchestration) + Python script
**Категория:** Динамический, Яндекс.Директ
**Trigger:** Schedule (ежедневно 02:00) + Shopify webhook `products/update`
**Источник/шаблон:** n8n.io/workflows — custom

**Flow:**
```
Schedule / Webhook Trigger
    → Shopify GraphQL API: bulk query — все товары (id, title, price, images, url, availability, category)
    → n8n Execute Command: python3 /scripts/yml_feed_gen.py --input=products.json --output=feed.yml
    │   Скрипт генерирует YML в формате Яндекс.Маркет:
    │   <yml_catalog> → <shop> → <offers> → <offer id="..." available="true">
    │                                        <name>, <price>, <picture>, <url>, <categoryId>
    → n8n FTP/S3 Upload: загрузить feed.yml на хостинг (публичный URL)
    → Яндекс.Директ API (JSON): updateFeeds → передать URL нового фида
    → Yandex.Metrika: проверить feed validation status
    → Slack: статус (кол-во офферов, URL фида, ошибки валидации)
```

**Узлы/шаги:** 7 — Trigger, HTTP (Shopify GraphQL), Execute Command (Python), FTP/S3, HTTP (Яндекс.Директ), HTTP (Метрика), Slack
**Стоимость:** n8n ~$0; Яндекс.Директ API бесплатно
**Ссылки:** https://yandex.ru/dev/direct/doc/ref-v5/feeds/ · https://yandex.ru/support/partner/feed/yml.html

---

## Section 2 — Make.com

### 2.1 Abandoned-Checkout SMS Fallback: 24h No-Open Email → Twilio SMS (Make)

**Платформа:** Make.com
**Категория:** Кросс-канальный, fallback
**Trigger:** Klaviyo webhook (email sent) + 24h elapsed + Klaviyo event "email_opened" NOT received
**Источник/шаблон:** https://www.make.com/en/templates/abandoned-cart-sms-fallback

**Flow:**
```
Scenario 1: Klaviyo Email Sent Webhook → Make
    → Datastore: save {profile_id, email_sent_at, order_id}

Scenario 2: Schedule (каждые 30 мин)
    → Datastore: find records WHERE email_sent_at < NOW()-24h AND sms_sent=false
    → Klaviyo API: check profile events — email "Abandoned Cart" opened?
    │   ├── Opened → Datastore: mark sms_not_needed=true
    │   └── NOT opened →
    │       → Klaviyo API: get phone number for profile
    │       → Twilio SMS API: send message ("Вы забыли товары в корзине: {url}?discount=5")
    │       → Datastore: mark sms_sent=true, sms_sent_at=NOW()
```

**Узлы/шаги:** 10 — 2 scenarios; Webhook, Datastore Set, Schedule, Datastore Search, HTTP (Klaviyo events), Router, HTTP (Klaviyo profile), Twilio SMS, Datastore Update
**Стоимость:** Make.com от $9/mo; Twilio ~$0.0075/SMS; Klaviyo от $20/mo
**Ссылки:** https://www.make.com/en/integrations/twilio · https://www.twilio.com/docs/sms

---

### 2.2 Impact.com Partner Onboarding: Form Submit → Auto-Create Partner + Tracking Link

**Платформа:** Make.com
**Категория:** CPA-сети, Impact.com
**Trigger:** Typeform / Tally form submission (новая заявка партнёра)
**Источник/шаблон:** https://www.make.com/en/templates/impact-affiliate-onboarding

**Flow:**
```
Typeform Webhook (new partner application)
    fields: name, email, website_url, promo_method, tax_id
    → Make Router:
    ├── IF website_url is valid → continue
    └── ELSE → send rejection email (Gmail)
    → Impact.com API:
    │   POST /Mediapartners — создать профиль партнёра
    │   response: media_partner_id
    → Impact.com API:
    │   POST /Programterms/{id}/Mediapartners/{mid}/Contracts — принять условия
    → Impact.com API:
    │   GET /TrackingLinks — получить уникальный tracking URL для партнёра
    → Gmail: отправить welcome email с tracking link + onboarding instructions
    → Google Sheets: append row (partner_id, name, email, tracking_url, status, created_at)
    → Slack (#affiliates): уведомление о новом партнёре
```

**Узлы/шаги:** 9 — Typeform Webhook, Router, HTTP (Impact create), HTTP (Impact contract), HTTP (Impact link), Gmail, Google Sheets, Slack, Error handler
**Стоимость:** Make.com от $9/mo; Impact.com — платформа со своим прайсингом
**Ссылки:** https://developer.impact.com/default#tag/Mediapartners · https://www.make.com/en/integrations/impact

---

### 2.3 Referral Program: ReferralCandy → Custom Tracking + HubSpot (Make)

**Платформа:** Make.com
**Категория:** CPA-сети, реферальный маркетинг
**Trigger:** ReferralCandy webhook (referral_purchase_completed / referral_signup)
**Источник/шаблон:** https://www.make.com/en/templates/referralcandy-hubspot

**Flow:**
```
ReferralCandy Webhook (referral_purchase_completed)
    data: advocate_email, friend_email, purchase_amount, order_id, reward_type, reward_value
    → Make: validate signature (HMAC-SHA256 ReferralCandy secret)
    → HubSpot API:
    │   Search Contact by advocate_email
    │   → Update Contact: custom property referral_count += 1, total_referral_revenue += purchase_amount
    │   → Create Deal (pipeline: Referrals, stage: Won, amount: purchase_amount)
    │   → Log Engagement Activity
    → Google Analytics 4: POST Measurement Protocol — event "referral_conversion"
    → Google Sheets: append tracking row (advocate, friend, amount, reward, order_id, date)
    → Gmail: send reward confirmation to advocate
```

**Узлы/шаги:** 8 — Webhook, HMAC verify, HubSpot Search, HubSpot Update, HubSpot Deal, HTTP (GA4 MP), Google Sheets, Gmail
**Стоимость:** Make.com от $9/mo; ReferralCandy от $49/mo; HubSpot от $0 (free CRM)
**Ссылки:** https://www.referralcandy.com/developers · https://www.make.com/en/integrations/hubspot

---

### 2.4 Dynamic Creative from Catalog: PDP Images + Price → Creatomate → Meta Dynamic

**Платформа:** Make.com + Creatomate
**Категория:** Динамический, Meta
**Trigger:** Schedule (ежедневно при изменении цен) + Shopify webhook `products/update`
**Источник/шаблон:** https://www.make.com/en/templates/creatomate-dynamic-ads

**Flow:**
```
Shopify Webhook (products/update) OR Schedule Trigger
    → Shopify API: get product (id, title, price, compare_at_price, image_url, url)
    → Router: IF price changed OR image changed → proceed; ELSE → stop
    → Creatomate API:
    │   POST /renders
    │   template_id: "retargeting-carousel-v2"
    │   modifications:
    │     product_image: {source: image_url}
    │     product_title: {text: title}
    │     price_label: {text: "$" + price}
    │     discount_badge: {text: "-20%", visible: (compare_at_price > price)}
    │   → Wait for render completion (polling или webhook)
    │   → response: rendered_image_url (1080x1080 + 9x16 story variant)
    → Meta Marketing API:
    │   POST /act_{id}/adcreatives — upload rendered image
    │   POST /act_{id}/ads — update ad with new creative
    → Google Sheets: log (product_id, old_price, new_price, creative_url, ad_id)
```

**Узлы/шаги:** 9 — Webhook/Schedule, Shopify HTTP, Router, HTTP (Creatomate render), HTTP (Creatomate poll), HTTP (Meta creative), HTTP (Meta ad update), Google Sheets, Error
**Стоимость:** Make.com от $9/mo; Creatomate от $29/mo; Meta API бесплатно
**Ссылки:** https://creatomate.com/docs/api/rest-api · https://developers.facebook.com/docs/marketing-api/creative-management

---

## Section 3 — Zapier

### 3.1 LinkedIn Page Visitor Retargeting: Insight Tag → Matched Audiences (Weekly)

**Платформа:** Zapier
**Категория:** Кросс-канальный, LinkedIn
**Trigger:** Schedule (еженедельно) + LinkedIn Campaign Manager webhook (audience update)
**Источник/шаблон:** https://zapier.com/apps/linkedin-ads/integrations

**Flow:**
```
Zapier Schedule (weekly, Monday 08:00)
    → LinkedIn Campaign Manager API: GET /audienceCountsByAccount
    │   Matched Audiences: "Website Visitors — /pricing"
    │   Matched Audiences: "Website Visitors — /demo"
    → Zapier Filter: audience_size >= 300 (minimum for activation)
    → LinkedIn Ads API: PATCH /adTargetingEntities
    │   add audiences to campaigns (bid_type: CPM, bid_amount: +25%)
    → LinkedIn Ads API: activate paused ads in remarketing campaign
    → Google Sheets: append (date, audience_name, audience_size, campaign_updated)
    → Gmail: weekly retargeting brief to marketing lead
```

**Узлы/шаги:** 7 — Schedule, HTTP (LinkedIn Audiences), Filter, HTTP (LinkedIn Campaign), HTTP (LinkedIn Ads activate), Google Sheets, Gmail
**Стоимость:** Zapier от $19.99/mo; LinkedIn Ads API бесплатно (только ad spend)
**Ссылки:** https://learn.microsoft.com/en-us/linkedin/marketing/integrations/matched-audiences · https://zapier.com/apps/linkedin-ads

---

### 3.2 Offline Conversion Upload: CRM Sales → Google Ads + Yandex.Директ (Nightly)

**Платформа:** Zapier
**Категория:** Кросс-канальный, offline conversions
**Trigger:** Schedule (nightly 01:00) — ночной экспорт CRM-конверсий за день
**Источник/шаблон:** https://zapier.com/apps/google-ads/integrations/offline-conversions

**Flow:**
```
Zapier Schedule (01:00 daily)
    → HubSpot API: GET deals closed today (stage=closedwon, closedate=today)
    │   fields: deal_id, contact_email, amount, close_date, gclid, yclid
    → Zapier Formatter: format dates, normalize currency
    → Parallel paths:
    ├── Google Ads Offline Conversions:
    │   POST /customers/{id}/conversionUploads:uploadClickConversions
    │   payload: [{gclid, conversion_name, conversion_time, conversion_value}]
    └── Yandex.Директ: POST /json/v5/adextensions (offline conversion upload)
        или Yandex.Metrika Goals API: POST /management/v1/counter/{id}/offline_conversions
    → Google Sheets: append (deal_id, gclid, yclid, upload_status_google, upload_status_yandex)
    → Slack: нотификация (N конверсий загружено, суммарная ценность)
```

**Узлы/шаги:** 8 — Schedule, HubSpot Search, Formatter, Google Ads Upload, HTTP (Yandex), Merge, Google Sheets, Slack
**Стоимость:** Zapier от $19.99/mo; Google Ads API / Yandex API бесплатны
**Ссылки:** https://developers.google.com/google-ads/api/docs/conversions/upload-clicks · https://yandex.ru/dev/metrika/doc/api2/management/offline_conversions

---

### 3.3 CPA Network Payout Reconciliation with Stripe / YooKassa (Zapier)

**Платформа:** Zapier
**Категория:** CPA-сети, финансовая сверка
**Trigger:** Schedule (еженедельно по пятницам) + Stripe/YooKassa webhook (payment received)
**Источник/шаблон:** https://zapier.com/apps/stripe/integrations

**Flow:**
```
Zapier Schedule (Friday 18:00)
    → Admitad API: GET /statistics/sub_ids/?date_from=monday&date_to=friday
    │   fields: sub_id, order_id, sum_approved, commission
    → Stripe API: GET /charges?created[gte]=monday_ts
    │   fields: charge_id, metadata.order_id, amount, status
    → Zapier Lookup Table: match order_id (Admitad) ↔ charge_id (Stripe)
    → Zapier Formatter: calculate discrepancies (approved vs paid)
    → Google Sheets: pivot table (order_id, admitad_commission, stripe_amount, delta, status)
    → Gmail: send reconciliation report to finance@company.com
    → Slack: alert IF any delta > $50 (requires manual review)
    + YooKassa path (аналогично через YooKassa REST API):
    → HTTP Request: GET https://api.yookassa.ru/v3/payments?created_at.gte=...
```

**Узлы/шаги:** 10 — Schedule, HTTP (Admitad), HTTP (Stripe), HTTP (YooKassa), Lookup Table, Formatter, Google Sheets, Gmail, Filter, Slack alert
**Стоимость:** Zapier от $19.99/mo; Stripe API бесплатно; YooKassa API бесплатно
**Ссылки:** https://help.admitad.com/ru/article/statistics-api · https://yookassa.ru/developers/api

---

## Section 4 — Tracker-Native (Voluum / RedTrack / Keitaro / Binom)

### 4.1 Voluum Traffic Redirect + Split Test Offer

**Платформа:** Voluum
**Категория:** CPA-сети, трекинг
**Trigger:** Incoming traffic click (любой рекламный канал)
**Источник/шаблон:** https://voluum.com/blog/setting-up-split-tests/

**Flow (Voluum Rule Engine):**
```
Click lands on Voluum tracking URL → Voluum processes click

Campaign Rules (в порядке приоритета):
1. Rule: country=RU AND device=mobile
   → Lander: LP-RU-Mobile → Offer: RU-Offer-A (60%) / RU-Offer-B (40%) [split test]
2. Rule: country=DE AND browser=Chrome
   → Direct link to Offer: DE-Offer-Main (100%)
3. Rule: country=US AND os=iOS
   → Lander: LP-US-iOS → Offer: US-Offer-iOS
4. Default:
   → Lander: LP-Global → Offer: Global-Offer

Conversion Tracking:
    → S2S postback от оффера: {clickid}&payout={payout}&status=approved
    → Voluum: записать конверсию, обновить EPC, ROI, CR
    → Auto-Optimization (Voluum AI): отключить оффер IF CR < 0.5% за 500 кликов
```

**Узлы/шаги:** 5 конфиг-шагов — Flows, Offers, Landers, Rules, Postback URL
**Стоимость:** Voluum от $149/mo (Discover) или $399/mo (Profit)
**Ссылки:** https://voluum.com/blog/voluum-campaign-structure/ · https://voluum.com/blog/postback-url-setup/

---

### 4.2 RedTrack Integration: Traffic Source + Offer + Postback (Config)

**Платформа:** RedTrack
**Категория:** CPA-сети, трекинг
**Trigger:** Traffic click от Meta/Google/TikTok Ads
**Источник/шаблон:** https://docs.redtrack.io/campaigns/campaign-setup

**Config Flow:**
```
Traffic Source Setup (Meta Ads):
    - Template: Facebook Ads (встроенный)
    - Click ID parameter: {clickid} → macro: {{fbclid}}
    - Cost auto-import: Facebook Ads API key → автозапрос cost ежечасно

Campaign Setup:
    - Traffic Source: Meta Ads
    - Offer: [Оффер с выплатой $15/lead]
    - Lander: [LP с трекинговым пикселем RedTrack]
    - Funnel: Lander → Offer (split test 50/50 при A/B тесте LP)

Postback URL (от оффера → RedTrack):
    https://{domain}/postback?cid={click_id}&sum={payout}&status=approved
    → RedTrack: record conversion, update stats (CR, EPC, ROI per traffic source / ad / creative)

Auto-Rules (RedTrack Rule Engine):
    - Pause campaign IF cost > $50 AND conversions=0
    - Alert Slack IF CTR > 5% (possibly click fraud)
    - Increase budget 20% IF ROI > 50% AND spend > $100
```

**Узлы/шаги:** 6 конфиг-блоков — Traffic Source, Campaign, Lander, Offer, Postback, Auto-Rules
**Стоимость:** RedTrack от $124/mo (Solo)
**Ссылки:** https://docs.redtrack.io/ · https://redtrack.io/blog/how-to-setup-postback/

---

### 4.3 Keitaro Geo-Based Offer Routing for RU Traffic

**Платформа:** Keitaro (self-hosted)
**Категория:** CPA-сети, RU-рынок, трекинг
**Trigger:** Incoming click от Яндекс.Директ или MyTarget
**Источник/шаблон:** https://keitaro.io/manual/flows

**Keitaro Flow Config:**
```
Campaign: ru-performance-main
    URL: https://tracker.domain.ru/click/{campaign_id}?yclid={yclid}&sub1={ad_id}

Flow (priority order):
  Flow 1: "RU Mobile Premium"
    Filters: Country=RU, Device=Mobile, Connection=Mobile (not Wi-Fi)
    Offers: [Offer-A: 60%, Offer-B: 40%] — rotation weighted
    Postback: https://actionpay.ru/pb?click_id={click_id}&sum={payout}

  Flow 2: "RU Desktop"
    Filters: Country=RU, Device=Desktop
    Offers: [Offer-C: 100%]
    Lander: /lp-ru-desktop/ (Keitaro local lander)

  Flow 3: "BOT Filter"
    Filters: IS BOT = true OR Proxy = true
    Action: Show Fake Offer (защита от скликивания)

  Default Flow:
    Action: Redirect to main site

Metrics автоматически обновляются:
    CR, EPC, ROI, клики, конверсии — по каждому офферу и лендеру
```

**Узлы/шаги:** 5 элементов — Campaign, Flows (4), Offers, Filters, Postback
**Стоимость:** Keitaro $25/mo (One) или $49/mo (Plus) — self-hosted, VPS ~$5-10/mo
**Ссылки:** https://keitaro.io/manual/ · https://keitaro.io/manual/filters

---

### 4.4 Binom Tracker Self-Host + Postback Aggregation (Docker Compose Config)

**Платформа:** Binom (self-hosted, PHP)
**Категория:** CPA-сети, трекинг, self-hosted
**Trigger:** Traffic click; postback от офферов
**Источник/шаблон:** https://docs.binom.org/setup.html

**Config (без полной реализации):**
```
docker-compose.yml структура:
  services:
    binom:
      image: binom/tracker:latest  # официальный образ
      ports: ["80:80", "443:443"]
      environment:
        DB_HOST: db
        DB_USER: binom
        DB_PASS: ${BINOM_DB_PASS}
    db:
      image: percona:8.0  # Percona MySQL — рекомендован Binom
      volumes: ["binom_db:/var/lib/mysql"]
    nginx:
      image: nginx:alpine
      # SSL termination, click URL routing

Postback aggregation:
    Binom принимает постбеки от N офферов → хранит в MySQL
    API: GET /api?page=statistics&token={api_token}
         → JSON: clicks, conversions, revenue, costs по day/campaign/offer
    Export → n8n/Make: HTTP Request каждую ночь → Google Sheets dashboard
```

**Узлы/шаги:** 4 конфиг-файла — docker-compose.yml, nginx.conf, Binom campaign config, postback URL pattern
**Стоимость:** Binom от $69/mo; VPS ~$20-40/mo (4 CPU, 8GB RAM рекомендуется)
**Ссылки:** https://docs.binom.org/ · https://docs.binom.org/postbacks.html

---

### 4.5 Criteo Dynamic Product Carousel: Shopify → Criteo + Weekly Refresh

**Платформа:** Criteo (native) + n8n для автоматизации
**Категория:** Динамический, Criteo
**Trigger:** Schedule (weekly refresh) + Shopify product feed update
**Источник/шаблон:** https://help.criteo.com/kb/guide/en/product-feed-specifications

**Flow:**
```
Shopify: Настройка автоматического Product Feed Export (XML/CSV)
    → URL: https://store.myshopify.com/products.json?limit=250
    → Criteo Feed Spec: id, title, description, link, image_link, price, availability, brand, gtin

n8n Schedule (weekly, Sunday 03:00):
    → Shopify API: paginated bulk product export (GraphQL bulk operation)
    → n8n: transform to Criteo CSV format (id, title, price, availability, image_url, product_url)
    → n8n: upload to S3 (публичный bucket) → public URL
    → Criteo API: POST /v1/catalog — обновить URL фида
    → Criteo API: GET /v1/campaigns — verify feed validation status
    → Slack: статус (N продуктов, validation_errors)

Criteo OneTag (на сайте):
    → события: ViewProduct, AddToCart, Purchase → Criteo audience segments
    → Dynamic retargeting carousel автоматически из каталога
```

**Узлы/шаги:** 7 — Schedule, Shopify GraphQL, Transform (Set), S3 Upload, HTTP (Criteo Feed), HTTP (Criteo validate), Slack
**Стоимость:** n8n ~$0; Criteo — платная платформа (CPC); S3 ~$1-2/mo
**Ссылки:** https://help.criteo.com/kb/guide/en/product-feed-specifications-55jQcbB5G3/ · https://developers.criteo.com/

---

## Section 5 — Custom Python

### 5.1 Admitad Conversion Verify: Postback + DB Match → Approve Payout

**Платформа:** Python (FastAPI / Flask)
**Категория:** CPA-сети, RU-рынок, anti-fraud
**Trigger:** HTTP GET/POST от Admitad (postback при конверсии)
**Источник/шаблон:** Custom; паттерн из Admitad Developers Docs

```python
# admitad_postback_handler.py
# Trigger: GET /admitad/postback?order_id={X}&adm_action_code=sell&tariff={Y}&campaign_code={Z}

from fastapi import FastAPI, Query, HTTPException, Request
import hmac, hashlib, psycopg2, requests

app = FastAPI()

ADMITAD_SECRET = os.environ["ADMITAD_SECRET"]
DB_CONN = os.environ["DATABASE_URL"]

@app.get("/admitad/postback")
async def admitad_postback(
    order_id: str = Query(...),
    adm_action_code: str = Query(...),
    tariff: float = Query(0.0),
    campaign_code: str = Query(...),
    request: Request = None
):
    # 1. HMAC verify (Admitad подписывает postback)
    sig = request.headers.get("X-Admitad-Signature", "")
    expected = hmac.new(ADMITAD_SECRET.encode(), order_id.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        raise HTTPException(403, "Invalid signature")

    # 2. DB lookup: найти заказ в нашей БД
    conn = psycopg2.connect(DB_CONN)
    cur = conn.cursor()
    cur.execute("SELECT id, total, user_id, ip_address FROM orders WHERE external_id=%s", (order_id,))
    row = cur.fetchone()

    if not row:
        # 3. Заказ не найден → reject postback
        return {"status": "rejected", "reason": "order_not_found"}

    order_db_id, total, user_id, ip_address = row

    # 4. Anti-fraud: IP/UA check
    cur.execute("SELECT COUNT(*) FROM orders WHERE ip_address=%s AND created_at > NOW()-INTERVAL '24h'", (ip_address,))
    ip_count = cur.fetchone()[0]
    if ip_count > 5:
        return {"status": "rejected", "reason": "suspicious_ip"}

    # 5. Approve: notify Admitad (через Admitad API)
    admitad_api_url = f"https://api.admitad.com/statistics/actions/{order_id}/approve/"
    requests.post(admitad_api_url, headers={"Authorization": f"Bearer {ADMITAD_TOKEN}"})

    # 6. DB: update conversion record
    cur.execute("""
        INSERT INTO cpa_conversions (order_id, network, tariff, approved_at)
        VALUES (%s, 'admitad', %s, NOW())
    """, (order_id, tariff))
    conn.commit()

    return {"status": "approved"}
```

**Узлы/шаги:** 6 логических шагов — HMAC verify, DB lookup, anti-fraud check, Admitad approve API, DB insert, response
**Стоимость:** VPS ~$5-10/mo; Admitad API бесплатно
**Ссылки:** https://developers.admitad.com/hc/en-us/articles/360002962014 · https://help.admitad.com/ru/article/postbacks

---

### 5.2 CPA Fraud Detection: Admitad Postback + Fingerprint + IP+UA Rule

**Платформа:** Python
**Категория:** CPA-сети, anti-fraud
**Trigger:** Каждый входящий CPA постбек (Admitad, ActionPay, CJ)

```python
# cpa_fraud_detector.py
import hashlib, re
from dataclasses import dataclass
from typing import Optional

DATACENTER_ASN_PREFIXES = ["AS14061", "AS16276", "AS24940"]  # DigitalOcean, OVH, Hetzner
KNOWN_BOT_UA_PATTERNS = [r"(?i)bot|crawler|spider|scraper|headless|phantom|selenium"]

@dataclass
class FraudResult:
    is_fraud: bool
    reasons: list[str]
    risk_score: int  # 0-100

def check_conversion(
    ip: str, user_agent: str, order_id: str,
    click_time: float, conversion_time: float,
    asn: str, country: str
) -> FraudResult:
    reasons = []
    risk_score = 0

    # Rule 1: время конверсии < 30 сек после клика → подозрительно
    if (conversion_time - click_time) < 30:
        reasons.append("conversion_too_fast")
        risk_score += 40

    # Rule 2: датацентровый ASN
    if any(asn.startswith(p) for p in DATACENTER_ASN_PREFIXES):
        reasons.append("datacenter_ip")
        risk_score += 35

    # Rule 3: Bot User-Agent
    for pattern in KNOWN_BOT_UA_PATTERNS:
        if re.search(pattern, user_agent):
            reasons.append("bot_user_agent")
            risk_score += 50
            break

    # Rule 4: IP уже конвертировал за последние 24h (из Redis)
    ip_hash = hashlib.md5(ip.encode()).hexdigest()
    prior_conversions = redis_client.incr(f"ip_conv:{ip_hash}")  # TTL=86400
    if prior_conversions > 3:
        reasons.append("ip_multiple_conversions")
        risk_score += 30

    # Rule 5: geo mismatch (страна клика vs постбека)
    stored_country = redis_client.get(f"click_country:{order_id}")
    if stored_country and stored_country.decode() != country:
        reasons.append("geo_mismatch")
        risk_score += 45

    return FraudResult(
        is_fraud=risk_score >= 60,
        reasons=reasons,
        risk_score=min(risk_score, 100)
    )
```

**Узлы/шаги:** 5 правил + Redis counters + scoring logic
**Стоимость:** Redis ~$0 (self-hosted); Python app ~$5-10/mo VPS
**Ссылки:** Паттерн от: https://fraudlogix.com/blog/cpa-fraud-detection · MaxMind GeoIP2

---

### 5.3 Яндекс.Директ Ретаргетинг Сегмент: Метрика → Яндекс.Аудитории → Директ

**Платформа:** Python (cron job)
**Категория:** Динамический, RU-рынок
**Trigger:** Cron (ежедневно 04:00)

```python
# yandex_retargeting_sync.py
# Синхронизация сегментов: Метрика → Аудитории → Директ

import requests, os

METRIKA_TOKEN = os.environ["YANDEX_METRIKA_TOKEN"]
DIRECT_TOKEN  = os.environ["YANDEX_DIRECT_TOKEN"]
COUNTER_ID    = os.environ["YANDEX_COUNTER_ID"]
CAMPAIGN_ID   = os.environ["YANDEX_CAMPAIGN_ID"]

# Step 1: Получить сегменты из Яндекс.Метрики
def get_metrika_segments():
    r = requests.get(
        f"https://api-metrika.yandex.ru/management/v1/counter/{COUNTER_ID}/segments",
        headers={"Authorization": f"OAuth {METRIKA_TOKEN}"}
    )
    return r.json()["segments"]

# Step 2: Создать/обновить аудиторию в Яндекс.Аудиториях
def upsert_audience(segment_id: str, name: str) -> str:
    payload = {
        "name": name,
        "hashed_type": "not_hashed",
        "content": "metrika_goal",  # тип: из Метрики
        "goals": [{"counter_id": int(COUNTER_ID), "goal_id": int(segment_id)}]
    }
    r = requests.post(
        "https://api-audience.yandex.ru/management/v1/audience",
        json=payload,
        headers={"Authorization": f"OAuth {METRIKA_TOKEN}"}
    )
    return r.json()["audience"]["id"]

# Step 3: Привязать аудиторию к кампании в Директ
def link_to_direct_campaign(audience_id: str):
    payload = {
        "method": "add",
        "params": {
            "RetargetingLists": [{
                "Name": f"Ретаргетинг — аудитория {audience_id}",
                "Rules": [{"Goal": {"Id": int(audience_id), "Type": "AUDIENCE"}, "Operator": "IN"}]
            }]
        }
    }
    requests.post(
        "https://api.direct.yandex.com/json/v5/retargetinglists",
        json=payload,
        headers={"Authorization": f"Bearer {DIRECT_TOKEN}", "Accept-Language": "ru"}
    )

if __name__ == "__main__":
    segments = get_metrika_segments()
    for seg in segments:
        if seg["expression_simplified"]:  # только непустые
            aud_id = upsert_audience(seg["id"], seg["name"])
            link_to_direct_campaign(aud_id)
            print(f"[YANDEX_RETARGETING_SYNC] Synced segment {seg['name']} → audience {aud_id}")
```

**Узлы/шаги:** 3 API-вызова — Метрика (сегменты), Аудитории (create/update), Директ (retargeting list)
**Стоимость:** Python cron ~$0 (на любом VPS); все API Яндекса бесплатны
**Ссылки:** https://yandex.ru/dev/metrika/doc/api2/management/segments/ · https://yandex.ru/dev/audience/doc/api-ref/ · https://yandex.ru/dev/direct/doc/ref-v5/retargetinglists/

---

### 5.4 Frequency Cap Master across Google + Meta + Yandex (Supermetrics → Python → Dashboard)

**Платформа:** Python + Supermetrics API + Google Sheets / Looker Studio
**Категория:** Кросс-канальный, frequency management
**Trigger:** Cron (ежедневно 08:00)

```python
# frequency_cap_monitor.py
# [FREQ_CAP_DEBUG] Мониторинг частоты показов по всем платформам

import requests, pandas as pd
from datetime import date, timedelta

SUPERMETRICS_TOKEN = os.environ["SUPERMETRICS_API_KEY"]
GOOGLE_SHEETS_ID   = os.environ["SHEETS_ID"]

def fetch_frequency_data(platform: str, date_from: str, date_to: str) -> pd.DataFrame:
    """[FREQ_CAP_DEBUG] Запрос из Supermetrics Data Freshness API"""
    payload = {
        "ds_id": platform,  # FA (Facebook Ads) / AW (Google Ads) / YANDEX_DIRECT
        "ds_accounts": [os.environ[f"{platform}_ACCOUNT_ID"]],
        "date_range_type": "custom",
        "start_date": date_from,
        "end_date": date_to,
        "fields": ["Date", "CampaignName", "Impressions", "Reach", "Frequency"],
        "max_rows": 10000
    }
    r = requests.post(
        "https://api.supermetrics.com/enterprise/v2/query/data/json",
        json=payload,
        headers={"Authorization": f"Bearer {SUPERMETRICS_TOKEN}"}
    )
    return pd.DataFrame(r.json()["data"], columns=payload["fields"])

def check_frequency_alerts(df: pd.DataFrame, platform: str, threshold: float = 5.0):
    """[FREQ_CAP_DEBUG] Аудиенции с частотой выше порога → alert"""
    high_freq = df[df["Frequency"] > threshold]
    for _, row in high_freq.iterrows():
        print(f"[FREQ_CAP_DEBUG] ALERT: {platform} — {row['CampaignName']} frequency={row['Frequency']:.1f} > {threshold}")
        # Slack alert или automatic bid decrease

if __name__ == "__main__":
    today = date.today().isoformat()
    week_ago = (date.today() - timedelta(7)).isoformat()
    for platform in ["FA", "AW", "YANDEX_DIRECT"]:
        df = fetch_frequency_data(platform, week_ago, today)
        check_frequency_alerts(df, platform, threshold=5.0)
        # Запись в Google Sheets через gspread
```

**Узлы/шаги:** 4 — Supermetrics query (3 платформы), pandas aggregation, threshold check, Sheets export + Slack alert
**Стоимость:** Supermetrics от $99/mo; Python cron ~$0
**Ссылки:** https://supermetrics.com/blog/google-data-studio-frequency-caps · https://developers.supermetrics.com/

---

### 5.5 YooKassa Сверка CPA-выплат (Python cron)

**Платформа:** Python
**Категория:** CPA-сети, RU-рынок, финансовая сверка
**Trigger:** Cron (еженедельно)

```python
# yookassa_cpa_reconciliation.py
# [YOOKASSA_RECONCILE_DEBUG] Сверка выплат YooKassa с CPA-конверсиями в БД

import requests, psycopg2, csv
from yookassa import Configuration, Payment  # pip install yookassa

Configuration.account_id = os.environ["YOOKASSA_SHOP_ID"]
Configuration.secret_key  = os.environ["YOOKASSA_SECRET_KEY"]

def get_yookassa_payments(date_from: str, date_to: str) -> list:
    """[YOOKASSA_RECONCILE_DEBUG] Получить все успешные платежи за период"""
    payments = []
    cursor = None
    while True:
        params = {"status": "succeeded", "created_at.gte": date_from, "created_at.lt": date_to, "limit": 100}
        if cursor:
            params["cursor"] = cursor
        response = Payment.list(params)
        payments.extend(response.items)
        if not response.next_cursor:
            break
        cursor = response.next_cursor
    return payments

def reconcile_with_cpa(payments: list, db_conn):
    """[YOOKASSA_RECONCILE_DEBUG] Сверить с CPA-конверсиями в Postgres"""
    cursor = db_conn.cursor()
    discrepancies = []

    for p in payments:
        order_id = p.metadata.get("order_id") if p.metadata else None
        if not order_id:
            continue
        # Найти в БД
        cursor.execute("SELECT id, cpa_approved, cpa_network FROM orders WHERE external_id=%s", (order_id,))
        row = cursor.fetchone()
        if not row:
            discrepancies.append({"order_id": order_id, "issue": "not_in_db", "amount": float(p.amount.value)})
        elif not row[1]:  # cpa_approved = False
            discrepancies.append({"order_id": order_id, "issue": "cpa_not_approved", "network": row[2]})

    return discrepancies

if __name__ == "__main__":
    conn = psycopg2.connect(os.environ["DATABASE_URL"])
    payments = get_yookassa_payments("2026-04-11T00:00:00", "2026-04-18T00:00:00")
    print(f"[YOOKASSA_RECONCILE_DEBUG] Fetched {len(payments)} payments from YooKassa")
    issues = reconcile_with_cpa(payments, conn)
    print(f"[YOOKASSA_RECONCILE_DEBUG] Found {len(issues)} discrepancies")
    # Export to Google Sheets или email report
```

**Узлы/шаги:** 3 — YooKassa API paginated fetch, Postgres lookup, discrepancy report export
**Стоимость:** Python cron ~$0; YooKassa API бесплатно
**Ссылки:** https://yookassa.ru/developers/api#get_payment_list · https://github.com/yoomoney/yookassa-sdk-python

---

## Section 6 — Marketing-Automation Platforms (Klaviyo Flows)

### 6.1 Klaviyo: Abandoned Cart Email + SMS Sequence с Dynamic Product Block

**Платформа:** Klaviyo
**Категория:** Динамический, email automation
**Trigger:** Klaviyo metric "Started Checkout" → не выполнено "Placed Order" в течение 1h
**Источник/шаблон:** https://www.klaviyo.com/blog/abandoned-cart-email

**Flow:**
```
Trigger: "Started Checkout" (metric)
    └── Filter: NOT "Placed Order" within 1 hour

Email 1 — "Вы что-то забыли?" (1 час после оставления):
    Template: Dynamic Product Block (Klaviyo loop по cart items)
    {% for item in event.extra.items %}
      <img src="{{ item.ImageURL }}"> {{ item.ProductName }} — ${{ item.Price }}
    {% endfor %}
    CTA: "Вернуться в корзину"

Wait: 24 hours
    └── Filter: NOT "Placed Order" → continue; else → exit flow

Email 2 — "Ваша корзина ещё ждёт" (24 часа):
    Content: Добавить social proof (отзывы) + urgency (limited stock)
    Coupon: {% coupon_code 'CART10' %} — 10% скидка

Wait: 48 hours
    └── Filter: NOT "Placed Order"

SMS — финальный (72 часа, если телефон есть):
    "Ваши товары скоро закончатся. Корзина: {url} — скидка CART10 ещё действует"

Exit: "Placed Order" в любой момент → suppress all remaining messages
```

**Узлы/шаги:** 7 — Trigger, Filter, Email 1, Wait+Filter, Email 2 (с купоном), Wait+Filter, SMS
**Стоимость:** Klaviyo от $20/mo (500 contacts); SMS ~$0.01-0.03/msg
**Ссылки:** https://help.klaviyo.com/hc/en-us/articles/115005082927 · https://www.klaviyo.com/blog/abandoned-cart-email

---

### 6.2 Klaviyo: Browse Abandonment → Dynamic Retargeting Email

**Платформа:** Klaviyo
**Категория:** Динамический
**Trigger:** Klaviyo metric "Viewed Product" → не выполнено "Added to Cart" в течение 4h
**Источник/шаблон:** https://help.klaviyo.com/hc/en-us/articles/360019462431

**Flow:**
```
Trigger: "Viewed Product" (metric от Klaviyo pixel / Shopify integration)
    event.properties: ProductName, ProductID, ImageURL, Price, URL, Categories

Filter: NOT "Added to Cart" within 4 hours
       AND NOT "Placed Order" within 4 hours

Time Filter: Send only 09:00–21:00 (local timezone)

Email — "Вы смотрели этот товар":
    Subject: "Ещё думаете? {{ event.ProductName }} ждёт вас"
    Dynamic block:
        <img src="{{ event.ImageURL }}" width="300">
        <h2>{{ event.ProductName }}</h2>
        <p>Цена: ${{ event.Price }}</p>
        <a href="{{ event.URL }}">Посмотреть снова</a>
    Related Products Block:
        Klaviyo Product Recommendations (ML-based, based on Categories)

Wait: 48 hours
    Filter: NOT "Placed Order"

Email 2 — "Последний шанс на просмотренный товар":
    Add: urgency copy + ratings block

Exit: "Placed Order" или "Added to Cart" → exit
```

**Узлы/шаги:** 6 — Trigger, Filter, Time window, Email 1 (dynamic), Wait+Filter, Email 2
**Стоимость:** Klaviyo от $20/mo
**Ссылки:** https://help.klaviyo.com/hc/en-us/articles/360019462431

---

### 6.3 Klaviyo: Win-Back + Meta Audience Sync (Webhook Integration)

**Платформа:** Klaviyo + Meta (через Klaviyo webhook → n8n)
**Категория:** Кросс-канальный, win-back
**Trigger:** Klaviyo segment "Lapsed 90 Days" (автоматически пересчитывается)
**Источник/шаблон:** https://www.klaviyo.com/blog/win-back-email-campaign

**Flow:**
```
Segment: "Lapsed 90 Days"
    Definition: "Placed Order" is at least once, but NOT within last 90 days

Klaviyo Flow Trigger: Profile joins segment "Lapsed 90 Days"

Email 1 — "Мы скучаем по вам" (Day 0):
    Personalized: first_name, last product purchased, "что нового" block
    No discount (test: with vs without)

Klaviyo Webhook (Day 0): POST → n8n
    → n8n: add to Meta Custom Audience "Win-Back 90d" (retargeting ads)

Wait: 7 days
    Filter: NOT "Placed Order"

Email 2 — "Специальное предложение" (Day 7):
    Coupon: 15% off via {% coupon_code 'WINBACK15' %}

Klaviyo Webhook (Day 7): POST → n8n
    → n8n: increase Meta ad spend для сегмента (bid_modifier +50%)

Wait: 14 days
    Filter: NOT "Placed Order"

Email 3 — "Последний шанс" (Day 21):
    Strong urgency: "Ваша скидка истекает через 48ч"

Klaviyo Webhook (conversion): "Placed Order" → n8n suppression flow
    → Remove from Meta Win-Back audience
    → Reset segment membership
```

**Узлы/шаги:** 9 — Segment trigger, Email 1, Webhook (n8n), Wait+Filter, Email 2, Webhook (n8n bid), Wait+Filter, Email 3, Exit webhook
**Стоимость:** Klaviyo от $20/mo; Meta API бесплатно; n8n ~$0
**Ссылки:** https://www.klaviyo.com/blog/win-back-email-campaign · https://help.klaviyo.com/hc/en-us/articles/115005082827

---

## Russian-Market Playbooks

### RU-1 Admitad Postback Интеграция с Fingerprint-Anti-Fraud

**Платформа:** Python + Redis + Admitad
**Категория:** CPA-сети, RU-рынок
**Trigger:** Admitad S2S postback при конверсии

**Описание:** Интеграция Admitad постбека с многоуровневой проверкой: HMAC-подпись → DB-матч заказа → fingerprint/IP-правила → авто-аппрув или аппрув через Admitad API. Подробная реализация — см. Section 5.1 (шаблон 5.1).

**Ключевые особенности для RU-рынка:**
- Admitad использует собственный формат HMAC (SHA-256 + secret)
- Обязательная проверка `adm_action_code` (sell/lead/confirm)
- Поддержка кириллических символов в order_id (URL encoding)
- Тарифы в RUB → конвертация в USD для отчётности

**Ссылки:** https://help.admitad.com/ru/article/postbacks-dlya-advertajzerov · https://developers.admitad.com/hc/ru

---

### RU-2 ActionPay Postback + Verify Flow

**Платформа:** Python / n8n
**Категория:** CPA-сети, RU-рынок
**Trigger:** ActionPay S2S postback (при конверсии в партнёрской программе)

**Flow:**
```
ActionPay Postback URL:
    GET /actionpay/postback?click_id={click_id}&order_id={order_id}&sum={sum}&currency=RUB&type=sale

Обработчик:
    1. Получить click_id → lookup в Redis (click tracking)
    2. Verfy sum: ActionPay передаёт сумму заказа — проверить в БД
    3. Проверка дедупликации: один order_id = одна выплата
    4. IF valid → POST https://actionpay.ru/statistics/conversions/confirm/
                   {order_id, status: approved}
    5. DB: INSERT into cpa_conversions (network=actionpay, order_id, sum, click_id, confirmed_at)
    6. n8n fanout: уведомить Slack + обновить дашборд
```

**Стоимость:** Python cron/FastAPI ~$0; ActionPay API бесплатно
**Ссылки:** https://help.actionpay.ru/kb/postback-integration · https://actionpay.ru/publisher/api

---

### RU-3 Яндекс.Директ Ретаргетинг Сегменты: API-синхронизация

**Платформа:** Python (cron)
**Категория:** Динамический, RU-рынок, Яндекс
**Trigger:** Cron (ежедневно) — полная реализация в Section 5.3

**Ключевые сегменты для RU e-commerce ретаргетинга:**
- Посетители страниц продуктов (не купившие)
- Добавившие в корзину (не оплатившие)
- Покупатели 90+ дней назад (win-back)
- Высокочастотные покупатели (upsell)

**Особенности Яндекс.Аудиторий:**
- Минимальный размер аудитории для активации: 100 профилей
- Поддерживаемые типы: email-аудитории, Метрика-цели, геосегменты, DMP-данные
- Связь с Директом: через `RetargetingLists` + `AdGroups.RetargetingList`

**Ссылки:** https://yandex.ru/dev/direct/doc/ref-v5/retargetinglists/Add.html · https://yandex.ru/dev/audience/doc/api-ref/

---

### RU-4 Keitaro для RU-трафика: Гео-роутинг + Антибот

**Платформа:** Keitaro (self-hosted)
**Категория:** CPA-сети, RU-трафик, трекинг
**Trigger:** Клик из Яндекс.Директ или MyTarget; полная реализация — Section 4.3

**RU-специфика конфигурации:**
```
Keitaro Traffic Sources — шаблоны для RU:
    - Яндекс.Директ: macro {yclid} для click ID
    - MyTarget: macro {mt_click_id}
    - ВКонтакте Ads: macro {utm_content} (ручной click ID)

Фильтры для антифрода (RU-специфика):
    - ISP blacklist: РосКомНадзор датацентры
    - Region filter: отсечь трафик из регионов вне гео-таргетинга

Offer-ротация для RU CPA-сетей:
    - Admitad: postback URL с {click_id}
    - ActionPay: postback с {action_id}
    - CityAds: S2S с {sub1}
```

**Ссылки:** https://keitaro.io/manual/traffic-sources · https://keitaro.io/manual/filters

---

### RU-5 YooKassa Сверка + Admitad Выплата (Python, полный pipeline)

**Платформа:** Python cron
**Категория:** CPA-сети, RU-рынок, финансы
**Trigger:** Еженедельно по пятницам

**Полный pipeline:**
```
1. YooKassa API: получить все succeeded-платежи за неделю
2. Admitad API: /statistics/sub_ids/?status=approved — одобренные конверсии
3. Сверка:
   - Матч по order_id (metadata.order_id из YooKassa ↔ order_id Admitad)
   - Проверка суммы: YooKassa sum == Admitad sum (допуск ±1%)
   - Непарные YooKassa платежи → alert (возможный фрод)
   - Непарные Admitad конверсии → запрос на reject через API
4. Экспорт:
   - Google Sheets: сводная таблица (period, total_revenue, admitad_commission, delta, discrepancies)
   - Gmail: PDF-отчёт (генерация через reportlab)
   - Telegram-бот: краткий summary (общая сумма, комиссия, кол-во расхождений)
```

Полная реализация YooKassa части — Section 5.5.
**Ссылки:** https://yookassa.ru/developers/api · https://developers.admitad.com/

---

## Global-Market Playbooks

### GL-1 Meta Dynamic Ads: Shopify Catalog → CAPI + Dynamic Creative (End-to-End)

**Платформа:** Meta + Shopify + n8n
**Категория:** Динамический, Meta, Global
**Trigger:** Shopify product update + schedule feed refresh

**Full stack:**
```
1. Shopify Product Feed → Meta Commerce Manager:
   - Автоматический фид через Shopify Meta channel (XML/CSV)
   - Ручное управление через Meta Catalog API

2. Meta Pixel / CAPI events (server-side):
   - ViewContent: product_id, value, currency → ретаргетинг "viewed not purchased"
   - AddToCart: cart contents → более горячая аудитория
   - Purchase: suppress + lookalike seed

3. Dynamic Ad Setup:
   - Ad format: Carousel (до 10 продуктов) или Collection (cover + catalog)
   - Template variables: {{product.name}}, {{product.price}}, {{product.image}}
   - Audience: Website Custom Audiences — "Viewed last 30d, not purchased last 14d"

4. n8n: weekly audience refresh + bid management
5. Klaviyo: email sync с Meta Custom Audiences (Email-to-Ads)
```

Технические детали CAPI — Section 1.1 и 1.2.
**Ссылки:** https://developers.facebook.com/docs/marketing-api/dynamic-product-ads · https://help.shopify.com/en/manual/promoting-marketing/facebook

---

### GL-2 Google Dynamic Remarketing: Merchant Center + GA4 + RLSA (Full Config)

**Платформа:** Google Ads + Merchant Center + GA4
**Категория:** Динамический, Google, Global
**Trigger:** GA4 events + daily Merchant Center sync; полная реализация — Section 1.3

**Config checklist:**
```
Merchant Center:
  ✓ Product feed approved (title, price, availability, image_link, id)
  ✓ Feed auto-fetch: daily от Shopify sitemap или generated XML
  ✓ Product data quality: 0 disapproved items

GA4 + Google Ads link:
  ✓ GA4 audiences imported to Google Ads
  ✓ Remarketing tag: send_to configured for dynamic remarketing
  ✓ ecomm_prodid, ecomm_pagetype, ecomm_totalvalue в dataLayer

Google Ads Campaign:
  ✓ Campaign type: Display / Performance Max
  ✓ Dynamic remarketing enabled (Merchant Center linked)
  ✓ RLSA: bid_modifier +30% для Search (просматривавшие категорию)
  ✓ Audience: "All visitors 30d", "Cart abandoners 7d", "Past purchasers (exclude)"
```

**Ссылки:** https://support.google.com/google-ads/answer/3124536 · https://developers.google.com/google-ads/api/docs/remarketing/overview

---

### GL-3 Criteo Dynamic Product Carousel: Shopify → Criteo (Full Integration)

**Платформа:** Criteo + Shopify + n8n
**Категория:** Динамический, Criteo, Global
**Trigger:** Shopify feed update + weekly refresh; полная реализация — Section 4.5

**Integration steps:**
```
1. Criteo OneTag: установить на сайт (viewProduct, addToCart, transactionConfirmation)
2. Product Feed: XML/CSV в Criteo Feed Spec формате (автоген через n8n — см. 4.5)
3. Campaign Type: Dynamic Retargeting
   - Аудитория: Criteo Engine — автоматически определяет "intenders"
   - Creative: Auto-generated carousel из каталога (до 5 продуктов)
4. Frequency Cap: 15 impressions / user / day (настраивается в Criteo UI)
5. Weekly n8n job: обновить фид, проверить feed health, алерт при ошибках
```

**Ссылки:** https://help.criteo.com/kb/guide/en/integration-overview · https://developers.criteo.com/

---

### GL-4 Impact.com Partner Onboarding + Tracking Automation

**Платформа:** Impact.com + Make.com
**Категория:** CPA-сети, Global
**Trigger:** Partner application form; полная реализация — Section 2.2

**Global-specific notes:**
```
Impact.com Tax Compliance:
  - W-9 (US partners) / W-8BEN (non-US) автоматически запрашиваются при onboarding
  - Payments: ACH (US), SEPA (EU), Payoneer (Global) — конфигурируется в Impact

Multi-currency payout:
  Impact.com поддерживает выплаты в 60+ валютах
  Forex rate: обновляется ежедневно

Fraud prevention (Impact):
  - Affiliate fraud score (встроенный в платформу)
  - IP/device fingerprinting
  - Coupon misuse detection
```

**Ссылки:** https://developer.impact.com/ · https://help.impact.com/en/articles/affiliate-fraud-prevention

---

### GL-5 Klaviyo + Meta Custom Audiences Sync (Email Retargeting — Global)

**Платформа:** Klaviyo + Meta (native integration)
**Категория:** Кросс-канальный, Global
**Trigger:** Klaviyo segment update (real-time) + email-to-ads sync; полная реализация — Section 1.5

**Setup checklist:**
```
Klaviyo ↔ Meta Native Integration:
  1. Klaviyo → Integrations → Facebook Custom Audiences
  2. Authorize: Meta Business Manager + Ad Account
  3. Sync settings:
     - Audience: "Active Subscribers" → Meta Custom Audience "Klaviyo Active"
     - Audience: "Lapsed 90d" → Meta Custom Audience "Klaviyo Win-Back"
     - Audience: "VIP Buyers" → Meta Custom Audience "Klaviyo VIP" (lookalike seed)
  4. Sync frequency: real-time (профиль добавлен/удалён из сегмента)

Meta Ad Setup:
  - Audience: Klaviyo VIP → 1% Lookalike (Global)
  - Audience: Klaviyo Win-Back → Re-engagement campaign
  - Exclusion: Klaviyo Active Buyers → exclude from acquisition

GDPR/Privacy compliance:
  - Klaviyo: double opt-in + consent tracking
  - Meta: data hashing (SHA-256) обязателен
  - CCPA: do-not-sell toggle в Klaviyo
```

**Ссылки:** https://help.klaviyo.com/hc/en-us/articles/115005082327 · https://developers.facebook.com/docs/marketing-api/audiences/guides/custom-audiences

---

## Appendix: Stats

### Сводная таблица всех 30 шаблонов

| # | Название | Платформа | Категория | Trigger | Платформы | Стоимость |
|---|----------|-----------|-----------|---------|-----------|-----------|
| 1.1 | Abandoned Cart: Shopify → Meta CAPI + Klaviyo | n8n | Кросс-канальный | Shopify webhook | Shopify, Meta CAPI, Klaviyo | ~$20+/mo |
| 1.2 | Product View: GA4 → Meta CAPI server-side | n8n | Динамический | GA4 Measurement Protocol | GA4, Meta CAPI, Postgres | ~$0 |
| 1.3 | Google Dynamic Remarketing: Merchant + GA4 → RLSA | n8n | Динамический | Schedule daily | Merchant Center, GA4, Google Ads | ~$0 |
| 1.4 | Cross-Channel Orchestrator: sGTM → Google+Meta+Yandex | n8n + sGTM | Кросс-канальный | sGTM event | Google, Meta, Yandex CAPI | ~$0 |
| 1.5 | Email-to-Ads: Klaviyo → Meta Custom Audience | n8n | Кросс-канальный | Klaviyo webhook | Klaviyo, Meta, Airtable | ~$20+/mo |
| 1.6 | YouTube View → Google Ads Audience | n8n | Кросс-канальный | Schedule weekly | YouTube API, Google Ads | ~$0 |
| 1.7 | Buyer Suppression → All Platforms | n8n | Кросс-канальный | Shopify webhook | Shopify, Meta, Google, Yandex, Klaviyo | ~$20+/mo |
| 1.8 | Win-Back 90d: Klaviyo + Meta + Google | n8n + Klaviyo | Кросс-канальный | Schedule daily | Shopify, Klaviyo, Meta, Google Ads | ~$20+/mo |
| 1.9 | Postback Fan-Out: Multi-CPA (Admitad/ActionPay/CJ) | n8n | CPA-сети | Incoming postback | Admitad, ActionPay, CJ Affiliate | ~$0 |
| 1.10 | Ad Fraud: ClickCease → Blocklist → All Platforms | n8n | Кросс-канальный | ClickCease webhook | ClickCease, Google, Meta, Cloudflare | ~$79+/mo |
| 1.11 | Lookalike Expansion: Buyer → Meta+Yandex+Google LAL | n8n | Кросс-канальный | Schedule weekly | Shopify, Meta, Yandex, Google Ads | ~$0 |
| 1.12 | YML Feed Gen: Яндекс.Директ Dynamic Ads | n8n + Python | Динамический (RU) | Schedule + webhook | Shopify, Яндекс.Директ, S3 | ~$0 |
| 2.1 | Abandoned-Checkout SMS Fallback: 24h → Twilio | Make.com | Кросс-канальный | Klaviyo webhook + 24h | Klaviyo, Twilio | ~$29+/mo |
| 2.2 | Impact.com Partner Onboarding Automation | Make.com | CPA-сети | Form webhook | Impact.com, Gmail, Google Sheets | ~$9+/mo |
| 2.3 | ReferralCandy → HubSpot + GA4 Tracking | Make.com | CPA-сети | ReferralCandy webhook | ReferralCandy, HubSpot, GA4 | ~$58+/mo |
| 2.4 | Dynamic Creative: Creatomate → Meta Dynamic Ads | Make.com | Динамический | Shopify webhook | Shopify, Creatomate, Meta | ~$38+/mo |
| 3.1 | LinkedIn Page Visitor Retargeting (Weekly) | Zapier | Кросс-канальный | Schedule weekly | LinkedIn Ads API, Google Sheets | ~$20+/mo |
| 3.2 | Offline Conversions: CRM → Google Ads + Yandex | Zapier | Кросс-канальный | Schedule nightly | HubSpot, Google Ads, Yandex | ~$20+/mo |
| 3.3 | CPA Payout Reconciliation: Stripe + YooKassa | Zapier | CPA-сети | Schedule weekly | Admitad, Stripe, YooKassa, Sheets | ~$20+/mo |
| 4.1 | Voluum Traffic Redirect + Split Test | Voluum | CPA-сети | Click (any channel) | Voluum Rule Engine | ~$149+/mo |
| 4.2 | RedTrack: Traffic Source + Offer + Postback | RedTrack | CPA-сети | Click | RedTrack, Meta/Google | ~$124+/mo |
| 4.3 | Keitaro Geo-Based Offer Routing (RU Traffic) | Keitaro | CPA-сети (RU) | Click (Yandex/MyTarget) | Keitaro, Admitad, ActionPay | ~$25+/mo |
| 4.4 | Binom Self-Host + Postback Aggregation | Binom | CPA-сети | Click | Binom, CPA networks | ~$69+/mo |
| 4.5 | Criteo Dynamic Product Carousel: Shopify | Criteo + n8n | Динамический | Schedule weekly | Shopify, Criteo, S3 | ~$1+/mo |
| 5.1 | Admitad Conversion Verify: Postback + DB Match | Python | CPA-сети (RU) | HTTP postback | Admitad API, Postgres | ~$5+/mo |
| 5.2 | CPA Fraud Detection: IP+UA+Fingerprint Rules | Python | CPA-сети | HTTP postback | Redis, custom rules | ~$5+/mo |
| 5.3 | Яндекс.Директ Ретаргетинг: Метрика → Аудитории → Директ | Python | Динамический (RU) | Cron daily | Метрика, Аудитории, Директ API | ~$0 |
| 5.4 | Frequency Cap Monitor: Google+Meta+Yandex | Python | Кросс-канальный | Cron daily | Supermetrics, 3 платформы | ~$99+/mo |
| 5.5 | YooKassa CPA Reconciliation | Python | CPA-сети (RU) | Cron weekly | YooKassa, Admitad, Postgres | ~$5+/mo |
| 6.1 | Klaviyo: Abandoned Cart Email + SMS Sequence | Klaviyo | Динамический | Metric trigger | Klaviyo, Twilio (SMS) | ~$20+/mo |
| 6.2 | Klaviyo: Browse Abandonment → Dynamic Email | Klaviyo | Динамический | Metric trigger | Klaviyo | ~$20+/mo |
| 6.3 | Klaviyo: Win-Back + Meta Audience Sync | Klaviyo + Meta | Кросс-канальный | Segment join | Klaviyo, Meta, n8n | ~$20+/mo |

### По платформам

| Платформа | Кол-во шаблонов |
|-----------|----------------|
| n8n | 12 |
| Make.com | 4 |
| Zapier | 3 |
| Tracker-native (Voluum/RedTrack/Keitaro/Binom/Criteo) | 5 |
| Custom Python | 5 |
| Klaviyo | 3 |
| **Итого** | **32** |

### По категориям

| Категория | Кол-во |
|-----------|--------|
| Кросс-канальный | 12 |
| Динамический | 11 |
| CPA-сети | 9 |

### RU vs Global

| Рынок | Кол-во |
|-------|--------|
| RU-специфичные (Яндекс, Admitad, ActionPay, YooKassa, Keitaro) | 7 |
| Global-специфичные (Meta, Google, Criteo, Impact.com, LinkedIn) | 7 |
| Универсальные (работают на обоих рынках) | 18 |

### Стек интеграций (уникальные платформы)

**Ad Platforms:** Meta (CAPI + Marketing API), Google Ads, Яндекс.Директ, LinkedIn Ads, Criteo, YouTube  
**Data / Analytics:** GA4, Яндекс.Метрика, Supermetrics  
**CPA Networks:** Admitad, ActionPay, CJ Affiliate, Impact.com, ReferralCandy  
**Trackers:** Voluum, RedTrack, Keitaro, Binom  
**Email / SMS:** Klaviyo, Twilio  
**Payments:** Stripe, YooKassa  
**E-commerce:** Shopify, Яндекс.Маркет YML  
**Creative:** Creatomate  
**Fraud:** ClickCease, кастомные Python-правила  
**Infrastructure:** Postgres, Redis, S3, Docker  
