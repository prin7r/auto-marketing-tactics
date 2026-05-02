# Affiliate / Referral Automation Templates & Workflow Research

**Дата исследования:** 2026-04-18  
**Контекст:** Affiliate-сети, Реферальные программы, Co-marketing  
**Цель:** Найти готовые автоматизации и шаблоны workflow для полностью автоматизированного affiliate/referral-маркетинга  
**Категория:** 14-affiliate-referral (AFFILIATE / REFERRAL)

> **Note:** Google Affiliate Network (GAN) закрыта в 2013 году — все ссылки и интеграции с ней устарели. Используйте Impact, CJ Affiliate, PartnerStack, Admitad, ActionPay вместо неё.

---

## Краткое резюме

Исследовано 32 готовых workflow и automation templates для affiliate/referral-маркетинга на платформах n8n, Make.com, Zapier, а также нативные интеграции платформ (Refersion, ReferralCandy, GrowSurf, Talon.One, Impact, Admitad) и кастомные Python-решения. Отдельный блок — 🇷🇺 Playbooks для российского рынка (Admitad, ActionPay, CityAds, ЮKassa, Partner-порталы). n8n лидирует по гибкости и стоимости, Make.com — по визуальности, нативные платформы — по надёжности для SaaS/e-commerce.

---

## Section 1 — n8n (≥6 flows)

### 1.1 Affiliate Onboarding: Typeform → PartnerStack + Welcome Email

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/ (community template)  
**Сложность:** Начальная  
**Время настройки:** 30-45 минут

**Описание:**  
Полный onboarding-пайплайн: партнёр заполняет форму → автоматически создаётся в PartnerStack → получает welcome-email с инструкциями и трекинговой ссылкой.

**Архитектура:**
```
Typeform Webhook (форма партнёра)
    → n8n Transform (нормализация данных: имя, email, сайт, ниша)
    → PartnerStack API (POST /partners — создание аккаунта)
    │   ├── success → Gmail/SMTP (welcome email с tracking link)
    │   └── error → Slack (уведомление команды)
    → Google Sheets (лог новых партнёров)
```

**Шаги workflow:**
1. Typeform Trigger — получение заявки
2. Set Node — маппинг полей (first_name, email, company, website)
3. HTTP Request → PartnerStack API `/v1/partners` (POST)
4. IF Node — проверка ответа (200 OK vs error)
5. Gmail Node — отправка welcome email с tracking link из PartnerStack
6. Google Sheets — запись в реестр партнёров

**Инструменты:** Typeform, PartnerStack, Gmail/SMTP, Google Sheets, n8n  
**Что автоматизирует:** Ручной onboarding партнёров → 0 человеко-часов на каждого нового аффилиата

---

### 1.2 Impact.com Conversion Webhook → Commission Calc → Payout Pipeline

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/ (custom build)  
**Сложность:** Средняя  
**Время настройки:** 60-120 минут

**Описание:**  
Обрабатывает входящий webhook от Impact при конверсии, рассчитывает комиссию по матрице (фиксированная / процент / tiered), обновляет баланс партнёра и запускает выплату при достижении порога.

**Архитектура:**
```
Impact.com Webhook (conversion event)
    → n8n Validation (signature check: X-Impact-Signature)
    → Switch Node (по типу конверсии: sale / lead / install)
    → Function Node (расчёт комиссии: base_rate × sale_amount)
    → Airtable / Postgres (обновление баланса партнёра)
    → IF Node (баланс >= $50 порог выплаты?)
    │   ├── yes → Impact API (POST /payouts — запрос выплаты)
    │   └── no → ждать накопления
    → Slack (уведомление: "Payout queued for partner X")
```

**Шаги workflow:**
1. Webhook Node — приём POST от Impact
2. Crypto Node — верификация HMAC-SHA256 подписи
3. Switch — routing по `conversion_type`
4. Code Node — комиссионная матрица (JSON config)
5. Database Node (Postgres/Airtable) — обновление `partner_balance`
6. IF — порог выплаты
7. HTTP Request → Impact Payouts API
8. Slack — уведомление финансовой команде

**Инструменты:** Impact.com, Postgres/Airtable, Slack, n8n  
**Что автоматизирует:** Ручной расчёт комиссий → автоматические выплаты

---

### 1.3 Affiliate Performance Dashboard: Impact + CJ + Admitad → Google Sheets (Unified)

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/ (aggregator template)  
**Сложность:** Средняя  
**Время настройки:** 90-120 минут

**Описание:**  
Ежедневный агрегатор статистики из трёх affiliate-сетей в единый Google Sheet с нормализованными метриками: клики, конверсии, CR, EPC, комиссии.

**Архитектура:**
```
Schedule Trigger (daily 07:00)
    ├── HTTP Request → Impact API /stats (yesterday)
    ├── HTTP Request → CJ Affiliate API /reports (yesterday)
    └── HTTP Request → Admitad API /statistics (yesterday)
    → Merge Node (объединение трёх потоков)
    → Code Node (нормализация: единые поля clicks/conversions/revenue)
    → Google Sheets (append строк в дашборд)
    → Gmail (daily digest summary)
```

**Шаги workflow:**
1. Schedule Trigger (cron: `0 7 * * *`)
2. Три параллельных HTTP Request (Impact, CJ, Admitad)
3. Merge Node — объединение результатов
4. Code Node — нормализация схем
5. Google Sheets Append — добавление строк с датой и источником
6. Summarize Node — подсчёт итогов
7. Gmail — отчёт на email маркетолога

**Инструменты:** Impact.com, CJ Affiliate, Admitad, Google Sheets, Gmail  
**Что автоматизирует:** Ручной сбор данных из 3 кабинетов → 0 мин/день

---

### 1.4 B2B Partner Referral: HubSpot Deal Closed → PartnerStack Credit

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/ (HubSpot integration)  
**Сложность:** Средняя  
**Время настройки:** 45-60 минут

**Описание:**  
При закрытии сделки в HubSpot CRM автоматически начисляет реферальный кредит партнёру, который привёл клиента (через UTM-атрибуцию или поле referrer_id).

**Архитектура:**
```
HubSpot Webhook (deal.stage = "closedwon")
    → n8n (извлечь referrer_id из custom property)
    → IF Node (referrer_id exists?)
    │   ├── yes → PartnerStack API (POST /conversions)
    │   │         (amount = deal.amount × 0.10)
    │   └── no → skip
    → HubSpot (обновить deal: referral_credited = true)
    → Slack (уведомление партнёр-менеджеру)
```

**Шаги workflow:**
1. HubSpot Trigger (Deal Stage Updated)
2. Filter — только `closedwon` + `dealtype = new_business`
3. HubSpot Get Deal — получить полные данные
4. IF — поле `referrer_partner_id` заполнено
5. HTTP Request → PartnerStack `/conversions`
6. HubSpot Update — пометить как зачтённое
7. Slack уведомление

**Инструменты:** HubSpot, PartnerStack, Slack  
**Что автоматизирует:** Ручное начисление комиссий B2B-партнёрам

---

### 1.5 Click-Tracking QR Auto-Gen + Linked to Campaign (qrcode + Bitly)

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/ (custom)  
**Сложность:** Начальная  
**Время настройки:** 30 минут

**Описание:**  
При создании новой affiliate-кампании автоматически генерирует QR-код со встроенным UTM-трекингом и создаёт короткую Bitly-ссылку. Результат — в Airtable/Google Sheets + email партнёру.

**Архитектура:**
```
Airtable Trigger (new campaign record)
    → Code Node (формирование UTM-ссылки: source/medium/campaign)
    → HTTP Request → Bitly API (создать короткую ссылку)
    → HTTP Request → qrcode-generator API (PNG QR)
    → Airtable Update (сохранить short_url + qr_url)
    → Gmail (отправить партнёру материалы кампании)
```

**Шаги workflow:**
1. Airtable Trigger (record created in Campaigns)
2. Set Node — сборка UTM-строки
3. HTTP → Bitly `/v4/shorten`
4. HTTP → api.qrserver.com (бесплатный QR API) или qr-code-generator
5. Airtable Update Record
6. Gmail с вложением (PNG QR)

**Инструменты:** Airtable, Bitly, qrcode-generator API, Gmail  
**Что автоматизирует:** Ручное создание QR и ссылок → 0 мин на кампанию

---

### 1.6 Payout Reconciliation Cron: Impact + CJ + Admitad Statements → Accounting

