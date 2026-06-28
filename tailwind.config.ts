import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}",
    "./src/lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      colors: {
        // Base canvas + surfaces
        canvas: "var(--canvas)",
        surface: {
          DEFAULT: "var(--surface)",
          raised: "var(--surface-raised)",
          inset: "var(--surface-inset)",
        },
        border: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        foreground: {
          DEFAULT: "var(--foreground)",
          muted: "var(--foreground-muted)",
          subtle: "var(--foreground-subtle)",
        },
        // Brand accent
        brand: {
          DEFAULT: "#7c83ff",
          soft: "#a5abff",
          deep: "#5b62e0",
          glow: "rgba(124, 131, 255, 0.18)",
        },
        // Semantic readiness states
        ready: {
          DEFAULT: "#34d399",
          soft: "#6ee7b7",
          deep: "#059669",
          surface: "rgba(52, 211, 153, 0.12)",
        },
        caution: {
          DEFAULT: "#fbbf24",
          soft: "#fcd34d",
          deep: "#d97706",
          surface: "rgba(251, 191, 36, 0.12)",
        },
        critical: {
          DEFAULT: "#fb7185",
          soft: "#fda4af",
          deep: "#e11d48",
          surface: "rgba(251, 113, 133, 0.12)",
        },
        info: {
          DEFAULT: "#38bdf8",
          soft: "#7dd3fc",
          deep: "#0284c7",
          surface: "rgba(56, 189, 248, 0.12)",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        glass: "0 1px 0 0 rgba(255,255,255,0.04) inset, 0 18px 40px -24px rgba(0,0,0,0.7)",
        "glow-brand": "0 0 0 1px rgba(124,131,255,0.25), 0 12px 40px -12px rgba(124,131,255,0.35)",
        card: "0 1px 2px 0 rgba(0,0,0,0.3), 0 12px 32px -20px rgba(0,0,0,0.8)",
      },
      backgroundImage: {
        "grid-faint":
          "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
        "radial-glow":
          "radial-gradient(60% 60% at 50% 0%, rgba(124,131,255,0.16) 0%, rgba(124,131,255,0) 70%)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        shimmer: {
          "100%": { transform: "translateX(100%)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.4s ease-out both",
        "scale-in": "scale-in 0.25s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
