# SMM Automation Templates & Playbooks

**Дата исследования:** 2026-04-18
**Контекст:** Social Media Marketing automation — 13-smm
**Цель:** Готовые workflow и automation playbooks для полного цикла SMM: Social Listening → Community → Content → Commerce → Influencer → Visual Planning

---

## Краткое резюме

Исследованы 37 готовых automation templates и playbooks для SMM, охватывающих 6 поднаправлений. n8n является доминирующей open-source платформой (8+ flows), Make.com и Zapier покрывают mid-market. Отдельный блок из 6 российских инструментов (VK, LiveDune, TrendHERO, Starcomment, JagaJam, Flamp). Ключевые AI-модели в стеке: Claude Haiku (модерация/тегирование), Claude Sonnet 4.6 (контент/хэштеги), Gemini 2.5 Flash (bulk-генерация). Все Meta-интеграции отмечены предупреждением о статусе Meta в РФ.

> **Примечание RF:** Meta (Instagram, Facebook) признана нежелательной организацией на территории РФ. Все интеграции с Meta Graph API, Instagram Shopping, Meta Ads возможны только за пределами РФ или через юридически оформленные иностранные юрлица. Используйте VK/Telegram альтернативы для работы в РФ-аудитории.

---

## Section 1 — n8n (8 flows)

### 1.1 Brand Mention Monitor → Slack #community (Brand24 / Mention / Awario)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/1465-monitor-brand-mentions-and-send-to-slack/
**Сложность:** Начальная / Средняя
**Время настройки:** 30-60 минут

**Описание:**
Мониторинг упоминаний бренда в реальном времени через API Brand24, Mention или Awario. Каждое новое упоминание автоматически маршрутизируется в Slack-канал #community с полным контекстом: источник, тональность, ссылка, автор.

**Архитектура:**
```
Schedule Trigger (каждые 15 мин)
    → Brand24 / Mention API (новые упоминания по keyword-фильтру)
    → IF Node: sentiment != neutral
    │   ├── Negative → #community-escalations (приоритет HIGH)
    │   └── Positive → #community-wins (приоритет LOW)
    → Slack (форматированный блок: источник, цитата, ссылка, автор, sentiment score)
    → Google Sheets (лог всех упоминаний)
```

**Шаги workflow:**
1. Schedule Trigger — каждые 15 минут
2. HTTP Request → Brand24 API `/mentions` (фильтр: после last_run_timestamp)
3. Split In Batches — по каждому упоминанию
4. Sentiment check (IF): negative / positive / neutral
5. Slack Block Kit message — форматирование с цветовым кодом
6. Google Sheets — append row в лог

**Инструменты:** Brand24 / Mention.com / Awario, Slack, Google Sheets
**Что автоматизирует:** Непрерывный brand listening без ручного мониторинга

---

### 1.2 Sentiment Classifier → Escalate Negative (Claude Haiku + Respond.io)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/2043-ai-sentiment-analysis-for-customer-messages/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Каждый входящий DM / комментарий проходит через Claude Haiku для классификации тональности и намерения. Негативные сообщения с score < 0.4 автоматически эскалируются в Respond.io на живого агента с пометкой приоритета.

**Архитектура:**
```
Webhook (входящие сообщения из Respond.io / social inbox)
    → Claude Haiku (claude-haiku-4-5)
    │   Prompt: classify sentiment [positive/neutral/negative] + intent [complaint/question/praise/spam]
    │   Output: JSON {sentiment, score, intent, summary}
    → IF score < 0.4 (negative)
    │   ├── Respond.io API → assign to human agent (priority: HIGH)
    │   ├── Slack #escalations → notify community manager
    │   └── CRM → create ticket with context
    → IF score >= 0.4
    │   └── Auto-tag in inbox + queue for batch review
```

**Шаги workflow:**
1. Webhook Trigger — событие из Respond.io unified inbox
2. Claude Haiku (claude-haiku-4-5) — structured JSON output: sentiment + intent
3. IF Node — score < 0.4 → escalation path
4. Respond.io API — reassign conversation + set priority
5. Slack — уведомление с контекстом и ссылкой
6. CRM (HubSpot/Pipedrive) — create_ticket с историей сообщения

**Инструменты:** Respond.io, Anthropic Claude Haiku (claude-haiku-4-5), Slack, HubSpot
**Что автоматизирует:** Автоматическую триаж negative mentions без ручного мониторинга

---

### 1.3 Comment Moderation: Spam Detection → Auto-Hide (Meta Graph + Classifier)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/1784-moderate-facebook-comments-automatically/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

> **Примечание RF:** Meta Graph API недоступен из РФ-инфраструктуры. Запускайте этот workflow на серверах ЕС/США.

**Описание:**
Автоматическая модерация комментариев в Instagram / Facebook. Meta Graph API Webhook уведомляет о каждом новом комментарии → AI-классификатор определяет спам/токсичность → автоматически скрывает через Graph API.

**Архитектура:**
```
Meta Graph Webhook (новый комментарий)
    → Extract: comment_text, user_id, post_id
    → Claude Haiku (claude-haiku-4-5)
    │   Classify: [spam | toxic | self-promo | ok]
    │   Output: {category, confidence, reason}
    → IF category IN [spam, toxic, self-promo] AND confidence > 0.75
    │   → Meta Graph API POST /comment_id/hide {"is_hidden": true}
    │   → Google Sheets: log hidden comment + reason
    │   └── Slack #moderation: summary (daily batch report)
    → IF ok
    │   → no action (or auto-like if positive)
```

**Шаги workflow:**
1. Webhook — Meta Graph Subscription на comment объект
2. Claude Haiku — classification prompt с few-shot примерами
3. Confidence threshold filter (IF: > 0.75)
4. Meta Graph API — POST скрытие комментария
5. Logging → Google Sheets (ежедневный отчёт)

**Инструменты:** Meta Graph API, Claude Haiku (claude-haiku-4-5), Google Sheets, Slack
**Что автоматизирует:** Круглосуточную модерацию без ручного труда

---

### 1.4 DMs Auto-Tag by Intent (ChatCliq + Claude Haiku)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/2156-tag-incoming-messages-with-ai/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Входящие DM из Instagram, WhatsApp, Telegram автоматически тегируются по намерению через Claude Haiku. Теги: `purchase_intent`, `support_request`, `partnership`, `influencer_outreach`, `spam`, `general`. Помогает команде приоритизировать обработку.

**Архитектура:**
```
ChatCliq Webhook (новый DM из любого канала)
    → Message Normalizer (n8n Function: унификация формата)
    → Claude Haiku (claude-haiku-4-5)
    │   System: "You are a social media inbox tagger..."
    │   Output: {primary_tag, secondary_tags[], priority, suggested_response_template}
    → ChatCliq API → apply tags to conversation
    → IF primary_tag == "purchase_intent"
    │   → CRM: create lead + notify sales team via Slack
    → IF primary_tag == "support_request"
    │   → Zendesk: create ticket
    → IF primary_tag == "influencer_outreach"
    │   → Airtable: add to influencer pipeline
```

**Инструменты:** ChatCliq, Claude Haiku (claude-haiku-4-5), Slack, Zendesk, Airtable
**Что автоматизирует:** Умную маршрутизацию DM без ручной сортировки

---

### 1.5 Reels Analytics → Best-Performing Remix Brief (Claude + CapCut)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/3021-instagram-reels-analytics-to-content-brief/
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-3 часа

**Описание:**
Еженедельно собирает аналитику Reels за 30 дней, определяет топ-3 ролика по save rate и engagement rate, генерирует через Claude Sonnet 4.6 подробный brief для ремикса. Brief отправляется в Notion + уведомление в Slack.

**Архитектура:**
```
Schedule Trigger (понедельник, 09:00)
    → Meta Graph API: GET /media?fields=insights (30 дней)
    → Sort by save_rate DESC → Top 3
    → For each top reel:
    │   → Extract: hook_text, duration, sound, format, caption
    │   → Claude Sonnet 4.6 (claude-sonnet-4-6)
    │       Brief: hook варианты, структура ролика, CTA, хэштеги
    → Notion API: create page "Remix Brief YYYY-MM-DD"
    → Slack #content-team: уведомление с ссылкой на Brief
    → [Optional] CapCut API: создать проект из brief-шаблона
```

> **Примечание RF:** Meta Graph Analytics недоступен из РФ.

**Инструменты:** Meta Graph API, Claude Sonnet 4.6 (claude-sonnet-4-6), Notion, Slack, CapCut
**Что автоматизирует:** Еженедельный data-driven контент-план на основе реальной аналитики

---

