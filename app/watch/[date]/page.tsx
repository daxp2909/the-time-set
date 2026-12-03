"use client";

/**
 * /watch/[date] — Broadcast Player
 *
 * Fetches /api/script/{date} and /api/broadcast/{date} in parallel,
 * then renders the full broadcast inside the CRT screen component.
 *
 * Segments rendered in order:
 *   COLD_OPEN → STORY (with chyron) → WEATHER → ANNIVERSARY → SIGN_OFF
 *
 * Special cases:
 *   - Refusal lines render as amber "EDITORIAL NOTE" cards (honest, proud)
 *   - Invalid date or error → SIGNAL LOST screen
 *   - 1996-06-26 → birthday chyron easter egg
 */

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import CrtScreen from "@/src/components/tv/CrtScreen";
import type { ScriptLine, ValidationReport } from "@/src/lib/script/types";
import type { BroadcastData, FactCard } from "@/src/lib/retrieval/types";

/* ── Types for the two API responses ── */

interface ScriptApiResponse {
  date: string;
  generated_at: string;
  script: ScriptLine[];
  validation_report: ValidationReport;
  _source: "seed" | "cache" | "live";
  error?: string;
}

interface BroadcastApiResponse extends BroadcastData {
  error?: string;
}

/* ── The refusal line constant (must match src/lib/script/types.ts) ── */
const REFUSAL_LINE = "We don't have sufficient evidence to report that detail.";

/* ── Helper: format YYYY-MM-DD → "July 20, 1969" ── */
function formatDate(dateStr: string): string {
  try {
    // Parse as local noon to avoid timezone shifts
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return dateStr;
  }
}

/* ── Helper: build ticker text from story cards ── */
function buildTickerText(script: ScriptLine[]): string {
  const stories = script.filter(
    (l) => l.segment === "STORY" && l.line !== REFUSAL_LINE,
  );
  if (stories.length === 0) return "◈ QUIET DAY IN THE HISTORICAL RECORD ◈";
  return stories
    .map((l) => `◈  ${l.line.split(".")[0].toUpperCase()}  `)
    .join("  ");
}

/* ── Helper: get source title from fact cards for a chyron ── */
function getChyronSource(evidenceIds: string[], factCards: FactCard[]): string {
  if (evidenceIds.length === 0) return "";
  const card = factCards.find((c) => c.id === evidenceIds[0]);
  if (!card) return evidenceIds[0];
  // Extract a short source label
  const src = card.source.split(" + ")[0].replace("Wikipedia On This Day API", "Wikipedia");
  return `SOURCE: ${src}  ·  ${card.source_tier ? `TIER ${card.source_tier}` : ""}`;
}

/* ══════════════════════════════════════════════════════════
   SUB-COMPONENTS
   ══════════════════════════════════════════════════════════ */

/* ── Persistent corner badge ── */
function RecreatedBadge() {
  return (
    <div
      className="absolute top-2 right-2 z-30 bg-black/70 border border-phosphor-green/40 px-2 py-0.5 rounded"
      aria-label="This is a recreated broadcast, not an original recording"
    >
      <span className="phosphor-green text-[9px] font-mono tracking-widest uppercase leading-none">
        RECREATED — NOT AN ORIGINAL BROADCAST
      </span>
    </div>
  );
}

/* ── News ticker ── */
function NewsTicker({ text }: { text: string }) {
  return (
    <div className="absolute bottom-0 inset-x-0 z-20 overflow-hidden"
         style={{ height: "24px", background: "rgba(0,0,0,0.85)", borderTop: "1px solid rgba(168,255,120,0.3)" }}>
      <div
        className="ticker-track flex items-center h-full"
        style={{ animation: "ticker-scroll 50s linear infinite" }}
        aria-hidden="true"
      >
        <span className="phosphor-green text-xs font-mono tracking-wide whitespace-nowrap px-4">
          {text}
          {/* Repeat to avoid gap */}
          &nbsp;&nbsp;&nbsp;&nbsp;{text}
        </span>
      </div>
    </div>
  );
}

