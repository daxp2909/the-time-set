/**
 * THE TIME SET — Wikipedia On This Day API client.
 *
 * Fetches historical events, births, and deaths for a given month/day,
 * optionally enriching with article summaries. All responses are cached.
 */

import { readCache, writeCache } from "./cache";
import { fetchWithRetry, fetchAny, OTD_BASES } from "./http";

/**
 * Raw Wikipedia On This Day API response shapes.
 */

export interface WikipediaPage {
  title?: string;
  content_urls?: {
    desktop?: {
      page?: string;
    };
  };
}

interface WikipediaOnThisDayEvent {
  year?: number;
  text?: string;
  pages?: WikipediaPage[];
}

interface OnThisDayResponse {
  events?: WikipediaOnThisDayEvent[];
  births?: WikipediaOnThisDayEvent[];
  deaths?: WikipediaOnThisDayEvent[];
}

interface WikipediaSummaryResponse {
  extract?: string;
  content_urls?: {
    desktop?: {
      page?: string;
    };
  };
}

/**
 * Extract page URL from an array of Wikipedia pages.
 */
export function getPageUrl(pages?: WikipediaPage[]): string | null {
  if (!pages || pages.length === 0) return null;
  return pages[0]?.content_urls?.desktop?.page ?? null;
}

/**
 * Fetch events/births/deaths feed from Wikipedia On This Day API.
 * Cache-first: returns cached response if available.
 *
 * @param kind  - "events", "births", or "deaths"
 * @param month - 1-12 (zero-padded in URL)
 * @param day   - 1-31 (zero-padded in URL)
 */
export async function fetchOnThisDay(
  kind: "events" | "births" | "deaths",
  month: number,
  day: number,
): Promise<OnThisDayResponse> {
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  const cacheKey = `onthisday_${kind}_${mm}-${dd}`;

  // Cache-first
  const cached = readCache<OnThisDayResponse>(cacheKey);
  if (cached) {
    return cached;
  }

  // Build URLs for all hosts
  const urls = OTD_BASES.map((base) => `${base}/${kind}/${mm}/${dd}`);

  const data = await fetchAny<OnThisDayResponse>(urls);
  writeCache(cacheKey, data);
  return data;
}

/**
 * Fetch Wikipedia article summary for a given page title.
 * Cache-first: returns cached response if available.
 *
 * @param title - Wikipedia page title (underscores/spaces both work)
 */
export async function fetchSummary(
  title: string,
): Promise<WikipediaSummaryResponse | null> {
  const cacheKey = `summary_${title.replace(/\s+/g, "_")}`;

  const cached = readCache<WikipediaSummaryResponse>(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const encodedTitle = encodeURIComponent(title.replace(/\s+/g, "_"));
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`;
    const data = await fetchWithRetry<WikipediaSummaryResponse>(url, 3);
    writeCache(cacheKey, data);
    return data;
  } catch (error) {
    console.warn(`[wikipedia] Failed to fetch summary for "${title}":`, error);
    return null;
  }
}

/**
 * Filter On This Day events to those that occurred in a specific year.
 */
export function filterByYear(
  events: WikipediaOnThisDayEvent[],
  year: number,
): WikipediaOnThisDayEvent[] {
  return events.filter((e) => e.year === year);
}

/**
 * Sleep utility for spacing out summary requests (rate-limit avoidance).
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
