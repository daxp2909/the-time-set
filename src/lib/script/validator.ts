/**
 * THE TIME SET — Deterministic claim validator.
 *
 * No LLMs here. Extracts numbers, dates, and proper nouns from each script line
 * and verifies they appear in the referenced fact card evidence. A line passes
 * only if every extracted token is found (case-insensitive).
 *
 * Forbidden patterns (from types.ts) are also checked.
 */

import type { FactCard } from "@/src/lib/retrieval/types";
import type { ScriptLine, LineValidation } from "./types";

/**
 * Extract all numbers (digits and number words) from text.
 * Returns normalized lowercase tokens.
 */
function extractNumbers(text: string): string[] {
  const numberWords =
    /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion)\b/gi;
  const digits = /\b\d+(?:[.,]\d+)*\b/g;

  const words = [...text.matchAll(numberWords)].map((m) => m[0].toLowerCase());
  const nums = [...text.matchAll(digits)].map((m) => m[0]);

  return [...words, ...nums];
}

/**
 * Extract date-like patterns: YYYY, Month names, day patterns.
 */
function extractDates(text: string): string[] {
  const years = /\b(19|20)\d{2}\b/g;
  const months =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/gi;

  const y = [...text.matchAll(years)].map((m) => m[0]);
  const m = [...text.matchAll(months)].map((m) => m[0].toLowerCase());

  return [...y, ...m];
}

/**
 * Extract proper nouns (capitalized tokens, excluding common sentence starters).
 */
function extractProperNouns(text: string): string[] {
  // Split on whitespace, keep tokens that start uppercase
  const tokens = text.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)*/g) ?? [];

  // Filter out common sentence starters that aren't names
  const excluded = new Set([
    "the",
    "this",
    "that",
    "good",
    "we",
    "through",
    "today",
    "tonight",
    "our",
    "historical",
  ]);

  return tokens.filter((t) => !excluded.has(t.toLowerCase()));
}

/**
 * Check if text contains forbidden patterns (casualty figures, etc.).
 * Returns array of detected forbidden patterns.
 */
function checkForbiddenPatterns(text: string): string[] {
  const forbidden: string[] = [];

  // Casualty/injury/monetary figures pattern — digit followed by a casualty noun,
  // or a casualty noun followed by a digit (either order)
  const casualtyPattern =
    /\b(?:\d[\d,]*\s+(?:casualties?|deaths?|injuries?|injured|killed|wounded))|(?:(?:casualties?|deaths?|injuries?|injured|killed|wounded).*?\d+)\b/i;
  if (casualtyPattern.test(text)) {
    forbidden.push("Potential casualty/injury/monetary figure detected");
  }

  // Invented quote pattern (quotes in evidence are allowed, but check if the quote content is in evidence)
  const quotePattern = /["'][^"']{10,}["']/;
  if (quotePattern.test(text)) {
    forbidden.push("Quote detected — must verify it appears in evidence");
  }

  // Public reaction pattern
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
 * Returns "supported" if all extracted tokens are found in the evidence,
 * "rejected" otherwise with reasons.
 */
export function validateLine(
  line: ScriptLine,
  factCards: FactCard[],
): LineValidation {
  const reasons: string[] = [];

  // If line has no factual content (e.g., "Good evening."), allow empty evidence_ids
  const isStructuralFiller =
    line.line.length < 50 &&
    !/\d/.test(line.line) &&
    !/\b[A-Z][a-z]+\s[A-Z][a-z]+/.test(line.line);

  if (line.evidence_ids.length === 0 && !isStructuralFiller) {
    reasons.push("Factual line has empty evidence_ids");
  }

  // Check forbidden patterns first
  const forbiddenIssues = checkForbiddenPatterns(line.line);
  reasons.push(...forbiddenIssues);

  // Build concatenated evidence from referenced cards
  const referencedCards = factCards.filter((c) =>
    line.evidence_ids.includes(c.id),
  );
  const evidence = referencedCards.flatMap((c) => c.evidence).join(" ");
  const evidenceLower = evidence.toLowerCase();

  // Extract all tokens that need grounding
  const numbers = extractNumbers(line.line);
  const dates = extractDates(line.line);
  const properNouns = extractProperNouns(line.line);

  const allTokens = [...numbers, ...dates, ...properNouns];

  for (const token of allTokens) {
    const tokenLower = token.toLowerCase();
    if (!evidenceLower.includes(tokenLower)) {
      reasons.push(`Token not found in evidence: "${token}"`);
    }
  }

  // If line contains a quote, verify the quote content is in evidence
  const quotes = line.line.match(/["'][^"']+["']/g) ?? [];
  for (const quote of quotes) {
    const quoteContent = quote.slice(1, -1); // Strip quotes
    if (!evidence.includes(quoteContent)) {
      reasons.push(`Quote not found in evidence: ${quote}`);
    }
  }

  const status = reasons.length === 0 ? "supported" : "rejected";

  return {
    line: line.line,
    evidence_ids: line.evidence_ids,
    status,
    reasons,
  };
}

/**
 * Validate all lines in a script against the fact cards.
 * Returns an array of per-line validation results.
 */
export function validateScript(
  script: ScriptLine[],
  factCards: FactCard[],
): LineValidation[] {
  return script.map((line) => validateLine(line, factCards));
}