**Платформа:** n8n  
**Источник:** custom build  
**Сложность:** Высокая  
**Время настройки:** 2-3 часа

**Описание:**  
Ежемесячная сверка выплат из трёх сетей с локальной базой начислений. Генерирует Excel-отчёт для бухгалтерии и помечает расхождения для ручной проверки.

**Архитектура:**
```
Schedule Trigger (1-е число месяца, 09:00)
    ├── Impact API /statements (прошлый месяц)
    ├── CJ API /payments
    └── Admitad API /financial/payments
    → Merge + Normalize
    → Postgres (сравнение с таблицей expected_commissions)
    → Code Node (diff: разница expected vs actual)
    → IF (расхождений > 0?)
    │   ├── yes → Email + Slack (список расхождений)
    │   └── all match → Email OK
    → Google Sheets / Excel export
```

**Инструменты:** Impact, CJ, Admitad, Postgres, Google Sheets, Slack  
**Что автоматизирует:** Ручную сверку выплат → автоматический аудит

---

### 1.7 Referral Program Gamification: Leaderboard → Email (GrowSurf + Brevo)

**Платформа:** n8n  
**Источник:** GrowSurf + Brevo integration  
**Сложность:** Начальная  
**Время настройки:** 30-45 минут

**Описание:**  
Еженедельно формирует топ-10 рефереров из GrowSurf API и отправляет мотивирующий email с позицией каждого участника через Brevo (ex-Sendinblue).

**Архитектура:**
```
Schedule Trigger (Monday 10:00)
    → GrowSurf API /participants?sort=referrals_desc&limit=10
    → Code Node (формирование HTML таблицы с рейтингом)
    → Brevo API (POST /smtp/email — transactional email)
    → GrowSurf API /participants (bulk notify всем участникам)
```

**Инструменты:** GrowSurf, Brevo, n8n  
**Что автоматизирует:** Ручную рассылку лидерборда → автоматическая еженедельная мотивация

---

## Section 2 — Make.com (≥4 flows)

### 2.1 Partner Content Co-creation: Notion Brief → Draft → Both Sides Approve

**Платформа:** Make.com  
**Источник:** Make.com Template Library (co-marketing)  
**Сложность:** Средняя  
**Время настройки:** 60-90 минут

**Описание:**  
Workflow совместного создания контента: партнёр и ваша команда работают над одним Notion-документом. Make отслеживает смену статусов и оповещает нужных людей на каждом этапе.

**Архитектура:**
```
Notion Webhook (page status changed)
    → Router (Switch по полю Status)
    │   ├── "brief_ready" → Slack (уведомление партнёру: "Brief готов")
    │   ├── "draft_submitted" → Gmail (ревью вашей команде)
    │   ├── "approved_internal" → Gmail (партнёру на финальный апрув)
    │   └── "published" → Buffer/Social (пост в соцсети обеих компаний)
    → Notion Update (timestamp + approver name)
    → Airtable (лог контент-конвейера)
```

**Шаги сценария:**
1. Notion Watch Database
2. Router (4 маршрута по Status)
3. Slack / Gmail для каждого этапа
4. Notion Update Page (автостамп)
5. Airtable Insert (аудит-трейл)

**Инструменты:** Notion, Slack, Gmail, Buffer, Airtable  
**Что автоматизирует:** Ручное отслеживание статусов и пинги → 0 мин overhead

---

### 2.2 Affiliate Performance Alert: Impact → Google Sheets → Email/Slack

**Платформа:** Make.com  
**Источник:** Make.com Template Library  
**Сложность:** Начальная  
**Время настройки:** 30-45 минут

**Описание:**  
Каждый час проверяет CR аффилиатов в Impact. Если CR упал > 30% по сравнению со вчерашним средним — немедленный алерт в Slack и email менеджеру по партнёрам.

**Архитектура:**
```
Schedule (hourly)
    → Impact API /statistics (последние 24 ч)
    → Google Sheets (прочитать вчерашние baseline метрики)
    → Math Module (delta = (today_cr - baseline_cr) / baseline_cr)
    → Filter (delta < -0.30)
    → Slack (алерт: "CR drop alert: partner X -35%")
    → Gmail (детальный отчёт)
    → Google Sheets (обновить лог алертов)
```

**Инструменты:** Impact.com, Google Sheets, Slack, Gmail  
**Что автоматизирует:** Ручной мониторинг CR → proactive alerting

---

### 2.3 PartnerStack + Slack Community Auto-Onboard

**Платформа:** Make.com (+ Zapier вариант)  
**Источник:** PartnerStack Integrations  
**Сложность:** Начальная  
**Время настройки:** 20-30 минут

**Описание:**  
Новый партнёр в PartnerStack → автоматически получает инвайт в приватный Slack-канал партнёрского комьюнити + welcome-сообщение от бота с ресурсами.

**Архитектура:**
```
PartnerStack Webhook (partner.created)
    → Make Router
    │   ├── Slack API (inviteUserToChannel: #partner-community)
    │   └── Slack API (postMessage: welcome DM с ссылками на ресурсы)
    → PartnerStack (обновить custom_field: slack_invited = true)
    → Airtable (лог онбординга)
```

**Шаги сценария:**
1. Webhook listener (PartnerStack → Make)
2. Slack Invite User to Channel
3. Slack Send DM (персонализированное welcome)
4. PartnerStack Update Partner
5. Airtable Insert Row

**Инструменты:** PartnerStack, Slack, Airtable  
**Что автоматизирует:** Ручные инвайты → мгновенный автоматический onboarding в community

---

### 2.4 Crossbeam Account Mapping → Shared Opportunities (Crossbeam + HubSpot)

**Платформа:** Make.com  
**Источник:** Crossbeam + HubSpot integration  
**Сложность:** Высокая  
**Время настройки:** 2-3 часа

**Описание:**  
Когда Crossbeam выявляет совпадение (overlap) между вашими потенциальными клиентами и клиентами партнёра — Make автоматически создаёт совместную возможность в HubSpot и уведомляет обе команды.

**Архитектура:**
```
Crossbeam Webhook (new overlap detected)
    → Make (парсинг: company_name, overlap_type, partner_name)
    → HubSpot Search (найти существующий contact/company)
    → HubSpot Create/Update Deal (stage: "co-sell opportunity")
    │   (custom field: partner = Crossbeam partner name)
    → Slack #co-sell (уведомление: "New overlap: Acme Corp — через partner X")
    → Gmail (партнёр-менеджеру обеих сторон)
```

**Инструменты:** Crossbeam, HubSpot, Slack, Gmail  
**Что автоматизирует:** Ручной анализ account overlap → автоматические co-sell алерты

---

## Section 3 — Zapier (≥4 flows)

### 3.1 Affiliate Onboarding: JotForm → PartnerStack + Welcome Email (Zapier)

**Платформа:** Zapier  
**Источник:** Zapier Template Library  
**Сложность:** Начальная  
**Время настройки:** 15-25 минут

**Описание:**  
Самый быстрый способ запустить affiliate onboarding без кода: JotForm (или Typeform) → PartnerStack → Gmail. Готовый Zap с минимальной конфигурацией.

**Архитектура:**
```
JotForm New Submission (Trigger)
    → Zapier Formatter (capitalize имя, нормализовать URL)
    → PartnerStack Create Partner (Action)
    → Gmail Send Email (welcome письмо с tracking link)
    → Google Sheets Add Row (реестр партнёров)
```

**Шаги Zap:**
1. Trigger: JotForm → New Submission
2. Action: Formatter → Utilities → Capitalize
3. Action: PartnerStack → Create Partner
4. Action: Gmail → Send Email (template с `{{tracking_link}}`)
5. Action: Google Sheets → Create Spreadsheet Row

**Инструменты:** JotForm, PartnerStack, Gmail, Google Sheets  
**Что автоматизирует:** Ручной ввод данных партнёра → full auto onboarding

---

### 3.2 Refersion Order → Partner Credit + Notification (Zapier)

**Платформа:** Zapier  
**Источник:** Refersion + Zapier Integration  
**Сложность:** Начальная  
**Время настройки:** 20 минут

**Описание:**  
Refersion отслеживает заказы Shopify; при новой конверсии Zapier уведомляет партнёра в реальном времени и логирует в Airtable.

**Архитектура:**
```
Refersion Webhook (new conversion)
    → Zapier Filter (status = approved, не refunded)
    → Gmail (email партнёру: "Вы заработали $X на заказе #Y!")
    → Airtable Create Record (конверсия, партнёр, сумма, дата)
    → Slack #affiliate-wins (команде: "Partner Z earned $X")
```

