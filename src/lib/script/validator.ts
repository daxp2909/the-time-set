/**
 * THE TIME SET — Deterministic claim validator.
 *
 * No LLMs here. Extracts numbers, dates, and proper nouns from each script line
 * and verifies they appear in the referenced fact card evidence. A line passes
 * only if every extracted token is found (case-insensitive).
 *
 * Forbidden patterns (from types.ts) are also checked.
 *
 * targetDate ("YYYY-MM-DD") is optional. When provided, tokens that are simply
 * restatements of the broadcast date (year, month name, day number, weekday, etc.)
 * are allowed without evidence — they are system-provided metadata, not claims.
 */

import type { FactCard } from "@/src/lib/retrieval/types";
import type { ScriptLine, LineValidation } from "./types";

const MONTH_NAMES = [
  "january","february","march","april","may","june",
  "july","august","september","october","november","december",
];
const MONTH_ABBREVS = [
  "jan","feb","mar","apr","may","jun",
  "jul","aug","sep","oct","nov","dec",
];
const WEEKDAY_NAMES = [
  "sunday","monday","tuesday","wednesday","thursday","friday","saturday",
];
const ORDINAL_SUFFIXES = ["st","nd","rd","th"];

/**
 * Compute the set of tokens that are allowed without evidence because they
 * are derived from the broadcast date itself (timezone-safe via Date.UTC)
 * or are broadcast-level metadata (city name).
 */
function buildAllowedDateTokens(targetDate: string, city?: string): Set<string> {
  const [y, m, d] = targetDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));

  const year      = String(dt.getUTCFullYear());
  const monthIdx  = dt.getUTCMonth();
  const dayNum    = dt.getUTCDate();
  const weekdayIdx= dt.getUTCDay();

  const monthFull  = MONTH_NAMES[monthIdx];
  const monthAbbr  = MONTH_ABBREVS[monthIdx];
  const weekday    = WEEKDAY_NAMES[weekdayIdx];
  const dayStr     = String(dayNum);

  const tokens = new Set<string>([year, monthFull, monthAbbr, weekday, dayStr]);

  tokens.add(`${monthFull} ${dayStr}`);
  tokens.add(`${monthAbbr} ${dayStr}`);
  for (const sfx of ORDINAL_SUFFIXES) {
    tokens.add(`${dayStr}${sfx}`);
    tokens.add(`${monthFull} ${dayStr}${sfx}`);
    tokens.add(`${monthAbbr} ${dayStr}${sfx}`);
  }

  // City name is broadcast metadata, not a historical claim
  if (city) {
    for (const word of city.trim().split(/\s+/)) {
      tokens.add(word.toLowerCase());
    }
  }

  return tokens;
}

function extractNumbers(text: string): string[] {
  const numberWords =
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion)\b/gi;
  const digits = /\b\d+(?:[.,]\d+)*\b/g;

  const words = [...text.matchAll(numberWords)].map((m) => m[0].toLowerCase());
  const nums  = [...text.matchAll(digits)].map((m) => m[0]);
  return [...words, ...nums];
}

function extractDates(text: string): string[] {
  const years  = /\b(19|20)\d{2}\b/g;
  const months =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi;

  const y = [...text.matchAll(years)].map((m) => m[0]);
  const mo= [...text.matchAll(months)].map((m) => m[0].toLowerCase());
  return [...y, ...mo];
}

function extractProperNouns(text: string): string[] {
  const tokens = text.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*/g) ?? [];
  const excluded = new Set([
    "the","this","that","good","we","through","today","tonight",
    "our","historical","also","annals",
  ]);
  return tokens.filter((t) => !excluded.has(t.toLowerCase()));
}

function checkForbiddenPatterns(text: string): string[] {
  const forbidden: string[] = [];

  const casualtyPattern =
    /\b(?:\d[\d,]*\s+(?:casualties?|deaths?|injuries?|injured|killed|wounded))|(?:(?:casualties?|deaths?|injuries?|injured|killed|wounded).*?\d+)\b/i;
  if (casualtyPattern.test(text)) {
    forbidden.push("Potential casualty/injury/monetary figure detected");
  }

  const quotePattern = /["'][^"']{10,}["']/;
  if (quotePattern.test(text)) {
    forbidden.push("Quote detected — must verify it appears in evidence");
  }

  const reactionPattern =
    /\b(?:crowds?|public|people|citizens?|residents?)\s+(?:celebrated|cheered|mourned|reacted|were|felt)/i;
  if (reactionPattern.test(text)) {
    forbidden.push("Public reaction description detected");
  }

  return forbidden;
}

