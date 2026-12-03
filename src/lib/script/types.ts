/**
 * THE TIME SET — Script engine type definitions.
 *
 * A BroadcastScript is the validated output of the script engine.
 * Every line carries evidence_ids pointing back to the FactCards that
 * support it. Lines that could not be supported use the REFUSAL_LINE
 * constant and carry empty evidence_ids.
 */

/** Named broadcast segments, in canonical order. */
export type SegmentType =
  | "COLD_OPEN"
  | "STORY"
  | "WEATHER"
  | "ANNIVERSARY"
  | "SIGN_OFF";

/** One line of anchor script with its grounding metadata. */
export interface ScriptLine {
  segment: SegmentType;
  line: string;
  evidence_ids: string[];
}

/** Per-line validation result produced by the deterministic validator. */
export interface LineValidation {
  line: string;
  evidence_ids: string[];
  status: "supported" | "rejected";
  reasons: string[];
}

/** Summary statistics for the validation pass. */
export interface ValidationReport {
  total_lines: number;
  supported: number;
  rejected: number;
  refusals: number; // lines replaced with REFUSAL_LINE
  support_rate: number; // 0–1
}

/** Full output of generateScript(). */
export interface ScriptResult {
  date: string;
  generated_at: string; // ISO-8601
  script: ScriptLine[];
  validation_report: ValidationReport;
  line_validations: LineValidation[];
}

/**
 * The canonical refusal line.
 * Used when a generated line cannot be grounded after one retry.
 */
export const REFUSAL_LINE =
  "We don't have sufficient evidence to report that detail.";