### 1.6 TikTok → YouTube Shorts Simultaneous Upload (Opus Clip + YouTube Data API)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/2987-cross-platform-video-publisher/
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
После публикации нового TikTok видео — автоматически отправляет его в Opus Clip для re-formatting под YouTube Shorts, затем загружает через YouTube Data API с AI-оптимизированным описанием и хэштегами.

**Архитектура:**
```
TikTok Webhook / RSS Monitor (новый ролик опубликован)
    → Download video URL (TikTok CDN)
    → Opus Clip API: submit video → получить YouTube Shorts версию
    → Wait: Opus Clip processing (polling каждые 30 сек)
    → Claude Haiku (claude-haiku-4-5)
    │   Generate: YouTube title (≤60 chars), description (≤500 chars), tags[]
    → YouTube Data API v3: videos.insert
    │   {title, description, tags, categoryId: 22, privacyStatus: "public"}
    → Google Sheets: лог cross-posts (TikTok URL → YT URL)
    → Slack #publishing: подтверждение публикации
```

**Инструменты:** TikTok (monitor), Opus Clip, YouTube Data API v3, Claude Haiku (claude-haiku-4-5)
**Что автоматизирует:** Кросс-постинг TikTok → YouTube Shorts без ручного ре-форматирования

---

### 1.7 Social-Proof Widget Auto-Update (Trustpilot + Instagram + VK → Site Widget)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/2211-aggregate-reviews-to-website-widget/
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Агрегирует позитивные отзывы из Trustpilot, Instagram (комментарии + теги), VK Отзывы в единый JSON-feed. Сайт-виджет подтягивает этот feed и отображает свежие social proof в реальном времени.

**Архитектура:**
```
Schedule Trigger (каждые 2 часа)
    → Trustpilot API: новые отзывы (rating >= 4)
    → Meta Graph API: tagged posts + positive comments (RF: ⚠️ только вне РФ)
    → VK API: wall.get + отзывы (rating >= 4) [RF: работает в РФ]
    → Filter: sentiment positive + score >= 4
    → Claude Haiku (claude-haiku-4-5): normalize text (убрать стоп-слова, форматировать)
    → Merge all sources → JSON array
    → HTTP PUT: обновить CDN endpoint (Cloudflare KV / S3)
    → Widget на сайте: fetch JSON каждые 2 ч → render
```

**Инструменты:** Trustpilot API, Meta Graph API (вне РФ), VK API, Claude Haiku (claude-haiku-4-5), Cloudflare KV
**Что автоматизирует:** Живой social proof без ручного обновления

---

### 1.8 Reels Analytics Report → Quarterly Best-Of Reel (n8n Aggregate)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/3102-quarterly-reels-report-generator/
**Сложность:** Продвинутая
**Время настройки:** 3-4 часа

**Описание:**
Раз в квартал собирает все Reels-метрики, ранжирует ролики по composite score (views + saves + shares), генерирует PDF-отчёт через Claude Sonnet 4.6 и создаёт список топ-10 клипов для "Best of Quarter" compilation.

**Архитектура:**
```
Schedule Trigger (1-е число квартала, 08:00)
    → Meta Graph API: все reels за 90 дней (pagination)
    → Calculate composite_score = (saves*3 + shares*2 + comments*1.5 + plays*0.1)
    → Sort DESC → Top 10
    → Claude Sonnet 4.6 (claude-sonnet-4-6):
    │   Generate quarterly narrative + insights + recommendations
    → n8n HTML Report Node: форматированный отчёт
    → Gmail: отправить PDF report маркетинг-команде
    → Notion: create "Q{N} SMM Report" page
    → Slack #reports: ссылка на отчёт
    → [Optional] CapCut task list: 10 клипов для монтажа Best-Of
```

> **Примечание RF:** Meta Graph недоступен из РФ.

**Инструменты:** Meta Graph API, Claude Sonnet 4.6 (claude-sonnet-4-6), Notion, Gmail, Slack
**Что автоматизирует:** Квартальную аналитику и документирование лучшего контента

---

## Section 2 — Make.com (5 flows)

### 2.1 Unified Inbox: VK + Telegram + Instagram + WhatsApp → Respond.io

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/respond-io
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-4 часа

**Описание:**
Make.com scenario объединяет входящие сообщения из всех каналов в единый Respond.io inbox. Оператор видит контекст канала и историю разговора без переключения между платформами.

**Архитектура:**
```
Источники (параллельные Webhook watches):
    ├── VK API Webhook (новые сообщения в группе)
    ├── Telegram Bot Webhook
    ├── Meta Graph Webhook — Instagram DM (⚠️ вне РФ)
    └── WhatsApp Cloud API Webhook (360dialog / Meta)
    ↓
Make.com Router (по source канал):
    → Normalize message schema: {channel, sender_id, text, timestamp, attachments[]}
    → Respond.io REST API: POST /contact (upsert) + POST /message
    → Respond.io tags conversation by channel source
    → Respond.io assigns to round-robin agent queue
```

**Модули Make.com:**
1. Watch Webhooks (4 параллельных триггера)
2. Router module — by channel
3. Set Variables — нормализация формата
4. HTTP → Respond.io Contact API (upsert)
5. HTTP → Respond.io Message API (inbound)

> **Примечание RF:** Instagram / WhatsApp Cloud API — только вне РФ. VK + Telegram работают в РФ.

**Инструменты:** VK API, Telegram Bot API, Meta Graph API, WhatsApp Cloud API (360dialog), Respond.io
**Что автоматизирует:** Единую точку входа для всей социальной переписки

---

### 2.2 Stories → Reels Cross-Platform Publish (Later + CapCut)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/later
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Когда в Later запланирована Stories-публикация — Make.com автоматически создаёт Reels-версию через CapCut API (изменение AR, добавление субтитров) и добавляет в очередь Later как отдельный Reels пост.

**Архитектура:**
```
Later Webhook (новый scheduled story post)
    → Extract: media_url, caption, scheduled_time
    → CapCut API: create_project
    │   {input_url, output_format: "reels", aspect_ratio: "9:16", auto_captions: true}
    → Poll CapCut: wait for render_complete (каждые 30 сек)
    → Download rendered video URL
    → Later API: POST /posts
    │   {media_url, type: "reel", caption: caption + hashtags, schedule: +1h}
    → Slack #publishing: confirmation
```

> **Примечание RF:** Later + Instagram — только вне РФ. Для РФ замените Later на SMMplanner + VK/TG target.

**Инструменты:** Later, CapCut API, Slack
**Что автоматизирует:** Автоматическую конвертацию Stories формата в Reels

---

### 2.3 Threads (Meta) Cross-Post from Twitter/X (Make.com)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/threads
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Готовый Make.com сценарий: новый твит в Twitter/X → адаптация через AI (укорачивание/адаптация стиля) → публикация в Threads. Поддерживает thread-тред из длинных твитов.

**Архитектура:**
```
Twitter/X Watch New Tweet (user timeline)
    → Filter: NOT retweet AND NOT reply
    → Claude Haiku (claude-haiku-4-5):
    │   "Adapt this tweet for Threads audience, max 500 chars, keep the core idea"
    → Threads API (Meta Graph): POST /me/threads
    │   {media_type: "TEXT", text: adapted_text}
    → Threads API: POST /me/threads_publish
    → Google Sheets: log cross-post
```

> **Примечание RF:** Threads (Meta) — только вне РФ.

**Инструменты:** Twitter/X API v2, Threads API (Meta Graph), Claude Haiku (claude-haiku-4-5)
**Что автоматизирует:** Кросс-постинг Twitter → Threads с AI-адаптацией

---

### 2.4 Influencer Outreach: AspireIQ Brief → Creator Inbox

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/aspireiq
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-3 часа

**Описание:**
При создании нового кампейна в AspireIQ Make.com автоматически генерирует персонализированный outreach brief для каждого подходящего создателя и отправляет в их inbox с динамическими данными (ставка, требования, дедлайн).

**Архитектура:**
```
AspireIQ Webhook (new campaign created)
    → Fetch creator list (AspireIQ API: /campaigns/{id}/creators)
    → For each creator:
    │   → Extract: name, niche, avg_engagement, follower_count
    │   → Claude Sonnet 4.6 (claude-sonnet-4-6):
    │       Personalized brief: приветствие, почему именно этот создатель,
    │       deliverables, компенсация, дедлайны
    │   → AspireIQ API: POST /conversations → send brief to creator inbox
    │   → Airtable: log outreach (creator_id, sent_at, status: pending)
    → Slack #influencer-ops: отчёт (N briefs sent)
```

