# Build Verification Checklist

This document contains verification steps to confirm that THE TIME SET MVP Step 1 is complete and ready for deployment.

## Prerequisites

Before running verification, ensure:
- [ ] Node.js 20+ is installed (`node --version`)
- [ ] npm is available (`npm --version`)

## Installation

```bash
npm install
```

Expected outcome: All dependencies install without errors.

## Build Verification

### 1. TypeScript Compilation

```bash
npm run build
```

**Expected outcome:**
- No TypeScript errors
- Build completes successfully
- `.next/` directory is created
- Output shows successful page generation

### 2. Development Server

```bash
npm run dev
```

Then verify these URLs in a browser:

#### Landing Page
**URL:** `http://localhost:3000`

**Expected:**
- Page loads without errors
- Shows "THE TIME SET" header
- Lists 4 curated seed dates with Debug + API links

#### Seed Date Debug Views

**URL:** `http://localhost:3000/debug/1969-07-20` (Apollo 11)

**Expected:**
- Shows "THE TIME SET — Debug View" header
- Coverage note shows "COVERAGE GATE TRIGGERED: only 2 year-matched events"
- Displays 7 fact cards:
  - EVENT-001 (Apollo 11)
  - EVENT-002 (Football War cease fire)
  - ANNIV-003, ANNIV-004 (births)
  - ANNIV-005, ANNIV-006 (deaths)
  - WEATHER-001 (Surat weather reconstruction)
- EVENT-001 has:
  - Wikipedia source URL (clickable)
  - Evidence with Apollo article summary
  - Confidence: high
  - Permitted/Forbidden claims (collapsed)
- WEATHER-001 has:
  - Orange warning box with provenance metadata
  - Disclaimer: "Reanalysis estimate; must be presented as a reconstruction, never as a station measurement."

**URL:** `http://localhost:3000/debug/1989-11-09` (Berlin Wall)

**Expected:**
- Coverage note shows "COVERAGE GATE TRIGGERED: only 1 year-matched events"
- EVENT-001: Fall of the Berlin Wall with article summary
- Anniversary fallback: 2 births + 2 deaths
- WEATHER-001 for Surat

**URL:** `http://localhost:3000/debug/1996-03-14` (Sparse Date)

**Expected:**
- Coverage note shows "COVERAGE GATE TRIGGERED: only 0 year-matched events"
- NO EVENT-* cards (zero year-matched events)
- 2 ANNIV birth cards + 2 ANNIV death cards
- WEATHER-001 present
- Demonstrates coverage gate working correctly

**URL:** `http://localhost:3000/debug/1996-06-26` (Curator's Birthday)

**Expected:**
- Coverage note shows "COVERAGE GATE TRIGGERED: only 0 year-matched events"
- Anniversary fallback cards present
- Weather card for Surat

#### API Endpoints

**URL:** `http://localhost:3000/api/broadcast/1969-07-20`

**Expected:**
- Returns JSON response
- Structure matches:
  ```json
  {
    "target_date": "1969-07-20",
    "city": "Surat",
    "year_filtered_event_count": 2,
    "coverage_gate_triggered": true,
    "coverage_note": "COVERAGE GATE TRIGGERED: ...",
    "fact_cards": [ /* array of 7 cards */ ]
  }
  ```
- Fact cards array contains objects with all required fields:
  - id, type, event, event_date, source_tier, source, source_url
  - evidence, permitted_claims, forbidden_claims
  - confidence, retrieved_at, license_note (for event cards)

**URL:** `http://localhost:3000/api/broadcast/2000-01-01` (Unseeded date)

**Expected:**
- Returns JSON response (live retrieval)
- Coverage gate logic applies
- May take longer than seeded dates (live API calls)
- Structure matches BroadcastData schema

**URL:** `http://localhost:3000/api/broadcast/invalid-date`

**Expected:**
- HTTP 400 Bad Request
- Error message: "Invalid date format. Use YYYY-MM-DD."

### 3. Linting

```bash
npm run lint
```

**Expected outcome:**
- No ESLint errors
- Warnings are acceptable

## Code Quality Checks

### TypeScript Strict Mode

Verify `tsconfig.json` has:
```json
"strict": true
```

### No Python Dependencies

Verify `package.json` has:
- No Python-related dependencies
- No reference to `python`, `pip`, `conda`, etc.

### Cache Directory

After running any debug view or API call:

```bash
ls .cache/api-responses
```

**Expected:**
- Directory exists
- Contains `.json` files (cached API responses)
- File names match pattern: `onthisday_events_07-20.json`, `weather_Surat_1969-07-20.json`, etc.

## Seed Data Integrity

Verify seed data files exist:

```bash
ls data/fact-cards/
```

**Expected files:**
- `1969-07-20.json`
- `1989-11-09.json`
- `1996-03-14.json`
- `1996-06-26.json`

Verify each file:
- Is valid JSON
- Has `target_date`, `city`, `year_filtered_event_count`, `coverage_gate_triggered`, `coverage_note`, `fact_cards`
- `fact_cards` is a non-empty array

## Acceptance Criteria Verification

### AC1: Apollo 11 Debug View
✅ `/debug/1969-07-20` shows EVENT-001 (Apollo 11) with:
- Source URL (Wikipedia article)
- Evidence excerpts (event text + article summary)
- Coverage-gate note
- WEATHER-001 with reanalysis disclaimer

### AC2: Sparse Day Debug View
✅ `/debug/1996-03-14` shows:
- Zero invented events (no EVENT-* cards)
- Anniversary fallback cards (ANNIV-*)
- Weather card present
- Coverage note states "0 year-matched events"

### AC3: Live Retrieval (Unseeded Date)
✅ `/api/broadcast/<any-unseeded-date>` returns:
- Valid BroadcastData JSON
- Coverage-gated results (triggers when < 4 year-matched events)
- Never fabricated events

### AC4: Build Success
✅ `npm run build` passes:
- No TypeScript errors
- No runtime errors
- Zero Python dependencies

### AC5: API Response Caching
✅ Raw API responses are cached:
- `.cache/api-responses/` directory created
- JSON files present after first retrieval
- Subsequent runs reuse cached data (verify by checking file timestamps)

## Production Deployment Verification (Vercel)

If deploying to Vercel:

1. Run build locally first:
   ```bash
   npm run build
   npm start
   ```
   Test on `http://localhost:3000` (production mode)

2. Deploy to Vercel:
   ```bash
   vercel deploy
   ```

3. Verify deployed URLs:
   - Root page loads
   - All `/debug/[date]` routes work
   - All `/api/broadcast/[date]` endpoints work
   - No 500 errors in Vercel logs

## Troubleshooting

### "Module not found" errors
- Run `npm install` again
- Delete `node_modules` and `.next`, then reinstall

### TypeScript errors
- Check `tsconfig.json` paths are correct
- Ensure all `@/` imports resolve to workspace root

### API calls fail
- Check network connection
- Verify Wikipedia/Open-Meteo APIs are accessible
- Check browser console for CORS errors (should not occur in Next.js API routes)

### Cache not working
- Verify `.cache/api-responses/` directory is writable
- Check file permissions
- Review console output for cache warnings

## Sign-Off

Once all checks pass:
- [ ] All seed date debug views render correctly
- [ ] API endpoints return valid JSON
- [ ] Build completes without errors
- [ ] Live retrieval works for unseeded dates
- [ ] Coverage gate triggers correctly on sparse dates
- [ ] Weather cards show reanalysis disclaimer
- [ ] API response caching is working

**MVP Step 1 Data Foundation: VERIFIED ✅**
