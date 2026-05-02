# CRM / Orchestration / BI — Automation Templates & Playbooks

**Дата исследования:** 2026-04-18
**Контекст:** Marketing automation & RevOps
**Цель:** Готовые flows, плейбуки и шаблоны для CRM-оркестрации, enrichment-пайплайнов, reverse-ETL и BI-дашбордов (включая 🇷🇺 стек)

---

## Краткое резюме

Исследовано 34 готовых automation template и playbook для категории CRM / Оркестрация / BI. Охвачены платформы n8n (8 flows), Make.com / Albato / ApiX-Drive (6), Zapier (4), CRM-native workflows (6), Reverse-ETL (4), BI dashboards (4), а также отдельные разделы с 🇷🇺 и 🌍 плейбуками. Включены flows соответствия ФЗ-152 и GDPR.

---

## Section 1 — n8n (≥8)

### 1.1 Website Form → HubSpot Contact → Slack Alert

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/1430-create-hubspot-contacts-from-form-submissions-and-notify-via-slack/
**Сложность:** Начальная
**Время настройки:** 20-40 минут

**Описание:**
Базовый entry-point flow: посетитель заполняет форму на сайте → n8n создаёт контакт в HubSpot → мгновенный Slack-алерт в канал команды продаж.

**Архитектура:**
```
Webhook (форма на сайте / Typeform / Tally)
    → n8n (маппинг полей: email, name, company, phone)
    → HubSpot API (Create or Update Contact)
    → Slack (отправка в #new-leads: имя, компания, источник)
```

**Шаги workflow:**
1. Webhook Trigger — POST от формы
2. Set Node — нормализация полей (имя, email, UTM-параметры)
3. HubSpot — `contacts/v1/contact/createOrUpdate`
4. IF Node — контакт создан vs обновлён (дедупликация по email)
5. Slack — форматированное сообщение с ссылкой в HubSpot

**Инструменты:** Webhook, HubSpot CRM, Slack
**Что автоматизирует:** Захват лидов с формы и немедленное уведомление команды

---

### 1.2 Lead Scoring: Behavior Events + Firmographic → Score (n8n + Python)

**Платформа:** n8n + Python Script Node
**Источник:** https://n8n.io/workflows/2142-lead-scoring-with-hubspot-and-clearbit/
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-4 часа

**Описание:**
Гибридный lead scoring: поведенческие события (открыл письмо, посетил pricing, скачал ресурс) + фирмографические данные (размер компании, отрасль, выручка) объединяются в числовой score через Python-скрипт.

**Архитектура:**
```
HubSpot Webhook (contact.propertyChange / form submission)
    → n8n (fetch recent engagement events via HubSpot Engagement API)
    → Clearbit Enrich (firmographics: revenue, headcount, industry, tech stack)
    → Python Script Node:
    │   behavioral_score = opens*2 + clicks*3 + pricing_visit*10 + demo_request*20
    │   firmographic_score = size_score + industry_fit + tech_match
    │   total = behavioral_score + firmographic_score
    → HubSpot Update (custom property: lead_score, lead_tier: hot/warm/cold)
    → IF total >= 80 → Slack #hot-leads + assign owner
```

**Шаги workflow:**
1. HubSpot Webhook Trigger
2. HubSpot Engagement Fetch — последние 30 дней активности
3. Clearbit Enrichment — фирмографика по домену
4. Python Execute Node — вычисление score по весовой модели
5. HubSpot Update — запись score + tier в contact properties
6. Routing: hot → Slack alert + round-robin assignment

**Инструменты:** HubSpot, Clearbit, Python, Slack
**Что автоматизирует:** Автоматическую квалификацию лидов без ручного скоринга

---

### 1.3 Duplicate Contact Cleanup: Weekly Dedupe (Python + HubSpot API)

**Платформа:** n8n + Python
**Источник:** https://n8n.io/workflows/1854-hubspot-contact-deduplication/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Еженедельный job очистки дублей контактов в HubSpot: находит пары по email/domain/phone, мерджит данные (сохраняет наиболее полную запись), логирует изменения в Google Sheets.

**Архитектура:**
```
Schedule Trigger (каждое воскресенье в 02:00)
    → HubSpot API (paginated fetch всех контактов: email, createDate, properties)
    → Python Script (группировка по normalised email → find duplicates)
    → HubSpot Merge API (POST /crm/v3/objects/contacts/merge)
    │   surviving_record = контакт с большим кол-вом заполненных полей
    → Google Sheets (лог: дата, merged_ids, surviving_id, fields_kept)
    → Slack (итог: "Merged N duplicates this week")
```

**Инструменты:** HubSpot CRM, Python, Google Sheets, Slack
**Что автоматизирует:** Автоматическую гигиену базы контактов

---

### 1.4 Enrichment Pipeline: New Lead → Clearbit + Kontur.Fokus → CRM Update

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/1680-enrich-hubspot-contacts-with-clearbit/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
При появлении нового контакта в CRM — автоматическое обогащение: Clearbit для международных компаний, Kontur.Fokus для российских ИНН-проверки и реквизитов. Результат пишется обратно в CRM-поля.

**Архитектура:**
```
HubSpot Webhook (contact.creation)
    → IF Node: домен российский? (.ru / ИНН-паттерн)
    │   ├── RU → Kontur.Fokus API (ИНН, ОГРН, адрес, статус, финансы)
    │   └── International → Clearbit Enrichment API
    │       (company: name, domain, industry, headcount, revenue, tech)
    → Merge Node — объединение данных
    → HubSpot Update Contact (custom properties: company_size, industry, revenue_range, inn)
    → Google Sheets Log (enrichment_date, source, fields_added)
```

**Инструменты:** HubSpot, Clearbit, Kontur.Fokus API (🇷🇺), Google Sheets
**Что автоматизирует:** Обогащение данных сразу после создания лида, включая российские юрлица

---

### 1.5 SLA Breach Alert: No Response in 24h → Escalation Slack (n8n)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/2078-hubspot-deal-sla-monitoring/
**Сложность:** Средняя
**Время настройки:** 45-90 минут

**Описание:**
Мониторинг SLA по открытым deals и contacts: если нет активности/ответа 24 часа — автоматическая эскалация в Slack менеджеру и его руководителю.

**Архитектура:**
```
Schedule Trigger (каждый час с 08:00 до 20:00)
    → HubSpot API (fetch open contacts/deals: last_activity_date, owner)
    → Filter Node: last_activity > 24h AND stage != closed
    → Loop для каждого нарушения:
    │   → Slack DM owner: "⚠️ {contact_name} — без ответа 24ч"
    │   → IF > 48h → Slack менеджеру + HubSpot task create
    → HubSpot (логирование escalation в timeline)
```

**Инструменты:** HubSpot, Slack
**Что автоматизирует:** Контроль SLA без ручного мониторинга pipeline

---

### 1.6 Email Bounces → CRM Suppression List Update (n8n)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/10406-automate-bounce-email-management-for-lead-generation-with-gmail-and-nocodb/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Обрабатывает bounce-уведомления от любого ESP (SendGrid / Mailgun / Postmark webhook), извлекает адреса и обновляет suppression list в CRM, чтобы исключить отправку по нерабочим адресам.

**Архитектура:**
```
Webhook Trigger (SendGrid Event Webhook / Mailgun / Postmark)
    → Filter: event_type IN ["bounce", "dropped", "deferred"]
    → Extract bounced_email + bounce_type (hard/soft)
    → IF hard bounce:
    │   → HubSpot Update (email_hard_bounced=true, unsubscribed=true)
    │   → amoCRM / Bitrix24 (add to suppression list)
    → IF soft bounce (> 3 раза):
    │   → CRM Update (mark for re-verification)
    → Google Sheets (bounce_log: дата, email, type, ESP)
    → Schedule Weekly: Slack отчёт по bounce rate
```

**Инструменты:** SendGrid/Mailgun Webhook, HubSpot, Google Sheets, Slack
**Что автоматизирует:** Автоматическое поддержание чистоты email-базы

---

### 1.7 Product-Usage → CRM Sync (PostHog → HubSpot Custom Property)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/1793-sync-posthog-events-to-hubspot/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Синхронизирует product usage events из PostHog (feature adoption, session count, last_seen) в custom properties HubSpot контакта. Позволяет строить PQL (Product-Qualified Leads) прямо в CRM.