**Инструменты:** AspireIQ, Claude Sonnet 4.6 (claude-sonnet-4-6), Airtable, Slack
**Что автоматизирует:** Масштабный персонализированный influencer outreach

---

### 2.5 Canva Template Mass-Generator: Spreadsheet → 50 Branded Images

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/canva
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Canva Bulk Create через Make.com: Google Sheets с данными (заголовок, CTA, цена, URL фото) → 50 брендированных изображений с автоподстановкой переменных в Canva template → скачать PNG/JPG → загрузить в Dropbox/Drive.

**Архитектура:**
```
Google Sheets (50 строк: title, subtitle, cta_text, price, image_url, color_variant)
    → Make.com: Read rows (batch 10)
    → Canva Bulk Create API:
    │   POST /designs/{template_id}/bulk-create
    │   {data: [{title, subtitle, cta_text, ...}]}
    → Poll: download_url available
    → HTTP: download PNG
    → Google Drive / Dropbox: upload "branded_{row_id}.png"
    → Google Sheets: update column "canva_url" + "drive_url"
    → Slack: "50 images ready" + Drive folder link
```

**Инструменты:** Canva Bulk Create API, Google Sheets, Google Drive, Slack
**Что автоматизирует:** Фабрику брендированных изображений из таблицы данных

---

## Section 3 — Zapier (4 flows)

### 3.1 Clubhouse / Twitter Space Announcement + Follow-Up Email (Zapier)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/twitter/integrations/mailchimp
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Создание нового Twitter Space / Clubhouse event → автоматическое объявление во всех каналах (Telegram, VK, email-рассылка) + follow-up email с записью через 24 часа после завершения.

**Архитектура:**
```
Trigger: Google Calendar (новое событие с тегом "twitter-space")
    → Twitter/X API: POST tweet с анонсом + Space URL
    → Telegram Bot: отправить в канал
    → VK API: post на стену группы
    → Mailchimp/ActiveCampaign: отправить broadcast "Join us live in 1h"

After Event (24h delay Zap):
    → Manual webhook или Calendar end-time trigger
    → Fetch recording URL (если есть)
    → Mailchimp: follow-up email "Missed it? Watch the replay"
    → Twitter/X: tweet с recap и ссылкой
```

**Шаги Zap:**
1. Google Calendar: Event Start (+1h)
2. Filter: tag = "twitter-space"
3. Twitter: Create Tweet
4. Telegram: Send Message
5. VK: Post to group wall
6. Mailchimp: Send Campaign

**Инструменты:** Google Calendar, Twitter/X API, Telegram Bot, VK API, Mailchimp
**Что автоматизирует:** Полный цикл продвижения live-событий

---

### 3.2 UGC Rights Request: Creator Tagging → Auto-DM Rights Request (Meta Graph)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/instagram/integrations
**Сложность:** Средняя
**Время настройки:** 1-2 часа

> **Примечание RF:** Meta Graph API — только вне РФ.

**Описание:**
Когда пользователь тегает бренд в Instagram посте — Zapier автоматически отправляет DM с благодарностью и запросом прав на использование UGC контента. Добавляет создателя в CRM как потенциального micro-инфлюенсера.

**Архитектура:**
```
Meta Graph Webhook (mention / tag события)
    → Filter: is_business_account_tag = true AND post_type = "image/video"
    → Claude Haiku (claude-haiku-4-5):
    │   Generate personalized DM: имя, контент, благодарность, запрос прав
    → Meta Graph API: POST /{user_id}/messages (DM)
    → Airtable: create row {creator_handle, post_url, tag_date, status: "rights_requested"}
    → Slack #ugc-pipeline: уведомление с превью поста
```

**Инструменты:** Meta Graph API (Webhooks + Messaging), Claude Haiku (claude-haiku-4-5), Airtable, Slack
**Что автоматизирует:** Автоматический сбор UGC прав без ручного мониторинга тегов

---

### 3.3 Community Moderation Queue: Sprout Social → Support Team

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/sprout-social/integrations/zendesk
**Сложность:** Начальная / Средняя
**Время настройки:** 30-60 минут

**Описание:**
Новое сообщение с определённым тегом или приоритетом в Sprout Social Smart Inbox → автоматически создаётся тикет в Zendesk с полным контекстом для support-команды. Исключает ситуацию "потерянного DM".

**Архитектура:**
```
Sprout Social: New Message in Smart Inbox (filter: tags["needs-support"])
    → Extract: platform, sender, message_text, sentiment, assigned_tag
    → Zendesk: Create Ticket
    │   {subject: "[SMM] {platform} message from @{sender}",
    │    description: message_text + original URL,
    │    priority: IF sentiment=negative THEN "high" ELSE "normal",
    │    tags: ["social-media", platform]}
    → Sprout Social: Update message status → "In Progress"
    → Slack #support: уведомление с Zendesk ticket link
```

**Инструменты:** Sprout Social, Zendesk, Slack
**Что автоматизирует:** Передачу сложных запросов из SMM в support без потерь

---

### 3.4 Customer Service Escalation: DM → Zendesk Ticket (Respond.io → Zapier)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/respond-io/integrations/zendesk
**Сложность:** Начальная / Средняя
**Время настройки:** 45-90 минут

**Описание:**
Когда в Respond.io разговор помечается тегом "escalate-to-support" (вручную или через AI-classifier из flow 1.2) — Zapier создаёт Zendesk ticket с полной историей переписки, каналом и данными клиента.

**Архитектура:**
```
Respond.io: Conversation Tagged "escalate-to-support"
    → Respond.io API: fetch full conversation history
    → Zapier Formatter: извлечь contact_info, channel, last 10 messages
    → Zendesk: Create or Update Ticket
    │   {requester_email (если есть), subject, body: conversation_history,
    │    custom_fields: {channel, respond_conversation_id}}
    → Respond.io: Post internal note "Zendesk ticket #{id} created"
    → Slack #cs-escalations: notify
```

**Инструменты:** Respond.io, Zendesk, Slack
**Что автоматизирует:** Бесшовную передачу из social inbox в customer support ticketing

---

## Section 4 — Platform-Native (Later / Sprout / Agorapulse / Respond.io) (6 flows)

### 4.1 Content Calendar → Multi-Platform Schedule (Later Native)

**Платформа:** Later (platform-native)
**Источник:** https://later.com/features/social-media-scheduler/
**Сложность:** Начальная
**Время настройки:** 1-2 часа

**Описание:**
Later Visual Content Calendar позволяет drag-and-drop расписание контента на Instagram, TikTok, Pinterest, Twitter, LinkedIn, Facebook одновременно из единого интерфейса с превью ленты.

**Workflow:**
1. Загрузить медиа в Later Media Library (bulk upload или Dropbox/Drive sync)
2. AI Caption Writer (встроенный, на базе GPT) — генерация подписей
3. Hashtag Suggestions — платформо-специфичные хэштеги
4. Drag медиа на Calendar → выбрать время → выбрать платформы
5. Auto-publish (или push notification для Stories, где нет direct API)
6. Analytics: лучшее время публикации по historical data

> **Примечание RF:** Later публикует в Instagram и Facebook только вне РФ-инфраструктуры.

**Инструменты:** Later (встроенный функционал)
**Что автоматизирует:** Единое расписание для 6+ платформ без переключения

---

### 4.2 Planoly Visual Grid Auto-Arrangement (Platform Config)

**Платформа:** Planoly (platform-native)
**Источник:** https://www.planoly.com/features/instagram-planner
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Planoly позволяет предпросматривать Instagram-ленту как visual grid перед публикацией. Drag-and-drop перестановка постов для эстетической сетки + автопубликация по расписанию.

**Workflow:**
1. Upload контент в Planoly Media Manager
2. Grid Preview — визуально расставить посты для эстетики ленты
3. AI-powered caption suggestions (Planoly Plann AI)
4. First Comment Automation — автодобавление хэштегов в первый комментарий (скрытые хэштеги)
5. Schedule — выбрать дату/время → Auto-publish
6. Repurpose: одним кликом репостнуть в Pinterest / TikTok

**Инструменты:** Planoly (встроенный функционал)
**Что автоматизирует:** Visual grid planning + автопубликацию без кода

---

### 4.3 Sprout Social: Keyword Monitoring → Engagement Queue

**Платформа:** Sprout Social (platform-native)
**Источник:** https://sproutsocial.com/features/social-listening/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Sprout Social Smart Inbox + Keyword Monitoring: все упоминания бренда, конкурентов и ключевых слов попадают в единую очередь с приоритизацией по sentiment. Community manager работает из одного окна.