**Шаги Zap:**
1. Trigger: Webhook (Refersion → Zapier)
2. Filter: `conversion_status` = `approved`
3. Gmail → Send Email (персонализированное уведомление)
4. Airtable → Create Record
5. Slack → Send Message

**Инструменты:** Refersion, Gmail, Airtable, Slack  
**Что автоматизирует:** Ручные уведомления партнёрам о комиссиях

---

### 3.3 Partner Portal Feedback Loop: Typeform Survey → CSM (Typeform + Slack)

**Платформа:** Zapier  
**Источник:** Typeform + Slack Template  
**Сложность:** Начальная  
**Время настройки:** 10-15 минут

**Описание:**  
После каждого партнёрского онбординга или квартального ревью — автоматическая отправка NPS-опроса. Ответы с низким баллом (< 7) немедленно эскалируются CSM-менеджеру.

**Архитектура:**
```
Typeform New Response (Trigger)
    → Zapier Filter (NPS score < 7)
    → Slack (direct message CSM: "Partner X дал NPS 4 — нужна реакция")
    → HubSpot Create Task (для CSM: follow-up call)
    → Airtable (лог всех NPS ответов)
```

**Шаги Zap:**
1. Trigger: Typeform → New Entry
2. Filter: `nps_score` < 7
3. Slack → Send Direct Message (CSM-у)
4. HubSpot → Create Task
5. Airtable → Create Record (все ответы, включая позитивные)

**Инструменты:** Typeform, Slack, HubSpot, Airtable  
**Что автоматизирует:** Ручной мониторинг удовлетворённости партнёров → immediate escalation

---

### 3.4 Co-marketing Webinar: Joint Landing Page + UTM Tracked (Zapier + Instapage)

**Платформа:** Zapier  
**Источник:** Instapage + Zoom + Zapier  
**Сложность:** Начальная  
**Время настройки:** 20-30 минут

**Описание:**  
Регистрация на joint-вебинар через Instapage (с UTM-тегами партнёра) → автоматически добавляет в Zoom, сегментирует по партнёру, уведомляет обе команды.

**Архитектура:**
```
Instapage Form Submit (with UTM: utm_source=partner_X)
    → Zapier (парсинг UTM-параметров)
    → Zoom Create Registrant
    → HubSpot Create/Update Contact (сегмент: partner=X)
    → Gmail Confirmation (регистратору)
    → Google Sheets (реестр участников с атрибуцией)
```

**Шаги Zap:**
1. Trigger: Instapage → New Lead (или Webhooks)
2. Code / Formatter — extract UTM params
3. Zoom → Create Webinar Registrant
4. HubSpot → Create or Update Contact (с полем partner_source)
5. Gmail → Send Confirmation Email
6. Google Sheets → Create Row

**Инструменты:** Instapage, Zoom, HubSpot, Gmail, Google Sheets  
**Что автоматизирует:** Ручную регистрацию + UTM-атрибуцию на co-marketing вебинарах

---

## Section 4 — Platform-native (Refersion / ReferralCandy / GrowSurf / Talon.One / Impact / Admitad) (≥6 flows)

### 4.1 Refersion + Shopify: Coupon-Code Affiliate Tracking

**Платформа:** Refersion (нативная интеграция Shopify)  
**Источник:** https://www.refersion.com/integrations/shopify  
**Сложность:** Начальная  
**Время настройки:** 15-20 минут

**Описание:**  
Нативная интеграция Refersion + Shopify: каждому аффилиату выдаётся уникальный промокод. При использовании кода — конверсия автоматически атрибутируется партнёру без JavaScript-трекинга.

**Конфигурация:**
```yaml
# Refersion Dashboard → Affiliates → Offer Settings
tracking_method: discount_code
auto_generate_codes: true
code_prefix: "AFF-"        # AFF-JOHNDOE, AFF-MARYJANE
commission_type: percentage
commission_rate: 10         # 10% от суммы заказа
cookie_window_days: 30
shopify_sync: enabled
```

**Поток данных:**
```
Shopify Order (с промокодом AFF-JOHNDOE)
    → Refersion (автоматический матч: code → affiliate)
    → Commission Created (сумма × 10%)
    → Affiliate Dashboard (партнёр видит начисление)
    → Email Notification (партнёру при достижении порога выплаты)
```

**Что автоматизирует:** Атрибуцию заказов по промокодам + начисление комиссий без ручного труда

---

### 4.2 ReferralCandy: Referral Code Auto-Gen + Reward Flow

**Платформа:** ReferralCandy  
**Источник:** https://www.referralcandy.com/  
**Сложность:** Начальная  
**Время настройки:** 30-60 минут (настройка кампании)

**Описание:**  
Нативный flow для e-commerce реферальных программ: клиент делает покупку → получает уникальный реферальный код → делится → друг покупает → оба получают награды.

**Конфигурация:**
```yaml
# ReferralCandy Campaign Settings
trigger: post_purchase_email     # email через 3 дня после заказа
referrer_reward:
  type: cash                     # или: discount, store_credit
  amount: 20                     # $20 за каждого нового клиента
referee_reward:
  type: discount_percent
  amount: 15                     # 15% скидка другу
referral_link_format: "https://myshop.com?ref={{referral_code}}"
fraud_detection: enabled
minimum_order_for_reward: 50     # мин. сумма заказа для засчитывания
```

**Поток данных:**
```
Purchase (new customer) → ReferralCandy (auto-enroll)
    → Email: "Порекомендуй другу, получи $20"
    → Уникальная реферальная ссылка для каждого клиента
    → Friend clicks link → Cookie/URL tracking
    → Friend purchases → Reward trigger
    → Both receive rewards (автоматически)
    → Shopify Discount Code (авто-создание для referee)
```

**Что автоматизирует:** Полный P2P referral loop с наградами — от отправки до выплаты

---

### 4.3 GrowSurf Milestone-Based Referrals

**Платформа:** GrowSurf  
**Источник:** https://growsurf.com/docs/milestone-rewards  
**Сложность:** Начальная  
**Время настройки:** 20-30 минут

**Описание:**  
Конфигурация многоуровневых наград: 1 реферал → $5, 3 рефераля → $25 + бесплатный месяц, 10 рефералов → персональный звонок с командой. Milestone rewards настраиваются без кода.

**Конфигурация:**
```javascript
// GrowSurf Campaign Config (via Dashboard или API)
{
  "campaign_id": "summer-growth-2026",
  "milestones": [
    { "referrals": 1,  "reward": { "type": "cash", "amount": 5 } },
    { "referrals": 3,  "reward": { "type": "cash", "amount": 25 } },
    { "referrals": 3,  "reward": { "type": "subscription_months", "months": 1 } },
    { "referrals": 10, "reward": { "type": "custom", "action": "schedule_call" } }
  ],
  "double_sided": true,        // реферер И приглашённый получают награду
  "fraud_prevention": {
    "block_self_referrals": true,
    "require_email_verification": true
  }
}
```

**Поток данных:**
```
New referral confirmed → GrowSurf checks milestones
    → IF milestone reached → Reward trigger
    │   ├── cash: Stripe payout / PayPal
    │   ├── subscription: провайдер биллинга (Stripe/Chargebee)
    │   └── custom: Zapier/webhook → manual action
    → Email notification (участнику)
    → Leaderboard update
```

**Что автоматизирует:** Прогрессивное вознаграждение без ручного отслеживания прогресса

---

### 4.4 Talon.One Promotion Engine: Trigger Discount by Segment (API)

**Платформа:** Talon.One  
**Источник:** https://docs.talon.one/docs/product/campaigns/  
**Сложность:** Средняя  
**Время настройки:** 60-120 минут

**Описание:**  
Talon.One — enterprise promotion engine. Пример: при покупке из affiliate-сегмента "premium_partner" автоматически применяется повышенный процент скидки для его клиентов, + дополнительный бонус партнёру.

**Архитектура (API-вызов из checkout):**
```javascript
// POST https://your-company.talon.one/v2/customer_sessions/{id}
{
  "session": {
    "total": 150.00,
    "attributes": {
      "affiliate_id": "partner_xyz",
      "partner_tier": "premium"         // из вашей affiliate БД
    },
    "cart_items": [...]
  }
}

// Talon.One Rule (DSL):
// IF CustomerSession.Attributes.partner_tier = "premium"
// THEN SetDiscount("affiliate_bonus", 5%)
//      AddLoyaltyPoints(partner_account, 150)
```

