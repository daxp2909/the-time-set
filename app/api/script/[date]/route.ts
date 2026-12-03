/**
 * GET /api/script/[date]
 *
 * Returns a validated broadcast anchor script for a given date.
 *
 * Flow:
 *   1. Check .cache/scripts/{date}.json — return if hit
 *   2. Retrieve fact cards via spec-001 retrieveBroadcastData()
 *   3. Generate + validate script via spec-002 generateScript()
 *   4. Write to .cache/scripts/{date}.json
 *   5. Return { date, script, validation_report, line_validations }
 *
 * Returns 400 on invalid date format.
 * Returns 503 if Groq API key is missing (configuration error).
 * Returns 500 on retrieval or generation failure.
 *
 * DEPLOY PATCH (post-hackathon disclosure): cache-directory creation is
 * fail-soft so the route also runs on read-only filesystems (e.g. Vercel).
 */

import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs";
import { retrieveBroadcastData } from "@/src/lib/retrieval";
import { generateScript } from "@/src/lib/script/engine";
import type { ScriptResult } from "@/src/lib/script/types";

const SCRIPT_CACHE_DIR = path.join(process.cwd(), ".cache", "scripts");
const SCRIPT_SEED_DIR = path.join(process.cwd(), "data", "scripts");

function ensureScriptCacheDir(): void {
  try {
    if (!fs.existsSync(SCRIPT_CACHE_DIR)) {
      fs.mkdirSync(SCRIPT_CACHE_DIR, { recursive: true });
    }
  } catch {
    // Read-only filesystem (e.g. Vercel serverless): the script cache is
    // optional — continue uncached instead of crashing the route.
  }
}

/**
 * Load a seeded/committed script from data/scripts/{date}.json.
 * These are the pre-validated scripts committed alongside seed fact cards.
 */
function readSeedScript(date: string): ScriptResult | null {
  const filePath = path.join(SCRIPT_SEED_DIR, `${date}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as ScriptResult;
  } catch {
    return null;
  }
}

function readScriptCache(date: string): ScriptResult | null {
  ensureScriptCacheDir();
  const filePath = path.join(SCRIPT_CACHE_DIR, `${date}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8")) as ScriptResult;
  } catch {
    return null;
  }
}

function writeScriptCache(date: string, result: ScriptResult): void {
  ensureScriptCacheDir();
  const filePath = path.join(SCRIPT_CACHE_DIR, `${date}.json`);
  try {
    fs.writeFileSync(filePath, JSON.stringify(result, null, 2), "utf-8");
  } catch (err) {
    // Non-fatal: log and continue
    console.warn(`[api/script] Failed to write cache for ${date}:`, err);
  }
}

interface RouteContext {
  params: Promise<{ date: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const { date } = await context.params;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Invalid date format. Use YYYY-MM-DD." },
      { status: 400 },
    );
  }

  // --- Seed data hit (committed scripts for curated dates) ---
  const seed = readSeedScript(date);
  if (seed) {
    return NextResponse.json({ ...seed, _source: "seed" });
  }

  // --- Cache hit ---
  const cached = readScriptCache(date);
  if (cached) {
    return NextResponse.json({ ...cached, _source: "cache" });
  }

  // --- Retrieve fact cards ---
  let broadcast;
  try {
    broadcast = await retrieveBroadcastData(date);
  } catch (err) {
    return NextResponse.json(
      {
        error: "Failed to retrieve broadcast data.",
        message: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }

  // --- Generate + validate script ---
  let result: ScriptResult;
  try {
    result = await generateScript(broadcast);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);

    // Surface missing API key as 503 (configuration error, not an app bug)
    if (message.includes("GROQ_API_KEY")) {
      return NextResponse.json(
        {
          error: "Script engine not configured.",
          message,
          hint: "Add GROQ_API_KEY to .env.local — see .env.example",
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { error: "Script generation failed.", message },
      { status: 500 },
    );
  }

  // --- Cache + return ---
  writeScriptCache(date, result);
  return NextResponse.json({ ...result, _source: "live" });
}