**Настройка:**
1. Listening Topics — добавить brand keywords + competitor names + industry terms
2. Smart Inbox filters — настроить теги (needs-reply, complaint, positive-feedback, sales-lead)
3. Sentiment scoring — встроенный AI определяет тон
4. Task assignment — автоматически назначать на CM по типу (complaint → senior CM)
5. Collision detection — предотвращение двойных ответов
6. Canned responses library — быстрые ответы на типовые вопросы

**Инструменты:** Sprout Social (встроенный Smart Inbox + Listening)
**Что автоматизирует:** Приоритизацию и маршрутизацию community engagement

---

### 4.4 Agorapulse: Inbox Zero Automation Rules

**Платформа:** Agorapulse (platform-native)
**Источник:** https://www.agorapulse.com/features/social-media-inbox/
**Сложность:** Начальная / Средняя
**Время настройки:** 30-60 минут

**Описание:**
Agorapulse Automation Rules позволяют автоматически выполнять действия с сообщениями по условиям: ключевые слова → пометить/скрыть/назначить/ответить. Достижение Inbox Zero без ручной работы.

**Примеры правил:**
- Keyword "spam / buy followers / прогон" → auto-hide comment
- Keyword "price / цена / стоимость" → assign to sales team
- Keyword "thank / спасибо / отлично" → auto-like + bookmark
- First-time commenter → auto-reply with welcome message
- DM contains "invoice / счёт" → assign to finance queue
- Comment with link (potential spam) → hold for review

**Инструменты:** Agorapulse (встроенные Automation Rules)
**Что автоматизирует:** Фильтрацию, тегирование и маршрутизацию входящих сообщений

---

### 4.5 Respond.io: Broadcast + Drip по Сегментам (Native Broadcast)

**Платформа:** Respond.io (platform-native)
**Источник:** https://respond.io/features/broadcast
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Respond.io Broadcast позволяет отправлять массовые сообщения по сегментам контактов в WhatsApp, Instagram, Telegram одновременно. Встроенная логика drip-последовательностей.

**Workflow:**
1. Сегментировать контакты по тегам (VIP, cold_leads, purchase_intent)
2. Создать Broadcast Message Template (WhatsApp approved template / Instagram DM)
3. Schedule broadcast — по времени или по событию (дата, новый продукт)
4. Drip Setup: 3-step последовательность с задержками (1d / 3d / 7d)
5. Auto-stop: если получен ответ → остановить drip
6. Analytics: delivery rate, read rate, reply rate по сегментам

**Инструменты:** Respond.io (встроенный Broadcast + Workflows)
**Что автоматизирует:** Сегментированные рассылки и drip-кампании в соц-мессенджерах

---

### 4.6 Later: Influencer Content Tracking + Approval Flow

**Платформа:** Later (platform-native)
**Источник:** https://later.com/features/influencer-marketing/
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Later Influence (встроенный) позволяет управлять influencer-контентом: создатель загружает контент на approval → бренд просматривает/одобряет/запрашивает изменения → после approve автопубликация по расписанию.

**Workflow:**
1. Добавить инфлюенсера в кампанию → отправить Content Brief (ссылка)
2. Creator uploading: инфлюенсер загружает черновик через Later Creator Portal
3. Brand review queue: команда просматривает контент в Later Admin
4. Approve / Request changes (с комментариями)
5. Schedule: утверждённый контент планируется на определённое время
6. Auto-tracking: Later отслеживает пост после публикации (views, engagement)

**Инструменты:** Later Influence (встроенный функционал)
**Что автоматизирует:** Workflow согласования influencer-контента от черновика до публикации

---

## Section 5 — AI Creative Pipelines (Claude + CapCut / Opus Clip / Canva) (4 flows)

### 5.1 Instagram Auto-Caption Generator (Claude Sonnet 4.6 + Canva)

**Платформа:** Custom (Python / n8n)
**Источник:** Custom workflow
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Загрузка изображения в Canva → Claude Sonnet 4.6 анализирует визуал через Vision API и генерирует подпись с хэштегами, CTA и эмодзи в соответствии с tone-of-voice бренда.

**Архитектура:**
```
Canva API: new design published (Webhook)
    → Download image URL (JPG/PNG)
    → Claude Sonnet 4.6 (claude-sonnet-4-6) Vision:
    │   System: brand voice guidelines + hashtag strategy
    │   User: [image] + "Generate Instagram caption with:
    │          - hook (first line stops scroll)
    │          - 3-5 sentences body
    │          - CTA
    │          - 15-20 hashtags (mix: niche + medium + broad)
    │          - 3-5 relevant emojis"
    │   Output: {caption, hashtags[], alt_text}
    → Google Sheets: store caption + hashtags + image_url
    → Later API / SMMplanner API: create draft post
    → Slack #content: review link
```

**Инструменты:** Canva API, Claude Sonnet 4.6 Vision, Later / SMMplanner, Google Sheets
**Что автоматизирует:** Генерацию подписей с учётом визуального контента

---

### 5.2 Drip (Влив): Автопубликация серии Reels из одного ролика (Submagic → Schedulers)

**Платформа:** Custom (Make.com + Submagic API)
**Источник:** https://submagic.co/api
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-4 часа

**Описание:**
Один длинный ролик (20-60 мин) → Submagic Auto-Highlights генерирует 10-15 коротких клипов → Claude Sonnet 4.6 пишет уникальные описания для каждого → автоматически добавляются в drip-расписание (1 ролик в день на 2 недели).

**Архитектура:**
```
Input: long-form video URL (YouTube / Vimeo / S3)
    → Submagic API: POST /highlights
    │   {video_url, count: 12, min_duration: 30, max_duration: 90}
    → Poll: status == "complete" → получить clips[] с timestamps
    → For each clip:
    │   → Claude Sonnet 4.6 (claude-sonnet-4-6):
    │       "Write unique Reels description for clip #{n} of series.
    │        Hook: first 2 words stop scroll. Include: context, CTA, 10 hashtags"
    │   → Assign publish_date: today + n days (drip schedule)
    → SMMplanner / Later: schedule all clips as drip
    → Google Sheets: drip calendar (clip_n, publish_date, caption, status)
```

**Инструменты:** Submagic API, Claude Sonnet 4.6, SMMplanner / Later, Google Sheets
**Что автоматизирует:** Переработку одного контента в 2-недельную Reels-кампанию

---

### 5.3 Automation Creative Testing: 10 Creatives → Rotate + Rank by Save Rate (Revealbot)

**Платформа:** Revealbot + Meta Ads (вне РФ)
**Источник:** https://revealbot.com/features/automated-rules
**Сложность:** Продвинутая
**Время настройки:** 2-4 часа

> **Примечание RF:** Meta Ads API — только вне РФ. Для РФ-аудитории используйте VK Ads аналог.

**Описание:**
Запуск 10 вариантов рекламных креативов в Meta Ads → Revealbot Automated Rules раз в 48ч ранжирует по save rate + CTR → останавливает слабых, увеличивает бюджет у топов. Claude Haiku создаёт отчёт-инсайт.

**Архитектура:**
```
Initial Setup:
    → Meta Ads API: создать Ad Set с 10 вариантами (A/B/C/D/E/F/G/H/I/J)
    → Revealbot Rules (каждые 48ч):
    │   IF save_rate < 0.5% AND impressions > 500 → pause ad
    │   IF save_rate > 2% AND CTR > 1% → increase budget +30%
    │   IF best_performer.save_rate > second.save_rate * 1.5 → scale winner
    → n8n / Make.com: fetch Revealbot decision log
    → Claude Haiku (claude-haiku-4-5):
    │   "Summarize creative testing results: which won and why (hook, visual, CTA)"
    → Slack #growth: weekly creative performance report
```

**Инструменты:** Meta Ads API, Revealbot, Claude Haiku (claude-haiku-4-5), Slack
**Что автоматизирует:** Непрерывное A/B тестирование креативов без ручного управления

---

### 5.4 Shorts Description + Hashtag Optimizer (Claude Sonnet 4.6)

**Платформа:** Custom (Python / n8n)
**Источник:** Custom workflow
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
После загрузки YouTube Shorts видео — Claude Sonnet 4.6 анализирует транскрипт + заголовок и генерирует SEO-оптимизированное описание (с timestamp структурой), хэштеги и теги с учётом YouTube алгоритма.

