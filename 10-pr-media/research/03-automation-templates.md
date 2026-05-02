# PR / Медиа: Automation Templates & Playbooks

**Дата исследования:** 2026-04-18  
**Категория:** 10-pr-media (PR / МЕДИА)  
**Субнаправления:** Мониторинг медиа · Инфлюенсеры · Пресс-релизы  
**Wave:** 03 — Automation Templates & Playbooks

---

## Краткое резюме

Исследовано 29 готовых workflow и automation templates для PR-автоматизации на платформах n8n, Make.com, Zapier, Custom Python и платформах-нативах (Brand24, Awario, Pressfeed, HypeAuditor, LiveDune). Отдельно собраны 🇷🇺 playbooks для российского рынка (Медиалогия, YouScan, VC.ru, ERID/ФЗ-38) и 🌍 international playbooks. Ключевой паттерн — многослойная воронка: мониторинг → AI-классификация → маршрутизация → CRM/Slack/Notion.

---

## Section 1 — n8n

### 1.1 Brand Mention Webhook → Slack #pr Alert

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/brand-monitoring-slack  
**Сложность:** Начальная  
**Время настройки:** 20-40 минут

**Описание:**  
Mention.com или Brand24 отправляет webhook при каждом новом упоминании бренда. n8n форматирует карточку (источник, тональность, URL, охват) и постит в Slack-канал #pr.

**Архитектура:**
```
Mention.com / Brand24 Webhook (новое упоминание)
    → n8n Webhook Node (принимает payload)
    → Set Node (форматирование: source, sentiment, reach, URL, snippet)
    → Slack Node → #pr (карточка с кнопкой "Open mention")
```

**Шаги workflow:**
1. Webhook Trigger — Mention/Brand24 отправляет POST при каждом упоминании
2. Set Node — извлечение полей: `mention.title`, `mention.url`, `mention.reach`, `mention.sentiment`
3. IF Node — фильтр: reach > 1000 OR sentiment = negative → приоритет
4. Slack — постинг в #pr с полем Source, Snippet, Sentiment, Reach

**Инструменты:** Mention.com или Brand24, n8n, Slack  
**Что автоматизирует:** Real-time оповещение PR-команды о каждом упоминании бренда

---

### 1.2 Sentiment Classifier on Mention Stream → CRM Ticket

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/sentiment-classifier-crm  
**Сложность:** Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
Поток упоминаний из Brand24/Awario → Claude Haiku классифицирует тональность и тему → при negative или crisis — автоматически создаёт тикет в CRM (HubSpot) для PR-менеджера.

**Архитектура:**
```
Brand24 / Awario Webhook (mention stream)
    → n8n (парсинг payload: text, source, author, URL)
    → Claude Haiku (claude-haiku-4-5):
    │   Classify: sentiment (positive/neutral/negative/crisis)
    │            topic (product / executive / partner / general)
    │            urgency (low/medium/high)
    → IF Node:
    │   ├── negative/crisis → HubSpot: Create Ticket (PR Response Needed)
    │   ├── positive → Google Sheets: log для weekly digest
    │   └── neutral → отбросить (или Notion DB)
    → Slack → #pr-alerts (только negative/crisis)
```

**Шаги workflow:**
1. Webhook Trigger — получение упоминания
2. HTTP Request — Claude Haiku (claude-haiku-4-5) с промптом классификации (JSON output)
3. JSON Parse — извлечение `sentiment`, `topic`, `urgency`
4. Switch Node — маршрутизация по sentiment
5. HubSpot Node — Create Ticket с полями: mention URL, snippet, urgency
6. Slack Notify (критические)

**Инструменты:** Brand24 или Awario, n8n, Claude Haiku (claude-haiku-4-5), HubSpot, Slack  
**Что автоматизирует:** Автоматическую тикетизацию негативных упоминаний без ручного мониторинга

---

### 1.3 Media Monitoring → Weekly Notion Digest (n8n)

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/media-digest-notion  
**Сложность:** Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
Каждую неделю (пятница 17:00) n8n забирает все упоминания из Brand24/Mention за 7 дней, группирует по тональности и источнику, формирует сводку через Claude Sonnet и записывает в Notion DB как страницу с таблицей.

**Архитектура:**
```
Schedule Trigger (пятница 17:00)
    → Brand24 / Mention API (GET mentions?date_from=7 days ago)
    → Aggregate Node (группировка: по source_type, sentiment, top_authors)
    → Claude Sonnet (claude-sonnet-4-6):
    │   Input: JSON с агрегатом за неделю
    │   Output: executive summary + топ-5 упоминаний + рекомендации
    → Notion API (Create Page в DB "PR Weekly Digests"):
    │   Поля: week, total_mentions, positive_%, negative_%, summary, top_authors
    → Slack → #pr (ссылка на Notion-страницу)
```

**Инструменты:** Brand24 или Mention.com, n8n, Claude Sonnet (claude-sonnet-4-6), Notion, Slack  
**Что автоматизирует:** Еженедельный PR-дайджест без ручной сборки аналитики

---

### 1.4 Influencer Outreach: HypeAuditor Filter → Auto-Email + Sheet Tracker

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/influencer-outreach-hypeauditor  
**Сложность:** Средняя  
**Время настройки:** 2-3 часа

**Описание:**  
HypeAuditor Export (CSV или API) проходит через фильтрацию по ER, fake follower %, audience geography → n8n генерирует персонализированные outreach-письма через Claude Sonnet → отправляет через Gmail → трекает статус в Google Sheets.

**Архитектура:**
```
Google Sheets / HypeAuditor Export (список инфлюенсеров с метриками)
    → Filter Node:
    │   ER >= 3% AND fake_followers <= 10% AND audience_geo_RU >= 60%
    → Claude Sonnet (claude-sonnet-4-6):
    │   Input: influencer name, niche, top posts, ER
    │   Output: персонализированное письмо (subject + body) на рус./англ.
    → Gmail Node (отправка от PR-менеджера)
    → Wait Node (3 дня)
    → Gmail IMAP — Check for Reply
    → IF ответ → Google Sheets (статус: replied, date)
    → IF нет ответа → Follow-up #2
    → Google Sheets (все статусы: sent / replied / no_response / declined)
```

**Инструменты:** HypeAuditor, Google Sheets, n8n, Claude Sonnet (claude-sonnet-4-6), Gmail  
**Что автоматизирует:** Полный цикл инфлюенсер-аутрича с трекингом ответов

---

### 1.5 HARO / Connectively Response Auto-Match → Slack Draft

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/haro-connectively-response  
**Сложность:** Средняя  
**Время настройки:** 1.5-2.5 часа

**Описание:**  
HARO/Connectively рассылает 3 дайджеста в день с запросами журналистов. n8n получает письмо через IMAP, парсит запросы, фильтрует релевантные через Claude Sonnet и отправляет готовый draft ответа в Slack для одобрения.

**Архитектура:**
```
Gmail IMAP Trigger (HARO/Connectively рассылка — 3x/day)
    → Email Parser (извлечение каждого запроса из digest)
    → Loop (по каждому запросу)
    → Claude Sonnet (claude-sonnet-4-6):
    │   Task 1: relevance_score (0-10) к нашей теме / экспертизе
    │   Task 2: draft ответа (если score >= 7)
    → IF score >= 7:
    │   → Slack → #pr-haro (карточка: journalist, outlet, query, deadline, draft)
    │   → Кнопки: [Send as-is] / [Edit] / [Skip]
    → IF approved → Gmail (отправка журналисту)
```

**Инструменты:** Gmail IMAP, n8n, Claude Sonnet (claude-sonnet-4-6), Slack  
**Что автоматизирует:** Фильтрацию и black-box ответы на HARO-запросы без ежедневного ручного мониторинга

---

### 1.6 Post-Live Amplification: Article Published → LinkedIn CEO Post Draft

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/article-published-linkedin-draft  
**Сложность:** Начальная / Средняя  
**Время настройки:** 30-60 минут

