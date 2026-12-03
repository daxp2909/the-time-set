# Kiro Prompt 001 — Broadcast Data Foundation
**How to use:** Open the repo in Kiro IDE → start a new SPEC → paste everything between the markers.
**Before pasting:** copy this workspace's `kiroween/pipeline/` folder into the repo root (reference material) and have your curated dates finalized.

=== COPY EVERYTHING BELOW INTO KIRO ===

Build the data foundation for "THE TIME SET" — a historical television simulator for the Kiroween 2026 hackathon. Product thesis: "Grounded Fiction. Honestly Labeled." The app recreates the feeling of watching television on any chosen day in history using only real, sourced facts; AI transforms presentation and never invents history.

This first spec covers MVP step 1 ONLY: app scaffold + the fact-card data layer + one proof screen. No TV/CRT UI, no LLM calls, no audio, no Supabase yet.

TECH STACK (strict):
- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- Deploy target: Vercel
- No Python at runtime. The repo contains a Python prototype at pipeline/factcards.py — treat it as REFERENCE ONLY and port its logic to TypeScript under src/lib/retrieval/.

CORE CONCEPT — FACT CARDS:
Every historical claim in the app originates from a "fact card". Schema:
{
  "id": "EVENT-001",
  "type": "event" | "birth" | "death" | "weather",
  "event": "<exact retrieved text>",
  "event_date": "YYYY-MM-DD",
  "source_tier": "B",
  "source": "Wikipedia On This Day API [+ article summary (Title)]",
  "source_url": "https://en.wikipedia.org/wiki/...",
  "evidence": ["<retrieved text>", "<article summary extract>"],
  "permitted_claims": ["<claims explicitly supported by evidence>"],
  "forbidden_claims": ["casualty/monetary figures not in evidence", "invented quotes or eyewitness accounts", "unsupported public-reaction descriptions", "exact times/durations/magnitudes not stated", "anything not present in the fact cards"],
  "confidence": "high" | "medium",
  "retrieved_at": "<ISO-8601>",
  "license_note": "Wikipedia text: CC BY-SA 4.0 — attribution required; adapted text must remain share-alike. Facts are not copyrightable; scripts must be rewritten, not copied."
}
Weather cards additionally carry provenance_meta: { dataset: "ERA5/ERA5-Land via Open-Meteo archive API", latitude, longitude, timezone, units, disclaimer: "Reanalysis estimate; must be presented as a reconstruction, never as a station measurement." }

RETRIEVAL MODULE (port of pipeline/factcards.py):
1. Wikipedia On This Day feeds:
   - Primary: https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/{events|births|deaths}/{mm}/{dd}
   - Failover: https://en.wikipedia.org/api/rest_v1/feed/onthisday/{events|births|deaths}/{mm}/{dd}
   - Always send a descriptive User-Agent header.
2. YEAR FILTER: the events feed is sparse — filter returned events to the exact target year.
3. COVERAGE GATE: if fewer than 4 year-matched events exist, do NOT pad or invent. Fall back to the births and deaths feeds (add up to 2 entries each, type "birth"/"death"), and mark coverage_gate_triggered=true. Anniversary entries must never be presented as having occurred in the target year (framing rule lives in a later spec; just preserve the data honestly).
4. SUMMARY ENRICHMENT: for up to 5 year-matched events, fetch https://en.wikipedia.org/api/rest_v1/page/summary/{title}; append the extract to evidence; fill source_url. Space summary requests ~1s apart; retry 500s with exponential backoff + jitter (Wikimedia intermittently 500s under bursts).
5. WEATHER: https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lon}&start_date={date}&end_date={date}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FKolkata — labeled everywhere as "Historical weather reconstruction" (ERA5 reanalysis, NOT station observations). Store provenance_meta exactly as specified.
6. CACHE-FIRST: save every raw API response; on re-run for the same inputs, reuse cached responses instead of refetching.
7. Default weather city: Surat, India (latitude 21.17, longitude 72.83, timezone Asia/Kolkata). City is a parameter.

SEED DATA (commit into the repo):
Run the retrieval for three curated dates and commit results to data/fact-cards/{date}.json:
- 1969-07-20 (Apollo 11 moon landing) — reference output: pipeline/fact_cards_1969-07-20.json
- 1989-11-09 (Fall of the Berlin Wall) — reference output: pipeline/fact_cards_1989-11-09.json
- 1996-03-14 (sparse date: 0 year-matched events — the coverage-gate demonstration) — reference output: pipeline/fact_cards_1996-03-14.json
- 1996-06-26 (the curator's birthday — the emotional demo moment) — reference output: pipeline/fact_cards_1996-06-26.json
Keep the seed list data-driven, not hardcoded.

API ROUTE:
- GET /api/broadcast/[date] (date = YYYY-MM-DD)
  - Curated/seeded dates → return the committed JSON.
  - Other dates → run live retrieval with the coverage gate.
  - Response shape: { target_date, city, year_filtered_event_count, coverage_gate_triggered, coverage_note, fact_cards }.
  - 404 only if retrieval fails entirely for an unseeded date.

PROOF SCREEN (not polished):
- Route /debug/[date]: renders all fact cards for a date as simple readable HTML — id, type, event text, source, clickable source_url, confidence, evidence excerpts, and the coverage note. Purpose: verify the data layer end-to-end before any UI work.

ACCEPTANCE CRITERIA:
1. /debug/1969-07-20 shows EVENT-001 (Apollo 11) with source URL, evidence excerpts, coverage-gate note, and WEATHER-001 carrying the reanalysis disclaimer.
2. /debug/1996-03-14 shows a quiet-day set: zero invented events, anniversary fallback cards present, weather card present.
3. /api/broadcast/<unseeded date> returns coverage-gated live results — never fabricated events.
4. npm run build passes; zero Python dependencies at runtime.
5. Raw API responses are cached to disk during retrieval and reused on subsequent runs.

OUT OF SCOPE (later specs): CRT/TV UI, anchor-script LLM generation, grounding validator hooks, TTS/audio, Supabase persistence, share links, FACT CHECK mode, commercials.

=== END OF PROMPT ===

---

## Specs 002–005 (intents — full prompts written after 001 lands)

**002 — Script Engine + Grounding Validator:** LLM generates anchor scripts from fact cards ONLY (per-sentence evidence_ids contract); deterministic validator extracts numbers/names/dates/quotes and rejects anything absent from the referenced card's evidence; refusal behavior ("We don't have sufficient evidence to report that detail"); implemented as a Kiro agent hook that runs the validator on every script file; TTS via edge-tts serverless with Web Speech API fallback; human-review checklist for the curated dates.

**003 — Broadcast Renderer:** CRT shader (scanlines/curvature/vignette), anchor scene, scrolling ticker, source chyrons, anniversary-desk honest framing ("through the annals of {Month Day} through history" OR year-relevance filter), weather desk reconstruction label, Ken Burns on Wikimedia photos, Web Audio synthesized jingles/static (no copyrighted audio).

**004 — Living Room + Boot + Share:** sofa POV room shell, TIME DIAL date picker, Birthday Mode, boot sequence (static → test card → title), persistent "RECREATED EXPERIENCE" badge, Supabase cache table + share links (/watch/{date}).

**005 — FACT CHECK Mode + Commercials:** SOURCES & TRUTH panel UI; 5 scripted scenarios (supported story / refusal / unsupported-number rejection / conflicting-sources uncertainty / quiet-day); one fictional period-brand commercial with synthesized jingle; demo-video support shots.