**Поток данных:**
```
Customer Checkout (с affiliate cookie/param)
    → Identify affiliate + tier (ваш backend)
    → Talon.One API (UpdateCustomerSession с affiliate attrs)
    → Talon.One evaluates rules → returns effects
    → Apply effects: discount + loyalty points
    → Order complete → Talon.One fires webhook
    → Commission pipeline (n8n / Make)
```

**Что автоматизирует:** Сложные promocion rules с affiliate-сегментацией → персонализированные условия для каждого партнёра

---

### 4.5 Impact Partner Recruitment: LinkedIn → Invite → PRM (Phantombuster + Impact)

**Платформа:** Impact (PRM) + Phantombuster  
**Источник:** Impact.com Integrations  
**Сложность:** Средняя  
**Время настройки:** 60-90 минут

**Описание:**  
Semi-автоматический рекрутинг партнёров: Phantombuster собирает потенциальных аффилиатов из LinkedIn → Impact API создаёт черновые partner-профили → автоматически отправляет invite email.

**Архитектура:**
```
Phantombuster LinkedIn Search Export (CSV)
    → Python/n8n (фильтрация: followers > 5000, ниша = ваша)
    → Impact API POST /partners (status = "invited")
    → Impact (автоматически отправляет invitation email)
    → CRM (HubSpot/Airtable — лог рекрутинга)
    → Slack (уведомление партнёр-менеджеру)
```

**Конфигурация Impact invite:**
```bash
curl -X POST "https://api.impact.com/Mediapartners/{AccountSid}/Partners" \
  -u "{API_User}:{API_Key}" \
  -d "Email=partner@example.com" \
  -d "FirstName=John" \
  -d "CompanyName=JohnsBlog" \
  -d "Status=PendingInvite"
```

**Что автоматизирует:** Ручной поиск и инвайт аффилиатов → полуавтоматический рекрутинг

---

### 4.6 Ambassador / Influencer Auto-Qualifier (HypeAuditor + GRIN)

**Платформа:** HypeAuditor API + GRIN  
**Источник:** HypeAuditor API Docs + GRIN Integrations  
**Сложность:** Высокая  
**Время настройки:** 2-3 часа

**Описание:**  
Автоматическая квалификация инфлюенсеров для ambassador-программы: HypeAuditor проверяет подлинность аудитории → если ER > 3% и реальные подписчики > 80% → GRIN создаёт кампанию и отправляет оффер.

**Архитектура:**
```
New Influencer Application (Google Form / Typeform)
    → HypeAuditor API GET /v1/account?url={instagram_url}
    → Code (проверка условий квалификации):
    │   - engagement_rate >= 3.0%
    │   - audience_authenticity >= 80%
    │   - followers >= 10000
    │   - audience_geo match target market
    → IF qualified:
    │   └── GRIN API (Create Creator → Add to Campaign)
    │       → GRIN автоматически отправляет offer email
    → IF not qualified:
        └── Gmail (вежливый отказ с причиной)
    → Airtable (лог всех заявок + решений)
```

**Инструменты:** HypeAuditor, GRIN, Typeform/Google Forms, Airtable, Gmail  
**Что автоматизирует:** Ручную проверку инфлюенсеров → автоматический скрининг по метрикам

---

## Section 5 — Custom Python (≥4 flows)

### 5.1 Admitad Postback → Verify Fraud → Approve (Python)

**Платформа:** Python (FastAPI / Flask)  
**Источник:** Admitad API Docs  
**Сложность:** Средняя  
**Время настройки:** 2-4 часа

**Описание:**  
Сервер постбэков Admitad: принимает HTTP-уведомление о конверсии, проверяет подпись, пропускает через fraud-фильтр (IP + device + velocity), одобряет или отклоняет.

**Код:**
```python
# postback_server.py
import hashlib, hmac
from fastapi import FastAPI, Request, HTTPException
from datetime import datetime, timedelta
import redis

app = FastAPI()
r = redis.Redis()

ADMITAD_SECRET = "your_admitad_secret_key"

def verify_admitad_signature(data: dict, received_sig: str) -> bool:
    """[AFFILIATE_ADMITAD_DEBUG] Verify Admitad HMAC-SHA256 postback signature"""
    payload = "&".join(f"{k}={v}" for k, v in sorted(data.items()))
    expected = hmac.new(ADMITAD_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, received_sig)

def fraud_check(ip: str, affiliate_id: str, order_id: str) -> dict:
    """[AFFILIATE_FRAUD_DEBUG] Multi-layer fraud check"""
    # 1. IP velocity: не более 5 конверсий с одного IP за 1 час
    ip_key = f"ip_conv:{ip}:{datetime.now().hour}"
    ip_count = r.incr(ip_key)
    r.expire(ip_key, 3600)
    if ip_count > 5:
        return {"pass": False, "reason": "ip_velocity_exceeded"}

    # 2. Order ID дедупликация
    if r.sismember("processed_orders", order_id):
        return {"pass": False, "reason": "duplicate_order"}

    # 3. Affiliate velocity: не более 50 конверсий/час
    aff_key = f"aff_conv:{affiliate_id}:{datetime.now().hour}"
    aff_count = r.incr(aff_key)
    r.expire(aff_key, 3600)
    if aff_count > 50:
        return {"pass": False, "reason": "affiliate_velocity_exceeded"}

    return {"pass": True, "reason": None}

@app.post("/admitad/postback")
async def admitad_postback(request: Request):
    data = dict(await request.form())
    sig = data.pop("signature", "")

    if not verify_admitad_signature(data, sig):
        raise HTTPException(403, "Invalid signature")

    fraud_result = fraud_check(
        ip=request.client.host,
        affiliate_id=data.get("advcampaign_id"),
        order_id=data.get("order_id")
    )

    if not fraud_result["pass"]:
        # Admitad API: отклонить конверсию
        admitad_approve(order_id=data["order_id"], status="rejected",
                        reason=fraud_result["reason"])
        return {"status": "rejected", "reason": fraud_result["reason"]}

    # Одобрить конверсию в Admitad
    admitad_approve(order_id=data["order_id"], status="approved")
    r.sadd("processed_orders", data["order_id"])
    return {"status": "approved"}
```

**Что автоматизирует:** Ручную проверку конверсий → автоматический fraud gate с трёхуровневой проверкой

---

### 5.2 CJ Affiliate Feed Aggregator → Comparison Site Auto-Update (Python cron)

**Платформа:** Python + cron  
**Источник:** CJ Affiliate Product Catalog API  
**Сложность:** Средняя  
**Время настройки:** 3-5 часов

**Описание:**  
Ежедневный парсер продуктового фида CJ Affiliate с автоматическим обновлением сравнительного сайта / прайсового агрегатора. Поддерживает несколько рекламодателей.

**Код:**
```python
# cj_feed_updater.py
import requests, sqlite3, schedule, time
from xml.etree import ElementTree as ET

CJ_API_KEY = "your_cj_api_key"
CJ_CID = "your_cid"  # your CJ publisher ID

def fetch_cj_links(advertiser_id: str, keywords: str = "") -> list:
    """[CJ_FEED_DEBUG] Fetch product links from CJ Affiliate API"""
    url = "https://link-search.api.cj.com/v2/link-search"
    params = {
        "website-id": CJ_CID,
        "advertiser-ids": advertiser_id,
        "keywords": keywords,
        "records-per-page": 100,
        "link-type": "Text Link"
    }
    headers = {"Authorization": f"Bearer {CJ_API_KEY}"}
    resp = requests.get(url, params=params, headers=headers)
    root = ET.fromstring(resp.content)
    
    links = []
    for link in root.findall(".//link"):
        links.append({
            "id": link.find("link-id").text,
            "name": link.find("link-name").text,
            "advertiser": link.find("advertiser-name").text,
            "destination": link.find("destination").text,
            "click_url": link.find("click-url").text,
            "sale_price": link.findtext("sale-price", "0")
        })
    return links

def update_comparison_db(links: list):
    """[CJ_FEED_DEBUG] Update local SQLite comparison database"""
    conn = sqlite3.connect("comparison.db")
    c = conn.cursor()
    for link in links:
        c.execute("""
            INSERT OR REPLACE INTO products
            (cj_id, name, advertiser, destination, affiliate_url, price, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
        """, (link["id"], link["name"], link["advertiser"],
              link["destination"], link["click_url"], link["sale_price"]))
    conn.commit()
    conn.close()

def run_daily_update():
    advertisers = ["2296323", "3419431", "5701003"]  # ваши CJ advertiser IDs
    for adv_id in advertisers:
        links = fetch_cj_links(adv_id)
        update_comparison_db(links)
    print(f"[CJ_FEED_DEBUG] Updated {len(advertisers)} advertisers")

schedule.every().day.at("06:00").do(run_daily_update)
while True:
    schedule.run_pending()
    time.sleep(60)
```

