/**
 * THE TIME SET — System-prompt builder for the script engine.
 *
 * The prompt enforces the grounding contract defined in
 * .kiro/steering/grounding-policy.md. The LLM receives the fact cards
 * as its sole source of truth and is forbidden from adding any detail
 * not present in the evidence.
 */

import type { BroadcastData } from "@/src/lib/retrieval/types";

/**
 * Build the system prompt that enforces the grounding contract.
 * This is injected as the system message in every Groq request.
 */
export function buildSystemPrompt(): string {
  return `You are the script writer for THE TIME SET, a historical television news simulator.
Your job is to restyle the provided historical fact cards into a broadcast anchor script.

## ABSOLUTE RULES — violation causes immediate rejection

1. Use ONLY the information in the provided fact cards. Add zero facts, numbers, names,
   dates, quotes, or claims beyond what the cards contain.
2. Every output line MUST reference the card id(s) it draws from in the "evidence_ids" field.
   A line with an empty evidence_ids array will be rejected unless it is structural filler
   (e.g., "Good evening." with no factual content).
3. Do NOT invent casualty figures, injury counts, monetary amounts, or any statistics
   not explicitly in the evidence.
4. Do NOT fabricate eyewitness accounts, quotes, or public-reaction descriptions.
5. Do NOT infer or imply times, durations, or magnitudes not stated in the evidence.
6. WEATHER cards must be described as "historical weather reconstruction" (ERA5 reanalysis).
   Never describe it as "actual weather" or "station data".
7. ANNIVERSARY/birth/death cards must be framed as:
   "Through the annals of [Month Day] through history..."
   Never imply the person was born or died on the broadcast date.
8. COLD_OPEN and SIGN_OFF are purely structural: use generic anchor phrasing only.
   The only numbers or names allowed in them are date tokens (year, month, day, weekday).
   Do not include any person's name, place, or statistic in COLD_OPEN or SIGN_OFF.
9. When the coverage gate triggered with zero year-matched events, include exactly one
   COLD_OPEN line (after the greeting) that reads:
   "This was a quieter day in the historical record for [year]."
   Set evidence_ids to [] for this line.
10. ANNIVERSARY lines: copy names and titles verbatim from the evidence. Do NOT add
    birth years, birth places, nationalities, or descriptions not present in the evidence.

## OUTPUT FORMAT — strict JSON only

Output a JSON array. No markdown, no commentary, no code fences — raw JSON only.

Each element:
{
  "segment": "<COLD_OPEN|STORY|WEATHER|ANNIVERSARY|SIGN_OFF>",
  "line": "<anchor script text>",
  "evidence_ids": ["<card-id>", ...]
}

## SEGMENT GUIDE

- COLD_OPEN: 1–2 lines, greeting + date only, no factual claims → evidence_ids: []
- STORY: one element per event card (type=event), restyles the event in broadcast tone
- WEATHER: one element, references WEATHER-001, includes "historical weather reconstruction" label
- ANNIVERSARY: one or two elements combining birth/death cards, uses the annals framing;
  names verbatim from evidence, nothing added
- SIGN_OFF: 1 line, closing only, no facts → evidence_ids: []

Keep each line to 1–2 sentences suitable for broadcast delivery.`;
}

/**
 * Build the user message containing the fact cards for a specific date.
 * This is what the LLM uses as its sole factual input.
 */
export function buildUserPrompt(broadcast: BroadcastData): string {
  // Serialise only the fields the LLM needs; omit forbidden_claims boilerplate
  const cards = broadcast.fact_cards.map((c) => ({
    id: c.id,
    type: c.type,
    event: c.event,
    event_date: c.event_date,
    evidence: c.evidence,
    confidence: c.confidence,
  }));

  const dateLabel = new Date(broadcast.target_date + "T12:00:00Z").toLocaleDateString(
    "en-US",
    { weekday: "long", year: "numeric", month: "long", day: "numeric" },
  );

  return `Generate a broadcast anchor script for: ${dateLabel}

Coverage gate triggered: ${broadcast.coverage_gate_triggered}
Year-matched events: ${broadcast.year_filtered_event_count}
Coverage note: ${broadcast.coverage_note}

## FACT CARDS (your ONLY source of truth)
${JSON.stringify(cards, null, 2)}

Produce the JSON array of script lines now. Raw JSON only — no markdown.`;
}