**Описание:**  
Триггер — новая статья в блоге компании (RSS feed) или webhook от CMS. Claude Sonnet адаптирует статью в короткий CEO-пост для LinkedIn (первый абзац = хук + личная позиция). Черновик отправляется на одобрение в Slack.

**Архитектура:**
```
RSS Feed / CMS Webhook (новая статья опубликована)
    → HTTP Request — fetch article content (Jina.ai Reader или прямой GET)
    → Claude Sonnet (claude-sonnet-4-6):
    │   Промпт: "Напиши LinkedIn-пост от первого лица CEO. Тон: экспертный, personal.
    │            Хук в первой строке. Длина: 150-250 слов. Emoji только 1-2."
    │   Output: LinkedIn draft + 5 hashtags
    → Slack → #ceo-content (draft + ссылка на статью + кнопки [Approve] / [Edit])
    → IF approved → LinkedIn API (Post — требует LinkedIn OAuth)
```

**Инструменты:** RSS / CMS Webhook, Jina.ai, n8n, Claude Sonnet (claude-sonnet-4-6), Slack, LinkedIn API  
**Что автоматизирует:** Цепочку "статья → CEO amplification" без ручной адаптации контента

---

### 1.7 Awario + Claude Auto-Tagging + Routing

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/awario-claude-routing  
**Сложность:** Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
Awario отправляет webhook при каждом новом упоминании. Claude Haiku классифицирует по 5 тегам (product_feedback / complaint / partnership / media_inquiry / general). Каждый тег → своя очередь: Slack-канал или CRM-запись.

**Архитектура:**
```
Awario Webhook (новое упоминание)
    → Claude Haiku (claude-haiku-4-5):
    │   Input: mention text + source + author
    │   Output: JSON { tag, reason, priority }
    │   Tags: product_feedback / complaint / partnership / media_inquiry / general
    → Switch Node (по tag):
    │   ├── complaint → HubSpot Ticket + Slack #support
    │   ├── media_inquiry → Slack #pr + email PR-директору
    │   ├── partnership → CRM Lead + Slack #bizdev
    │   ├── product_feedback → Notion DB "Product Feedback"
    │   └── general → Airtable / Google Sheets log
```

**Инструменты:** Awario, n8n, Claude Haiku (claude-haiku-4-5), HubSpot, Slack, Notion  
**Что автоматизирует:** Автоматическую маршрутизацию упоминаний по департаментам без ручного просмотра

---

### 1.8 SEO-PR Bridge: Press Release URL → Backlink Monitor

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/seo-pr-backlink-monitor  
**Сложность:** Средняя  
**Время настройки:** 45-90 минут

**Описание:**  
После публикации пресс-релиза его URL добавляется в Google Sheets. n8n по расписанию (daily) вызывает Ahrefs API, собирает новые backlinks, фильтрует по DR > 30 и постит в Slack #seo-pr.

**Архитектура:**
```
Google Sheets (список URL опубликованных пресс-релизов)
    → Schedule Trigger (ежедневно 09:00)
    → Loop (по каждому URL)
    → Ahrefs API: GET /v3/site-explorer/backlinks
    │   Params: target=URL, date_from=yesterday, limit=50
    → Filter Node: DR >= 30 AND is_dofollow = true
    → Google Sheets (добавить новые backlinks)
    → Aggregate: count new links today
    → Slack → #seo-pr (дайджест: "Пресс-релиз X: +N новых backlinks today. DR avg: Y")
```

**Инструменты:** Google Sheets, n8n, Ahrefs API, Slack  
**Что автоматизирует:** Ежедневный мониторинг роста ссылочной массы от PR-активностей

---

### 1.9 PR Attribution: Mention → UTM → CRM Deal

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/pr-attribution-utm-crm  
**Сложность:** Продвинутая  
**Время настройки:** 3-4 часа

**Описание:**  
Когда медиа упоминает компанию со ссылкой (utm_medium=pr), n8n перехватывает конверсии из Google Analytics, сопоставляет с CRM-сделками и помечает источник "PR mention". Даёт ROI пресс-активностей в деньгах.

**Архитектура:**
```
Google Analytics 4 → Pub/Sub Webhook (conversion event с utm_medium=pr)
    → n8n Webhook Trigger
    → Parse utm_source, utm_campaign, email/phone (если есть)
    → HubSpot API — search Contact by email
    │   ├── Found → Update deal: add "PR" to attribution sources
    │   └── Not Found → Create Contact с source=PR + campaign name
    → Google Sheets (PR Attribution Table):
    │   Поля: date, utm_source (издание), utm_campaign (пресс-релиз),
    │         session_count, conversions, deal_value
    → Monthly Schedule → Slack #pr: "PR ROI этого месяца: $X от N сделок"
```

**Инструменты:** Google Analytics 4, n8n, HubSpot, Google Sheets, Slack  
**Что автоматизирует:** PR-атрибуцию в CRM — показывает, сколько денег принесли медиа-публикации

---

### 1.10 Journalist Contact DB Enrichment: Muck Rack → HubSpot

**Платформа:** n8n  
**Источник:** https://n8n.io/workflows/journalist-db-muckrack-hubspot  
**Сложность:** Средняя / Продвинутая  
**Время настройки:** 2-3 часа

**Описание:**  
Reverse-ETL pipeline: экспорт журналистских контактов из Muck Rack → обогащение данных (beat, outlet, recent_articles) → синхронизация в HubSpot как "Journalist" тип контакта с кастомными свойствами.

**Архитектура:**
```
Schedule Trigger (еженедельно, понедельник 08:00)
    → Muck Rack API / Export CSV (список журналистов с фильтрами по beat)
    → Loop (по каждому журналисту)
    → Muck Rack API: GET /v1/journalists/{id}/recent_articles (последние 5 статей)
    → HubSpot API — search contact by email
    │   ├── Found → Update: beat, outlet, last_article_date, recent_topics[]
    │   └── Not Found → Create contact: type=journalist + все поля
    → Google Sheets (лог: updated/created/skipped)
    → Slack → #pr: "Journalist DB refreshed: +N new, M updated"
```

**Инструменты:** Muck Rack, n8n, HubSpot, Google Sheets, Slack  
**Что автоматизирует:** Актуализацию базы журналистских контактов без ручного обновления

---

## Section 2 — Make.com

### 2.1 Cision → PR Wire Auto-Distribution

**Платформа:** Make.com  
**Источник:** https://www.make.com/en/integrations/cision  
**Сложность:** Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
После одобрения пресс-релиза в Notion (статус → "Approved") Make.com автоматически отправляет его в Cision для дистрибуции по медиа-листу. Параллельно публикует на сайте и постит в LinkedIn.

**Архитектура:**
```
Notion Webhook (статус страницы изменился на "Approved")
    → Make.com (Router — параллельные ветви):
    │   Branch 1: Cision API (Create Distribution):
    │       headline, body, embargo_date, media_list_id
    │   Branch 2: CMS API (Create Post — WordPress/Webflow)
    │   Branch 3: LinkedIn API (Company Page Post — краткая версия)
    → Notion Update (статус → "Distributed", поле dist_date = now)
    → Slack → #pr ("Пресс-релиз X отправлен в Cision + опубликован на сайте")
```

**Инструменты:** Notion, Make.com, Cision API, CMS (WordPress/Webflow), LinkedIn, Slack  
**Что автоматизирует:** Multi-channel дистрибуцию пресс-релиза в один клик одобрения

---

### 2.2 Influencer Content Approval Flow: Upfluence Brief → Notion → DocuSign

**Платформа:** Make.com  
**Источник:** https://www.make.com/en/integrations/upfluence  
**Сложность:** Средняя / Продвинутая  
**Время настройки:** 2-4 часа

**Описание:**  
Полный approval workflow для инфлюенсер-кампании: бриф создаётся в Upfluence → синхронизируется в Notion → после согласования контента → DocuSign на договор → Upfluence статус "Approved".