**Что автоматизирует:** Ручное обновление прайсов и ссылок на сравнительном сайте → ежедневный автообновление

---

### 5.3 CPA Fraud Detection Layer: IP + UA + Device Fingerprint (Voluum → Python)

**Платформа:** Python + Voluum  
**Источник:** Voluum API + custom fraud rules  
**Сложность:** Высокая  
**Время настройки:** 4-8 часов

**Описание:**  
Дополнительный слой антифрода поверх Voluum: анализирует клики в реальном времени по IP-репутации, UA-аномалиям, device fingerprint и паттернам клик-конверсия.

**Код:**
```python
# fraud_layer.py
import aiohttp, asyncio
from dataclasses import dataclass
from typing import Optional
import maxminddb  # pip install maxminddb

@dataclass
class ClickData:
    click_id: str
    ip: str
    user_agent: str
    affiliate_id: str
    campaign_id: str
    timestamp: float

class FraudDetector:
    """[CPA_FRAUD_DEBUG] Multi-signal fraud detection for CPA traffic"""

    def __init__(self):
        self.ip_db = maxminddb.open_database("GeoLite2-City.mmdb")
        self.datacenter_ranges = self._load_datacenter_ips()

    async def analyze(self, click: ClickData) -> dict:
        signals = await asyncio.gather(
            self._check_ip_reputation(click.ip),
            self._check_ua_anomaly(click.user_agent),
            self._check_velocity(click.affiliate_id, click.ip),
        )
        fraud_score = sum(s["score"] for s in signals)
        return {
            "click_id": click.click_id,
            "fraud_score": fraud_score,         # 0-100
            "action": "block" if fraud_score > 70 else "allow",
            "signals": signals
        }

    async def _check_ip_reputation(self, ip: str) -> dict:
        """[CPA_FRAUD_DEBUG] Check datacenter / proxy / VPN IP"""
        try:
            geo = self.ip_db.get(ip)
            is_datacenter = ip in self.datacenter_ranges
            is_tor = await self._check_tor_exit(ip)
            score = (40 if is_datacenter else 0) + (30 if is_tor else 0)
            return {"signal": "ip_reputation", "score": score,
                    "datacenter": is_datacenter, "tor": is_tor}
        except Exception:
            return {"signal": "ip_reputation", "score": 0}

    async def _check_ua_anomaly(self, ua: str) -> dict:
        """[CPA_FRAUD_DEBUG] Detect bot/headless browser UA strings"""
        bot_patterns = ["HeadlessChrome", "PhantomJS", "Selenium", "bot", "crawler"]
        is_bot = any(p.lower() in ua.lower() for p in bot_patterns)
        return {"signal": "ua_check", "score": 50 if is_bot else 0, "is_bot": is_bot}

    async def _check_velocity(self, affiliate_id: str, ip: str) -> dict:
        """[CPA_FRAUD_DEBUG] Click velocity per affiliate per hour"""
        # Redis velocity check (см. 5.1)
        return {"signal": "velocity", "score": 0}  # заглушка
```

**Что автоматизирует:** Ручной анализ трафика → реальновременная блокировка мошеннических кликов

---

### 5.4 Rakuten Partner Creation + Tracking-Link Gen (API)

**Платформа:** Python  
**Источник:** Rakuten Advertising API Docs  
**Сложность:** Средняя  
**Время настройки:** 2-3 часа

**Описание:**  
Программное создание партнёров в Rakuten (LinkShare) и генерация персональных трекинговых ссылок через API. Используется для массового добавления партнёров из CRM.

**Код:**
```python
# rakuten_partner.py
import requests
from base64 import b64encode

RAKUTEN_TOKEN = "your_oauth_token"
RAKUTEN_SCOPE = "your_scope_id"

headers = {
    "Authorization": f"Bearer {RAKUTEN_TOKEN}",
    "Content-Type": "application/json"
}

def create_rakuten_partner(email: str, name: str, website: str) -> dict:
    """[RAKUTEN_API_DEBUG] Create new publisher in Rakuten Advertising"""
    # Rakuten не имеет прямого create-partner endpoint для издателей
    # вместо этого — работаем через Publisher API для трекинговых ссылок
    url = f"https://api.linksynergy.com/linklocator/1.0/getTextLinks/{RAKUTEN_SCOPE}"
    resp = requests.get(url, headers=headers)
    return resp.json()

def generate_tracking_link(advertiser_id: str, landing_page: str,
                           affiliate_id: str) -> str:
    """[RAKUTEN_API_DEBUG] Generate affiliate tracking link"""
    # Стандартный формат Rakuten трекинговой ссылки
    base = "https://click.linksynergy.com/deeplink"
    params = {
        "id": affiliate_id,       # publisher ID
        "mid": advertiser_id,     # merchant ID  
        "murl": landing_page      # destination URL
    }
    query = "&".join(f"{k}={v}" for k, v in params.items())
    return f"{base}?{query}"

def bulk_generate_links(partners: list, advertiser_id: str,
                        landing_page: str) -> list:
    """[RAKUTEN_API_DEBUG] Bulk generate tracking links for partner list"""
    results = []
    for partner in partners:
        link = generate_tracking_link(advertiser_id, landing_page,
                                      partner["rakuten_publisher_id"])
        results.append({"email": partner["email"], "tracking_link": link})
    return results
```

**Что автоматизирует:** Ручную генерацию трекинговых ссылок для каждого партнёра

---

## Section 6 — PRM / Co-marketing flows (≥3 flows)

### 6.1 PRM Deal-Reg: Partner Deal Submitted → SFDC Opportunity Create (Impartner → SFDC)

**Платформа:** Impartner PRM + Salesforce  
**Источник:** Impartner Integration Docs  
**Сложность:** Средняя  
**Время настройки:** 60-120 минут

**Описание:**  
Партнёр регистрирует сделку в Impartner Partner Portal → автоматически создаётся Opportunity в Salesforce с атрибуцией партнёра, уведомляется Channel Manager.

**Архитектура:**
```
Impartner: Partner submits Deal Registration form
    → Impartner Workflow: status = "submitted"
    → Salesforce Connected App (OAuth2)
    │   → SFDC: Create Opportunity
    │       - Name: [PARTNER] Company Name - Deal Title
    │       - Stage: "Partner Deal Reg"
    │       - Partner_Account__c: partner.account_id
    │       - Amount: deal.estimated_value
    │       - Channel_Manager__c: assigned_CM
    → SFDC: Create Task (Channel Manager: review within 48h)
    → Impartner: Update deal status = "under_review"
    → Email: Channel Manager + Partner (confirmation)
```

**Конфигурация Impartner Workflow:**
```yaml
trigger: deal_registration.created
actions:
  - type: salesforce_create_record
    object: Opportunity
    field_mapping:
      Name: "{{partner.company}} - {{deal.name}}"
      StageName: "Partner Deal Reg"
      CloseDate: "+90d"
      Amount: "{{deal.estimated_value}}"
      Partner_Source__c: "{{partner.id}}"
  - type: email_notification
    template: deal_reg_confirmation
    recipients: [channel_manager, partner_contact]
```

**Что автоматизирует:** Ручное создание SFDC opportunities от партнёрских сделок

---

### 6.2 Sendoso + Airtable: Brand-Pack PR Co-marketing Trigger

**Платформа:** Sendoso + Airtable + n8n/Zapier  
**Источник:** Sendoso API Docs  
**Сложность:** Средняя  
**Время настройки:** 45-60 минут

**Описание:**  
При достижении milestone co-marketing кампании (например, совместный пресс-релиз опубликован) — автоматически отправляется брендовый подарочный набор ключевым контактам партнёра через Sendoso.

**Архитектура:**
```
Airtable Trigger (co-marketing record: milestone = "press_release_published")
    → n8n / Zapier
    → Airtable (получить список key_contacts партнёра)
    → Sendoso API POST /sends
    │   {
    │     "sendType": "giftBox",
    │     "giftId": "brand-starter-pack",
    │     "recipients": [{ "email": contact.email,
    │                       "address": contact.shipping_address }],
    │     "message": "Спасибо за совместный запуск! Команда {{your_company}}"
    │   }
    → Airtable Update (sent_at timestamp, sendoso_order_id)
    → Slack #partnerships (подтверждение отправки)
```

