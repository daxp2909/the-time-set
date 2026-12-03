# Steering — Grounding Policy (binds ALL future specs, tasks, and code)

THE TIME SET is a historical television simulator. Its core principle, frozen in the README:
**"Grounded Fiction. Honestly Labeled."**

## The five promises (non-negotiable)
1. Historical claims must have traceable evidence.
2. AI may transform presentation; it may never invent historical facts.
3. Every factual story exposes its sources (chyrons + inspectable SOURCES panel).
4. Recreated broadcasts are never presented as original recordings.
5. Uncertainty is displayed rather than concealed — "we don't know" is a feature.

## Rules for every generation task
- **Fact cards are the only source of historical truth.** Retrieval layers (spec 001) contain no AI.
- **Presentation layers (scripts, anchors, ads)** receive fact cards as their ONLY input. Every
  generated sentence carries `evidence_ids` referencing the cards it came from.
- **Deterministic validation before anything is spoken or shown:** numbers, dates, proper nouns,
  and quotations in a script line must appear in the referenced card's evidence. Unbacked content
  is rejected — one regeneration attempt with validator feedback, then replaced with the refusal
  line: *"We don't have sufficient evidence to report that detail."* Never fabricate to fill airtime.
- **LLM-judges-LLM is never sufficient alone.** Deterministic checks first; semantic review second;
  curated-date scripts get human review before submission.

## Domain-specific rules
- **Weather** is always labeled "historical weather reconstruction · ERA5 reanalysis" — never
  "actual" or "station" weather. Provenance (dataset, coords, units, timestamp) travels with the data.
- **Anniversary desk** entries may come from any year. Frame as "through the annals of {Month Day}
  through history" — never imply an entry occurred on the broadcast date.
- **Coverage gate:** sparse years → quiet-day mode. Honest emptiness beats invented richness.
- **Commercials** use fictional brands only (no trademarks). All audio synthesized or self-created
  (no copyrighted music). Wikimedia images carry on-screen attribution.
- **Labeling:** boot screen + persistent badge: "RECREATED EXPERIENCE — not an original broadcast."
- **Licensing:** Wikipedia text is CC BY-SA 4.0 — store attribution, retrieval timestamp, and
  license note per card; rewrite facts, never copy prose.

## Code standards
- TypeScript strict; no runtime Python; secrets only in `.env.local` (never committed).
- External calls: retry + backoff + jitter, cache-first, failover hosts where available.
- Every new module ships with at least one negative test proving it refuses bad input
  (e.g., validator rejects an unsupported casualty figure).