/* ── Lower-third chyron — inline variant used inside StoryCard ── */
function Chyron({ text, sub }: { text: string; sub?: string }) {
  return (
    <div
      className="chyron mt-3 inline-flex flex-col max-w-full"
      style={{ borderTop: "2px solid rgba(168,255,120,0.6)", background: "rgba(10,14,6,0.7)" }}
    >
      <span className="phosphor-text text-[10px] font-mono tracking-widest px-3 py-0.5 uppercase">
        {text}
      </span>
      {sub && (
        <span className="text-phosphor-dim text-[9px] font-mono tracking-wider px-3 pb-0.5 opacity-70">
          {sub}
        </span>
      )}
    </div>
  );
}

/* ── Individual segment renderers ── */

function ColdOpenCard({ line }: { line: string }) {
  if (line === REFUSAL_LINE) return <EditorialNote />;
  return (
    <div className="flex flex-col items-center justify-center py-6 px-4 text-center">
      <div className="w-16 h-px bg-phosphor-green/40 mb-4" aria-hidden="true" />
      <p className="phosphor-text text-xl md:text-2xl font-serif leading-relaxed">
        {line}
      </p>
      <div className="w-16 h-px bg-phosphor-green/40 mt-4" aria-hidden="true" />
    </div>
  );
}

function StoryCard({
  line,
  evidenceIds,
  factCards,
}: {
  line: string;
  evidenceIds: string[];
  factCards: FactCard[];
}) {
  if (line === REFUSAL_LINE) return <EditorialNote />;
  const chyronText = getChyronSource(evidenceIds, factCards);

  return (
    <div className="relative py-5 px-4 md:px-6">
      <p className="phosphor-text text-base md:text-lg font-serif leading-relaxed pr-4">
        {line}
      </p>
      {chyronText && (
        <Chyron text={chyronText} />
      )}
    </div>
  );
}

