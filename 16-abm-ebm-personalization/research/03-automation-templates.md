# ABM / EBM / Personalization — Automation Templates & Playbooks

**Дата исследования:** 2026-04-18
**Контекст:** ABM, EBM / Экспериментирование, Персонализация на сайте
**Цель:** 25+ готовых automation flows, playbooks, config-рецептов по трём поднаправлениям

> **Примечание по Google Optimize:** сервис закрыт в сентябре 2023 года. Его функциональные преемники — Statsig, GrowthBook (OSS), Optimizely, VWO, LaunchDarkly. Все шаблоны в этом документе ориентированы исключительно на актуальные инструменты.

---

## Краткое резюме

Собрано 30 automation-шаблонов и playbook-рецептов по трём поднаправлениям:

- **ABM (Account-Based Marketing):** оркестрация tier-1 аккаунтов через LinkedIn + email + display + прямая почта, intent-сигналы → аудитории, alert-flows, CRM-синхронизация.
- **EBM / Эксперименты:** A/B test pipeline от создания до авто-остановки, feature flag graduated rollout, multi-armed bandit, ClickHouse OSS фреймворк, российские Яндекс.Метрика Эксперименты.
- **Персонализация на сайте:** firmographic swap hero, account-specific landing pages, CDP → Mutiny activation, динамический email, российские Mindbox / Retail Rocket / Flocktory.

Доминирующие платформы: n8n (оркестрация), Mutiny + Clearbit (site personalization), Statsig / GrowthBook (эксперименты), 6sense / Demandbase / Terminus (ABM intent). Reverse-ETL (Hightouch / Census) обеспечивает активацию персон из CDP.

---

## Section 1 — n8n (6 flows)

### 1.1 ABM Target Account List → LinkedIn Matched Audience (HubSpot + LinkedIn)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/ (composite pattern: HubSpot list → LinkedIn API)
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Когда маркетолог помечает компанию в HubSpot как «tier-1 target account», n8n автоматически добавляет её домен в LinkedIn Matched Audience (Company List), запуская точечный таргетинг без ручной выгрузки CSV.

**Архитектура:**
```
HubSpot Webhook (company property: abm_tier = "tier-1")
    → n8n Filter (только новые tier-1)
    → HubSpot API (получить company domain + firmographics)
    → LinkedIn Marketing API
    │   POST /adAudiencesV2  (type: COMPANY, elements: [domain])
    → HubSpot Update (свойство: li_matched_audience_added = true, timestamp)
    → Slack #abm-ops (уведомление: "Acme Corp added to LI audience")
```

**Шаги workflow:**
1. HubSpot Trigger — изменение свойства `abm_tier`
2. Filter Node — только значение `"tier-1"`
3. HTTP Request — `GET /crm/v3/objects/companies/{id}` → domain, industry, headcount
4. HTTP Request — LinkedIn `POST /adAudiencesV2` с `companyUrlMatchRule`
5. HubSpot Update — проставить дату добавления
6. Slack Node — краткое уведомление в канал команды

**Инструменты:** HubSpot CRM, LinkedIn Marketing API (OAuth2), Slack
**Что автоматизирует:** Синхронизацию tier-1 списка в LinkedIn без ручного CSV-экспорта

---

### 1.2 ABM Alert: Tier-1 Account Visited Pricing Page → Slack (6sense Webhook)

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/ (6sense webhook pattern)
**Сложность:** Начальная / Средняя
**Время настройки:** 30–60 минут

**Описание:**
6sense отправляет webhook при high-intent событии (просмотр страницы /pricing или /demo аккаунтом из tier-1 списка). n8n обогащает данные из HubSpot и формирует структурированный алерт в Slack с одной кнопкой «Open in HubSpot».

**Архитектура:**
```
6sense Webhook (event: page_visit, page_path: "/pricing", account_tier: "1")
    → n8n Webhook Node (POST receiver)
    → HubSpot API (поиск компании по домену → получить owner, stage, deal value)
    → Slack Block Kit Message
    │   Поля: компания, domain, visit_time, page, HubSpot owner, deal stage
    │   Action button: "Open in HubSpot"
    → HubSpot Activity Log (создать activity: "intent visit — pricing page")
```

**Шаги workflow:**
1. Webhook Trigger — принять POST от 6sense
2. Parse body — извлечь `account_domain`, `page_url`, `timestamp`
3. HubSpot Search — найти компанию по `domain`
4. Slack — `chat.postMessage` с Block Kit (formatted alert)
5. HubSpot — `POST /crm/v3/objects/notes` (activity log)

**Инструменты:** 6sense, n8n Webhook, HubSpot, Slack Block Kit
**Что автоматизирует:** Real-time signal routing: ABM intent → sales alert

---

### 1.3 ABM + CRM Bidirectional: HubSpot Target Account → Demandbase Sync

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/ (Demandbase REST API pattern)
**Сложность:** Средняя
**Время настройки:** 1.5–3 часа

**Описание:**
Двусторонняя синхронизация: когда в HubSpot появляется новый target account (или обновляется tier), n8n передаёт запись в Demandbase Account Watch List. Обратно — Demandbase engagement score подтягивается в HubSpot custom property каждые 4 часа.

**Архитектура:**
```
[Направление 1 — HubSpot → Demandbase]
HubSpot Webhook (deal/company abm_tier changed)
    → n8n HTTP Request
    │   PUT /v3/account-watch-lists/{listId}/accounts
    │   payload: { domain, tier, salesOwner }
    → HubSpot Update (demandbase_synced_at = now())

[Направление 2 — Demandbase → HubSpot, каждые 4 часа]
Schedule Trigger (cron: 0 */4 * * *)
    → Demandbase API GET /v3/account-engagement-scores
    → Loop по аккаунтам
    → HubSpot PATCH /crm/v3/objects/companies/{id}
    │   { demandbase_score, demandbase_intent_level }
```

**Инструменты:** HubSpot, Demandbase API v3, n8n Schedule
**Что автоматизирует:** Синхронизацию списков и enrichment engagement-скоров в обе стороны

---

### 1.4 Intent-Based Ad Retargeting: Bombora Surge → DV360 Audience

**Платформа:** n8n
**Источник:** https://n8n.io/workflows/ (Bombora + DV360 pattern)
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2–4 часа

**Описание:**
Еженедельно Bombora Company Surge API возвращает список доменов с высоким surge-score по выбранным темам. n8n переводит домены в Customer Match список Google DV360, запуская display-ретаргетинг по аккаунтам с активным интентом.

**Архитектура:**
```
Schedule Trigger (cron: 0 6 * * MON)
    → Bombora Surge API
    │   GET /surge/weekly?topics=["B2B Marketing Analytics","ABM"]&minScore=60
    → Filter (score >= 70 → tier-A, 60–69 → tier-B)
    → DV360 API
    │   PATCH /firstAndThirdPartyAudiences/{audienceId}
    │   membersConfig: { domainMatchConfig: [domain, ...] }
    → BigQuery (append surge log: domain, score, week, audience_tier)
    → Slack #paid-media ("Bombora sync done: 142 tier-A, 89 tier-B")
```

**Шаги workflow:**
1. Schedule Trigger (Monday 06:00)
2. HTTP Request — Bombora `/surge/weekly` с topic filter
3. Split по tier (A/B) с IF Node
4. DV360 Audience Update (два отдельных HTTP Request узла)
5. BigQuery Append (лог для атрибуции)
6. Slack summary

**Инструменты:** Bombora, Google DV360 API, BigQuery, Slack
**Что автоматизирует:** Еженедельную активацию intent-данных в display-кампаниях

---

### 1.5 Account-Specific Landing Page Dynamic Creation (Mutiny + n8n)

**Платформа:** n8n
**Источник:** https://docs.mutinyhq.com/api/ + n8n HTTP nodes
**Сложность:** Средняя
**Время настройки:** 1.5–2.5 часа

**Описание:**
Когда sales-менеджер открывает сделку в HubSpot (или нажимает кнопку в Slack), n8n через Mutiny API создаёт персонализированную landing page под конкретный аккаунт: вставляет название компании, логотип, кейс из той же отрасли и прямую ссылку на calendar booking.