/**
 * Validate a single script line against its referenced fact cards.
 *
 * @param line       - The script line to validate.
 * @param factCards  - All fact cards for the broadcast date.
 * @param targetDate - Optional "YYYY-MM-DD". Tokens that are simply restatements
 *                     of this date are exempt from the evidence-presence check.
 * @param city       - Optional broadcast city name. Exempt from evidence check.
 */
export function validateLine(
  line: ScriptLine,
  factCards: FactCard[],
  targetDate?: string,
  city?: string,
): LineValidation {
  const reasons: string[] = [];

  const allowedDateTokens: Set<string> =
    targetDate ? buildAllowedDateTokens(targetDate, city) : new Set();

  // COLD_OPEN and SIGN_OFF are purely structural — no factual claims expected.
  // When a targetDate is provided, they are exempt from token-grounding checks
  // (date tokens and generic filler are always acceptable in them).
  const isStructuralSegment =
    targetDate !== undefined &&
    (line.segment === "COLD_OPEN" || line.segment === "SIGN_OFF");

  // Structural filler: short, no digits, no multi-word proper nouns → empty evidence_ids OK
  const isStructuralFiller =
    isStructuralSegment ||
    (line.line.length < 50 &&
     !/\d/.test(line.line) &&
     !/\b[A-Z][a-z]+\s[A-Z][a-z]+/.test(line.line));

  if (line.evidence_ids.length === 0 && !isStructuralFiller) {
    reasons.push("Factual line has empty evidence_ids");
  }

  // Forbidden-pattern checks always run (date tokens don't escape these)
  reasons.push(...checkForbiddenPatterns(line.line));

  // Structural segments: skip token grounding (date tokens are pre-approved,
  // and there should be no other factual tokens in COLD_OPEN/SIGN_OFF)
  if (isStructuralSegment) {
    return {
      line: line.line,
      evidence_ids: line.evidence_ids,
      status: reasons.length === 0 ? "supported" : "rejected",
      reasons,
    };
  }

  // Build evidence corpus from referenced cards
  const referencedCards = factCards.filter((c) =>
    line.evidence_ids.includes(c.id),
  );
  const evidence      = referencedCards.flatMap((c) => c.evidence).join(" ");
  const evidenceLower = evidence.toLowerCase();

  const allTokens = [
    ...extractNumbers(line.line),
    ...extractDates(line.line),
    ...extractProperNouns(line.line),
  ];

  for (const token of allTokens) {
    const tokenLower = token.toLowerCase();
    // Skip if it's a broadcast-date token (system metadata, not a claim)
    if (allowedDateTokens.has(tokenLower)) continue;
    if (!evidenceLower.includes(tokenLower)) {
      reasons.push(`Token not found in evidence: "${token}"`);
    }
  }

  // Quote verification
  const quotes = line.line.match(/["'][^"']+["']/g) ?? [];
  for (const quote of quotes) {
    const quoteContent = quote.slice(1, -1);
    if (!evidence.includes(quoteContent)) {
      reasons.push(`Quote not found in evidence: ${quote}`);
    }
  }

  return {
    line: line.line,
    evidence_ids: line.evidence_ids,
    status: reasons.length === 0 ? "supported" : "rejected",
    reasons,
  };
}

/**
 * Validate all lines in a script against the fact cards.
 *
 * @param script     - Array of script lines.
 * @param factCards  - All fact cards for the broadcast date.
 * @param targetDate - Optional "YYYY-MM-DD" passed through to validateLine.
 * @param city       - Optional broadcast city name passed through to validateLine.
 */
export function validateScript(
  script: ScriptLine[],
  factCards: FactCard[],
  targetDate?: string,
  city?: string,
): LineValidation[] {
  return script.map((line) => validateLine(line, factCards, targetDate, city));
}
