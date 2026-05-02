# Аналитика и Трекинг — Guides, Methodologies & Frameworks (Wave 04)

> Category: `01-analytics-tracking` | Wave 04 | Date: April 2026

---

## Overview

Аналитика данных и трекинг — одна из наиболее зрелых дисциплин в digital-маркетинге: за 25 лет она накопила полноценный канон. Он структурируется в пять уровней: **книги** (стратегическое мышление и основы измерительного мышления), **фреймворки** (операционные модели для повседневной работы — от атрибуции до таксономии событий), **курсы и сертификации** (верифицируемые навыки), **блоги и авторы** (оперативное знание о сдвигах платформ и лучших практиках), **стандарты и спецификации** (интероперабельность на уровне протоколов). Отдельно стоят **бенчмарки** — промышленные срезы, без которых невозможно оценить, хороши ли ваши метрики. Специфика аналитики как дисциплины в том, что базовые книги (Kaushik, Croll/Yoskovitz) не устаревают: они учат думать, а не кликать по UI.

Российская экосистема меньше и находится в постоянном догоне: локальные платформы (Яндекс.Метрика, Roistat, Calltouch) заменили часть западных инструментов, появились отечественные курсы (Яндекс.Практикум, Karpov.Courses, Skillfactory) и сообщества (Хабр, VC.ru, MeasureCamp Russia). При этом глобальные фреймворки — AARRR, HEART, North Star, attribution math — применяются без изменений: они не зависят от конкретного инструмента. Практику в RU-рынке отличает высокий вес сквозной аналитики и колл-трекинга (из-за культуры телефонных продаж), а также более агрессивное использование поведенческой аналитики для retention в e-commerce.

---

## Section 1 — Foundational Books

### 1. "Web Analytics 2.0"
| Field | Value |
|---|---|
| **Author/Maintainer** | Avinash Kaushik |
| **Type** | Book |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 12–16 hours |
| **Cost** | ~$30 (print/Kindle, 2026) |
| **URL** | https://www.kaushik.net/avinash/web-analytics-2-0-the-book/ |

**Why it matters:** Фундаментальный текст, определивший профессию веб-аналитика. Вводит концепцию "digital analytics Trinity" (количественные данные + качественные данные + конкурентная разведка) и учит задавать правильные вопросы до начала сбора данных. До сих пор входит в must-read любого junior аналитика несмотря на возраст — содержит принципы, а не инструкции по UI.

---

### 2. "Lean Analytics: Use Data to Build a Better Startup Faster"
| Field | Value |
|---|---|
| **Author/Maintainer** | Alistair Croll & Benjamin Yoskovitz |
| **Type** | Book |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 10–14 hours |
| **Cost** | ~$35 (print); ~$20 (Kindle, 2026) |
| **URL** | https://leananalyticsbook.com/ |

**Why it matters:** Вводит концепцию OMTM (One Metric That Matters) и показывает, как выбирать правильную метрику для стадии развития продукта. Содержит 30+ примеров из реальных стартапов с разбором того, какую метрику они оптимизировали и почему. Обязательно для продуктовых аналитиков и маркетологов в growth-командах.

---

### 3. "Measure What Matters: OKRs — The Simple Idea that Drives 10x Growth"
| Field | Value |
|---|---|
| **Author/Maintainer** | John Doerr |
| **Type** | Book |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 6–8 hours |
| **Cost** | ~$28 (print); ~$15 (Kindle, 2026) |
| **URL** | https://www.whatmatters.com/the-book |

**Why it matters:** OKR-фреймворк напрямую связан с analytics: он определяет, что именно измерять на уровне компании, команды и индивида. Книга содержит кейсы Google, Intel, Gates Foundation — с примерами того, как неправильно выбранные KPI разрушают стратегию. Полезна для аналитиков, которым нужно договариваться с бизнесом о метриках.

---

### 4. "Storytelling with Data: A Data Visualization Guide for Business Professionals"
| Field | Value |
|---|---|
| **Author/Maintainer** | Cole Nussbaumer Knaflic |
| **Type** | Book |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 6–8 hours |
| **Cost** | ~$30 (print); ~$18 (Kindle, 2026) |
| **URL** | https://www.storytellingwithdata.com/book |

**Why it matters:** Закрывает критический gap между сбором данных и их коммуникацией. Учит, как избавиться от chart junk, выбрать правильный тип графика и построить narrative вокруг данных. Незаменима для аналитиков, которые регулярно делают презентации для C-suite.

---

### 5. "Customer Data Platforms: Use People Data to Transform Marketing Effectiveness"
| Field | Value |
|---|---|
| **Author/Maintainer** | Martin Kihn & Christopher B. O'Hara (Gartner / Salesforce) |
| **Type** | Book |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 8–10 hours |
| **Cost** | ~$40 (print, 2021, переиздание ожидается) |
| **URL** | https://www.wiley.com/en-us/Customer+Data+Platforms-p-9781119790112 |

**Why it matters:** Единственная фундаментальная книга, полностью посвящённая CDP — инфраструктурному слою, соединяющему трекинг, аналитику и активацию данных. Охватывает архитектуру, use cases, vendor selection и implementation — критически важно в эпоху cookieless и первичных данных.

---