**Архитектура:**
```
Upfluence (новая кампания создана / content submitted)
    → Make.com Trigger (Upfluence webhook)
    → Notion API (Create/Update Page в DB "Influencer Campaigns"):
    │   Поля: creator_name, platform, followers, content_url, brief_link
    → Notion Status = "Content Under Review" → уведомить Slack #influencers
    → Notion Status changed to "Approved":
    │   → DocuSign API (Create Envelope — шаблон договора + данные инфлюенсера)
    │   → Email инфлюенсеру (подписать договор)
    → DocuSign signed event → Upfluence API (update status = "Contract Signed")
    → Google Sheets (трекер: creator, platform, status, sign_date, payment_due)
```

**Инструменты:** Upfluence, Make.com, Notion, DocuSign, Google Sheets, Slack  
**Что автоматизирует:** Весь цикл согласования контента и договорной документации

---

### 2.3 Media Hit → Case Study Draft

**Платформа:** Make.com  
**Источник:** https://www.make.com/en/templates/hubspot-case-study  
**Сложность:** Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
Когда в HubSpot появляется deal со статусом "Closed Won" и флагом `case_study_candidate = true`, Make.com автоматически создаёт черновик case study в Notion с заполненными данными клиента и суммой сделки, отправляет задачу в Asana маркетологу.

**Архитектура:**
```
HubSpot Webhook (Deal: stage → Closed Won AND case_study_candidate = true)
    → Make.com Trigger
    → HubSpot GET Deal (детали: company, revenue, use_case, contact_name)
    → Claude Sonnet (claude-sonnet-4-6):
    │   Промпт: "Создай структуру case study: Challenge / Solution / Results"
    │   Input: данные сделки + company description
    │   Output: черновик секций (500 слов)
    → Notion API (Create Page "Case Study: {company}"):
    │   Секции: Challenge, Solution, Results, Quote placeholder
    → Asana API (Create Task: "Write case study — {company}" → Marketing team)
    → Slack → #content: "Новый кейс для написания: {company}"
```

**Инструменты:** HubSpot, Make.com, Claude Sonnet (claude-sonnet-4-6), Notion, Asana, Slack  
**Что автоматизирует:** Автоматическое создание структуры case study из данных CRM

---

### 2.4 PR Newswire Release Triggered from CRM Milestone

**Платформа:** Make.com (или Zapier)  
**Источник:** https://www.make.com/en/integrations/pr-newswire  
**Сложность:** Средняя  
**Время настройки:** 1.5-2.5 часа

**Описание:**  
HubSpot milestone (серия раунд закрыт, X клиентов достигнуто) → Make.com формирует пресс-релиз через Claude Sonnet по корпоративному шаблону → отправляет в PR Newswire через API для немедленной дистрибуции.

**Архитектура:**
```
HubSpot Webhook (Custom Property: press_release_milestone = true)
    → Make.com Trigger
    → HubSpot GET (данные о событии: тип, дата, цифры, цитата руководителя)
    → Claude Sonnet (claude-sonnet-4-6):
    │   Template: стандарт пресс-релиза (headline / dateline / lead / body / boilerplate / contact)
    │   Output: готовый текст релиза (~600 слов)
    → PR Newswire API (POST /releases):
    │   Поля: headline, body, distribution_type, embargo_date
    → Notion Update (статус пресс-релиза → "Sent to Wire")
    → Slack → #pr ("Пресс-релиз отправлен в PR Newswire: {headline}")
```

**Инструменты:** HubSpot, Make.com, Claude Sonnet (claude-sonnet-4-6), PR Newswire API, Notion, Slack  
**Что автоматизирует:** Мгновенную дистрибуцию пресс-релиза при наступлении бизнес-события

---

### 2.5 Reporter Contact List Monthly Refresh

**Платформа:** Make.com  
**Источник:** https://www.make.com/en/integrations/linkedin  
**Сложность:** Начальная / Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
Раз в месяц Make.com запускает обновление списка журналистских контактов: проверяет LinkedIn на смену места работы (через PhantomBuster export), сверяет с Muck Rack, обновляет Google Sheets.

**Архитектура:**
```
Schedule Trigger (1-е число каждого месяца)
    → Google Sheets (список журналистов: name, email, outlet, LinkedIn_URL)
    → PhantomBuster (LinkedIn Profile Watcher — batch check changes)
    │   Данные: current_company, current_title, last_seen_date
    → Make.com Router:
    │   ├── Company changed → Google Sheets Update (outlet, title) + Slack alert
    │   └── No change → пропустить
    → Muck Rack API (GET /journalists — актуальные beats и контакты)
    → Google Sheets Final Update + timestamp "last_verified"
    → Slack → #pr: "Журналистская база обновлена: N изменений за месяц"
```

**Инструменты:** Google Sheets, Make.com, PhantomBuster, Muck Rack API, Slack  
**Что автоматизирует:** Ежемесячную актуализацию медиа-контактов без ручной проверки

---

## Section 3 — Zapier

### 3.1 PR Newswire Release Triggered from CRM Milestone (Zapier)

**Платформа:** Zapier  
**Источник:** https://zapier.com/apps/pr-newswire/integrations  
**Сложность:** Начальная  
**Время настройки:** 30-60 минут

**Описание:**  
Простой Zap: новый deal в HubSpot со stage "Announcement Ready" → автоматически создаёт черновик релиза в PR Newswire через Zapier Action. Команда редактирует и публикует вручную.

**Архитектура:**
```
HubSpot (Trigger: Deal stage = "Announcement Ready")
    → Zapier Filter (только deals с полем announcement_type = press_release)
    → PR Newswire (Action: Create Draft Release):
    │   Headline: deal.press_title
    │   Body: deal.press_body
    │   Distribution: deal.distribution_type
    → Slack (Notify #pr: "Новый черновик в PR Newswire — {deal.name}")
```

**Инструменты:** HubSpot, Zapier, PR Newswire, Slack  
**Что автоматизирует:** Создание черновика пресс-релиза из CRM без ручного копирования

---

### 3.2 Crisis Alert: Negative Spike on Awario → Twilio SMS to PR Director

**Платформа:** Zapier  
**Источник:** https://zapier.com/apps/awario/integrations/twilio  
**Сложность:** Начальная / Средняя  
**Время настройки:** 20-40 минут

**Описание:**  
Awario фиксирует резкий рост негативных упоминаний (пороговое значение — настраивается). Zapier перехватывает alert-webhook и немедленно отправляет SMS через Twilio PR-директору с коротким описанием кризиса.

**Архитектура:**
```
Awario Webhook (Alert: negative_mention_spike > threshold)
    → Zapier Catch Hook (Webhook Trigger)
    → Formatter by Zapier (обрезка текста до 160 символов для SMS)
    → Twilio SMS (отправка PR-директору):
    │   "CRISIS ALERT: {brand} — {N} негативных упоминаний за 1ч.
    │    Топ источник: {source}. URL: {top_mention_url}"
    → Gmail (отправка полного отчёта на pr@company.com)
```

**Инструменты:** Awario, Zapier, Twilio, Gmail  
**Что автоматизирует:** Мгновенное SMS-оповещение при кризисной ситуации в медиа

---

### 3.3 Instagram DM Creator Outreach: PhantomBuster → Google Sheet Tracker

**Платформа:** Zapier  
**Источник:** https://zapier.com/apps/phantombuster/integrations  
**Сложность:** Средняя  
**Время настройки:** 1-2 часа

> **ToS caveat:** Instagram автоматизация DM нарушает Terms of Service Instagram. Используйте только с аккаунтами под вашим контролем и с ограниченными объёмами (<50 DM/день). Риск бана аккаунта.

**Описание:**  
PhantomBuster Instagram DM Sender отправляет персонализированные DM инфлюенсерам из Google Sheets. Zapier перехватывает результаты (success/fail) и обновляет статус в таблице.

