import type { Config } from "tailwindcss";
import typography from "@tailwindcss/typography";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          bg: "#050810",
          surface: "#0a0e1a",
          surface2: "#0f1424",
          border: "rgba(99, 102, 241, 0.12)",
          "border-subtle": "rgba(255,255,255,0.06)",
          text: "#F1F5F9",
          muted: "#94A3B8",
          accent: "#6366F1",       // indigo
          "accent-2": "#8B5CF6",   // violet
          cyan: "#22D3EE",
          "cyan-dim": "#0891B2",
          success: "#34D399",
          warning: "#FBBF24",
          danger: "#F87171",
          // Legacy aliases for backward compat
          link: "#22D3EE",
          neutral: "#CBD5E1",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Space Grotesk'", "Inter", "ui-sans-serif", "sans-serif"],
        mono: ["'JetBrains Mono'", "ui-monospace", "monospace"],
      },
      boxShadow: {
        panel: "0 1px 3px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.08)",
        card: "0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.1)",
        "card-hover": "0 8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.2), 0 0 60px rgba(99,102,241,0.08)",
        glow: "0 0 40px rgba(99,102,241,0.25)",
        "glow-cyan": "0 0 40px rgba(34,211,238,0.2)",
        "glow-sm": "0 0 20px rgba(99,102,241,0.15)",
        "inner-glow": "inset 0 1px 0 rgba(255,255,255,0.06)",
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)",
        "grid-fine": "linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)",
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic": "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
        "mesh-1": "radial-gradient(ellipse 80% 60% at 20% 0%, rgba(99,102,241,0.15), transparent), radial-gradient(ellipse 60% 50% at 80% 100%, rgba(34,211,238,0.08), transparent)",
        "mesh-2": "radial-gradient(ellipse 60% 80% at 80% 20%, rgba(139,92,246,0.12), transparent), radial-gradient(ellipse 80% 60% at 20% 80%, rgba(99,102,241,0.08), transparent)",
        "brand-gradient": "linear-gradient(135deg, #6366F1, #8B5CF6, #22D3EE)",
        "brand-gradient-soft": "linear-gradient(135deg, rgba(99,102,241,0.8), rgba(139,92,246,0.8))",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-down": {
          from: { opacity: "0", transform: "translateY(-10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 20px rgba(99,102,241,0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(99,102,241,0.6), 0 0 80px rgba(99,102,241,0.2)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        typing: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "slide-in-left": {
          from: { opacity: "0", transform: "translateX(-20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "spin-slow": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.5s ease both",
        "fade-in-up": "fade-in-up 0.6s ease both",
        "fade-in-down": "fade-in-down 0.3s ease both",
        float: "float 4s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
        typing: "typing 1s ease-in-out infinite",
        "slide-in-right": "slide-in-right 0.4s ease both",
        "slide-in-left": "slide-in-left 0.4s ease both",
        "scale-in": "scale-in 0.3s ease both",
        "spin-slow": "spin-slow 8s linear infinite",
      },
      transitionTimingFunction: {
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [typography],
};

export default config;
