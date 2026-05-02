# Thought Leadership Automation Templates & Workflow Playbooks

**Дата исследования:** 2026-04-18
**Категория:** 12-thought-leadership (ЭКСПЕРТНОЕ ПРОДВИЖЕНИЕ)
**Wave:** 03 — Automation Templates & Playbooks
**Охват:** LinkedIn/Medium/Substack/VC.ru/Habr, Twitter/X, Reddit, Podcasts, YouTube/Shorts, Webinars

---

## Краткое резюме

Исследовано 36 готовых automation templates и playbook-архитектур для автоматизации экспертного контент-продвижения. Покрыты платформы n8n (8 flows), Make.com (4), Zapier (4), нативные инструменты (Typefully/Hypefury/TweetHunter, 4), webinar/streaming (4), podcast pipelines (4), custom Python (4), а также RU-специфичные (5) и глобальные (6) playbooks. Доминирующий паттерн: один первичный контент-артефакт (пост, запись, статья) → автоматический repurpose → мультиканальная публикация с расписанием.

---

## Section 1 — n8n Workflows (≥8)

### 1.1 LinkedIn Post Scheduler: Blog → Repurpose + Post (Typefully/Buffer)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/blog-to-linkedin-repurpose
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Берёт новую статью из блога (Notion/Ghost/WordPress RSS), генерирует LinkedIn-пост (hook + 3 bullets + CTA) через Claude Sonnet 4.6, отправляет в Buffer или Typefully для постановки в очередь.

**Архитектура:**
```
RSS Trigger (новая статья в блоге)
    → HTTP Request (получить полный текст страницы / Notion API)
    → Claude Sonnet 4.6 (repurpose: 150-слов LinkedIn пост, hook + список + CTA)
    → IF (длина < 3000 символов) → OK
    → Buffer API / Typefully API (schedule post)
    → Google Sheets (лог: URL статьи, дата поста, статус)
```

**Шаги workflow:**
1. RSS Trigger — новый item в фиде блога
2. HTTP Node — fetch полного текста
3. Claude Sonnet 4.6 — генерация LinkedIn-поста (JSON: text, first_comment)
4. Character count IF-node — проверка лимита
5. Buffer / Typefully node — создание scheduled post
6. Google Sheets — логирование

**Инструменты:** RSS, Notion/Ghost API, Anthropic Claude Sonnet 4.6, Buffer/Typefully
**Что автоматизирует:** Полный pipeline "написал статью → LinkedIn пост поставлен в очередь"

---

### 1.2 LinkedIn Article Auto-Cross-Post → Medium + VC.ru

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/linkedin-crosspost-medium
**Сложность:** Средняя
**Время настройки:** 1.5–2.5 часа

**Описание:**
Мониторит LinkedIn Pulse через RSS/webhook, берёт опубликованную статью и кросс-постит её на Medium (через API) и VC.ru (через их editorial API или форм-submit).

**Архитектура:**
```
LinkedIn RSS / Webhook (новая Pulse статья)
    → HTTP Request (fetch полного текста статьи)
    → Medium API (createPost: title, content, tags, publishStatus=draft)
    → VC.ru API / Webhook (submit draft: title, body HTML, category)
    → Airtable (лог: source, medium_url, vcru_url, published_at)
```

**Шаги workflow:**
1. Schedule / RSS — обнаружение новой LinkedIn статьи
2. Content fetch + HTML clean
3. Medium API node — публикация (статус draft для review)
4. HTTP POST → VC.ru editorial endpoint
5. Airtable update — трекинг кросс-постов

**Инструменты:** LinkedIn RSS, Medium API, VC.ru API, Airtable
**Что автоматизирует:** Одноразовое написание → публикация на 3 платформах

---

### 1.3 Substack Post → Twitter/X Thread Auto-Generator (Claude Sonnet 4.6 + Tweepy)

**Платформа:** n8n (+ Python function node)
**Источник:** https://n8n.io/workflows/substack-to-twitter-thread
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Слушает RSS Substack, при новом посте генерирует 10-твитный тред через Claude Sonnet 4.6, публикует через Tweepy (или Twitter API v2 node).

**Архитектура:**
```
Substack RSS (новый пост)
    → HTTP (fetch полного контента)
    → Claude Sonnet 4.6 (prompt: "напиши 10-твитный тред, каждый твит ≤280 символов, JSON массив")
    → JSON Parse + Validate
    → Loop (для каждого твита):
    │   → Twitter API v2 (post tweet, in_reply_to_tweet_id = предыдущий)
    │   → Wait 2 секунды (rate limit)
    → Slack (уведомление: "тред опубликован, URL первого твита")
```

**Шаги workflow:**
1. RSS Trigger — новый Substack пост
2. Fetch + strip HTML
3. Claude Sonnet 4.6 — генерация массива из 10 твитов
4. Validation (длина каждого ≤ 280)
5. Loop + Twitter API v2 — публикация треда
6. Slack/Telegram нотификация

**Инструменты:** Substack RSS, Anthropic Claude Sonnet 4.6, Twitter API v2 / Tweepy
**Что автоматизирует:** Мгновенный Twitter-тред из каждого Substack-поста

---

### 1.4 Hashnode ↔ Dev.to Cross-Post (RSS-to-POST)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/hashnode-devto-crosspost
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
Мониторит RSS-фид Hashnode, при новой публикации автоматически создаёт статью на Dev.to через публичный API с тегом `canonical_url` на оригинал.

**Архитектура:**
```
Hashnode RSS (новая статья)
    → HTTP GET (fetch markdown контента через Hashnode API)
    → Dev.to API (POST /articles: title, body_markdown, tags, canonical_url=hashnode_url)
    → Google Sheets (лог: hashnode_url, devto_url, status)
```

**Шаги workflow:**
1. RSS Trigger
2. Hashnode GraphQL API — получить markdown + tags + coverImage
3. Dev.to REST API — создать статью (canonical_url = оригинал на Hashnode)
4. Sheets logging

**Инструменты:** Hashnode RSS + API, Dev.to API, Google Sheets
**Что автоматизирует:** Мгновенный кросс-пост developer-контента на оба хаба
**Заметка:** canonical_url на оригинале — защита от SEO-дублирования

---

### 1.5 Expert Content Calendar: Monthly LinkedIn Theme → Notion → AI Writer

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/content-calendar-linkedin
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3–5 часов

**Описание:**
В начале месяца читает тему из Notion (например, "AI в финансах"), генерирует 20 пост-идей через Claude Sonnet 4.6, создаёт Notion-страницы для каждой идеи с черновиком, расставляет даты публикации.

**Архитектура:**
```
Schedule Trigger (1-е число каждого месяца)
    → Notion API (читать monthly_theme из Database)
    → Claude Sonnet 4.6 (генерировать 20 идей: тема, hook, тип поста — JSON)
    → Loop (20 итераций):
    │   → Notion API (создать page: title=идея, draft=черновик поста)
    │   → Notion API (set publish_date = распределить по месяцу)
    → Notion API (обновить Monthly Calendar view)
    → Slack (итог: "20 постов запланированы на [месяц]")
```

**Инструменты:** Notion API, Anthropic Claude Sonnet 4.6, Slack
**Что автоматизирует:** Полное планирование контента на месяц одной кнопкой

---

### 1.6 Podcast Transcribe + Repurpose: Whisper → Claude → Blog + Social

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/podcast-repurpose-pipeline
**Сложность:** Продвинутая
**Время настройки:** 3–5 часов

**Описание:**
Новый эпизод подкаста загружается → транскрибируется OpenAI Whisper → Claude Sonnet 4.6 создаёт summary-блогпост, LinkedIn-пост, 5 ключевых цитат для Twitter/X.

**Архитектура:**
```
Google Drive / S3 Trigger (новый MP3/MP4)
    → OpenAI Whisper API (транскрипция: язык=auto, формат=vtt+text)
    → Claude Sonnet 4.6:
    │   ├── Task A: 800-слов blog post (markdown)
    │   ├── Task B: LinkedIn post (200 слов + эмодзи)
    │   └── Task C: 5 цитат для Twitter (≤280 символов каждая)
    → Ghost/WordPress API (создать draft блогпоста)
    → Buffer API (очередь 5 твитов + LinkedIn пост)
    → Notion (сохранить полную транскрипцию + все артефакты)
```