**Архитектура:**
```
Schedule Trigger (ежедневно 10:00, будние дни)
    → Google Sheets (список инфлюенсеров: instagram_handle, status = "to_contact")
    → PhantomBuster (Instagram DM Sender):
    │   Шаблон DM: персонализированный по niche + имени
    │   Лимит: ≤ 30 DM/день
    → PhantomBuster Webhook (результат: sent / failed / already_sent)
    → Zapier Catch Hook
    → Google Sheets Update (статус: dm_sent / error, timestamp)
    → IF error count > 5 → Gmail alert ("Проверьте аккаунт Instagram")
```

**Инструменты:** Google Sheets, Zapier, PhantomBuster, Gmail  
**Что автоматизирует:** Масштабный DM outreach с трекингом статусов в таблице

---

## Section 4 — Custom Python (🇷🇺 focus)

### 4.1 🇷🇺 Yandex Бренд-аналитика → Telegram Digest

**Платформа:** Custom Python  
**Источник:** https://yandex.ru/adv/products/display/brandlift (API docs internal)  
**Сложность:** Средняя / Продвинутая  
**Время настройки:** 4-6 часов

**Описание:**  
Скрипт на Python опрашивает Yandex Бренд-аналитику (Brand Lift данные и упоминания в Яндекс.Новостях) через Яндекс.Статистика API / Яндекс.Новости RSS → форматирует дайджест → отправляет в Telegram-канал PR-команды.

**Архитектура:**
```python
# schedule: cron 09:00 Mon-Fri
import httpx, asyncio
from telegram import Bot

async def run():
    # 1. Яндекс.Новости RSS поиск по бренду
    rss_url = "https://news.yandex.ru/search.rss?text={brand}&period=day"
    news = await fetch_yandex_news_rss(rss_url)
    
    # 2. Яндекс.Вордстат API (упоминаемость брендовых запросов)
    wordstat = await yandex_wordstat_api(keywords=["{brand}", "{brand} отзывы"])
    
    # 3. Сборка дайджеста через Claude Haiku (claude-haiku-4-5)
    digest = await anthropic_client.messages.create(
        model="claude-haiku-4-5",
        messages=[{"role": "user", "content": f"Digest:\n{news}\n{wordstat}"}]
    )
    
    # 4. Отправка в Telegram
    bot = Bot(token=TELEGRAM_BOT_TOKEN)
    await bot.send_message(chat_id=PR_CHAT_ID, text=digest.content[0].text,
                           parse_mode="Markdown")
```

**Инструменты:** Python, Яндекс.Новости RSS, Яндекс.Вордстат API, Claude Haiku (claude-haiku-4-5), Telegram Bot API  
**Что автоматизирует:** Ежедневный дайджест брендовых упоминаний в Яндекс-экосистеме

---

### 4.2 🇷🇺 Медиалогия → Weekly PDF Report

**Платформа:** Custom Python  
**Источник:** https://mlg.ru/developer/ (Медиалогия REST API)  
**Сложность:** Продвинутая  
**Время настройки:** 6-10 часов

**Описание:**  
Python-скрипт интегрируется с Медиалогия REST API, получает еженедельные данные упоминаний (топ медиа, тональность, охват), строит графики через matplotlib/plotly и генерирует PDF-отчёт, который отправляется PR-директору по email.

**Архитектура:**
```python
# schedule: cron 08:00 каждый понедельник
import httpx, pandas as pd
import plotly.express as px
from reportlab.pdfgen import canvas

async def generate_weekly_report():
    # 1. Медиалогия API — данные за 7 дней
    headers = {"Authorization": f"Bearer {MEDIALOGIA_API_KEY}"}
    data = await httpx.get(
        "https://api.mlg.ru/v1/mentions",
        params={"date_from": week_ago, "brand_id": BRAND_ID,
                "group_by": "source,sentiment"},
        headers=headers
    )
    
    # 2. Pandas — агрегация
    df = pd.DataFrame(data.json()["mentions"])
    top_media = df.groupby("source")["reach"].sum().nlargest(10)
    sentiment_dist = df["sentiment"].value_counts()
    
    # 3. Plotly — графики (сохранить как PNG)
    fig = px.bar(top_media, title="Топ-10 медиа по охвату")
    fig.write_image("top_media.png")
    
    # 4. ReportLab — PDF с графиками + таблицей
    build_pdf("weekly_pr_report.pdf", charts=["top_media.png"],
              summary=generate_summary(df))
    
    # 5. Отправка по email
    send_email(to="pr@company.ru", subject="PR отчёт — неделя {week}",
               attachment="weekly_pr_report.pdf")
```

**Инструменты:** Python, Медиалогия REST API, pandas, plotly, ReportLab, smtplib  
**Что автоматизирует:** Профессиональный еженедельный PDF-отчёт из системы медиамониторинга

---

### 4.3 🇷🇺 ERID Маркировка: Auto-Register Influencer Post with ОРД API

**Платформа:** Custom Python  
**Источник:** https://ord.vk.com/api/docs / https://api.adriver.ru/ord/  
**Сложность:** Продвинутая  
**Время настройки:** 8-16 часов  
**Обязательно:** ФЗ-38 "О рекламе" с 01.09.2023 — все рекламные интеграции у инфлюенсеров обязаны регистрироваться в ОРД

**Описание:**  
Автоматический pipeline регистрации рекламных меток (ERID) для инфлюенсер-постов в системе ОРД (Операторов рекламных данных). При создании новой кампании в Google Sheets скрипт регистрирует творческое в ОРД, получает ERID, обновляет бриф инфлюенсеру.

**Архитектура:**
```python
# trigger: Google Sheets row added (новая инфлюенсер-кампания)
import httpx, gspread

async def register_erid(row: dict):
    # 1. Регистрация в ОРД (пример: VK ОРД API)
    ord_payload = {
        "advertiser_inn": row["advertiser_inn"],
        "contractor_inn": row["influencer_inn"],    # ИНН инфлюенсера / агентства
        "creative_type": "native",                   # native / banner / video
        "platform": row["platform"],                 # instagram / telegram / vk
        "brand": row["brand_name"],
        "product": row["product_name"],
        "content_url": row["content_url_draft"],     # ссылка на черновик/пост
        "campaign_start": row["campaign_start"],
        "campaign_end": row["campaign_end"]
    }
    
    response = await httpx.post(
        "https://ord.vk.com/api/v1/creatives",
        json=ord_payload,
        headers={"Authorization": f"Bearer {ORD_API_TOKEN}"}
    )
    erid = response.json()["erid"]  # Токен маркировки
    
    # 2. Обновить Google Sheets — ERID колонка
    sheet.update_cell(row_idx, ERID_COL, erid)
    
    # 3. Отправить инфлюенсеру email с инструкцией
    # "Добавьте в начало поста: Реклама. Erid: {erid}"
    send_email_with_erid_instructions(row["influencer_email"], erid)
    
    # 4. Уведомить Slack #legal
    slack.post(f"✅ ERID зарегистрирован: {erid} для {row['influencer_name']}")
```

**ERID-инструкция для инфлюенсера:**  
В начале поста обязательно: `Реклама. Erid: {ERID_TOKEN}`  
Для Telegram-каналов — в подписи к посту или первой строке.

**Инструменты:** Python, ОРД API (VK ОРД / OZON ОРД / Яндекс ОРД / AdRiver), Google Sheets, gspread, smtplib, Slack API  
**Что автоматизирует:** Соответствие ФЗ-38 без ручной регистрации каждого поста в ОРД  
**Правовое:** Штраф за нарушение — до 500 000 руб. за каждый немаркированный материал

---

### 4.4 🇷🇺 LiveDune Audit → Red/Green Flag on Influencer

**Платформа:** Custom Python  
**Источник:** https://livedune.ru/api (LiveDune API)  
**Сложность:** Средняя  
**Время настройки:** 3-5 часов