**Архитектура:**
```
HubSpot Workflow Action (deal stage → "Proposal") 
    OR Slack Slash Command (/create-page [account_name])
    → n8n Webhook
    → HubSpot API (получить: company name, industry, logo_url, owner)
    → Clearbit Enrichment (дополнить: tech stack, headcount, funding)
    → Mutiny API
    │   POST /experiences
    │   {
    │     name: "Acme Corp — Q2 Proposal",
    │     segments: [{ domain: "acme.com" }],
    │     changes: [
    │       { selector: "h1", content: "Built for Acme's growth" },
    │       { selector: ".logo-slot", content: logo_url },
    │       { selector: ".case-study", content: industry_case_study_url }
    │     ]
    │   }
    → HubSpot Update (custom_landing_page_url = mutiny_url)
    → Slack (уведомление менеджеру с прямой ссылкой)
```

**Инструменты:** HubSpot, Clearbit, Mutiny API, Slack
**Что автоматизирует:** Создание account-specific landing pages без ручной работы дизайнера

---

### 1.6 Post-Experiment Reporting: Statsig → Slack + Notion (Webhook)

**Платформа:** n8n
**Источник:** https://docs.statsig.com/http-api + n8n
**Сложность:** Начальная / Средняя
**Время настройки:** 45–90 минут

**Описание:**
Когда Statsig фиксирует statistical significance или эксперимент достигает max duration, webhook запускает n8n: формирует человекочитаемый отчёт, постит в Slack #experiments и создаёт страницу в Notion с результатами, решением и next action.

**Архитектура:**
```
Statsig Webhook (event: experiment_concluded / stat_sig_reached)
    → n8n Webhook Node
    → Parse payload:
    │   experiment_name, winner_variant, lift %, p_value, sample_size
    → Slack #experiments
    │   Block Kit: название, победитель, лифт, уверенность, ссылка в Statsig
    → Notion API
    │   POST /pages (в БД "Experiment Results")
    │   { name, status: "concluded", winner, lift, p_value, date, decision: "" }
    → Statsig API (GET full results → append to Notion body as table)
```

**Инструменты:** Statsig, Slack Block Kit, Notion API
**Что автоматизирует:** Автоматическую публикацию результатов экспериментов в командные каналы

---

## Section 2 — Make.com (3 сценария)

### 2.1 Experiment Backlog → Airtable Priority Sort (Make)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/templates + Airtable integration
**Сложность:** Начальная
**Время настройки:** 60–90 минут

**Описание:**
Каждую неделю Make.com сценарий собирает все гипотезы из Airtable «Experiment Backlog», рассчитывает PIE-score (Potential × Importance × Ease) по заполненным полям и сортирует таблицу, выставляя поле `priority_rank`. Топ-3 гипотезы постятся в Slack.

**Архитектура:**
```
Schedule Trigger (Make) → каждый понедельник 09:00
    → Airtable: Search Records (status = "backlog", all fields)
    → Iterator → для каждой записи:
    │   Calculate PIE = (potential + importance + ease) / 3
    │   Store in array
    → Sort Array (by PIE score desc)
    → Airtable: Update Record (поле priority_rank для каждой)
    → Slice: топ-3
    → Slack: postMessage #experiments (formatted top-3 list)
```

**Модули Make:** Schedule, Airtable Search, Iterator, Math, Sort Array, Airtable Update, Slack
**Что автоматизирует:** Еженедельную приоритизацию гипотез без ручной сортировки

---

### 2.2 Feature Flag → Gradual Rollout with Kill Switch (PagerDuty + LaunchDarkly)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/launchdarkly + PagerDuty
**Сложность:** Средняя
**Время настройки:** 1.5–2.5 часа

**Описание:**
Сценарий реализует graduated rollout (10% → 50% → 100%) с автоматическим kill switch: если PagerDuty регистрирует инцидент с тегом флага, Make.com немедленно откатывает процент до 0%.

**Архитектура:**
```
[Graduated rollout — schedule driven]
Schedule (T+0): LaunchDarkly PATCH rolloutWeights = 10%
Schedule (T+24h): rolloutWeights = 50%
Schedule (T+72h): rolloutWeights = 100%
    → Slack #releases (каждый шаг)

[Kill switch — event driven]
PagerDuty Webhook (incident triggered, service_name contains flag_key)
    → Make Filter: severity = "high" OR "critical"
    → LaunchDarkly PATCH rolloutWeights = 0%
    → Slack #incidents ("ROLLBACK: flag X set to 0%")
    → PagerDuty: add note to incident ("Flag rolled back by automation")
```

**Инструменты:** LaunchDarkly REST API, PagerDuty Webhooks, Slack, Make.com Scheduler
**Что автоматизирует:** Безопасный постепенный rollout с автоматическим откатом при инциденте

---

### 2.3 Personalization CDP: Segment Personas → Mutiny Activation (Reverse-ETL via Make)

**Платформа:** Make.com
**Источник:** https://www.make.com/en/integrations/segment + Mutiny API
**Сложность:** Средняя
**Время настройки:** 1.5–3 часа

**Описание:**
Segment Personas вычисляет compute traits (например, «enterprise_buyer» или «feature_heavy_user»). Make.com каждые 6 часов подтягивает аудитории из Segment API и передаёт их в Mutiny Segments для активации site-персонализации — без написания кода.

**Архитектура:**
```
Schedule Trigger (каждые 6 часов)
    → Segment Profiles API
    │   GET /v1/spaces/{spaceId}/audiences
    │   filter: trait = "enterprise_buyer", updated_since = last_run
    → Iterator по profiles (anonymousId, traits, company domain)
    → Mutiny API
    │   POST /segments/{segmentId}/members
    │   { identifier: { domain }, traits: { persona, industry, plan_type } }
    → Datastore Make (сохранить last_run timestamp)
    → Slack #personalization (summary: "N accounts synced to Mutiny segment X")
```

**Инструменты:** Segment Profiles API, Mutiny API, Make.com Datastore
**Что автоматизирует:** Reverse-ETL из CDP в site-персонализацию без data engineering

---

## Section 3 — Zapier (3 flow)

### 3.1 ABM Orchestration: Tier-1 Accounts → LI + Email + Direct Mail (Terminus Recipe via Zapier)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/terminus/integrations + https://zapier.com/apps/hubspot/integrations
**Сложность:** Средняя / Продвинутая
**Время настройки:** 2–3 часа

**Описание:**
Составной Zap: когда HubSpot deal stage переходит в «ABM Nurture», автоматически запускаются три параллельных канала — LinkedIn Sponsored Content (через Terminus), email sequence (через Outreach), прямая почта (через Sendoso).

**Архитектура:**
```
Trigger: HubSpot Deal Stage → "ABM Nurture"
    → Zapier Formatter (извлечь company domain, contact name, owner email)
    → Paths by Zapier (3 параллельных ветки):
    │
    ├── Path A: Terminus
    │   POST /v1/accounts (добавить в ABM campaign)
    │   → enable LinkedIn Sponsored Content для аккаунта
    │
    ├── Path B: Outreach.io
    │   POST /prospects (создать prospect)
    │   POST /sequences/{id}/sequenceStates (добавить в email sequence)
    │
    └── Path C: Sendoso
        POST /touches (триггер прямой почты: branded gift / handwritten note)
        payload: { recipient_name, company, address (from HubSpot) }
```

**Инструменты:** HubSpot, Terminus API, Outreach.io, Sendoso, Zapier Paths
**Что автоматизирует:** Запуск мультиканального ABM nurture с одного триггера в CRM

---

### 3.2 6sense Intent → RollWorks Display (Native Integration Zap)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/6sense/integrations + RollWorks
**Сложность:** Начальная / Средняя
**Время настройки:** 45–60 минут

**Описание:**
6sense предоставляет Zapier-триггер «New Intent Signal». Когда домен из tier-1/tier-2 списка показывает buying stage ≥ «Decision», Zap добавляет его в RollWorks Account Group, включая display-ретаргетинг немедленно.

**Архитектура:**
```
6sense Trigger: New Intent Signal
    (domain, buying_stage, intent_score, keywords)
    → Zapier Filter: buying_stage IN ["Decision","Purchase"] AND intent_score > 70
    → Zapier Formatter: extract domain
    → RollWorks: Add Account to Group
    │   Account Group: "High-Intent — Decision Stage"
    → HubSpot: Update Company Property
    │   { rollworks_activated: true, activation_date: now() }
    → Slack: post to #abm-ops (domain, stage, score)
```

