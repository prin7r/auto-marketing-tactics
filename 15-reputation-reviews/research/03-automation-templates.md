# Reputation & Reviews Automation Templates & Workflow Playbooks

**Дата исследования:** 2026-04-18
**Контекст:** Маркетинговая автоматизация — категория 15: Репутация / Отзывы
**Поддиректории:** B2B-отзывы, Потребительские отзывы, Кейсы
**Цель:** Найти готовые автоматизации для сбора, мониторинга, ответов и аналитики по отзывам на платформах n8n, Make.com, Zapier, Platform-native, Python

---

## Краткое резюме

Исследовано 33 готовых workflow и automation playbook для управления репутацией и отзывами. n8n является доминирующей платформой для кастомных pipelines с AI-анализом. Российский рынок охвачен через Яндекс.Бизнес API, 2ГИС, Flamp и Flocktory. Ключевые паттерны: автоматический сбор → AI-сентимент-анализ → маршрутизация по тональности → ответ или эскалация.

---

## Section 1 — n8n

### 1.1 Case Study Auto-Draft: HubSpot Deal Closed-Won → Claude 4.6 → Notion (n8n)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/ (кастомный, паттерн из community)
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2-3 часа

**Описание:**
Когда сделка в HubSpot переходит в стадию `Closed Won`, n8n автоматически собирает данные клиента, передаёт их Claude claude-sonnet-4-6 для генерации структурированного черновика кейса (проблема → решение → результаты), и создаёт черновик страницы в Notion. Маркетолог получает Slack-уведомление со ссылкой на черновик.

**Архитектура:**
```
HubSpot Webhook (deal stage = Closed Won)
    → HubSpot API (получение полных данных сделки: компания, контакт, сумма, индустрия)
    → Claude claude-sonnet-4-6 (структурирование черновика: заголовок / боль / решение / ROI / цитата)
    → Notion API (создание страницы в "Case Studies – Drafts")
    → Slack (уведомление маркетологу со ссылкой на черновик)
```

**Шаги workflow:**
1. HubSpot Trigger — событие `deal.propertyChange` → `dealstage = closedwon`
2. HubSpot Node — `GET /crm/v3/objects/deals/{id}` с associations (contact, company)
3. HTTP Request / HubSpot Node — получение полного профиля компании и контакта
4. Anthropic Node (claude-sonnet-4-6) — промпт с инструкцией "напиши кейс по шаблону…"
5. Notion Node — Create Page в нужном database с заполнением блоков
6. Slack Node — уведомление в канал `#content-marketing` с deep-link

**Инструменты:** HubSpot CRM, Anthropic Claude claude-sonnet-4-6, Notion, Slack
**Что автоматизирует:** Превращает данные CRM в готовый черновик кейса без участия человека на этапе сбора данных

---

### 1.2 Negative Review Alert: Sentiment < 0 → Escalate to Support (Claude Haiku + Zendesk)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/2128-ai-sentiment-analysis-routing/ (паттерн)
**Сложность:** Средняя
**Время настройки:** 1.5-2.5 часа

**Описание:**
Агрегирует новые отзывы из Google Business Profile, Trustpilot и Яндекс.Карты через Webhooks/API. Каждый отзыв прогоняется через claude-haiku-4-5 для анализа тональности и извлечения темы проблемы. Если score < 0 (негативный) — автоматически создаётся тикет в Zendesk с контекстом и тегами.

**Архитектура:**
```
Webhook / Polling (Google Business Profile + Trustpilot + Яндекс.Бизнес API)
    → Merge Node (унификация структуры данных)
    → Claude claude-haiku-4-5 (сентимент: positive/neutral/negative + тема: service/product/delivery/price)
    │   ├── positive/neutral → Google Sheets log
    │   └── negative → Zendesk Create Ticket (приоритет: high)
    → Slack (канал #support-alerts, только negative)
```

**Шаги workflow:**
1. Schedule Trigger (каждые 15 минут) + Webhook Trigger (Trustpilot)
2. HTTP Nodes — fetch new reviews per platform since last run
3. SplitInBatches — по одному отзыву
4. Anthropic Node (claude-haiku-4-5) — JSON output: `{sentiment, score, topic, urgency}`
5. Switch Node — routing по `sentiment`
6. Zendesk Node — Create Ticket с subject = "Негативный отзыв: {platform} | {topic}"
7. Google Sheets — логирование всего потока
8. Slack — pinged уведомление в support channel

**Инструменты:** Google Business Profile API, Trustpilot Business API, Anthropic claude-haiku-4-5, Zendesk, Slack, Google Sheets
**Что автоматизирует:** Мониторинг тональности + немедленную эскалацию негативных отзывов

---

### 1.3 Reputation Management Daily Digest: Reputation.com API → Slack (n8n)

**Платформа:** n8n
**Источник:** https://developer.reputation.com/docs (кастомный workflow)
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Ежедневно в 9:00 собирает агрегированные данные по отзывам из Reputation.com (средний рейтинг, новые отзывы, изменение NPS), форматирует дайджест и отправляет в Slack с разбивкой по локациям.

**Архитектура:**
```
Schedule Trigger (09:00 MON-FRI)
    → Reputation.com API (GET /reviews?since=yesterday, GET /locations/{id}/ratings)
    → Aggregate Node (подсчёт: total new, avg rating, negative count per location)
    → IF Node (avg rating < threshold → добавить urgent flag)
    → Slack Block Kit (форматирование дайджеста с emoji-рейтингами по локациям)
    → Google Sheets (append row: date, avg_rating, new_reviews, negatives)
```

**Шаги workflow:**
1. Schedule Trigger — ежедневно
2. HTTP Request — `GET /v3/reports/reviews/summary` (Reputation.com API)
3. Function Node — трансформация данных в Slack Block Kit JSON
4. IF Node — если изменение среднего рейтинга > -0.2 → добавить alert header
5. Slack Node — отправка в `#reputation-daily`
6. Google Sheets — запись метрик для трендового анализа

**Инструменты:** Reputation.com API, Slack, Google Sheets
**Что автоматизирует:** Ежедневный обзор состояния репутации без ручного сбора данных

---

### 1.4 Review Surge Detection: >20% Week-over-Week Rating Drop → War-Room Ping (n8n cron)

**Платформа:** n8n
**Источник:** Кастомный cron workflow
**Сложность:** Средняя
**Время настройки:** 1.5-2 часа

**Описание:**
Каждую пятницу сравнивает средний рейтинг текущей недели с прошлой неделей по всем платформам. Если падение > 20% или абсолютное значение < 3.5 — отправляет экстренный пинг в Slack #war-room с деталями по платформе-источнику.

**Архитектура:**
```
Schedule Trigger (FRI 17:00)
    → Google Sheets (чтение исторических данных рейтинга за 2 недели)
    → Function Node (расчёт WoW delta: (current - prev) / prev * 100)
    → IF Node (delta < -20% OR avg < 3.5)
    │   ├── TRUE → Slack #war-room (urgent ping с breakdown)
    │   └── FALSE → Slack #reputation-daily (OK статус)
    → Google Sheets (запись результата сравнения)
```

**Инструменты:** Google Sheets, Slack
**Что автоматизирует:** Раннее обнаружение репутационных кризисов

---

### 1.5 Google My Business Q&A Auto-Monitor + Reply (GBP API + n8n)

**Платформа:** n8n
**Источник:** https://developers.google.com/my-business/reference/rest/v4/accounts.locations.questions
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Каждые 30 минут проверяет новые вопросы в разделе Q&A Google My Business через GBP API. Если вопрос содержит типовые паттерны (часы работы, цены, адрес) — отвечает автоматически из базы знаний. Нетиповые вопросы → Slack для ручного ответа.

**Архитектура:**
```
Schedule Trigger (каждые 30 мин)
    → GBP API (GET accounts/{}/locations/{}/questions?filter=unanswered)
    → IF Node (вопрос матчит FAQ-паттерн?)
    │   ├── Да → GBP API (POST .../answers) — автоответ из FAQ базы
    │   └── Нет → Slack (уведомление с текстом вопроса + deep-link в GMB)
    → Airtable / Google Sheets (лог всех Q&A)
```

**Инструменты:** Google Business Profile API, Slack, Google Sheets / Airtable
**Что автоматизирует:** Мониторинг Q&A и автоответы на типовые вопросы

---

### 1.6 SaaS Freemium → G2 Review Campaign: User Hits Milestone → Email G2 Request (HubSpot + n8n)

**Платформа:** n8n
**Источник:** https://sell.g2.com/resources/how-to-get-reviews-on-g2 (паттерн)
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Когда пользователь достигает определённого milestone (например, 10 отправленных кампаний или 30 дней активного использования), HubSpot Workflow создаёт задачу, n8n подхватывает событие и отправляет персонализированный email с просьбой оставить отзыв на G2 — с прямой ссылкой на форму G2 для данного продукта.

**Архитектура:**
```
HubSpot Workflow (trigger: custom property "milestone_reached" = true)
    → n8n Webhook (входящий POST с данными контакта)
    → HubSpot API (получение полного профиля: имя, компания, тарифный план)
    → Claude claude-haiku-4-5 (персонализация текста письма)
    → Gmail / SendGrid (отправка email с UTM-ссылкой на G2 review form)
    → HubSpot (обновление свойства "g2_review_requested" = true)
    → Google Sheets (лог отправок)
```

**Шаги workflow:**
1. HubSpot Trigger → n8n Webhook
2. HubSpot Node — `GET /contacts/{id}` (полные данные)
3. IF Node — `g2_review_requested != true` (дедупликация)
4. Anthropic Node (claude-haiku-4-5) — персонализация subject + opening
5. Gmail Node — отправка с G2 review deep-link
6. HubSpot Node — Update Contact property
7. Google Sheets — append log

