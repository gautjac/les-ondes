/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Les Ondes — a warm vintage receiver. Dark walnut cabinet, amber dial glow.
        cabinet: {
          DEFAULT: "#16100c",
          deep: "#0e0a07",
          panel: "#211711",
          raised: "#2c1f16",
          edge: "#3a2a1d",
        },
        dial: {
          DEFAULT: "#f0a23a",
          glow: "#ffce6e",
          warm: "#e8852b",
          dim: "#8a6133",
          deep: "#5e4423",
        },
        ember: "#ff7a45",
        signal: "#74d39a",
        bone: "#f3e7d2",
        dust: "#b9a589",
        muted: "#7c6a55",
      },
      fontFamily: {
        dial: ['"Barlow Semi Condensed"', "Oswald", "sans-serif"],
        seg: ['"DotGothic16"', "monospace"],
        body: ['"Inter"', "system-ui", "sans-serif"],
        mono: ['"Space Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        cabinet: "0 24px 60px -20px rgba(0,0,0,0.8), inset 0 1px 0 0 rgba(255,200,130,0.06)",
        dial: "0 0 0 1px rgba(240,162,58,0.25), 0 0 24px -4px rgba(240,162,58,0.5)",
        knob: "inset 0 2px 4px rgba(255,255,255,0.12), inset 0 -3px 6px rgba(0,0,0,0.6), 0 3px 6px rgba(0,0,0,0.5)",
        inset: "inset 0 2px 8px rgba(0,0,0,0.6)",
      },
      keyframes: {
        riseIn: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        glowPulse: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        sweep: {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(220%)" },
        },
        spin: {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        riseIn: "riseIn 0.35s ease-out both",
        glowPulse: "glowPulse 1.6s ease-in-out infinite",
        sweep: "sweep 1.4s ease-in-out infinite",
        spin: "spin 0.9s linear infinite",
      },
    },
  },
  plugins: [],
};