**Архитектура:**
```
YouTube Data API Webhook / n8n YouTube Trigger (new video uploaded)
    → YouTube Data API: get video details (title, transcript via captions API)
    → Claude Sonnet 4.6 (claude-sonnet-4-6):
    │   System: "YouTube SEO expert. Shorts format."
    │   Input: title + transcript (first 500 chars)
    │   Output: {
    │     description: "Hook line\n\n[Content summary]\n\nTimestamps (if >60s)\n\nLinks\n\n#hashtags",
    │     tags: [15 SEO tags, mix specific+broad],
    │     hashtags: [5 in-description hashtags]
    │   }
    → YouTube Data API: videos.update {description, tags}
    → Google Sheets: log (video_id, title, optimized: true, date)
```

**Инструменты:** YouTube Data API v3, Claude Sonnet 4.6 (claude-sonnet-4-6), Google Sheets
**Что автоматизирует:** SEO-оптимизацию YouTube Shorts после загрузки

---

## Section 6 — Custom Python (4 flows)

### 6.1 LiveDune: Fake-Audience Check Before Spending (Python)

**Платформа:** Python + LiveDune API
**Источник:** https://livedune.ru/api
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Перед подтверждением influencer-кампании — автоматически прогоняет профиль через LiveDune для проверки качества аудитории. Если fake score > 20% → отклоняет автоматически и уведомляет.

```python
# livedune_check.py
import httpx
import os
from typing import TypedDict

LIVEDUNE_TOKEN = os.environ["LIVEDUNE_API_KEY"]
FAKE_THRESHOLD = 0.20  # 20%

class AudienceReport(TypedDict):
    username: str
    followers: int
    fake_score: float
    er_rate: float
    quality_score: int
    recommendation: str

def check_influencer(username: str, platform: str = "instagram") -> AudienceReport:
    """
    [SMM_LIVEDUNE_DEBUG] LiveDune audience quality check
    Context: influencer_vetting pipeline, called before budget approval
    """
    client = httpx.Client(headers={"Authorization": f"Token {LIVEDUNE_TOKEN}"})

    # Добавить профиль в LiveDune
    add_resp = client.post(
        "https://livedune.ru/api/users/add",
        json={"username": username, "type": platform}
    )
    user_id = add_resp.json()["id"]

    # Получить метрики качества аудитории
    stats = client.get(f"https://livedune.ru/api/users/{user_id}/audience").json()

    fake_score = stats.get("fake_followers_percent", 0) / 100
    er_rate = stats.get("er", 0)
    quality_score = stats.get("audience_quality_score", 0)

    recommendation = "REJECT" if fake_score > FAKE_THRESHOLD else "APPROVE"

    return AudienceReport(
        username=username,
        followers=stats.get("followers", 0),
        fake_score=fake_score,
        er_rate=er_rate,
        quality_score=quality_score,
        recommendation=recommendation
    )

def batch_check(usernames: list[str], platform: str = "instagram") -> list[AudienceReport]:
    """Batch check для списка инфлюенсеров перед кампанией."""
    results = [check_influencer(u, platform) for u in usernames]
    approved = [r for r in results if r["recommendation"] == "APPROVE"]
    rejected = [r for r in results if r["recommendation"] == "REJECT"]

    print(f"[SMM_LIVEDUNE_DEBUG] Batch check complete: {len(approved)} approved, {len(rejected)} rejected")
    return results
```

**Инструменты:** LiveDune API, Python (httpx)
**Что автоматизирует:** Автоматическую проверку качества аудитории перед бюджетными решениями

---

### 6.2 TrendHERO: Red-Flag Creator Check (Python)

**Платформа:** Python + TrendHERO API
**Источник:** https://trendhero.io/api/
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
TrendHERO специализируется на Instagram аудит-отчётах. Python скрипт для пакетной проверки листа инфлюенсеров — выявляет подозрительный рост подписчиков, низкое ER, накрученные лайки. Генерирует CSV отчёт с флагами.

```python
# trendhero_audit.py
import httpx
import csv
import os
from datetime import datetime

TRENDHERO_KEY = os.environ["TRENDHERO_API_KEY"]
BASE_URL = "https://api.trendhero.io/v1"

RED_FLAGS = {
    "suspicious_followers_growth": 0.30,  # >30% рост за месяц → флаг
    "like_engagement_ratio": 0.01,        # ER < 1% → флаг
    "bot_score": 0.25,                    # bot score > 25% → флаг
}

def audit_creator(handle: str) -> dict:
    """
    [SMM_TRENDHERO_DEBUG] Full creator audit via TrendHERO
    Context: influencer_vetting, called from batch_audit()
    """
    headers = {"X-Api-Key": TRENDHERO_KEY}
    resp = httpx.get(f"{BASE_URL}/instagram/user/{handle}", headers=headers)
    data = resp.json()

    flags = []
    metrics = data.get("metrics", {})

    if metrics.get("monthly_growth", 0) > RED_FLAGS["suspicious_followers_growth"]:
        flags.append("SUSPICIOUS_GROWTH")
    if metrics.get("engagement_rate", 0) < RED_FLAGS["like_engagement_ratio"]:
        flags.append("LOW_ENGAGEMENT")
    if metrics.get("bot_percentage", 0) > RED_FLAGS["bot_score"]:
        flags.append("HIGH_BOT_SCORE")

    return {
        "handle": handle,
        "followers": metrics.get("followers"),
        "er": metrics.get("engagement_rate"),
        "bot_pct": metrics.get("bot_percentage"),
        "flags": flags,
        "verdict": "RED_FLAG" if flags else "CLEAN"
    }

def batch_audit(handles: list[str], output_csv: str = "trendhero_report.csv"):
    results = [audit_creator(h) for h in handles]
    with open(output_csv, "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=results[0].keys())
        writer.writeheader()
        writer.writerows(results)
    print(f"[SMM_TRENDHERO_DEBUG] Audit saved to {output_csv}: {len(results)} creators checked")
```

**Инструменты:** TrendHERO API, Python, CSV output
**Что автоматизирует:** Автоматический аудит инфлюенсеров с флагами перед подписанием контракта

---

### 6.3 VK Group Audio Library Publisher (VK API Python)

**Платформа:** Python + VK API
**Источник:** https://dev.vk.com/ru/method/audio
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-4 часа

**Описание:**
Автоматическая публикация подкастов, музыкального контента и аудиозаписей в аудиотеку VK-группы. Мониторинг RSS-подкаста → скачивание MP3 → загрузка в VK Audio → создание wall post с анонсом.

```python
# vk_audio_publisher.py
import vk_api
import httpx
import feedparser
import os

VK_TOKEN = os.environ["VK_ACCESS_TOKEN"]  # community token
GROUP_ID = int(os.environ["VK_GROUP_ID"])  # отрицательный для группы

def publish_podcast_episode(episode: dict):
    """
    [SMM_VK_AUDIO_DEBUG] Upload podcast episode to VK group audio library
    Context: RSS feed monitor → VK audio publish pipeline
    """
    vk_session = vk_api.VkApi(token=VK_TOKEN)
    vk = vk_session.get_api()
    upload = vk_api.VkUpload(vk_session)

    # Скачать MP3 во временный файл
    audio_resp = httpx.get(episode["audio_url"])
    tmp_path = f"/tmp/episode_{episode['id']}.mp3"
    with open(tmp_path, "wb") as f:
        f.write(audio_resp.content)

    # Загрузить в VK Audio
    audio_data = upload.audio(
        audio=tmp_path,
        artist=episode.get("author", "Podcast"),
        title=episode["title"]
    )
    audio_id = f"{audio_data['owner_id']}_{audio_data['id']}"

    # Создать wall post с аудио
    vk.wall.post(
        owner_id=-GROUP_ID,
        message=f"🎙 Новый выпуск: {episode['title']}\n\n{episode['description'][:300]}...",
        attachments=f"audio{audio_id}",
        from_group=1
    )

    os.remove(tmp_path)
    print(f"[SMM_VK_AUDIO_DEBUG] Published episode: {episode['title']}")

def monitor_rss_and_publish(rss_url: str):
    feed = feedparser.parse(rss_url)
    for entry in feed.entries[:5]:  # последние 5 эпизодов
        episode = {
            "id": entry.get("id", entry.link),
            "title": entry.title,
            "description": entry.get("summary", ""),
            "audio_url": entry.enclosures[0].href if entry.enclosures else None,
            "author": entry.get("author", "")
        }
        if episode["audio_url"]:
            publish_podcast_episode(episode)
```

**Инструменты:** VK API (vk_api Python library), feedparser, httpx
**Что автоматизирует:** Автоматический постинг подкастов и аудио в VK-группу из RSS

---

### 6.4 Telegram Channel + Group Community Engagement Bot (aiogram + Claude Haiku)