**Инструменты:** 6sense, RollWorks, HubSpot, Slack
**Что автоматизирует:** Немедленную активацию display по intent-сигналу без ручного вмешательства

---

### 3.3 Adobe Target → Segment Persona Sync (Zapier + Segment Track)

**Платформа:** Zapier
**Источник:** https://zapier.com/apps/adobe-target/integrations + Segment
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Когда пользователь попадает в winner-вариант Adobe Target (activity decision), Zap отправляет `track` событие в Segment с именем эксперимента и вариантом. Это позволяет строить персоны по поведению в A/B тестах и использовать их в Mutiny / email-персонализации.

**Архитектура:**
```
Adobe Target Trigger: Activity Decision Made
    (activityId, experienceName, visitorId, variantName)
    → Zapier Formatter:
    │   map visitorId → anonymousId / userId
    │   map variantName → trait value
    → Segment: Track Event
    │   event: "Experiment Variant Assigned"
    │   properties: {
    │     experiment_id, experiment_name,
    │     variant_id, variant_name
    │   }
    → Segment: Identify (если userId известен)
    │   traits: { last_experiment: name, last_variant: variant_name }
```

**Инструменты:** Adobe Target, Segment Track API, Zapier Formatter
**Что автоматизирует:** Bridging A/B data → CDP personas для downstream-персонализации

---

## Section 4 — Platform-native (8 конфигураций)

### 4.1 Site Personalization: Firmographic → Swap Hero (Mutiny + Clearbit Reveal)

**Платформа:** Mutiny (native)
**Источник:** https://docs.mutinyhq.com/experiences/segments
**Сложность:** Начальная
**Время настройки:** 30 минут

**Описание:**
Mutiny нативно интегрируется с Clearbit Reveal. Создаётся Experience без кода: если посетитель принадлежит к enterprise (>500 сотрудников), меняется hero-текст, CTA и social proof section.

**Конфигурация Mutiny:**
```yaml
experience:
  name: "Enterprise Hero Swap"
  segment:
    source: clearbit_reveal
    rules:
      - field: employees
        operator: greater_than
        value: 500
  changes:
    - selector: "h1.hero-headline"
      content: "Scale your GTM motion across 500+ person teams"
    - selector: ".hero-cta"
      content: "Book an Enterprise Demo"
      href: "/demo?plan=enterprise"
    - selector: ".social-proof"
      content: "<enterprise logo strip>"
  goal: demo_requested
  traffic_split: 50   # A/B против контрольной группы
```

**Что автоматизирует:** Мгновенную персонализацию homepage по firmographic-признаку без кода

---

### 4.2 Personalized Pricing Page by Industry (Mutiny + HubSpot Industry Property)

**Платформа:** Mutiny (native)
**Источник:** https://docs.mutinyhq.com/integrations/hubspot
**Сложность:** Начальная / Средняя
**Время настройки:** 45–60 минут

**Описание:**
Mutiny интегрируется с HubSpot: если у посетителя есть cookied HubSpot contact ID (known visitor), свойство `industry` из HubSpot используется для кастомизации pricing page — показывать релевантные use case, правильные тарифы и отраслевые testimonials.

**Конфигурация Mutiny:**
```yaml
experience:
  name: "Industry-Specific Pricing"
  segment:
    source: hubspot
    rules:
      - field: industry
        operator: in
        value: ["Financial Services", "Healthcare", "SaaS"]
  changes:
    - selector: ".pricing-tagline"
      content_map:
        "Financial Services": "Compliance-ready analytics for FinServ teams"
        "Healthcare": "HIPAA-aligned analytics for healthcare orgs"
        "SaaS": "Built for product-led growth teams"
    - selector: ".testimonial-block"
      content_map:
        "Financial Services": "<FinServ customer quote>"
        "SaaS": "<SaaS customer quote>"
```

**Что автоматизирует:** Динамическую персонализацию pricing по отрасли из CRM

---

### 4.3 A/B Test Result Auto-Apply: Winning Variant → 100% (Optimizely Config)

**Платформа:** Optimizely Web Experimentation (native)
**Источник:** https://docs.developers.optimizely.com/web-experimentation/docs/rest-api-overview
**Сложность:** Средняя
**Время настройки:** 1 час

**Описание:**
Optimizely Stats Engine детектирует статистическую значимость. Через Optimizely REST API + webhook можно автоматически переключить победителя на 100% трафика и приостановить эксперимент.

**Config (webhook handler — Python, вызывается из CI/CD или n8n):**
```python
import requests

OPTIMIZELY_TOKEN = "Bearer <token>"
PROJECT_ID = "<project_id>"

def auto_apply_winner(experiment_id: str, winner_variation_id: str):
    """Устанавливает winning variation на 100% трафика."""
    # 1. Получить текущий эксперимент
    exp = requests.get(
        f"https://api.optimizely.com/v2/experiments/{experiment_id}",
        headers={"Authorization": OPTIMIZELY_TOKEN}
    ).json()

    # 2. Установить winner на 100%, остальные на 0
    for v in exp["variations"]:
        v["weight"] = 10000 if v["variation_id"] == winner_variation_id else 0

    # 3. Обновить + остановить
    requests.patch(
        f"https://api.optimizely.com/v2/experiments/{experiment_id}",
        headers={"Authorization": OPTIMIZELY_TOKEN},
        json={"variations": exp["variations"], "status": "paused"}
    )
```

**Что автоматизирует:** Прекращение потерь конверсии после достижения стат. значимости

---

### 4.4 Feature Flag Rollout: 10% → 50% → 100% Graduated (LaunchDarkly Config)

**Платформа:** LaunchDarkly (native REST API)
**Источник:** https://apidocs.launchdarkly.com/tag/Feature-flags
**Сложность:** Начальная / Средняя
**Время настройки:** 30–60 минут

**Описание:**
Программируемый graduated rollout через LaunchDarkly API. Можно встроить в CI/CD pipeline или вызвать из n8n/Make.

**Config (shell/curl — запускается CI шагами с задержкой):**
```bash
LD_API_TOKEN="<token>"
PROJECT_KEY="my-project"
FLAG_KEY="new-checkout-flow"
ENV_KEY="production"

patch_rollout() {
  local WEIGHT=$1  # 0–100000 (LaunchDarkly использует basis points)
  curl -s -X PATCH \
    "https://app.launchdarkly.com/api/v2/flags/${PROJECT_KEY}/${FLAG_KEY}" \
    -H "Authorization: ${LD_API_TOKEN}" \
    -H "Content-Type: application/json; domain-model=launchdarkly.semanticpatch" \
    -d "{
      \"environmentKey\": \"${ENV_KEY}\",
      \"instructions\": [{
        \"kind\": \"updateFallthroughVariationOrRollout\",
        \"rolloutWeights\": {
          \"<variation_key_on>\": ${WEIGHT},
          \"<variation_key_off>\": $((100000 - WEIGHT))
        }
      }]
    }"
}

# CI steps с задержкой (через GitHub Actions scheduled workflow):
# Day 0: patch_rollout 10000   (10%)
# Day 1: patch_rollout 50000   (50%)
# Day 3: patch_rollout 100000  (100%)
```

**Что автоматизирует:** Безопасное постепенное раскатывание фичи с контролируемыми шагами

---

### 4.5 Statsig Experiment Auto-Stop on Stat-Sig (Statsig Config)

**Платформа:** Statsig (native + webhook)
**Источник:** https://docs.statsig.com/http-api#experiments
**Сложность:** Начальная
**Время настройки:** 20–30 минут

**Описание:**
Statsig поддерживает auto-stop нативно (настройка `auto_expose_when_sig`). Дополнительно — webhook, который срабатывает при достижении significance, позволяя запустить downstream-автоматизацию.

**Конфигурация эксперимента (API payload):**
```json
{
  "name": "homepage_cta_v2",
  "description": "Test new CTA copy",
  "id_type": "userID",
  "groups": [
    { "name": "Control", "size": 50, "parameter_values": { "cta_text": "Get Started" } },
    { "name": "Treatment", "size": 50, "parameter_values": { "cta_text": "Start Free Trial" } }
  ],
  "allocation": 10,
  "primary_metrics": [{ "name": "cta_click", "type": "event_count_per_user" }],
  "target_duration": 14,
  "auto_conclude_on_significance": true,
  "significance_level": 0.05,
  "webhooks": {
    "on_conclude": "https://n8n.mycompany.com/webhook/statsig-conclude"
  }
}
```

