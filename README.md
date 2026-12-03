# THE TIME SET 📺

> **Grounded Fiction. Honestly Labeled.**

A historical television simulator built for **Kiroween 2026** (Resurrection category).

Spin the dial to any date → watch a CRT broadcast built from **real, sourced history**.
AI transforms presentation — it never invents facts.

## The five promises

1. Historical claims must have traceable evidence.
2. AI may transform presentation; it may never invent historical facts.
3. Every factual story exposes its sources (on-screen chyrons + inspectable panel).
4. Recreated broadcasts are never presented as original recordings.
5. Uncertainty is displayed rather than concealed — "we don't know" is a feature.

## How it works

```
date chosen
  → deterministic retrieval (NO AI):
      • Wikipedia On-This-Day feeds, year-filtered (sparse by design)
      • coverage gate: <4 year-matched events → "quiet day" mode via
        dense births/deaths anniversary feeds — never fabricated filler
      • Open-Meteo ERA5 weather RECONSTRUCTION (labeled as reanalysis, not station data)
  → FACT CARDS (JSON: evidence, source URLs, permitted/forbidden claims, license, timestamps)
  → LLM anchor script (restyled from cards only, per-sentence evidence refs)
  → deterministic grounding validator (rejects unbacked numbers/names/dates/quotes)
  → TTS + CRT broadcast renderer (ticker, chyrons, anniversary desk, weather desk, ads)
  → cached (Supabase) + shareable link
```

## Repository layout

| Path | What |
|---|---|
| `pipeline/` | Retrieval prototype (Python, reference) — ported to TypeScript in Kiro spec 001 |
| `data/fact-cards/` | Seeded fact cards for curated dates (incl. 1996-06-26, the curator's birthday) |
| `kiro-prompts/` | Kiro spec prompts 001–005 |
| `docs/PLAN.md` | Full build plan, timeline, compliance checklist |
| `supabase/migrations/` | Database schema (broadcast cache, shares, fact-check audit log) |
| `.kiro/` | Specs / steering / hooks — **generated in Kiro; never gitignored** (hackathon rule) |

## Quickstart

```bash
npm install        # (after spec 001 scaffolds the Next.js app)
npm run dev
# script engine (spec 002+): put GROQ_API_KEY in .env.local — see .env.example
```

## Credits & licenses

- Historical data: Wikipedia On-This-Day API — text **CC BY-SA 4.0** (attribution stored per fact card; scripts are rewritten, never copied)
- Weather: [Open-Meteo](https://open-meteo.com) Historical API — **ERA5/ERA5-Land reanalysis**, presented as reconstruction
- All brands in commercials are fictional; all audio is synthesized — no third-party trademarks or copyrighted material

Built for Kiroween 2026. 🎃