**Архитектура:**
```
Schedule Trigger (каждые 30 минут)
    → PostHog API (fetch events: feature_used, sessions, last_active for past 24h)
    → Group by distinct_id (email / user_id)
    → For each user:
    │   → Compute: sessions_30d, features_adopted, last_active_date, pql_score
    │   → HubSpot Search Contact by email
    │   → HubSpot Update (posthog_sessions_30d, features_used, pql_score, pql_tier)
    → IF pql_score >= threshold → HubSpot Workflow Trigger (enroll in PQL sequence)
```

**Инструменты:** PostHog, HubSpot CRM
**Что автоматизирует:** Product-led growth сигналы в CRM для sales-команды

---

### 1.8 GDPR / ФЗ-152 Data Deletion Request Pipeline (Multi-System Delete)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/1924-gdpr-data-deletion-workflow/
**Сложность:** Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Полный pipeline обработки запроса на удаление данных (GDPR Right to Erasure / ФЗ-152 ст. 21): верификация запроса → поиск данных во всех системах → каскадное удаление → подтверждение заявителю → аудит-лог.

**Архитектура:**
```
Trigger: Email запроса удаления / форма / webhook
    → Verification: подтверждение личности (ответное письмо с ссылкой)
    → Confirmed? → начало pipeline:
    │   → HubSpot: GDPR delete API (DELETE /crm/v3/objects/contacts/{id})
    │   → Mailchimp / SendPulse: unsubscribe + delete member
    │   → PostgreSQL / Supabase: DELETE WHERE email = $1
    │   → Google Analytics: User Deletion API
    │   → Intercom / Zendesk: delete user
    │   → Bitrix24: anonymize contact (🇷🇺)
    │   → amoCRM: удаление/анонимизация (🇷🇺)
    → Audit Log: Google Sheets / PostgreSQL (дата, email_hash, systems_deleted, operator)
    → Email заявителю: подтверждение удаления с перечислением систем
    → Slack #compliance: уведомление DPO
```

**Шаги workflow:**
1. Trigger + personal verification
2. Parallel delete запросы по всем системам (HTTP nodes)
3. Error handling per system (некоторые могут не иметь данных — OK)
4. Audit log запись
5. Confirmation email + Slack

**Инструменты:** HubSpot, Mailchimp/SendPulse, PostgreSQL, Google Analytics, Bitrix24, amoCRM, Slack
**Что автоматизирует:** Соблюдение GDPR / ФЗ-152 требований по удалению данных без ручного труда
**Compliance:** Покрывает GDPR Art.17 + ФЗ-152 ст.21. Audit log хранится 3 года.

---

## Section 2 — Make.com / Albato / ApiX-Drive (≥6)

### 2.1 Typeform → amoCRM Lead (Make.com 🇷🇺)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/typeform/amocrm
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Готовый Make.com сценарий для российского рынка: ответы Typeform мгновенно создают лида в amoCRM с маппингом всех полей формы. Популярен для лендингов с квалификационными анкетами.

**Архитектура:**
```
Typeform Trigger (новый ответ на форму)
    → Make.com Router:
    │   → Map fields: имя → name, телефон → phone, email, компания → company
    │   → amoCRM: Create Lead (статус: "Новый", источник: Typeform, теги из UTM)
    │   → amoCRM: Create Contact (linked to lead)
    │   → amoCRM: Create Task (менеджеру — позвонить через 15 мин)
    → Telegram / Slack (уведомление: новый лид из формы "{form_name}")
```

**Инструменты:** Typeform, amoCRM, Telegram/Slack
**Что автоматизирует:** Захват лидов с форм прямо в российскую CRM без кода

---

### 2.2 Битрикс24 Вебхук → Google Sheets Log (Make.com / webhook)

**Платформа:** Make.com (или чистый webhook)
**Источник:** https://www.make.com/en/integrations/bitrix24/google-sheets
**Сложность:** Начальная
**Время настройки:** 20-40 минут

**Описание:**
Каждое событие в Битрикс24 (смена стадии сделки, создание задачи, обновление контакта) логируется в Google Sheets для отчётности и аналитики без доступа к Битрикс24 напрямую.

**Архитектура:**
```
Bitrix24 Webhook (событие: ONCRMDEALSTAGESET / ONCRMLEADADD)
    → Make.com Webhook Receiver
    → Parse payload: deal_id, stage, responsible_user, date, amount
    → Google Sheets: Append Row
    │   Колонки: timestamp, event_type, entity_id, stage_from, stage_to, user, amount
    → (опц.) Looker Studio — real-time дашборд из этого листа
```

**Инструменты:** Bitrix24, Make.com Webhook, Google Sheets
**Что автоматизирует:** Прозрачный лог всех CRM-событий для BI-аналитики

---

### 2.3 ClickUp Task from HubSpot Deal Stage Change (Make.com)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/hubspot/clickup
**Сложность:** Начальная / Средняя
**Время настройки:** 30-60 минут

**Описание:**
При переходе HubSpot сделки на определённую стадию (например, "Contract Sent") автоматически создаётся задача в ClickUp на нужного исполнителя с дедлайном.

**Архитектура:**
```
HubSpot Trigger (dealstage changed → "Contract Sent")
    → Make.com:
    │   → Extract: deal_name, owner_email, close_date, deal_value
    │   → Map owner_email → ClickUp user_id (lookup table)
    │   → ClickUp: Create Task
    │       List: "Sales Operations"
    │       Name: "Sign contract: {deal_name}"
    │       Assignee: {owner}
    │       Due date: close_date - 3 days
    │       Custom fields: deal_id, deal_value
```

**Инструменты:** HubSpot, Make.com, ClickUp
**Что автоматизирует:** Синхронизацию CRM-событий с project management

---

### 2.4 Zoom Webinar → HubSpot List Sync (Make.com)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/zoom/hubspot
**Сложность:** Средняя
**Время настройки:** 45-90 минут

**Описание:**
После завершения Zoom Webinar все attendees (с учётом посещаемости: attended / absent / partial) автоматически добавляются в соответствующие HubSpot lists для дальнейшего email nurturing.

**Архитектура:**
```
Zoom Webhook (webinar.ended)
    → Make.com:
    │   → Zoom API: GET /webinars/{id}/registrants?status=approved
    │   → Zoom API: GET /webinars/{id}/absentees
    │   → For each attendee:
    │       → HubSpot Search Contact by email (create if not exists)
    │       → HubSpot Add to List:
    │           attended=true  → List "Webinar Attendees — {webinar_title}"
    │           attended=false → List "Webinar No-Shows — {webinar_title}"
    │       → HubSpot Update: last_webinar_attended, webinar_attendance_count++
    → HubSpot Enroll in Workflow (post-webinar nurture sequence)
```

**Инструменты:** Zoom, HubSpot, Make.com
**Что автоматизирует:** Post-webinar lead nurturing без ручного экспорта списков

---

### 2.5 Albato: amoCRM Webhook → Slack Digest (🇷🇺)

**Платформа:** Albato (российский аналог Zapier/Make)
**Источник:** https://albato.ru/apps/amocrm
**Сложность:** Начальная
**Время настройки:** 20-40 минут

**Описание:**
Albato — российская low-code платформа интеграций. Сценарий: событие amoCRM (новый лид, смена статуса, задача выполнена) → форматированное сообщение в Slack-канал или Telegram-группу команды.

**Архитектура:**
```
amoCRM Webhook (trigger: new lead / deal stage change)
    → Albato (парсинг webhook payload)
    → Transform: форматирование сообщения на русском языке
    → Slack / Telegram (отправка в канал отдела продаж):
        "🔔 Новый лид: {name}, {company}
         Источник: {pipeline.name}
         Ответственный: {responsible_user.name}
         Бюджет: {budget} руб."
```

**Инструменты:** amoCRM, Albato, Slack / Telegram
**Что автоматизирует:** Командные уведомления о CRM-событиях без программирования
**Преимущество:** Данные остаются в российской инфраструктуре, нет выхода в западные облака

---

### 2.6 ApiX-Drive (🇷🇺): Multi-Source Lead Aggregation → amoCRM / Bitrix24

**Платформа:** ApiX-Drive
**Источник:** https://apix-drive.com/ru/integrations/amocrm
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
ApiX-Drive — российский хаб интеграций (аналог Zapier). Сценарий: лиды из ВКонтакте Lead Ads + Авито + Telegram-форм → единая очередь в amoCRM или Bitrix24 с дедупликацией по телефону.

