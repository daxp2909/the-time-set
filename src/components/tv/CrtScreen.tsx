"use client";

/**
 * THE TIME SET — CRT television set component.
 *
 * Renders a wooden-cabinet TV frame with:
 *  - Rounded glass screen, visible bezel
 *  - Scanline overlay (CSS repeating-gradient)
 *  - Vignette + subtle flicker animation
 *  - Phosphor green-white tint
 *  - Power-on animation (~1.5s): flash → horizontal line expands → picture
 *  - "TUNING…" static-noise overlay while loading
 *
 * Zero external assets — every effect is pure CSS / inline SVG.
 */

import React, { useEffect, useState } from "react";

interface CrtScreenProps {
  /** Show the tuning static overlay. */
  loading?: boolean;
  /** Error state — show signal-lost pattern. */
  error?: boolean;
  children?: React.ReactNode;
  /** Extra class on the outermost cabinet div. */
  className?: string;
}

/** Inline SVG noise pattern used for static — no external asset. */
const NOISE_SVG = `data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.5'/%3E%3C/svg%3E`;

type PowerState = "off" | "powering" | "on";

export default function CrtScreen({
  loading = false,
  error = false,
  children,
  className = "",
}: CrtScreenProps) {
  const [power, setPower] = useState<PowerState>("off");

  /* Trigger power-on sequence on mount */
  useEffect(() => {
    // Brief "off" so the flash is visible on first render
    const t1 = setTimeout(() => setPower("powering"), 50);
    const t2 = setTimeout(() => setPower("on"), 1600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  const showStatic = loading || error || power === "off";
  const showContent = power === "on" && !loading && !error;

  return (
    /* ── Outer wooden cabinet ── */
    <div
      className={`crt-cabinet wood-grain p-5 md:p-8 ${className}`}
      role="region"
      aria-label="Television screen"
    >
      {/* Cabinet brand label */}
      <div className="flex items-center justify-between mb-3 px-1">
        <span
          className="text-wood-light/60 text-xs font-mono tracking-widest uppercase"
          aria-hidden="true"
        >
          TimeStar&trade; Model III
        </span>
        {/* Power indicator dot */}
        <span
          className={`w-2 h-2 rounded-full transition-colors duration-700 ${
            power === "on" ? "bg-phosphor-green shadow-phosphor-glow" : "bg-wood-dark"
          }`}
          aria-hidden="true"
        />
      </div>

      {/* ── Inner bezel ── */}
      <div className="crt-bezel p-3">

        {/* ── Glass screen ── */}
        <div
          className="crt-screen"
          style={{ minHeight: "400px" }}
        >

          {/* ── Static / noise overlay ── */}
          {showStatic && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center"
                 style={{ background: "#050803" }}>
              {/* Animated noise */}
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `url("${NOISE_SVG}")`,
                  backgroundSize: "200px 200px",
                  animation: "crt-static-shift 0.12s steps(1) infinite",
                  mixBlendMode: "screen",
                  opacity: 0.55,
                }}
                aria-hidden="true"
              />
              {/* Horizontal scan bar scrolling through noise */}
              <div
                className="absolute inset-x-0 h-12 pointer-events-none"
                style={{
                  background:
                    "linear-gradient(to bottom, transparent, rgba(168,255,120,0.06), transparent)",
                  animation: "crt-poweron-line 2s linear infinite",
                }}
                aria-hidden="true"
              />
              {/* Status text */}
              <div className="relative z-10 text-center px-4">
                {error ? (
                  <>
                    <p className="phosphor-text text-2xl md:text-3xl font-mono font-bold tracking-widest mb-2">
                      ◈ SIGNAL LOST ◈
                    </p>
                    <p className="phosphor-text text-sm opacity-60">
                      No broadcast signal detected for this date.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="phosphor-green text-lg font-mono tracking-widest animate-pulse mb-1">
                      TUNING…
                    </p>
                    <p className="text-phosphor-dim text-xs font-mono opacity-50">
                      Acquiring historical signal
                    </p>
                  </>
                )}
              </div>
            </div>
          )}

          {/* ── Power-on flash ── */}
          {power === "powering" && (
            <div className="crt-poweron-flash" aria-hidden="true" />
          )}

          {/* ── Main content — revealed after power-on ── */}
          <div
            className={`relative z-0 w-full h-full transition-opacity duration-300 ${
              showContent ? "crt-poweron-content" : "opacity-0 pointer-events-none"
            }`}
            style={showContent ? {} : { visibility: "hidden" }}
          >
            {children}
          </div>

          {/* ── Persistent overlay layers (always on top of content) ── */}
          {/* Scanlines */}
          <div className="crt-scanlines" aria-hidden="true" />
          {/* Vignette */}
          <div className="crt-vignette" aria-hidden="true" />
          {/* Flicker */}
          {power === "on" && (
            <div className="crt-flicker" aria-hidden="true" />
          )}
        </div>
        {/* /screen */}
      </div>
      {/* /bezel */}

      {/* Cabinet bottom controls strip */}
      <div className="flex items-center justify-between mt-3 px-2" aria-hidden="true">
        {/* Fake knobs */}
        <div className="flex gap-3">
          <div className="w-5 h-5 rounded-full bg-wood-dark border border-wood-light/30 shadow-inner" />
          <div className="w-5 h-5 rounded-full bg-wood-dark border border-wood-light/30 shadow-inner" />
        </div>
        <div className="text-wood-light/30 text-xs font-mono tracking-widest">
          THE TIME SET
        </div>
        {/* Channel dial */}
        <div className="w-7 h-7 rounded-full bg-wood-dark border border-wood-light/30 flex items-center justify-center">
          <div className="w-1 h-3 bg-wood-light/50 rounded-full" />
        </div>
      </div>
    </div>
  );
}