### 6. "Digital Analytics Primer" (2024/2025 Edition)
| Field | Value |
|---|---|
| **Author/Maintainer** | Semphonic / Gary Angel |
| **Type** | Book / Practitioner guide |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 5–7 hours |
| **Cost** | Free (PDF) / ~$15 (Kindle) — URL verify |
| **URL** | https://semphonic.com/digital-analytics-primer/ *(URL — verify)* |

**Why it matters:** Практическое введение в digital analytics с фокусом на GA4-эпоху: measurement planning, event taxonomy, conversion tracking setup. Регулярно обновляется под актуальные платформы, что редкость для книжного формата.

---

### 7. "The Data Warehouse Toolkit" (3rd Edition)
| Field | Value |
|---|---|
| **Author/Maintainer** | Ralph Kimball & Margy Ross |
| **Type** | Book |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 20–30 hours |
| **Cost** | ~$55 (print, 2026) |
| **URL** | https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/books/data-warehouse-dw-toolkit/ |

**Why it matters:** Классика data engineering — размерное моделирование (dimensional modeling), которое лежит в основе любого аналитического хранилища. Аналитик, понимающий структуру DW, на порядок эффективнее работает со сквозной аналитикой и attribution data.

---

## Section 2 — Frameworks & Models

### 8. AARRR (Pirate Metrics) Framework
| Field | Value |
|---|---|
| **Author/Maintainer** | Dave McClure (500 Startups) |
| **Type** | Framework |
| **Geo** | 🌍 Global |
| **Level** | Beginner |
| **Est. time to consume** | 2–3 hours (slides + articles) |
| **Cost** | Free |
| **URL** | https://www.500.co/blog/aarrr-framework-metrics/ *(URL — verify)* |

**Why it matters:** Acquisition → Activation → Retention → Referral → Revenue — пять стадий жизненного цикла пользователя, которые структурируют любую аналитику продукта. Фактически ставший индустриальным стандартом язык для обсуждения воронок между продуктом, маркетингом и аналитикой.

---

### 9. HEART Framework (Google)
| Field | Value |
|---|---|
| **Author/Maintainer** | Kerry Rodden, Hilary Hutchinson, Xin Fu (Google Research) |
| **Type** | Framework |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 1–2 hours |
| **Cost** | Free |
| **URL** | https://research.google/pubs/pub36299/ |

**Why it matters:** Happiness → Engagement → Adoption → Retention → Task Success — фреймворк для измерения UX на уровне продукта. Вводит дисциплину "Goals → Signals → Metrics" как формальный процесс выбора метрик, что полностью отсутствует в большинстве аналитических команд.

---

### 10. North Star Framework
| Field | Value |
|---|---|
| **Author/Maintainer** | Amplitude (popularized) |
| **Type** | Framework |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 2–3 hours |
| **Cost** | Free |
| **URL** | https://amplitude.com/north-star |

**Why it matters:** Определяет единую "Полярную звезду" — метрику, которая лучше всего отражает ценность продукта для пользователей. Связывает бизнес-результаты с ежедневной работой команды через дерево leading indicators. Помогает избежать ситуации, когда команды оптимизируют разные, конфликтующие метрики.

---

### 11. Multi-Touch Attribution Models
| Field | Value |
|---|---|
| **Author/Maintainer** | Google / industry standard; Markov/Shapley — академическая база |
| **Type** | Framework / Math model |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 4–8 hours (to understand all models) |
| **Cost** | Free (documentation) |
| **URL** | https://support.google.com/analytics/answer/10596866 |

**Why it matters:** Полный спектр моделей атрибуции для маркетолога: Last-click (простота), First-click (brand awareness focus), Linear (равный вес), Time-decay (приоритет последних касаний), Data-driven/DDA (ML на основе conversion paths), Markov chains (граф вероятностей переходов), Shapley values (теория игр — справедливое распределение ценности). Понимание математики каждой модели — базовое требование к senior performance маркетологу.

---

### 12. RICE Prioritization Framework
| Field | Value |
|---|---|
| **Author/Maintainer** | Intercom (Sean McBride) |
| **Type** | Framework |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 1 hour |
| **Cost** | Free |
| **URL** | https://www.intercom.com/blog/rice-simple-prioritization-for-product-managers/ |

**Why it matters:** Reach × Impact × Confidence ÷ Effort — формализованный метод приоритизации аналитических экспериментов и A/B-тестов. Позволяет объективно ранжировать 20+ гипотез без субъективных споров. Широко применяется в product analytics и experimentation discipline.

---

### 13. Event Taxonomy Design (RudderStack Event Spec)
| Field | Value |
|---|---|
| **Author/Maintainer** | RudderStack |
| **Type** | Framework / Specification |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 3–5 hours |
| **Cost** | Free |
| **URL** | https://www.rudderstack.com/docs/event-spec/standard-events/ |

**Why it matters:** Единая таксономия событий — фундамент любой behavioural analytics. RudderStack Event Spec определяет стандартные типы событий (track, page, identify, group, alias), их обязательные поля и соглашения об именовании. Реализация без стандарта приводит к "event spaghetti" — состоянию, когда analytics engineers месяцами разгребают дата-модель.

---

### 14. Gartner Magic Quadrant for Analytics and Business Intelligence
| Field | Value |
|---|---|
| **Author/Maintainer** | Gartner |
| **Type** | Benchmark / Framework |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 1–2 hours (per annual report) |
| **Cost** | Free (registration required) / $495 full report |
| **URL** | https://www.gartner.com/en/documents/magic-quadrant-analytics-business-intelligence *(URL — verify current year)* |