**Что автоматизирует:** Автоматическое завершение теста без ручного мониторинга p-value

---

### 4.6 GrowthBook OSS Experiment Pipeline (Config + CI)

**Платформа:** GrowthBook (open-source, self-hosted)
**Источник:** https://docs.growthbook.io/lib/build-your-own + https://github.com/growthbook/growthbook
**Сложность:** Средняя / Продвинутая
**Время настройки:** 3–6 часов (включая self-host)

**Описание:**
GrowthBook — полностью open-source A/B testing платформа. Эксперименты описываются как code (YAML/JSON), данные читаются из BigQuery/Snowflake/ClickHouse, анализ выполняется в Python (statsmodels). Подходит для команд, которым нужен full control без vendor lock-in.

**Feature definition (JSON SDK payload):**
```json
{
  "features": {
    "checkout_v2": {
      "defaultValue": false,
      "rules": [
        {
          "variations": [false, true],
          "weights": [0.5, 0.5],
          "key": "checkout_experiment",
          "trackingKey": "checkout_v2_exp",
          "coverage": 0.2
        }
      ]
    }
  }
}
```

**CI Pipeline (GitHub Actions):**
```yaml
name: GrowthBook Sync
on:
  push:
    paths: ["experiments/**/*.json"]
jobs:
  sync:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Push features to GrowthBook
        run: |
          curl -X PUT $GROWTHBOOK_API_HOST/api/v1/features \
            -H "Authorization: Bearer $GROWTHBOOK_SECRET_KEY" \
            -d @experiments/features.json
```

**Что автоматизирует:** GitOps-подход к experimentation: эксперименты как код с CI-деплоем

---

### 4.7 CRO Test: Copy Variant Generator → VWO Launch (Claude Sonnet 4.6 + VWO API)

**Платформа:** VWO (native API) + Claude claude-sonnet-4-6
**Источник:** https://developers.vwo.com/reference/create-test + Anthropic API
**Сложность:** Средняя
**Время настройки:** 1–2 часа

**Описание:**
Claude claude-sonnet-4-6 генерирует 3–5 вариантов копирайта (headlines, CTA, value props) для CRO-теста, затем Python-скрипт автоматически создаёт A/B test в VWO через REST API.

**Скрипт (Python):**
```python
import anthropic, requests, json

# 1. Генерация вариантов через Claude claude-sonnet-4-6
client = anthropic.Anthropic()
msg = client.messages.create(
    model="claude-sonnet-4-6",
    messages=[{
        "role": "user",
        "content": (
            "Generate 4 A/B test copy variants for a SaaS homepage hero section. "
            "Target: B2B marketing teams, 50–500 employees. "
            "Format: JSON array [{headline, subtext, cta_text}]"
        )
    }]
)
variants = json.loads(msg.content[0].text)

# 2. Создание теста в VWO
vwo_payload = {
    "name": "Homepage Hero Copy Test — Q2",
    "type": "VISUAL_AB",
    "urls": [{"type": "EQUAL_TO", "value": "https://mysite.com/"}],
    "variations": [
        {"name": v["headline"][:40], "changes": json.dumps(v)}
        for v in variants
    ],
    "primaryMetric": { "metricIdentifier": "REVENUE", "type": "CONVERSION" }
}
resp = requests.post(
    "https://app.vwo.com/api/v2/accounts/{accountId}/tests",
    headers={"token": "<VWO_API_TOKEN>", "Content-Type": "application/json"},
    json=vwo_payload
)
print("Test created:", resp.json()["data"]["id"])
```

**Что автоматизирует:** Генерацию копирайт-вариантов + создание A/B теста в VWO без ручного ввода

---

### 4.8 Adobe Target mbox Integration (at.js v2 Config)

**Платформа:** Adobe Target (native)
**Источник:** https://developer.adobe.com/target/implement/client-side/atjs/atjs-functions/targetpageparamsall/
**Сложность:** Начальная / Средняя
**Время настройки:** 1–2 часа

**Описание:**
at.js v2 конфигурация для ABM-персонализации: передача firmographic-параметров (из Clearbit или first-party CDP) в Target mbox для активации account-specific experiences.

**Конфигурация at.js v2:**
```javascript
// В глобальном JS до загрузки at.js
window.targetPageParamsAll = function () {
  // Clearbit Reveal или собственный CDP
  const firmographics = window.__FIRMOGRAPHICS__ || {};
  return {
    "account.domain":    firmographics.domain     || "unknown",
    "account.industry":  firmographics.industry   || "unknown",
    "account.employees": firmographics.employees  || 0,
    "account.tier":      firmographics.abm_tier   || "none",
    "account.revenue":   firmographics.revenue    || "unknown",
    "visitor.persona":   firmographics.persona    || "generic"
  };
};

// Adobe Target загружает activity по этим параметрам
// Activity в Target UI: audience = "account.tier = tier-1"
// → показывает enterprise experience
```

**Что автоматизирует:** Подачу ABM-контекста в Adobe Target для server-side и client-side персонализации

---

## Section 5 — Reverse-ETL for Personalization (Hightouch / Census) (3 flow)

### 5.1 Segment Personas → Mutiny Activation (Hightouch Reverse-ETL)

**Платформа:** Hightouch
**Источник:** https://hightouch.com/docs/destinations/mutiny
**Сложность:** Начальная / Средняя
**Время настройки:** 1–2 часа

**Описание:**
Hightouch читает Segment Personas аудитории из BigQuery / Snowflake (куда Segment пишет) и синхронизирует их в Mutiny Segments каждые 6 часов. Это канонический reverse-ETL паттерн: CDP → site personalization без кода.

**Hightouch Sync Config:**
```yaml
# hightouch-sync.yaml
source:
  type: bigquery
  model: |
    SELECT
      anonymous_id,
      domain,
      persona_name,
      industry,
      plan_type,
      last_seen_at
    FROM segment_personas.audiences
    WHERE persona_name = 'enterprise_buyer'
      AND last_seen_at > TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL 30 DAY)

destination:
  type: mutiny
  segment_id: "seg_enterprise_buyers"
  identifier_field: domain
  trait_fields:
    - industry
    - plan_type

sync:
  frequency: "0 */6 * * *"   # каждые 6 часов
  mode: upsert
```

**Что автоматизирует:** Поддержку актуальности Mutiny сегментов из CDP-данных без ETL-кода

---

### 5.2 Account-Level Engagement Score: Demandbase → HubSpot (Census Reverse-ETL)

**Платформа:** Census
**Источник:** https://www.getcensus.com/integrations/hubspot
**Сложность:** Начальная / Средняя
**Время настройки:** 1–1.5 часа

**Описание:**
Demandbase пишет engagement score в BigQuery/Snowflake через data connector. Census каждый час синхронизирует это значение в HubSpot Company custom property `demandbase_engagement_score`, делая его доступным для segmentation, workflows и sales-alerts.

**Census Sync Config:**
```yaml
source:
  type: snowflake
  model: |
    SELECT
      account_domain,
      engagement_score,
      intent_level,        -- "Low" | "Medium" | "High"
      trending_topics,
      last_updated
    FROM demandbase.account_scores
    WHERE last_updated > DATEADD(hour, -1, CURRENT_TIMESTAMP())

destination:
  type: hubspot
  object: company
  match_field: domain
  fields:
    - source: engagement_score
      destination: demandbase_engagement_score
    - source: intent_level
      destination: demandbase_intent_level
    - source: trending_topics
      destination: demandbase_trending_topics

sync:
  frequency: "0 * * * *"   # ежечасно
  mode: update_only
```

**Что автоматизирует:** Real-time обогащение HubSpot компаний ABM engagement данными

---

### 5.3 Dynamic Email: Klaviyo Smart Sending + Persona-Based Content (Hightouch + Klaviyo)

**Платформа:** Hightouch → Klaviyo
**Источник:** https://hightouch.com/docs/destinations/klaviyo
**Сложность:** Средняя
**Время настройки:** 1.5–3 часа

**Описание:**
Hightouch синхронизирует persona-трейты из CDP в Klaviyo Profile Properties. Klaviyo Flow использует эти свойства для условного показа контентных блоков: enterprise-пользователь видит case study крупного клиента, SMB — quick-start guide. Smart Sending настраивается по persona_send_hour (оптимальное время из CDP).

