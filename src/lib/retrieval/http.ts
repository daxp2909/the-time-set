/**
 * THE TIME SET — HTTP utility with exponential backoff + jitter.
 *
 * Wikimedia's API intermittently 500s under rapid successive requests.
 * This module ports the retry logic from pipeline/factcards.py:
 *   - Exponential backoff with random jitter
 *   - Dual-host failover for Wikipedia On This Day endpoints
 *   - Descriptive User-Agent header (Wikimedia API requirement)
 */

const USER_AGENT =
  "TheTimeSet-Hackathon/0.1 (Kiroween 2026; github.com/the-time-set)";

/** Wikimedia primary + fallback hosts for On This Day feeds. */
export const OTD_BASES = [
  "https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday",
  "https://en.wikipedia.org/api/rest_v1/feed/onthisday",
] as const;

/**
 * Sleep for `ms` milliseconds.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Random jitter between 0 and `max` ms.
 */
function jitter(max = 2000): number {
  return Math.random() * max;
}

/**
 * Fetch a JSON endpoint with exponential backoff and jitter.
 * Retries on network errors and 5xx responses.
 *
 * @param url      - Full URL to fetch.
 * @param retries  - Maximum number of attempts (default 4).
 */
export async function fetchWithRetry<T = unknown>(
  url: string,
  retries = 4,
): Promise<T> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < retries; attempt++) {
    if (attempt > 0) {
      const backoffMs = 3000 * Math.pow(2, attempt - 1) + jitter(2000);
      await sleep(backoffMs);
    }

    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "application/json",
        },
        // Next.js cache opt-out: live retrieval must be fresh
        cache: "no-store",
      });

      if (response.ok) {
        const data = (await response.json()) as T;
        return data;
      }

      // Retry on 500/503, fail fast on 404
      if (response.status === 404) {
        throw new Error(`HTTP 404: ${url}`);
      }

      lastError = new Error(
        `HTTP ${response.status} from ${url}`,
      );
      console.warn(
        `[http] Attempt ${attempt + 1}/${retries}: ${lastError.message}`,
      );
    } catch (err) {
      if (err instanceof Error && err.message.includes("HTTP 404")) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(
        `[http] Attempt ${attempt + 1}/${retries} failed: ${lastError.message}`,
      );
    }
  }

  throw lastError ?? new Error(`Failed to fetch ${url} after ${retries} attempts`);
}

/**
 * Try each URL in order; return the first successful result.
 * Ports `get_any()` from pipeline/factcards.py.
 *
 * @param urls    - Ordered list of candidate URLs to try.
 * @param retries - Per-URL retry count.
 */
export async function fetchAny<T = unknown>(
  urls: string[],
  retries = 2,
): Promise<T> {
  let lastError: Error | null = null;

  for (const url of urls) {
    try {
      const data = await fetchWithRetry<T>(url, retries);
      return data;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      await sleep(2000);
    }
  }

  throw (
    lastError ??
    new Error(`All URLs failed: ${urls.join(", ")}`)
  );
}
