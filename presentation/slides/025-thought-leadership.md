---
title: "Thought Leadership — AI Content Factory + Multi-Platform Distribution"
subtitle: "Claude Sonnet 4.6 only. LinkedIn + VC.ru + Habr + Telegram cross-posting."
kicker: "025 / 029"
---

## Architecture

```
content source
    │
    ▼
Claude Sonnet 4.6
    │
    ├─────────────────────── LinkedIn (organic)
    ├─────────────────────── VC.ru (organic)
    ├─────────────────────── Habr (organic)
    └─────── ERID gate ───── Telegram (paid/ФЗ-38)
```

## Stack

- **LLM**: Claude Sonnet 4.6 exclusively (no GPT-4/3.5)
- **Repurposer worker**: long-form source → platform-adapted variants
- **Platforms**: LinkedIn, VC.ru, Habr, Telegram
- **Paid-tier gate**: ФЗ-38 ERID gate applied before any paid channel
- **X API**: requires $200/mo paid tier minimum
- **Content calendar**: automated scheduling with platform-specific windows
- **Formatting**: per-channel adapter (LinkedIn article vs Telegram post vs Habr tutorial vs VC.ru news)

## Compliance

- ФЗ-38 ERID gate enforced on all paid posts (Telegram paid, X promoted)
- ERID appended to all advertising-labeled content
- Content calendar respects per-platform posting frequency limits

## Key Fact

Claude Sonnet 4.6 routes: cats 08, 10, 12, 13, 15 — no GPT-4/3.5 anywhere in the stack.