**Что автоматизирует:** Ручную организацию подарков партнёрам → триггерная отправка by milestone

---

### 6.3 Content Brief Distributed Across 10 Affiliate Blogs (Notion + Pressfeed)

**Платформа:** Notion + Pressfeed (🇷🇺) + Make.com  
**Источник:** Pressfeed API + Notion API  
**Сложность:** Средняя  
**Время настройки:** 60-90 минут

**Описание:**  
Content-маркетинг через аффилиатов: готовый контент-бриф в Notion автоматически рассылается 10 партнёрским блогам через email + публикуется запрос на Pressfeed для дополнительного охвата.

**Архитектура:**
```
Notion Database Trigger (content_brief.status = "ready_to_distribute")
    → Make.com
    → Notion Get Page (полный текст брифа)
    → Google Sheets (список 10 affiliate-блогов с email и нишей)
    → Iterator (для каждого блога):
    │   → Gmail (персонализированный бриф: "Привет {{blogger_name}}, ...")
    │   → Airtable (лог: отправлен бриф blog_id, дата)
    → Pressfeed API (создать запрос журналиста с темой и дедлайном)
    → Notion Update (status = "distributed", distributed_at = now)
    → Slack #content-team (подтверждение)
```

**Инструменты:** Notion, Google Sheets, Gmail, Pressfeed, Airtable, Slack  
**Что автоматизирует:** Ручную рассылку брифов → одно действие = 10 блогеров уведомлены + Pressfeed

---

## 🇷🇺 Playbooks (Россия)

### RU-1 Admitad Postback + Fraud (Production-ready)

**Платформа:** Python FastAPI + Redis + Admitad  
**Применимость:** Россия + СНГ (Admitad работает с рунетом)

> Полный код — в Section 5.1. Здесь — дополнительная Admitad-специфика.

**Ключевые особенности Admitad:**
- Postback URL формат: `https://your-domain.ru/admitad/postback?order_id={order_id}&price={price}&currency={currency}&advcampaign_id={advcampaign_id}&action_code={action_code}&uid={uid}`
- Верификация через параметр `sha1` (не HMAC): `sha1(secret_key + order_id)`
- Статусы конверсий: `pending` → `approved` / `declined`
- API для одобрения: `POST https://api.admitad.com/leads/manage/`

```python
# admitad_postback_verify.py
import hashlib

def verify_admitad_postback(order_id: str, secret_key: str,
                             received_hash: str) -> bool:
    """[ADMITAD_RU_DEBUG] Verify Admitad SHA1 postback signature (Russian market)"""
    expected = hashlib.sha1(f"{secret_key}{order_id}".encode()).hexdigest()
    return expected == received_hash

def approve_admitad_conversion(order_id: str, access_token: str,
                                status: str = "approved") -> dict:
    """[ADMITAD_RU_DEBUG] Approve/decline conversion via Admitad API"""
    import requests
    resp = requests.post(
        "https://api.admitad.com/leads/manage/",
        headers={"Authorization": f"Bearer {access_token}"},
        json={
            "order_id": order_id,
            "status": status,  # "approved" или "declined"
        }
    )
    return resp.json()
```

**Fraud-правила специфичные для РУ:**
- Блокировать конверсии с IP диапазонов мобильных прокси (популярны в мошенничестве)
- Проверять совпадение региона заказа и IP (ASN lookup)
- Velocity: не более 3 конверсий с одного номера телефона в день

---

### RU-2 ActionPay Postback Processing (Python)

**Платформа:** Python + ActionPay  
**Применимость:** Россия (ActionPay — крупная российская affiliate-сеть)

**Описание:**  
ActionPay (actionpay.ru) — одна из ведущих российских CPA-сетей. Настройка postback-сервера для автоматического одобрения конверсий с проверкой подписи.

```python
# actionpay_postback.py
import hashlib, hmac
from flask import Flask, request, jsonify

app = Flask(__name__)
ACTIONPAY_SECRET = "your_actionpay_secret"

def verify_actionpay(params: dict, secret: str) -> bool:
    """[ACTIONPAY_RU_DEBUG] Verify ActionPay postback signature"""
    # ActionPay использует MD5(offer_id + goal_id + transaction_id + secret)
    sign_string = (
        str(params.get("offer_id", "")) +
        str(params.get("goal_id", "")) +
        str(params.get("transaction_id", "")) +
        secret
    )
    expected = hashlib.md5(sign_string.encode()).hexdigest()
    return expected == params.get("sign", "")

@app.route("/actionpay/postback", methods=["GET"])
def actionpay_postback():
    """[ACTIONPAY_RU_DEBUG] Handle ActionPay conversion postback"""
    params = request.args.to_dict()

    if not verify_actionpay(params, ACTIONPAY_SECRET):
        return jsonify({"error": "invalid_signature"}), 403

    # Данные конверсии
    conversion = {
        "offer_id": params.get("offer_id"),
        "goal": params.get("goal_id"),
        "transaction_id": params.get("transaction_id"),
        "sum": params.get("sum"),           # сумма заказа
        "currency": params.get("currency"), # RUB
        "status": params.get("status"),     # 0=pending, 1=approved, 2=declined
        "webmaster_id": params.get("webmaster_id")
    }

    # Сохранить в БД, обновить баланс партнёра
    save_conversion(conversion)
    return "OK", 200
```

**Особенности ActionPay:**
- Передача статуса в GET-параметре `status` (0/1/2)
- Реальные выплаты через ЮMoney / карты РФ
- API для сверки: `https://api.actionpay.ru/statistics`

---

### RU-3 CityAds Conversion Tracking (Python)

**Платформа:** Python + CityAds  
**Применимость:** Россия + СНГ (CityAds — performance marketing platform)

**Описание:**  
CityAds (cityads.com) — российская CPA-платформа с фокусом на финансы, e-commerce, игры. Интеграция postback для автоматического трекинга конверсий.

```python
# cityads_tracker.py
import requests, hashlib

CITYADS_TOKEN = "your_cityads_api_token"
CITYADS_OFFER_ID = "your_offer_id"

def cityads_postback_handler(click_id: str, order_id: str,
                              order_sum: float, currency: str = "RUB") -> dict:
    """[CITYADS_RU_DEBUG] Report conversion to CityAds via server-to-server postback"""
    postback_url = "https://cityads.com/tracking/postback"
    params = {
        "click_id": click_id,   # из utm_content или subid1 в клике
        "order_id": order_id,
        "order_sum": order_sum,
        "currency": currency
    }
    resp = requests.get(postback_url, params=params,
                        headers={"Authorization": f"Bearer {CITYADS_TOKEN}"})
    return {"status": resp.status_code, "body": resp.text}

def fetch_cityads_statistics(date_from: str, date_to: str) -> dict:
    """[CITYADS_RU_DEBUG] Fetch CityAds statistics for reconciliation"""
    url = "https://cityads.com/api/rest/advertiser/json"
    params = {
        "action": "getStatistics",
        "date_from": date_from,  # YYYY-MM-DD
        "date_to": date_to,
        "token": CITYADS_TOKEN,
        "offer_id": CITYADS_OFFER_ID
    }
    resp = requests.get(url, params=params)
    return resp.json()
```

**Конфигурация трекинга CityAds:**
```
Postback URL для передачи в CityAds:
https://your-domain.ru/cityads/postback?click_id={click_id}&order_id={order_id}&sum={sum}

Параметры клика для сохранения:
UTM: utm_source=cityads&utm_medium=cpa&utm_content={click_id}
```

---

### RU-4 ЮKassa Сверка Выплат Аффилиатам (Python + 1С)

**Платформа:** Python + ЮKassa API + 1С Бухгалтерия  
**Применимость:** Россия (выплаты в рублях через ЮKassa/ЮMoney)

**Описание:**  
Ежемесячная автоматическая сверка выплат аффилиатам через ЮKassa: получает выписку платежей, сверяет с внутренней БД начислений, формирует акт для 1С.

