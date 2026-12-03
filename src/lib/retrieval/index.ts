/**
 * THE TIME SET — Retrieval module public API.
 *
 * Unified entry point for all fact-card retrieval. Routes between:
 *   - Committed seed data (data/fact-cards/{date}.json)
 *   - Live retrieval with coverage gate (for unseeded dates)
 */

import fs from "fs";
import path from "path";
import type { BroadcastData } from "./types";
import { DEFAULT_CITY } from "./types";
import { isSeededDate } from "./seedDates";
import { buildFactCards } from "./factCardBuilder";

/**
 * Load committed seed data from data/fact-cards/{date}.json.
 * Throws if file is missing or invalid JSON.
 */
export function loadSeedData(date: string): BroadcastData {
  const filePath = path.join(
    process.cwd(),
    "data",
    "fact-cards",
    `${date}.json`,
  );

  if (!fs.existsSync(filePath)) {
    throw new Error(`Seed data missing for ${date}: ${filePath}`);
  }

  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as BroadcastData;
}

/**
 * Retrieve BroadcastData for a date.
 *
 * Curated/seeded dates → return committed JSON.
 * Other dates → run live retrieval with coverage gate.
 *
 * @param date - YYYY-MM-DD
 * @throws if live retrieval fails entirely for an unseeded date
 */
export async function retrieveBroadcastData(
  date: string,
): Promise<BroadcastData> {
  if (isSeededDate(date)) {
    return loadSeedData(date);
  }

  // Live retrieval (unseeded date)
  return buildFactCards(date, DEFAULT_CITY);
}

// Re-export types for consumers
export type * from "./types";
export { SEED_DATES, isSeededDate } from "./seedDates";
