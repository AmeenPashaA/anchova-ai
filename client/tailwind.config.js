/** @type {import('tailwindcss').Config} */
/** Brand hex lives in src/brand/tokens.ts → CSS vars via <BrandTokens /> */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "var(--av-ink-950)",
          900: "var(--av-ink-900)",
          800: "var(--av-ink-800)",
          700: "var(--av-ink-700)",
          600: "var(--av-ink-600)",
        },
        foam: {
          50: "var(--av-foam-50)",
          100: "var(--av-foam-100)",
          200: "var(--av-foam-200)",
          300: "var(--av-foam-300)",
        },
        tide: {
          300: "var(--av-tide-300)",
          400: "var(--av-tide-400)",
          500: "var(--av-tide-500)",
          600: "var(--av-tide-600)",
          700: "var(--av-tide-700)",
        },
        ember: {
          300: "var(--av-ember-300)",
          400: "var(--av-ember-400)",
          500: "var(--av-ember-500)",
          600: "var(--av-ember-600)",
        },
        danger: {
          DEFAULT: "var(--av-danger)",
          soft: "var(--av-danger-soft)",
        },
        success: {
          DEFAULT: "var(--av-success)",
          soft: "var(--av-success-soft)",
        },
        warning: {
          DEFAULT: "var(--av-warning)",
          soft: "var(--av-warning-soft)",
        },
      },
      fontFamily: {
        display: ["var(--av-font-display)"],
        sans: ["var(--av-font-sans)"],
      },
      fontWeight: {
        700: "700",
        800: "800",
      },
      boxShadow: {
        soft: "var(--av-shadow-soft)",
        glow: "var(--av-shadow-glow)",
      },
      borderRadius: {
        brand: "var(--av-radius-xl)",
      },
      backgroundImage: {
        mesh: "radial-gradient(ellipse 80% 50% at 20% -10%, color-mix(in srgb, var(--av-tide-400) 28%, transparent), transparent), radial-gradient(ellipse 60% 40% at 90% 10%, color-mix(in srgb, var(--av-ember-400) 18%, transparent), transparent), radial-gradient(ellipse 50% 50% at 50% 100%, color-mix(in srgb, var(--av-ink-800) 8%, transparent), transparent)",
        grid: "linear-gradient(to right, color-mix(in srgb, var(--av-ink-800) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--av-ink-800) 6%, transparent) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "48px 48px",
      },
      keyframes: {
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-10px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        float: "float 6s ease-in-out infinite",
        shimmer: "shimmer 2.4s linear infinite",
      },
    },
  },
  plugins: [],
};
