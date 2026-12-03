/**
 * THE TIME SET — Fact Card type definitions.
 *
 * Every historical claim in the app originates from a FactCard.
 * No LLM call may produce a FactCard; they come only from the retrieval module.
 */

export type FactCardType = "event" | "birth" | "death" | "weather";
export type SourceTier = "B";
export type Confidence = "high" | "medium" | "medium (reanalysis)";

export interface WeatherProvenanceMeta {
  dataset: "ERA5/ERA5-Land via Open-Meteo archive API";
  latitude: number;
  longitude: number;
  timezone: string;
  units: {
    temperature: "C";
    precipitation: "mm";
  };
  disclaimer: "Reanalysis estimate; must be presented as a reconstruction, never as a station measurement.";
}

export interface FactCard {
  id: string;
  type: FactCardType;
  event: string;
  event_date: string; // YYYY-MM-DD
  source_tier: SourceTier;
  source: string;
  source_url: string | null;
  evidence: string[];
  provenance_meta?: WeatherProvenanceMeta;
  permitted_claims: string[];
  forbidden_claims: string[];
  confidence: Confidence;
  retrieved_at: string; // ISO-8601
  license_note?: string;
}

export interface BroadcastData {
  target_date: string; // YYYY-MM-DD
  city: string;
  year_filtered_event_count: number;
  coverage_gate_triggered: boolean;
  coverage_note: string;
  fact_cards: FactCard[];
}

export interface CityConfig {
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

/** Default city — Surat, India. All seed data was generated for this city. */
export const DEFAULT_CITY: CityConfig = {
  name: "Surat",
  latitude: 21.17,
  longitude: 72.83,
  timezone: "Asia/Kolkata",
};

export const QUIET_THRESHOLD = 4;
export const MAX_EVENTS = 8;
export const MAX_SUMMARIES = 5;
export const MAX_ANNIVERSARY_PER_KIND = 2;

export const FORBIDDEN_CLAIMS: string[] = [
  "Casualty, injury, or monetary figures not present in the evidence",
  "Eyewitness accounts or quotes not in the evidence",
  "Descriptions of public reaction not supported by sources",
  "Exact times, durations, or magnitudes not stated in the evidence",
  "Any event, person, or place not present in the fact cards",
];
