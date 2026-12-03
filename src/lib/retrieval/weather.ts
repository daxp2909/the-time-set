/**
 * THE TIME SET — Weather retrieval via Open-Meteo ERA5 archive.
 *
 * IMPORTANT: Open-Meteo archive data is an ERA5 REANALYSIS — a model-based
 * reconstruction, NOT direct station observations. All callers MUST present
 * it as "Historical weather reconstruction" and include the disclaimer.
 */

import { readCache, writeCache } from "./cache";
import { fetchWithRetry } from "./http";
import type { FactCard, CityConfig, WeatherProvenanceMeta } from "./types";

interface OpenMeteoResponse {
  daily?: {
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_sum?: (number | null)[];
  };
}

/**
 * Fetch ERA5 reanalysis weather for a city on a specific date.
 * Cache-first: returns cached response if available.
 */
export async function fetchWeatherCard(
  date: string,
  city: CityConfig,
): Promise<FactCard | null> {
  const cacheKey = `weather_${city.name}_${date}`;

  let data: OpenMeteoResponse;
  const cached = readCache<OpenMeteoResponse>(cacheKey);

  if (cached) {
    data = cached;
  } else {
    const url =
      `https://archive-api.open-meteo.com/v1/archive` +
      `?latitude=${city.latitude}&longitude=${city.longitude}` +
      `&start_date=${date}&end_date=${date}` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum` +
      `&timezone=${encodeURIComponent(city.timezone)}`;

    try {
      data = await fetchWithRetry<OpenMeteoResponse>(url, 3);
      writeCache(cacheKey, data);
    } catch (error) {
      console.warn(`[weather] Fetch failed for ${date}:`, error);
      return null;
    }
  }

  const daily = data.daily;
  if (!daily) return null;

  const tMax = daily.temperature_2m_max?.[0];
  const tMin = daily.temperature_2m_min?.[0];
  const precip = daily.precipitation_sum?.[0];

  if (tMax == null && tMin == null) return null;

  const evidenceParts: string[] = [];
  if (tMax != null) evidenceParts.push(`max ${tMax} C`);
  if (tMin != null) evidenceParts.push(`min ${tMin} C`);
  if (precip != null) evidenceParts.push(`precipitation ${precip} mm`);

  const provenanceMeta: WeatherProvenanceMeta = {
    dataset: "ERA5/ERA5-Land via Open-Meteo archive API",
    latitude: city.latitude,
    longitude: city.longitude,
    timezone: city.timezone,
    units: { temperature: "C", precipitation: "mm" },
    disclaimer:
      "Reanalysis estimate; must be presented as a reconstruction, never as a station measurement.",
  };

  const card: FactCard = {
    id: "WEATHER-001",
    type: "weather",
    event: `Historical weather reconstruction for ${city.name} on ${date}`,
    event_date: date,
    source_tier: "B",
    source:
      "Open-Meteo Historical Weather API — ERA5/ERA5-Land reanalysis (model-based reconstruction, NOT direct station observations)",
    source_url: "https://open-meteo.com/en/docs/historical-weather-api",
    evidence: [`Reconstructed daily ${evidenceParts.join(", ")}`],
    provenance_meta: provenanceMeta,
    permitted_claims: [
      "Report the reconstructed values exactly as retrieved.",
      "State that the values are a model-based reanalysis estimate.",
    ],
    forbidden_claims: [
      "Present values as direct station observations.",
      "Invent conditions (wind, sky, humidity) not in the API response.",
    ],
    confidence: "medium (reanalysis)",
    retrieved_at: new Date().toISOString(),
  };

  return card;
}