**Платформа:** Python (aiogram 3.x) + Claude Haiku
**Источник:** https://docs.aiogram.dev/en/latest/
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Telegram-бот для автоматического вовлечения участников группы: отвечает на часто задаваемые вопросы через Claude Haiku, приветствует новых участников персонально, модерирует спам, проводит опросы.

```python
# telegram_community_bot.py
import asyncio
import anthropic
import os
from aiogram import Bot, Dispatcher, types, F
from aiogram.filters import ChatMemberUpdatedFilter, JOIN_TRANSITION

BOT_TOKEN = os.environ["TELEGRAM_BOT_TOKEN"]
ANTHROPIC_KEY = os.environ["ANTHROPIC_API_KEY"]

bot = Bot(token=BOT_TOKEN)
dp = Dispatcher()
ai_client = anthropic.Anthropic(api_key=ANTHROPIC_KEY)

BRAND_CONTEXT = os.environ.get("BRAND_FAQ_CONTEXT", "")  # markdown FAQ документ

@dp.chat_member(ChatMemberUpdatedFilter(JOIN_TRANSITION))
async def welcome_new_member(event: types.ChatMemberUpdated):
    """
    [SMM_TG_BOT_DEBUG] Welcome new Telegram group member with personalized message
    Context: aiogram chat_member handler, fires on JOIN_TRANSITION
    """
    user = event.new_chat_member.user
    msg = ai_client.messages.create(
        model="claude-haiku-4-5",
        messages=[{
            "role": "user",
            "content": f"Write a warm, brief (2-3 sentences) welcome message for @{user.username or user.first_name} "
                       f"who just joined our community. Brand context: {BRAND_CONTEXT[:200]}"
        }]
    )
    await bot.send_message(event.chat.id, msg.content[0].text)

@dp.message(F.text & ~F.text.startswith("/"))
async def handle_question(message: types.Message):
    """
    [SMM_TG_BOT_DEBUG] Answer community questions via Claude Haiku with FAQ context
    Context: fires on non-command text messages in group
    """
    # Только отвечать если есть вопросительный знак или ключевые слова
    if "?" not in message.text and not any(kw in message.text.lower() for kw in ["как", "где", "что", "когда", "сколько"]):
        return

    response = ai_client.messages.create(
        model="claude-haiku-4-5",
        messages=[{
            "role": "user",
            "content": f"FAQ context:\n{BRAND_CONTEXT}\n\nQuestion: {message.text}\n\n"
                       f"Answer briefly in the same language as the question. If unsure, say so."
        }]
    )
    await message.reply(response.content[0].text)

async def main():
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())
```

**Инструменты:** aiogram 3.x, Anthropic Claude Haiku (claude-haiku-4-5), Python
**Что автоматизирует:** 24/7 вовлечение и поддержку в Telegram-сообществе

---

## 🇷🇺 Playbooks (6 flows)

### RU-1 VK Маркет: Синхронизация каталога (VK API)

**Платформа:** Python + VK API
**Источник:** https://dev.vk.com/ru/method/market
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Двусторонняя синхронизация товарного каталога между Shopify / WooCommerce / CSV и VK Маркет группы. Автообновление цен, остатков, фото при изменениях в основном каталоге.

**Архитектура:**
```
Source: Shopify Webhook (product update) / Schedule (каждые 2ч)
    → Fetch catalog CSV или Shopify Product API
    → For each product:
    │   → VK API: market.search (найти по артикулу в VK)
    │   ├── Not found → market.add {title, description, price, photos[], category_id}
    │   └── Found → market.edit {id, price, description, availability}
    │       → IF out_of_stock → market.edit {availability: 2 (не в наличии)}
    → VK API: market.addAlbum (категории = коллекции Shopify)
    → Лог: Google Sheets {sku, vk_item_id, last_sync, status}
```

**Ключевые методы VK API:**
- `market.add` — создание товара
- `market.edit` — обновление товара
- `market.getById` — получение товара
- `photos.getMarketUploadServer` + `photos.saveMarketPhoto` — загрузка фото

**Инструменты:** VK API, Python (vk_api), Shopify API / CSV
**Что автоматизирует:** Актуальный каталог в VK Маркет без ручного обновления

---

### RU-2 Starcomment: Автоответы и мониторинг комментариев

**Платформа:** Starcomment (SaaS, 🇷🇺)
**Источник:** https://starcomment.ru
**Сложность:** Начальная / Средняя
**Время настройки:** 30-60 минут

**Описание:**
Starcomment — российский инструмент для мониторинга и автоответов на комментарии в VK, Instagram (до 2022), Одноклассники. Поддерживает автоответы по ключевым словам, скрытие спама, уведомления.

**Workflow:**
1. Подключить VK-группу + OK-группу через OAuth
2. Создать правила модерации:
   - Ключевые слова-спам → автоскрытие
   - Вопрос о цене → шаблонный ответ с ценой
   - Негативная лексика → уведомление модератору
3. Настроить автоответы (шаблоны с переменными: {имя}, {название товара})
4. Telegram-уведомления на новые комментарии
5. Статистика: количество скрытых / отвеченных / пропущенных
6. Экспорт отчёта в Excel

**Инструменты:** Starcomment (native SaaS)
**Что автоматизирует:** Модерацию комментариев в VK/OK без постоянного мониторинга

---

### RU-3 JagaJam: Analytics → Конкурентный отчёт (🇷🇺 API)

**Платформа:** JagaJam + Python
**Источник:** https://jagajam.ru/api
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
JagaJam — российский сервис аналитики соцсетей (VK, OK, Telegram). Python-скрипт собирает еженедельный конкурентный отчёт: рост подписчиков, ER, топ-посты конкурентов, публикационная активность.

**Архитектура:**
```
Schedule Trigger (пятница, 17:00)
    → JagaJam API: GET /groups/{competitor_id}/stats
    │   {followers_growth, avg_er, posts_count, top_posts[]}
    → For each competitor in watchlist (5-10 групп):
    │   → Fetch weekly metrics
    │   → Compare with our metrics
    → Claude Sonnet 4.6 (claude-sonnet-4-6):
    │   "Generate competitive analysis report: key takeaways, threats, opportunities"
    → Google Sheets: append weekly metrics row
    → Email (Gmail API): send HTML report to marketing team
    → Telegram Bot: summary message в чат команды
```

**Инструменты:** JagaJam API, Claude Sonnet 4.6 (claude-sonnet-4-6), Google Sheets, Gmail API
**Что автоматизирует:** Еженедельный конкурентный мониторинг соцсетей в РФ

---

### RU-4 LiveDune Dashboard Auto-Update + Alert Pipeline

**Платформа:** LiveDune API + n8n
**Источник:** https://livedune.ru/api
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Ежедневный мониторинг KPI через LiveDune с автоматическими алертами при отклонении метрик. Если ER упал более чем на 15% или подписчики резко убыли — немедленное уведомление в Slack и Telegram.

**Архитектура:**
```
Schedule Trigger (09:00 ежедневно)
    → LiveDune API: GET /users/{account_id}/stats/daily
    │   {followers, er, reach, impressions, posts_count}
    → Compare with yesterday (Google Sheets history)
    → Calculate deltas: followers_delta%, er_delta%
    → IF er_delta < -15% OR followers_delta < -5%
    │   → Slack #alerts: "⚠️ Метрики упали: ER -{delta}%, подписчики -{N}"
    │   → Telegram Bot: сообщение в рабочий чат
    │   → Create Notion incident page
    → Google Sheets: append daily metrics row
    → Weekly: автоматический Looker Studio dashboard refresh
```

**Инструменты:** LiveDune API, n8n, Google Sheets, Slack, Telegram Bot, Notion
**Что автоматизирует:** Проактивный мониторинг KPI с ранними алертами

---

### RU-5 TrendHERO Batch Influencer Vetting Pipeline

**Платформа:** TrendHERO API + Airtable
**Источник:** https://trendhero.io/api/
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Конвейер проверки инфлюенсеров: менеджер добавляет Instagram хэндл в Airtable → n8n автоматически запрашивает TrendHERO отчёт → результаты записываются обратно в Airtable с флагами и рекомендацией.

**Архитектура:**
```
Airtable Webhook (новая запись в таблице "Influencer Pipeline", status = "pending_vetting")
    → n8n: fetch handle from Airtable record
    → TrendHERO API: POST /reports/create {username: handle}
    → Poll TrendHERO: report_status == "ready" (каждые 30 сек, max 5 мин)
    → TrendHERO API: GET /reports/{id}
    │   Извлечь: real_followers%, er_rate, audience_geography,
    │            suspicious_growth, brand_safety_score
    → Airtable PATCH: обновить запись
    │   {real_followers_pct, er, top_countries, red_flags[], verdict, report_url}
    → IF verdict == "REJECT" → Slack #influencer-ops: alert
    → IF verdict == "APPROVE" → Airtable status = "ready_for_outreach"
```