**Hightouch → Klaviyo Sync:**
```yaml
source:
  type: bigquery
  model: |
    SELECT
      email,
      persona_name,           -- "enterprise_champion" | "smb_owner" | "technical_evaluator"
      preferred_content_type, -- "case_study" | "how_to" | "roi_calculator"
      optimal_send_hour,      -- 9 | 10 | 11 ... (из ML модели engagement)
      industry,
      company_size_bucket     -- "1-50" | "51-500" | "500+"
    FROM cdp_personas.email_audience

destination:
  type: klaviyo
  object: profile
  match_field: email
  fields:
    - persona_name → PersonaName
    - preferred_content_type → PreferredContentType
    - optimal_send_hour → OptimalSendHour
    - industry → Industry
    - company_size_bucket → CompanySizeBucket
```

**Klaviyo Flow Logic (условные блоки):**
```
Flow Trigger: "Weekly Newsletter"
    → Smart Send Time: {{ profile.OptimalSendHour }}
    → Email Body:
        {% if profile.PersonaName == "enterprise_champion" %}
          [Enterprise Case Study Block]
        {% elif profile.PersonaName == "technical_evaluator" %}
          [API Docs + Technical Deep Dive Block]
        {% else %}
          [Default SMB Getting Started Block]
        {% endif %}
```

**Что автоматизирует:** Персонализацию email-контента по CDP-персоне с оптимальным временем отправки

---

## Section 6 — ABM Platform-Native (4 конфигурации)

### 6.1 ABM Orchestration Full Recipe: Terminus Multi-Channel Campaign

**Платформа:** Terminus
**Источник:** https://terminus.com/platform/account-hub/ + Terminus Campaign Builder
**Сложность:** Средняя
**Время настройки:** 2–4 часа

**Описание:**
Terminus Campaign Builder позволяет настроить coordinated playbook: один аккаунт одновременно видит LinkedIn ads, programmatic display и получает email — с координацией частоты и бюджета на уровне account, не impression.

**Terminus Playbook Config:**
```yaml
# Terminus ABM Playbook — Tier-1 Enterprise
campaign:
  name: "Tier-1 Q2 2026 Pipeline Push"
  account_list: "HubSpot Tier-1 — Import"
  budget_per_account_monthly: 500

channels:
  linkedin_ads:
    enabled: true
    ad_set: "Enterprise Decision Maker — Q2"
    frequency_cap: 3_per_week
    audiences: [CTO, VP_Engineering, VP_Marketing]

  programmatic_display:
    enabled: true
    dsp: "StackAdapt"
    creatives: ["brand_awareness_300x250", "retarget_demo_728x90"]
    frequency_cap: 5_per_week

  email_advertising:
    enabled: true
    sequence: "Terminus Email — Tier-1 Nurture (6 touches)"

  chat:
    enabled: true
    playbook: "High-Intent Visitor — Route to SDR"

reporting:
  account_engagement_score: true
  pipeline_influenced: true
  crm_sync: hubspot
```

**Что автоматизирует:** Координированный мультиканальный ABM playbook с account-level бюджетированием

---

### 6.2 Demandbase Intent → HubSpot Workflow Trigger

**Платформа:** Demandbase (native CRM connector)
**Источник:** https://support.demandbase.com/hc/en-us/articles/360044193073
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
Demandbase нативно синхронизирует intent signals в HubSpot. Встроенный HubSpot Workflow триггерится на `demandbase_intent_level = "High"`, запускает SDR-задачу и отправляет account в ABM-email sequence.

**HubSpot Workflow Config:**
```
Trigger: Company Property
  demandbase_intent_level = "High"
  AND lifecycle_stage = "Marketing Qualified Lead" (or higher)

Actions:
  1. Create Task: {
       owner: company.hubspot_owner,
       subject: "High Intent Signal — {{company.name}}",
       body: "Demandbase shows High intent. Topics: {{company.demandbase_trending_topics}}",
       due_date: today + 1 business day
     }
  2. Enroll in Sequence: "ABM High-Intent — 5 Touch Email"
  3. Update Property: abm_status = "active_outreach"
  4. Slack: notify #abm-ops with company name + intent data
```

**Что автоматизирует:** Конвертацию intent-сигнала в конкретные sales actions в течение минут

---

### 6.3 6sense Predictive Audience → LinkedIn Campaign Manager Sync

**Платформа:** 6sense (native)
**Источник:** https://support.6sense.com/hc/en-us/articles/360057107174
**Сложность:** Начальная / Средняя
**Время настройки:** 30 минут

**Описание:**
6sense Revenue AI классифицирует аккаунты по buying stage. Встроенная интеграция с LinkedIn Campaign Manager позволяет автоматически синхронизировать аудиторию «Decision/Purchase stage» в Matched Audience без промежуточных шагов.

**6sense Audience Config:**
```yaml
audience:
  name: "6s Decision Stage — LinkedIn Push"
  filters:
    - field: buying_stage
      operator: in
      values: ["Decision", "Purchase"]
    - field: 6sense_score
      operator: greater_than
      value: 70
    - field: segments
      operator: contains
      value: "ICP — Enterprise EMEA"

push_to:
  linkedin_campaign_manager:
    matched_audience_name: "6s High Intent — Decision Stage"
    sync_frequency: daily
    match_type: ACCOUNT  # company-level targeting

notifications:
  on_sync: slack_channel: "#abm-ops"
  on_size_drop_pct: 20  # alert если аудитория уменьшилась >20%
```

**Что автоматизирует:** Daily-обновление LinkedIn аудитории по предиктивным buying stage данным

---

### 6.4 RollWorks Account Journey Automation (Stage-Based)

**Платформа:** RollWorks (native)
**Источник:** https://help.rollworks.com/en/articles/account-journey-stages
**Сложность:** Начальная / Средняя
**Время настройки:** 1–2 часа

**Описание:**
RollWorks Account Journey автоматически перемещает аккаунты между стадиями (Awareness → Consideration → Decision → Customer) на основе engagement-сигналов. На каждой стадии активируется отдельный playbook (ads creative, email, SDR routing).

**RollWorks Journey Config:**
```yaml
journey:
  name: "Enterprise Pipeline Journey"
  
  stages:
    awareness:
      entry_criteria: new_account_in_target_list
      ads: ["brand_awareness_set"]
      exit_criteria: site_visit_OR_ad_engagement_3x
      
    consideration:
      ads: ["product_feature_set", "customer_stories"]
      crm_action: "create_task: research_account"
      exit_criteria: pricing_page_visit OR demo_page_visit
      
    decision:
      ads: ["demo_cta", "free_trial"]
      crm_action: "enroll_sequence: SDR_high_intent"
      slack_alert: "#sdr-team — Decision stage: {{account.name}}"
      exit_criteria: demo_booked OR opportunity_created
      
    customer:
      ads: ["expansion_upsell"]
      crm_action: "move_to_customer_success_sequence"

  reporting:
    velocity_tracking: true   # дни между стадиями
    influenced_pipeline: true
```

**Что автоматизирует:** Автоматическое продвижение аккаунтов по воронке с activation на каждом этапе

---

## Playbooks 🇷🇺 (5 шаблонов)

### RU-1 Mindbox: Персонализация на Основе Событий (Config)

**Платформа:** Mindbox (CDP + marketing automation, Россия)
**Источник:** https://developers.mindbox.ru/docs
**Сложность:** Средняя
**Время настройки:** 2–4 часа

**Описание:**
Mindbox — российский CDP с нативной поддержкой событийной персонализации. Конфигурация: посетитель просмотрел 3+ продукта из одной категории → триггер → персонализированный email + push + web-виджет с релевантными предложениями.

**Конфигурация (Mindbox API + автоматизация):**
```python
# Трекинг события (JS SDK)
mindbox("async", {
    operation: "Website.ViewProduct",
    data: {
        customer: { deviceUUID: "<uuid>" },
        viewProduct: {
            product: { ids: { website: "SKU-123" } },
            category: { ids: { website: "laptops" } }
        }
    }
})

# Автоматизация в Mindbox UI:
# Триггер: операция "Website.ViewProduct" выполнена 3+ раз за сессию
#          в одной категории
# Действия:
#   1. Email (шаблон "Вы смотрели %category%") — через 1 час
#   2. Web push — через 30 минут
#   3. Web-виджет (персонализированный блок) — сразу
#   4. Обновить сегмент "Interested — %category%"
```

