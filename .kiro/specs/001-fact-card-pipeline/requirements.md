# Requirements — 001 Fact-Card Pipeline (Data Foundation)

> **Status:** IMPLEMENTED (documented retroactively). Built with Kiro in chat mode on 2026-12-03
> for ~9 credits; this spec records the requirements and design after the fact. Specs 002+ are
> generated natively in Kiro spec mode. (Honest process note — included deliberately.)

## Introduction
The data foundation for THE TIME SET ("Grounded Fiction. Honestly Labeled."): deterministic,
AI-free retrieval of historical **fact cards** for any chosen date. No LLM participates in this
layer — grounding must be reproducible before presentation is added.

## Requirements

### Requirement 1 — Deterministic Retrieval
1. THE SYSTEM SHALL retrieve historical events for a target date from Wikipedia's On-This-Day API
   (primary host: api.wikimedia.org; failover: en.wikipedia.org/api/rest_v1).
2. THE SYSTEM SHALL filter returned events to the exact target year (the feed spans many years).
3. WHEN fewer than 4 year-matched events exist, THE SYSTEM SHALL trigger the coverage gate and
   retrieve births/deaths anniversary feeds (up to 2 entries each) instead of padding with invention.
4. THE SYSTEM SHALL enrich up to 5 year-matched events with Wikipedia article-summary extracts as evidence.
5. THE SYSTEM SHALL retrieve historical weather from the Open-Meteo archive API (ERA5/ERA5-Land) and
   label it as a **reanalysis reconstruction**, never as station observations.
6. THE SYSTEM SHALL record provenance on every fact card: id, type, event text, event_date,
   source_tier, source, source_url, evidence[], permitted_claims[], forbidden_claims[], confidence,
   retrieved_at, license_note (CC BY-SA 4.0 for Wikipedia text).
7. THE SYSTEM SHALL cache all raw API responses to disk and prefer cached data over re-fetching.
8. IF a request fails, THE SYSTEM SHALL retry with exponential backoff + jitter, failing over between hosts.

### Requirement 2 — Seeded Curated Dates
1. THE SYSTEM SHALL serve committed seed fact-card JSON for curated dates:
   1969-07-20 (Apollo 11), 1989-11-09 (Berlin Wall), 1996-03-14 (coverage-gate demo),
   1996-06-26 (curator's birthday).
2. THE seed registry SHALL be data-driven — adding a date means adding data, not code changes.

### Requirement 3 — Broadcast API
1. THE SYSTEM SHALL expose `GET /api/broadcast/[date]` (YYYY-MM-DD).
2. THE API SHALL return seeded JSON for curated dates and run gated live retrieval for others.
3. THE API SHALL respond with `{ target_date, city, year_filtered_event_count, coverage_gate_triggered,
   coverage_note, fact_cards }` and return 404 only if retrieval fails entirely for an unseeded date.

### Requirement 4 — Debug Proof Screen
1. THE SYSTEM SHALL provide `/debug/[date]` rendering every fact card (id, type, event, source,
   clickable source_url, confidence, evidence excerpts, coverage note) — proof the data layer works
   before any presentation work.

## Acceptance Criteria
- [x] /debug/1969-07-20 shows EVENT-001 Apollo 11 with source URL + WEATHER-001 carrying the
      reanalysis disclaimer.
- [x] /debug/1996-06-26 (curator's birthday) renders a quiet-day set: anniversaries + weather,
      zero invented events.
- [x] Unseeded-date retrieval never fabricates events (coverage gate + anniversary fallback).
- [ ] `npm run build` passes locally — **PENDING: Node.js installation on dev machine** (task 12).
