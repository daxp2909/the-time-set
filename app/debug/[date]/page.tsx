/**
 * /debug/[date] — Fact Card Proof Screen
 *
 * Renders all fact cards for a date as simple readable HTML.
 * Purpose: verify the data layer end-to-end before any UI work.
 *
 * Shows:
 *   - Date, city, coverage note
 *   - Each fact card: id, type, event text, source, clickable source_url,
 *     confidence, evidence excerpts
 *   - Weather card with reanalysis disclaimer
 */

import { retrieveBroadcastData } from "@/src/lib/retrieval";
import type { FactCard } from "@/src/lib/retrieval";

interface PageProps {
  params: Promise<{ date: string }>;
}

export default async function DebugPage({ params }: PageProps) {
  const { date } = await params;

  // Basic date validation
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-600 mb-4">Invalid Date</h1>
          <p className="text-gray-700">
            Date must be in YYYY-MM-DD format. Got: <code>{date}</code>
          </p>
        </div>
      </div>
    );
  }

  let data;
  try {
    data = await retrieveBroadcastData(date);
  } catch (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-red-600 mb-4">
            Retrieval Failed
          </h1>
          <p className="text-gray-700">
            Could not retrieve broadcast data for {date}.
          </p>
          <pre className="mt-4 p-4 bg-gray-100 rounded text-sm overflow-x-auto">
            {error instanceof Error ? error.message : String(error)}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            THE TIME SET — Debug View
          </h1>
          <p className="text-gray-600">
            Fact cards for <span className="font-mono font-semibold">{data.target_date}</span> in {data.city}
          </p>
        </div>

        {/* Coverage Note */}
        <div
          className={`rounded-lg shadow p-6 ${
            data.coverage_gate_triggered
              ? "bg-yellow-50 border-l-4 border-yellow-400"
              : "bg-green-50 border-l-4 border-green-400"
          }`}
        >
          <h2 className="text-lg font-semibold mb-2">
            Coverage: {data.year_filtered_event_count} year-matched events
          </h2>
          <p className="text-gray-700">{data.coverage_note}</p>
        </div>

        {/* Fact Cards */}
        <div className="space-y-4">
          {data.fact_cards.map((card) => (
            <FactCardDisplay key={card.id} card={card} />
          ))}
        </div>

        {/* Footer */}
        <div className="bg-white rounded-lg shadow p-6 text-sm text-gray-600">
          <p>
            <strong>Total Fact Cards:</strong> {data.fact_cards.length}
          </p>
          <p className="mt-2">
            This debug view proves the data layer is working. No LLM calls, no
            invented facts — only real, sourced data.
          </p>
        </div>
      </div>
    </div>
  );
}

function FactCardDisplay({ card }: { card: FactCard }) {
  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between border-b pb-3">
        <div>
          <span className="text-sm font-mono font-semibold text-blue-600">
            {card.id}
          </span>
          <span className="ml-3 text-sm font-medium text-gray-500 uppercase">
            {card.type}
          </span>
        </div>
        <span
          className={`text-xs font-medium px-2 py-1 rounded ${
            card.confidence === "high"
              ? "bg-green-100 text-green-800"
              : "bg-yellow-100 text-yellow-800"
          }`}
        >
          {card.confidence}
        </span>
      </div>

      {/* Event */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">Event</h3>
        <p className="text-gray-700">{card.event}</p>
      </div>

      {/* Source */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-1">Source</h4>
        <p className="text-sm text-gray-600">
          <span className="font-medium">[Tier {card.source_tier}]</span>{" "}
          {card.source}
        </p>
        {card.source_url && (
          <a
            href={card.source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-600 hover:underline"
          >
            {card.source_url}
          </a>
        )}
      </div>

      {/* Evidence */}
      <div>
        <h4 className="text-sm font-semibold text-gray-700 mb-1">Evidence</h4>
        <div className="space-y-2">
          {card.evidence.map((excerpt, idx) => (
            <p key={idx} className="text-sm text-gray-600 bg-gray-50 p-2 rounded">
              {excerpt}
            </p>
          ))}
        </div>
      </div>

      {/* Weather-specific: Provenance Meta */}
      {card.type === "weather" && card.provenance_meta && (
        <div className="bg-orange-50 border-l-4 border-orange-400 p-3 text-sm">
          <h4 className="font-semibold text-orange-900 mb-1">
            Weather Provenance
          </h4>
          <p className="text-orange-800">
            <strong>Dataset:</strong> {card.provenance_meta.dataset}
          </p>
          <p className="text-orange-800">
            <strong>Location:</strong> {card.provenance_meta.latitude},{" "}
            {card.provenance_meta.longitude} ({card.provenance_meta.timezone})
          </p>
          <p className="text-orange-800 mt-2 font-medium">
            ⚠️ {card.provenance_meta.disclaimer}
          </p>
        </div>
      )}

      {/* Permitted/Forbidden Claims (collapsed by default) */}
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-gray-700">
          Grounding Rules
        </summary>
        <div className="mt-2 space-y-2">
          <div>
            <h5 className="text-xs font-semibold text-green-700 uppercase">
              Permitted Claims
            </h5>
            <ul className="list-disc list-inside text-gray-600 space-y-1">
              {card.permitted_claims.map((claim, idx) => (
                <li key={idx}>{claim}</li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="text-xs font-semibold text-red-700 uppercase">
              Forbidden Claims
            </h5>
            <ul className="list-disc list-inside text-gray-600 space-y-1">
              {card.forbidden_claims.map((claim, idx) => (
                <li key={idx}>{claim}</li>
              ))}
            </ul>
          </div>
        </div>
      </details>

      {/* License Note */}
      {card.license_note && (
        <p className="text-xs text-gray-500 italic border-t pt-2">
          {card.license_note}
        </p>
      )}

      {/* Retrieved At */}
      <p className="text-xs text-gray-400">
        Retrieved: {new Date(card.retrieved_at).toLocaleString()}
      </p>
    </div>
  );
}