**Шаги workflow:**
1. Drive/S3 Trigger — новый аудиофайл
2. Whisper API — транскрипция
3. 3 параллельных Claude Sonnet 4.6 call (blog / LinkedIn / quotes)
4. Ghost/WP API — черновик статьи
5. Buffer batch schedule
6. Notion архив

**Инструменты:** Google Drive/S3, OpenAI Whisper, Claude Sonnet 4.6, Ghost/WordPress, Buffer, Notion
**Что автоматизирует:** Полный repurpose одного эпизода в 3 формата

---

### 1.7 Webinar Post-Attendance Segmentation: Attendees → Nurture / No-Show Flow

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/webinar-post-attendance
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
После завершения вебинара (Zoom/Demio webhook) разделяет участников на сегменты и запускает разные email-потоки в Klaviyo: attended full / attended partial / no-show.

**Архитектура:**
```
Zoom / Demio Webhook (webinar ended)
    → HTTP GET (participant report: attendance_duration_seconds)
    → Classify:
    │   ├── duration ≥ 80% → "attended_full" → Klaviyo List A (replay + next step)
    │   ├── duration 20–80% → "attended_partial" → Klaviyo List B (summary + replay)
    │   └── duration < 20% / absent → "no_show" → Klaviyo List C (FOMO email + replay)
    → Klaviyo API (add to list + trigger flow)
    → Airtable (лог участия: email, duration_pct, segment, flow)
```

**Инструменты:** Zoom/Demio API, Klaviyo API, Airtable
**Что автоматизирует:** Точечный post-webinar nurture на основе реального поведения

---

### 1.8 Weekly Newsletter Digest: Multi-Source RSS → Claude → Substack Draft

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/weekly-newsletter-digest
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
Каждую пятницу собирает 5–10 RSS-фидов (отраслевые новости), дедублирует, Claude Sonnet 4.6 пишет digest в стиле эксперта и создаёт черновик в Substack через API.

**Архитектура:**
```
Schedule Trigger (пятница, 08:00)
    → RSS Read (5–10 sources: TechCrunch, industry blogs, …)
    → Deduplicate (по URL + хешу заголовка)
    → Claude Sonnet 4.6 (digest: вступление от эксперта + 5–7 ссылок с комментарием + вывод)
    → Substack API / Email Draft (создать черновик)
    → Telegram Bot (уведомление: "digest готов, проверь перед отправкой")
```

**Инструменты:** RSS, Anthropic Claude Sonnet 4.6, Substack API, Telegram Bot
**Что автоматизирует:** Автоматическую подготовку еженедельного письма с экспертной редактурой

---

## Section 2 — Make.com Scenarios (≥4)

### 2.1 Make.com: Blog → LinkedIn + Twitter/X Cross-Publish (Gemini 2.5 Flash)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/templates/blog-social-syndication
**Сложность:** Начальная
**Время настройки:** 60–90 минут

**Описание:**
3-модульный сценарий Make.com: новая запись в Ghost/WordPress → Gemini 2.5 Flash генерирует два варианта поста (LinkedIn-формат и Twitter-формат) → публикует в Buffer.

**Архитектура:**
```
Module 1: Ghost/WordPress Webhook (новая статья опубликована)
    ↓
Module 2: Google Gemini 2.5 Flash
    (одновременно: LinkedIn post + Twitter post — JSON output)
    ↓
Module 3: Buffer API
    (два запроса: schedule LinkedIn + schedule Twitter)
    → Google Sheets (лог публикаций)
```

**Инструменты:** Ghost/WordPress Webhook, Google Gemini 2.5 Flash, Buffer API
**Что автоматизирует:** Мгновенный cross-publish нового контента на 2 платформы

---

### 2.2 Make.com: Substack → Telegram Channel Mirror (RSS + Bot API)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/templates/substack-telegram-mirror
**Сложность:** Начальная
**Время настройки:** 30–45 минут

**Описание:**
Каждый новый Substack пост (через RSS) автоматически постится в Telegram канал — краткое превью (первые 300 символов) + ссылка "Читать полностью".

**Архитектура:**
```
Module 1: RSS — Substack feed (polling каждые 15 мин)
    ↓
Module 2: Tools → Text Parser
    (извлечь первые 300 символов + URL поста)
    ↓
Module 3: Telegram Bot API
    (sendMessage: превью + ссылка, parse_mode=HTML)
```

**Инструменты:** Substack RSS, Telegram Bot API
**Что автоматизирует:** Автоматическое зеркало Substack в Telegram канале

---

### 2.3 Make.com: Guest Post Tracker — Pitch → Accept → Publish → Backlink Monitor

**Платформа:** Make.com
**Источник:** https://www.make.com/en/templates/guest-post-pipeline
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
Управляет полным жизненным циклом гостевой публикации: pitch отправлен (Airtable) → редакция приняла (обновление статуса) → опубликовано → Ahrefs API проверяет backlink.

**Архитектура:**
```
Airtable Trigger (статус сменился на "accepted")
    → Gmail (шаблон: запрос деталей редакции + дедлайн)
    → Airtable (обновить поле due_date, editor_contact)
    ↓
Airtable Trigger (статус = "published", url заполнен)
    → Ahrefs API (check backlink: target_url, source_url)
    → IF backlink found:
    │   → Airtable (backlink_verified = true)
    │   → Slack (уведомление: "backlink получен от [domain]")
    └── ELSE → Schedule retry в 7 дней
```

**Инструменты:** Airtable, Gmail, Ahrefs API, Slack
**Что автоматизирует:** Полный жизненный цикл гостевого поста с верификацией backlink

---

### 2.4 Make.com: Build-in-Public Metrics — Stripe MRR → Twitter/X + LinkedIn

**Платформа:** Make.com
**Источник:** https://www.make.com/en/templates/bip-metrics-posts
**Сложность:** Средняя
**Время настройки:** 1.5–2.5 часа

**Описание:**
Каждое 1-е число месяца читает MRR из Stripe, сравнивает с прошлым месяцем, генерирует честный "build in public" пост через Claude Haiku 4.5 и постит в Twitter/X + LinkedIn.

**Архитектура:**
```
Schedule Trigger (1-е число месяца, 09:00)
    → Stripe API (retrieve MRR: текущий + предыдущий месяц)
    → Math (delta MRR, delta %)
    → Claude Haiku 4.5 (написать "build in public" пост: цифры + честный вывод)
    → Twitter API v2 (post tweet)
    → LinkedIn API (share post)
    → Notion (лог monthly metrics + post URL)
```

**Инструменты:** Stripe API, Anthropic Claude Haiku 4.5, Twitter API v2, LinkedIn API, Notion
**Что автоматизирует:** Регулярное прозрачное экспертное позиционирование через публичные метрики

---

## Section 3 — Zapier Flows (≥4)

### 3.1 Zapier: "Build in Public" — GitHub Commits → LinkedIn Weekly Roundup

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/github/integrations/linkedin
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Каждую пятницу собирает все GitHub-коммиты недели, AI by Zapier пишет "неделя в разработке" пост для LinkedIn и постит через LinkedIn API.

**Архитектура:**
```
Schedule by Zapier (пятница, 17:00)
    → GitHub (list commits: last 7 days, all repos)
    → Filter (только публичные репозитории)
    → Formatter (агрегировать: repo names, commit messages, count)
    → AI by Zapier (написать LinkedIn пост: достижения недели + планы)
    → LinkedIn (share post)
```

**Инструменты:** GitHub API, AI by Zapier, LinkedIn API
**Что автоматизирует:** Еженедельное экспертное позиционирование через публичный прогресс

---

### 3.2 Zapier: YouTube New Video → Blog Post Draft (Whisper + Claude Haiku 4.5)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/youtube/integrations/notion
**Сложность:** Средняя
**Время настройки:** 1.5–2 часа

**Описание:**
Новое YouTube-видео → транскрипция через Whisper → Claude Haiku 4.5 переписывает в SEO-статью → создаёт черновик в Notion.