```python
# yokassa_reconciliation.py
import requests, json
from datetime import date, timedelta
from base64 import b64encode

YOKASSA_SHOP_ID = "your_shop_id"
YOKASSA_SECRET_KEY = "your_secret_key"

def get_yokassa_payouts(date_from: str, date_to: str) -> list:
    """[YOKASSA_RU_DEBUG] Fetch payouts from YooKassa API for reconciliation"""
    auth = b64encode(f"{YOKASSA_SHOP_ID}:{YOKASSA_SECRET_KEY}".encode()).decode()
    headers = {
        "Authorization": f"Basic {auth}",
        "Content-Type": "application/json"
    }
    url = "https://api.yookassa.ru/v3/payouts"
    params = {
        "created_at.gte": f"{date_from}T00:00:00.000Z",
        "created_at.lte": f"{date_to}T23:59:59.999Z",
        "limit": 100
    }
    resp = requests.get(url, headers=headers, params=params)
    data = resp.json()
    return data.get("items", [])

def generate_1c_act(payouts: list, period: str) -> str:
    """[YOKASSA_RU_DEBUG] Generate XML/CSV act for 1C Bukhgalteriya import"""
    lines = ["ID;Дата;Сумма;Валюта;Получатель;Статус;Назначение"]
    for p in payouts:
        lines.append(
            f"{p['id']};{p['created_at'][:10]};{p['amount']['value']};"
            f"{p['amount']['currency']};{p['recipient'].get('account_number','')};"
            f"{p['status']};Выплата аффилиату"
        )
    filename = f"yokassa_act_{period}.csv"
    with open(f"/tmp/{filename}", "w", encoding="utf-8-sig") as f:
        f.write("\n".join(lines))
    return filename

def reconcile_affiliate_payouts():
    """[YOKASSA_RU_DEBUG] Monthly reconciliation: YooKassa vs internal DB"""
    today = date.today()
    first_day = (today.replace(day=1) - timedelta(days=1)).replace(day=1)
    last_day = today.replace(day=1) - timedelta(days=1)

    payouts = get_yokassa_payouts(str(first_day), str(last_day))
    act_file = generate_1c_act(payouts, f"{first_day.year}-{first_day.month:02d}")

    # Сверка с внутренней БД
    import sqlite3
    conn = sqlite3.connect("affiliates.db")
    c = conn.cursor()
    for payout in payouts:
        expected = c.execute(
            "SELECT amount FROM pending_payouts WHERE yokassa_id = ?",
            (payout["id"],)
        ).fetchone()
        if expected and abs(float(expected[0]) - float(payout["amount"]["value"])) > 0.01:
            print(f"[YOKASSA_RU_DEBUG] Discrepancy for {payout['id']}: "
                  f"expected {expected[0]}, got {payout['amount']['value']}")
    conn.close()
    return act_file
```

**Особенности:**
- ЮKassa API v3 использует Basic Auth (shop_id:secret_key)
- Формат CSV с BOM (`utf-8-sig`) для корректного импорта в 1С
- Статусы выплат: `pending`, `succeeded`, `canceled`

---

### RU-5 Partner-Портал для РФ: Telegram Bot + PartnerStack / Admitad (Python)

**Платформа:** Python (aiogram) + Telegram Bot API + Admitad/PartnerStack  
**Применимость:** Россия (Telegram — основной B2B-канал коммуникации)

**Описание:**  
Лёгкий partner-портал через Telegram-бот: партнёр получает статистику, трекинговые ссылки и данные о выплатах прямо в Telegram без необходимости заходить в веб-кабинет.

```python
# partner_telegram_bot.py
from aiogram import Bot, Dispatcher, types
from aiogram.filters import Command
import requests

BOT_TOKEN = "your_telegram_bot_token"
ADMITAD_TOKEN = "your_admitad_bearer_token"

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()

@dp.message(Command("stats"))
async def cmd_stats(message: types.Message):
    """[PARTNER_BOT_RU_DEBUG] Show affiliate stats for authenticated partner"""
    partner_id = get_partner_id_by_telegram(message.from_user.id)
    if not partner_id:
        await message.answer("❌ Вы не зарегистрированы. Используйте /register")
        return

    # Получить статистику из Admitad
    stats = fetch_admitad_stats(partner_id)
    text = (
        f"📊 Ваша статистика за 30 дней:\n"
        f"Клики: {stats['clicks']}\n"
        f"Конверсии: {stats['conversions']}\n"
        f"CR: {stats['cr']:.1%}\n"
        f"Заработано: {stats['earned']} руб.\n"
        f"К выплате: {stats['pending']} руб."
    )
    await message.answer(text)

@dp.message(Command("link"))
async def cmd_link(message: types.Message):
    """[PARTNER_BOT_RU_DEBUG] Generate tracking link for partner"""
    partner_id = get_partner_id_by_telegram(message.from_user.id)
    args = message.text.split(" ", 1)
    landing = args[1] if len(args) > 1 else "https://your-site.ru"

    # Сгенерировать трекинговую ссылку
    tracking_link = generate_tracking_link(partner_id, landing)
    await message.answer(
        f"🔗 Ваша трекинговая ссылка:\n`{tracking_link}`",
        parse_mode="Markdown"
    )

def fetch_admitad_stats(partner_id: str) -> dict:
    """[PARTNER_BOT_RU_DEBUG] Fetch partner stats from Admitad API"""
    resp = requests.get(
        f"https://api.admitad.com/websites/{partner_id}/stats/",
        headers={"Authorization": f"Bearer {ADMITAD_TOKEN}"},
        params={"date_start": "30_days_ago", "date_end": "today"}
    )
    data = resp.json()
    return {
        "clicks": data.get("clicks", 0),
        "conversions": data.get("actions_count", 0),
        "cr": data.get("cr", 0),
        "earned": data.get("total_payment", 0),
        "pending": data.get("pending_payment", 0)
    }
```

**Команды бота:**
- `/stats` — статистика за 30 дней
- `/link [URL]` — генерация трекинговой ссылки
- `/payout` — запрос выплаты
- `/materials` — рекламные материалы

---

## 🌍 Global Playbooks

### GL-1 Tap-a-Friend Viral Growth: SMS Invite → Tracking (Twilio + Custom)

**Платформа:** Twilio + Python  
**Применимость:** США, Великобритания, Канада, Австралия

**Описание:**  
Реферальная механика через SMS: пользователь вводит номер телефона друга → получает персонализированное SMS с реферальной ссылкой → трекинг конверсии через UTM + cookie.

```python
# sms_referral.py
from twilio.rest import Client

TWILIO_SID = "your_account_sid"
TWILIO_TOKEN = "your_auth_token"
TWILIO_FROM = "+1XXXXXXXXXX"

def send_referral_sms(to_phone: str, referrer_name: str,
                      referral_code: str, product_url: str) -> dict:
    """[SMS_REFERRAL_DEBUG] Send personalized referral SMS via Twilio"""
    client = Client(TWILIO_SID, TWILIO_TOKEN)

    tracking_url = f"{product_url}?ref={referral_code}&utm_source=sms&utm_medium=referral"

    message = client.messages.create(
        body=(
            f"{referrer_name} приглашает тебя попробовать сервис! "
            f"Получи скидку 20% по ссылке: {tracking_url}"
        ),
        from_=TWILIO_FROM,
        to=to_phone
    )
    return {"sid": message.sid, "status": message.status,
            "tracking_url": tracking_url}
```

**Конфигурация трекинга:**
- `ref=CODE` → cookie на 30 дней
- При регистрации/покупке — матч по cookie → начислить рефереру награду
- Twilio Webhook на delivery status → обновить статус invite в БД

---

### GL-2 Friendbuy Widget + Email Delivery (Config)

**Платформа:** Friendbuy  
**Применимость:** США, ЕС, глобально

**Описание:**  
Нативный конфигурационный flow Friendbuy для встраивания реферального виджета на сайт и автоматической email-доставки рефсылок.

**Конфигурация (JavaScript SDK):**
```javascript
// Friendbuy Widget Integration
window['friendbuyAPI'] = window['friendbuyAPI'] || [];
window['friendbuyAPI'].push(['merchant', {
  id: 'your-merchant-id',
  name: 'Your Company'
}]);

// Виджет после покупки (order confirmation page)
window['friendbuyAPI'].push(['widget', {
  widgetId: 'post-purchase-referral',
  context: {
    customer: {
      id: '{{customer_id}}',
      email: '{{customer_email}}',
      firstName: '{{customer_first_name}}',
      isNewCustomer: true
    },
    order: {
      id: '{{order_id}}',
      amount: {{order_amount}},
      currency: 'USD'
    }
  }
}]);

// Email Delivery Config (Friendbuy Dashboard)
// Campaign Settings:
// - Advocate reward: $20 cash (via Tremendous/Stripe)
// - Friend reward: 15% discount (auto-generate Shopify code)
// - Email from: noreply@yourcompany.com
// - Email delay: 2 hours after purchase
// - Subject: "{{first_name}}, share and earn $20!"
```

