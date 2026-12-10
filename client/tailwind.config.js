/** @type {import('tailwindcss').Config} */
/** Brand hex lives in src/brand/tokens.ts → CSS vars via <BrandTokens /> */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "var(--dm-ink-950)",
          900: "var(--dm-ink-900)",
          800: "var(--dm-ink-800)",
          700: "var(--dm-ink-700)",
          600: "var(--dm-ink-600)",
        },
        foam: {
          50: "var(--dm-foam-50)",
          100: "var(--dm-foam-100)",
          200: "var(--dm-foam-200)",
          300: "var(--dm-foam-300)",
        },
        tide: {
          300: "var(--dm-tide-300)",
          400: "var(--dm-tide-400)",
          500: "var(--dm-tide-500)",
          600: "var(--dm-tide-600)",
          700: "var(--dm-tide-700)",
        },
        ember: {
          300: "var(--dm-ember-300)",
          400: "var(--dm-ember-400)",
          500: "var(--dm-ember-500)",
          600: "var(--dm-ember-600)",
        },
        danger: {
          DEFAULT: "var(--dm-danger)",
          soft: "var(--dm-danger-soft)",
        },
        success: {
          DEFAULT: "var(--dm-success)",
          soft: "var(--dm-success-soft)",
        },
        warning: {
          DEFAULT: "var(--dm-warning)",
          soft: "var(--dm-warning-soft)",
        },
      },
      fontFamily: {
        display: ["var(--dm-font-display)"],
        sans: ["var(--dm-font-sans)"],
      },
      fontWeight: {
        700: "700",
        800: "800",
      },
      boxShadow: {
        soft: "var(--dm-shadow-soft)",
        glow: "var(--dm-shadow-glow)",
      },
      borderRadius: {
        brand: "var(--dm-radius-xl)",
      },
      backgroundImage: {
        mesh: "radial-gradient(ellipse 80% 50% at 20% -10%, color-mix(in srgb, var(--dm-tide-400) 28%, transparent), transparent), radial-gradient(ellipse 60% 40% at 90% 10%, color-mix(in srgb, var(--dm-ember-400) 18%, transparent), transparent), radial-gradient(ellipse 50% 50% at 50% 100%, color-mix(in srgb, var(--dm-ink-800) 8%, transparent), transparent)",
        grid: "linear-gradient(to right, color-mix(in srgb, var(--dm-ink-800) 6%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in srgb, var(--dm-ink-800) 6%, transparent) 1px, transparent 1px)",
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