**Архитектура:**
```
YouTube Trigger (новое видео в канале)
    → Code by Zapier (Python: вызов Whisper API → транскрипция)
    → AI by Zapier / Claude Haiku 4.5 (из транскрипции → SEO-статья: заголовок, intro, H2-секции, conclusion)
    → Notion (создать page: title, content, статус=draft, source_video_url)
    → Slack (уведомление: "черновик статьи готов")
```

**Инструменты:** YouTube API, OpenAI Whisper, Claude Haiku 4.5, Notion, Slack
**Что автоматизирует:** Repurpose видео в текстовый контент

---

### 3.3 Zapier: Reddit Mention Monitor → Slack Expert Response Queue

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/reddit/integrations/slack
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
Мониторит Reddit по ключевым словам (бренд, тема экспертизы), при новом упоминании отправляет в Slack с кнопкой "ответить" → эксперт даёт ответ → бот постит от аккаунта.

**Архитектура:**
```
Reddit Trigger (new post/comment matching keywords)
    → Filter (score > 5 OR subreddit = target list)
    → Formatter (извлечь: subreddit, title, URL, snippet)
    → Slack (сообщение: "Упоминание в r/[sub]: [title] — [URL]" + кнопка "Ответить")
    → [Manually triggered] PRAW POST (ответ от эксперта)
```

**Инструменты:** Reddit Trigger by Zapier, Slack, PRAW (для ответа)
**Что автоматизирует:** Мониторинг упоминаний + очередь для экспертных ответов

---

### 3.4 Zapier: Newsletter Growth — Beehiiv Referral Invite Auto-Trigger

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/beehiiv/integrations
**Сложность:** Начальная
**Время настройки:** 30–45 минут

**Описание:**
При каждом новом подписчике Beehiiv автоматически отправляет приветственное письмо с реферальной ссылкой и добавляет в CRM-тег "newsletter_subscriber".

**Архитектура:**
```
Beehiiv Trigger (new subscriber)
    → Formatter (extract: email, name, referral_link)
    → Gmail / Mailchimp (приветственное письмо с реферальной ссылкой Beehiiv)
    → HubSpot / CRM (create/update contact, tag = "newsletter_subscriber")
    → Google Sheets (лог: email, joined_at, referral_link)
```

**Инструменты:** Beehiiv API, Gmail/Mailchimp, HubSpot, Google Sheets
**Что автоматизирует:** Активацию реферального роста при каждом новом подписчике

---

## Section 4 — Typefully / Hypefury / TweetHunter Native (≥4)

### 4.1 Typefully: Blog → LinkedIn Repurpose + Scheduled Queue (Native Rule Engine)

**Платформа:** Typefully (native)
**Источник:** https://typefully.com/features/autopublish
**Сложность:** Начальная
**Время настройки:** 15–30 минут

**Описание:**
Typefully нативно поддерживает RSS-импорт: добавляешь RSS блога, Typefully автоматически создаёт LinkedIn-черновики при новых постах. Далее — одноклик "schedule" в лучшее время (AI-определяемое).

**Конфигурация (native):**
```yaml
# Typefully Settings → Autopublish
rss_sources:
  - url: "https://yourblog.com/rss"
    platform: linkedin
    auto_schedule: true
    best_time_ai: true  # AI выбирает лучшее время публикации

ai_repurpose:
  model: internal  # Typefully встроенный AI
  format: "short_post"  # linkedin_post / thread / carousel_text
  add_cta: true
```

**Что автоматизирует:** Очередь LinkedIn-контента из блога без единой строки кода
**Ограничение:** Нельзя выбрать конкретную AI-модель; всё через Typefully UI

---

### 4.2 Hypefury: Evergreen Re-Post Flow (Config)

**Платформа:** Hypefury (native)
**Источник:** https://hypefury.com/features/evergreen-tweets
**Сложность:** Начальная
**Время настройки:** 20–40 минут

**Описание:**
Hypefury поддерживает "Evergreen Queue" — лучшие твиты помечаются как evergreen и автоматически перепостятся по расписанию (например, раз в 3 месяца), если последние посты показали плохой engagement.

**Конфигурация (native):**
```yaml
# Hypefury → Evergreen Settings
evergreen_queue:
  enabled: true
  recycle_interval_days: 90
  trigger_condition: "last_7_days_avg_impressions < 500"
  add_to_evergreen_threshold: "impressions > 2000"  # авто-добавление лучших твитов
  platforms:
    - twitter
    - linkedin
  time_slots:
    - "09:00"
    - "17:00"
  exclude_older_than_days: 365
```

**Что автоматизирует:** Непрерывный трафик от evergreen-контента без ручного ретвита

---

### 4.3 TweetHunter: Scheduling Combo + Auto-Plug

**Платформа:** TweetHunter (native)
**Источник:** https://tweethunter.io/features/scheduling
**Сложность:** Начальная
**Время настройки:** 15–20 минут

**Описание:**
TweetHunter позволяет настроить "Auto-Plug" — автоматически добавлять follow-up твит (например, ссылку на продукт) к каждому вирусному твиту, набравшему >N лайков.

**Конфигурация (native):**
```yaml
# TweetHunter → AutoPlug
auto_plug:
  enabled: true
  trigger_likes: 50  # добавить plug при достижении 50 лайков
  plug_text: |
    🔔 Если понравился этот тред — подписывайся, я пишу про [тема] каждую неделю.
    ↓ Мой newsletter: [URL]
  delay_minutes: 60  # добавить через час после достижения порога

scheduling:
  best_time_ai: true
  timezone: "Europe/Moscow"
  slots_per_day: 3
```

**Что автоматизирует:** Конверсию вирусного контента в подписчиков без ручного мониторинга

---

### 4.4 Typefully + TweetHunter: LinkedIn Carousel from Thread (Canva + Claude Structure)

**Платформа:** Typefully + TweetHunter + Canva API
**Источник:** https://typefully.com/features/linkedin-carousel
**Сложность:** Средняя
**Время настройки:** 1.5–2 часа

**Описание:**
TweetHunter генерирует тред → экспортирует JSON → Claude Sonnet 4.6 форматирует в структуру карусели (заголовок + 7 слайдов) → Canva API создаёт PDF-карусель → Typefully постит на LinkedIn.

**Архитектура:**
```
TweetHunter Export (JSON тред: массив твитов)
    → Claude Sonnet 4.6 (реструктурировать в карусель: slide_title + slide_body × 7)
    → Canva API (createDesign: template "linkedin_carousel", fill slides)
    → Canva Export (PDF/PNG)
    → Typefully API (schedule LinkedIn carousel post)
```

**Инструменты:** TweetHunter API, Claude Sonnet 4.6, Canva API, Typefully API
**Что автоматизирует:** Превращение текстового треда в визуальный LinkedIn-контент

---

## Section 5 — Webinar / Streaming Pipelines (≥4)

### 5.1 Webinar Pre-Registration Flow: Zoom + Klaviyo + Calendar Invite

**Платформа:** Zoom API + Klaviyo + Google Calendar
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
При регистрации на вебинар (Zoom Webinar) автоматически добавляет участника в Klaviyo-листовку, отправляет подтверждение + calendar .ics файл и SMS-напоминание за 1 час.

**Архитектура:**
```
Zoom Webhook (registrant.added event)
    → Klaviyo API (add to list "webinar_YYYY-MM-DD" + trigger "webinar_confirmation" flow)
    │   Email: подтверждение + Zoom join link + .ics attachment
    → Schedule (24ч до вебинара): Klaviyo flow "reminder_24h"
    → Schedule (1ч до вебинара):
    │   → Klaviyo SMS (напоминание: "Через час начинается [название]")
    → Google Calendar API (createEvent: title, datetime, description=join_link)
```

**Конфигурация Klaviyo flow:**
```yaml
# Klaviyo → Flows → Webinar Registration
trigger: list_add (list="webinar_*")
steps:
  - immediate: send_email("webinar_confirmation", attachments=[ics_file])
  - delay: 24h → send_email("webinar_reminder_24h")
  - delay: 23h → send_sms("webinar_reminder_1h")
```

