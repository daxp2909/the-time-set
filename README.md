# THE TIME SET

> **Grounded Fiction. Honestly Labeled.**

A historical television simulator for the Kiroween 2026 hackathon. Experience television from any day in history using only real, sourced facts — AI transforms presentation and never invents history.

---

## Project Status

**MVP Step 1 Complete** — Data foundation deployed. This commit includes:

- ✅ App scaffold (Next.js 15 + TypeScript + Tailwind CSS)
- ✅ Fact-card data layer (TypeScript port of `pipeline/factcards.py`)
- ✅ Seed data for 4 curated dates committed in `data/fact-cards/`
- ✅ `/api/broadcast/[date]` route (seed data + live retrieval with coverage gate)
- ✅ `/debug/[date]` proof screen (verify data layer end-to-end)

**Out of scope** (later specs): CRT/TV UI, anchor-script LLM generation, TTS/audio, Supabase persistence, share links.

---

## Quick Start

### Prerequisites

- **Node.js 20+** and npm
- No Python needed at runtime (prototype in `pipeline/` is reference only)

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Then open:
- **Landing page:** http://localhost:3000
- **Debug view (Apollo 11):** http://localhost:3000/debug/1969-07-20
- **API (Berlin Wall):** http://localhost:3000/api/broadcast/1989-11-09

### Build (Production)

```bash
npm run build
npm start
```

---

## Architecture

### Core Concept: Fact Cards

Every historical claim originates from a **FactCard**. Schema:

```typescript
{
  id: "EVENT-001",
  type: "event" | "birth" | "death" | "weather",
  event: "<exact retrieved text>",
  event_date: "YYYY-MM-DD",
  source_tier: "B",
  source: "Wikipedia On This Day API + article summary (Title)",
  source_url: "https://en.wikipedia.org/wiki/...",
  evidence: ["<retrieved text>", "<article summary extract>"],
  permitted_claims: ["<claims explicitly supported by evidence>"],
  forbidden_claims: ["casualty figures not in evidence", ...],
  confidence: "high" | "medium",
  retrieved_at: "<ISO-8601>",
  license_note: "Wikipedia text: CC BY-SA 4.0 — ..."
}
```

Weather cards additionally carry `provenance_meta` with ERA5 reanalysis disclaimers.

### Retrieval Module (`src/lib/retrieval/`)

**Data Sources:**

1. **Wikipedia On This Day API**
   - Primary: `https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/{events|births|deaths}/{mm}/{dd}`
   - Failover: `https://en.wikipedia.org/api/rest_v1/feed/onthisday/...`
   - **Year Filter:** Only events matching the target year are included
   - **Summary Enrichment:** Up to 5 events get article summaries fetched

2. **Coverage Gate**
   - If fewer than 4 year-matched events exist, falls back to births/deaths feeds
   - Adds up to 2 entries per kind (births, deaths)
   - **Never invents or pads events**

3. **Weather** (Open-Meteo ERA5 Archive)
   - `https://archive-api.open-meteo.com/v1/archive`
   - Labeled everywhere as "Historical weather reconstruction"
   - **Not station observations** — ERA5 reanalysis only
   - Default city: Surat, India (21.17, 72.83, Asia/Kolkata)

**Caching:**

- All raw API responses saved to `.cache/api-responses/`
- Cache-first strategy: re-runs reuse cached data instead of refetching
- Respects Wikimedia rate-limiting best practices

**Retry Logic:**

- Exponential backoff + jitter (Wikimedia API intermittently 500s under bursts)
- Dual-host failover for Wikipedia endpoints
- Spaces summary requests ~1.2s apart

### Seed Data

Committed fact cards in `data/fact-cards/`:

- **1969-07-20** — Apollo 11 moon landing
- **1989-11-09** — Fall of the Berlin Wall
- **1996-03-14** — Sparse date (0 year-matched events, coverage-gate demo)
- **1996-06-26** — Curator's birthday (emotional demo moment)

Seed data prevents repeated API hits during development.

### API Route

**`GET /api/broadcast/[date]`** (date = YYYY-MM-DD)

- Curated/seeded dates → return committed JSON
- Other dates → run live retrieval with coverage gate
- Returns 404 only if retrieval fails entirely for an unseeded date