**Why it matters:** Ежегодная индустриальная карта ландшафта аналитических платформ. Leaders/Challengers/Visionaries/Niche Players — базовый язык для vendor selection. Необходим при обосновании technology choices перед бизнесом и CFO.

---

### 15. OKR for Analytics Teams (Google re:Work)
| Field | Value |
|---|---|
| **Author/Maintainer** | Google re:Work |
| **Type** | Framework |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 2 hours |
| **Cost** | Free |
| **URL** | https://rework.withgoogle.com/guides/set-goals-with-okrs/ |

**Why it matters:** Адаптация OKR-методологии для аналитических команд с конкретными примерами метрик. Помогает аналитикам превратить абстрактные цели ("улучшить retention") в измеримые KR с конкретными целевыми значениями и ownership.

---

## Section 3 — Courses & Certifications

### 16. Google Analytics Academy — GA4 Certification
| Field | Value |
|---|---|
| **Author/Maintainer** | Google |
| **Type** | Course / Certification |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 6–8 hours |
| **Cost** | Free |
| **URL** | https://skillshop.google.com/google-analytics |

**Why it matters:** Официальная сертификация Google по GA4 — базовый credential для любого web-аналитика. Покрывает event-based model, explorations, audiences, Measurement Protocol. В 2025–2026 году с переходом всех клиентов на GA4 это перестало быть "advanced" знанием — стало минимальным требованием.

---

### 17. Coursera "Digital Analytics Specialization" (University of Illinois)
| Field | Value |
|---|---|
| **Author/Maintainer** | University of Illinois at Urbana-Champaign |
| **Type** | Course Specialization |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 6 месяцев (part-time) |
| **Cost** | ~$49/month (Coursera Plus, 2026) |
| **URL** | https://www.coursera.org/specializations/digital-marketing |

**Why it matters:** Академически строгая специализация от университета, охватывающая digital analytics в контексте маркетинговой стратегии. Отличается от vendor-курсов тем, что даёт методологическую базу, а не навыки работы с конкретным интерфейсом.

---

### 18. CXL Institute — Analytics & Data Track
| Field | Value |
|---|---|
| **Author/Maintainer** | CXL Institute |
| **Type** | Course Track |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 40–80 hours (полный track) |
| **Cost** | ~$99/month (All-access, 2026) |
| **URL** | https://cxl.com/institute/online-courses/analytics/ |

**Why it matters:** Наиболее практически ориентированный аналитический трек для маркетологов — не академический, а proficiency-focused. Охватывает GA4, GTM, Attribution, Experimentation, behavioral analytics. Курсы ведут практики (Simo Ahava, Julius Fedorovicius), а не преподаватели.

---

### 19. Measure Academy (Julius Fedorovicius)
| Field | Value |
|---|---|
| **Author/Maintainer** | Julius Fedorovicius (Analytics Mania) |
| **Type** | Course |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 20–30 hours |
| **Cost** | ~$297–$597 (2026, one-time) |
| **URL** | https://www.measureacademy.com/ |

**Why it matters:** Специализированный GA4 + GTM курс от самого авторитетного технического аналитика по Google Stack. Особенно ценен разделами по server-side GTM, GA4 Measurement Protocol и eCommerce tracking — именно тем, что не покрывает официальная академия Google.

---

### 20. Яндекс.Практикум — Аналитик данных
| Field | Value |
|---|---|
| **Author/Maintainer** | Яндекс.Практикум |
| **Type** | Course / Профпереподготовка |
| **Geo** | 🇷🇺 Russia |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 7–9 месяцев (part-time) |
| **Cost** | ~130,000–160,000 ₽ (2026) |
| **URL** | https://practicum.yandex.ru/data-analyst/ |

**Why it matters:** Наиболее структурированная RU-программа для входа в профессию аналитика данных с нуля. Покрывает SQL, Python, Яндекс.Метрику, A/B-тестирование, базовое машинное обучение. Высокий процент трудоустройства благодаря партнёрствам Яндекса.

---

### 21. Karpov.Courses — Аналитик данных
| Field | Value |
|---|---|
| **Author/Maintainer** | Karpov.Courses |
| **Type** | Course |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 4–6 месяцев |
| **Cost** | ~80,000–120,000 ₽ (2026) |
| **URL** | https://karpov.courses/analytics |

**Why it matters:** Отличается от Практикума более высоким техническим уровнем и фокусом на AB-тестах, воронках, retention-анализе. Создан практиками из Авито, Яндекса, Tinkoff — учебные задачи максимально близки к реальным рабочим кейсам RU-рынка.

---

### 22. Amplitude Academy
| Field | Value |
|---|---|
| **Author/Maintainer** | Amplitude |
| **Type** | Course / Certification |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Advanced |
| **Est. time to consume** | 4–10 hours (per course) |
| **Cost** | Free |
| **URL** | https://academy.amplitude.com/ |

**Why it matters:** Бесплатная академия от лидера product analytics. Охватывает не только работу с платформой, но и методологические основы: event tracking, funnel analysis, retention analysis, experimentation. Сертификация признаётся в job postings product analytics позиций.

---

### 23. PostHog Documentation as Course
| Field | Value |
|---|---|
| **Author/Maintainer** | PostHog (open-source) |
| **Type** | Docs / Tutorial Series |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 10–20 hours |
| **Cost** | Free |
| **URL** | https://posthog.com/docs |

