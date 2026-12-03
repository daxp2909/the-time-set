/**
 * THE TIME SET — Curated seed dates registry.
 *
 * Data-driven list of dates for which committed seed JSON exists in
 * data/fact-cards/{date}.json. Extending this file is the only change
 * needed to add a new curated date.
 *
 * Keep this list in ascending date order.
 */

export interface SeedDateEntry {
  date: string; // YYYY-MM-DD
  label: string; // Human-readable label for the date
  description: string; // Why this date matters to the app
}

export const SEED_DATES: SeedDateEntry[] = [
  {
    date: "1969-07-20",
    label: "Apollo 11 Moon Landing",
    description: "Neil Armstrong and Buzz Aldrin become the first humans to walk on the Moon.",
  },
  {
    date: "1989-11-09",
    label: "Fall of the Berlin Wall",
    description: "East Germany opens checkpoints, allowing citizens to travel to West Berlin.",
  },
  {
    date: "1996-03-14",
    label: "Sparse Day (Coverage Gate Demo)",
    description:
      "Zero year-matched events — demonstrates coverage-gate fallback to anniversary feeds.",
  },
  {
    date: "1996-06-26",
    label: "Curator's Birthday",
    description: "The emotional demo moment: a personal date with no headline news.",
  },
];

/** Set of seeded dates for fast O(1) lookup. */
export const SEEDED_DATE_SET = new Set(SEED_DATES.map((e) => e.date));

/** Check if a date has committed seed data. */
export function isSeededDate(date: string): boolean {
  return SEEDED_DATE_SET.has(date);
}