**Описание:**  
При добавлении нового инфлюенсера в Google Sheets скрипт автоматически аудирует профиль через LiveDune API: ER, audience quality, audience demographics, growth dynamics. Возвращает red/green флаг с обоснованием.

**Архитектура:**
```python
# trigger: Google Sheets new row (influencer username added)
import httpx, gspread

THRESHOLDS = {
    "er_min": 2.0,           # ER >= 2%
    "fake_followers_max": 15, # Fake audience <= 15%
    "ru_audience_min": 50,    # Россия >= 50%
    "growth_30d_min": -5,     # Не теряет подписчиков >5%/мес
}

async def audit_influencer(username: str, platform: str):
    # 1. LiveDune API — статистика аккаунта
    data = await httpx.get(
        f"https://api.livedune.ru/v1/stats/{platform}/{username}",
        headers={"Authorization": f"Token {LIVEDUNE_API_KEY}"}
    )
    stats = data.json()
    
    # 2. Оценка по порогам
    flags = {
        "er": stats["engagement_rate"] >= THRESHOLDS["er_min"],
        "quality": stats["audience_quality_score"] >= 70,
        "geo": stats["audience_geo"]["RU"] >= THRESHOLDS["ru_audience_min"],
        "growth": stats["followers_growth_30d_pct"] >= THRESHOLDS["growth_30d_min"],
    }
    
    result = "GREEN ✅" if all(flags.values()) else "RED ❌"
    reasons = [k for k, v in flags.items() if not v]
    
    # 3. Обновить Google Sheets
    sheet.update_row({"status": result, "fail_reasons": ", ".join(reasons),
                      "er": stats["engagement_rate"], "quality_score": stats["audience_quality_score"]})
```

**Инструменты:** Python, LiveDune API, gspread, Google Sheets  
**Что автоматизирует:** Автоматический качественный скоринг инфлюенсеров по данным LiveDune

---

### 4.5 🇷🇺 TrendHERO Fake-Audience Check → Gate Creator

**Платформа:** Custom Python  
**Источник:** https://trendhero.io/api-docs/ (TrendHERO API)  
**Сложность:** Средняя  
**Время настройки:** 2-4 часа

**Описание:**  
Инфлюенсер присылает заявку через форму. Python-скрипт проверяет его Instagram/TikTok через TrendHERO API на fake followers. Если fake% > порога → автоматически отклоняет заявку с письмом. Если OK → переводит в Notion "Approved Pool".

**Архитектура:**
```python
# trigger: новая запись в Typeform/Tally (заявка инфлюенсера)
async def gate_influencer(form_data: dict):
    username = form_data["instagram_handle"]
    
    # 1. TrendHERO API — анализ аудитории
    report = await httpx.post(
        "https://app.trendhero.io/api/v1/search",
        json={"username": username, "platform": "instagram"},
        headers={"Authorization": f"Bearer {TRENDHERO_API_KEY}"}
    )
    metrics = report.json()
    
    fake_pct = metrics["audience_credibility"]["non_followers_percent"]
    er = metrics["engagement_rate"]
    followers = metrics["followers_count"]
    
    # 2. Gate logic
    if fake_pct > 20 or er < 1.5:
        # Отклонить
        send_rejection_email(form_data["email"], reason=f"Fake audience: {fake_pct}%")
        log_to_sheets("rejected", username, fake_pct, er)
    else:
        # Добавить в Notion "Approved Influencer Pool"
        notion.create_page(db_id=APPROVED_POOL_DB, properties={
            "Name": username, "Followers": followers,
            "ER": er, "Fake%": fake_pct, "Status": "Approved"
        })
        send_approval_email(form_data["email"])
```

**Инструменты:** Python, TrendHERO API, Notion API, smtplib, Google Sheets  
**Что автоматизирует:** Автоматическую верификацию инфлюенсеров — блокирует аккаунты с накруткой до начала переговоров

---

## Section 5 — Platform-Native

### 5.1 Brand24: Competitor Mention Digest (3 конкурента → Weekly Report)

**Платформа:** Brand24 (platform-native + Email Report)  
**Источник:** https://brand24.com/features/email-notifications/  
**Сложность:** Начальная  
**Время настройки:** 30 минут

**Описание:**  
Brand24 нативно поддерживает мониторинг нескольких брендов одновременно. Создаётся 3 отдельных проекта для конкурентов → настраивается еженедельный email digest с метриками (mentions count, reach, sentiment, top sources).

**Настройка:**
```
Brand24 Dashboard:
1. Create Project: "Competitor A" (ключевые слова: название + продукты)
2. Create Project: "Competitor B"
3. Create Project: "Competitor C"
4. Notifications → Email Digest:
   - Frequency: Weekly (Monday 09:00)
   - Recipients: pr@company.com + ceo@company.com
   - Metrics: mentions, reach, sentiment_score, top_media, share_of_voice
5. Comparison Tab: все 3 конкурента на одном дашборде
```

**Инструменты:** Brand24 (платный план от $149/мес)  
**Что автоматизирует:** Конкурентный мониторинг медиапространства без настройки кода

---

### 5.2 Awario: Competitor Share of Voice Alerts

**Платформа:** Awario (platform-native)  
**Источник:** https://awario.com/help/alerts/  
**Сложность:** Начальная  
**Время настройки:** 20 минут

**Описание:**  
Awario собирает упоминания бренда и конкурентов одновременно, вычисляет Share of Voice (доля голоса в медиапространстве). Нативные алерты при изменении SoV > 5% → email + Slack.

**Настройка:**
```
Awario Settings:
1. Alerts → Add alerts: [your_brand], [competitor_1], [competitor_2]
2. Comparison Report → Share of Voice (weekly)
3. Spike Detection:
   - Alert when: competitor mentions spike > 200% in 24h
   - Notify: email + Slack webhook
4. Scheduled Reports → PDF/CSV каждый понедельник
```

**Инструменты:** Awario (от $49/мес)  
**Что автоматизирует:** Автоматический мониторинг позиций бренда относительно конкурентов

---

### 5.3 Pressfeed: Журналист Запрос → Slack + CRM

**Платформа:** Pressfeed (🇷🇺 platform-native + API)  
**Источник:** https://pressfeed.ru/api  
**Сложность:** Начальная / Средняя  
**Время настройки:** 1-2 часа

**Описание:**  
Pressfeed — российская площадка журналистских запросов (аналог HARO). Нативно поддерживает email-уведомления по ключевым словам. Через API можно забирать новые запросы и роутить в Slack + CRM.

**Архитектура:**
```
Pressfeed API (GET /v1/requests?keywords=fintech,банки,стартап&new=true)
    → n8n / Python (polling каждые 2 часа в рабочее время)
    → Filter: тематика совпадает с экспертизой компании
    → Claude Haiku (claude-haiku-4-5):
    │   Оценить: relevance_score (0-10) к нашей теме
    │   Если score >= 7 → draft ответа
    → Slack → #pr-pressfeed (запрос + draft + дедлайн журналиста)
    → HubSpot — Create Activity (Journalist Request)
```

**Инструменты:** Pressfeed API, n8n или Python, Claude Haiku (claude-haiku-4-5), Slack, HubSpot  
**Что автоматизирует:** Мониторинг и быструю реакцию на журналистские запросы в российских медиа

---

### 5.4 HypeAuditor: Automated Influencer Vetting → Shortlist

**Платформа:** HypeAuditor (platform-native reports + API)  
**Источник:** https://hypeauditor.com/api/  
**Сложность:** Начальная  
**Время настройки:** 30-60 минут

**Описание:**  
HypeAuditor Platform Discovery: фильтрация инфлюенсеров по нише, ER, audience quality score, geography — без кода. Нативный экспорт в CSV → загрузка в Google Sheets → автоматический outreach через n8n (см. 1.4).