**Why it matters:** Документация PostHog — de facto курс по product analytics для разработчиков и технических аналитиков. Учит autocapture vs manual instrumentation, feature flags, session recording, A/B testing в едином рабочем процессе. Open-source инструмент снижает порог входа для самостоятельного обучения.

---

## Section 4 — Authoritative Blogs & People

### 24. Occam's Razor by Avinash Kaushik
| Field | Value |
|---|---|
| **Author/Maintainer** | Avinash Kaushik (Google, ex-Mesurement) |
| **Type** | Blog |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://www.kaushik.net/avinash/ |

**Why it matters:** 20 лет первоисточников от человека, который определил профессию digital аналитика. Длинные разборы реальных аналитических кейсов, методологические эссе и жёсткая критика "vanity metrics". Каждая статья — концентрат мышления уровня Principal Analyst.

---

### 25. Simo Ahava — simoahava.com
| Field | Value |
|---|---|
| **Author/Maintainer** | Simo Ahava (Teemu Ahava) |
| **Type** | Blog |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://www.simoahava.com/ |

**Why it matters:** Абсолютный авторитет в server-side GTM, GA4 implementation и cookie/privacy технологиях. Когда появляются изменения в Privacy Sandbox или Google Tag — именно он первым публикует технически точные разборы. Незаменим для аналитиков, занимающихся infrastructure-level tracking.

---

### 26. Analytics Mania (Julius Fedorovicius)
| Field | Value |
|---|---|
| **Author/Maintainer** | Julius Fedorovicius |
| **Type** | Blog / YouTube |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://www.analyticsmania.com/ |

**Why it matters:** Практические туториалы по GA4 и GTM — наиболее часто цитируемый ресурс в сообществах аналитиков. Все гайды воспроизводимы шаг за шагом, что редкость. Отдельно ценен архив migration guides при каждом обновлении GA4.

---

### 27. MeasureCamp Community (Iván Franco)
| Field | Value |
|---|---|
| **Author/Maintainer** | MeasureCamp (community-run unconference) |
| **Type** | Community / Events |
| **Geo** | 🌍 Global + 🇷🇺 Russia |
| **Level** | All levels |
| **Est. time to consume** | 1–2 дня на ивент |
| **Cost** | Free |
| **URL** | https://measurecamp.org/ |

**Why it matters:** Крупнейшие unconference-ивенты по digital analytics (Лондон, Москва, другие города). Формат барагрупп: 100+ практиков, 30+ сессий за день, все материалы публичны. Лучший способ за один день узнать, что реально происходит в индустрии, а не что написано в вендорских блогах.

---

### 28. Measurement Marketing (Chris Mercer)
| Field | Value |
|---|---|
| **Author/Maintainer** | Chris Mercer (MeasurementMarketing.io) |
| **Type** | Blog / Podcast |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | Ongoing |
| **Cost** | Free / ~$97/month (courses) |
| **URL** | https://measurementmarketing.io/ |

**Why it matters:** Специализируется на маркетинговом трекинге для агентств — GA4, GTM, conversion tracking, attribution для платных каналов. Особенно ценен "MeasurementMarketing System" — методология планирования трекинга до начала внедрения.

---

### 29. MetricHQ / Mixpanel Blog
| Field | Value |
|---|---|
| **Author/Maintainer** | Mixpanel |
| **Type** | Reference + Blog |
| **Geo** | 🌍 Global |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 2–4 hours |
| **Cost** | Free |
| **URL** | https://mixpanel.com/blog/ |

**Why it matters:** MetricHQ — энциклопедия бизнес-метрик с формулами и интерпретацией. Mixpanel Blog регулярно публикует бенчмарки и методологические статьи по product analytics. Хороший старт для стандартизации метрического словаря внутри команды.

---

### 30. Aleksey Selikhov (RU аналитика)
| Field | Value |
|---|---|
| **Author/Maintainer** | Алексей Селихов |
| **Type** | Blog / Telegram-канал |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://t.me/data_visualize *(URL — verify; channel name may differ)* |

**Why it matters:** Один из ведущих RU-специалистов по визуализации данных и продуктовой аналитике. Публикует разборы дашбордов, методологические дискуссии и переводы зарубежных материалов адаптированные под RU-контекст.

---

### 31. Ольга Лебедева — Аналитика и Маркетинг (VC.ru / Хабр)
| Field | Value |
|---|---|
| **Author/Maintainer** | Ольга Лебедева |
| **Type** | Автор / Колумнист |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://vc.ru/u/olgalebedeva *(URL — verify)* |

**Why it matters:** Регулярные практические материалы по сквозной аналитике, Roistat-интеграциям и attribution в контексте RU e-commerce. Отличается тем, что приводит реальные цифры из кейсов, а не теоретические модели.

---

## Section 5 — Standards & Specs

### 32. GA4 Measurement Protocol
| Field | Value |
|---|---|
| **Author/Maintainer** | Google |
| **Type** | Specification / API Reference |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://developers.google.com/analytics/devguides/collection/protocol/ga4 |

**Why it matters:** Официальный протокол для отправки событий в GA4 напрямую с серверов, IoT-устройств или систем без JavaScript. Критически важен для server-side tracking, offline conversion import и любой гибридной архитектуры трекинга.

---