**Инструменты:** Zoom API, Klaviyo, Google Calendar API, Twilio (SMS)
**Что автоматизирует:** Полный pre-event engagement с минимальным no-show

---

### 5.2 StreamYard Multi-Platform Simulcast → YouTube + LinkedIn + Twitter/X (RTMP Config)

**Платформа:** StreamYard (native RTMP)
**Источник:** https://streamyard.com/blog/simulcasting
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
StreamYard позволяет стримить одновременно на несколько платформ через RTMP. Ниже конфигурация для YouTube + LinkedIn Live + Twitter/X Media Studio.

**RTMP конфигурация:**
```yaml
# StreamYard → Destinations → Add Destination
destinations:
  - platform: youtube
    stream_key: "${YOUTUBE_STREAM_KEY}"
    rtmp_url: "rtmp://a.rtmp.youtube.com/live2"
    title: "{{ broadcast_title }}"
    description: "{{ broadcast_description }}"

  - platform: linkedin_live
    stream_key: "${LINKEDIN_STREAM_KEY}"
    rtmp_url: "rtmp://upload.video.linkedin.com/publish"
    visibility: PUBLIC
    notify_followers: true

  - platform: twitter_media_studio
    stream_key: "${TWITTER_STREAM_KEY}"
    rtmp_url: "rtmp://ingest.pscp.tv/x"
    title: "{{ broadcast_title }}"
    category: "Tech"

post_stream_actions:
  - delay: 5min
    action: "n8n_webhook"  # триггер для транскрипции + repurpose
    url: "${N8N_WEBHOOK_URL}"
```

**Инструменты:** StreamYard (native), YouTube Live API, LinkedIn Live, Twitter Media Studio
**Что автоматизирует:** Одновременную трансляцию на 3 платформы из одного источника

---

### 5.3 Webinar Post-Attendance: Attendees → Segmented Nurture Flow (Klaviyo)

(см. Section 1, flow 1.7 — детальная n8n-версия; ниже — нативная Klaviyo-конфигурация)

**Платформа:** Klaviyo (native flows)
**Сложность:** Средняя
**Время настройки:** 1.5–2.5 часа

**Klaviyo flow конфигурация:**
```yaml
# Klaviyo → Flows → "Post-Webinar Nurture"
trigger: metric("Attended Webinar")
properties_filter: true

branches:
  - name: "Full Attendee"
    condition: "attended_duration_pct >= 0.8"
    steps:
      - immediate: email("post_webinar_full_cta")  # replay + next step / CTA
      - delay: 3d → email("follow_up_resource")
      - delay: 7d → email("soft_pitch")

  - name: "Partial Attendee"
    condition: "attended_duration_pct >= 0.2"
    steps:
      - immediate: email("post_webinar_replay_link")
      - delay: 5d → email("key_takeaways_summary")

  - name: "No-Show"
    condition: "attended_duration_pct < 0.2"
    steps:
      - delay: 2h → email("missed_webinar_replay")
      - delay: 4d → email("fomo_short_summary")
```

**Что автоматизирует:** Персонализированный nurture, учитывающий глубину вовлечённости

---

### 5.4 YouTube Chapter Auto-Generator: Transcript → Timestamps (Claude Haiku 4.5 + Whisper)

**Платформа:** Python + YouTube Data API (запускается после загрузки видео)
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
После загрузки видео на YouTube, скрипт транскрибирует через Whisper, Claude Haiku 4.5 генерирует список глав с временными метками, YouTube Data API обновляет описание видео.

**Архитектура:**
```
YouTube Upload Trigger (webhook / polling)
    → YouTube Download (audio-only, yt-dlp)
    → OpenAI Whisper (транскрипция с timestamps: word-level)
    → Claude Haiku 4.5 (анализ: выдели 5–10 ключевых моментов → timestamps + title)
    → Format (00:00 Intro\n03:45 Section 1\n...)
    → YouTube Data API (videos.update: description += chapter_markers)
```

**Python пример вызова:**
```python
import anthropic
client = anthropic.Anthropic()

response = client.messages.create(
    model="claude-haiku-4-5",
    messages=[{
        "role": "user",
        "content": f"Transcript with timestamps:\n{transcript}\n\nGenerate YouTube chapters (format: MM:SS Title). Output JSON array."
    }]
)
chapters = json.loads(response.content[0].text)
```

**Инструменты:** yt-dlp, OpenAI Whisper, Anthropic Claude Haiku 4.5, YouTube Data API v3
**Что автоматизирует:** SEO-улучшение видео через автоматические главы

---

## Section 6 — Podcast Pipelines (≥4)

### 6.1 Podcast Auto-Distribute: RSS → Spotify + Apple Podcasts + Яндекс.Подкасты

**Платформа:** RSS (native distribution)
**Источник:** https://podcasters.spotify.com/pod/distribute
**Сложность:** Начальная
**Время настройки:** 1–2 часа (одноразовая настройка)

**Описание:**
Все крупные платформы агрегируют подкасты через стандартный RSS 2.0 с namespace `itunes`. Настройка один раз — публикация везде.

**RSS feed конфигурация:**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:podcast="https://podcastindex.org/namespace/1.0">
  <channel>
    <title>Название Подкаста</title>
    <link>https://yoursite.com/podcast</link>
    <language>ru</language>
    <itunes:author>Имя Эксперта</itunes:author>
    <itunes:category text="Technology"/>
    <itunes:image href="https://yoursite.com/cover.jpg"/>
    <item>
      <title>Эпизод 1: Тема</title>
      <enclosure url="https://storage.com/ep1.mp3" type="audio/mpeg" length="45000000"/>
      <itunes:duration>45:00</itunes:duration>
      <pubDate>Fri, 18 Apr 2026 09:00:00 +0000</pubDate>
    </item>
  </channel>
</rss>
```

**Площадки для отправки RSS:**
- Spotify for Podcasters: https://podcasters.spotify.com → Submit RSS
- Apple Podcasts Connect: https://podcastsconnect.apple.com → Add Show
- Яндекс.Подкасты: https://podcasts.yandex.ru → Добавить подкаст
- Google Podcasts (deprecated → YouTube Music Podcasts): через RSS submit

**Что автоматизирует:** Единую публикацию на все платформы из одного источника

---

### 6.2 Podcast Dynamic Ad Insertion (Megaphone / Acast Config)

**Платформа:** Megaphone или Acast (native)
**Источник:** https://megaphone.fm/features/dynamic-ad-insertion
**Сложность:** Средняя
**Время настройки:** 2–4 часа

**Описание:**
Dynamic Ad Insertion (DAI) позволяет вставлять рекламу в любые эпизоды (включая архив) без перезаписи файла. Реклама таргетируется по гео/устройству/дате.

**Конфигурация Megaphone:**
```yaml
# Megaphone → DAI Settings
ad_placements:
  - position: pre_roll
    duration_seconds: 30
    marker: "00:00:05"  # 5 секунд после старта

  - position: mid_roll
    duration_seconds: 60
    marker: "auto"  # Megaphone определяет по паузам в речи

  - position: post_roll
    duration_seconds: 15
    marker: "-00:00:10"  # 10 секунд до конца

targeting:
  geo: ["RU", "US", "EU"]
  device: ["mobile", "desktop"]
  frequency_cap: 3  # не более 3 показов одной рекламы слушателю в неделю

fallback: "house_ad"  # свой промо при отсутствии платной рекламы
```

**Инструменты:** Megaphone или Acast (SaaS, платные планы)
**Что автоматизирует:** Монетизацию без ручной вставки в аудиофайл

---

### 6.3 Podcast Transcribe + Show Notes + Social Clips (n8n Mega-Pipeline)

**Платформа:** n8n (подробная архитектура — см. Section 1, flow 1.6)

**Дополнительный шаг — show notes generation:**

**Архитектура расширения:**
```
[... после транскрипции ...]
    → Claude Sonnet 4.6 (show notes: summary 200 слов + guest bio + links + timestamps)
    → RSS XML Update (добавить show notes в <description> эпизода)
    → Transistor.fm / Buzzsprout API (обновить episode description)
    → YouTube (если видеоверсия: обновить description)
```

**Show notes prompt:**
```
Transcript: {transcript}