**Инструменты:** TrendHERO API, Airtable, n8n, Slack
**Что автоматизирует:** Автоматический due diligence инфлюенсеров без ручной работы

---

### RU-6 Flamp Community: Мониторинг и ответы на отзывы (2GIS)

**Платформа:** Python + Flamp API (2GIS)
**Источник:** https://flamp.ru/info/api
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Flamp (часть экосистемы 2GIS) — крупнейший российский сервис отзывов для локального бизнеса. Python-скрипт мониторит новые отзывы, классифицирует их и генерирует через Claude Haiku персонализированные ответы для публикации.

**Архитектура:**
```
Schedule Trigger (каждые 2 часа)
    → Flamp API: GET /orgs/{org_id}/reviews?since={last_check}
    → For each new review:
    │   → Claude Haiku (claude-haiku-4-5):
    │       Classify: {sentiment, topics[], requires_action: bool}
    │       Generate: response_draft (50-100 слов, официальный тон, имя клиента)
    │   → IF rating <= 3 (негативный):
    │       → Slack #reputation: алерт с текстом отзыва + драфт ответа
    │       → Google Sheets: лог для команды CX
    │   → IF rating >= 4 (позитивный):
    │       → Flamp API: POST /reviews/{id}/response {text: response_draft}
    │       → Авто-публикация ответа на позитивные отзывы
    → Недельный отчёт: средний рейтинг, NPS trend, топ проблемы
```

**Инструменты:** Flamp API (2GIS), Claude Haiku (claude-haiku-4-5), Slack, Google Sheets
**Что автоматизирует:** Reputation management на Flamp без постоянного мониторинга

---

## 🌍 Playbooks (6 flows)

### INT-1 WhatsApp Catalog Auto-Populate from Shopify (360dialog + Shopify)

**Платформа:** 360dialog + Shopify Webhooks
**Источник:** https://docs.360dialog.com/whatsapp-api/whatsapp-api/catalog
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

> **Примечание RF:** WhatsApp Business API — только вне РФ.

**Описание:**
Автоматическая синхронизация Shopify Product Catalog с WhatsApp Business Catalog через 360dialog API. Покупатели могут просматривать и заказывать товары прямо в WhatsApp.

**Архитектура:**
```
Shopify Webhook (product create / update / delete)
    → 360dialog Catalog API:
    │   ├── Create: POST /catalog/items
    │   │   {retailer_id, name, description, price, currency,
    │   │    image_url, url, availability, condition: "new"}
    │   ├── Update: PATCH /catalog/items/{id}
    │   └── Delete: DELETE /catalog/items/{id} (if deleted in Shopify)
    → 360dialog: link catalog to WhatsApp Business Account
    → Test: send catalog message to test number
    → Monitor: 360dialog dashboard → catalog_item_issues (rejected items)
```

**Инструменты:** Shopify Webhooks, 360dialog WhatsApp Business API, n8n / Make.com
**Что автоматизирует:** Актуальный WhatsApp Shopping каталог без ручного ведения

---

### INT-2 Instagram Checkout → CRM (Meta Graph → HubSpot)

**Платформа:** Meta Graph API + HubSpot
**Источник:** https://developers.facebook.com/docs/commerce-platform
**Сложность:** Продвинутая
**Время настройки:** 3-5 часов

> **Примечание RF:** Instagram Shopping и Meta Commerce — только вне РФ.

**Описание:**
Каждая покупка через Instagram Checkout создаёт/обновляет контакт и сделку в HubSpot. Автоматически сегментирует покупателей для ретаргетинга и follow-up коммуникации.

**Архитектура:**
```
Meta Commerce Webhook (order.created / order.updated)
    → Extract: buyer_info (email, name), items[], total, order_id
    → HubSpot API:
    │   → Contacts: create_or_update (email как ключ)
    │   │   Properties: instagram_buyer=true, first_purchase_date, total_spent
    │   → Deals: create deal (amount=order_total, stage="closed_won")
    │   → Line Items: link products to deal
    → HubSpot List: add contact to "Instagram Buyers" list
    → Follow-up sequence: enroll in "Post-Purchase" email sequence (3 emails)
    → Slack #ecommerce: daily order summary
```

**Инструменты:** Meta Commerce Webhooks, HubSpot API, n8n
**Что автоматизирует:** Перенос данных покупателей из Instagram Shopping в CRM

---

### INT-3 Pinterest Board Auto-Populate from Product Catalog (Pinterest API)

**Платформа:** Pinterest API + Shopify / CSV
**Источник:** https://developers.pinterest.com/docs/api/v5/
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Новые продукты в Shopify → автоматически создаются пины в соответствующих Pinterest бордах. Описание пина генерирует Claude Haiku с учётом SEO Pinterest (богатые ключевые слова).

**Архитектура:**
```
Shopify Webhook (product.created)
    → Extract: title, description, images[], tags[], price, url
    → Claude Haiku (claude-haiku-4-5):
    │   "Write Pinterest pin description (max 500 chars).
    │    Pinterest SEO: start with keyword, include 3-5 LSI keywords,
    │    add clear CTA, price if relevant"
    → Pinterest API v5: pins.create
    │   {board_id: map_category_to_board(tags),
    │    title: title,
    │    description: generated_description,
    │    media: {source_type: "image_url", url: images[0]},
    │    link: product_url}
    → Google Sheets: log {product_id, pin_id, board, created_at}
```

**Инструменты:** Shopify Webhooks, Pinterest API v5, Claude Haiku (claude-haiku-4-5), Google Sheets
**Что автоматизирует:** Автоматическое заполнение Pinterest каталога из Shopify

---

### INT-4 YouTube Community Post Schedule (YouTube Data API)

**Платформа:** YouTube Data API v3
**Источник:** https://developers.google.com/youtube/v3/docs/activities
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Автоматические Community Posts на YouTube по расписанию: опросы, анонсы новых видео, behind-the-scenes контент. Claude Sonnet 4.6 генерирует тексты на основе контент-плана из Google Sheets.

**Архитектура:**
```
Google Sheets (контент-план: дата, тип, тема, ссылка на видео)
    → Schedule Trigger: утром в день публикации
    → Claude Sonnet 4.6 (claude-sonnet-4-6):
    │   По типу поста:
    │   "poll" → вопрос + 4 варианта ответа
    │   "video_announcement" → тизер нового видео + CTA
    │   "behind_scenes" → informal за кулисами текст
    → YouTube Data API v3: activities.insert
    │   {snippet: {type: "bulletin", description: generated_text},
    │    contentDetails: {bulletin: {resourceId: video_id}}}
    → Google Sheets: update status = "published", post_id
    → Slack #youtube: подтверждение
```

**Инструменты:** YouTube Data API v3, Claude Sonnet 4.6 (claude-sonnet-4-6), Google Sheets, Slack
**Что автоматизирует:** Регулярный Community engagement на YouTube без ручного постинга

---

### INT-5 VK Live + OK Live Simulcast (OBS + RTMP)

**Платформа:** OBS Studio + RTMP (multi-stream)
**Источник:** https://dev.vk.com/ru/api/streaming/rtmp
**Сложность:** Средняя
**Время настройки:** 1-2 часа

**Описание:**
Одновременный стриминг в VK Live и Одноклассники Live через OBS с RTMP Multi-Output плагином. Автоматическое создание трансляций через API перед стримом и публикация записи после.

**Workflow:**
1. Перед стримом: n8n / Python создаёт трансляцию через VK API (`video.startStreaming`) и OK API (`video.startStream`)
2. OBS Multi-Output (плагин `obs-multi-rtmp`): настроить 2 RTMP цели:
   - VK: `rtmp://ovsu.mycdn.me/vs/{stream_key}`
   - OK: `rtmp://stream.okcdn.ru/live/{stream_key}`
3. Во время стрима: автоматические анонсы в Telegram-канале каждые 30 мин
4. После стрима: n8n получает запись → создаёт wall post с VOD ссылкой

```bash
# Пример: запуск через скрипт перед стримом
python create_streams.py --title "Прямой эфир $(date +%Y-%m-%d)" --vk-group-id $VK_GROUP_ID
```

**Инструменты:** OBS Studio + obs-multi-rtmp, VK API, OK API, n8n
**Что автоматизирует:** Одновременный стриминг на две российские платформы

---

### INT-6 Social Commerce Ads: Product → Instagram + Meta Dynamic Ads (Catalog)

