import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        phosphor: {
          green:  "#a8ff78",
          white:  "#e8ffe8",
          amber:  "#ffb347",
          dim:    "#4a7a3a",
        },
        crt: {
          bg:     "#0a0e06",
          dark:   "#060a04",
        },
        wood: {
          dark:   "#3b1f0a",
          mid:    "#5c3317",
          light:  "#7a4a22",
        },
        bezel:    "#1a1a1a",
      },
      fontFamily: {
        serif: ["Georgia", "Times New Roman", "Times", "serif"],
        mono:  ['"Courier New"', "Courier", "monospace"],
      },
      borderRadius: {
        screen: "0.6rem",
      },
      animation: {
        "crt-flicker":   "crt-flicker 8s ease-in-out infinite",
        "ticker":        "ticker-scroll 40s linear infinite",
        "chyron-in":     "chyron-in 0.4s ease-out both",
        "dial-spin":     "dial-spin 3s linear infinite",
        "static-shift":  "crt-static-shift 0.15s steps(1) infinite",
      },
      keyframes: {
        "crt-flicker": {
          "0%":   { opacity: "1" },
          "2%":   { opacity: "0.94" },
          "4%":   { opacity: "1" },
          "50%":  { opacity: "0.97" },
          "52%":  { opacity: "1" },
          "82%":  { opacity: "0.96" },
          "84%":  { opacity: "1" },
          "100%": { opacity: "1" },
        },
        "ticker-scroll": {
          "0%":   { transform: "translateX(100%)" },
          "100%": { transform: "translateX(-100%)" },
        },
        "chyron-in": {
          from: { transform: "translateY(100%)", opacity: "0" },
          to:   { transform: "translateY(0)",    opacity: "1" },
        },
        "dial-spin": {
          from: { transform: "rotate(0deg)" },
          to:   { transform: "rotate(360deg)" },
        },
        "crt-static-shift": {
          "0%":   { backgroundPosition: "0 0" },
          "25%":  { backgroundPosition: "-5% -5%" },
          "50%":  { backgroundPosition: "10% 5%" },
          "75%":  { backgroundPosition: "-3% 8%" },
          "100%": { backgroundPosition: "0 0" },
        },
      },
      boxShadow: {
        "phosphor-glow": "0 0 8px #a8ff78, 0 0 20px rgba(168,255,120,0.3)",
        "amber-glow":    "0 0 8px #ffb347, 0 0 20px rgba(255,179,71,0.3)",
        "screen":
          "inset 0 0 60px rgba(0,0,0,0.8), inset 0 0 20px rgba(80,255,80,0.04), 0 0 30px rgba(80,255,80,0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