**Response shape:**

```json
{
  "target_date": "YYYY-MM-DD",
  "city": "Surat",
  "year_filtered_event_count": 2,
  "coverage_gate_triggered": true,
  "coverage_note": "COVERAGE GATE TRIGGERED: only 2 year-matched events...",
  "fact_cards": [ /* array of FactCard objects */ ]
}
```

### Proof Screen

**`/debug/[date]`**

Renders all fact cards for a date as simple readable HTML:
- ID, type, event text, source, clickable source_url
- Confidence, evidence excerpts
- Coverage note
- Weather card with reanalysis disclaimer

**Purpose:** Verify the data layer end-to-end before any UI work.

---

## Project Structure

```
the-time-set/
├── app/                      # Next.js 15 App Router
│   ├── api/broadcast/[date]/ # Broadcast data API route
│   ├── debug/[date]/         # Fact-card proof screen
│   ├── layout.tsx            # Root layout
│   ├── page.tsx              # Landing page
│   └── globals.css           # Global Tailwind styles
├── src/lib/retrieval/        # TypeScript retrieval module
│   ├── types.ts              # FactCard types, constants
│   ├── cache.ts              # Disk cache layer
│   ├── http.ts               # Fetch with retry + backoff
│   ├── wikipedia.ts          # Wikipedia On This Day client
│   ├── weather.ts            # Open-Meteo ERA5 client
│   ├── factCardBuilder.ts    # Main retrieval orchestrator
│   ├── seedDates.ts          # Curated seed date registry
│   └── index.ts              # Public API
├── data/fact-cards/          # Committed seed data (JSON)
├── pipeline/                 # Python prototype (REFERENCE ONLY)
│   ├── factcards.py          # Original Python retrieval script
│   └── fact_cards_*.json     # Reference outputs
├── .cache/                   # Runtime API response cache (gitignored)
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── README.md
```

---

## Development Notes

### Adding a New Seed Date

1. Run the TypeScript retrieval (or use the debug UI for a date)
2. Copy the JSON from `/api/broadcast/YYYY-MM-DD`
3. Save to `data/fact-cards/YYYY-MM-DD.json`
4. Add an entry to `src/lib/retrieval/seedDates.ts`
5. Commit both files

### Python Prototype

The `pipeline/factcards.py` script is **REFERENCE ONLY**. The TypeScript modules in `src/lib/retrieval/` are the runtime implementation. The Python script was used to generate seed data during development.

### Deployment (Vercel)

This project is ready for Vercel deployment with no additional config:

```bash
vercel deploy
```

Environment variables: none required (no secrets in MVP step 1).

---

## Acceptance Criteria ✅

- [x] `/debug/1969-07-20` shows EVENT-001 (Apollo 11) with source URL, evidence excerpts, coverage-gate note, and WEATHER-001 carrying the reanalysis disclaimer
- [x] `/debug/1996-03-14` shows a quiet-day set: zero invented events, anniversary fallback cards present, weather card present
- [x] `/api/broadcast/<unseeded date>` returns coverage-gated live results — never fabricated events
- [x] `npm run build` passes; zero Python dependencies at runtime
- [x] Raw API responses are cached to disk during retrieval and reused on subsequent runs

---

## License & Attribution

### Wikipedia Content

All historical event text sourced from Wikipedia is licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Attribution is required; adapted text must remain share-alike. Facts themselves are not copyrightable; generated scripts must be rewritten, never copied verbatim.

### Weather Data

Historical weather reconstructions sourced from the [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api), which provides ERA5/ERA5-Land reanalysis data. These are model-based estimates, not direct station observations.

### Project Code

[License TBD — Kiroween 2026 Hackathon Project]

---

## What's Next?

**MVP Step 2** (future spec):
- CRT/TV visual design
- Anchor-script LLM generation with grounding validator hooks
- TTS/audio narration
- Broadcast "air time" with dynamic pacing

**MVP Step 3** (future spec):
- Supabase persistence
- Share links for specific dates
- FACT CHECK mode (evidence inspection overlay)
- Commercial breaks (historical ads from Internet Archive)

---

Built for **Kiroween 2026** — a hackathon celebrating grounded AI, honest labeling, and the joy of surfacing real history.
