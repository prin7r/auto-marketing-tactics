# Auto-Marketing-Tactics — Architecture Presentation BRIEF

## Subject
16-category tactical marketing implementation report. 544 files, ~3.1 MB across impl-1 (n8n) and impl-2 (native microservices). Technical decisions, compliance architecture, per-category stack breakdown.

## Canonical names (use exactly)
- `impl-1` — n8n workflow + AI scripts + SQL (16 categories)
- `impl-2` — Native TypeScript/Fastify/BullMQ microservices, no n8n (15 categories)
- `impl-2 Go` — cat04 programmatic-rtb: Go + chi + asynq (1 category)
- `cat01`..`cat16` — category identifiers
- `ФЗ-38 ERID` — Russian advertising law compliance gates
- `ФЗ-152` — Russian data protection / PII handling law
- `BullMQ` — Redis-backed TypeScript job queue (ioredis)
- `asynq` — Go job queue (uses Redis)
- `Snowflake` — warehouse-first for cat11 CRM/BI

## Forbidden tokens
- No GPT-4, GPT-3.5, gpt-4-turbo
- No placeholders like `TBD`, `TODO`, `FIXME`
- No personal names (operator-specific)
- No emoji except: 🇷🇺 🇺🇸 🇪🇺 🇨🇳 (geo flags only)

## Color palette (from design-system)
| Role | Hex |
|------|-----|
| cyan-600 | `#0891b2` — LLM/client/UI |
| emerald-600 | `#059669` — backend/kernel |
| violet-600 | `#7c3aed` — data/storage |
| amber-600 | `#d97706` — blueprint/config |
| rose-600 | `#e11d48` — security/warning |
| orange-600 | `#ea580c` — transport/external |

## Slide numbering
3-digit: `001`..`023`

## Section grouping (sidebar)
- `001..006` → Foundation
- `007..022` → Categories
- `023..023` → Next Steps

## Slide frontmatter format
```yaml
---
title: Slide Title
subtitle: one-line positioning
kicker: NNN / 023
---
```

## SVG requirements
- ViewBox: `1100×620` (single-row horizontal flow)
- White background `#ffffff`
- Subtle grid from `defs/pattern[@id="grid"]`
- Footer at y=(h-22): one memorable takeaway
- Interconnection footer at y=(h-8): `prior: sNNN · next: sNNN · standalone`
- No title text inside SVG (title lives in frontmatter/topbar)

## Slide output paths
- Slide markdown: `slides/NNN-<slug>.md`
- Slide SVG: `diagrams/NNN-<slug>.svg`

## Research files (for reference, cite specific paths)
- Research files: `NN-slug/research/01-tools-and-platforms.md` etc. (waves 01-06 done)
- impl-1: `NN-slug/implementations/impl-1/` (n8n workflows + AI scripts)
- impl-2: `NN-slug/implementations/impl-2/` (TypeScript or Go microservice)

## Key facts to cite accurately
- 16 categories, 544 files, ~3.1 MB (impl-2 only)
- impl-2: 15 cats TypeScript+Fastify+BullMQ, 1 cat Go+chi+asynq (cat04)
- cat04 chosen for Go due to low-latency bid stream requirements
- cat11 uses Snowflake warehouse-first (not PostgreSQL)
- Compliance: ФЗ-38 ERID (cats 03,05,10,14), ФЗ-152 PII hashing (all handling client data), Gmail/Yahoo Feb 2024 (cat09)
- AI routes: Claude Sonnet 4.6 in cats 08,10,12,13,15 (no GPT-4/3.5)
- PostgreSQL partitioning: events/insights/clicks/bids_daily by month/quarter/week
- BullMQ workers: native TS, graceful shutdown, 3+ workers per cat
- Unit tests: 3+ per category

## Hard rules for agents
1. Read this BRIEF.md in full before writing anything
2. Read `references/design-system.md` and `references/svg-patterns.md` from the skill directory
3. Produce both `.md` and `.svg` for each slide in your range
4. Every claim must cite a specific file path or verified fact
5. Keep SVG content at y ≥ 90 (below topbar)
6. Report in ≤300 words what you produced
