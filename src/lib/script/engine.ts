/**
 * THE TIME SET — Script generation engine.
 *
 * Orchestrates: LLM generation → deterministic validation →
 * one retry for rejected lines → refusal substitution.
 *
 * The refusal line is the safety net: unsupported content NEVER reaches output.
 */

import type { BroadcastData } from "@/src/lib/retrieval/types";
import { groqChat, type GroqMessage } from "@/src/lib/llm/groq";
import { buildSystemPrompt, buildUserPrompt } from "./prompt";
import { validateScript, validateLine } from "./validator";
import type { ScriptLine, ScriptResult, ValidationReport } from "./types";
import { REFUSAL_LINE } from "./types";

/** Parse the raw LLM output as a ScriptLine array. Throws on parse failure. */
function parseLlmOutput(raw: string): ScriptLine[] {
  // Strip markdown code fences if the model wrapped output despite instructions
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/, "");

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error(
      `LLM output is not valid JSON. First 300 chars: ${cleaned.slice(0, 300)}`,
    );
  }

  if (!Array.isArray(parsed)) {
    throw new Error("LLM output must be a JSON array.");
  }

  return parsed.map((item: unknown, i: number) => {
    if (typeof item !== "object" || item === null) {
      throw new Error(`Script line ${i} is not an object.`);
    }
    const obj = item as Record<string, unknown>;
    if (typeof obj.segment !== "string") {
      throw new Error(`Script line ${i} missing "segment" string.`);
    }
    if (typeof obj.line !== "string") {
      throw new Error(`Script line ${i} missing "line" string.`);
    }
    if (!Array.isArray(obj.evidence_ids)) {
      throw new Error(`Script line ${i} missing "evidence_ids" array.`);
    }
    return {
      segment: obj.segment as ScriptLine["segment"],
      line: obj.line as string,
      evidence_ids: obj.evidence_ids as string[],
    };
  });
}

/** Build a regeneration prompt for a single rejected line, including validator feedback. */
function buildRegenerationMessages(
  original: ScriptLine,
  reasons: string[],
  broadcast: BroadcastData,
): GroqMessage[] {
  const cards = broadcast.fact_cards.filter((c) =>
    original.evidence_ids.includes(c.id),
  );
  const evidenceText = cards.flatMap((c) => c.evidence).join("\n---\n");

  return [
    {
      role: "system",
      content: buildSystemPrompt(),
    },
    {
      role: "user",
      content: `Rewrite ONLY the following rejected script line so that every token is
supported by the evidence below.

REJECTED LINE:
${original.line}

EVIDENCE (from cards ${original.evidence_ids.join(", ")}):
${evidenceText}

VALIDATOR REASONS FOR REJECTION:
${reasons.map((r) => `- ${r}`).join("\n")}

Rules: use only the evidence above; keep the same segment type (${original.segment});
output a single JSON object: {"segment":"${original.segment}","line":"<rewritten>","evidence_ids":${JSON.stringify(original.evidence_ids)}}
Raw JSON only. No markdown.`,
    },
  ];
}

/** Compute the final ValidationReport from an array of line validations. */
function buildReport(
  lineValidations: Array<{ status: string; line: string }>,
): ValidationReport {
  const total = lineValidations.length;
  const supported = lineValidations.filter((v) => v.status === "supported").length;
  const rejected = lineValidations.filter((v) => v.status === "rejected").length;
  const refusals = lineValidations.filter(
    (v) => v.line === REFUSAL_LINE,
  ).length;

  return {
    total_lines: total,
    supported,
    rejected,
    refusals,
    support_rate: total > 0 ? supported / total : 1,
  };
}

/**
 * Generate a validated broadcast script for the given broadcast data.
 *
 * Steps:
 *  1. Build system + user prompt
 *  2. Call Groq LLM
 *  3. Parse JSON output
 *  4. Validate every line deterministically
 *  5. For each rejected line: one regeneration attempt with validator feedback
 *  6. If still rejected after retry: replace with REFUSAL_LINE
 *  7. Return full ScriptResult
 */
export async function generateScript(
  broadcast: BroadcastData,
): Promise<ScriptResult> {
  const messages: GroqMessage[] = [
    { role: "system", content: buildSystemPrompt() },
    { role: "user", content: buildUserPrompt(broadcast) },
  ];

  // --- Step 1: Initial generation ---
  const rawOutput = await groqChat(messages, 0.3, 2048);
  const initialScript = parseLlmOutput(rawOutput);

  // --- Step 2: Validate every line ---
  const initialValidations = validateScript(initialScript, broadcast.fact_cards, broadcast.target_date, broadcast.city);

  const finalScript: ScriptLine[] = [];
  const finalValidations = [];

  for (let i = 0; i < initialScript.length; i++) {
    const line = initialScript[i];
    const validation = initialValidations[i];

    if (validation.status === "supported") {
      finalScript.push(line);
      finalValidations.push(validation);
      continue;
    }

    // --- Step 3: One regeneration attempt for rejected lines ---
    let retryLine: ScriptLine | null = null;
    try {
      const retryMessages = buildRegenerationMessages(
        line,
        validation.reasons,
        broadcast,
      );
      const retryRaw = await groqChat(retryMessages, 0.2, 256);

      // The retry prompt asks for a single JSON object
      const cleanedRetry = retryRaw
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```\s*$/, "");

      const parsed = JSON.parse(cleanedRetry) as unknown;
      if (
        typeof parsed === "object" &&
        parsed !== null &&
        typeof (parsed as Record<string, unknown>).line === "string"
      ) {
        retryLine = parsed as ScriptLine;
      }
    } catch {
      // Parse failure on retry — fall through to refusal
    }

    if (retryLine) {
      const retryValidation = validateLine(retryLine, broadcast.fact_cards, broadcast.target_date, broadcast.city);
      if (retryValidation.status === "supported") {
        finalScript.push(retryLine);
        finalValidations.push(retryValidation);
        continue;
      }
    }

    // --- Step 4: Refusal substitution ---
    const refusalLine: ScriptLine = {
      segment: line.segment,
      line: REFUSAL_LINE,
      evidence_ids: [],
    };
    finalScript.push(refusalLine);
    finalValidations.push({
      line: REFUSAL_LINE,
      evidence_ids: [],
      status: "supported" as const,
      reasons: [],
    });
  }

  const validationReport = buildReport(finalValidations);

  return {
    date: broadcast.target_date,
    generated_at: new Date().toISOString(),
    script: finalScript,
    validation_report: validationReport,
    line_validations: finalValidations,
  };
}
