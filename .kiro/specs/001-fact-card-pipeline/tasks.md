# Tasks — 001 Fact-Card Pipeline

> Execution note: tasks 1–11 were implemented by Kiro in chat mode (2026-12-03, ~9 credits);
> this task list records them truthfully. Task 12 is genuinely pending.

- [x] 1. Scaffold Next.js 15 (App Router) + TypeScript strict + Tailwind + ESLint config
- [x] 2. Define fact-card types, constants, forbidden-claim lists, license notes (`types.ts`)
- [x] 3. HTTP layer: retry + exponential backoff + jitter + dual-host failover (`http.ts`)
- [x] 4. Disk cache for raw API responses, gitignored (`.cache/`) (`cache.ts`)
- [x] 5. Wikipedia On-This-Day client: events/births/deaths feeds + article summaries (`wikipedia.ts`)
- [x] 6. Open-Meteo ERA5 weather client with reconstruction labeling + provenance_meta (`weather.ts`)
- [x] 7. Orchestrator: year filter, coverage gate (<4 events → anniversary fallback), enrichment,
      card assembly (`factCardBuilder.ts`)
- [x] 8. Data-driven curated-date seed registry (`seedDates.ts`)
- [x] 9. Commit seed fact-card JSON for 4 curated dates (1969-07-20, 1989-11-09, 1996-03-14,
      1996-06-26) to `data/fact-cards/`
- [x] 10. `GET /api/broadcast/[date]` route (seeded JSON or gated live retrieval; 404 on total failure)
- [x] 11. `/debug/[date]` proof screen rendering all cards with sources + coverage note
- [ ] 12. **Build verification:** install Node.js LTS on dev machine → `npm install` → `npm run build`
      → `npm run dev` → confirm `/debug/1996-06-26` renders the birthday broadcast data
      *(blocked on Node.js install — first action of next work session)*