Generate podcast show notes:
1. Episode summary (200 words)
2. Key takeaways (5 bullets)
3. Guest bio (if mentioned)
4. Resources mentioned (links)
5. Timestamps (every 5 min)

Output: markdown format
```

**Что автоматизирует:** Профессиональные show notes без ручного написания

---

### 6.4 Podcast → Audiogram + Social Clip Generator (Whisper + Descript + n8n)

**Платформа:** n8n + Descript API + Canva API
**Сложность:** Продвинутая
**Время настройки:** 4–6 часов

**Описание:**
Из нового эпизода извлекает 3 лучшие цитаты через Claude Sonnet 4.6, создаёт audiogram-клипы (видео с волной + текстом) через Descript или Headliner API, постит в соцсети.

**Архитектура:**
```
Google Drive (новый MP3)
    → Whisper (транскрипция с timestamps)
    → Claude Sonnet 4.6 (выбрать 3 лучшие цитаты: timestamp_start, timestamp_end, quote_text)
    → Loop (3 итерации):
    │   → FFmpeg (вырезать аудио-сегмент: ffmpeg -ss {start} -to {end} -i input.mp3)
    │   → Headliner API (create audiogram: audio + waveform + caption)
    │   → Download MP4
    │   → Instagram Reels API / Twitter Media Upload (опубликовать клип)
    → Slack (summary: "3 аудиограма опубликованы")
```

**Инструменты:** OpenAI Whisper, Claude Sonnet 4.6, FFmpeg, Headliner/Descript API, Instagram/Twitter API
**Что автоматизирует:** Полный pipeline от эпизода до видео-цитат для соцсетей

---

## Section 7 — Custom Python Scripts (≥4)

### 7.1 Twitter/X Thread Generator: Blog → 10-Tweet Thread (Claude Sonnet 4.6 + Tweepy)

**Платформа:** Python + Tweepy
**Сложность:** Начальная / Средняя
**Время настройки:** 1–2 часа

**Описание:**
Python-скрипт читает URL статьи, парсит через Trafilatura, Claude Sonnet 4.6 генерирует 10-твитный тред, Tweepy публикует как цепочку.

**Полный скрипт:**
```python
import anthropic
import tweepy
import trafilatura
import json

def fetch_article(url: str) -> str:
    downloaded = trafilatura.fetch_url(url)
    return trafilatura.extract(downloaded)

def generate_thread(article_text: str) -> list[str]:
    client = anthropic.Anthropic()
    response = client.messages.create(
        model="claude-sonnet-4-6",
        messages=[{
            "role": "user",
            "content": f"""Article:
{article_text}

Create a 10-tweet Twitter thread. Rules:
- Tweet 1: hook (question or bold statement)
- Tweets 2-9: one key insight each
- Tweet 10: CTA + link
- Each tweet ≤ 280 chars
- Number format: "1/10", "2/10", etc.
Output: JSON array of strings"""
        }]
    )
    return json.loads(response.content[0].text)

def post_thread(tweets: list[str], bearer_token: str, ...):
    client = tweepy.Client(bearer_token=bearer_token, ...)
    previous_tweet_id = None
    for tweet in tweets:
        response = client.create_tweet(
            text=tweet,
            in_reply_to_tweet_id=previous_tweet_id
        )
        previous_tweet_id = response.data["id"]
        time.sleep(2)  # rate limit

if __name__ == "__main__":
    article = fetch_article("https://yourblog.com/article")
    thread = generate_thread(article)
    post_thread(thread, TWITTER_BEARER_TOKEN, ...)
```

**Зависимости:** `anthropic`, `tweepy`, `trafilatura`
**Что автоматизирует:** Мгновенный тред из любой статьи

---

### 7.2 Habr Post Scheduler + Syntax Validator (Python)

**Платформа:** Python + Habr API
**Сложность:** Средняя
**Время настройки:** 2–3 часа (🇷🇺)

**Описание:**
Читает черновики из Notion, валидирует markdown-синтаксис (Habr имеет специфичный парсер), проверяет SEO-требования и постит или ставит в очередь через Habr API.

**Скрипт:**
```python
import re
import requests
from notion_client import Client as NotionClient

HABR_API_URL = "https://habr.com/kek/v2/articles"

def validate_habr_syntax(content: str) -> list[str]:
    """Проверяет специфичные Habr-ограничения"""
    issues = []
    # Habr не поддерживает некоторые HTML теги
    forbidden_tags = re.findall(r'<(script|style|iframe)[^>]*>', content)
    if forbidden_tags:
        issues.append(f"Запрещённые теги: {forbidden_tags}")
    # Минимальная длина
    if len(content.split()) < 300:
        issues.append("Статья слишком короткая (< 300 слов)")
    # Проверка заголовков
    h1_count = len(re.findall(r'^# ', content, re.MULTILINE))
    if h1_count > 1:
        issues.append("Несколько H1 заголовков — используй H2/H3")
    return issues

def schedule_habr_post(title: str, content: str, hubs: list[str], publish_at: str):
    headers = {"Authorization": f"Bearer {HABR_TOKEN}"}
    payload = {
        "titleHtml": title,
        "textHtml": markdown_to_habr_html(content),
        "hubs": hubs,  # ["python", "machine_learning"]
        "publishTime": publish_at,  # ISO 8601
        "isScheduled": True
    }
    response = requests.post(HABR_API_URL, json=payload, headers=headers)
    return response.json()

# Основной pipeline
notion = NotionClient(auth=NOTION_TOKEN)
drafts = notion.databases.query(DATABASE_ID, filter={"property": "Status", "equals": "ready_habr"})

for draft in drafts["results"]:
    content = extract_notion_content(draft)
    issues = validate_habr_syntax(content)
    if not issues:
        schedule_habr_post(draft["title"], content, draft["hubs"], draft["publish_at"])
```

**Что автоматизирует:** Валидацию + планирование публикаций на Habr из Notion

---

### 7.3 Reddit AMA Post + Scheduled Response Reminders (Python + PRAW)

**Платформа:** Python + PRAW
**Сложность:** Средняя
**Время настройки:** 1.5–2.5 часа

**Описание:**
Публикует AMA-пост в нужном суб-реддите через PRAW, затем каждые 30 минут проверяет новые вопросы и отправляет Slack-напоминания с текстом вопроса.

**Скрипт:**
```python
import praw
import time
import requests
from datetime import datetime

reddit = praw.Reddit(
    client_id=REDDIT_CLIENT_ID,
    client_secret=REDDIT_CLIENT_SECRET,
    username=REDDIT_USERNAME,
    password=REDDIT_PASSWORD,
    user_agent="AMA-Bot/1.0"
)

def post_ama(subreddit: str, title: str, body: str) -> str:
    sub = reddit.subreddit(subreddit)
    post = sub.submit(title=title, selftext=body, flair_id=AMA_FLAIR_ID)
    return post.id

def check_new_questions(post_id: str, last_checked: float) -> list:
    post = reddit.submission(id=post_id)
    post.comments.replace_more(limit=0)
    new_questions = [
        c for c in post.comments
        if c.created_utc > last_checked
        and c.author != reddit.user.me()
    ]
    return new_questions

def send_slack_reminder(question_text: str, permalink: str):
    payload = {
        "text": f"*Новый вопрос в AMA:*\n{question_text}\n<{permalink}|Ответить>",
        "username": "AMA Bot"
    }
    requests.post(SLACK_WEBHOOK_URL, json=payload)

# Основной цикл
post_id = post_ama("MachineLearning", "I am [Name], [Title]. AMA!", AMA_BODY)
last_checked = time.time()

while True:
    time.sleep(1800)  # 30 минут
    questions = check_new_questions(post_id, last_checked)
    for q in questions:
        send_slack_reminder(q.body[:500], f"https://reddit.com{q.permalink}")
    last_checked = time.time()