**Инструменты:** HubSpot, Anthropic claude-haiku-4-5, Gmail/SendGrid, Google Sheets
**Что автоматизирует:** Автоматический запрос G2-отзыва в нужный момент пользовательского пути

---

### 1.7 Case Study Repurpose: Published → LinkedIn Post + Ad Creative (n8n + Claude)

**Платформа:** n8n
**Источник:** Кастомный workflow, паттерн из n8n community
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
При публикации нового кейса в Notion (или при смене статуса на "Published") — n8n извлекает текст, передаёт Claude claude-sonnet-4-6 для генерации 3 вариантов LinkedIn-поста (разные углы: ROI / проблема / цитата клиента) и кратких тезисов для рекламного креатива. Результаты сохраняются в Notion draft и отправляются на Slack.

**Архитектура:**
```
Notion Trigger (page status → "Published" in Case Studies DB)
    → Notion API (получение полного текста страницы + блоков)
    → Claude claude-sonnet-4-6 (3 LinkedIn-поста + 2 ad headlines + 1 tagline)
    → Notion API (создание "Content Distribution" дочерней страницы)
    → Slack (уведомление в #marketing с preview 3 вариантов)
```

**Инструменты:** Notion, Anthropic Claude claude-sonnet-4-6, Slack
**Что автоматизирует:** Репёрпозинг кейсов в контент для LinkedIn и рекламы без ручного копирайтинга

---

### 1.8 ReviewTrackers → Sheets → Power BI Dashboard (n8n + Python cron)

**Платформа:** n8n + Python cron
**Источник:** https://developers.reviewtrackers.com/docs (кастомный)
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Ежедневно выгружает все новые отзывы из ReviewTrackers API в Google Sheets. Python-скрипт по cron нормализует данные и обновляет Power BI dataset через Power BI REST API. Итого — живой дашборд по всем площадкам без ручного экспорта.

**Архитектура:**
```
Schedule Trigger (01:00 ночью)
    → ReviewTrackers API (GET /reviews?since=yesterday&per_page=200 + pagination)
    → Function Node (нормализация: platform, rating, author, text, date, location)
    → Google Sheets (appendOrUpdate: sheet "raw_reviews")

Python cron (02:00):
    → Google Sheets (чтение raw_reviews)
    → Transform (pandas: агрегация по платформе, рейтингу, дате)
    → Power BI REST API (POST /datasets/{}/rows — обновление таблицы)
```

**Инструменты:** ReviewTrackers API, Google Sheets, Python (pandas), Power BI REST API
**Что автоматизирует:** ETL-пайплайн от агрегатора отзывов до BI-дашборда

---

### 1.9 "Wall of Love" Auto-Feed: Twitter/X + Trustpilot + G2 → SenjaIO + Website (n8n + API)

**Платформа:** n8n
**Источник:** https://senja.io/integrations (кастомный workflow)
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Агрегирует позитивные отзывы (рейтинг ≥ 4) из Twitter/X (упоминания бренда), Trustpilot Business и G2 — и автоматически добавляет их в SenjaIO коллекцию для встраиваемого "Wall of Love" виджета на сайте.

**Архитектура:**
```
Schedule Trigger (каждые 4 часа)
│
├── Twitter/X API v2 (поиск упоминаний с позитивными словами: "love", "amazing", "best")
├── Trustpilot Business API (GET /private/business-units/{}/reviews?stars=4,5)
└── G2 API (GET /reviews?sort=newest&min_stars=4)
    → Merge Node (объединение трёх потоков)
    → Filter (убираем дубли по тексту через hash comparison)
    → SenjaIO API (POST /testimonials — добавление в коллекцию)
    → Google Sheets (лог добавленных)
```

**Инструменты:** Twitter/X API v2, Trustpilot Business API, G2 API, SenjaIO API, Google Sheets
**Что автоматизирует:** Постоянное пополнение "Wall of Love" без ручного копирования отзывов

---

### 1.10 Competitive Review Analysis: Scrape Competitor Reviews → Claude Theme Extract (n8n + Python)

**Платформа:** n8n + Python
**Источник:** Кастомный workflow
**Сложность:** Продвинутая
**Время настройки:** 4-6 часов

> **ToS-предупреждение:** Скрейпинг отзывов конкурентов нарушает ToS большинства платформ (G2, Trustpilot, Google). Используйте только официальные API или публично доступные данные. Для G2 — официальный Data Export API (enterprise tier). Для Trustpilot — только свои бизнес-данные. Обходы scraping — на ответственность пользователя.

**Описание:**
Собирает публично доступные данные о конкурентах через официальные API или ToS-compliant источники (например, Trustpilot public widget data). Передаёт пачку отзывов Claude claude-sonnet-4-6 для извлечения тематических кластеров жалоб и похвал. Результат — таблица сравнения: "что клиенты ценят у конкурентов" vs "наши сильные стороны".

**Архитектура:**
```
Schedule Trigger (еженедельно, вск 22:00)
    → HTTP Requests (официальные API: G2 Data Export, Trustpilot public)
    → Batch (по 50 отзывов)
    → Claude claude-sonnet-4-6 (тематический анализ: топ-5 тем + примеры цитат)
    → Notion / Google Sheets (таблица: competitor, theme, frequency, sample_quote)
    → Slack Weekly Report (дайджест инсайтов)
```

**Инструменты:** G2 Data Export API, Anthropic Claude claude-sonnet-4-6, Notion, Slack
**Что автоматизирует:** Конкурентный анализ тональности по отзывам
**ToS-риск:** ВЫСОКИЙ при scraping. Использовать только официальные API.

---

## Section 2 — Make.com

### 2.1 Trustpilot Review Request After Purchase (Shopify + Trustpilot Business)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/templates / https://support.trustpilot.com/hc/en-us/articles/115005165887
**Сложность:** Начальная
**Время настройки:** 45-90 минут

**Описание:**
Когда заказ Shopify переходит в статус `fulfilled`, Make.com отправляет автоматический review request через Trustpilot Business Service Links (AFS) API. Письмо содержит персонализированное приветствие и прямую ссылку для оставления отзыва.

**Архитектура:**
```
Shopify Trigger (order status = fulfilled)
    → Make.com Router (фильтр: только первый заказ клиента?)
    → Wait Module (задержка 3 дня после доставки)
    → Trustpilot AFS API (POST /v1/private/business-units/{}/invitations)
    → Google Sheets (лог отправленных инвайтов)
```

**Шаги сценария:**
1. Shopify — Watch Fulfilled Orders
2. Router — ветвление: новый клиент (первый заказ) / повторный
3. Wait — 72 часа (даёт время получить заказ)
4. Trustpilot AFS API — отправка персонализированного email-инвайта
5. Google Sheets — запись: customer_email, order_id, invite_sent_at

**Инструменты:** Shopify, Trustpilot Business API (AFS), Google Sheets
**Что автоматизирует:** Автоматический сбор Trustpilot-отзывов после подтверждённой доставки

---

### 2.2 Video Testimonial: Vocal Video → YouTube → Landing Page (Make.com)

**Платформа:** Make.com
**Источник:** https://www.vocalvideo.com/integrations / https://www.make.com/en/integrations/vocal-video
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Когда клиент заканчивает запись видео-отзыва в Vocal Video — Make.com автоматически скачивает готовый файл, загружает его на YouTube (unlisted или public), берёт ссылку и обновляет посадочную страницу (через Webflow/WordPress API или Notion), добавляя видео в раздел "Отзывы клиентов".

**Архитектура:**
```
Vocal Video Webhook (recording completed + approved)
    → HTTP Module (скачивание MP4 файла)
    → YouTube Module (upload video: title = "Отзыв: {customer_name}", privacy = unlisted)
    → Wait for Processing (YouTube processing timeout ~5 мин)
    → Webflow CMS API / WordPress REST API (создание/обновление записи в Testimonials коллекции)
    → Slack (уведомление маркетингу: новое видео-свидетельство готово)
```

**Инструменты:** Vocal Video, YouTube Data API v3, Webflow CMS API / WordPress, Slack
**Что автоматизирует:** Полный pipeline видео-отзыва от записи до публикации на сайте

---

### 2.3 NPS Survey → Auto-Follow-Up on Low Scores (Delighted + Make.com)

**Платформа:** Make.com
**Источник:** https://delighted.com/integrations/make / https://app.delighted.com/docs/api
**Сложность:** Начальная / Средняя
**Время настройки:** 1-2 часа

**Описание:**
При получении низкого NPS-балла (0-6) из Delighted — Make.com автоматически создаёт задачу в CRM, отправляет персонализированное письмо с извинениями и предложением решить проблему, и уведомляет Customer Success менеджера в Slack.

**Архитектура:**
```
Delighted Webhook (new survey response)
    → Router (score 0-6: detractor / 7-8: passive / 9-10: promoter)
    │
    ├── Detractor (0-6):
    │   → HubSpot (Create Task: "Follow up with detractor")
    │   → Gmail (персонализированное письмо с извинениями + Calendly link)
    │   → Slack #cs-alerts (ping ответственному CS менеджеру)
    │
    ├── Passive (7-8):
    │   → HubSpot (Create Task: "Nurture passive NPS")
    │   → Email Sequence (отправка ресурсов + tips через 3 дня)
    │
    └── Promoter (9-10):
        → Trustpilot / G2 invite (запрос публичного отзыва)
```

**Инструменты:** Delighted, HubSpot, Gmail, Slack, Trustpilot/G2 API
**Что автоматизирует:** Немедленную реакцию на NPS-результаты с разными сценариями по сегментам

---

### 2.4 Capterra Review Request Post-Success (Email Drip — Make.com)

**Платформа:** Make.com
**Источник:** https://www.capterra.com/vendor-resources/review-generation / кастомный сценарий
**Сложность:** Начальная
**Время настройки:** 1-1.5 часа