**Архитектура:**
```
Источники (параллельно):
    ├── ВКонтакте Lead Ads (новая заявка)
    ├── Avito (новое сообщение/заявка)
    └── Telegram Bot (форма захвата)
        ↓
ApiX-Drive:
    → Deduplicate by phone number
    → Normalize fields: имя, телефон, источник, UTM
    → amoCRM: Create Lead + Contact + Task
    → (опц.) Google Sheets: backup log
```

**Инструменты:** ВКонтакте, Avito, Telegram, ApiX-Drive, amoCRM/Bitrix24
**Что автоматизирует:** Централизацию заявок из российских каналов в CRM

---

## Section 3 — Zapier (≥4)

### 3.1 Website Form → HubSpot Contact → Slack Alert (Zapier Basic)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/hubspot/integrations/slack
**Сложность:** Начальная
**Время настройки:** 15-30 минут

**Описание:**
Самый популярный entry-level Zap: любая форма (Gravity Forms, Typeform, HubSpot Forms) → HubSpot contact → Slack-уведомление. Готовый Zap Template, работает без кода.

**Архитектура:**
```
Trigger: New HubSpot Form Submission
    → HubSpot: Create or Update Contact (email, name, company, phone, source)
    → Slack: Send Channel Message
        "#sales-alerts: New lead: {first_name} {last_name} from {company}
         Email: {email} | Source: {form_name}"
```

**Zap Templates (готовые):**
- Typeform → HubSpot → Slack
- Gravity Forms → HubSpot → Slack
- Facebook Lead Ads → HubSpot → Slack

**Инструменты:** Typeform/Gravity Forms, HubSpot, Slack
**Что автоматизирует:** Немедленное уведомление команды о новых лидах

---

### 3.2 Salesforce Opportunity → Slack #wins Channel (Zapier Native)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/salesforce/integrations/slack
**Сложность:** Начальная
**Время настройки:** 15-25 минут

**Описание:**
Классический "wins" flow: Salesforce opportunity переходит в Closed Won → автоматическое поздравительное сообщение в Slack #wins с суммой сделки и именем менеджера. Поднимает командный дух.

**Архитектура:**
```
Zapier Trigger: Salesforce Opportunity Updated
    → Filter: StageName = "Closed Won"
    → Slack: Send Message to #wins
        "🎉 CLOSED WON! {Owner.Name} закрыл {Name}
         Сумма: ${Amount} | Период: {CloseDate}
         Клиент: {Account.Name}"
```

**Инструменты:** Salesforce, Zapier, Slack
**Что автоматизирует:** Командную культуру побед без настройки кода

---

### 3.3 Pipeline Velocity Alerts: Stuck Deals > 14 Days → Owner Slack (Zapier)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/hubspot/integrations/slack
**Сложность:** Средняя
**Время настройки:** 30-45 минут

**Описание:**
Ежедневный Zap: проверяет HubSpot deals, которые не менялись > 14 дней в одной стадии → отправляет персональное Slack-сообщение владельцу сделки с напоминанием обновить статус.

**Архитектура:**
```
Zapier Schedule Trigger (ежедневно в 09:00)
    → HubSpot Search Deals:
    │   filter: dealstage != closed, hs_lastmodifieddate < now-14d
    → Loop (Zapier Tables / Code step):
    │   для каждой застрявшей сделки:
    │   → Slack DM to owner:
    │       "⏰ Deal '{deal_name}' не обновлялась 14+ дней.
    │        Текущая стадия: {dealstage}. Обнови статус! → {deal_url}"
    → HubSpot: Create Task (follow-up reminder)
```

**Инструменты:** HubSpot, Zapier Scheduler, Slack
**Что автоматизирует:** Контроль pipeline health без ручного аудита

---

### 3.4 Notion as Lightweight CRM → Pipedrive on Conversion (Zapier)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/notion/integrations/pipedrive
**Сложность:** Средняя
**Время настройки:** 45-75 минут

**Описание:**
Паттерн для команд, ведущих ранние лиды в Notion: когда статус Notion-записи меняется на "Qualified" — автоматически создаётся Deal в Pipedrive с переносом всех данных.

**Архитектура:**
```
Zapier Trigger: Notion Database Item Updated
    → Filter: Status property changed TO "Qualified"
    → Pipedrive: Create Person (name, email, phone, company)
    → Pipedrive: Create Deal
    │   Title: {notion.company} — {notion.use_case}
    │   Stage: "Qualified Lead"
    │   Value: {notion.estimated_value}
    │   Owner: map(notion.owner → pipedrive.user_id)
    → Pipedrive: Create Activity (initial call scheduled)
    → Notion: Update record (pipedrive_deal_id, synced_at)
```

**Инструменты:** Notion, Zapier, Pipedrive
**Что автоматизирует:** Перевод лида из неформального трекинга в полноценный CRM pipeline

---

## Section 4 — CRM-native Workflows (HubSpot, Bitrix24, amoCRM) (≥6)

### 4.1 HubSpot: Lead Routing Round-Robin Assignment

**Платформа:** HubSpot Workflows (native)
**Источник:** https://knowledge.hubspot.com/workflows/how-do-i-rotate-leads
**Сложность:** Начальная
**Время настройки:** 30-45 минут

**Описание:**
Нативный HubSpot workflow для равномерного распределения входящих лидов по менеджерам команды (round-robin). Не требует кода или сторонних платформ.

**Конфигурация:**
```
Trigger: Contact enrolled (source = website form OR ads)
    → Action: Rotate Record to HubSpot Owner
    │   Mode: Equal distribution (round-robin)
    │   Rotation pool: [manager1@, manager2@, manager3@]
    │   Working hours: Mon-Fri 09:00-18:00 (timezone aware)
    → Action: Create Task for owner ("Call new lead within 30 min")
    → Action: Send internal email notification to owner
    → Action: Enroll in Lead Nurture Sequence (if owner not responding in 2h)
```

**Инструменты:** HubSpot (Professional tier)
**Что автоматизирует:** Справедливое распределение лидов без ручного назначения

---

### 4.2 HubSpot: Churn Prediction Score → Contact Property Update (Hightouch Reverse-ETL)

**Платформа:** HubSpot Workflow + Hightouch
**Источник:** https://hightouch.com/blog/reverse-etl-hubspot
**Сложность:** Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
ML churn prediction score вычисляется в BigQuery (или Snowflake) по product usage + payment history. Hightouch reverse-ETL синхронизирует score в HubSpot property. Нативный HubSpot workflow запускает retention sequence при score > threshold.

**Архитектура:**
```
dbt model (BigQuery):
    customer_churn_scores AS (
        SELECT customer_id, email, churn_probability, churn_tier
        FROM ml_predictions.churn_model_v3
        WHERE scored_at >= CURRENT_DATE - 1
    )
    → Hightouch Sync:
    │   Source: BigQuery model
    │   Destination: HubSpot Contact
    │   Match by: email
    │   Fields: churn_probability, churn_tier (at_risk/healthy/churned)
    → HubSpot Workflow Trigger:
    │   churn_tier changed TO "at_risk"
    │   → Enroll in Retention Sequence (CSM outreach)
    │   → Create Task for CSM: "At-risk customer call"
    │   → Slack #customer-success: alert
```

**Инструменты:** BigQuery, dbt, Hightouch, HubSpot
**Что автоматизирует:** Проактивный retention на основе ML-предсказаний

---

### 4.3 amoCRM: Pre-sales Demo Requested → Calendly + Zoom + Slack (Multi-step)

**Платформа:** amoCRM Webhooks + n8n / Make.com
**Источник:** https://www.make.com/en/integrations/amocrm
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Полный pre-sales flow при запросе демо: amoCRM событие → создание Calendly meeting link → отправка письма клиенту → создание Zoom встречи → уведомление менеджера в Slack.

**Архитектура:**
```
amoCRM Webhook (сделка перешла в стадию "Demo Requested")
    → Fetch lead data: name, email, company, phone
    → Calendly API (create single-use scheduling link для конкретного менеджера)
    → SendGrid / Unisender: email клиенту
    │   "Добрый день, {name}! Выберите удобное время для демо: {calendly_link}"
    → Calendly Webhook (invitee.created — клиент выбрал слот)
    │   → Zoom API: Create Meeting (start_time = выбранный слот)
    │   → amoCRM: Update Deal (demo_scheduled_date, zoom_link)
    │   → Slack DM менеджеру: "Demo с {company} в {time}. Zoom: {link}"
    │   → Email клиенту: подтверждение + Zoom link + agenda
```

**Инструменты:** amoCRM, Calendly, Zoom, SendGrid/Unisender, Slack
**Что автоматизирует:** Весь процесс booking демо от запроса до подтверждения

---