### 33. Segment Spec (Protocols)
| Field | Value |
|---|---|
| **Author/Maintainer** | Twilio Segment |
| **Type** | Specification |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 3–5 hours |
| **Cost** | Free |
| **URL** | https://segment.com/docs/connections/spec/ |

**Why it matters:** Де-факто стандарт структуры аналитических событий в B2B SaaS и e-commerce. Определяет 6 методов (identify, track, page, screen, group, alias) с полным набором семантических правил. Компании, внедрившие Segment Spec, могут беспрепятственно менять downstream destinations без переинструментирования.

---

### 34. OpenTelemetry (Server-side Observability + Analytics)
| Field | Value |
|---|---|
| **Author/Maintainer** | CNCF (Cloud Native Computing Foundation) |
| **Type** | Open Standard / SDK |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 10–20 hours |
| **Cost** | Free |
| **URL** | https://opentelemetry.io/docs/ |

**Why it matters:** В 2025–2026 году OTel становится стандартом не только для observability, но и для server-side marketing analytics ingest. Позволяет унифицировать трассировку, метрики и события в одном pipeline. Аналитики, понимающие OTel, могут работать вместе с engineering на уровне платформы данных.

---

### 35. Snowplow Open Protocol (Event Schema)
| Field | Value |
|---|---|
| **Author/Maintainer** | Snowplow Analytics |
| **Type** | Open Standard |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 4–8 hours |
| **Cost** | Free |
| **URL** | https://docs.snowplow.io/docs/understanding-tracking-design/understanding-events-entities/ |

**Why it matters:** Snowplow Event Schema с self-describing events и Iglu Schema Registry — наиболее строгий подход к event governance в отрасли. Обязателен для enterprise компаний, которым нужна полная ownership над данными и соблюдение GDPR/152-ФЗ без vendor lock-in.

---

### 36. UID2.0 / Unified ID 2.0 Specification
| Field | Value |
|---|---|
| **Author/Maintainer** | The Trade Desk / IAB Tech Lab |
| **Type** | Open Standard |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 3–4 hours |
| **Cost** | Free |
| **URL** | https://unifiedid.com/docs/intro |

**Why it matters:** Основной претендент на замену third-party cookie в programmatic advertising. UID2 использует хешированный email как идентификатор — что напрямую влияет на attribution и cross-channel tracking стратегии. Аналитики в performance marketing обязаны понимать эту спецификацию.

---

### 37. Privacy Sandbox APIs (Topics, Protected Audience)
| Field | Value |
|---|---|
| **Author/Maintainer** | Google Chrome Team |
| **Type** | Web Standard / API |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 5–8 hours |
| **Cost** | Free |
| **URL** | https://privacysandbox.google.com/ |

**Why it matters:** Topics API и Protected Audience API — прямые преемники third-party cookies для targeting и attribution в Chrome. Несмотря на задержки в rollout, эти API меняют правила атрибуции для всей индустрии: аналитику трекинга нужно понимать, как они работают, чтобы адаптировать measurement infrastructure.

---

## Section 6 — Benchmarks

### 38. Mixpanel Product Benchmarks Report
| Field | Value |
|---|---|
| **Author/Maintainer** | Mixpanel |
| **Type** | Benchmark Report |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 1–2 hours |
| **Cost** | Free (registration) |
| **URL** | https://mixpanel.com/blog/product-benchmarks/ |

**Why it matters:** Ежегодные бенчмарки по retention, DAU/MAU, activation rates — сегментированные по индустрии (SaaS, e-commerce, media, fintech). Позволяет сравнить retention curve вашего продукта с индустриальной нормой без субъективных предположений.

---

### 39. SimilarWeb Industry Benchmarks
| Field | Value |
|---|---|
| **Author/Maintainer** | SimilarWeb |
| **Type** | Benchmark / Competitive Intelligence |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 1–2 hours |
| **Cost** | Free (limited) / ~$249/month (full, 2026) |
| **URL** | https://www.similarweb.com/corp/benchmarks/ |

**Why it matters:** Индустриальные бенчмарки трафика, bounce rate, pages per visit, visit duration — по 50+ индустриям и регионам. Необходим для контекстуализации веб-аналитики: без benchmark невозможно понять, хорош ли bounce rate 65% для вашей ниши.

---

### 40. Amplitude Product North Star Benchmarks
| Field | Value |
|---|---|
| **Author/Maintainer** | Amplitude |
| **Type** | Benchmark |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 1 hour |
| **Cost** | Free |
| **URL** | https://amplitude.com/benchmarks *(URL — verify)* |

**Why it matters:** Бенчмарки product engagement и retention по компании-стадиям и индустриям. Включает медианные и P90 значения для activation rate, day-7 retention, session frequency — ключевые метрики для оценки health любого цифрового продукта.

---

### 41. Roistat Ежегодный отчёт по маркетинговой аналитике (RU)
| Field | Value |
|---|---|
| **Author/Maintainer** | Roistat |
| **Type** | Benchmark Report |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate |
| **Est. time to consume** | 1–2 hours |
| **Cost** | Free (registration) |
| **URL** | https://roistat.com/blog/ *(URL — verify latest annual report)* |

**Why it matters:** Единственный регулярный бенчмарк по RU e-commerce и B2B-маркетингу: ROI по каналам, средняя стоимость лида по индустриям, конверсии воронок. Критически важен для российских компаний, которые не могут использовать западные бенчмарки из-за специфики рынка.