**Описание:**
3-шаговая email-drip кампания для SaaS клиентов, запускаемая после "момента успеха" (например, первый экспорт отчёта). Первое письмо — чек-ин, второе — просьба об отзыве с прямой ссылкой на Capterra review form, третье — напоминание с social proof.

**Архитектура:**
```
Trigger: Webhook / HubSpot event ("success_milestone_hit")
    → Email #1 (день 0): "Как дела с [product]? Нужна помощь?"
    → Wait (3 дня)
    → Check: отзыв уже оставлен? (Capterra API или manual tag in HubSpot)
    │   ├── Да → стоп
    │   └── Нет → Email #2 (день 3): просьба об отзыве + Capterra ссылка
    → Wait (5 дней)
    → Check again
    │   └── Нет → Email #3 (день 8): напоминание + "уже X клиентов оставили отзыв"
```

**Инструменты:** HubSpot / ActiveCampaign, Make.com Email module, Capterra review link generator
**Что автоматизирует:** Трёхэтапную drip-кампанию для генерации Capterra-отзывов

---

### 2.5 Case-Study Video: Tella + Vocal Video → Auto-Generated Montage (Make.com)

**Платформа:** Make.com
**Источник:** https://www.tella.tv/integrations / кастомный сценарий
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3-5 часов

**Описание:**
Собирает готовые видео-клипы из Tella (для записей экрана) и Vocal Video (для свидетельств клиентов), через Creatomate или Shotstack API автоматически монтирует сборный ролик (intro + 3 клиентских клипа + outro с логотипом), загружает на YouTube и Vimeo.

**Архитектура:**
```
Tella Webhook (recording done) + Vocal Video Webhook (approved)
    → Airtable (накопление клипов по проекту; ожидание N штук)
    → Trigger: Airtable Automation (когда набрано 3+ клипа для проекта)
    → Shotstack API (создание render job: intro_template + clips + outro_template)
    → Wait для рендеринга (~2-5 мин)
    → Shotstack API (GET render status → download URL)
    → YouTube API (upload) + Vimeo API (upload)
    → Notion (обновление кейса ссылками на видео)
    → Slack (уведомление команде)
```

**Инструменты:** Tella, Vocal Video, Shotstack API, YouTube Data API, Vimeo API, Airtable, Notion
**Что автоматизирует:** Автоматический видеомонтаж клиентских свидетельств без видеоредактора

---

## Section 3 — Zapier

### 3.1 ProductHunt Launch Checklist + Day-of Automation (Zapier)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/product-hunt/integrations
**Сложность:** Начальная / Средняя
**Время настройки:** 1-2 часа

**Описание:**
Набор из 5 Zap'ов для автоматизации дня запуска на ProductHunt: мониторинг новых комментариев → авто-уведомление в Slack, новый upvote → запись в Google Sheets, новый комментарий от конкретного пользователя → Telegram-оповещение, достижение порога upvotes → email команде, окончание дня → автоматический дайджест с итогами.

**Архитектура (5 Zap-ов):**
```
Zap 1: ProductHunt (New Comment on Post) → Slack (уведомление с текстом комментария)
Zap 2: ProductHunt (New Vote on Post) → Google Sheets (append: voter, timestamp)
Zap 3: Filter (upvote_count > 100) → Gmail (email команде: "Мы в топ-5!")
Zap 4: ProductHunt (New Comment) → Telegram Bot (уведомление основателю)
Zap 5: Schedule (23:55 в день запуска) → Digest by Zapier → Email (итоговый отчёт)
```

**Инструменты:** ProductHunt API (через Zapier native), Slack, Google Sheets, Gmail, Telegram, Digest by Zapier
**Что автоматизирует:** Мониторинг и реакцию в день лонча на ProductHunt

---

### 3.2 Yotpo Reviews Widget Auto-Embed on Shopify (Yotpo + Zapier)

**Платформа:** Zapier
**Источник:** https://support.yotpo.com/docs/zapier-integration-overview
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Серия готовых Zap-шаблонов Yotpo: новый отзыв в Yotpo → задача в Trello для модерации, отзыв одобрен → публикация в Twitter/X, негативный отзыв (< 3 звезды) → создание тикета в Freshdesk, новый отзыв с фото → уведомление в Slack #social-proof.