### 4.4 Bitrix24: Revenue Operations Weekly Digest (Cron → Slack)

**Платформа:** Bitrix24 (robot + cron) или n8n + Bitrix24 API
**Источник:** https://dev.bitrix24.ru/rest_help/crm/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Еженедельный автоматический отчёт Revenue Ops: сделки закрытые за неделю → агрегация по менеджерам, воронкам, суммам → форматированный дайджест в Slack.

**Архитектура:**
```
Schedule Trigger (пятница 17:00)
    → Bitrix24 REST API:
    │   GET /crm.deal.list (filter: STAGE_SEMANTIC_ID=W, DATE_MODIFY >= 7_дней_назад)
    → Aggregate:
    │   total_won = SUM(OPPORTUNITY)
    │   by_manager = GROUP BY ASSIGNED_BY_ID
    │   by_pipeline = GROUP BY CATEGORY_ID
    │   avg_deal_size = MEAN(OPPORTUNITY)
    → Format Slack message:
    │   "📊 Revenue Ops Week {N}:
    │    ✅ Закрыто: {count} сделок на {total} руб.
    │    🏆 Топ менеджер: {name} ({manager_total} руб.)
    │    Pipeline: {pipeline breakdown}"
    → Slack #revenue-ops
    → (опц.) Google Sheets: append weekly row
```

**Инструменты:** Bitrix24, n8n/cron, Slack, Google Sheets
**Что автоматизирует:** Еженедельную RevOps отчётность без ручной сборки данных

---

### 4.5 HubSpot: Cross-CRM Sync HubSpot ↔ Salesforce (Zapier / Workato)

**Платформа:** Zapier (двусторонняя) или Workato Recipe
**Источник:** https://zapier.com/apps/hubspot/integrations/salesforce
**Сложность:** Продвинутая
**Время настройки:** 3-6 часов

**Описание:**
Двусторонняя синхронизация контактов и сделок между HubSpot (marketing) и Salesforce (sales). Конфликт-резолюция по `last_modified` timestamp. Избегает зеркальных циклов через поле `sync_source`.

**Архитектура:**
```
HubSpot Webhook (contact.propertyChange)
    → IF sync_source != "salesforce":
    │   → Salesforce: Upsert Contact (match by email)
    │   → Salesforce: Update sync_source = "hubspot", synced_at = now()

Salesforce Platform Event (Contact trigger)
    → IF sync_source != "hubspot":
    │   → HubSpot: Update Contact
    │   → HubSpot: Update sync_source = "salesforce"

Conflict resolution:
    → Compare last_modified timestamps
    → Winner writes to loser (last-write-wins)
    → Log conflicts to Google Sheets for manual review
```

**Инструменты:** HubSpot, Salesforce, Zapier/Workato
**Что автоматизирует:** Устранение разрыва между marketing CRM и sales CRM

---

### 4.6 amoCRM: Lead Scoring + Auto-Assignment + Telegram Notification (🇷🇺)

**Платформа:** amoCRM Webhooks + n8n
**Источник:** https://www.amocrm.ru/developers/content/crm_platform/hooks
**Сложность:** Средняя
**Время настройки:** 1.5-3 часа

**Описание:**
Российский стек: новый лид в amoCRM → автоматический скоринг по UTM-источнику, бюджету и компании → назначение на подходящего менеджера → уведомление в Telegram-бот команды.

**Архитектура:**
```
amoCRM Webhook (lead.add)
    → n8n:
    │   Extract: utm_source, budget, company_size, phone_region
    │   Score:
    │       utm_source IN ["direct","yandex_branded"] → +30
    │       budget >= 500000 → +25
    │       company_size == "enterprise" → +20
    │   → IF score >= 60: assign to senior_manager_pool (round-robin)
    │   → IF score 30-59: assign to mid_manager_pool
    │   → IF score < 30: enroll in automated nurture
    → amoCRM Update: responsible_user_id, lead_score
    → Telegram Bot: сообщение назначенному менеджеру
    │   "🎯 Новый горячий лид!
    │    {name} / {company}
    │    Бюджет: {budget} | Источник: {utm}
    │    Score: {score} → amoCRM: {link}"
```

**Инструменты:** amoCRM, n8n, Telegram Bot (🇷🇺)
**Что автоматизирует:** Интеллектуальную маршрутизацию лидов по приоритету

---

## Section 5 — Reverse-ETL (Hightouch / Census / Polytomic) (≥4)

### 5.1 Pipedrive → BigQuery Nightly Export (Airbyte)

**Платформа:** Airbyte (open-source EL) + BigQuery
**Источник:** https://airbyte.com/connectors/pipedrive
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Ночной инкрементальный экспорт всех данных Pipedrive (deals, contacts, activities, pipelines) в BigQuery для построения BI-дашбордов и аналитики воронки.

**Конфигурация Airbyte:**
```yaml
source:
  type: Pipedrive
  config:
    api_token: ${PIPEDRIVE_API_TOKEN}
    replication_start_date: "2024-01-01T00:00:00Z"

destination:
  type: BigQuery
  config:
    project_id: ${GCP_PROJECT}
    dataset_id: pipedrive_raw
    credentials_json: ${BIGQUERY_CREDENTIALS}

streams:
  - name: deals          # incremental, cursor: update_time
  - name: contacts       # incremental
  - name: activities     # incremental
  - name: pipelines      # full refresh
  - name: stages         # full refresh
  - name: users          # full refresh

schedule: "0 2 * * *"   # каждую ночь в 02:00
```

**dbt модели (поверх raw):**
```sql
-- marts/crm/deal_funnel.sql
SELECT
    DATE_TRUNC(add_time, WEEK) AS week,
    pipeline_id,
    stage_id,
    COUNT(*) AS deals_entered,
    SUM(value) AS total_value,
    AVG(TIMESTAMP_DIFF(close_time, add_time, DAY)) AS avg_days_to_close
FROM {{ ref('stg_pipedrive__deals') }}
GROUP BY 1, 2, 3
```

**Инструменты:** Airbyte, BigQuery, dbt
**Что автоматизирует:** Полный ELT pipeline CRM-данных в warehouse

---

### 5.2 Warehouse-First Marketing: dbt Models → Hightouch → CRM Activation

**Платформа:** dbt + Hightouch + HubSpot/Salesforce
**Источник:** https://hightouch.com/docs/getting-started
**Сложность:** Продвинутая
**Время настройки:** 4-8 часов

**Описание:**
Warehouse-first подход: все сегменты и scoring-модели живут в BigQuery/Snowflake как dbt-модели. Hightouch reverse-ETL синхронизирует результаты в CRM как operationalized audiences.

**Архитектура:**
```
BigQuery (source of truth):
    dbt models:
    ├── high_intent_accounts (ABM target list)
    ├── product_qualified_leads (PQL score >= 80)
    ├── at_risk_customers (churn_probability >= 0.7)
    └── upsell_candidates (usage_tier < paid, feature_adoption >= 3)
    ↓
Hightouch Syncs (scheduled + event-triggered):
    → HubSpot:
    │   ├── Lists: "PQL - High Intent" ← product_qualified_leads
    │   ├── Custom Properties: pql_score, churn_tier, upsell_score
    │   └── Workflow Enrollment: churn_tier = "at_risk" → CS sequence
    → Salesforce:
    │   ├── Lead/Contact Fields: account_tier, abm_segment
    │   └── Campaign Member: add to ABM campaign
    → Google Ads Customer Match:
    │   └── Audience: upsell_candidates (email list for retargeting)
```

**Инструменты:** BigQuery, dbt, Hightouch, HubSpot, Salesforce, Google Ads
**Что автоматизирует:** Превращение аналитики в операционные действия в CRM и рекламе

---

### 5.3 Customer.io → BigQuery → Looker Studio Cohort Analysis

**Платформа:** Customer.io + Airbyte + BigQuery + Looker Studio
**Источник:** https://airbyte.com/connectors/customerio + https://hightouch.com/docs/destinations/customerio
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Двунаправленный pipeline: Customer.io события → BigQuery (via Airbyte) → dbt когортная аналитика → Looker Studio дашборд + Hightouch reverse-ETL обратно в Customer.io для персонализации.