**REST API trigger (для backend событий):**
```json
POST https://api.mindbox.ru/v3/operations/async
{
  "deviceUUID": "<uuid>",
  "operation": "Order.Completed",
  "data": {
    "order": {
      "ids": { "website": "ORDER-789" },
      "lines": [{ "product": { "ids": { "website": "SKU-123" } }, "quantity": 1 }]
    }
  }
}
```

**Что автоматизирует:** Event-based омниканальную персонализацию (email + push + web) для российского рынка

---

### RU-2 Retail Rocket: Recommendations Widget (E-com Config)

**Платформа:** Retail Rocket (рекомендательный движок, Россия)
**Источник:** https://retailrocket.ru/documentation/
**Сложность:** Начальная
**Время настройки:** 1–2 часа

**Описание:**
Retail Rocket — российский лидер рекомендаций для e-com. Интеграция через JS-тег: виджет «Похожие товары», «Вы смотрели», «Купите вместе» встраивается на страницы товара и корзины без backend-кода.

**Интеграция (JS):**
```html
<!-- Базовый трекинг посетителя -->
<script>
(function(r,e,t,a,i,l){r[i]=r[i]||function(){(r[i].q=r[i].q||[]).push(arguments)};
// ... Retail Rocket loader
})(window,document,'script','https://cdn.retailrocket.net/content/javascript/tracking.js','rrApi');
rrApi.setAccount('YOUR_PARTNER_ID');
</script>

<!-- Трекинг просмотра товара -->
<script>
rrApi.view(PRODUCT_ID);
</script>

<!-- Виджет рекомендаций (похожие товары) -->
<div data-retailrocket-markup-block="BLOCK_ID"
     data-retailrocket-product-id="{{ product.id }}">
</div>

<!-- Трекинг добавления в корзину -->
<script>
rrApi.addToBasket(PRODUCT_ID);
</script>

<!-- Трекинг покупки -->
<script>
rrApi.order({
  transaction: ORDER_ID,
  items: [{ id: PRODUCT_ID, qnt: QNT, price: PRICE }]
});
</script>
```

**Email-персонализация (triggered email через Retail Rocket):**
```
Триггеры (настраиваются в UI):
- Брошенная корзина → email через 1 час с товарами из корзины
- Брошенный просмотр → email через 24 часа с просмотренными товарами
- Post-purchase → email через 7 дней с дополняющими товарами
```

**Что автоматизирует:** E-com персонализацию на сайте + triggered email для российских интернет-магазинов

---

### RU-3 Flocktory: Scroll Depth → Exit-Intent Popup (Config)

**Платформа:** Flocktory (Россия — onsite engagement + gamification)
**Источник:** https://ru.flocktory.com/documentation/
**Сложность:** Начальная
**Время настройки:** 30–60 минут

**Описание:**
Flocktory Exchange — инструмент для onsite вовлечения. Конфигурируется через UI: пользователь прокрутил 70% страницы → показать popup с персонализированным оффером. Exit-intent триггерится при движении мыши к закрытию вкладки.

**Конфигурация кампании (Flocktory UI + JS):**
```javascript
// Flocktory JS инициализация (добавить в <head>)
(function(w, d) {
  w['flocktory'] = w['flocktory'] || [];
  // ... loader
}(window, document));

flocktory('addSegmentation', {
  'segment': 'new_visitor',       // или 'returning', 'vip'
  'channel': 'organic'
});

// Triger по scroll depth (70%)
flocktory('trackEvent', {
  'event': 'scroll_depth',
  'value': 70
});

// Exit-intent trigger (встроен в SDK)
// Настройка в UI Flocktory:
// Триггер 1: scroll_depth >= 70% → показать popup "Получите скидку 10%"
//   Условие: сегмент = "new_visitor", страница = product/*
//   Оффер: промокод на email
//
// Триггер 2: exit_intent → показать popup "Подождите!"
//   Условие: корзина не пуста, пользователь > 30 сек на сайте
//   Оффер: "Оформите заказ сейчас — скидка 15%"
```

**Что автоматизирует:** Поведенческие popup-триггеры для удержания посетителей и сбора email

---

### RU-4 Яндекс.Метрика Эксперименты: Goal Setup + Variant Test (API + Cron)

**Платформа:** Яндекс.Метрика (Россия)
**Источник:** https://yandex.ru/dev/metrika/doc/api2/concepts/about.html
**Сложность:** Начальная / Средняя
**Время настройки:** 1–2 часа

**Описание:**
Яндекс.Метрика поддерживает A/B тестирование через «Эксперименты» (на базе Яндекс.Аудитории). Вариант теста определяется по параметру `_ym_ab_test` в URL или через JS. Метрика API позволяет автоматически получать результаты и сравнивать цели между вариантами.

**Настройка эксперимента (JS):**
```javascript
// Определение варианта (hash-based split без cookies)
function getVariant(userId, experimentId) {
  const hash = cyrb53(userId + experimentId) % 100;
  return hash < 50 ? 'control' : 'treatment';
}

// Передача варианта в Яндекс.Метрику
ym(COUNTER_ID, 'params', {
  experiment: {
    id: 'homepage_cta_test_2026q2',
    variant: getVariant(USER_ID, 'homepage_cta')
  }
});

// Трекинг целевого действия
ym(COUNTER_ID, 'reachGoal', 'demo_requested');
```

**Автоматизированный мониторинг (Python cron, ежедневно):**
```python
import requests, json
from datetime import date, timedelta

METRIKA_TOKEN = "<oauth_token>"
COUNTER_ID = "<counter_id>"

def get_goal_conversions(variant_param_filter: str) -> dict:
    resp = requests.get(
        "https://api-metrika.yandex.net/stat/v1/data",
        headers={"Authorization": f"OAuth {METRIKA_TOKEN}"},
        params={
            "id": COUNTER_ID,
            "metrics": "ym:s:goal<GOAL_ID>conversionRate",
            "dimensions": "ym:s:paramsLevel1",
            "filters": f"ym:s:paramsLevel1=='{variant_param_filter}'",
            "date1": str(date.today() - timedelta(days=7)),
            "date2": str(date.today()),
        }
    )
    return resp.json()

control = get_goal_conversions("control")
treatment = get_goal_conversions("treatment")
print(f"Control CVR: {control}, Treatment CVR: {treatment}")
# При достижении stat sig → вручную переключить 100% трафика на winner
```

**Что автоматизирует:** Ежедневный мониторинг результатов A/B теста через Яндекс.Метрика API

---

### RU-5 ClickHouse OSS In-House A/B Framework (Template)

**Платформа:** ClickHouse (open-source, self-hosted — популярен в России)
**Источник:** https://clickhouse.com/docs + https://github.com/Statsig-io/statsig-server-core (reference)
**Сложность:** Продвинутая
**Время настройки:** 4–8 часов

**Описание:**
Полностью собственный A/B фреймворк на ClickHouse: события пишутся в ClickHouse, анализ — SQL + Python (scipy). Используется командами, которые не хотят vendor lock-in или работают в закрытых сетях.

**Схема ClickHouse:**
```sql
-- Таблица назначений вариантов
CREATE TABLE ab_assignments (
    user_id      String,
    experiment   String,
    variant      LowCardinality(String),   -- 'control' | 'treatment'
    assigned_at  DateTime DEFAULT now(),
    context      String DEFAULT ''
) ENGINE = ReplacingMergeTree(assigned_at)
PARTITION BY toYYYYMM(assigned_at)
ORDER BY (experiment, user_id);

-- Таблица событий
CREATE TABLE ab_events (
    user_id    String,
    experiment String,
    event_name String,
    value      Float64 DEFAULT 1.0,
    ts         DateTime DEFAULT now()
) ENGINE = MergeTree()
PARTITION BY toYYYYMM(ts)
ORDER BY (experiment, user_id, ts);

-- Аналитический запрос: конверсия по вариантам
SELECT
    a.variant,
    count(DISTINCT a.user_id)                              AS users,
    countDistinctIf(e.user_id, e.event_name = 'purchase') AS conversions,
    round(conversions / users * 100, 2)                   AS cvr_pct
FROM ab_assignments a
LEFT JOIN ab_events e
    ON a.user_id = e.user_id AND a.experiment = e.experiment
WHERE a.experiment = 'checkout_v2_test'
GROUP BY a.variant;
```