---

### 42. Calltouch Отчёты по Call Tracking (RU)
| Field | Value |
|---|---|
| **Author/Maintainer** | Calltouch |
| **Type** | Benchmark Report |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate |
| **Est. time to consume** | 1 hour |
| **Cost** | Free |
| **URL** | https://www.calltouch.ru/blog/analytics-reports/ *(URL — verify)* |

**Why it matters:** Ежеквартальные срезы по индустриям (авто, недвижимость, медицина, e-commerce): процент звонков vs онлайн-конверсий, средняя продолжительность звонков, пиковые часы. Незаменим для компаний с высокой долей телефонных продаж в RU-рынке.

---

### 43. Klaviyo Email & SMS Benchmarks
| Field | Value |
|---|---|
| **Author/Maintainer** | Klaviyo |
| **Type** | Benchmark Report |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 1 hour |
| **Cost** | Free |
| **URL** | https://www.klaviyo.com/blog/email-marketing-benchmarks |

**Why it matters:** Наиболее детализированные e-mail бенчмарки для e-commerce: open rate, CTR, unsubscribe rate — сегментированные по индустрии и размеру списка. Отдельные разделы по flow-кампаниям (welcome, abandoned cart, win-back) с исторической динамикой.

---

## Section 7 — Methodologies & Playbooks

### 44. Server-Side Tagging Migration Playbook (GA4 + sGTM)
| Field | Value |
|---|---|
| **Author/Maintainer** | Google / Simo Ahava / Analytics Mania |
| **Type** | Playbook |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 5–10 hours |
| **Cost** | Free |
| **URL** | https://www.simoahava.com/analytics/server-side-tagging-in-google-tag-manager/ |

**Why it matters:** Полное руководство по переходу с client-side GTM на server-side GTM — критически важная миграция в эпоху ITP, adblockers и third-party cookie deprecation. Охватывает архитектуру, cost estimation, конфигурацию GA4 server-side event, FB CAPI proxy.

---

### 45. Meta Conversions API (CAPI) Adoption Playbook
| Field | Value |
|---|---|
| **Author/Maintainer** | Meta for Business |
| **Type** | Playbook / Technical Guide |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://developers.facebook.com/docs/marketing-api/conversions-api |

**Why it matters:** CAPI — server-side эквивалент Facebook Pixel, устойчивый к adblockers и iOS 14+ ограничениям. Внедрение CAPI с event match quality score выше 7.0 восстанавливает 20–40% событий, потерянных из-за browser tracking limitations. В 2025–2026 году это стало обязательным элементом performance tracking.

---

### 46. Cohort Analysis Methodology
| Field | Value |
|---|---|
| **Author/Maintainer** | Andrew Chen / a16z growth canon |
| **Type** | Methodology |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 3–4 hours |
| **Cost** | Free |
| **URL** | https://andrewchen.com/retain-your-users-by-using-cohort-analysis/ *(URL — verify)* |

**Why it matters:** Когортный анализ — базовый инструмент диагностики product health: позволяет отделить "качество продукта" от "качества привлечения". Правильно построенные retention curves по когортам — единственный способ ответить на вопрос "наш retention улучшается или ухудшается?".

---

### 47. Segment's Data Taxonomy Workshop / Protocols
| Field | Value |
|---|---|
| **Author/Maintainer** | Twilio Segment |
| **Type** | Playbook / Workshop |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 4–6 hours |
| **Cost** | Free |
| **URL** | https://segment.com/docs/protocols/ |

**Why it matters:** Segment Protocols — governance layer для data quality в event tracking: schema enforcement, violation alerts, transformations. Playbook описывает процесс создания data taxonomy workshop с stakeholders — как договориться об именовании событий до начала инструментирования, а не после.

---

### 48. Reverse-ETL Activation Patterns
| Field | Value |
|---|---|
| **Author/Maintainer** | Census / Hightouch |
| **Type** | Methodology / Architecture Pattern |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 3–5 hours |
| **Cost** | Free (documentation) |
| **URL** | https://www.getcensus.com/blog/reverse-etl |

**Why it matters:** Reverse-ETL — паттерн активации данных из warehouse обратно в operational tools (CRM, ads, email). Критически важен для замыкания цикла: аналитика → сегментация → персонализация → revenue. В 2025–2026 это стало стандартом в data-driven marketing teams.

---

### 49. Mindbox — Методология Retention (RU)
| Field | Value |
|---|---|
| **Author/Maintainer** | Mindbox |
| **Type** | Playbook / Methodology |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | 5–8 hours |
| **Cost** | Free (блог + вебинары) |
| **URL** | https://mindbox.ru/blog/ |

**Why it matters:** Mindbox — лидер RU CDP-рынка, публикует наиболее детализированные кейсы по retention-аналитике для e-commerce: RFM-сегментация, триггерные цепочки, LTV-модели. Особенно ценен RU-специфической экспертизой: поведение покупателей Wildberries vs Ozon, сезонность российского рынка.

---

### 50. Amplitude "Product Analytics Playbook"
| Field | Value |
|---|---|
| **Author/Maintainer** | Amplitude |
| **Type** | Playbook |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 3–4 hours |
| **Cost** | Free |
| **URL** | https://amplitude.com/resources/the-product-analytics-playbook *(URL — verify)* |