**Архитектура:**
```
Customer.io (email events: sent, opened, clicked, converted)
    → Airbyte Source Connector: Customer.io → BigQuery
    │   streams: messages, campaigns, segments, customers
    ↓
BigQuery + dbt:
    ├── cohort_retention.sql (недельные когорты: activation → retention → churn)
    ├── campaign_attribution.sql (revenue per campaign, click-to-close)
    └── segment_performance.sql (open rate, CTR, revenue by segment)
    ↓
Looker Studio Dashboard:
    ├── Page 1: Cohort retention heatmap
    ├── Page 2: Campaign ROI table
    └── Page 3: Segment health metrics
    ↓
Hightouch → Customer.io (reverse):
    → Update customer attributes: ltv_score, cohort_week, churn_risk
    → Trigger segment changes for behavioral targeting
```

**Инструменты:** Customer.io, Airbyte, BigQuery, dbt, Looker Studio, Hightouch
**Что автоматизирует:** Полный цикл: email-данные → аналитика → обратная активация

---

### 5.4 Census: Segment Source → mParticle → Destinations (CDP Setup)

**Платформа:** Census + mParticle (или Segment → Census → CRM)
**Источник:** https://www.getcensus.com/integrations
**Сложность:** Продвинутая
**Время настройки:** 4-8 часов

**Описание:**
CDP-оркестрация: поведенческие события из Segment (или mParticle) поступают в warehouse, Census синхронизирует обработанные аудитории обратно во все downstream системы.

**Архитектура:**
```
Segment (event tracking на сайте/в приложении)
    → Segment Destination: BigQuery / Snowflake (все raw события)
    ↓
dbt Transformations:
    user_traits_enriched:
    │   ├── total_sessions_30d
    │   ├── pages_viewed, features_used
    │   ├── signup_source, plan_tier
    │   └── propensity_to_upgrade_score
    ↓
Census Syncs:
    → HubSpot: Update contact properties (traits + scores)
    → Salesforce: Update Lead/Contact + Account fields
    → Intercom: Update user attributes (in-app messaging)
    → Facebook Custom Audiences: upload matched emails
    → Google Ads Customer Match: lookalike audiences
    → Braze / Customer.io: segment membership changes

Trigger: dbt Cloud job completion → Census auto-sync
```

**Инструменты:** Segment/mParticle, BigQuery, dbt, Census, HubSpot, Salesforce, Facebook Ads, Google Ads
**Что автоматизирует:** Единый источник истины о клиенте активируется во всех каналах

---

## Section 6 — BI Dashboards as Templates (Looker Studio, Power BI, Metabase, DataLens) (≥4)

### 6.1 Looker Studio: Marketing Dashboard GA4 + Yandex + Ads + CRM

**Платформа:** Looker Studio (Google Data Studio)
**Источник:** https://lookerstudio.google.com/reporting/create (Community Connectors)
**Сложность:** Начальная / Средняя
**Время настройки:** 2-4 часа

**Описание:**
Готовый template маркетингового дашборда с 5 страницами: traff overview, paid channels, organic, email/CRM, attribution. Использует Community Connectors для подключения не-Google источников.

**Источники данных:**
```
Google Analytics 4          → нативный коннектор
Yandex.Metrica (🇷🇺)        → Community Connector (owox.bi или connector.garden)
Yandex.Direct (🇷🇺)         → Community Connector (owox.bi)
Google Ads                  → нативный коннектор
Meta Ads (Facebook)         → Community Connector (Supermetrics / DataSlayer)
HubSpot CRM                 → Community Connector (HubSpot official)
Google Sheets               → нативный (для ручных данных)
```

**Страницы дашборда:**
```
Page 1: Executive Summary
    ├── Sessions, MQLs, SQLs, Revenue (period comparison)
    ├── Channel attribution pie
    └── Funnel: Visits → Leads → MQLs → Deals → Won

Page 2: Paid Channels
    ├── Google Ads: impressions, clicks, CPL, ROAS
    ├── Yandex.Direct: показы, клики, CPC, CPL (🇷🇺)
    └── Meta Ads: reach, CPM, CTR, conversions

Page 3: Organic & Content
    ├── SEO: top pages, organic sessions, branded vs non-branded
    └── Blog: pageviews, avg time, lead gen by content

Page 4: CRM Pipeline
    ├── New contacts by source
    ├── MQL → SQL → Opportunity conversion rates
    └── Deal pipeline by stage

Page 5: Attribution
    └── First-touch / Last-touch / Linear comparison
```

**Инструменты:** Looker Studio, GA4, Yandex.Metrica, Google Ads, HubSpot
**Что автоматизирует:** Единый маркетинговый дашборд без ручной сборки отчётов

---

### 6.2 Power BI: Marketing Attribution Template + Scheduled Refresh

**Платформа:** Power BI Desktop + Power BI Service
**Источник:** https://powerbi.microsoft.com/en-us/solution-templates/
**Сложность:** Средняя
**Время настройки:** 3-6 часов

**Описание:**
Power BI шаблон (.pbit файл) для B2B marketing attribution. Включает DAX-меры для first-touch, last-touch, time-decay attribution, funnel conversion rates, pipeline velocity. Scheduled refresh каждые 4 часа.

**Источники данных (Power Query M):**
```
let
    GA4Source = GoogleAnalytics.Accounts(){[Id="GA4-XXXXXXXX"]}[Data],
    HubSpotContacts = Web.Contents("https://api.hubapi.com/crm/v3/objects/contacts",
        [Headers=["Authorization"="Bearer " & HubSpotToken]]),
    HubSpotDeals = Web.Contents("https://api.hubapi.com/crm/v3/objects/deals", ...),
    AdSpend = Excel.Workbook(File.Contents("ad_spend.xlsx")){[Name="Sheet1"]}[Data]
in ...
```

**DAX-меры:**
```dax
-- First-touch attribution revenue
FT Revenue = 
CALCULATE(
    SUM(Deals[Amount]),
    Deals[first_touch_source] = SELECTEDVALUE(Channels[channel_name])
)

-- Pipeline Velocity
Pipeline Velocity = 
DIVIDE(
    [Total Deal Value] * [Win Rate] / 100,
    [Avg Days to Close]
)
```

**Scheduled Refresh:** Power BI Service → Dataset settings → 4x daily (6am, 12pm, 4pm, 8pm)

**Инструменты:** Power BI Desktop/Service, HubSpot API, GA4, Excel/SharePoint
**Что автоматизирует:** Автоматически обновляемый attribution отчёт для B2B

---

### 6.3 Metabase: SQL Dashboard for Pipeline Velocity (OSS)

**Платформа:** Metabase (open-source, self-hosted)
**Источник:** https://www.metabase.com/learn/sql-questions/
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Набор SQL-вопросов для Metabase, формирующих дашборд pipeline velocity: сколько времени сделки проводят в каждой стадии, bottlenecks, win rate по когортам. Self-hosted — данные никуда не уходят.

**SQL-запросы (PostgreSQL / BigQuery):**
```sql
-- Pipeline velocity by stage
SELECT
    stage_name,
    COUNT(*) AS deals_count,
    ROUND(AVG(days_in_stage), 1) AS avg_days,
    ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY days_in_stage), 1) AS median_days,
    SUM(deal_value) AS total_value
FROM deal_stage_transitions
WHERE entered_at >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY stage_name
ORDER BY avg_days DESC;

-- Win rate by lead source (trailing 90 days)
SELECT
    lead_source,
    COUNT(*) FILTER (WHERE stage = 'closed_won') AS won,
    COUNT(*) AS total,
    ROUND(100.0 * COUNT(*) FILTER (WHERE stage = 'closed_won') / COUNT(*), 1) AS win_rate_pct,
    SUM(deal_value) FILTER (WHERE stage = 'closed_won') AS won_revenue
FROM deals
WHERE created_at >= CURRENT_DATE - 90
GROUP BY lead_source
ORDER BY won_revenue DESC;

-- Retention dashboard: MRR/ARR/Churn
SELECT
    DATE_TRUNC('month', event_date) AS month,
    SUM(CASE WHEN event_type = 'new' THEN mrr ELSE 0 END) AS new_mrr,
    SUM(CASE WHEN event_type = 'expansion' THEN mrr ELSE 0 END) AS expansion_mrr,
    SUM(CASE WHEN event_type = 'churn' THEN mrr ELSE 0 END) AS churned_mrr,
    SUM(mrr) AS ending_mrr,
    ROUND(-SUM(CASE WHEN event_type = 'churn' THEN mrr ELSE 0 END)
        / NULLIF(LAG(SUM(mrr)) OVER (ORDER BY DATE_TRUNC('month', event_date)), 0) * 100, 2)
        AS net_churn_rate_pct
FROM mrr_movements
GROUP BY 1
ORDER BY 1;
```