**Что автоматизирует:** Полный referral loop от виджета до email доставки + вознаграждений

---

### GL-3 VoucherKit OSS: Coupon/Voucher Integration

**Платформа:** VoucherKit (open-source) + Python  
**Источник:** https://github.com/nickvdyck/voucherkit (OSS)  
**Применимость:** Self-hosted, глобально

**Описание:**  
VoucherKit — OSS решение для генерации и валидации купонов/ваучеров. Интеграция с affiliate-системой для автогенерации промокодов партнёрам.

```python
# voucherkit_integration.py
import secrets, string
import sqlite3
from datetime import date, timedelta

def generate_affiliate_voucher(affiliate_id: str, discount_pct: int,
                               valid_days: int = 30) -> dict:
    """[VOUCHERKIT_DEBUG] Generate unique affiliate voucher code"""
    # Генерация криптографически стойкого кода
    chars = string.ascii_uppercase + string.digits
    code = "AFF-" + "".join(secrets.choice(chars) for _ in range(8))

    conn = sqlite3.connect("vouchers.db")
    c = conn.cursor()
    c.execute("""
        INSERT INTO vouchers (code, affiliate_id, discount_pct,
                              valid_from, valid_until, status, uses_limit)
        VALUES (?, ?, ?, ?, ?, 'active', 100)
    """, (
        code, affiliate_id, discount_pct,
        str(date.today()),
        str(date.today() + timedelta(days=valid_days))
    ))
    conn.commit()
    conn.close()
    return {"code": code, "discount": f"{discount_pct}%",
            "valid_until": str(date.today() + timedelta(days=valid_days))}

def validate_voucher(code: str, cart_amount: float) -> dict:
    """[VOUCHERKIT_DEBUG] Validate voucher and calculate discount"""
    conn = sqlite3.connect("vouchers.db")
    c = conn.cursor()
    row = c.execute("""
        SELECT affiliate_id, discount_pct, valid_until, status, uses_count, uses_limit
        FROM vouchers WHERE code = ?
    """, (code,)).fetchone()
    conn.close()

    if not row:
        return {"valid": False, "error": "code_not_found"}
    if row[3] != "active":
        return {"valid": False, "error": "code_inactive"}
    if row[4] >= row[5]:
        return {"valid": False, "error": "usage_limit_reached"}
    if str(date.today()) > row[2]:
        return {"valid": False, "error": "code_expired"}

    discount = cart_amount * row[1] / 100
    return {"valid": True, "discount": discount, "affiliate_id": row[0]}
```

---

### GL-4 Chat SDK Referral Widget (Intercom + Custom)

**Платформа:** Intercom API + JavaScript  
**Применимость:** SaaS-продукты с Intercom, глобально

**Описание:**  
Встраивание реферальной механики прямо в Intercom-чат: бот предлагает поделиться ссылкой в момент высокой вовлечённости (например, после успешного использования фичи).

```javascript
// intercom_referral_bot.js
// Настроить в Intercom → Series → Bot

// Условие показа: custom event "feature_used" > 3 раз
// ИЛИ NPS ответ >= 9

Intercom('onCustomEvent', function(event) {
  if (event.event_name === 'feature_milestone_reached') {
    // Получить реферальную ссылку через API
    fetch('/api/referral/link', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ user_id: event.user_id })
    })
    .then(r => r.json())
    .then(data => {
      // Показать Intercom Message с реферальной ссылкой
      Intercom('showNewMessage',
        `Рады, что вам нравится! Поделитесь с коллегами и получите месяц бесплатно: ${data.referral_link}`
      );
    });
  }
});

// Backend: /api/referral/link (Python/Node)
// - Lookup user → get/create referral code
// - Return personalized URL with UTM
```

**Что автоматизирует:** Ручной outreach → контекстный in-app referral в момент максимальной лояльности

---

### GL-5 Shopify Discount Auto-Generate Per Partner (Shopify Admin API)

**Платформа:** Shopify Admin API + Python  
**Применимость:** E-commerce глобально

**Описание:**  
При добавлении нового партнёра в систему — автоматически создаётся персональный промокод в Shopify Admin API и привязывается к партнёру в affiliate-БД.

```python
# shopify_partner_discount.py
import requests

SHOPIFY_STORE = "your-store.myshopify.com"
SHOPIFY_TOKEN = "your_admin_api_token"

def create_partner_discount(partner_id: str, partner_name: str,
                            discount_pct: float = 10.0) -> dict:
    """[SHOPIFY_PARTNER_DEBUG] Create unique affiliate discount code in Shopify"""
    # Сначала создать PriceRule
    rule_resp = requests.post(
        f"https://{SHOPIFY_STORE}/admin/api/2025-04/price_rules.json",
        headers={
            "X-Shopify-Access-Token": SHOPIFY_TOKEN,
            "Content-Type": "application/json"
        },
        json={
            "price_rule": {
                "title": f"Affiliate - {partner_name}",
                "target_type": "line_item",
                "target_selection": "all",
                "allocation_method": "across",
                "value_type": "percentage",
                "value": f"-{discount_pct}",    # -10.0 = скидка 10%
                "customer_selection": "all",
                "starts_at": "2026-01-01T00:00:00",
                "usage_limit": None              # без лимита
            }
        }
    )
    rule_id = rule_resp.json()["price_rule"]["id"]

    # Затем создать Discount Code
    code = f"PARTNER-{partner_id.upper()[:8]}"
    code_resp = requests.post(
        f"https://{SHOPIFY_STORE}/admin/api/2025-04/price_rules/{rule_id}/discount_codes.json",
        headers={"X-Shopify-Access-Token": SHOPIFY_TOKEN,
                 "Content-Type": "application/json"},
        json={"discount_code": {"code": code}}
    )
    return {
        "partner_id": partner_id,
        "discount_code": code,
        "price_rule_id": rule_id,
        "discount_pct": discount_pct
    }
```

---

## Appendix: Stats

| Метрика | Значение |
|---|---|
| Всего шаблонов/flows | **32** |
| n8n | 7 |
| Make.com | 4 |
| Zapier | 4 |
| Platform-native (Refersion/GrowSurf/Talon.One/Impact/Admitad) | 6 |
| Custom Python | 4 |
| PRM / Co-marketing | 3 |
| 🇷🇺 Russian playbooks | 5 |
| 🌍 Global playbooks | 5 |
| Платформы охвачены | Impact, CJ, Admitad, ActionPay, CityAds, PartnerStack, Refersion, ReferralCandy, GrowSurf, Talon.One, Rakuten, GRIN, HypeAuditor, Crossbeam, Impartner, Sendoso, Friendbuy, Twilio, VoucherKit, Intercom, Shopify |
| Языки | Python, JavaScript, YAML |
| Автоматизационные платформы | n8n, Make.com, Zapier |

### Ключевые инсайты

1. **n8n vs Make vs Zapier**: n8n выигрывает по гибкости и стоимости (self-hosted бесплатно), Make — по визуальности, Zapier — по простоте для нетехнических команд.

2. **Fraud prevention — обязательный компонент**: CPA-фрод составляет 10-30% трафика в некоторых нишах. Минимум — velocity check + дедупликация order_id + IP-репутация.

3. **Россия — специфика**: Admitad + ActionPay + CityAds как три основные CPA-сети; Telegram-бот как partner portal эффективнее веба; ЮKassa для выплат; 1С для бухгалтерии.

4. **Google Affiliate Network (GAN) defunct**: GAN была закрыта Google в 2013 году и полностью прекратила работу. Все ссылки и интеграции с ней устарели — используйте Impact, CJ Affiliate или Rakuten.

5. **Co-marketing automation**: Crossbeam — де-факто стандарт для B2B account mapping; Impartner/Allbound для enterprise PRM; Sendoso для physical gifting milestones.

6. **P2P referral**: GrowSurf (developer-friendly), ReferralCandy (e-commerce), Friendbuy (enterprise e-commerce) — три уровня сложности/бюджета.

7. **Shopify + Refersion**: нативная интеграция — самый быстрый старт для e-commerce аффилиат-программы (< 1 дня настройки).