```

**Зависимости:** `praw`, `requests`
**Что автоматизирует:** AMA-сессию с напоминаниями о непрочитанных вопросах

---

### 7.4 YouTube Shorts Auto-Clipper: Long Video → 5 Clips (Opus Clip API + YouTube Upload)

**Платформа:** Python + Opus Clip API + YouTube Data API v3
**Сложность:** Продвинутая
**Время настройки:** 3–4 часа

**Описание:**
Загружает длинное видео в Opus Clip (AI определяет 5 лучших клипов для Shorts), ждёт обработки, скачивает и загружает на YouTube как Shorts с автосгенерированными заголовками.

**Скрипт:**
```python
import requests
import time
import anthropic
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

def create_opus_clip(video_url: str) -> str:
    response = requests.post(
        "https://api.opus.pro/v1/clips",
        headers={"Authorization": f"Bearer {OPUS_CLIP_API_KEY}"},
        json={
            "video_url": video_url,
            "clips_count": 5,
            "aspect_ratio": "9:16",
            "add_captions": True,
            "language": "ru"
        }
    )
    return response.json()["task_id"]

def wait_for_clips(task_id: str) -> list[dict]:
    while True:
        status = requests.get(
            f"https://api.opus.pro/v1/clips/{task_id}",
            headers={"Authorization": f"Bearer {OPUS_CLIP_API_KEY}"}
        ).json()
        if status["status"] == "completed":
            return status["clips"]
        time.sleep(60)

def generate_short_title(clip_transcript: str) -> str:
    client = anthropic.Anthropic()
    response = client.messages.create(
        model="claude-haiku-4-5",
        messages=[{"role": "user", "content": f"Clip transcript: {clip_transcript}\nWrite a catchy YouTube Shorts title (max 60 chars). Output only the title."}]
    )
    return response.content[0].text

def upload_short(clip_path: str, title: str, youtube_service):
    body = {
        "snippet": {"title": title, "description": "...", "tags": ["shorts"]},
        "status": {"privacyStatus": "public"}
    }
    media = MediaFileUpload(clip_path, mimetype="video/mp4", resumable=True)
    youtube_service.videos().insert(part="snippet,status", body=body, media_body=media).execute()

# Pipeline
task_id = create_opus_clip(LONG_VIDEO_URL)
clips = wait_for_clips(task_id)
yt = build("youtube", "v3", credentials=YT_CREDENTIALS)
for clip in clips:
    title = generate_short_title(clip["transcript"])
    upload_short(clip["local_path"], title, yt)
```

**Зависимости:** `anthropic`, `google-api-python-client`, `requests`
**Что автоматизирует:** Полный pipeline: длинное видео → 5 Shorts с заголовками

---

## 🇷🇺 Playbooks (≥5)

### RU-1 VC.ru Editorial Submission Queue → Airtable

**Платформа:** Python + VC.ru API + Airtable
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
VC.ru имеет партнёрский API для медиа и компаний с верифицированными аккаунтами. Скрипт читает очередь статей из Airtable, валидирует и отправляет на модерацию VC.ru через API.

**Архитектура:**
```
Airtable (база "VC.ru Queue":
    поля: title, content_html, cover_image_url, tags, status, scheduled_for)
    ↓ фильтр: status="approved" AND scheduled_for <= сегодня
    → VC.ru API (POST /v2.8/entry: title, text, image, subsite_id)
    → Airtable Update (status="published", vcru_url=ответ.url)
    → Slack (уведомление: "Опубликовано на VC.ru: [title]")
```

**Python пример:**
```python
import requests
from pyairtable import Api as AirtableApi

def publish_to_vcru(title: str, content_html: str, cover_url: str, tags: list[str]) -> str:
    headers = {"X-Device-Token": VCRU_API_TOKEN}
    payload = {
        "title": title,
        "text": content_html,
        "attachments": [{"type": "link", "url": cover_url}],
        "subsite_id": VCRU_SUBSITE_ID,  # ID вашей колонки/компании
        "labels": tags
    }
    r = requests.post("https://api.vc.ru/v2.8/entry/create", json=payload, headers=headers)
    return r.json()["result"]["entry"]["url"]
```

**Что автоматизирует:** Очередь публикаций на VC.ru с редакционным контролем через Airtable
**Требование:** Верифицированный аккаунт VC.ru + запрос API-токена через партнёрскую форму

---

### RU-2 Habr Scheduler + Syntax Validator (Python)

(Подробная версия в Section 7, flow 7.2 — включая полный код валидатора и scheduler)

**Дополнение — специфика Habr:**
- Hubs (хабы): публикация только в релевантные хабы (`python`, `machine_learning`, `startup`, etc.) — неправильный выбор снижает reach
- Карма: для публикации без модерации нужна карма ≥ 0; новые аккаунты проходят пре-модерацию
- Черновики: через API можно создавать черновики (`isDraft=true`) и публиковать вручную

**Ключевые параметры Habr API:**
```python
HABR_HUBS_MAP = {
    "python": "278",
    "machine_learning": "215",
    "startup": "98",
    "management": "520"
}
HABR_COMPLEXITY_LEVELS = ["easy", "normal", "hard"]  # уровень статьи
```

---

### RU-3 Teletype / Telegra.ph Batch Creation from Notion (🇷🇺)

**Платформа:** Python + Telegra.ph API + Notion API
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
Telegra.ph — минималистичная платформа для длинных постов в Telegram. Скрипт читает черновики из Notion и создаёт Telegraph-страницы для шеринга в Telegram-каналах.

**Скрипт:**
```python
import requests
from notion_client import Client as NotionClient

def create_telegraph_page(title: str, content_html: str, author: str) -> str:
    """Создаёт страницу на Telegra.ph"""
    # Получить access_token (один раз)
    token_r = requests.post("https://api.telegra.ph/createAccount", json={
        "short_name": author,
        "author_name": author
    })
    access_token = token_r.json()["result"]["access_token"]

    # Конвертировать HTML в Telegraph Node array
    nodes = html_to_telegraph_nodes(content_html)  # custom parser

    page_r = requests.post("https://api.telegra.ph/createPage", json={
        "access_token": access_token,
        "title": title,
        "author_name": author,
        "content": nodes,
        "return_content": False
    })
    return page_r.json()["result"]["url"]

# Batch из Notion
notion = NotionClient(auth=NOTION_TOKEN)
pages = notion.databases.query(DB_ID, filter={"property": "Platform", "equals": "telegraph"})

for page in pages["results"]:
    title = page["properties"]["Name"]["title"][0]["text"]["content"]
    content = extract_notion_blocks_as_html(page["id"])
    url = create_telegraph_page(title, content, AUTHOR_NAME)
    notion.pages.update(page["id"], properties={"telegraph_url": {"url": url}})
    print(f"Created: {url}")
```

**Что автоматизирует:** Массовое создание Telegra.ph страниц из Notion-базы

---

### RU-4 Яндекс.Вебинары Registration → amoCRM Lead

**Платформа:** n8n (или Python) + Яндекс.Вебинары API + amoCRM API
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
При регистрации на вебинар в Яндекс.Вебинарах через webhook создаёт лида в amoCRM с тегом "вебинар" и запускает автоматизацию прогрева.

**Архитектура (n8n):**
```
Яндекс.Вебинары Webhook (event: registration)
    Payload: { "email": "...", "name": "...", "phone": "...", "webinar_title": "..." }
    ↓
HTTP Request (amoCRM API):
    POST /api/v4/leads
    {
      "name": "Участник: {webinar_title}",
      "pipeline_id": PIPELINE_ID,
      "status_id": STATUS_WEBINAR_REGISTERED,
      "_embedded": {
        "contacts": [{ "name": name, "custom_fields_values": [email, phone] }],
        "tags": [{"name": "вебинар-{webinar_id}"}]
      }
    }
    ↓
amoCRM Automation (trigger: tag = "вебинар-*"):
    → SMS за 24ч до вебинара
    → Email через 1 день после вебинара (replay)
```

**Инструменты:** Яндекс.Вебинары (webhook), amoCRM API, n8n
**Что автоматизирует:** Автоматическую квалификацию лидов с вебинаров в CRM

---

### RU-5 Substack → Telegram Channel Auto-Mirror (RSS + Telegram Bot API)

(Подробная Make.com-версия в Section 2, flow 2.2 — ниже нативная Python-версия)

**Платформа:** Python + feedparser + Telegram Bot API
**Сложность:** Начальная
**Время настройки:** 30–45 минут

**Скрипт (cron-based):**
```python
import feedparser
import requests
import sqlite3
from datetime import datetime

