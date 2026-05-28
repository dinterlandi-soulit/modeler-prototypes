import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        paper: "hsl(var(--paper))",
        surface: "hsl(var(--surface))",
        ink: "hsl(var(--ink))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        line: "hsl(var(--line))",
        line2: "hsl(var(--line-strong))",
        accent: "hsl(var(--accent))",
        bronze: {
          DEFAULT: "hsl(var(--bronze))",
          soft: "hsl(var(--bronze-soft))",
        },
        silver: {
          DEFAULT: "hsl(var(--silver))",
          soft: "hsl(var(--silver-soft))",
        },
        gold: {
          DEFAULT: "hsl(var(--gold))",
          soft: "hsl(var(--gold-soft))",
        },
        danger: "hsl(var(--danger))",
        success: "hsl(var(--success))",
        code: {
          bg: "hsl(var(--code-bg))",
          fg: "hsl(var(--code-fg))",
          line: "hsl(var(--code-line))",
        },
      },
      fontFamily: {
        sans: [
          "'IBM Plex Sans'",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "'IBM Plex Mono'",
          "ui-monospace",
          "SFMono-Regular",
          "monospace",
        ],
        serif: ["'IBM Plex Serif'", "ui-serif", "serif"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.06em" }],
      },
      borderRadius: {
        sm: "3px",
        DEFAULT: "5px",
        md: "6px",
        lg: "8px",
      },
      letterSpacing: {
        tightest: "-0.02em",
        label: "0.08em",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 320ms cubic-bezier(0.2, 0.7, 0.2, 1) both",
      },
      backgroundImage: {
        "dot-grid":
          "radial-gradient(circle at 1px 1px, hsl(var(--line-strong)) 1px, transparent 0)",
      },
    },
  },
  plugins: [animate],
};

export default config;