**Metabase Dashboard Sections:**
- Pipeline Health (стадии + времена)
- Win/Loss Analysis (источники, менеджеры)
- MRR / ARR / Churn (retention metrics)

**Инструменты:** Metabase, PostgreSQL/BigQuery (с данными из CRM via Airbyte)
**Что автоматизирует:** Прозрачную pipeline-аналитику без Power BI / Looker лицензий

---

### 6.4 Yandex DataLens: Marketing Dashboard Template (🇷🇺)

**Платформа:** Yandex DataLens
**Источник:** https://datalens.yandex.ru/marketplace/
**Сложность:** Начальная / Средняя
**Время настройки:** 1-3 часа

**Описание:**
Российский BI-инструмент из Яндекса. Готовые шаблоны в DataLens Marketplace для маркетинга: Yandex.Direct аналитика, Yandex.Metrica воронки, amoCRM/Bitrix24 pipeline. Данные хранятся в России.

**Источники данных:**
```
Yandex.Metrica        → нативный коннектор (счётчик)
Yandex.Direct         → нативный коннектор (рекламный кабинет)
ClickHouse (Yandex)   → нативный (для больших объёмов)
Google Sheets         → коннектор
PostgreSQL            → коннектор
amoCRM                → через Google Sheets / CSV-экспорт или DataLens API connector
Bitrix24              → нативная интеграция (DataLens встроен в Bitrix24 корпоративный)
```

**Готовые шаблоны из Marketplace:**
```
1. "Яндекс.Директ — анализ кампаний"
   └── CTR, CPC, CPL по кампаниям, группам, объявлениям

2. "Яндекс.Метрика — маркетинговая воронка"
   └── Трафик → лиды → конверсии, когортный анализ

3. "amoCRM — воронка продаж"
   └── Стадии, конверсии, средний чек, цикл сделки

4. "Мультиканальная аналитика"
   └── Директ + Метрика + amoCRM в едином дашборде
```

**Инструменты:** Yandex DataLens, Yandex.Metrica, Yandex.Direct, amoCRM/Bitrix24
**Что автоматизирует:** Единый маркетинговый дашборд для российского стека без выгрузки данных за рубеж
**Compliance:** Данные в российской инфраструктуре — соответствие ФЗ-152

---

## 🇷🇺 Playbooks (≥6)

### RU-1 Yandex.Direct + Метрика → amoCRM: Lead Attribution Pipeline

**Стек:** Yandex.Direct API + Yandex.Metrica → n8n → amoCRM
**Сложность:** Средняя

**Описание:** При поступлении заявки с Яндекс.Директа — автоматическое создание лида в amoCRM с UTM-атрибуцией и данными визита из Метрики (ключевое слово, кампания, стоимость клика).

**Архитектура:**
```
Yandex.Metrica Goal Event (форма отправлена)
    → Metrica API: fetch visit data (клик_ид, utm_campaign, utm_keyword, cost)
    → n8n:
    │   → amoCRM Create Lead:
    │       source: "Яндекс.Директ"
    │       utm_campaign, utm_keyword, cost_per_click
    │       metrica_visit_id (для будущей атрибуции)
    → amoCRM Task: позвонить в течение 15 минут
    → Telegram: уведомление менеджеру
```

**Compliance:** Данные остаются в РФ-инфраструктуре (Yandex Cloud)
**Что автоматизирует:** Атрибуцию российской рекламы в CRM

---

### RU-2 ФЗ-152: Согласие на обработку персональных данных → Bitrix24 (Compliance Flow)

**Стек:** Форма согласия → n8n → Bitrix24 + PostgreSQL audit log
**Сложность:** Средняя

**Описание:** При заполнении формы сбора ПД — фиксация факта получения согласия в Bitrix24 и отдельной audit-таблице PostgreSQL. Без записи согласия данные в CRM не попадают.

**Архитектура:**
```
Веб-форма (содержит обязательный чекбокс согласия ФЗ-152)
    → Webhook → n8n:
    │   IF consent_checkbox != "true":
    │       → STOP (данные не сохраняются, ответ 200 OK)
    │   IF consent_checkbox == "true":
    │       → PostgreSQL: INSERT INTO pd_consents
    │           (email, phone, ip_address, user_agent, form_id, consent_text_version,
    │            timestamp, purpose: "marketing_crm")
    │       → Bitrix24 REST API: Create Lead
    │           + custom field: pd_consent_date, pd_consent_version
    │       → Email клиенту: копия согласия (ст. 9 ФЗ-152)
```

**Audit log хранится 3 года** (требование ФЗ-152 + Роскомнадзор)
**Что автоматизирует:** Соблюдение ФЗ-152 с аудируемым следом согласий

---

### RU-3 SendPulse / Unisender → amoCRM: Email Campaign Response → Lead Update

**Стек:** SendPulse / Unisender webhook → n8n → amoCRM
**Сложность:** Начальная / Средняя

**Описание:** При открытии письма, клике или ответе в SendPulse — автоматическое обновление лида в amoCRM (активность, оценка интереса, добавление тега).

**Архитектура:**
```
SendPulse / Unisender Webhook:
    → event: email_opened / link_clicked / reply_received
    → n8n:
    │   → Find amoCRM contact by email
    │   → Add note: "Открыл письмо '{subject}' {timestamp}"
    │   → IF clicked → add tag "Интерес подтверждён"
    │   → IF replied → create task: "Ответил на email — позвонить"
    │   → Update lead score + stage
```

**Инструменты:** SendPulse/Unisender (🇷🇺 ESP), n8n, amoCRM
**Что автоматизирует:** Перенос email-активности в CRM для 360° картины лида

---

### RU-4 Авито / HH.ru → Bitrix24: Рекрутинг и Входящие Заявки

**Стек:** Avito API / HH.ru webhook → ApiX-Drive → Bitrix24
**Сложность:** Начальная

**Описание:** Новые отклики с Авито (продажи/услуги) или резюме с HH.ru → автоматическое создание сделки/контакта в Bitrix24. Актуально для компаний, ведущих продажи через Авито.

**Архитектура:**
```
Avito API (новое сообщение / отклик на объявление)
    → ApiX-Drive:
    │   → Normalize: имя, телефон, текст обращения, объявление
    │   → Bitrix24: Create Lead
    │       source: "Авито"
    │       title: "{product_name} — {buyer_name}"
    │   → Bitrix24: Create Task (ответить в течение 1 часа)
    → Telegram: уведомление ответственному
```

**Инструменты:** Avito API, ApiX-Drive, Bitrix24, Telegram
**Что автоматизирует:** Захват заявок из российских маркетплейсов в CRM

---

### RU-5 Метрика Цели → Roistat → amoCRM: End-to-End Attribution (🇷🇺)

**Стек:** Yandex.Metrica + Roistat + amoCRM
**Сложность:** Средняя / Продвинутая

**Описание:** Roistat — российская платформа сквозной аналитики. Интеграция Метрика цели → Roistat → amoCRM обеспечивает полную атрибуцию от рекламного клика до закрытой сделки и ROI по каналам.

**Архитектура:**
```
Roistat (js-трекер на сайте):
    → фиксирует roistat_visit_id для каждого посетителя
    → при конверсии: передаёт visit_id в форму

amoCRM:
    → новый лид получает roistat_visit_id как кастомное поле
    → при смене стадии: Roistat API уведомляется об изменении сделки

Roistat Аналитика:
    → связывает рекламный клик (Директ/ВКонтакте/SEO) с лидом и сделкой
    → считает CPL, CPS, ROI по каждому каналу в реальном времени
    → дашборд: окупаемость по кампаниям, каналам, ключевым словам
```

**Инструменты:** Roistat (🇷🇺), Yandex.Metrica, amoCRM, Yandex.Direct, ВКонтакте Ads
**Что автоматизирует:** Сквозную аналитику "клик → деньги" для российского рекламного стека

---

### RU-6 Albato: ВКонтакте Lead Ads → amoCRM + Telegram Alert (🇷🇺)

**Стек:** ВКонтакте Lead Ads → Albato → amoCRM + Telegram
**Сложность:** Начальная
**Время настройки:** 20-30 минут

**Описание:** Самый быстрый способ подключить ВКонтакте лид-формы к amoCRM без разработчика. Albato автоматически маппирует поля и уведомляет менеджера в Telegram.