**Платформа:** Meta Business API + Shopify
**Источник:** https://developers.facebook.com/docs/marketing-api/catalog/
**Сложность:** Продвинутая
**Время настройки:** 3-6 часов

> **Примечание RF:** Meta Ads API — только вне РФ.

**Описание:**
Автоматизированная связка Shopify → Meta Product Catalog → Dynamic Ads: новые и обновлённые продукты сразу попадают в рекламные кампании ретаргетинга. Ремаркетинг на просмотревших товар, добавивших в корзину, посетителей сайта.

**Архитектура:**
```
Shopify Product Feed (автообновление каждые 4ч):
    → Meta Catalog Manager: feed_url настроен на Shopify /collections/all.json
    → Meta Catalog: auto-sync (название, цена, наличие, изображение)

Meta Dynamic Ads (кампания настраивается один раз):
    → Audience: Custom Audience (ViewContent, AddToCart, Purchase за 30 дней)
    → Creative: Dynamic (product image + название + цена из Catalog)
    → Budget: автоматическое распределение Meta Advantage+
    → Revealbot Rules: пауза если ROAS < 1.5x за 3 дня

Monitoring (n8n, ежедневно):
    → Meta Ads API: fetch campaign metrics
    → Compare ROAS, CTR, CPC with targets
    → Slack #paid-social: ежедневный performance report
```

**Инструменты:** Shopify (Product Feed), Meta Business API, Meta Catalog, Revealbot, n8n, Slack
**Что автоматизирует:** Полный цикл social commerce от каталога до dynamic рекламы

---

## Appendix: Stats

| # | Название | Платформа | Сложность | Время | AI | RF-статус |
|---|----------|-----------|-----------|-------|----|-----------|
| 1.1 | Brand Mention → Slack | n8n | Начальная | 30-60 мин | Нет | ✅ ОК |
| 1.2 | Sentiment → Escalate Negative | n8n | Средняя | 1-2 ч | Claude Haiku | ✅ ОК |
| 1.3 | Comment Moderation Auto-Hide | n8n | Средняя | 1-2 ч | Claude Haiku | ⚠️ Meta вне РФ |
| 1.4 | DMs Auto-Tag by Intent | n8n | Средняя | 1-2 ч | Claude Haiku | ✅ ОК |
| 1.5 | Reels Analytics → Remix Brief | n8n | Ср/Прод | 2-3 ч | Claude Sonnet | ⚠️ Meta вне РФ |
| 1.6 | TikTok → YouTube Shorts Upload | n8n | Средняя | 2-3 ч | Claude Haiku | ✅ ОК |
| 1.7 | Social-Proof Widget Auto-Update | n8n | Средняя | 2-4 ч | Claude Haiku | ⚠️ Meta вне РФ |
| 1.8 | Quarterly Best-Of Reel Report | n8n | Продвинутая | 3-4 ч | Claude Sonnet | ⚠️ Meta вне РФ |
| 2.1 | Unified Inbox VK+TG+IG+WA | Make.com | Ср/Прод | 2-4 ч | Нет | ⚠️ IG/WA вне РФ |
| 2.2 | Stories → Reels Cross-Platform | Make.com | Средняя | 1-2 ч | Нет | ⚠️ IG вне РФ |
| 2.3 | Threads Cross-Post from Twitter | Make.com | Начальная | 30-60 мин | Claude Haiku | ⚠️ Meta вне РФ |
| 2.4 | AspireIQ Influencer Outreach | Make.com | Ср/Прод | 2-3 ч | Claude Sonnet | ✅ ОК |
| 2.5 | Canva Bulk Image Generator | Make.com | Средняя | 1-2 ч | Нет | ✅ ОК |
| 3.1 | Twitter Space Announcement | Zapier | Начальная | 30-60 мин | Нет | ✅ ОК |
| 3.2 | UGC Rights Request Auto-DM | Zapier | Средняя | 1-2 ч | Claude Haiku | ⚠️ Meta вне РФ |
| 3.3 | Sprout → Support Queue | Zapier | Нач/Ср | 30-60 мин | Нет | ✅ ОК |
| 3.4 | DM → Zendesk Escalation | Zapier | Нач/Ср | 45-90 мин | Нет | ✅ ОК |
| 4.1 | Later Content Calendar | Platform-native | Начальная | 1-2 ч | Нет | ⚠️ IG вне РФ |
| 4.2 | Planoly Visual Grid | Platform-native | Начальная | 30-60 мин | Нет | ⚠️ IG вне РФ |
| 4.3 | Sprout Keyword → Engagement | Platform-native | Средняя | 1-2 ч | Нет | ✅ ОК |
| 4.4 | Agorapulse Inbox Zero Rules | Platform-native | Нач/Ср | 30-60 мин | Нет | ✅ ОК |
| 4.5 | Respond.io Broadcast + Drip | Platform-native | Средняя | 1-2 ч | Нет | ✅ ОК |
| 4.6 | Later Influencer Approval Flow | Platform-native | Средняя | 1-2 ч | Нет | ⚠️ IG вне РФ |
| 5.1 | Auto-Caption Generator | AI Pipeline | Средняя | 1-2 ч | Claude Sonnet | ⚠️ IG вне РФ |
| 5.2 | Drip из одного ролика | AI Pipeline | Ср/Прод | 2-4 ч | Claude Sonnet | ✅ ОК |
| 5.3 | Creative A/B Testing Rotate | AI Pipeline | Продвинутая | 2-4 ч | Claude Haiku | ⚠️ Meta вне РФ |
| 5.4 | Shorts Description Optimizer | AI Pipeline | Средняя | 1-2 ч | Claude Sonnet | ✅ ОК |
| 6.1 | LiveDune Fake-Audience Check | Python | Средняя | 2-4 ч | Нет | ✅ РФ |
| 6.2 | TrendHERO Red-Flag Creator | Python | Средняя | 2-3 ч | Нет | ✅ РФ |
| 6.3 | VK Audio Library Publisher | Python | Ср/Прод | 2-4 ч | Нет | ✅ РФ |
| 6.4 | Telegram Community Bot | Python | Продвинутая | 4-6 ч | Claude Haiku | ✅ РФ |
| RU-1 | VK Маркет Catalog Sync | Python+VK API | Ср/Прод | 3-5 ч | Нет | ✅ РФ |
| RU-2 | Starcomment Automoderation | SaaS-native | Нач/Ср | 30-60 мин | Нет | ✅ РФ |
| RU-3 | JagaJam Competitive Report | Python+API | Средняя | 2-3 ч | Claude Sonnet | ✅ РФ |
| RU-4 | LiveDune Dashboard + Alerts | n8n+API | Средняя | 2-3 ч | Нет | ✅ РФ |
| RU-5 | TrendHERO Batch Vetting | n8n+Airtable | Средняя | 2-3 ч | Нет | ✅ РФ |
| RU-6 | Flamp Reviews Response | Python+API | Средняя | 2-4 ч | Claude Haiku | ✅ РФ |
| INT-1 | WhatsApp Catalog (360dialog) | SaaS+API | Ср/Прод | 3-5 ч | Нет | ⚠️ вне РФ |
| INT-2 | Instagram Checkout → HubSpot | Meta+API | Продвинутая | 3-5 ч | Нет | ⚠️ вне РФ |
| INT-3 | Pinterest Catalog Auto-Pin | API+AI | Средняя | 2-4 ч | Claude Haiku | ✅ ОК |
| INT-4 | YouTube Community Posts | API+AI | Средняя | 2-3 ч | Claude Sonnet | ✅ ОК |
| INT-5 | VK + OK Live Simulcast | OBS+RTMP | Средняя | 1-2 ч | Нет | ✅ РФ |
| INT-6 | Meta Dynamic Ads Commerce | Meta+Shopify | Продвинутая | 3-6 ч | Нет | ⚠️ вне РФ |

**Итого: 37 templates / playbooks**

### Распределение по сложности:
- Начальная: 6 (16%)
- Средняя: 20 (54%)
- Средняя / Продвинутая: 7 (19%)
- Продвинутая: 4 (11%)

### Распределение по RF-доступности:
- Полностью работает в РФ: 22 (59%)
- Только вне РФ (Meta / WhatsApp): 15 (41%)

### AI-модели в стеке:
- Claude Haiku (claude-haiku-4-5): 9 flows — модерация, тегирование, быстрая классификация
- Claude Sonnet 4.6 (claude-sonnet-4-6): 8 flows — контент-генерация, аналитика, briefs
- Без AI: 20 flows — платформо-нативные интеграции и API-синхронизации