**Why it matters:** Методологический гайд от Amplitude: как строить culture of data, внедрять product analytics с нуля, выбирать метрики по стадии продукта. Включает шаблоны dashboard, event taxonomy worksheet и процесс North Star definition workshop.

---

## 🇷🇺 Russian Canon

### RU-1. Roistat — База знаний и вебинары
| Field | Value |
|---|---|
| **Author/Maintainer** | Roistat (Иван Зиммель и команда) |
| **Type** | Knowledge Base + Webinar Series |
| **Geo** | 🇷🇺 Russia |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 10–20 hours |
| **Cost** | Free |
| **URL** | https://roistat.com/blog/ |

**Why it matters:** Крупнейшая RU-база знаний по сквозной аналитике: от настройки UTM-меток до интерпретации ROAS и CPL по каналам. Ориентирована на практиков без глубокого технического бэкграунда — идеально для маркетологов, переходящих в аналитику.

---

### RU-2. Яндекс.Метрика — Официальная документация и обучение
| Field | Value |
|---|---|
| **Author/Maintainer** | Яндекс |
| **Type** | Documentation / Learning Center |
| **Geo** | 🇷🇺 Russia |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 8–12 hours |
| **Cost** | Free |
| **URL** | https://yandex.ru/support/metrica/ |

**Why it matters:** Для RU-рынка Яндекс.Метрика часто имеет более полное покрытие трафика, чем GA4. Официальная документация — обязательный ресурс для понимания Вебвизора, карт кликов, сессионных целей и интеграций с Яндекс.Директ. В 2025 году Метрика получила серьёзные обновления ML-атрибуции.

---

### RU-3. Хабр — Аналитика и Data Science тематические сборники
| Field | Value |
|---|---|
| **Author/Maintainer** | Хабр сообщество |
| **Type** | Community Blog / Curated Articles |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://habr.com/ru/hubs/data_analysis/ |

**Why it matters:** Хаб аналитики данных на Хабре — наиболее технически глубокие RU-материалы по A/B-тестированию, статистике, построению аналитических пайплайнов. Авторы — практики из крупных RU tech-компаний (Авито, Ozon, Tinkoff, VK). Высокий уровень peer review через комментарии.

---

### RU-4. Ярослав Трофимов — Telegram-канал и блог
| Field | Value |
|---|---|
| **Author/Maintainer** | Ярослав Трофимов |
| **Type** | Blog / Telegram-канал |
| **Geo** | 🇷🇺 Russia |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free |
| **URL** | https://t.me/trofimov_analytics *(URL — verify)* |

**Why it matters:** Один из ведущих RU-экспертов по GTM и GA4. Публикует детальные технические разборы настройки трекинга для интернет-магазинов (eCommerce Enhanced), разбирает ошибки в реальных аккаунтах. Особенно полезен кейсами с Яндекс.Метрика + GA4 dual-tracking.

---

### RU-5. Unisender — Блог и вебинары по email-аналитике
| Field | Value |
|---|---|
| **Author/Maintainer** | Unisender |
| **Type** | Blog / Webinar Series |
| **Geo** | 🇷🇺 Russia |
| **Level** | Beginner → Intermediate |
| **Est. time to consume** | 5–10 hours |
| **Cost** | Free |
| **URL** | https://www.unisender.com/ru/blog/ |

**Why it matters:** Наиболее систематизированный RU-ресурс по email-аналитике: open rate/CTR бенчмарки по индустриям, A/B-тестирование рассылок, построение воронок на основе email-данных. Регулярные вебинары с разбором реальных кампаний российских брендов.

---

## 🌍 Global Canon

### GL-1. Google's Analytics 360 (GA4 360) Playbook
| Field | Value |
|---|---|
| **Author/Maintainer** | Google |
| **Type** | Enterprise Playbook |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 5–8 hours |
| **Cost** | Free (for GA4 360 customers) |
| **URL** | https://support.google.com/analytics/answer/11986666 *(URL — verify)* |

**Why it matters:** Enterprise-уровень аналитики: BigQuery export, unsampled reports, data-driven attribution, Ads Data Hub integration. Для компаний с высоким трафиком (>10M hits/month) GA4 360 меняет возможности — playbook описывает миграцию и best practices implementation.

---

### GL-2. Amplitude Data Taxonomy Workshop Materials
| Field | Value |
|---|---|
| **Author/Maintainer** | Amplitude |
| **Type** | Workshop Template |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 3–4 hours |
| **Cost** | Free |
| **URL** | https://amplitude.com/blog/data-taxonomy-amplitude *(URL — verify)* |

**Why it matters:** Готовый шаблон воркшопа для выравнивания stakeholders вокруг единой event taxonomy. Включает Miro-доски, facilitation guide и примеры готовых таксономий по индустриям. Используется как стартовая точка при внедрении любой CDP или product analytics платформы.

---

### GL-3. Thomke "Experimentation Works" — Methodology
| Field | Value |
|---|---|
| **Author/Maintainer** | Stefan Thomke (Harvard Business School) |
| **Type** | Book / Methodology |
| **Geo** | 🌍 Global |
| **Level** | Advanced |
| **Est. time to consume** | 8–10 hours |
| **Cost** | ~$30 (print/Kindle, 2026) |
| **URL** | https://www.hbs.edu/faculty/Pages/item.aspx?num=56417 |