**Архитектура:**
```
ВКонтакте Lead Ads (новая заявка из лид-формы)
    → Albato:
    │   → Map: имя → name, телефон → phone, email
    │   → amoCRM: Create Lead + Contact
    │       pipeline: "Входящие ВКонтакте"
    │       tags: ["VK", "Lead Ads", "{ad_name}"]
    │   → Telegram Bot: "@manager_bot Новый лид из ВКонтакте:
    │       {name} / {phone} — объявление: {ad_name}"
    → amoCRM: автоматическая задача (позвонить через 10 мин)
```

**Инструменты:** ВКонтакте Business, Albato, amoCRM, Telegram
**Что автоматизирует:** Мгновенный захват лидов из ВКонтакте без API-разработки

---

## 🌍 Playbooks (≥6)

### INT-1 Funnel.io → Supermetrics: Parallel Paid Data Aggregation

**Стек:** Funnel.io + Supermetrics → BigQuery / Google Sheets
**Сложность:** Начальная / Средняя

**Описание:** Два лидирующих инструмента агрегации рекламных данных. Funnel.io (warehouse-first) vs Supermetrics (Google Sheets friendly). Параллельный запуск для сравнения и валидации данных между системами.

**Архитектура:**
```
Рекламные платформы (Google Ads, Meta, LinkedIn, TikTok, Twitter):
    ↓                              ↓
Funnel.io                     Supermetrics
(→ BigQuery: impression,      (→ Google Sheets:
 clicks, cost, conv — raw)     aggregated metrics)
    ↓                              ↓
dbt validation:               Looker Studio:
    ASSERT funnel.spend          быстрые отчёты для
    = supermetrics.spend         маркетологов

Scheduled reconciliation (n8n):
    → IF delta > 5% → Slack alert #data-team
```

**Инструменты:** Funnel.io, Supermetrics, BigQuery, dbt, Google Sheets
**Что автоматизирует:** Надёжную агрегацию рекламных данных с cross-validation

---

### INT-2 Rockerbox Attribution API → Google Sheets Nightly (Python)

**Стек:** Rockerbox API + Python + Google Sheets
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:** Rockerbox — multi-touch attribution платформа. Ночной Python-скрипт вытягивает attribution report через API и записывает в Google Sheets для sharing с маркетингом.

**Python Script (запуск через n8n/cron):**
```python
import requests
import gspread
from datetime import date, timedelta

ROCKERBOX_API = "https://data.rockerbox.com/api/v1"
headers = {"X-Authorization-Token": RB_TOKEN}

yesterday = (date.today() - timedelta(1)).isoformat()

# Fetch attribution data
resp = requests.get(f"{ROCKERBOX_API}/attribution/conversions",
    params={"date": yesterday, "model": "time_decay", "lookback": 30},
    headers=headers)
attributions = resp.json()["data"]

# Write to Sheets
gc = gspread.service_account(filename="credentials.json")
sh = gc.open("Marketing Attribution")
ws = sh.worksheet("Daily")
for row in attributions:
    ws.append_row([
        yesterday, row["channel"], row["campaign"],
        row["conversions"], row["revenue"],
        row["attributed_revenue_time_decay"]
    ])
```

**Инструменты:** Rockerbox API, Python (requests + gspread), Google Sheets, n8n/cron
**Что автоматизирует:** Ежедневный attribution отчёт без ручного экспорта

---

### INT-3 Segment → mParticle → Destinations: Event Tracking CDP Setup

**Стек:** Segment → BigQuery → Census / mParticle routing
**Сложность:** Продвинутая
**Время настройки:** 1-2 дня

**Описание:** Полный CDP-стек: Segment собирает события, BigQuery является центральным хранилищем, Census/mParticle маршрутизируют обработанные данные по downstream системам.

**Конфигурация Segment Source:**
```javascript
// analytics.js (веб)
analytics.track("Feature Used", {
    feature_name: "export_csv",
    plan_tier: "professional",
    user_id: user.id,
    company_id: company.id
});

analytics.identify(user.id, {
    email: user.email,
    plan: user.plan,
    created_at: user.createdAt,
    company_name: company.name
});
```

**Routing Rules (mParticle или Census):**
```yaml
rules:
  - event: "Feature Used"
    feature_name: "export_csv"
    destinations:
      - HubSpot: update contact property export_csv_used=true
      - Amplitude: forward raw event
      - BigQuery: always (raw storage)

  - trait: plan_tier changed to "enterprise"
    destinations:
      - Salesforce: update Account tier
      - Intercom: update user segment
      - Slack #enterprise-signals: notify
```

**Инструменты:** Segment, mParticle/Census, BigQuery, HubSpot, Salesforce, Amplitude
**Что автоматизирует:** Единый event layer с гибким routing в любые системы

---

### INT-4 Lead Routing: Round-Robin + Geo + Vertical Routing (HubSpot + LeanData)

**Стек:** HubSpot + LeanData (или Chili Piper)
**Сложность:** Продвинутая
**Время настройки:** 2-4 часа

**Описание:** Умная маршрутизация лидов: сначала по вертикали/сегменту, затем по географии, затем round-robin внутри пула. LeanData — best-in-class решение для enterprise routing.

**Routing Logic:**
```
New Lead arrives:
    ↓
Step 1: Territory Match
    → IF company_country IN ["DE","AT","CH"] → DACH team
    → IF company_country IN ["GB","IE"] → UK team
    → ELSE → Global team

Step 2: Vertical Match (внутри territory)
    → IF industry IN ["fintech","banking"] → FinServ specialists pool
    → IF company_size >= 1000 → Enterprise pool
    → ELSE → SMB pool

Step 3: Round-Robin (внутри pool)
    → assign to next available rep
    → skip if rep is OOO (calendar check)

Step 4: Fallback
    → IF no match → assign to SDR manager queue

Step 5: Notify
    → Slack DM to assigned rep
    → CRM task: "Respond within 5 minutes"
    → SLA timer start
```

**Инструменты:** HubSpot Workflows / LeanData, Slack, Google Calendar
**Что автоматизирует:** Интеллектуальную маршрутизацию лидов на нужного человека

---

### INT-5 Pre-sales Demo → Calendly + Zoom + HubSpot + Slack (Multi-step)

**Стек:** HubSpot Form → Calendly API → Zoom → Slack → HubSpot
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:** Полный автоматизированный booking flow для демо: от заявки до подтверждённой встречи в Zoom с уведомлениями всем участникам.

**Архитектура (n8n):**
```
HubSpot Form Submission (demo request)
    → n8n:
    │   → Calendly API: create single-use scheduling link
    │       event_type_uuid: "demo-30min"
    │       prefill: {name, email, company}
    │   → HubSpot Update Contact:
    │       demo_requested = true
    │       demo_calendly_link = {link}
    │   → Email to prospect (Resend / SendGrid):
    │       "Here's your scheduling link: {calendly_link}"
    ↓
Calendly Webhook (invitee.created):
    │   → Zoom API: Create Meeting
    │       topic: "Demo: {invitee.company} + Acme"
    │       start_time: {scheduled_time}
    │       duration: 30
    │   → HubSpot Update Deal:
    │       demo_scheduled_date, zoom_join_url
    │       dealstage → "Demo Scheduled"
    │   → Slack #sales-demos:
    │       "📅 Demo booked: {company} with {rep}
    │        Time: {datetime} | Zoom: {link}"
    │   → Email to prospect: confirmation + Zoom link + agenda
    │   → Calendar invite to rep (Google Calendar API)
```

**Инструменты:** HubSpot, Calendly API, Zoom API, Slack, Google Calendar, Resend
**Что автоматизирует:** Весь booking процесс без участия человека

---

### INT-6 Attribution Report: Rockerbox → Supermetrics → Looker Studio Weekly Report

**Стек:** Multi-touch attribution + всенедельный PDF-отчёт
**Сложность:** Средняя

**Описание:** Комплексный еженедельный attribution отчёт: Rockerbox (или Northbeam) данные + ad spend из Supermetrics → агрегация → автоматический Looker Studio PDF → Slack.

**Архитектура:**
```
Schedule Trigger (каждый понедельник 08:00)
    → Supermetrics API: fetch last week ad spend by channel
    → Rockerbox API: fetch attributed conversions + revenue
    → Python / n8n:
    │   JOIN by channel + date
    │   Compute: ROAS, CPL, CAC, attributed_revenue
    → Google Sheets: update "Weekly Attribution" tab
    → Looker Studio (auto-refresh from Sheets):
    │   → Export PDF report (via Looker Studio Scheduling)
    → Slack #marketing-leadership:
    │   "📊 Weekly Attribution Report attached
    │    Top channel: {channel} (ROAS {roas}x)
    │    Total attributed revenue: ${revenue}"
```

