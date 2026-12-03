/**
 * THE TIME SET — Fact Card builder.
 *
 * Ports pipeline/factcards.py build_cards() logic to TypeScript:
 *   1. Fetch Wikipedia On This Day events, filter to target year
 *   2. Coverage gate: if fewer than QUIET_THRESHOLD year-matched events,
 *      pull from anniversary feeds (births/deaths) instead of inventing
 *   3. Enrich up to MAX_SUMMARIES events with Wikipedia summaries
 *   4. Fetch ERA5 reanalysis weather via Open-Meteo
 *   5. Return structured BroadcastData
 */

import type {
  FactCard,
  BroadcastData,
  CityConfig,
  FactCardType,
} from "./types";
import {
  FORBIDDEN_CLAIMS,
  QUIET_THRESHOLD,
  MAX_EVENTS,
  MAX_SUMMARIES,
  MAX_ANNIVERSARY_PER_KIND,
} from "./types";
import {
  fetchOnThisDay,
  filterByYear,
  fetchSummary,
  getPageUrl,
  sleep,
} from "./wikipedia";
import { fetchWeatherCard } from "./weather";

function parseDate(date: string): { year: number; month: number; day: number } {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

/**
 * Build fact cards for a given date and city.
 *
 * Returns BroadcastData with:
 *   - year-filtered events (up to MAX_EVENTS)
 *   - anniversary fallback if coverage gate triggered
 *   - weather reconstruction card
 */
export async function buildFactCards(
  targetDate: string,
  city: CityConfig,
): Promise<BroadcastData> {
  const { year, month, day } = parseDate(targetDate);
  const cards: FactCard[] = [];

  // --- Step 1: Events (year-filtered) ---
  const eventsResponse = await fetchOnThisDay("events", month, day);
  const allEvents = eventsResponse.events ?? [];
  const yearEvents = filterByYear(allEvents, year);

  let eventIndex = 1;
  for (const ev of yearEvents.slice(0, MAX_EVENTS)) {
    const text = ev.text?.trim();
    if (!text) continue;

    const evidence: string[] = [text];
    let summaryTitle: string | null = null;
    let url = getPageUrl(ev.pages);

    // Enrich with summary (rate-limited)
    if (eventIndex <= MAX_SUMMARIES && ev.pages && ev.pages[0]?.title) {
      await sleep(1200);
      const summary = await fetchSummary(ev.pages[0].title);
      if (summary?.extract) {
        summaryTitle = ev.pages[0].title;
        evidence.push(`Wikipedia article summary: ${summary.extract}`);
        url = url ?? summary.content_urls?.desktop?.page ?? null;
      }
    }

    cards.push({
      id: `EVENT-${String(eventIndex).padStart(3, "0")}`,
      type: "event",
      event: text,
      event_date: targetDate,
      source_tier: "B",
      source: summaryTitle
        ? `Wikipedia On This Day API + article summary (${summaryTitle})`
        : "Wikipedia On This Day API",
      source_url: url,
      evidence,
      permitted_claims: [
        `The event as stated is recorded for ${targetDate}.`,
        "Details explicitly present in the evidence excerpts above.",
      ],
      forbidden_claims: FORBIDDEN_CLAIMS,
      confidence: text.length > 40 ? "high" : "medium",
      retrieved_at: new Date().toISOString(),
      license_note:
        "Wikipedia text: CC BY-SA 4.0 — attribution required; adapted text must remain share-alike. Facts are not copyrightable; scripts must be rewritten, not copied.",
    });
    eventIndex++;
  }

  // --- Step 2: Coverage gate (anniversary fallback) ---
  const coverageGateTriggered = yearEvents.length < QUIET_THRESHOLD;

  if (coverageGateTriggered) {
    for (const kind of ["births", "deaths"] as const) {
      const anniversaryResponse = await fetchOnThisDay(kind, month, day);
      const entries = anniversaryResponse[kind] ?? [];

      let added = 0;
      for (const ent of entries) {
        if (added >= MAX_ANNIVERSARY_PER_KIND) break;

        const text = ent.text?.trim();
        if (!text) continue;

        const cardType: FactCardType = kind === "births" ? "birth" : "death";
        cards.push({
          id: `ANNIV-${String(cards.length + 1).padStart(3, "0")}`,
          type: cardType,
          event: text,
          event_date: targetDate,
          source_tier: "B",
          source: `Wikipedia On This Day API (${kind} feed)`,
          source_url: getPageUrl(ent.pages),
          evidence: [text],
          permitted_claims: [
            `The person as stated is recorded for ${targetDate} (${cardType}).`,
            "Details explicitly present in the evidence excerpt above.",
          ],
          forbidden_claims: FORBIDDEN_CLAIMS,
          confidence: "medium",
          retrieved_at: new Date().toISOString(),
          license_note: "Wikipedia text: CC BY-SA 4.0.",
        });
        added++;
      }
    }
  }

  // --- Step 3: Weather ---
  const weatherCard = await fetchWeatherCard(targetDate, city);
  if (weatherCard) {
    cards.push(weatherCard);
  }

  // --- Step 4: Assemble BroadcastData ---
  const coverageNote = coverageGateTriggered
    ? `COVERAGE GATE TRIGGERED: only ${yearEvents.length} year-matched events (< ${QUIET_THRESHOLD}) — anniversary feeds added; broadcast runs in 'quiet day' mode rather than padding with invention.`
    : `Coverage OK: ${yearEvents.length} year-matched events for full news broadcast.`;

  return {
    target_date: targetDate,
    city: city.name,
    year_filtered_event_count: yearEvents.length,
    coverage_gate_triggered: coverageGateTriggered,
    coverage_note: coverageNote,
    fact_cards: cards,
  };
}