function WeatherCard({ line }: { line: string }) {
  if (line === REFUSAL_LINE) return <EditorialNote />;
  return (
    <div className="py-4 px-4 md:px-6"
         style={{ borderTop: "1px solid rgba(168,255,120,0.15)", borderBottom: "1px solid rgba(168,255,120,0.15)" }}>
      {/* Mandatory ERA5 reanalysis label */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[9px] font-mono tracking-widest uppercase px-2 py-0.5 rounded"
              style={{ background: "rgba(255,179,71,0.15)", border: "1px solid rgba(255,179,71,0.4)", color: "#ffb347" }}>
          HISTORICAL RECONSTRUCTION — ERA5/ERA5-LAND REANALYSIS
        </span>
      </div>
      <p className="phosphor-text text-sm md:text-base font-mono leading-relaxed">
        {line}
      </p>
    </div>
  );
}

function AnniversaryCard({ line }: { line: string }) {
  if (line === REFUSAL_LINE) return <EditorialNote />;
  return (
    <div className="py-4 px-4 md:px-6">
      <div className="flex items-start gap-3">
        <span className="phosphor-amber text-lg flex-shrink-0 mt-0.5" aria-hidden="true">⟳</span>
        <p className="phosphor-text text-sm md:text-base font-serif leading-relaxed italic">
          {line}
        </p>
      </div>
    </div>
  );
}

function SignOffCard({ line }: { line: string }) {
  if (line === REFUSAL_LINE) return <EditorialNote />;
  return (
    <div className="flex flex-col items-center py-6 px-4 text-center">
      <div className="w-24 h-px bg-phosphor-green/30 mb-4" aria-hidden="true" />
      <p className="phosphor-text text-base font-serif leading-relaxed italic">
        {line}
      </p>
      <div className="mt-4 text-phosphor-dim text-xs font-mono opacity-40 tracking-widest">
        — END OF BROADCAST —
      </div>
    </div>
  );
}

/* ── Editorial note (refusal line rendered proudly) ── */
function EditorialNote() {
  return (
    <div className="mx-4 my-3 px-4 py-3 rounded"
         style={{ background: "rgba(255,179,71,0.08)", border: "1px solid rgba(255,179,71,0.4)" }}>
      <div className="flex items-center gap-2 mb-1">
        <span className="phosphor-amber text-xs font-mono font-bold tracking-widest uppercase">
          ◈ EDITORIAL NOTE
        </span>
      </div>
      <p className="phosphor-amber text-sm font-mono opacity-80">
        We don&apos;t have sufficient evidence to report that detail.
      </p>
    </div>
  );
}

/* ── Validation badge at the bottom ── */
function ValidationBadge({ report, source }: { report: ValidationReport; source: string }) {
  const pct = Math.round(report.support_rate * 100);
  return (
    <div className="mt-6 mx-4 mb-2 flex flex-wrap items-center gap-3 text-[10px] font-mono opacity-50">
      <span className="phosphor-green">▸ GROUNDED {pct}%</span>
      <span className="text-phosphor-dim">
        {report.supported} supported · {report.refusals} refusal{report.refusals !== 1 ? "s" : ""}
      </span>
      <span className="text-phosphor-dim uppercase tracking-widest">SRC:{source}</span>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN PAGE
   ══════════════════════════════════════════════════════════ */

export default function WatchPage() {
  const params = useParams();
  const rawDate = typeof params?.date === "string" ? params.date : "";

  const [scriptData, setScriptData] = useState<ScriptApiResponse | null>(null);
  const [broadcastData, setBroadcastData] = useState<BroadcastApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* Validate the date param client-side before fetching */
  const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate);

  const fetchData = useCallback(async () => {
    if (!isValidDate) {
      setError("Invalid date.");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [scriptRes, broadcastRes] = await Promise.all([
        fetch(`/api/script/${rawDate}`),
        fetch(`/api/broadcast/${rawDate}`),
      ]);

      // Both 400+ are error states for the UI
      if (!scriptRes.ok && scriptRes.status !== 503) {
        const body = await scriptRes.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error ?? `Script API error ${scriptRes.status}`);
      }
      if (!broadcastRes.ok) {
        const body = await broadcastRes.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error ?? `Broadcast API error ${broadcastRes.status}`);
      }

      const [scriptJson, broadcastJson] = await Promise.all([
        scriptRes.json() as Promise<ScriptApiResponse>,
        broadcastRes.json() as Promise<BroadcastApiResponse>,
      ]);

      // 503 means no GROQ key — we still have broadcast data, show it without script
      if (!scriptRes.ok && scriptRes.status === 503) {
        setBroadcastData(broadcastJson);
        setScriptData(null);
        setLoading(false);
        return;
      }

      setScriptData(scriptJson);
      setBroadcastData(broadcastJson);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [rawDate, isValidDate]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  /* ── Easter egg: curator's birthday ── */
  const isCuratorBirthday = rawDate === "1996-06-26";

  /* ── Ticker text ── */
  const tickerText = scriptData?.script
    ? buildTickerText(scriptData.script)
    : broadcastData
    ? `◈  ${formatDate(rawDate).toUpperCase()}  ◈  ${broadcastData.coverage_note}  `
    : "◈  ACQUIRING SIGNAL…  ◈";

  /* ── Render helpers ── */
  const factCards = broadcastData?.fact_cards ?? [];

  function renderScriptLine(line: ScriptLine, idx: number) {
    switch (line.segment) {
      case "COLD_OPEN":
        return <ColdOpenCard key={idx} line={line.line} />;
      case "STORY":
        return (
          <StoryCard
            key={idx}
            line={line.line}
            evidenceIds={line.evidence_ids}
            factCards={factCards}
          />
        );
      case "WEATHER":
        return <WeatherCard key={idx} line={line.line} />;
      case "ANNIVERSARY":
        return <AnniversaryCard key={idx} line={line.line} />;
      case "SIGN_OFF":
        return <SignOffCard key={idx} line={line.line} />;
      default:
        return null;
    }
  }

  /* ── Signal Lost screen (error or invalid date) ── */
  if (!loading && (error || !isValidDate)) {
    return (
      <div className="min-h-screen bg-crt-dark flex flex-col items-center justify-center p-4 md:p-8">
        <CrtScreen error className="w-full max-w-2xl">
          {/* Content is hidden by the error static; signal lost is shown by CrtScreen itself */}
          <div />
        </CrtScreen>
        <div className="mt-6 text-center space-y-2">
          <p className="phosphor-amber text-sm font-mono opacity-80">
            {!isValidDate
              ? "The date format must be YYYY-MM-DD."
              : "Could not tune to this broadcast date."}
          </p>
          <Link href="/" className="inline-block mt-3 px-4 py-2 font-mono text-xs tracking-widest uppercase
            border border-phosphor-green/40 text-phosphor-green hover:bg-phosphor-green/10 transition-colors rounded">
            ← RETURN TO DIAL
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-crt-dark flex flex-col items-center justify-start py-6 md:py-10 px-4">

      {/* ── Page header ── */}
      <div className="w-full max-w-3xl mb-4 flex items-center justify-between">
        <Link href="/"
          className="phosphor-green font-mono text-xs tracking-widest uppercase hover:opacity-70 transition-opacity">
          ← DIAL
        </Link>
        <span className="text-phosphor-dim font-mono text-xs tracking-widest">
          {formatDate(rawDate)}
        </span>
        <span className="text-phosphor-dim font-mono text-[10px] opacity-50">
          {broadcastData?.city ?? ""}
        </span>
      </div>

      {/* ── CRT cabinet ── */}
      <CrtScreen
        loading={loading}
        className="w-full max-w-3xl"
      >
        {/* Everything inside here is the "picture tube" content */}
        <div
          className="relative flex flex-col min-h-full pb-7"
          style={{ background: "var(--crt-bg)", color: "var(--phosphor-white)" }}
        >
          {/* Persistent corner badge — always visible */}
          <RecreatedBadge />

          {/* ── Easter egg: curator's birthday ── */}
          {isCuratorBirthday && (
            <div className="mx-4 mt-10 mb-0 px-3 py-2 rounded"
                 style={{ background: "rgba(168,255,120,0.07)", border: "1px solid rgba(168,255,120,0.3)" }}>
              <span className="phosphor-green text-xs font-mono tracking-wide">
                🎂 Today is the curator&apos;s birthday — June 26, 1996.
              </span>
            </div>
          )}

          {/* ── Coverage gate note ── */}
          {broadcastData?.coverage_gate_triggered && !loading && (
            <div className="mx-4 mt-3 mb-0 px-3 py-1.5"
                 style={{ background: "rgba(255,179,71,0.06)", borderLeft: "2px solid rgba(255,179,71,0.5)" }}>
              <span className="phosphor-amber text-[10px] font-mono tracking-widest">
                QUIET DAY MODE — coverage gate triggered for {rawDate.slice(0, 4)}
              </span>
            </div>
          )}

          {/* ── Script lines ── */}
          <div className="flex-1 mt-2">
            {scriptData?.script.map((line, idx) => renderScriptLine(line, idx))}
          </div>

          {/* ── No-script fallback (503 / no GROQ key): show raw cards ── */}
          {!scriptData && !loading && broadcastData && (
            <div className="px-4 py-6 space-y-4">
              <p className="phosphor-amber text-xs font-mono tracking-widest uppercase mb-4 opacity-70">
                ◈ Script engine offline — showing raw fact cards
              </p>
              {broadcastData.fact_cards.map((card) => (
                <div key={card.id} className="border-l-2 border-phosphor-green/30 pl-3">
                  <div className="phosphor-green text-[10px] font-mono opacity-60 mb-0.5">{card.id}</div>
                  <p className="phosphor-text text-sm font-serif">{card.event}</p>
                </div>
              ))}
            </div>
          )}

          {/* ── Validation report badge ── */}
          {scriptData?.validation_report && (
            <ValidationBadge
              report={scriptData.validation_report}
              source={scriptData._source}
            />
          )}

          {/* ── News ticker ── */}
          <NewsTicker text={tickerText} />
        </div>
      </CrtScreen>

      {/* ── Below-screen: sources link ── */}
      {broadcastData && !loading && (
        <div className="mt-5 w-full max-w-3xl flex items-center justify-between flex-wrap gap-3">
          <Link href={`/debug/${rawDate}`}
            className="text-phosphor-dim text-xs font-mono opacity-50 hover:opacity-80 transition-opacity">
            Inspect sources →
          </Link>
          {broadcastData.coverage_note && (
            <span className="text-phosphor-dim text-[10px] font-mono opacity-40 text-right max-w-xs leading-relaxed">
              {broadcastData.coverage_note}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