**Why it matters:** Академически строгое руководство по построению культуры экспериментирования в крупных компаниях — с кейсами Booking.com, Microsoft, Amazon. Даёт методологическую основу для A/B-тестирования на уровне организации, а не только технических инструментов.

---

### GL-4. PostHog "Product Analytics Playbook"
| Field | Value |
|---|---|
| **Author/Maintainer** | PostHog |
| **Type** | Open-source Playbook |
| **Geo** | 🌍 Global |
| **Level** | Intermediate |
| **Est. time to consume** | 3–5 hours |
| **Cost** | Free |
| **URL** | https://posthog.com/blog/product-analytics-playbook *(URL — verify)* |

**Why it matters:** Практическое руководство по product analytics без vendor lock-in, написанное командой open-source платформы. Отличается честностью о компромиссах (autocapture vs manual), privacy-first подходом и примерами реальных команд, перешедших с Mixpanel/Amplitude.

---

### GL-5. Martech Alliance / MarTech Tribe — Global Practitioner Hub
| Field | Value |
|---|---|
| **Author/Maintainer** | Martech Alliance |
| **Type** | Community + Research Hub |
| **Geo** | 🌍 Global |
| **Level** | Intermediate → Advanced |
| **Est. time to consume** | Ongoing |
| **Cost** | Free / ~$99/year (premium) |
| **URL** | https://martechalliance.com/ |

**Why it matters:** Ежегодные State of Martech Reports, case studies от Fortune 500 и практические гайды по интеграции analytics стека. Особенно ценны research reports по CDP adoption, composable analytics и first-party data strategies — с реальными enterprise данными.

---

## Appendix: 12-Week Learning Path

Программа для нового сотрудника, входящего в роль analytics/tracking specialist. Предполагает 6–10 часов в неделю.

---

**Week 1 — Measurement Mindset**
- Читать: "Web Analytics 2.0" (Kaushik), Chapters 1–5
- Практика: Настроить GA4 демо-аккаунт, изучить event model vs session model
- Ресурс: Google Analytics Academy GA4 — Модули 1–2

**Week 2 — Frameworks & Vocabulary**
- Читать: AARRR Framework (Dave McClure), HEART Framework (Google Research paper)
- Практика: Построить AARRR-воронку для любого продукта на Miro с метриками на каждом уровне
- Ресурс: North Star Playbook (Amplitude) — прочитать полностью

**Week 3 — GA4 Technical Depth**
- Читать: Measure Academy (Julius Fedorovicius) — GA4 section
- Практика: Analytics Mania туториалы: Enhanced Ecommerce, Custom Dimensions, BigQuery Export
- Ресурс: Simo Ahava — прочитать 3 статьи по GA4 implementation

**Week 4 — Lean Analytics & Metrics Selection**
- Читать: "Lean Analytics" (Croll & Yoskovitz), полностью
- Практика: Выбрать OMTM для гипотетического стартапа, обосновать выбор по AARRR стадии
- Ресурс: Occam's Razor (Kaushik) — 5 последних статей

**Week 5 — Behavioural Analytics**
- Курс: Amplitude Academy — Funnel Analysis + Retention Analysis модули
- Практика: Построить retention curve в Amplitude Sandbox, провести когортный анализ
- Читать: Cohort Analysis methodology (Andrew Chen)

**Week 6 — Attribution & Multi-Touch**
- Читать: Google Attribution Models Documentation (все 6 моделей)
- Практика: Сравнить last-click vs data-driven attribution на одном аккаунте в GA4
- Ресурс: UID2.0 spec введение (30 мин), Privacy Sandbox overview

**Week 7 — GTM & Server-Side Tracking**
- Практика: CXL / Measure Academy — GTM fundamentals track
- Читать: Simo Ahava — Server-Side Tagging guide полностью
- Задание: Настроить сервер-сайд GA4 в Cloud Run (free tier)

**Week 8 — RU Ecosystem**
- Курс: Яндекс.Практикум или Karpov.Courses — первые 2 модуля
- Читать: Roistat база знаний — сквозная аналитика (3–4 статьи)
- Практика: Настроить Яндекс.Метрику + Вебвизор на тестовом сайте

**Week 9 — Standards & Specs**
- Читать: Segment Spec полностью (3–4 часа)
- Практика: Спроектировать event taxonomy для e-commerce проекта используя Segment naming conventions
- Ресурс: RudderStack Event Spec — сравнить с Segment

**Week 10 — Experimentation Discipline**
- Читать: "Experimentation Works" (Thomke) — Chapters 1–3 + key methodology
- Практика: RICE-приоритизация 10 аналитических гипотез, оформить backlog
- Ресурс: Unify GTM A/B Testing Framework

**Week 11 — Storytelling & Dashboards**
- Читать: "Storytelling with Data" (Knaflic) — полностью
- Практика: Переделать один из своих дашбордов применяя принципы книги
- Ресурс: MetricHQ — стандартизировать метрический словарь в команде

**Week 12 — OKRs, Benchmarks & Full-Stack Synthesis**
- Читать: "Measure What Matters" (Doerr) — Chapters 1–4
- Практика: Написать OKR для аналитической команды с 3 Key Results и метриками
- Ресурс: SimilarWeb + Mixpanel Benchmarks — сравнить текущие показатели с индустрией
- Итог: Презентация "Аналитический стек и метрики команды" для стейкхолдеров

---

*Wave 04 compiled April 2026 | 50 entries | Category: `01-analytics-tracking`*