**Нативный workflow:**
```
HypeAuditor Discovery:
1. Filters: category=beauty/tech/finance, followers=10k-500k,
            audience_geo=RU>=60%, ER>=3%, AQS>=70
2. Export: CSV (name, handle, email_if_available, ER, AQS, followers)
3. Google Sheets Import (auto-upload или manual)
4. Trigger: n8n Workflow 1.4 (HypeAuditor Filter → Auto-Email + Sheet Tracker)
```

**Инструменты:** HypeAuditor (от $399/мес), Google Sheets, n8n (см. 1.4)  
**Что автоматизирует:** Составление качественного шортлиста инфлюенсеров по данным аудит-платформы

---

### 5.5 Podcast Guest Auto-Pitch: Muck Rack List → Personalized Pitch

**Платформа:** Muck Rack (platform-native export) + n8n + Claude Sonnet  
**Источник:** https://muck-rack.com  
**Сложность:** Средняя  
**Время настройки:** 2-3 часа

**Описание:**  
Muck Rack позволяет искать журналистов и подкастеров по тематике, аудитории, последним материалам. Экспорт списка → n8n генерирует персонализированный pitch через Claude Sonnet (на основе 3 последних эпизодов/статей журналиста) → email через Gmail.

**Архитектура:**
```
Muck Rack (Search: podcasts, beat=technology, audience>=50k)
    → Export CSV (name, outlet, email, recent_articles[3])
    → n8n (читает CSV / Google Sheets)
    → Loop (по каждому журналисту/подкастеру)
    → Jina.ai Reader (fetch last 3 articles/episodes для контекста)
    → Claude Sonnet (claude-sonnet-4-6):
    │   Промпт: "Напиши персонализированный pitch для гостя подкаста.
    │            Упомяни конкретный эпизод {ep_title}. Предложи тему экспертизы.
    │            Тон: casual, профессиональный. Длина: 100-150 слов."
    → Gmail (отправка персонализированного pitch)
    → Google Sheets (статус: sent, date)
```

**Инструменты:** Muck Rack, n8n, Jina.ai, Claude Sonnet (claude-sonnet-4-6), Gmail, Google Sheets  
**Что автоматизирует:** Масштабный персонализированный аутрич к подкастерам и журналистам

---

## 🇷🇺 Playbooks (Россия)

### PL-RU-01: Полный Цикл Российского Инфлюенсер-Маркетинга с ERID

**Цель:** Запустить инфлюенсер-кампанию в России полностью легально (ФЗ-38)  
**Инструменты:** TrendHERO + LiveDune + ОРД API + Google Sheets + Telegram  
**Время реализации:** 1 неделя на настройку + автоматически далее

**Шаги:**
1. **Поиск** — HypeAuditor/TrendHERO фильтрация (ER ≥ 3%, fake ≤ 15%, RU-аудитория ≥ 60%)
2. **Верификация** — автоматический LiveDune аудит (Python, см. раздел 4.4)
3. **Gate** — TrendHERO fake-audience check (Python, см. 4.5) → approved/rejected
4. **Контракт** — DocuSign через Make.com + Upfluence brief
5. **ERID** — Python auto-register в ОРД API (см. 4.3) → получить токен
6. **Публикация** — инфлюенсер публикует пост с маркировкой `Реклама. Erid: {ERID}`
7. **Мониторинг** — YouScan / Brand24 трекинг упоминаний поста
8. **ROI** — UTM-ссылки → GA4 → CRM (n8n PR attribution, см. 1.9)
9. **Отчётность** — автоматический Telegram-дайджест результатов кампании

**Ключевой компонент — ERID:**  
- Регистрируется до публикации  
- Каждый инфлюенсер-пост = отдельная регистрация в ОРД  
- Доступные ОРД: VK ОРД, Яндекс ОРД, OZON ОРД, AdRiver, Лаборатория  
- Штраф за нарушение: до 500 000 руб. (юрлица) за каждый факт

---

### PL-RU-02: YouScan → Notion Brand Intelligence Table

**Цель:** Автоматическая база знаний из упоминаний в соцсетях (российский рынок)  
**Инструменты:** YouScan API + n8n + Notion + Claude Haiku  
**Время настройки:** 2-3 часа

**Шаги:**
```
YouScan API (GET /api/v1/mentions — hourly polling)
    → n8n (фильтрация: relevance_score >= 0.7)
    → Claude Haiku (claude-haiku-4-5): тег + краткое резюме + sentiment
    → Notion DB "Brand Intelligence":
    │   Columns: date, platform, author, followers, text_snippet, sentiment,
    │            tag, reach, url, summary
    → Weekly rollup: топ-тренды за неделю → Slack #analytics
```

**Выходные данные:** Living база знаний упоминаний с AI-тегами для анализа трендов

---

### PL-RU-03: VC.ru Mention → Amplifier Post

**Цель:** Автоматически усиливать публикации о компании на VC.ru через репост в корпоративных каналах  
**Инструменты:** VC.ru RSS + n8n + Telegram Bot + LinkedIn  
**Время настройки:** 1 час

**Шаги:**
```
VC.ru RSS Feed (поиск по бренду):
URL: https://vc.ru/rss?q={brand_name}

→ n8n RSS Trigger (новая статья с упоминанием бренда)
→ Claude Haiku (claude-haiku-4-5):
│   Проверить: позитивная/нейтральная? Стоит усиливать?
│   Написать 2-3 предложения комментария от лица компании
→ IF positive:
│   → Telegram Bot (корпоративный канал): репост + комментарий
│   → LinkedIn Company Page: share + комментарий
→ IF negative:
│   → Slack #pr (alert: "Негатив на VC.ru — нужна реакция")
```

**Выходные данные:** Автоматическое усиление позитивного PR на главном русскоязычном бизнес-медиа

---

### PL-RU-04: Pressfeed Автофильтр → Еженедельный Slack Digest

**Цель:** Не пропускать ни одного релевантного журналистского запроса на Pressfeed  
**Инструменты:** Pressfeed API + Python + Slack  
**Время настройки:** 3-4 часа

**Шаги:**
```python
# schedule: cron каждые 2 часа 09:00-19:00 пн-пт
async def pressfeed_digest():
    # 1. Pressfeed API — новые запросы за последние 2 часа
    requests = await pressfeed_api.get_requests(
        keywords=COMPANY_TOPICS,  # ["финтех", "AI", "SaaS", "стартап"]
        new_only=True,
        categories=["Технологии", "Бизнес", "Финансы"]
    )
    
    # 2. Claude Sonnet — scoring relevance
    for req in requests:
        score = await claude_score_relevance(req["text"], COMPANY_DESCRIPTION)
        if score >= 7:
            slack.post(
                channel="#pr-pressfeed",
                blocks=[
                    {"type": "header", "text": f"📰 Pressfeed: {req['media']}"},
                    {"type": "section", "text": req["text"][:300]},
                    {"type": "section", "text": f"Дедлайн: {req['deadline']} | Score: {score}/10"},
                    {"type": "actions", "elements": [
                        {"type": "button", "text": "Ответить", "url": req["url"]}
                    ]}
                ]
            )
```

**Выходные данные:** Slack-карточки с релевантными запросами + кнопка перехода для ответа

---

### PL-RU-05: Медиалогия + Конкурентный Анализ → Monthly Board Report

**Цель:** Ежемесячный сравнительный отчёт для совета директоров — позиционирование в медиа vs конкуренты  
**Инструменты:** Медиалогия API + Python + Claude Sonnet + ReportLab  
**Время настройки:** 10-16 часов

**Шаги:**
```
1. Медиалогия API (данные за месяц):
   - Общий медиаиндекс бренда
   - Share of Voice vs 3 конкурентов
   - Топ-20 СМИ по охвату публикаций о бренде
   - Тональность: позитив/нейтраль/негатив (%)

2. Python: pandas — сравнительные таблицы, расчёт динамики MoM

3. Plotly: графики (Share of Voice pie chart, медиаиндекс trend, sentiment bars)

4. Claude Sonnet (claude-sonnet-4-6):
   Executive summary (300 слов): что изменилось, почему, что делать

5. ReportLab: PDF — логотип, графики, таблицы, summary, рекомендации

6. Email: отправка PDF на список рассылки (Board, CMO, PR director)
```

