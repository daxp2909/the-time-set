"use client";

/**
 * THE TIME SET — TIME DIAL home screen.
 *
 * Features:
 *  - Retro date input + TUNE IN button → /watch/{date}
 *  - Curated channel buttons from SEED_DATES
 *  - SPIN THE DIAL → random date 1940–2025
 *  - Phosphor / CRT aesthetic, pure CSS
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { SEED_DATES } from "@/src/lib/retrieval/seedDates";

/* Short channel labels for curated dates */
const CHANNEL_LABELS: Record<string, string> = {
  "1969-07-20": "APOLLO 11",
  "1989-11-09": "THE WALL",
  "1996-03-14": "A QUIET DAY",
  "1996-06-26": "CURATOR'S BIRTHDAY",
};

/* Random date between 1940-01-01 and 2025-12-31 */
function randomDate(): string {
  const start = new Date("1940-01-01").getTime();
  const end   = new Date("2025-12-31").getTime();
  const ts    = start + Math.random() * (end - start);
  const d     = new Date(ts);
  const yyyy  = d.getFullYear();
  const mm    = String(d.getMonth() + 1).padStart(2, "0");
  const dd    = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/* Inline SVG TV icon */
function TvIcon() {
  return (
    <svg width="48" height="40" viewBox="0 0 48 40" fill="none" aria-hidden="true"
         xmlns="http://www.w3.org/2000/svg">
      <rect x="2" y="6" width="44" height="28" rx="3" stroke="#a8ff78" strokeWidth="2" fill="none"/>
      <rect x="6" y="10" width="36" height="20" rx="2" fill="rgba(168,255,120,0.06)" stroke="rgba(168,255,120,0.3)" strokeWidth="1"/>
      {/* Scanlines hint */}
      <line x1="6" y1="14" x2="42" y2="14" stroke="rgba(168,255,120,0.15)" strokeWidth="0.5"/>
      <line x1="6" y1="18" x2="42" y2="18" stroke="rgba(168,255,120,0.15)" strokeWidth="0.5"/>
      <line x1="6" y1="22" x2="42" y2="22" stroke="rgba(168,255,120,0.15)" strokeWidth="0.5"/>
      <line x1="6" y1="26" x2="42" y2="26" stroke="rgba(168,255,120,0.15)" strokeWidth="0.5"/>
      {/* Antenna */}
      <line x1="18" y1="6" x2="12" y2="1" stroke="#a8ff78" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="30" y1="6" x2="36" y2="1" stroke="#a8ff78" strokeWidth="1.5" strokeLinecap="round"/>
      {/* Legs */}
      <line x1="16" y1="34" x2="14" y2="40" stroke="#a8ff78" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="32" y1="34" x2="34" y2="40" stroke="#a8ff78" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  );
}

/* Dial decoration — pure SVG */
function DialDecoration({ spinning }: { spinning: boolean }) {
  return (
    <svg
      width="64" height="64" viewBox="0 0 64 64" fill="none"
      aria-hidden="true"
      style={{ animation: spinning ? "dial-spin 0.6s linear infinite" : "none" }}
    >
      <circle cx="32" cy="32" r="28" stroke="rgba(168,255,120,0.3)" strokeWidth="2"/>
      <circle cx="32" cy="32" r="20" stroke="rgba(168,255,120,0.15)" strokeWidth="1"/>
      <circle cx="32" cy="32" r="4" fill="rgba(168,255,120,0.4)"/>
      {/* Tick marks */}
      {[0,30,60,90,120,150,180,210,240,270,300,330].map((deg) => {
        const rad = (deg - 90) * Math.PI / 180;
        const x1 = 32 + 24 * Math.cos(rad);
        const y1 = 32 + 24 * Math.sin(rad);
        const x2 = 32 + 27 * Math.cos(rad);
        const y2 = 32 + 27 * Math.sin(rad);
        return <line key={deg} x1={x1} y1={y1} x2={x2} y2={y2}
                     stroke="rgba(168,255,120,0.5)" strokeWidth="1"/>;
      })}
      {/* Pointer */}
      <line x1="32" y1="32" x2="32" y2="8" stroke="#a8ff78" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [date, setDate]           = useState("");
  const [spinning, setSpinning]   = useState(false);
  const [inputError, setInputError] = useState("");

  const tuneIn = useCallback((targetDate: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setInputError("Please pick a valid date.");
      return;
    }
    setInputError("");
    router.push(`/watch/${targetDate}`);
  }, [router]);

  const handleTuneIn = () => tuneIn(date);

  const handleSpin = () => {
    setSpinning(true);
    // Brief spin animation before navigating
    const target = randomDate();
    setTimeout(() => {
      setSpinning(false);
      router.push(`/watch/${target}`);
    }, 700);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleTuneIn();
  };

  return (
    <div className="min-h-screen bg-crt-dark flex flex-col items-center justify-center px-4 py-10"
         style={{ fontFamily: "var(--font-mono)" }}>

      {/* ── Scanline overlay on the whole page ── */}
      <div className="fixed inset-0 pointer-events-none z-0 opacity-20"
           style={{
             backgroundImage: "repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0,0,0,0.3) 3px, rgba(0,0,0,0.3) 4px)"
           }}
           aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-xl flex flex-col items-center gap-8">

        {/* ── Masthead ── */}
        <header className="text-center space-y-3">
          <TvIcon />
          <h1 className="phosphor-green text-4xl md:text-5xl font-mono font-bold tracking-widest mt-2"
              style={{ textShadow: "0 0 20px rgba(168,255,120,0.4), 0 0 40px rgba(168,255,120,0.2)" }}>
            THE TIME SET
          </h1>
          <p className="text-phosphor-dim text-sm font-mono tracking-widest opacity-80">
            What aired on TV the day you were born?
          </p>
          <p className="text-phosphor-dim text-xs font-mono opacity-40 italic tracking-wide">
            Grounded Fiction. Honestly Labeled.
          </p>
        </header>

        {/* ── Divider ── */}
        <div className="w-full flex items-center gap-3" aria-hidden="true">
          <div className="flex-1 h-px bg-phosphor-green/20" />
          <span className="phosphor-green text-xs opacity-40">◈</span>
          <div className="flex-1 h-px bg-phosphor-green/20" />
        </div>

        {/* ── Date input + TUNE IN ── */}
        <section className="w-full space-y-3" aria-label="Date selector">
          <label htmlFor="date-input"
                 className="block text-phosphor-dim text-xs tracking-widest uppercase opacity-70">
            Enter a date to tune in:
          </label>
          <div className="flex gap-2">
            <input
              id="date-input"
              type="date"
              value={date}
              min="1940-01-01"
              max="2025-12-31"
              onChange={(e) => { setDate(e.target.value); setInputError(""); }}
              onKeyDown={handleKeyDown}
              className="retro-input flex-1 px-3 py-2.5 text-sm rounded"
              aria-describedby={inputError ? "date-error" : undefined}
            />
            <button
              onClick={handleTuneIn}
              disabled={!date}
              className="px-5 py-2.5 font-mono text-sm font-bold tracking-widest uppercase rounded
                         transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed
                         border border-phosphor-green text-phosphor-green
                         hover:bg-phosphor-green hover:text-crt-dark
                         focus:outline-none focus:ring-2 focus:ring-phosphor-green/50"
            >
              TUNE IN
            </button>
          </div>
          {inputError && (
            <p id="date-error" className="phosphor-amber text-xs" role="alert">{inputError}</p>
          )}
        </section>

        {/* ── SPIN THE DIAL ── */}
        <section className="w-full" aria-label="Random date">
          <button
            onClick={handleSpin}
            disabled={spinning}
            className="w-full flex items-center justify-center gap-3 py-3 rounded
                       border border-phosphor-green/30 text-phosphor-dim
                       hover:border-phosphor-green/60 hover:text-phosphor-green
                       transition-all duration-150 disabled:opacity-50"
          >
            <DialDecoration spinning={spinning} />
            <span className="text-sm font-mono tracking-widest uppercase">
              {spinning ? "SPINNING…" : "SPIN THE DIAL"}
            </span>
          </button>
          <p className="text-phosphor-dim text-[10px] text-center mt-1.5 opacity-40 tracking-wide">
            Picks a random date between 1940 and 2025
          </p>
        </section>

        {/* ── Divider ── */}
        <div className="w-full flex items-center gap-3" aria-hidden="true">
          <div className="flex-1 h-px bg-phosphor-green/20" />
          <span className="phosphor-green text-xs opacity-40 tracking-widest font-mono">CHANNELS</span>
          <div className="flex-1 h-px bg-phosphor-green/20" />
        </div>

        {/* ── Curated channel buttons ── */}
        <section className="w-full grid grid-cols-2 gap-3" aria-label="Curated broadcast dates">
          {SEED_DATES.map((entry) => (
            <button
              key={entry.date}
              onClick={() => tuneIn(entry.date)}
              className="group flex flex-col items-start px-4 py-3 rounded text-left
                         border border-phosphor-green/20 hover:border-phosphor-green/60
                         hover:bg-phosphor-green/5 transition-all duration-150"
            >
              <span className="phosphor-green text-xs font-mono font-bold tracking-widest uppercase
                               group-hover:text-shadow-phosphor-glow">
                {CHANNEL_LABELS[entry.date] ?? entry.label}
              </span>
              <span className="text-phosphor-dim text-[10px] font-mono opacity-50 mt-0.5 tracking-widest">
                {entry.date}
              </span>
              <span className="text-phosphor-dim text-[10px] font-mono opacity-40 mt-1 leading-snug line-clamp-2">
                {entry.description}
              </span>
            </button>
          ))}
        </section>

        {/* ── Footer ── */}
        <footer className="text-center text-phosphor-dim text-[10px] opacity-30 font-mono space-y-1">
          <p className="tracking-widest">RECREATED EXPERIENCE — NOT AN ORIGINAL BROADCAST</p>
          <p>Kiroween 2026 Hackathon · Wikipedia CC BY-SA 4.0 · ERA5 reanalysis weather</p>
        </footer>
      </div>
    </div>
  );
}