**Python-анализ (scipy z-test):**
```python
from scipy import stats
import clickhouse_driver

client = clickhouse_driver.Client('localhost')
rows = client.execute("""
    SELECT variant, users, conversions FROM (
        -- аналитический запрос выше
    )
""")

control = next(r for r in rows if r[0] == 'control')
treatment = next(r for r in rows if r[0] == 'treatment')

z, p = stats.proportions_ztest(
    [treatment[2], control[2]],
    [treatment[1], control[1]]
)
lift = (treatment[2]/treatment[1] - control[2]/control[1]) / (control[2]/control[1]) * 100
print(f"Lift: {lift:.1f}%, p-value: {p:.4f}, stat_sig: {p < 0.05}")
```

**Что автоматизирует:** Полный in-house experimentation pipeline без внешних SaaS

---

## Playbooks 🌍 (5 шаблонов)

### INTL-1 Abandoned-Browse Personalized Email (Dynamic Yield)

**Платформа:** Dynamic Yield
**Источник:** https://www.dynamicyield.com/lesson/browse-abandonment/
**Сложность:** Начальная / Средняя
**Время настройки:** 1–2 часа

**Описание:**
Dynamic Yield — персонализационный движок от Mastercard. Browse abandonment кампания: пользователь просмотрел 3+ страниц продукта без покупки → через 2 часа получает email с просмотренными товарами + персональные рекомендации.

**Конфигурация кампании:**
```yaml
campaign:
  name: "Browse Abandonment — Personalized"
  type: triggered_email
  
trigger:
  event: product_view
  conditions:
    - min_views: 3
    - time_on_site_min: 120  # секунд
    - no_purchase_in_session: true
  
delay: 7200  # 2 часа после последнего просмотра

email_template:
  subject: "You were looking at {{ last_viewed_product_name }}"
  content_blocks:
    - type: recently_viewed
      count: 3
      fallback: bestsellers
    - type: ai_recommendations
      algorithm: "affinity_based"
      count: 4
      context: last_category
    - type: social_proof
      show_reviews: true
      min_rating: 4.0

suppression:
  - purchased_in_last_7_days: true
  - unsubscribed: true
```

**Что автоматизирует:** AI-персонализированные browse abandonment триггерные email

---

### INTL-2 Multi-Armed Bandit vs A/B Choice Logic (Python Config)

**Платформа:** Python (Thompson Sampling — применимо к любому exp платформе)
**Источник:** Pattern from Statsig / GrowthBook docs + scipy
**Сложность:** Продвинутая
**Время настройки:** 2–4 часа

**Описание:**
Алгоритм Thompson Sampling для ситуаций, когда классический A/B неэффективен (малый трафик, высокая стоимость конверсии). Динамически направляет трафик в лучший вариант по мере накопления данных.

```python
import numpy as np
from dataclasses import dataclass

@dataclass
class Variant:
    name: str
    successes: int = 0
    failures: int = 0

    def sample(self) -> float:
        """Thompson Sampling: beta distribution draw."""
        return np.random.beta(self.successes + 1, self.failures + 1)

class MultiArmedBandit:
    def __init__(self, variants: list[Variant]):
        self.variants = variants

    def select_variant(self) -> Variant:
        """Выбрать вариант с наибольшим Thompson Sample."""
        return max(self.variants, key=lambda v: v.sample())

    def update(self, variant_name: str, converted: bool):
        v = next(v for v in self.variants if v.name == variant_name)
        if converted:
            v.successes += 1
        else:
            v.failures += 1

    def should_stop(self, confidence: float = 0.95, n_samples: int = 10000) -> tuple[bool, str | None]:
        """
        Остановить если один вариант лидирует с вероятностью >= confidence.
        Использует Monte Carlo sampling.
        """
        samples = np.array([[v.sample() for v in self.variants] for _ in range(n_samples)])
        win_rates = (samples == samples.max(axis=1, keepdims=True)).mean(axis=0)
        best_idx = win_rates.argmax()
        if win_rates[best_idx] >= confidence:
            return True, self.variants[best_idx].name
        return False, None

# Выбор стратегии:
# A/B Test если: трафик >5000/неделя, конверсия >5%, нет cost per mis-serve
# MAB если: трафик <1000/неделя, дорогая конверсия (demo, purchase), длинный эксперимент
```

**Что автоматизирует:** Адаптивное распределение трафика, минимизирующее потери в экспериментах

---

### INTL-3 Bloomreach Real-Time Personalization (Config)

**Платформа:** Bloomreach Engagement (ранее Exponea)
**Источник:** https://documentation.bloomreach.com/engagement/
**Сложность:** Средняя
**Время настройки:** 2–4 часа

**Описание:**
Bloomreach — CDP + персонализация в одном. Real-time сценарий: при входе на сайт определяется сегмент пользователя → мгновенно загружается персонализированный content через Weblayer (onsite персонализация).

**Bloomreach Scenario (JSON export):**
```json
{
  "scenario": "Real-Time Homepage Personalization",
  "trigger": { "type": "session_start" },
  "steps": [
    {
      "type": "condition",
      "branches": [
        {
          "condition": "customer.segment == 'vip' AND customer.lifetime_value > 1000",
          "action": "weblayer_show",
          "weblayer_id": "vip_homepage_variant",
          "personalization": {
            "hero_headline": "Welcome back, {{ customer.first_name }}",
            "show_loyalty_balance": true,
            "promo_type": "exclusive_vip_offer"
          }
        },
        {
          "condition": "customer.segment == 'at_risk' AND customer.days_since_last_purchase > 60",
          "action": "weblayer_show",
          "weblayer_id": "winback_homepage",
          "personalization": {
            "hero_headline": "We miss you, {{ customer.first_name }}",
            "promo_type": "winback_15pct_discount"
          }
        },
        {
          "condition": "customer.is_new == true",
          "action": "weblayer_show",
          "weblayer_id": "new_visitor_welcome",
          "personalization": { "show_onboarding_tooltip": true }
        }
      ]
    }
  ]
}
```

**Что автоматизирует:** Real-time onsite персонализацию на основе CDP-сегментов без page reload

---

### INTL-4 ABM Orchestration: Tier-1 Account Abandoned Pricing → Immediate SDR Sequence

**Платформа:** 6sense + Outreach.io (native integration)
**Источник:** https://support.6sense.com/hc/en-us/articles/outreach-integration
**Сложность:** Начальная / Средняя
**Время настройки:** 30–60 минут

**Описание:**
6sense нативно интегрируется с Outreach. Когда tier-1 аккаунт посещает /pricing или /demo (buying stage = Decision), 6sense автоматически добавляет ключевые контакты аккаунта в Outreach SDR sequence — без ручного поиска и добавления.

**6sense → Outreach Integration Config:**
```yaml
integration:
  source: 6sense
  destination: outreach

trigger:
  conditions:
    - buying_stage: ["Decision", "Purchase"]
    - page_visited: ["/pricing", "/demo", "/enterprise"]
    - account_tier: ["1", "2"]

actions:
  - type: add_to_sequence
    sequence_name: "SDR High-Intent Tier-1"
    contacts:
      roles: ["Economic Buyer", "Decision Maker", "Champion"]
      max_contacts_per_account: 3
    deduplicate: true  # не добавлять если уже в sequence

  - type: create_task
    owner: account_owner
    subject: "6sense: High Intent Signal — {{account.name}}"
    due_in_hours: 2
```

**Что автоматизирует:** Мгновенный SDR outreach при intent-сигнале без ручного триажа

---

### INTL-5 GrowthBook + GitHub Actions: Experiment as Code CI/CD Pipeline

**Платформа:** GrowthBook OSS + GitHub Actions
**Источник:** https://github.com/growthbook/growthbook + GitHub Actions docs
**Сложность:** Продвинутая
**Время настройки:** 3–5 часов

**Описание:**
GitOps-подход к experimentation: эксперименты описываются в JSON-файлах в репозитории. Pull Request создаёт черновик эксперимента в GrowthBook. Merge в main — автоматически запускает эксперимент. Merge в release — останавливает. Полный audit trail в git.

