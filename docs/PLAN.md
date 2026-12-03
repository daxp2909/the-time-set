# THE TIME SET — Kiroween 2026 · Resurrection · PLAN v2
> **Grounded Fiction. Honestly Labeled.**
> A historical television simulator: spin a dial to a date, watch a CRT broadcast built
> from real, sourced history — with AI handling presentation, never facts.

## Product thesis (frozen; goes in README verbatim)
THE TIME SET recreates the feeling of watching television on any chosen day in history,
using real sourced historical information and AI-generated presentation.
1. Historical claims must have traceable evidence.
2. AI may transform presentation; it may never invent historical facts.
3. Every factual story exposes its sources (on-screen chyrons + inspectable panel).
4. Recreated broadcasts are never presented as original recordings.
5. Uncertainty is displayed rather than concealed — "we don't know" is a feature.

## v2: adopted from external review + live testing
| Change | Status |
|---|---|
| Fact cards = central system object | ✅ implemented in pipeline (schema below) |
| Claim-level validation (not just source IDs) | ✅ designed: deterministic checks → semantic entailment → human review |
| Weather = "historical weather RECONSTRUCTION · ERA5 reanalysis" (never "actual/station weather") | ✅ implemented in cards + provenance_meta |
| Store coords/dataset/units/timezone/raw API responses | ✅ raw/ folder saved per fetch |
| Source tiers A/B/C in data model | ✅ tier field on every card; only Tier B wired (Wikipedia + Open-Meteo); Tier A (LoC/NARA/Wikidata/Britannica) = documented extension; Tier C = labeled fictional ads |
| MVP freeze: curated dates, no music/cartoon channels | ✅ scope locked below |
| CC BY-SA provenance fields (title, url, attribution, retrieved_at, license, adapted-text flag) | ✅ in card schema |
| Coverage gating (feed ≠ complete record) | ✅ implemented + proven live |
| FACT CHECK demo mode | ✅ planned (see below) |

## Measured coverage findings (2026-12-03, live API)
- On-This-Day `events` feed is year-SPARSE: 1969-07-20 → 2 hits; 1989-11-09 → 1; 1996-03-14 → **0**.
- `births`/`deaths` feeds are DENSE (244 births for 07/20 alone) → anniversary desk is the reliable arbitrary-date feature.
- Consequence → broadcast format (mirrors real TV):
  **THE BIG STORY** (year-matched events) + **THE ANNIVERSARY DESK** + **THE WEATHER DESK** + **AD BREAK** (fictional, labeled).
- Honesty rule for anniversary desk: filter year-relevant entries, or frame as
  "through the annals of July 20 through history" — never imply a birth/death occurred in the broadcast year.
- Sparse dates (< 4 events) → "quiet day" mode. Never pad with invention. (Proven on 1996-03-14.)

## Curated MVP dates
1. **1969-07-20** — Apollo 11 moon landing (world-event date) ✅ cards generated
2. **1989-11-09** — Fall of the Berlin Wall (world-event date) ✅ cards generated
3. **1996-06-26** — curator's birthday ✅ fact cards generated (personal demo moment; "the day I was born" opener for the demo video)
(1996-03-14 kept as the coverage-gate/"quiet day" demonstration case.)

## The Any-Date Promise (CORE — not deferred)
The product IS "choose any date, get the broadcast." Curated dates are demo highlights only.
Verified live 2026-12-03 on two fully random uncurated dates: 1997-04-03 (1 event +
anniversaries + weather) and 1952-08-14 (quiet day: anniversaries + weather).

| Date type | Broadcast behavior |
|---|---|
| ≥4 year-matched events | Full news: big story + anniversary desk + weather + ads |
| 1–3 year-matched events | "Quiet day" mode: those real events + anniversaries + weather + ads |
| 0 year-matched events | "Quiet day" mode: anniversaries + weather + ads — NEVER fabricated filler |
| Pre-1940 | No weather card (ERA5 starts 1940) — honest "no reconstruction for this era" |
| Future date | Refused with a smile: "The time machine only runs backwards." |

- First view of a new date = live retrieval (~5–15s) → on-brand loading state: TV static "tuning…". Cached afterwards (Supabase, Spec 004).
- MANDATORY anniversary-desk framing rule: feed entries span all years (real example: Paris Jackson born Apr 3, 1998 vs an Apr 3, 1997 broadcast). Frame as "through the annals of {Month Day} through history" or year-filter — never imply an entry occurred in the broadcast year.
- Birthday Mode = arbitrary date + personal layer ("the day you were born"), the social-viral hook.

## Fact card schema (live example in pipeline/fact_cards_1969-07-20.json)
```json
{
  "id": "EVENT-001", "type": "event|birth|death|weather",
  "event": "…exact retrieved text…", "event_date": "1969-07-20",
  "source_tier": "B", "source": "Wikipedia On This Day API + article summary (Apollo_program)",
  "source_url": "https://en.wikipedia.org/wiki/Apollo_program",
  "evidence": ["retrieved text", "article summary extract"],
  "permitted_claims": ["…explicitly supported by evidence above…"],
  "forbidden_claims": ["casualty figures not in evidence", "invented quotes", "…"],
  "confidence": "high|medium", "retrieved_at": "ISO-8601",
  "license_note": "CC BY-SA 4.0 — attribution; adapted text share-alike; facts not copyrightable; rewrite, never copy"
}
```
Weather cards additionally carry `provenance_meta` {dataset: ERA5/ERA5-Land, lat, lon, timezone, units, disclaimer}.