TELEGRAM_TOKEN = "YOUR_BOT_TOKEN"
CHANNEL_ID = "@your_channel"  # или числовой ID
SUBSTACK_RSS = "https://yourname.substack.com/feed"

def get_posted_ids() -> set:
    conn = sqlite3.connect("posted.db")
    conn.execute("CREATE TABLE IF NOT EXISTS posts (guid TEXT PRIMARY KEY)")
    return {row[0] for row in conn.execute("SELECT guid FROM posts")}

def mark_posted(guid: str):
    conn = sqlite3.connect("posted.db")
    conn.execute("INSERT OR IGNORE INTO posts VALUES (?)", (guid,))
    conn.commit()

def send_to_telegram(title: str, url: str, summary: str):
    text = f"<b>{title}</b>\n\n{summary[:300]}...\n\n<a href='{url}'>Читать полностью →</a>"
    requests.post(
        f"https://api.telegram.org/bot{TELEGRAM_TOKEN}/sendMessage",
        json={"chat_id": CHANNEL_ID, "text": text, "parse_mode": "HTML"}
    )

feed = feedparser.parse(SUBSTACK_RSS)
posted = get_posted_ids()

for entry in feed.entries:
    if entry.id not in posted:
        send_to_telegram(entry.title, entry.link, entry.summary)
        mark_posted(entry.id)
```

**Что автоматизирует:** Автоматическое зеркало Substack в Telegram-канал (запускается по cron каждые 15 минут)

---

## 🌍 Global Playbooks (≥6)

### GL-1 LinkedIn Comment Farming Automation

> ⚠️ **ToS-Risk:** Автоматические комментарии нарушают LinkedIn Terms of Service (раздел 8.2 "Automated scraping and data harvesting"). LinkedIn активно блокирует аккаунты при обнаружении. Используйте только для изучения, не для продакшена.

**Безопасная альтернатива:** Использовать Taplio или Shield Analytics для определения постов, достойных ручного комментирования. Автоматизировать только напоминания (Slack alert "прокомментируй этот пост"), но не сам комментарий.

**Рекомендуемая архитектура (ToS-safe):**
```
LinkedIn Feed Monitor (RSS / Taplio API)
    → Filter (посты от целевых аккаунтов / с ключевыми словами)
    → Claude Haiku 4.5 (draft comment: 2-3 предложения, добавляющих ценность)
    → Slack (уведомление: "Предложенный комментарий для [пост]: [draft]")
    → [Human approves and posts manually]
```

---

### GL-2 Twitter/X Engagement Bot (Auto-Like/Reply)

> ⚠️ **ToS-Risk:** Twitter/X Terms of Service (раздел 4.b) запрещают "использование автоматизированных средств для взаимодействия с контентом". Аккаунты с ботами блокируются. Для академического изучения только.

**Безопасная альтернатива (ToS-safe):**
```python
# Вместо автолайков — мониторинг + уведомление
import tweepy

def monitor_mentions_and_keywords(keywords: list[str]):
    """Мониторит ключевые слова и уведомляет, НЕ лайкает автоматически"""
    stream = tweepy.StreamingClient(BEARER_TOKEN)
    stream.add_rules([tweepy.StreamRule(f"({' OR '.join(keywords)}) lang:en")])

    class NotifyHandler(tweepy.StreamingClient):
        def on_tweet(self, tweet):
            send_slack_notification(tweet.text, tweet.id)  # человек решает сам

    NotifyHandler(BEARER_TOKEN).filter(tweet_fields=["author_id", "text"])
```

---

### GL-3 Quora Answer → Expert Post Repurpose (Claude + Manual Flow)

**Платформа:** Manual + Claude Sonnet 4.6 + n8n
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
Нет официального Quora API для публикации. Полуавтоматический flow: пишешь ответ на Quora → скрипт через Claude Sonnet 4.6 расширяет его в полноценную статью для LinkedIn/Medium.

**Архитектура:**
```
[Ручной шаг] Скопировать текст Quora-ответа
    → Claude Sonnet 4.6 (expand: Quora answer → LinkedIn article 800 слов):
        - добавить intro/outro
        - структурировать H2 разделы
        - добавить конкретные примеры
        - CTA в конце
    → Notion (сохранить черновик статьи)
    → [Опционально] n8n: Notion new page → Typefully schedule
```

**Prompt для Claude Sonnet 4.6:**
```
Quora answer: {answer_text}
Question: {question}

Expand this into a 800-word LinkedIn article:
1. Hook (provocative question or stat)
2. The problem (2 paragraphs)
3. The answer from your Quora post (expanded with examples)
4. Actionable steps (3 bullets)
5. CTA

Style: expert, first-person, no fluff.
```

**Что автоматизирует:** Repurpose Quora-ответов в длинный экспертный контент

---

### GL-4 Pinterest Expert-SEO Scheduler (Pinterest API)

**Платформа:** n8n + Pinterest API v5
**Сложность:** Средняя
**Время настройки:** 2–3 часа

**Описание:**
Эксперты в нишах (дизайн, кулинария, маркетинг) получают SEO-трафик с Pinterest. Автоматизация: блог-пост → Pinterest Pin с оптимизированным описанием.

**Архитектура:**
```
RSS Trigger (новый блог-пост)
    → HTTP (fetch cover image URL + OG description)
    → Claude Haiku 4.5 (написать Pinterest description: 500 символов + 5 хэштегов)
    → Pinterest API v5 (POST /pins):
    {
        "board_id": "BOARD_ID",
        "title": "{article_title}",
        "description": "{generated_description}",
        "media_source": {"source_type": "image_url", "url": "{cover_image}"},
        "link": "{article_url}",
        "note": "{keywords}"
    }
    → Schedule (оптимальное время: 20:00–22:00 по target timezone)
