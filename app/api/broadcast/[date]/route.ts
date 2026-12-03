/**
 * GET /api/broadcast/[date]
 *
 * Returns BroadcastData for a given date:
 *   - Curated/seeded dates → committed JSON from data/fact-cards/{date}.json
 *   - Other dates → live retrieval with coverage gate
 *
 * Response shape:
 *   {
 *     target_date: "YYYY-MM-DD",
 *     city: "Surat",
 *     year_filtered_event_count: number,
 *     coverage_gate_triggered: boolean,
 *     coverage_note: string,
 *     fact_cards: FactCard[]
 *   }
 *
 * Returns 404 only if live retrieval fails entirely for an unseeded date.
 */

import { NextRequest, NextResponse } from "next/server";
import { retrieveBroadcastData } from "@/src/lib/retrieval";

interface RouteContext {
  params: Promise<{ date: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  const { date } = await context.params;

  // Basic date validation (YYYY-MM-DD format)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json(
      { error: "Invalid date format. Use YYYY-MM-DD." },
      { status: 400 },
    );
  }

  try {
    const data = await retrieveBroadcastData(date);
    return NextResponse.json(data);
  } catch (error) {
    console.error(`[api/broadcast] Retrieval failed for ${date}:`, error);

    return NextResponse.json(
      {
        error: "Failed to retrieve broadcast data for this date.",
        message: error instanceof Error ? error.message : String(error),
      },
      { status: 404 },
    );
  }
}
