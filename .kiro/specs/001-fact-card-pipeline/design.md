# Design — 001 Fact-Card Pipeline

## Overview
A deterministic retrieval layer inside a Next.js 15 (App Router, TypeScript strict) application.
Ported 1:1 from the verified Python prototype at `pipeline/factcards.py` (kept in-repo as reference).
Two free external APIs, no keys, no AI in this layer.

## Modules
| Module | Responsibility |
|---|---|
| `src/lib/retrieval/types.ts` | FactCard / BroadcastData / CityConfig types + constants (forbidden-claim lists, license notes) |
| `src/lib/retrieval/http.ts` | curl-style fetch wrapper: retries, exponential backoff + jitter, dual-host failover |
| `src/lib/retrieval/cache.ts` | Disk cache for raw API responses (`.cache/`, gitignored) |
| `src/lib/retrieval/wikipedia.ts` | On-This-Day client: events / births / deaths feeds + REST page summaries |
| `src/lib/retrieval/weather.ts` | Open-Meteo ERA5 client → weather fact card with provenance_meta + reanalysis disclaimer |
| `src/lib/retrieval/factCardBuilder.ts` | Orchestrator: year filter → coverage gate → summary enrichment → card assembly |
| `src/lib/retrieval/seedDates.ts` | Curated-date registry (data-driven) |
| `src/lib/retrieval/index.ts` | Public API: `retrieveBroadcastData(date, city?)` |
| `app/api/broadcast/[date]/route.ts` | HTTP surface for the orchestrator |
| `app/debug/[date]/page.tsx` | Verification screen (renders cards raw — no styling decisions yet) |

## Data flow
```
GET /api/broadcast/1996-06-26
  → seeded? → return data/fact-cards/1996-06-26.json
  → else: fetch events feed (dual host, cache-first)
        → filter year → coverage gate (<4 → births/deaths fallback)
        → enrich ≤5 summaries (spaced, retried)
        → weather card (ERA5, labeled reconstruction)
        → cache raw responses → return BroadcastData
```

## Key decisions
- **No LLM in this layer.** Grounding is reproducible: same inputs → same cards. AI enters only at
  presentation (spec 002+), governed by `.kiro/steering/grounding-policy.md`.
- **Cache-first + backoff.** Wikimedia intermittently 500s under bursts (observed in prototype);
  spaced requests, retries, and disk caching make reruns free and deterministic.
- **Honest coverage.** Sparse years yield "quiet day" broadcasts from dense anniversary feeds —
  the system never invents to fill airtime.
- **Licensing.** Every card stores license_note (CC BY-SA 4.0); scripts in later specs must be
  rewritten, never copied. Facts are not copyrightable; expression is.
- **Runtime purity.** Next.js + React only; no Python, no paid services, no API keys in this layer.

## Constraints
- Node.js ≥ 20 · TypeScript strict · Tailwind (scaffold only; UI specs come later)
- External APIs: Wikipedia On-This-Day (free), Open-Meteo archive (free, ERA5 from 1940)