```

**Инструменты:** RSS, Claude Haiku 4.5, Pinterest API v5, n8n
**Что автоматизирует:** SEO-репост каждой статьи на Pinterest с оптимизированным описанием

---

### GL-5 Course-to-Content: Kajabi → YouTube Shorts + LinkedIn (Claude + Descript)

**Платформа:** Kajabi API + Descript API + Claude Sonnet 4.6 + YouTube API
**Сложность:** Продвинутая
**Время настройки:** 4–6 часов

**Описание:**
Каждый новый модуль курса на Kajabi превращается в 3 YouTube Shorts (ключевые уроки) и 1 LinkedIn-пост через Claude Sonnet 4.6.

**Архитектура:**
```
Kajabi Webhook (new lesson published)
    → Kajabi API (get lesson video URL + transcript)
    → Claude Sonnet 4.6 (выбрать 3 лучших момента: timestamp + insight)
    → Descript API (create project, trim 3 clips at timestamps)
    → Loop (3 клипа):
    │   → Claude Haiku 4.5 (Shorts title ≤ 60 chars)
    │   → YouTube API (upload Short + title + #shorts)
    → Claude Sonnet 4.6 (LinkedIn post: "В новом модуле [название] учу [X,Y,Z]...")
    → LinkedIn API (publish post)
```

**Что автоматизирует:** Репurpose обучающего контента в маркетинговые материалы без ручной работы

---

### GL-6 Reddit Ads Creative A/B Template (Config)

**Платформа:** Reddit Ads API
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Автоматически создаёт A/B тест рекламных объявлений на Reddit через API. Два варианта заголовка и CTA для одного изображения.

**Конфигурация Reddit Ads API:**
```python
import requests

def create_ab_ad_campaign(subreddits: list[str], variants: list[dict]):
    headers = {
        "Authorization": f"Bearer {REDDIT_ADS_TOKEN}",
        "Content-Type": "application/json"
    }

    # Создать Ad Group
    ad_group = requests.post("https://ads-api.reddit.com/api/v2.0/adgroups", headers=headers, json={
        "campaign_id": CAMPAIGN_ID,
        "targeting": {
            "subreddits": subreddits,
            "interests": ["technology", "entrepreneurship"]
        },
        "bid_amount": 0.50,  # CPM bid
        "daily_budget": 20.00
    }).json()

    # Создать 2 варианта объявления (A/B)
    for i, variant in enumerate(variants):
        requests.post("https://ads-api.reddit.com/api/v2.0/ads", headers=headers, json={
            "ad_group_id": ad_group["id"],
            "title": variant["title"],  # A: "Are you [problem]?" / B: "How to [solution]"
            "call_to_action": variant["cta"],
            "media": {"type": "image", "url": variant["image_url"]},
            "destination_url": variant["landing_page"]
        })

# Пример вызова
create_ab_ad_campaign(
    subreddits=["r/entrepreneur", "r/startups"],
    variants=[
        {"title": "Spending 10h/week on manual reports?", "cta": "See How to Automate", "image_url": "...", "landing_page": "..."},
        {"title": "Cut reporting time by 80% with AI", "cta": "Get Free Template", "image_url": "...", "landing_page": "..."}
    ]
)
```

**Что автоматизирует:** Быстрое создание A/B тестов рекламы для thought leadership контента

---

## Appendix: Stats

| # | Название / Flow | Раздел | Платформа | AI-модель | Сложность | ToS-риск |
|---|----------------|--------|-----------|-----------|-----------|----------|
| 1 | Blog → LinkedIn Repurpose + Buffer | n8n 1.1 | n8n | Claude Sonnet 4.6 | Средняя | Нет |
| 2 | LinkedIn Article → Medium + VC.ru | n8n 1.2 | n8n | — | Средняя | Нет |
| 3 | Substack → Twitter/X Thread | n8n 1.3 | n8n | Claude Sonnet 4.6 | Средняя | Нет |
| 4 | Hashnode ↔ Dev.to Cross-Post | n8n 1.4 | n8n | — | Начальная | Нет |
| 5 | Monthly Content Calendar (Notion + AI) | n8n 1.5 | n8n | Claude Sonnet 4.6 | Продвинутая | Нет |
| 6 | Podcast Repurpose (Whisper + Claude) | n8n 1.6 | n8n | Claude Sonnet 4.6 | Продвинутая | Нет |
| 7 | Webinar Post-Attendance Segmentation | n8n 1.7 | n8n | — | Средняя | Нет |
| 8 | Weekly Newsletter Digest (RSS + Claude) | n8n 1.8 | n8n | Claude Sonnet 4.6 | Средняя | Нет |
| 9 | Blog → LinkedIn + Twitter (Gemini 2.5 Flash) | Make 2.1 | Make.com | Gemini 2.5 Flash | Начальная | Нет |
| 10 | Substack → Telegram Mirror | Make 2.2 | Make.com | — | Начальная | Нет |
| 11 | Guest Post Tracker (Airtable + Ahrefs) | Make 2.3 | Make.com | — | Средняя | Нет |
| 12 | Build-in-Public Stripe MRR → Social | Make 2.4 | Make.com | Claude Haiku 4.5 | Средняя | Нет |
| 13 | GitHub Commits → LinkedIn Weekly | Zapier 3.1 | Zapier | AI by Zapier | Средняя | Нет |
| 14 | YouTube Video → Blog Draft (Whisper) | Zapier 3.2 | Zapier | Claude Haiku 4.5 | Средняя | Нет |
| 15 | Reddit Mention Monitor → Slack Queue | Zapier 3.3 | Zapier | — | Начальная | Нет |
| 16 | Beehiiv Referral Auto-Invite | Zapier 3.4 | Zapier | — | Начальная | Нет |
| 17 | Typefully: RSS Blog → LinkedIn Schedule | Native 4.1 | Typefully | Typefully AI | Начальная | Нет |
| 18 | Hypefury: Evergreen Re-Post Flow | Native 4.2 | Hypefury | — | Начальная | Нет |
| 19 | TweetHunter: AutoPlug на вирусные твиты | Native 4.3 | TweetHunter | — | Начальная | Нет |
| 20 | Thread → LinkedIn Carousel (Canva + Claude) | Native 4.4 | Typefully+Canva | Claude Sonnet 4.6 | Средняя | Нет |
| 21 | Webinar Pre-Registration (Zoom + Klaviyo) | Webinar 5.1 | Zoom+Klaviyo | — | Средняя | Нет |
| 22 | StreamYard Multi-Platform Simulcast | Webinar 5.2 | StreamYard | — | Начальная | Нет |
| 23 | Post-Webinar Nurture (Klaviyo native) | Webinar 5.3 | Klaviyo | — | Средняя | Нет |
| 24 | YouTube Chapter Auto-Generator | Webinar 5.4 | Python+YT API | Claude Haiku 4.5 | Средняя | Нет |
| 25 | Podcast RSS → Spotify + Apple + Яндекс | Podcast 6.1 | RSS native | — | Начальная | Нет |
| 26 | Podcast Dynamic Ad Insertion (Megaphone) | Podcast 6.2 | Megaphone | — | Средняя | Нет |
| 27 | Podcast Show Notes Generator (Claude) | Podcast 6.3 | n8n+Claude | Claude Sonnet 4.6 | Продвинутая | Нет |
| 28 | Podcast → Audiogram + Social Clips | Podcast 6.4 | n8n+Descript | Claude Sonnet 4.6 | Продвинутая | Нет |
| 29 | Twitter Thread Generator (Python + Tweepy) | Python 7.1 | Python | Claude Sonnet 4.6 | Начальная | Нет |
| 30 | Habr Scheduler + Syntax Validator | Python 7.2 | Python | — | Средняя | Нет |
| 31 | Reddit AMA + Slack Reminders (PRAW) | Python 7.3 | Python | — | Средняя | Нет |
| 32 | YouTube Shorts Auto-Clipper (Opus Clip) | Python 7.4 | Python | Claude Haiku 4.5 | Продвинутая | Нет |
| 33 | VC.ru Editorial Queue → Airtable | RU-1 | Python | — | Средняя | Нет |
| 34 | Habr Scheduler (full RU details) | RU-2 | Python | — | Средняя | Нет |
| 35 | Teletype / Telegra.ph Batch (Notion) | RU-3 | Python | — | Начальная | Нет |
| 36 | Яндекс.Вебинары → amoCRM Lead | RU-4 | n8n | — | Средняя | Нет |
| 37 | Substack → Telegram Mirror (Python/cron) | RU-5 | Python | — | Начальная | Нет |
| 38 | LinkedIn Comment Farming (BLOCKED) | GL-1 | — | Claude Haiku 4.5 | — | ⚠️ ToS |
| 39 | Twitter/X Auto-Like/Reply Bot (BLOCKED) | GL-2 | Python | — | — | ⚠️ ToS |
| 40 | Quora → LinkedIn Article (Claude) | GL-3 | n8n+Claude | Claude Sonnet 4.6 | Начальная | Нет |
| 41 | Pinterest Expert-SEO Scheduler | GL-4 | n8n | Claude Haiku 4.5 | Средняя | Нет |
| 42 | Kajabi Course → YouTube Shorts + LinkedIn | GL-5 | Python | Claude Sonnet 4.6 | Продвинутая | Нет |
| 43 | Reddit Ads A/B Creative Template | GL-6 | Python | — | Средняя | Нет |

**Итого уникальных flow: 43** (включая 2 с пометкой ToS-risk, описаны как паттерны для понимания рисков + безопасные альтернативы)

**AI-модели использованы:** Claude Sonnet 4.6, Claude Haiku 4.5, Gemini 2.5 Flash, AI by Zapier (Gemini-based)

**Распределение по платформам:**
- n8n: 11 flows (1.1–1.8 + podcast show notes + audiogram + pinterest sub-component)
- Make.com: 4 flows (2.1–2.4)
- Zapier: 4 flows (3.1–3.4)
- Native tools (Typefully/Hypefury/TweetHunter): 4 flows (4.1–4.4)
- Webinar/Streaming: 4 flows (5.1–5.4)
- Podcast: 4 flows (6.1–6.4)
- Custom Python: 4 flows (7.1–7.4)
- 🇷🇺 RU-specific: 5 flows (RU-1 – RU-5)
- 🌍 Global: 6 flows (GL-1 – GL-6, включая 2 ToS-risk)
