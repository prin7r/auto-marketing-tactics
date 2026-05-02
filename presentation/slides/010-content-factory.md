---
title: "Content Factory Cycle"
subtitle: "AI-контент → дистрибуция по 4 каналам → UGC"
kicker: "010 / 029"
---

## Content

**Source:** cat08 — content briefs drive draft generation by Claude Sonnet 4.6 → uniqueness check → publish.

**4 distribution channels:**

- **(a) cat12 — Thought Leadership:** long-form articles, research-backed posts.
- **(b) cat13 — SMM:** repurposed snippets, visual content, scheduled posting.
- **(c) cat09 — Email:** newsletter sequences, nurture drips, personalized sends.
- **(d) cat15 — Reputation:** review site management, testimonials, ratings.

**UGC feedback loop:** Reviews and social mentions → sentiment classifier (RU + EN) → topic adjustment → new brief for cat08.

---

## Notes

- Claude Sonnet 4.6 is the sole LLM for cats 08, 10, 12, 13, 15 (no GPT-4/3.5).
- Sentiment classifier is a shared module used by cats 10, 13, 15 (DRY — not replicated).
- Content repurposer auto-generates platform-adapted variants per channel spec.