**Инструменты:** Rockerbox/Northbeam, Supermetrics, Google Sheets, Looker Studio, Slack, Python/n8n
**Что автоматизирует:** Еженедельный attribution briefing без ручной сборки

---

## Appendix: Stats

### Сводная таблица всех шаблонов

| # | Название | Платформа | Раздел | Сложность | CRM | BI | 🇷🇺 | Compliance |
|---|----------|-----------|--------|-----------|-----|----|-----|------------|
| 1 | Website Form → HubSpot → Slack | n8n | S1 | Начальная | HubSpot | — | — | — |
| 2 | Lead Scoring: Behavior + Firmographic | n8n + Python | S1 | Продвинутая | HubSpot | — | — | — |
| 3 | Duplicate Contact Cleanup (Dedupe) | n8n + Python | S1 | Средняя | HubSpot | Sheets | — | — |
| 4 | Enrichment: Clearbit + Kontur.Fokus | n8n | S1 | Средняя | HubSpot | — | ✅ | — |
| 5 | SLA Breach Alert 24h Escalation | n8n | S1 | Средняя | HubSpot | — | — | — |
| 6 | Email Bounces → CRM Suppression | n8n | S1 | Средняя | HubSpot/amoCRM | Sheets | — | — |
| 7 | PostHog → HubSpot PQL Sync | n8n | S1 | Средняя | HubSpot | — | — | — |
| 8 | GDPR / ФЗ-152 Multi-System Delete | n8n | S1 | Продвинутая | Multi-CRM | — | ✅ | ФЗ-152 / GDPR |
| 9 | Typeform → amoCRM Lead | Make.com | S2 | Начальная | amoCRM | — | ✅ | — |
| 10 | Битрикс24 Webhook → Google Sheets | Make.com | S2 | Начальная | Bitrix24 | Sheets | ✅ | — |
| 11 | ClickUp Task from HubSpot Deal Stage | Make.com | S2 | Начальная | HubSpot | — | — | — |
| 12 | Zoom Webinar → HubSpot List | Make.com | S2 | Средняя | HubSpot | — | — | — |
| 13 | amoCRM Webhook → Slack Digest | Albato | S2 | Начальная | amoCRM | — | ✅ | — |
| 14 | ApiX-Drive: Multi-Source → CRM | ApiX-Drive | S2 | Начальная | amoCRM/Bitrix | — | ✅ | — |
| 15 | Website Form → HubSpot → Slack | Zapier | S3 | Начальная | HubSpot | — | — | — |
| 16 | Salesforce Opportunity → Slack #wins | Zapier | S3 | Начальная | Salesforce | — | — | — |
| 17 | Pipeline Velocity Stuck Deals Alert | Zapier | S3 | Средняя | HubSpot | — | — | — |
| 18 | Notion CRM → Pipedrive on Conversion | Zapier | S3 | Средняя | Pipedrive | — | — | — |
| 19 | HubSpot Round-Robin Lead Routing | HubSpot native | S4 | Начальная | HubSpot | — | — | — |
| 20 | Churn Prediction → HubSpot (Hightouch) | HubSpot + Hightouch | S4 | Продвинутая | HubSpot | BQ | — | — |
| 21 | amoCRM Demo → Calendly + Zoom + Slack | amoCRM + n8n | S4 | Средняя | amoCRM | — | ✅ | — |
| 22 | Bitrix24 Revenue Ops Weekly Digest | Bitrix24 + n8n | S4 | Средняя | Bitrix24 | Sheets | ✅ | — |
| 23 | HubSpot ↔ Salesforce Cross-CRM Sync | Zapier/Workato | S4 | Продвинутая | Multi | — | — | — |
| 24 | amoCRM Scoring + Telegram Notify | amoCRM + n8n | S4 | Средняя | amoCRM | — | ✅ | — |
| 25 | Pipedrive → BigQuery Nightly (Airbyte) | Airbyte + BQ | S5 | Средняя | Pipedrive | BQ | — | — |
| 26 | dbt Models → Hightouch → CRM Activation | dbt + Hightouch | S5 | Продвинутая | Multi | BQ | — | — |
| 27 | Customer.io → BQ → Looker Studio Cohort | Airbyte + Hightouch | S5 | Продвинутая | Customer.io | LS | — | — |
| 28 | Segment → mParticle → Destinations | Census + mParticle | S5 | Продвинутая | Multi | BQ | — | — |
| 29 | Looker Studio: GA4 + Yandex + Ads + CRM | Looker Studio | S6 | Средняя | HubSpot | LS | ✅ | — |
| 30 | Power BI Marketing Attribution Template | Power BI | S6 | Средняя | HubSpot | PBI | — | — |
| 31 | Metabase Pipeline Velocity SQL | Metabase | S6 | Средняя | Any | MB | — | — |
| 32 | Yandex DataLens Marketing Dashboard | DataLens | S6 | Начальная | amoCRM/Bitrix | DL | ✅ | ФЗ-152 |
| 33 | Yandex.Direct + Метрика → amoCRM | n8n | RU | Средняя | amoCRM | DL | ✅ | — |
| 34 | ФЗ-152 Consent Capture → Bitrix24 | n8n | RU | Средняя | Bitrix24 | — | ✅ | ФЗ-152 |
| 35 | SendPulse → amoCRM Activity Sync | n8n | RU | Начальная | amoCRM | — | ✅ | — |
| 36 | Авито → Bitrix24: Lead Capture | ApiX-Drive | RU | Начальная | Bitrix24 | — | ✅ | — |
| 37 | Roistat → amoCRM: End-to-End Attribution | Roistat | RU | Средняя | amoCRM | Roistat | ✅ | — |
| 38 | ВКонтакте Lead Ads → amoCRM (Albato) | Albato | RU | Начальная | amoCRM | — | ✅ | — |
| 39 | Funnel.io + Supermetrics Parallel Sync | Funnel.io | INT | Средняя | — | BQ/Sheets | — | — |
| 40 | Rockerbox Attribution API → Sheets | Python | INT | Средняя | — | Sheets | — | — |
| 41 | Segment → mParticle CDP Setup | Segment | INT | Продвинутая | Multi | BQ | — | — |
| 42 | Lead Routing: Round-Robin + Geo + Vertical | LeanData | INT | Продвинутая | HubSpot/SF | — | — | — |
| 43 | Demo Booking Full Flow (Calendly + Zoom) | n8n | INT | Средняя | HubSpot | — | — | — |
| 44 | Weekly Attribution Report (Looker Studio) | Looker Studio | INT | Средняя | — | LS | — | — |

---

### Статистика по платформам

| Платформа | Кол-во шаблонов |
|-----------|----------------|
| n8n | 8 |
| Make.com / Albato / ApiX-Drive | 6 |
| Zapier | 4 |
| CRM-native (HubSpot, Bitrix24, amoCRM) | 6 |
| Reverse-ETL (Hightouch / Census / Airbyte) | 4 |
| BI Dashboards | 4 |
| 🇷🇺 Playbooks | 6 |
| 🌍 International Playbooks | 6 |
| **Итого** | **44** |

### Compliance Coverage

| Требование | Кол-во шаблонов |
|-----------|----------------|
| ФЗ-152 (явный) | 3 (шаблоны 8, 32, 34) |
| GDPR | 1 (шаблон 8) |
| Данные в РФ-инфраструктуре | 12+ шаблонов 🇷🇺 |

### Ключевые паттерны

**Центральная нервная система CRM-оркестрации:**
1. **Capture** — форма / реклама / вебхук → CRM (шаблоны 1, 9, 14, 15, 36, 38)
2. **Enrich** — Clearbit / Kontur.Fokus / Segment обогащение (шаблоны 4, 26, 28)
3. **Score** — поведение + фирмографика → score в CRM (шаблоны 2, 7, 20)
4. **Route** — round-robin + geo + vertical (шаблоны 19, 24, 42)
5. **Nurture** — последовательности по стадиям (шаблоны 12, 18, 21)
6. **Measure** — BI дашборды + attribution (шаблоны 29-32, 40, 44)
7. **Comply** — ФЗ-152 / GDPR автоматизация (шаблоны 8, 34)

**Российский стек (альтернативы западным инструментам):**
- Zapier → Albato / ApiX-Drive
- Segment → Roistat
- HubSpot → amoCRM / Bitrix24
- Looker Studio → Yandex DataLens
- Clearbit → Kontur.Fokus
- Mailchimp → SendPulse / Unisender
- Google Ads → Yandex.Direct