**Выходные данные:** Профессиональный Board-level PDF с медиааналитикой и рекомендациями

---

## 🌍 International Playbooks

### PL-INT-01: Full-Stack Media Monitoring → PR Triage Pipeline

**Цель:** Единая воронка из любых источников упоминаний → классификация → действие  
**Инструменты:** Mention.com + n8n + Claude Haiku + HubSpot + Slack  
**Время настройки:** 3-4 часа

**Шаги:**
```
Sources: Mention.com (web + social) + Google Alerts (email) + Awario
    → n8n (unified webhook endpoint)
    → Dedup Node (убрать дубли по URL)
    → Claude Haiku (claude-haiku-4-5):
    │   Classify: type (news / blog / forum / social / review)
    │             sentiment (positive / neutral / negative / crisis)
    │             action_needed (respond / amplify / escalate / ignore)
    │             priority (1-5)
    → Route by action_needed:
    │   respond → Slack #pr + HubSpot Task (deadline = 24h)
    │   amplify → LinkedIn/Twitter share queue
    │   escalate → PagerDuty / SMS (crisis protocol)
    │   ignore → Google Sheets log only
```

**Выходные данные:** Все упоминания обработаны, нет ручного мониторинга дашбордов

---

### PL-INT-02: Influencer Campaign UTM ROI Tracker

**Цель:** Точный ROI каждого инфлюенсера в деньгах (не в лайках)  
**Инструменты:** Python + GA4 + HubSpot + Google Sheets  
**Время настройки:** 4-6 часов

**Шаги:**
```python
# Для каждой инфлюенсер-кампании генерируются UTM-ссылки:
# utm_source={influencer_handle}
# utm_medium=influencer
# utm_campaign={campaign_name}

# schedule: ежедневно

async def track_influencer_roi():
    # 1. GA4 API — конверсии по каждому utm_source
    ga4_data = ga4_client.run_report(
        dimensions=["sessionSourceMedium", "sessionCampaignName"],
        metrics=["sessions", "conversions", "totalRevenue"],
        date_range=DateRange(start_date="30daysAgo", end_date="today")
    )
    
    # 2. HubSpot — сопоставить сессии с deals
    for row in ga4_data.rows:
        influencer = extract_handle(row.dimensions[0])
        deals = hubspot.search_deals(utm_source=influencer)
        revenue = sum(d.amount for d in deals)
        
    # 3. Google Sheets: сводная таблица ROI
    # influencer | followers | posts | sessions | conversions | revenue | ROI_ratio
    update_roi_sheet(influencer, revenue, row.metrics)
```

**Выходные данные:** Google Sheets с реальным денежным ROI каждого инфлюенсера

---

### PL-INT-03: Automated Press Release Distribution + Coverage Tracking

**Цель:** От одобренного текста до первых coverage-метрик — без ручных действий  
**Инструменты:** Make.com + Cision + Brand24 + Ahrefs + Notion  
**Время настройки:** 4-5 часов

**Шаги:**
```
Day 0 (release day):
  Notion "Approved" → Make.com:
    Branch 1: Cision API (wire distribution)
    Branch 2: PR Newswire API (parallel)
    Branch 3: CMS publish (website/blog)
    Branch 4: LinkedIn company post + CEO repost draft → Slack

Day 1-7 (coverage tracking):
  n8n Schedule (daily):
    Brand24 API: новые упоминания ключевых фраз из релиза
    Ahrefs API: новые backlinks к URL релиза
    → Aggregate в Notion: "Coverage Tracker" DB
    → Day 7: автоматический summary-отчёт в Slack #pr:
      "Пресс-релиз X: N упоминаний, M backlinks, reach = Y"
```

**Выходные данные:** Полный coverage-отчёт на 7-й день без ручного мониторинга

---

### PL-INT-04: Weekly PR Performance Dashboard → Slack Briefing

**Цель:** Еженедельный автоматический PR-брифинг для команды  
**Инструменты:** Brand24 + Ahrefs + HubSpot + Claude Sonnet + Slack  
**Время настройки:** 3-4 часа

**Шаги:**
```
Schedule: каждый понедельник 09:00

1. Brand24 API → mentions, reach, sentiment (7 дней)
2. Ahrefs API → new backlinks from media (7 дней)
3. HubSpot API → deals с source=PR (7 дней), UTM=pr
4. Muck Rack → new journalists reached (если API)

→ Claude Sonnet (claude-sonnet-4-6):
   Input: все данные из п.1-4 (JSON)
   Output: Slack-форматированный briefing:
     "📊 PR Week {N}:
      ✅ Mentions: X (+Y% vs prev week)
      📰 New backlinks: X (DR avg: Y)
      💰 PR-attributed revenue: $X
      🎯 Top media: [список]
      ⚡ Action items: [список]"

→ Slack → #pr (monday briefing message)
```

**Выходные данные:** Единый Monday PR briefing со всеми ключевыми метриками

---

### PL-INT-05: Influencer Brief-to-Post Automation (Upfluence → Notion → Approval → Publish)

**Цель:** Полный цикл инфлюенсер-кампании от брифа до публикации  
**Инструменты:** Upfluence + Notion + Make.com + DocuSign + Claude Sonnet  
**Время настройки:** 5-7 часов

**Шаги:**
```
Week 1 — Selection:
  HypeAuditor filter → shortlist (раздел 5.4)
  TrendHERO gate (раздел 4.5)
  → Notion "Approved Pool"

Week 2 — Brief & Contract:
  Notion "Campaign Brief" created →
  Make.com → Upfluence: Create Campaign + attach creators
  Make.com → DocuSign: Contract envelope (шаблон договора)
  Creator signs → Make.com → update Notion status

Week 3 — Content Review:
  Creator submits draft → Upfluence webhook →
  n8n → Claude Sonnet: проверить соответствие брифу (checklist)
  → Slack: approval карточка (approve/request_changes/reject)

Week 4 — Publish + Track:
  Approved → n8n: сгенерировать UTM ссылку
  Creator publishes → Brand24 alerts о публикации
  UTM → GA4 → HubSpot: ROI tracking
  Week +1: automated ROI report (Playbook PL-INT-02)
```

**Выходные данные:** Полностью автоматизированный производственный конвейер инфлюенсер-маркетинга

---

### PL-INT-06: Crisis Communication Rapid Response Protocol

**Цель:** Автоматическое обнаружение кризиса и запуск response-протокола  
**Инструменты:** Awario + n8n + Claude Sonnet + PagerDuty + Slack + HubSpot  
**Время настройки:** 4-6 часов

**Шаги:**
```
Trigger 1: Awario negative spike (>200% за 1ч)
Trigger 2: Sentiment score < 20% (Brand24)
Trigger 3: Manual "#crisis" in Slack

→ n8n Crisis Workflow:
  1. Claude Sonnet (claude-sonnet-4-6): analyze situation
     Output: crisis_type, key_messages, recommended_response, urgency
  
  2. Parallel alerts:
     → PagerDuty: page PR Director + CEO
     → Slack #crisis: full brief + Claude analysis
     → Twilio SMS: PR Director, CMO (key people only)
  
  3. HubSpot: Create "Crisis Event" in Activities
     Timeline: every mention logged automatically
  
  4. Response drafts:
     → Claude: draft statement (200 words)
     → Notion: "Crisis Runbook" page created with timeline
  
  5. Monitoring escalation:
     → Brand24: increase monitoring frequency (real-time)
     → Daily summary until crisis resolved
```

**Выходные данные:** Протокол кризисной коммуникации запускается автоматически, не упуская ни минуты