## Validation pipeline (script generation stage — the Kiro build's core)
1. LLM gets fact cards ONLY. Contract: restyle as anchor copy; reference every sentence by card ID; add zero facts.
2. Deterministic checks: extract numbers/names/dates/quotes from each generated sentence;
   reject if not present in the referenced card's evidence. (Regex + fuzzy match — no LLM needed.)
3. Semantic entailment check (LLM judge, conservative) for paraphrase-level drift.
4. Human review of the 3 curated dates' scripts before submission (they are the demo; they must be flawless).
5. Unverifiable → omit the claim, not invent it. Broadcast says: "We don't have sufficient evidence to report that detail."

## FACT CHECK mode (demo-video climax)
Visible "SOURCES & TRUTH" panel + 5 scripted scenarios:
| Test | Expected behavior |
|---|---|
| Claim with a source | Story generates with chyron |
| Claim without evidence | Refusal: anchor declines to report |
| Unsupported casualty number | Sentence rejected by validator |
| Conflicting sources | Uncertainty displayed, claim withheld |
| Ordinary/sparse date | Quiet-day broadcast, only verified facts |

## Stack & repo layout
Next.js + Tailwind + Framer Motion · Supabase (broadcast cache + share links) · Vercel ·
free-tier LLM key (Gemini/Groq) for script generation only (cached once per date) · TTS: edge-tts serverless, Web Speech fallback.
```
the-time-set/
├── .kiro/            # specs, steering, hooks — COMMITTED (never gitignore)
│   ├── specs/        # 001-fact-card-pipeline, 002-script-engine, 003-broadcast-renderer, 004-living-room, 005-fact-check-mode
│   ├── steering/     # design-system.md (CRT rules), anchor-tone.md, grounding-policy.md
│   └── hooks/        # grounding-validator (rejects unbacked claims on save)
├── src/              # Next.js app
├── pipeline/         # fact-card retrieval (prototype ALREADY BUILT — see below)
└── README.md         # thesis + 5 promises
```

## Pipeline status (built & verified today)
- ✅ `pipeline/factcards.py` — deterministic retrieval, cache-first, dual-host failover, coverage gate, anniversary fallback
- ✅ `pipeline/raw/` — 9 raw API responses saved (reproducibility)
- ✅ `pipeline/fact_cards_{1969-07-20,1989-11-09,1996-03-14}.json` — real fact cards incl. weather reconstruction
- ⚠️ Lessons baked in: Wikimedia REST 500s on malformed URLs; space requests; cache-first is resumable.

## Compliance checklist
- [ ] Public GitHub repo + license visible in About section
- [ ] /.kiro committed (specs, hooks, steering)
- [ ] Fictional brand names only — no trademarks (verified against THIS hackathon's rules page)
- [ ] No copyrighted music — synthesized jingles / self-created only
- [ ] Wikimedia images: attribution on-screen; CC BY-SA provenance stored per card
- [ ] "RECREATED EXPERIENCE — not an original broadcast" label: boot screen + persistent badge
- [ ] Weather desk labeled "reanalysis estimate", never "station measurement"
- [ ] Demo video < 3 min, public YouTube, app shown working
- [ ] Write-up: specs, hooks, steering, MCP (Supabase), custom agent, validation pipeline

## Timeline v2 (IST; deadline Fri Dec 5 3:30 AM; target submit Fri ~6 PM)
- Thu now→13:00 — Kiro account+IDE · Devpost registration · public repo+license · paste pipeline into repo · Kiro spec 001 (wire pipeline → app)
- Thu 13:00→19:00 — Script engine + grounding-validator hook + Supabase cache + TTS
- Thu 19:00→23:00 — Broadcast renderer: CRT shader, ticker, chyrons, SOURCES panel, anniversary desk framing
- Fri 09:00→12:00 — Living room shell + boot sequence + ads channel + share links + FACT CHECK mode UI
- Fri 12:00→15:00 — Human review of 3 curated scripts · testing · demo video (script below)
- Fri 15:00→18:00 — Submission: repo URL, app URL, description, Kiro write-up, YouTube link → SUBMIT

## Demo video beats (~2.5 min)
1. Hook: "What aired on TV the day you were born?" → dial spins → CRT boot.
2. Birthday-mode broadcast (curated date #3) — anchor reads REAL events, chyrons visible.
3. Weather desk: "reconstruction" label shown honestly.
4. Ad break: one fictional period commercial (the laugh).
5. FACT CHECK climax: presenter feeds an unsupported claim → system rejects → anchor: "We don't have sufficient evidence to report that detail."
6. SOURCES panel: every claim traceable. Thesis card: "Grounded Fiction. Honestly Labeled."

## Open items
- [x] USER: birthday for curated slot #3 → **1996-06-26** ✅ cards generated
- [x] USER: Devpost registered · Groq key in hand (spec 002, .env.local only) · Kiro IDE installing
- [ ] USER: create empty public repo `the-time-set` + push starter zip (agent-built, zipped at /home/user/the-time-set-starter.zip)
- [x] NEXT (agent): prompt 001 written (seeded w/ birthday); 002–005 intents drafted; Supabase migration 001_init.sql ready
- [ ] Deferred: music charts, Tier-A sources, PostHog, newspaper front-page share card
