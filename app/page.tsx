/**
 * THE TIME SET — Root page
 *
 * Landing page linking to seed date debug views and the API.
 * This is a placeholder; the actual TV UI comes in a later spec.
 */

import Link from "next/link";
import { SEED_DATES } from "@/src/lib/retrieval";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="border-b border-gray-700 pb-8">
          <h1 className="text-5xl font-bold tracking-tight mb-4">
            THE TIME SET
          </h1>
          <p className="text-xl text-gray-400">
            Historical Television Simulator — Kiroween 2026
          </p>
          <p className="mt-2 text-gray-500 italic">
            &ldquo;Grounded Fiction. Honestly Labeled.&rdquo;
          </p>
        </div>

        {/* Status: MVP Step 1 */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-2">
            MVP Step 1 — Data Foundation
          </h2>
          <p className="text-gray-400">
            The fact-card data layer is live. No TV UI yet — that is coming in
            a later spec. Use the debug links below to verify the retrieval
            pipeline.
          </p>
        </div>

        {/* Seed Dates */}
        <div>
          <h2 className="text-2xl font-semibold mb-4">Curated Dates</h2>
          <div className="grid gap-4">
            {SEED_DATES.map((entry) => (
              <div
                key={entry.date}
                className="bg-gray-800 rounded-lg p-5 flex items-start justify-between"
              >
                <div>
                  <span className="text-gray-400 font-mono text-sm">
                    {entry.date}
                  </span>
                  <h3 className="text-lg font-semibold mt-1">{entry.label}</h3>
                  <p className="text-gray-400 text-sm mt-1">
                    {entry.description}
                  </p>
                </div>
                <div className="flex gap-3 ml-4 shrink-0">
                  <Link
                    href={`/debug/${entry.date}`}
                    className="text-blue-400 hover:text-blue-300 text-sm font-medium"
                  >
                    Debug →
                  </Link>
                  <Link
                    href={`/api/broadcast/${entry.date}`}
                    className="text-green-400 hover:text-green-300 text-sm font-medium"
                    target="_blank"
                  >
                    API →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* API Docs */}
        <div className="bg-gray-800 rounded-lg p-6">
          <h2 className="text-lg font-semibold mb-3">API</h2>
          <p className="text-gray-400 text-sm mb-4">
            Any YYYY-MM-DD date works. Seeded dates return committed JSON;
            other dates trigger live retrieval with the coverage gate.
          </p>
          <code className="block bg-gray-900 p-3 rounded text-sm text-green-400">
            GET /api/broadcast/YYYY-MM-DD
          </code>
        </div>
      </div>
    </div>
  );
}