**Популярные Zap Templates:**
- New Yotpo Review → Create Trello Card (для review moderation queue)
- Yotpo Review Approved → Post to Twitter/X (авто-шэр позитивного отзыва)
- New Yotpo Review (stars < 3) → Create Freshdesk Ticket
- New Yotpo Review with Photo → Slack Notification (#social-proof)

**Инструменты:** Yotpo, Trello, Twitter/X, Freshdesk, Slack
**Что автоматизирует:** Маршрутизацию Yotpo-отзывов по разным системам в зависимости от типа

---

### 3.3 Yelp Review Webhook → Slack (Zapier — Yelp Fusion limited)

**Платформа:** Zapier
**Источник:** https://www.yelp.com/developers/documentation/v3 (Yelp Fusion API — ограниченный доступ)
**Сложность:** Начальная
**Время настройки:** 30-60 минут

> **Примечание по API:** Yelp Fusion API не предоставляет webhook для новых отзывов. Workaround: polling через Schedule Trigger каждые 4 часа + хранение last_review_id в Zapier Storage. Yelp не предоставляет полный текст отзывов через публичный API (только snippet).

**Описание:**
Polling Yelp Fusion API каждые 4 часа на наличие новых отзывов о бизнесе. При обнаружении нового отзыва — отправка уведомления в Slack с рейтингом, snipppet и ссылкой. Новые отзывы с рейтингом < 3 → отдельный алерт в #support.

**Архитектура:**
```
Schedule by Zapier (каждые 4 часа)
    → Yelp Fusion API (GET /businesses/{id}/reviews)
    → Filter + Storage by Zapier (только новые, кроме уже обработанных)
    → Router:
    │   ├── rating >= 4 → Slack #reviews (нейтральный шэр)
    │   └── rating < 3 → Slack #support (urgent alert)
    → Storage by Zapier (обновление last_review_id)
```

**Инструменты:** Yelp Fusion API, Zapier Schedule, Zapier Storage, Slack
**Что автоматизирует:** Мониторинг Yelp-отзывов (с учётом ограничений API)

---

### 3.4 G2 Review Reward Program: G2 Gems + Reward Gateway (Zapier)

**Платформа:** Zapier
**Источник:** https://sell.g2.com/g2-gems (G2 Gems program) + https://www.rewardgateway.com/integrations
**Сложность:** Средняя
**Время настройки:** 1.5-2.5 часа

**Описание:**
При появлении нового одобренного отзыва на G2 для вашего продукта — Zapier автоматически проверяет, является ли автор сотрудником клиента (по email domain в HubSpot), и если да — отправляет ему вознаграждение через Reward Gateway (или Amazon Gift Cards через Tremendous), а также пинг менеджеру по работе с клиентами.

**Архитектура:**
```
G2 Webhook (new review approved — via G2 Gems program webhook)
    → Filter (rating >= 4)
    → HubSpot (поиск контакта по email автора отзыва)
    → Filter (контакт найден AND is_customer = true)
    → Tremendous / Reward Gateway API (отправка gift card на $10-25)
    → HubSpot (update contact: g2_review_rewarded = true)
    → Slack #customer-success (уведомление CSM)
```

**Инструменты:** G2 Gems Webhook, HubSpot, Tremendous / Reward Gateway, Slack
**Что автоматизирует:** Автоматическое вознаграждение клиентов за G2-отзывы

---

## Section 4 — Platform-native (Yotpo / Trustpilot / GBP / Reputation.com / Birdeye)

### 4.1 Yotpo Reviews Widget Auto-Embed on Shopify (Native Config)

**Платформа:** Yotpo (native)
**Источник:** https://support.yotpo.com/docs/installing-yotpo-on-shopify
**Сложность:** Начальная
**Время настройки:** 15-30 минут

**Описание:**
Нативная установка Yotpo на Shopify через официальное приложение. После установки виджет автоматически встраивается на product pages и cart page. Автоматические review request emails настраиваются в дашборде Yotpo: задержка после fulfillment, шаблон письма, языковая локализация.

**Настройка (ключевые шаги):**
1. Shopify App Store → Install Yotpo: Product Reviews & UGC
2. Yotpo Dashboard → Mail After Purchase → Enable → задержка (рекомендуется 14 дней)
3. Email Builder → настройка шаблона (drag & drop)
4. Widget Customization → цвета, шрифты, layout под тему магазина
5. Auto-publish rules → "публиковать отзывы 4+ звезды автоматически" (или всё с модерацией)
6. Q&A widget → enable on product pages

**Ключевые настройки:**
- `send_after_fulfillment_days: 14` (оптимально для большинства категорий)
- `auto_publish_min_rating: 4`
- `photo_reviews_enabled: true`
- `widget_placement: below_description + star_rating_summary`

**Инструменты:** Yotpo (Shopify App), Shopify
**Что автоматизирует:** Сбор отзывов и их отображение без кастомного кода

---

### 4.2 Trustpilot Business: Auto-Reply Rules + Review Monitoring (Native)

**Платформа:** Trustpilot Business (native)
**Источник:** https://support.trustpilot.com/hc/en-us/articles/214721678
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Trustpilot Business имеет нативные инструменты: автоматические email-уведомления при новом отзыве, настраиваемые шаблоны ответов, пакетная отправка Review Invitations через CSV. Для мультилокационного бизнеса — фильтрация по бизнес-юниту.

**Нативные настройки:**
1. Account Settings → Notifications → "Email me when I receive a review" → enabled
2. Reviews → Templates — создание шаблонов ответов для типовых ситуаций (positive / issue / shipping)
3. Automated Invitations → Business Service Links (AFS) → подключение к платформе заказов
4. Flagging Rules → auto-flag отзывы с упоминанием имён сотрудников
5. Multi-business → invite rules per business unit

**Ключевые параметры AFS (Automated Feedback Service):**
```
POST /v1/private/business-units/{businessUnitId}/invitations
{
  "consumerName": "Иван Иванов",
  "consumerEmail": "customer@email.com",
  "referenceId": "ORDER-12345",
  "locale": "ru-RU",
  "preferredSendTime": "2026-04-21T09:00:00Z"
}
```

**Инструменты:** Trustpilot Business Panel, Trustpilot AFS API
**Что автоматизирует:** Сбор отзывов и управление репутацией через нативные инструменты платформы

---

### 4.3 Google Business Profile: Review Reply via GBP API (Python + Native)

**Платформа:** Google Business Profile API (native + Python)
**Источник:** https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
GBP API позволяет получать новые отзывы и публиковать ответы программно. Паттерн: polling каждые 30 минут → новые отзывы → шаблонный ответ (positive) или эскалация (negative). Для positive отзывов — автоматический "Спасибо!" ответ из ротируемого пула шаблонов.

**Основной вызов API:**
```python
# GET новых отзывов
GET https://mybusiness.googleapis.com/v4/accounts/{accountId}/locations/{locationId}/reviews
?pageSize=50&orderBy=updateTime+desc

# POST ответа на отзыв
POST https://mybusiness.googleapis.com/v4/accounts/{}/locations/{}/reviews/{}/reply
{
  "comment": "Спасибо за ваш отзыв! Рады, что вы довольны..."
}
```

**Пул шаблонных ответов (позитивные):**
- "Спасибо за тёплый отзыв, {name}! Рады видеть вас снова."
- "Благодарим за доверие! Ваш отзыв очень важен для нас."
- "Отличная обратная связь! Передадим команде. Ждём вас ещё!"

**Инструменты:** Google Business Profile API v4, Python, OAuth 2.0
**Что автоматизирует:** Автоматические ответы на отзывы GBP без ручного мониторинга

---

### 4.4 Birdeye Multi-Location Review Aggregation (Native)

**Платформа:** Birdeye (native)
**Источник:** https://birdeye.com/features/review-management/
**Сложность:** Начальная
**Время настройки:** 1-2 часа (конфигурация аккаунта)

**Описание:**
Birdeye нативно агрегирует отзывы с 200+ источников (Google, Facebook, Yelp, Healthgrades, TripAdvisor и др.) в единый дашборд. Нативные функции: автоматические SMS/email review requests, templated responses, конкурентный бенчмарк, automated reporting.

**Нативные автоматизации:**
1. **Review Requests:** подключение POS/PMS системы → автоматический SMS/email после визита
2. **Response Automations:** настройка auto-reply rules (positive → thank you template, negative → escalate)
3. **Location Rollup:** единый дашборд по всем локациям с drill-down
4. **Reporting:** еженедельный email-отчёт по всем платформам
5. **Integrations:** нативный коннектор с Salesforce, HubSpot, ServiceTitan

**Конфигурация response rules:**
```
Rule 1: rating = 5 → auto-reply "Thank you template A" (ротация 5 вариантов)
Rule 2: rating = 4 → auto-reply "Thank you template B"
Rule 3: rating ≤ 3 → assign_to: {support_manager} + Slack notification
Rule 4: contains_keyword ["refund", "broken", "worst"] → priority_escalate
```

**Инструменты:** Birdeye platform, POS/PMS integration, Salesforce/HubSpot native connector
**Что автоматизирует:** Централизованный мониторинг + ответы по всем локациям

---

### 4.5 Podium SMS Review Request Flow (Native)

**Платформа:** Podium (native)
**Источник:** https://www.podium.com/features/reviews/
**Сложность:** Начальная
**Время настройки:** 30-60 минут

**Описание:**
Podium специализируется на SMS-запросах отзывов для локального бизнеса. После визита клиента (или покупки) — автоматический SMS с персонализированным текстом и прямой ссылкой на Google / Facebook. Конверсия в отзыв через SMS значительно выше email (34% vs 7%).

**Нативные настройки:**
1. Podium Dashboard → Reviews → Automations → Enable
2. Trigger: интеграция с POS (Square, Toast, Mindbody) или ручной import CSV
3. SMS Template: "Привет {name}! Спасибо за визит в {business_name}. Оставьте отзыв: {link}"
4. Timing: через 1 час после `transaction_complete`
5. Opt-out: автоматическое соблюдение TCPA/GDPR

**SMS Conversion Benchmark:**
- Email review request: ~7% conversion
- SMS review request: ~34% conversion (по данным Podium)
- Средний прирост отзывов за первый месяц: +68%

**Инструменты:** Podium, POS системы (Square, Toast, Mindbody)
**Что автоматизирует:** Высококонверсионный SMS-запрос отзывов для local business

---

### 4.6 Judge.me Review Request + Photo Upload Flow (Shopify Config)

**Платформа:** Judge.me (native Shopify)
**Источник:** https://judge.me/features / https://judge.me/blog/how-to-set-up-automated-review-requests
**Сложность:** Начальная
**Время настройки:** 20-40 минут

**Описание:**
Judge.me — бесплатная (или $15/мес для Pro) альтернатива Yotpo для Shopify. Нативная автоматизация: email review request после fulfillment с поддержкой фото/видео от клиентов. Поддержка Reviewer Loyalty программ и автоматическая синхронизация отзывов в Google Shopping через structured data.

**Ключевые настройки:**
```yaml
review_request:
  trigger: order_fulfilled
  delay_days: 14
  reminder:
    enabled: true
    delay_days: 7  # напоминание через неделю
  
email_template:
  subject: "Как вам {product_name}? Поделитесь мнением!"
  include_photo_request: true
  include_product_image: true
  language: "ru"

auto_publish:
  min_rating: 4
  with_photos: always  # всегда публиковать фото-отзывы

google_rich_snippets:
  enabled: true  # auto-inject JSON-LD schema на страницы продуктов
```

**Инструменты:** Judge.me Shopify App, Shopify
**Что автоматизирует:** Полный цикл запроса, сбора и отображения отзывов с фото

---

## Section 5 — Case-study Pipelines (Testimonial.to / SenjaIO / Vocal Video / Notion)

### 5.1 Testimonial.to Widget for Website (Embed Config)

**Платформа:** Testimonial.to (native)
**Источник:** https://testimonial.to/docs/widget
**Сложность:** Начальная
**Время настройки:** 15-30 минут

**Описание:**
Testimonial.to — SaaS для сбора видео и текстовых отзывов через кастомную форму. Нативный виджет встраивается на сайт одной строкой кода. Импорт существующих отзывов из Trustpilot, G2, Capterra, Twitter/X через native integrations.

**Embed Configuration:**
```html
<!-- Wall of Love widget -->
<div class="testimonial-to-embed" 
     data-url="https://embed.testimonial.to/w/{space-id}"
     data-theme="light"
     data-card-theme="dark"
     data-font-color="#2D2D2D"
     data-bg-color="#FFFFFF"
     data-stars="4,5"
     data-review-type="all">
</div>
<script src="https://testimonial.to/js/embed.min.js" async></script>
```

**Автоматизации через Testimonial.to API:**
- Webhook при новом отзыве → n8n / Zapier для маршрутизации
- Auto-approve правила: rating >= 4 → немедленная публикация
- Import из Google Reviews, Trustpilot, G2 через native connectors

**Инструменты:** Testimonial.to, HTML (любой CMS/сайт)
**Что автоматизирует:** Отображение и обновление "Wall of Love" виджета в реальном времени

---

### 5.2 SenjaIO: Multi-Source Testimonial Aggregation + Auto-Import (Native)

**Платформа:** SenjaIO (native)
**Источник:** https://senja.io/docs/api / https://senja.io/integrations
**Сложность:** Начальная / Средняя
**Время настройки:** 30-60 минут

**Описание:**
SenjaIO агрегирует отзывы из Google, Trustpilot, G2, Capterra, Twitter/X, LinkedIn, ProductHunt в единую коллекцию. Виджеты: wall, carousel, single card, popup. Автоматический import через нативные интеграции с расписанием синхронизации.

**Нативные автоматизации:**
1. **Auto-Import:** подключение источников → синхронизация каждые 24 часа
2. **Filtering:** показывать только рейтинг ≥ 4, содержащие определённые ключевые слова
3. **Widget персонализация:** фильтрация по теме/продукту/роли пользователя
4. **Zapier Integration:** `New Testimonial in SenjaIO` → любой Zap
5. **Forms:** кастомный URL для сбора новых отзывов (embed или share link)

**API пример (добавление из внешнего источника):**
```python
POST https://senja.io/api/v1/forms/{form_id}/testimonials
Authorization: Bearer {api_key}
{
  "content": "Текст отзыва...",
  "rating": 5,
  "author_name": "Иван Иванов",
  "author_company": "ООО Ромашка",
  "source": "trustpilot",
  "source_url": "https://trustpilot.com/..."
}
```

**Инструменты:** SenjaIO, Zapier/n8n (через API), Google/Trustpilot/G2 connectors
**Что автоматизирует:** Централизованный сбор и отображение отзывов из всех источников

---

### 5.3 Bazaarvoice Syndication: Reviews → Partner Retailers (Enterprise Workflow)

**Платформа:** Bazaarvoice (enterprise native)
**Источник:** https://bazaarvoice.com/products/syndication/
**Сложность:** Продвинутая (enterprise)
**Время настройки:** Недели (enterprise onboarding)

**Описание:**
Bazaarvoice Syndication позволяет брендам автоматически распространять собранные отзывы на сайты партнёров-ретейлеров (Walmart, Target, Best Buy, Sephora и тысячи других). Workflow: бренд собирает отзывы на своём сайте → Bazaarvoice syndication engine → автоматическая передача на все подключённые ретейлеры.

**Архитектура (enterprise):**
```
Brand Website (Bazaarvoice collector installed)
    → New Review (auto-moderation: language, fraud, spam filters)
    → Bazaarvoice Syndication Network
    → Retailer 1 (Walmart) — reviews appear on product page
    → Retailer 2 (Target) — same reviews, localized if needed
    → Retailer N (...)
    → Analytics Dashboard (syndication coverage: % retailers with reviews)
```

**Ключевые параметры:**
- Content Coverage: сколько % SKU имеют минимум 1 синдицированный отзыв
- Freshness Score: дата последнего синдицированного отзыва
- Retailer Acceptance Rate: % отзывов, принятых каждым ретейлером

**Инструменты:** Bazaarvoice platform, Retailer network (1000+ partners), Brand website
**Что автоматизирует:** Автоматическое распространение UGC по всей розничной сети

---

## 🇷🇺 Playbooks (Яндекс.Карты, 2ГИС, Flamp, Flocktory, Yoоba)

### RU-1: Яндекс.Карты Review Poll + Auto-Reply (Python + Яндекс.Бизнес API)

**Платформа:** Python + Яндекс.Бизнес API
**Источник:** https://yandex.ru/dev/yandex-maps-reviews/ / https://business.yandex.ru/
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Скрипт на Python опрашивает Яндекс.Бизнес API каждые 30 минут на наличие новых отзывов. Позитивные отзывы (4-5 звёзд) → автоматический "Спасибо!" ответ из ротируемого пула. Негативные (1-2 звезды) → Telegram-уведомление менеджеру + CRM-тикет.

**Основные вызовы API:**
```python
import requests

BASE = "https://api.partner.market.yandex.ru"
headers = {"Authorization": f"Bearer {YANDEX_BUSINESS_TOKEN}"}

# Получение новых отзывов
resp = requests.get(
    f"{BASE}/v2/businesses/{business_id}/goods-feedback",
    params={"pageSize": 20, "pageToken": last_token},
    headers=headers
)

# Ответ на отзыв
requests.post(
    f"{BASE}/v2/businesses/{business_id}/goods-feedback/comments",
    json={"feedbackId": review_id, "comment": "Спасибо за отзыв!"},
    headers=headers
)
```

**Полный поток:**
```
cron (каждые 30 мин)
    → Яндекс.Бизнес API (GET /goods-feedback, фильтр: только новые)
    → FOR each review:
    │   ├── rating >= 4 → random.choice(POSITIVE_TEMPLATES) → POST reply
    │   └── rating <= 2 → Telegram Bot API (send alert) + AmoCRM create task
    → state.json (обновление last_processed_timestamp)
```

**Шаблоны ответов (позитивные):**
```python
POSITIVE_TEMPLATES = [
    "Спасибо за ваш отзыв, {name}! Рады, что вы остались довольны. Ждём вас снова!",
    "Благодарим за тёплые слова! Ваше мнение очень важно для нас.",
    "Спасибо! Передадим команде — они будут рады. До встречи!",
    "Очень приятно получать такие отзывы! Спасибо, {name}.",
    "Ваш отзыв — лучшая мотивация для нашей команды. Спасибо!"
]
```

**Инструменты:** Python 3.11+, Яндекс.Бизнес API, Telegram Bot API, AmoCRM API
**Что автоматизирует:** Мониторинг и автоответы на Яндекс.Картах с эскалацией негатива

---

### RU-2: 2ГИС Reviews → Slack Digest (Python)

**Платформа:** Python
**Источник:** https://docs.2gis.com/ru/api/partners/reviews (Partner API — B2B)
**Сложность:** Средняя
**Время настройки:** 2-3 часа

> **Примечание:** 2ГИС Partner API для работы с отзывами доступен только для верифицированных партнёров и франчайзи через программу 2ГИС Бизнес. Public API v3 (`catalog.onlinereview.list`) ограничен.

**Описание:**
Ежедневный дайджест новых отзывов из 2ГИС в Slack. Поддержка нескольких точек (мультилокация). Автоответ через Partner API на позитивные отзывы.

**Архитектура:**
```python
# scheduler: каждый день в 9:00

import requests
from slack_sdk import WebClient

GIS_API = "https://api.2gis.com/catalog/onlinereview/list"
params = {
    "object_id": BRANCH_ID,
    "api_key": GIS_KEY,
    "fields": "items.user,items.rating,items.text,items.date_created",
    "sort": "date_created",
    "page_size": 50
}

reviews = requests.get(GIS_API, params=params).json()["result"]["items"]
new_reviews = [r for r in reviews if r["date_created"] > last_check_ts]

# Формирование Slack блоков
blocks = format_slack_digest(new_reviews)
slack_client.chat_postMessage(channel="#reviews-digest", blocks=blocks)

# Ответ на позитивные (через Partner API)
for r in new_reviews:
    if r["rating"] >= 4:
        post_reply(r["id"], choose_template(r["user"]["name"]))
```

**Slack Digest формат:**
```
📊 2ГИС Дайджест — 18 апреля 2026
━━━━━━━━━━━━━━━━━━━━━━
Новых отзывов: 7 | Средний рейтинг: 4.3 ★
🟢 Позитивных (4-5★): 5 | 🔴 Негативных (1-2★): 1

★★★★★ Иван И. — "Отличный сервис, всё быстро!"
★★☆☆☆ Мария П. — "Долго ждали, персонал груб..." [⚠️ ЭСКАЛИРОВАНО]
```

**Инструменты:** Python, 2ГИС Partner API / Catalog API, Slack SDK, APScheduler
**Что автоматизирует:** Ежедневный мониторинг 2ГИС-отзывов с Slack-дайджестом и автоответами

---

### RU-3: Flamp Reviews → CRM Ticket for Negative (Python)

**Платформа:** Python + Flamp API
**Источник:** https://flamp.ru/api (бизнес-кабинет Flamp)
**Сложность:** Средняя
**Время настройки:** 2-3 часа

> **Примечание:** Flamp (дочерняя компания 2ГИС) предоставляет API для бизнес-аккаунтов. Polling через Flamp Business API — основной метод, webhooks не поддерживаются.

**Описание:**
Скрипт мониторит новые отзывы на Flamp. При обнаружении негативного отзыва (рейтинг ≤ 2) — создаёт тикет в CRM (bitrix24 или AmoCRM) с текстом отзыва и ссылкой, назначает ответственного. Позитивные → ответ из шаблона + логирование.

**Код (ключевой фрагмент):**
```python
import requests, json
from datetime import datetime, timedelta

FLAMP_API = "https://api.flamp.ru/v1"

def get_new_reviews(company_id: str, since: datetime) -> list:
    resp = requests.get(
        f"{FLAMP_API}/companies/{company_id}/reviews",
        params={"access_token": FLAMP_TOKEN, "limit": 50, "order": "date_created"},
        headers={"Accept": "application/json"}
    )
    return [r for r in resp.json()["data"] 
            if datetime.fromisoformat(r["date_created"]) > since]

def create_bitrix_task(review: dict):
    requests.post(BITRIX_WEBHOOK + "tasks.task.add", json={
        "fields": {
            "TITLE": f"Негативный отзыв Flamp — {review['rating']}★",
            "DESCRIPTION": f"Текст: {review['text']}\nСсылка: {review['url']}",
            "RESPONSIBLE_ID": SUPPORT_MANAGER_ID,
            "PRIORITY": "2",  # high
            "DEADLINE": (datetime.now() + timedelta(hours=4)).isoformat()
        }
    })
```

**Инструменты:** Python, Flamp Business API, Bitrix24 / AmoCRM, Telegram Bot (опционально)
**Что автоматизирует:** Создание задач в CRM при негативных отзывах на Flamp

---

### RU-4: Flocktory Social Proof Widget Activation After Purchase (Config)

**Платформа:** Flocktory (native)
**Источник:** https://flocktory.com / https://flocktory.com/docs/widgets/social-proof
**Сложность:** Начальная
**Время настройки:** 1-2 часа (интеграция + настройка)

**Описание:**
Flocktory — российская платформа для post-purchase маркетинга и социального доказательства. Виджет Social Proof активируется после покупки и показывает посетителям реальные данные: "X человек купили за последние 24 часа", "Этот товар понравился Y пользователям". Интеграция через JS-тег или встроенные Shopify/1С-Битрикс коннекторы.

**Установка JavaScript тега:**
```html
<!-- Flocktory base tag (на все страницы) -->
<script>
  window["flocktory-client-id"] = "YOUR_CLIENT_ID";
  window["flocktory-data"] = {};
</script>
<script src="https://api.flocktory.com/client/js" async></script>

<!-- Post-purchase event (на страницу "Спасибо за покупку") -->
<script>
  window["flocktory-data"] = {
    action: "purchase",
    customer: {
      name: "{{ customer.name }}",
      email: "{{ customer.email }}"
    },
    order: {
      id: "{{ order.id }}",
      price: {{ order.total }},
      items: [{{ items_json }}]
    }
  };
</script>
```

**Нативные автоматизации Flocktory:**
1. **Social Proof Widget:** автоотображение счётчиков активности в реальном времени
2. **Post-purchase Email:** автоматический email с предложением оставить отзыв
3. **Loyalty Trigger:** при 5★ отзыве → автоматическое приглашение в программу лояльности
4. **A/B виджета:** нативный split-тест вариантов социального доказательства

**Инструменты:** Flocktory (JS SDK), 1С-Битрикс / Shopify / Tilda интеграции
**Что автоматизирует:** Автоматическое отображение социального доказательства на основе данных покупок

---

### RU-5: Яндекс.Карты → Автоматический "Спасибо!" + Приглашение в Программу Лояльности (Python + HubSpot)

**Платформа:** Python + Яндекс.Бизнес API + HubSpot
**Источник:** Кастомный workflow
**Сложность:** Средняя
**Время настройки:** 3-4 часа

**Описание:**
Расширение playbook RU-1: если клиент оставил 5★ на Яндекс.Картах и его email найден в HubSpot (по имени + телефону) — автоматически отправляется приглашение в программу лояльности через HubSpot email workflow. Создаётся свойство `yandex_5star_reviewer = true`.

**Архитектура:**
```
Python cron (каждые 30 мин)
    → Яндекс.Бизнес API (новые отзывы)
    → FOR each review:
    │   ├── rating < 4 → (стандартный RU-1 flow: алерт + тикет)
    │   └── rating = 5 →
    │       → попытка поиска клиента (по имени) в HubSpot
    │       ├── найден → HubSpot Update Contact (yandex_5star_reviewer = true)
    │       │            → HubSpot Workflow (trigger enrollment → loyalty invite email)
    │       └── не найден → Google Sheets (лог для ручной обработки)
    → Яндекс.Бизнес API (POST auto-reply "Спасибо!")
```

**HubSpot Workflow конфигурация:**
```
Enrollment Trigger: yandex_5star_reviewer = true (AND loyalty_member = false)
Step 1: Wait 1 час
Step 2: Send Email "Вы заслужили привилегии! Присоединяйтесь к клубу..."
Step 3: Update Contact: loyalty_invite_sent = true
Step 4: Wait 7 дней
Step 5: If not enrolled → Send Reminder Email
```

**Инструменты:** Python, Яндекс.Бизнес API, HubSpot API, Google Sheets
**Что автоматизирует:** Конвертацию лояльных клиентов (5★ отзыв) в участников программы лояльности

---

### RU-6: Отзыв в Яндекс.Картах → Автоматический Ответ + 2ГИС Кросс-Публикация мониторинга (Python Dashboard)

**Платформа:** Python + Streamlit Dashboard
**Источник:** Кастомный multi-source aggregator
**Сложность:** Средняя / Продвинутая
**Время настройки:** 4-6 часов

**Описание:**
Единый Python-дашборд на Streamlit для мониторинга репутации на российских платформах: Яндекс.Карты, 2ГИС, Flamp, Zoon, Otzovik. Агрегирует данные каждые 15 минут, считает KPI (средний рейтинг, динамика, доля ответов), визуализирует тренды.

**Архитектура:**
```python
# aggregator.py — запускается каждые 15 мин через cron
platforms = {
    "yandex_maps": fetch_yandex_reviews,
    "2gis": fetch_2gis_reviews,
    "flamp": fetch_flamp_reviews,
}

all_reviews = []
for name, fetcher in platforms.items():
    reviews = fetcher(since=last_run)
    all_reviews.extend([{**r, "platform": name} for r in reviews])

# Сохранение в SQLite
db.executemany("INSERT OR IGNORE INTO reviews VALUES (?,?,?,?,?,?)", all_reviews)

# KPI расчёт
avg_rating = db.execute("SELECT AVG(rating) FROM reviews WHERE date > ?", [week_ago]).fetchone()[0]
response_rate = db.execute("SELECT COUNT(*) FROM reviews WHERE replied = 1") / total
```

**Инструменты:** Python, SQLite, Streamlit, APScheduler, Яндекс.Бизнес API, 2ГИС API, Flamp API
**Что автоматизирует:** Единый мониторинг репутации на всех российских платформах

---

## 🌍 Playbooks (Global)

### GL-1: NPS Survey → Auto-Follow-Up → Promoter Review Capture (Delighted + n8n + G2)

**Платформа:** n8n + Delighted
**Источник:** https://delighted.com/integrations/zapier / https://app.delighted.com/docs/api
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Полная автоматизация NPS-воронки: сразу после заполнения опроса Delighted → n8n обрабатывает ответ → Promoters (9-10) получают персонализированный email с просьбой оставить отзыв на G2/Trustpilot. Passives (7-8) → nurture email с ресурсами. Detractors (0-6) → немедленный звонок от CS.

**Архитектура:**
```
Delighted Webhook (survey_response submitted)
    → n8n Webhook Node
    → Switch Node (score):
    │   ├── 9-10 (Promoter):
    │   │   → HubSpot (update: nps_score, nps_category = promoter)
    │   │   → Claude claude-haiku-4-5 (персонализация letter)
    │   │   → Gmail (письмо с G2 + Trustpilot review links)
    │   ├── 7-8 (Passive):
    │   │   → HubSpot (update: nps_category = passive)
    │   │   → HubSpot Sequence (enroll in passive nurture: 3 emails)
    │   └── 0-6 (Detractor):
    │       → HubSpot (Create Task: priority = urgent для CSM)
    │       → Slack #cs-alerts (immediate ping)
    │       → Calendly (auto-send "Let's talk" booking link)
```

**Инструменты:** Delighted, n8n, Claude claude-haiku-4-5, HubSpot, Gmail, Slack
**Что автоматизирует:** Трёхпутевую NPS-воронку с немедленными действиями по каждому сегменту

---

### GL-2: Review Schema Markup Auto-Update (JSON-LD Generator)

**Платформа:** Python + CMS (WordPress/Webflow)
**Источник:** https://schema.org/Review / https://developers.google.com/search/docs/appearance/structured-data/review-snippet
**Сложность:** Средняя
**Время настройки:** 2-4 часа

**Описание:**
Python-скрипт ежедневно собирает актуальные данные об агрегированном рейтинге (из Yotpo, Google, Trustpilot) и автоматически обновляет JSON-LD schema markup на страницах продуктов в WordPress через REST API. Это улучшает CTR в Google Search через звёздочки в сниппетах.

**JSON-LD шаблон (auto-generated):**
```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "{{ product_name }}",
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "{{ avg_rating }}",
    "reviewCount": "{{ review_count }}",
    "bestRating": "5",
    "worstRating": "1"
  },
  "review": [
    {
      "@type": "Review",
      "author": {"@type": "Person", "name": "{{ reviewer_name }}"},
      "reviewRating": {"@type": "Rating", "ratingValue": "{{ rating }}"},
      "reviewBody": "{{ review_text }}"
    }
  ]
}
```

**Python генератор:**
```python
def generate_schema(product_id: str) -> dict:
    rating_data = fetch_aggregate_rating(product_id)  # Yotpo API
    top_reviews = fetch_top_reviews(product_id, limit=3)
    
    schema = {
        "@context": "https://schema.org",
        "@type": "Product",
        "name": rating_data["product_name"],
        "aggregateRating": {
            "@type": "AggregateRating",
            "ratingValue": str(round(rating_data["avg_rating"], 1)),
            "reviewCount": str(rating_data["total_reviews"])
        },
        "review": [format_review(r) for r in top_reviews]
    }
    
    # Update WordPress via REST API
    wp_client.update_post_meta(
        post_id=get_wp_post_id(product_id),
        meta_key="_yoast_wpseo_schema_custom",
        meta_value=json.dumps(schema)
    )
```

**Инструменты:** Python, Yotpo API, WordPress REST API / Webflow CMS API
**Что автоматизирует:** Ежедневное обновление structured data для SEO без ручного редактирования

---

### GL-3: Клуб Лояльных Клиентов: 5★ → Приглашение в Программу (HubSpot + Yotpo Loyalty)

**Платформа:** HubSpot + Yotpo Loyalty (native integration)
**Источник:** https://support.yotpo.com/docs/hubspot-integration / https://www.yotpo.com/loyalty/
**Сложность:** Средняя
**Время настройки:** 2-3 часа

**Описание:**
Нативная интеграция HubSpot + Yotpo Loyalty: когда клиент оставляет отзыв 5★ в Yotpo → автоматически начисляются Loyalty Points → HubSpot обновляет сегмент клиента → запускается email Workflow с приглашением в VIP-клуб с эксклюзивными преимуществами.

**HubSpot Workflow:**
```
Trigger: Yotpo → HubSpot sync event (yotpo_review_rating = 5)

Step 1: Update Contact Property
  - loyalty_tier = "VIP Candidate"
  - five_star_reviews_count = five_star_reviews_count + 1

Step 2: IF five_star_reviews_count >= 2
  → Enroll in "VIP Club Invitation" email sequence (3 emails)
  → Step 2a: Email "Вы среди наших лучших клиентов!"
  → Wait 3 days
  → Step 2b: Email "Ваши эксклюзивные привилегии ждут"
  → Wait 7 days
  → Step 2c: Email "Последний шанс активировать VIP-статус"
```

**Yotpo Loyalty Points конфигурация:**
```yaml
actions:
  - event: write_review
    points: 100
  - event: write_review_with_photo
    points: 200
  - event: five_star_review
    bonus_points: 150
```

**Инструменты:** HubSpot, Yotpo Reviews + Loyalty, Email
**Что автоматизирует:** Конвертацию авторов 5★ отзывов в участников программы лояльности

---

### GL-4: Podium + Birdeye Hybrid: SMS Request → Aggregate → Power BI (Native + Python)

**Платформа:** Podium (SMS) + Birdeye (aggregation) + Python (BI sync)
**Источник:** Кастомный enterprise workflow
**Сложность:** Продвинутая
**Время настройки:** 5-8 часов

**Описание:**
Enterprise-паттерн для мультилокационного бизнеса: Podium запрашивает отзывы через SMS, Birdeye агрегирует с Google/Facebook/Yelp, Python-скрипт ежедневно синхронизирует в Power BI через REST API для executive dashboard.

**Архитектура:**
```
Podium (SMS Review Request) → Google Reviews, Facebook Reviews
Birdeye Aggregator ← Google + Facebook + Yelp + Healthgrades + Zocdoc
    ↓
Birdeye API (GET /reviews?since=yesterday)
    → Python ETL (нормализация: location, platform, rating, date, sentiment)
    → Google BigQuery (append)
    → Power BI DirectQuery (live dashboard с drill-down по локации/платформе/времени)
```

**Python ETL фрагмент:**
```python
from birdeye import BirdeyeClient
from google.cloud import bigquery

client = BirdeyeClient(api_key=BIRDEYE_KEY)
reviews = client.get_reviews(business_id=BID, since=yesterday())

rows = [{
    "date": r["date"],
    "location_id": r["location"]["id"],
    "platform": r["platform"],
    "rating": r["rating"],
    "sentiment": analyze_sentiment(r["text"])  # claude-haiku-4-5
} for r in reviews]

bq_client.insert_rows_json("project.dataset.reviews", rows)
```

**Инструменты:** Podium, Birdeye API, Python, Google BigQuery, Power BI
**Что автоматизирует:** End-to-end enterprise репутационный дашборд для мультилокационного бизнеса

---

### GL-5: Automated Invitations Flow via Trustpilot AFS + Shopify (B2C)

**Платформа:** Trustpilot AFS + Shopify + n8n
**Источник:** https://support.trustpilot.com/hc/en-us/articles/115005165887
**Сложность:** Начальная / Средняя
**Время настройки:** 1-2 часа

**Описание:**
Расширенный вариант нативной Trustpilot AFS интеграции через n8n: обработка Shopify webhook → проверка email consent (GDPR) → персонализация invite через Claude claude-haiku-4-5 → отправка через Trustpilot AFS → мониторинг conversion rate в Google Sheets.

**Архитектура:**
```
Shopify Webhook (order/fulfilled)
    → n8n Webhook Node
    → HubSpot / Klaviyo (проверка: marketing_consent = true)
    │   └── consent = false → стоп (GDPR)
    → Wait Node (14 дней)
    → Claude claude-haiku-4-5 (персонализация subject: учёт категории купленного товара)
    → Trustpilot AFS API (POST invitation с кастомным subject)
    → Google Sheets (лог: order_id, customer, invite_sent, invite_opened, review_submitted)
    → Schedule Trigger (еженедельно) → Sheets → отчёт по conversion rate
```

**Инструменты:** Shopify, n8n, Trustpilot AFS API, Claude claude-haiku-4-5, Google Sheets, HubSpot/Klaviyo
**Что автоматизирует:** GDPR-compliant автоматический сбор Trustpilot-отзывов с персонализацией

---

### GL-6: Review Response SLA Monitor: Unanswered Reviews Alert (n8n + GBP + Trustpilot)

**Платформа:** n8n
**Источник:** Кастомный workflow
**Сложность:** Начальная / Средняя
**Время настройки:** 1-2 часа

**Описание:**
Мониторит отзывы без ответа на GBP и Trustpilot. Если отзыв не получил ответа в течение 24 часов (для < 3★) или 72 часов (для остальных) — отправляет Slack-алерт ответственному менеджеру с deep-link на отзыв.

**Архитектура:**
```
Schedule Trigger (каждые 2 часа)
    → GBP API + Trustpilot API (GET reviews without reply, since=72h ago)
    → Filter: для negatives — since=24h; для остальных — since=72h
    → IF (unanswered reviews found)
    │   → Slack (уведомление с таблицей: платформа, рейтинг, текст, ссылка, время ожидания)
    → Google Sheets (лог просроченных ответов для SLA отчётности)
```

**Инструменты:** GBP API, Trustpilot Business API, Slack, Google Sheets
**Что автоматизирует:** Контроль SLA ответов на отзывы без ручного мониторинга

---

## Section 6 — Custom Python

### 6.1 Google Business Profile Review Reply + Rotation Anti-Repetition (Python)

**Платформа:** Python
**Источник:** https://developers.google.com/my-business/reference/rest/v4/accounts.locations.reviews
**Сложность:** Средняя
**Время настройки:** 3-5 часов

**Описание:**
Полный Python-агент для автоответов на Google Business Profile отзывы. Ключевая особенность — anti-repetition система: хранит последние N использованных шаблонов в Redis и никогда не повторяет один шаблон дважды подряд для одной локации. Интеграция OAuth 2.0 через service account.

```python
import redis
import random
from google.oauth2 import service_account
from googleapiclient.discovery import build
from anthropic import Anthropic

# Конфигурация
redis_client = redis.Redis()
anthropic = Anthropic()

POSITIVE_TEMPLATES = [
    "Спасибо за ваш отзыв, {name}! Рады видеть вас снова.",
    "Благодарим за тёплые слова! Ваш визит — наша радость.",
    # ... 10+ вариантов
]

def choose_template(location_id: str, author: str) -> str:
    """Выбирает шаблон, избегая последних 3 использованных."""
    key = f"last_templates:{location_id}"
    used = redis_client.lrange(key, 0, 2)  # последние 3
    available = [t for t in POSITIVE_TEMPLATES if t not in used]
    chosen = random.choice(available).format(name=author.split()[0])
    redis_client.lpush(key, chosen)
    redis_client.ltrim(key, 0, 9)  # хранить только 10 последних
    return chosen

def reply_to_review(service, account_name: str, review_name: str, text: str):
    service.accounts().locations().reviews().updateReply(
        name=review_name,
        body={"comment": text}
    ).execute()

def process_reviews(location_id: str):
    creds = service_account.Credentials.from_service_account_file(
        "gbp-service-account.json",
        scopes=["https://www.googleapis.com/auth/business.manage"]
    )
    service = build("mybusiness", "v4", credentials=creds)
    
    reviews = service.accounts().locations().reviews().list(
        parent=f"accounts/{ACCOUNT_ID}/locations/{location_id}"
    ).execute().get("reviews", [])
    
    for review in reviews:
        if review.get("reviewReply"):
            continue  # уже отвечено
        
        rating = review["starRating"]
        author = review["reviewer"]["displayName"]
        
        if rating in ["FIVE", "FOUR"]:
            reply_text = choose_template(location_id, author)
        elif rating in ["ONE", "TWO"]:
            # Escalate: создать задачу в Notion
            create_notion_task(review)
            continue
        else:  # THREE — нейтральный
            reply_text = generate_neutral_reply(review["comment"])
        
        reply_to_review(service, ACCOUNT_NAME, review["name"], reply_text)
```

**Инструменты:** Python, Google Business Profile API v4, Redis, Anthropic Python SDK
**Что автоматизирует:** Полный цикл автоответов GBP с защитой от повторений

---

### 6.2 Multi-Platform Review Aggregator + Sentiment Timeline (Python + PostgreSQL)

**Платформа:** Python + PostgreSQL
**Источник:** Кастомный ETL pipeline
**Сложность:** Продвинутая
**Время настройки:** 6-10 часов

**Описание:**
Production-grade агрегатор отзывов из 5+ платформ (Google, Trustpilot, G2, Capterra, Яндекс.Карты). Каждый отзыв анализируется claude-haiku-4-5 на тональность и тему. Данные хранятся в PostgreSQL. Streamlit дашборд показывает временные ряды рейтинга и топ-темы недели.

```python
from anthropic import Anthropic
import psycopg2
from dataclasses import dataclass

@dataclass
class Review:
    platform: str
    external_id: str
    rating: int
    text: str
    author: str
    date: str

anthropic = Anthropic()

def analyze_review(review: Review) -> dict:
    """Анализ тональности и темы через Claude Haiku."""
    response = anthropic.messages.create(
        model="claude-haiku-4-5",
        messages=[{
            "role": "user",
            "content": f"""Analyze this review and return JSON:
            Rating: {review.rating}/5
            Text: {review.text}
            
            Return: {{"sentiment": "positive|neutral|negative", 
                      "topics": ["service", "price", "quality", "delivery"],
                      "urgency": "low|medium|high",
                      "key_phrase": "one sentence summary"}}"""
        }]
    )
    return json.loads(response.content[0].text)

def upsert_review(conn, review: Review, analysis: dict):
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO reviews 
            (platform, external_id, rating, text, author, date, 
             sentiment, topics, urgency, key_phrase)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        ON CONFLICT (platform, external_id) DO UPDATE
        SET sentiment = EXCLUDED.sentiment, 
            key_phrase = EXCLUDED.key_phrase
    """, (
        review.platform, review.external_id, review.rating,
        review.text, review.author, review.date,
        analysis["sentiment"], analysis["topics"],
        analysis["urgency"], analysis["key_phrase"]
    ))
    conn.commit()
```

**Инструменты:** Python, Anthropic claude-haiku-4-5, PostgreSQL, Streamlit, APScheduler
**Что автоматизирует:** Полный ETL-пайплайн от сбора отзывов до аналитического дашборда

---

### 6.3 Competitive Review Analysis: Public Data → Claude Theme Extract (ToS-aware Python)

**Платформа:** Python + Claude claude-sonnet-4-6
**Источник:** Кастомный аналитический скрипт
**Сложность:** Продвинутая
**Время настройки:** 4-8 часов

> **ToS-предупреждение:** Используйте только официальные публичные API и данные. G2 Data Export — только enterprise tier. Trustpilot widget JSON — публично доступен, но ToS требует проверки. Никакого scraping через headless browser.

**Описание:**
Собирает данные о конкурентах из официальных публичных источников (G2 Data Export API, Trustpilot public widget endpoint, AppSumo public reviews). Батчами передаёт Claude claude-sonnet-4-6 для извлечения тематических кластеров. Результат — сравнительная таблица "Strengths & Weaknesses" по каждому конкуренту.

```python
from anthropic import Anthropic
import json

anthropic = Anthropic()

def extract_themes(reviews: list[str], competitor: str) -> dict:
    """Извлечение тематических кластеров из отзывов конкурента."""
    batch_text = "\n---\n".join(reviews[:50])  # батч по 50
    
    response = anthropic.messages.create(
        model="claude-sonnet-4-6",
        messages=[{
            "role": "user",
            "content": f"""Analyze these {len(reviews)} customer reviews for {competitor}.
            Extract the top 5 themes customers LOVE and top 5 themes they DISLIKE.
            
            Reviews:
            {batch_text}
            
            Return JSON:
            {{
              "strengths": [
                {{"theme": "string", "frequency": "high|medium|low", "example_quote": "string"}}
              ],
              "weaknesses": [
                {{"theme": "string", "frequency": "high|medium|low", "example_quote": "string"}}
              ],
              "overall_sentiment": "positive|mixed|negative",
              "avg_rating_perception": "above_average|average|below_average"
            }}"""
        }]
    )
    return json.loads(response.content[0].text)

# Пример запуска
competitors = {
    "CompetitorA": fetch_g2_reviews("competitor-a-slug"),   # G2 Data Export API
    "CompetitorB": fetch_trustpilot_reviews("competitorb.com"),  # Trustpilot public widget
}

results = {}
for name, reviews in competitors.items():
    results[name] = extract_themes(reviews, name)
    
# Экспорт в Notion comparison table
notion_client.create_comparison_table(results)
```

**Инструменты:** Python, Anthropic Claude claude-sonnet-4-6, G2 Data Export API, Notion API
**Что автоматизирует:** Конкурентный анализ тематики отзывов с AI-кластеризацией
**ToS-риск:** СРЕДНИЙ — использовать только официальные API, не scraper'ы

---

## Общая Таблица Сравнения

| # | Название | Платформа | Тип | Сложность | AI | RU | ToS-риск |
|---|----------|-----------|-----|-----------|----|----|----------|
| 1 | Case Study HubSpot → Claude → Notion | n8n | Case Study | Средняя | Claude claude-sonnet-4-6 | — | Нет |
| 2 | Negative Review → Zendesk (Claude Haiku) | n8n | B2B/B2C | Средняя | claude-haiku-4-5 | — | Нет |
| 3 | Reputation.com Daily Digest → Slack | n8n | Monitoring | Средняя | Нет | — | Нет |
| 4 | Review Surge Detection → War Room Ping | n8n | Alert | Начальная | Нет | — | Нет |
| 5 | GBP Q&A Auto-Monitor + Reply | n8n | GBP | Средняя | Нет | — | Нет |
| 6 | SaaS Milestone → G2 Review Campaign | n8n | B2B | Средняя | claude-haiku-4-5 | — | Нет |
| 7 | Case Study → LinkedIn Post + Ad (Claude) | n8n | Case Study | Средняя | Claude claude-sonnet-4-6 | — | Нет |
| 8 | ReviewTrackers → Sheets → Power BI | n8n + Python | Analytics | Продвинутая | Нет | — | Нет |
| 9 | Wall of Love: Twitter+Trustpilot+G2 → Senja | n8n | Aggregation | Средняя | Нет | — | Нет |
| 10 | Competitor Reviews → Claude Theme Extract | n8n + Python | Analytics | Продвинутая | Claude claude-sonnet-4-6 | — | ВЫСОКИЙ |
| 11 | Trustpilot Review Request (Shopify + Make) | Make.com | B2C | Начальная | Нет | — | Нет |
| 12 | Video Testimonial: Vocal Video → YouTube | Make.com | Case Study | Средняя | Нет | — | Нет |
| 13 | NPS Low Score → Follow-Up (Delighted) | Make.com | B2B/B2C | Начальная | Нет | — | Нет |
| 14 | Capterra Review Request Email Drip | Make.com | B2B | Начальная | Нет | — | Нет |
| 15 | Tella + Vocal Video → Auto Montage | Make.com | Case Study | Продвинутая | Нет | — | Нет |
| 16 | ProductHunt Launch Day Automation | Zapier | Social Proof | Начальная | Нет | — | Нет |
| 17 | Yotpo Review Webhook → Multi-Channel | Zapier | B2C | Начальная | Нет | — | Нет |
| 18 | Yelp Review Polling → Slack | Zapier | Monitoring | Начальная | Нет | — | Нет |
| 19 | G2 Review Reward (G2 Gems + Tremendous) | Zapier | B2B | Средняя | Нет | — | Нет |
| 20 | Yotpo Auto-Embed (Native Shopify Config) | Yotpo native | B2C | Начальная | Нет | — | Нет |
| 21 | Trustpilot Auto-Reply + AFS (Native) | Trustpilot native | B2C | Начальная | Нет | — | Нет |
| 22 | GBP Review Reply via API (Python) | GBP API native | B2C | Средняя | Нет | — | Нет |
| 23 | Birdeye Multi-Location Aggregation | Birdeye native | Enterprise | Начальная | Нет | — | Нет |
| 24 | Podium SMS Review Request Flow | Podium native | Local | Начальная | Нет | — | Нет |
| 25 | Judge.me Review Request + Photo | Judge.me native | B2C | Начальная | Нет | — | Нет |
| 26 | Testimonial.to Widget Embed Config | Testimonial.to | Social Proof | Начальная | Нет | — | Нет |
| 27 | SenjaIO Multi-Source Aggregation | SenjaIO native | Social Proof | Начальная | Нет | — | Нет |
| 28 | Bazaarvoice Syndication (Enterprise) | Bazaarvoice | Enterprise | Продвинутая | Нет | — | Нет |
| 29 | Яндекс.Карты Poll + Auto-Reply (Python) | Python | RU | Средняя | Нет | ✓ | Нет |
| 30 | 2ГИС Reviews → Slack Digest (Python) | Python | RU | Средняя | Нет | ✓ | Нет |
| 31 | Flamp Reviews → CRM Ticket (Python) | Python | RU | Средняя | Нет | ✓ | Нет |
| 32 | Flocktory Social Proof After Purchase | Flocktory native | RU | Начальная | Нет | ✓ | Нет |
| 33 | Яндекс 5★ → Loyalty Invite (HubSpot) | Python + HubSpot | RU | Средняя | Нет | ✓ | Нет |

---

## Ключевые Паттерны и Инсайты

### Архитектурные паттерны, встречающиеся чаще всего:

**1. Sentiment Routing (самый распространённый паттерн):**
```
New Review → AI Sentiment → Switch:
├── Positive (4-5★) → auto-reply + loyalty trigger
├── Neutral (3★)    → auto-reply + CS notification
└── Negative (1-2★) → immediate escalation (CRM ticket + Slack)
```

**2. Review Request Timing (критично для конверсии):**
- B2C (продукт): 7-14 дней после fulfillment
- B2C (услуга): 1-4 часа после визита
- B2B (SaaS): при достижении milestone, не по времени
- SMS конверсия: 34% vs Email: 7% (Podium benchmark)

**3. Multi-Platform Aggregation:**
- Российский рынок: Яндекс.Карты + 2ГИС + Flamp + Zoon
- Западный рынок: Google + Trustpilot + G2 + Yelp + Capterra
- Enterprise: ReviewTrackers / Birdeye / Reputation.com как middleware

**4. Case Study Pipeline:**
```
CRM (closed won) → AI draft → Notion review → LinkedIn repurpose → YouTube video
```

**5. Anti-Repetition в автоответах:**
- Пул из 8-12 шаблонов ответов
- Redis/DB для хранения истории использования
- Никогда не повторять последние 3 шаблона

### Рекомендуемые связки по сегменту:

**E-commerce (Shopify):**
```
Judge.me (сбор) → Yotpo Loyalty (вознаграждение) → SenjaIO (витрина)
→ Trustpilot AFS (review request) → n8n sentiment routing
```

**SaaS B2B:**
```
Delighted NPS → n8n routing → G2 Gems (promoters) / Zendesk (detractors)
→ HubSpot Case Study trigger → Claude draft → Notion → LinkedIn
```

**Локальный бизнес (Россия):**
```
Flocktory (post-purchase) → Python агент (Яндекс.Карты + 2ГИС + Flamp)
→ Telegram алерты (негатив) → авто-ответы (позитив) → Streamlit dashboard
```

---

## Appendix: Stats

### Ключевые бенчмарки

| Метрика | Значение | Источник |
|---------|----------|---------|
| Email review request conversion | 7% | Podium |
| SMS review request conversion | 34% | Podium |
| Средний прирост отзывов при автоматизации (мес. 1) | +68% | Podium case studies |
| Response rate на cold email с AI icebreaker (review outreach) | 2-3x выше | n8n community |
| Стоимость генерации 1 icebreaker (Perplexity + Claude) | ~$0.02 | n8n workflow #9629 |
| Типичная задержка для B2C review request | 7-14 дней | Trustpilot best practices |
| Типичная задержка для service business | 1-4 часа | Podium |
| Рейтинг 4.0+ GBP → конверсия в звонки | +35% CTR | Google |
| Звёздочки в Google SERP (schema markup) → CTR | +15-30% | Google Search Central |

### ToS-Risk Registry

| Действие | Риск | Безопасная альтернатива |
|----------|------|------------------------|
| Scraping чужих отзывов с G2/Trustpilot | ВЫСОКИЙ | Использовать официальный G2 Data Export API (enterprise) |
| Headless browser scraping Google Reviews | ВЫСОКИЙ | GBP API (официальный, OAuth 2.0) |
| Массовый сбор отзывов конкурентов | СРЕДНИЙ | Официальные public endpoints только |
| Автоматические массовые ответы без ротации | СРЕДНИЙ | Пул 10+ шаблонов + anti-repetition |
| Покупка отзывов / incentivized reviews без disclosure | КРИТИЧЕСКИЙ | Запрещено FTC, Google ToS — никогда |

### Стоимость инструментов (ориентировочно)

| Инструмент | Тариф | Стоимость |
|------------|-------|-----------|
| Trustpilot Business | Standard | от $259/мес |
| Birdeye | — | от $299/мес на локацию |
| Reputation.com | Enterprise | по запросу |
| ReviewTrackers | — | от $49/мес |
| Podium | — | от $399/мес |
| Yotpo Reviews | Free / Power | $0 / $15/мес |
| Judge.me | Free / Pro | $0 / $15/мес |
| SenjaIO | — | от $19/мес |
| Testimonial.to | — | от $25/мес |
| Vocal Video | — | от $49/мес |
| Flocktory (RU) | — | по запросу |
| Flamp (RU) | — | по запросу (входит в 2ГИС Бизнес) |