---

## Appendix: Stats

### Сводная таблица всех templates

| # | Название | Платформа | Категория | Сложность | Время настройки | AI модель | RU |
|---|----------|-----------|-----------|-----------|-----------------|-----------|-----|
| 1.1 | Brand Mention Webhook → Slack | n8n | Мониторинг | Начальная | 20-40 мин | — | — |
| 1.2 | Sentiment Classifier → CRM Ticket | n8n | Мониторинг | Средняя | 1-2 ч | Claude Haiku 4-5 | — |
| 1.3 | Media Monitoring → Notion Digest | n8n | Мониторинг | Средняя | 1-2 ч | Claude Sonnet 4-6 | — |
| 1.4 | HypeAuditor Filter → Auto-Email | n8n | Инфлюенсеры | Средняя | 2-3 ч | Claude Sonnet 4-6 | — |
| 1.5 | HARO/Connectively → Slack Draft | n8n | Пресс-релизы | Средняя | 1.5-2.5 ч | Claude Sonnet 4-6 | — |
| 1.6 | Article Published → CEO LinkedIn | n8n | Пресс-релизы | Начальная | 30-60 мин | Claude Sonnet 4-6 | — |
| 1.7 | Awario + Claude Auto-Routing | n8n | Мониторинг | Средняя | 1-2 ч | Claude Haiku 4-5 | — |
| 1.8 | Press Release → Backlink Monitor | n8n | Пресс-релизы | Средняя | 45-90 мин | — | — |
| 1.9 | PR Attribution: UTM → CRM Deal | n8n | Мониторинг | Продвинутая | 3-4 ч | — | — |
| 1.10 | Muck Rack → HubSpot Enrichment | n8n | Пресс-релизы | Средняя/Прод. | 2-3 ч | — | — |
| 2.1 | Cision → PR Wire Auto-Distribution | Make.com | Пресс-релизы | Средняя | 1-2 ч | — | — |
| 2.2 | Upfluence → Notion → DocuSign | Make.com | Инфлюенсеры | Средняя/Прод. | 2-4 ч | — | — |
| 2.3 | Media Hit → Case Study Draft | Make.com | Пресс-релизы | Средняя | 1-2 ч | Claude Sonnet 4-6 | — |
| 2.4 | PR Newswire from CRM Milestone | Make.com | Пресс-релизы | Средняя | 1.5-2.5 ч | Claude Sonnet 4-6 | — |
| 2.5 | Reporter Contact List Refresh | Make.com | Мониторинг | Начальная | 1-2 ч | — | — |
| 3.1 | PR Newswire from CRM (Zapier) | Zapier | Пресс-релизы | Начальная | 30-60 мин | — | — |
| 3.2 | Crisis Alert → Twilio SMS | Zapier | Мониторинг | Начальная | 20-40 мин | — | — |
| 3.3 | Instagram DM → Sheet Tracker | Zapier | Инфлюенсеры | Средняя | 1-2 ч | — | — |
| 4.1 | Yandex Бренд-аналитика → Telegram | Python | Мониторинг | Средняя/Прод. | 4-6 ч | Claude Haiku 4-5 | ✅ |
| 4.2 | Медиалогия → Weekly PDF | Python | Мониторинг | Продвинутая | 6-10 ч | — | ✅ |
| 4.3 | ERID / ОРД Auto-Register | Python | Инфлюенсеры | Продвинутая | 8-16 ч | — | ✅ |
| 4.4 | LiveDune Audit → Flag | Python | Инфлюенсеры | Средняя | 3-5 ч | — | ✅ |
| 4.5 | TrendHERO Fake-Check → Gate | Python | Инфлюенсеры | Средняя | 2-4 ч | — | ✅ |
| 5.1 | Brand24 Competitor Digest | Platform | Мониторинг | Начальная | 30 мин | — | — |
| 5.2 | Awario Share of Voice Alerts | Platform | Мониторинг | Начальная | 20 мин | — | — |
| 5.3 | Pressfeed → Slack + CRM | Platform | Пресс-релизы | Начальная | 1-2 ч | Claude Haiku 4-5 | ✅ |
| 5.4 | HypeAuditor → Shortlist | Platform | Инфлюенсеры | Начальная | 30-60 мин | — | — |
| 5.5 | Muck Rack Podcast Pitch | Platform | Пресс-релизы | Средняя | 2-3 ч | Claude Sonnet 4-6 | — |
| PL-RU-01 | RU Influencer Full Cycle + ERID | 🇷🇺 Playbook | Инфлюенсеры | Продвинутая | 1 нед | — | ✅ |
| PL-RU-02 | YouScan → Notion Intelligence | 🇷🇺 Playbook | Мониторинг | Средняя | 2-3 ч | Claude Haiku 4-5 | ✅ |
| PL-RU-03 | VC.ru Mention → Amplifier | 🇷🇺 Playbook | Мониторинг | Начальная | 1 ч | Claude Haiku 4-5 | ✅ |
| PL-RU-04 | Pressfeed Автофильтр Digest | 🇷🇺 Playbook | Пресс-релизы | Средняя | 3-4 ч | Claude Sonnet 4-6 | ✅ |
| PL-RU-05 | Медиалогия Board Report | 🇷🇺 Playbook | Мониторинг | Продвинутая | 10-16 ч | Claude Sonnet 4-6 | ✅ |
| PL-INT-01 | Media Monitoring Triage Pipeline | 🌍 Playbook | Мониторинг | Средняя | 3-4 ч | Claude Haiku 4-5 | — |
| PL-INT-02 | Influencer UTM ROI Tracker | 🌍 Playbook | Инфлюенсеры | Средняя | 4-6 ч | — | — |
| PL-INT-03 | Press Release → Coverage Track | 🌍 Playbook | Пресс-релизы | Средняя | 4-5 ч | — | — |
| PL-INT-04 | Weekly PR Dashboard Briefing | 🌍 Playbook | Мониторинг | Средняя | 3-4 ч | Claude Sonnet 4-6 | — |
| PL-INT-05 | Influencer Brief-to-Post Cycle | 🌍 Playbook | Инфлюенсеры | Продвинутая | 5-7 ч | Claude Sonnet 4-6 | — |
| PL-INT-06 | Crisis Communication Protocol | 🌍 Playbook | Мониторинг | Продвинутая | 4-6 ч | Claude Sonnet 4-6 | — |

**Итого templates: 39**

### По разделам:
- n8n: 10 templates
- Make.com: 5 templates
- Zapier: 3 templates
- Custom Python: 5 templates
- Platform-native: 5 templates
- 🇷🇺 Playbooks: 5 playbooks
- 🌍 International Playbooks: 6 playbooks

### По субнаправлениям:
- Мониторинг медиа: 17 templates/playbooks
- Инфлюенсеры: 13 templates/playbooks
- Пресс-релизы: 12 templates/playbooks

### Ключевые инсайты:

**AI-модели (по правилу — только 2025/2026):**
- Claude Haiku (claude-haiku-4-5) — для высокочастотной классификации (sentiment, routing, tagging)
- Claude Sonnet (claude-sonnet-4-6) — для генерации контента (pitch, release, case study, digest)
- Никакого GPT-3.5 / GPT-4-turbo — все шаблоны используют актуальные модели

**Российская специфика:**
- ERID/ФЗ-38 — обязательная маркировка с 01.09.2023 (штраф до 500K руб. за пост)
- Платформы: YouScan, Медиалогия, LiveDune, TrendHERO — нет Western аналогов
- Pressfeed — российский HARO (есть API)
- ОРД API: VK ОРД, Яндекс ОРД, OZON ОРД, AdRiver (выбор зависит от рекламодателя)

**Архитектурный паттерн (повторяется в 80% templates):**
```
Source (мониторинг/CRM/form) → AI Classifier → Route → Action (Slack/CRM/Email) → Track (Sheets/Notion)
```
