---
title: "Programmatic & RTB — Go + chi + asynq"
subtitle: "Sub-100ms bid stream. Only Go in the 16-category portfolio."
kicker: "017 / 029"
---

## Content

**Go + chi + asynq** — only Go category in the portfolio; chosen for sub-100ms bid stream latency requirements (cat04).

**pgxpool config:**
- `MaxConns=20`, `MinConns=2`, `MaxConnLifetime=30m`

**Pacing health:**
- `v_pacing_health` materialized view refreshed every 5 min

**Observability:**
- Prometheus metrics at `:9090`

**OpenRTB 2.5** bid flow: `bidrequest` → validate → price → `bidresponse`

**asynq workers:** async report generation + pacing recalculation (non-bid-path)

## References

- `cat04-programmatic-rtb/implementations/impl-2-go/main.go`
- `cat04-programmatic-rtb/implementations/impl-2-go/internal/router/rtb.go`
- `cat04-programmatic-rtb/implementations/impl-2-go/internal/worker/asynq.go`
- `cat04-programmatic-rtb/implementations/impl-2-go/migrations/001_pacing_health.sql`