**GitHub Actions Workflow:**
```yaml
name: GrowthBook Experiment Sync
on:
  pull_request:
    paths: ["experiments/**"]
  push:
    branches: [main]
    paths: ["experiments/**"]

jobs:
  sync-experiments:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 2

      - name: Get changed experiment files
        id: changed
        run: |
          git diff --name-only HEAD~1 HEAD -- 'experiments/*.json' > changed_files.txt
          cat changed_files.txt

      - name: Sync to GrowthBook (draft on PR, active on main)
        env:
          GB_API_HOST: ${{ secrets.GROWTHBOOK_API_HOST }}
          GB_SECRET: ${{ secrets.GROWTHBOOK_SECRET_KEY }}
        run: |
          STATUS="draft"
          if [ "${{ github.ref }}" = "refs/heads/main" ]; then STATUS="running"; fi
          
          while IFS= read -r file; do
            EXPERIMENT=$(cat "$file")
            EXPERIMENT=$(echo "$EXPERIMENT" | jq --arg s "$STATUS" '.status = $s')
            
            # Check if exists
            EXP_ID=$(echo "$EXPERIMENT" | jq -r '.id')
            HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" \
              "$GB_API_HOST/api/v1/experiments/$EXP_ID" \
              -H "Authorization: Bearer $GB_SECRET")
            
            if [ "$HTTP_CODE" = "200" ]; then
              METHOD="PUT"; URL="$GB_API_HOST/api/v1/experiments/$EXP_ID"
            else
              METHOD="POST"; URL="$GB_API_HOST/api/v1/experiments"
            fi
            
            curl -s -X "$METHOD" "$URL" \
              -H "Authorization: Bearer $GB_SECRET" \
              -H "Content-Type: application/json" \
              -d "$EXPERIMENT"
          done < changed_files.txt

      - name: Comment PR with experiment preview
        if: github.event_name == 'pull_request'
        uses: actions/github-script@v7
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: `GrowthBook experiment draft created. Preview: ${{ secrets.GROWTHBOOK_API_HOST }}/experiments`
            })
```

**Что автоматизирует:** Полный GitOps lifecycle экспериментов с автоматическим запуском/остановкой через CI/CD

---

## Appendix: Stats

| # | Название | Платформа | Направление | Сложность | Время настройки |
|---|----------|-----------|-------------|-----------|-----------------|
| 1 | ABM Target Account → LinkedIn Matched Audience | n8n | ABM | Средняя | 1–2 ч |
| 2 | 6sense Alert: Tier-1 Pricing Visit → Slack | n8n | ABM | Начальная | 30–60 мин |
| 3 | HubSpot → Demandbase Bidirectional Sync | n8n | ABM | Средняя | 1.5–3 ч |
| 4 | Bombora Surge → DV360 Audience | n8n | ABM | Продвинутая | 2–4 ч |
| 5 | Account-Specific Landing Page (Mutiny + n8n) | n8n | Персонализация | Средняя | 1.5–2.5 ч |
| 6 | Post-Experiment Reporting: Statsig → Slack + Notion | n8n | EBM | Начальная | 45–90 мин |
| 7 | Experiment Backlog → Airtable Priority Sort | Make.com | EBM | Начальная | 60–90 мин |
| 8 | Feature Flag Graduated Rollout + Kill Switch (PagerDuty) | Make.com | EBM | Средняя | 1.5–2.5 ч |
| 9 | Segment Personas → Mutiny (Reverse-ETL via Make) | Make.com | Персонализация | Средняя | 1.5–3 ч |
| 10 | ABM Tier-1: LI + Email + Direct Mail (Terminus via Zapier) | Zapier | ABM | Продвинутая | 2–3 ч |
| 11 | 6sense Intent → RollWorks Display | Zapier | ABM | Начальная | 45–60 мин |
| 12 | Adobe Target → Segment Persona Sync | Zapier | EBM/Персонализация | Средняя | 1–2 ч |
| 13 | Firmographic Hero Swap (Mutiny + Clearbit Reveal) | Mutiny native | Персонализация | Начальная | 30 мин |
| 14 | Personalized Pricing by Industry (Mutiny + HubSpot) | Mutiny native | Персонализация | Начальная | 45–60 мин |
| 15 | A/B Winner Auto-Apply 100% (Optimizely) | Optimizely native | EBM | Средняя | 1 ч |
| 16 | Feature Flag 10%→50%→100% (LaunchDarkly) | LaunchDarkly native | EBM | Начальная | 30–60 мин |
| 17 | Statsig Experiment Auto-Stop on Stat-Sig | Statsig native | EBM | Начальная | 20–30 мин |
| 18 | GrowthBook OSS Experiment Pipeline (Config + CI) | GrowthBook OSS | EBM | Продвинутая | 3–6 ч |
| 19 | CRO Copy Generator → VWO Launch (Claude claude-sonnet-4-6 + VWO API) | VWO native | EBM | Средняя | 1–2 ч |
| 20 | Adobe Target mbox Integration (at.js v2) | Adobe Target native | Персонализация | Начальная | 1–2 ч |
| 21 | Segment Personas → Mutiny (Hightouch Reverse-ETL) | Hightouch | Персонализация | Начальная | 1–2 ч |
| 22 | Demandbase Engagement Score → HubSpot (Census) | Census | ABM | Начальная | 1–1.5 ч |
| 23 | Klaviyo Persona-Based Email (Hightouch + Klaviyo) | Hightouch | Персонализация | Средняя | 1.5–3 ч |
| 24 | Terminus Multi-Channel ABM Playbook | Terminus native | ABM | Средняя | 2–4 ч |
| 25 | Demandbase Intent → HubSpot Workflow Trigger | Demandbase native | ABM | Начальная | 30–60 мин |
| 26 | 6sense Predictive Audience → LinkedIn Campaign | 6sense native | ABM | Начальная | 30 мин |
| 27 | RollWorks Account Journey Automation | RollWorks native | ABM | Начальная | 1–2 ч |
| 28 | Mindbox Event-Based Personalization (RU) | Mindbox | Персонализация 🇷🇺 | Средняя | 2–4 ч |
| 29 | Retail Rocket Recommendations Widget (RU) | Retail Rocket | Персонализация 🇷🇺 | Начальная | 1–2 ч |
| 30 | Flocktory Scroll Depth → Exit-Intent Popup (RU) | Flocktory | Персонализация 🇷🇺 | Начальная | 30–60 мин |
| 31 | Яндекс.Метрика Experiments Goal Setup + API Monitor (RU) | Яндекс.Метрика | EBM 🇷🇺 | Начальная | 1–2 ч |
| 32 | ClickHouse OSS In-House A/B Framework (RU) | ClickHouse | EBM 🇷🇺 | Продвинутая | 4–8 ч |
| 33 | Dynamic Yield Browse Abandonment Email | Dynamic Yield | Персонализация 🌍 | Начальная | 1–2 ч |
| 34 | Multi-Armed Bandit Thompson Sampling (Python) | Python OSS | EBM 🌍 | Продвинутая | 2–4 ч |
| 35 | Bloomreach Real-Time Weblayer Personalization | Bloomreach | Персонализация 🌍 | Средняя | 2–4 ч |
| 36 | 6sense + Outreach: Intent → SDR Sequence | 6sense native | ABM 🌍 | Начальная | 30–60 мин |
| 37 | GrowthBook + GitHub Actions: Experiment as Code | GrowthBook OSS | EBM 🌍 | Продвинутая | 3–5 ч |

**Итого шаблонов:** 37

**Покрытие по секциям:**
- Section 1 (n8n): 6 flows (templates 1–6)
- Section 2 (Make.com): 3 flows (templates 7–9)
- Section 3 (Zapier): 3 flows (templates 10–12)
- Section 4 (Platform-native): 8 configs (templates 13–20)
- Section 5 (Reverse-ETL): 3 flows (templates 21–23)
- Section 6 (ABM platform-native): 4 configs (templates 24–27)
- Playbooks 🇷🇺: 5 (templates 28–32)
- Playbooks 🌍: 5 (templates 33–37)

**Примечание:** Google Optimize закрыт в сентябре 2023 года. Все шаблоны раздела EBM используют его актуальных преемников: Statsig, GrowthBook, Optimizely, VWO, LaunchDarkly.
