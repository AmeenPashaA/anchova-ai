/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#07111a",
          900: "#0b1a24",
          800: "#123041",
          700: "#1a4156",
          600: "#24556e",
        },
        foam: {
          50: "#f4fafb",
          100: "#e7f4f6",
          200: "#cfe8ec",
        },
        tide: {
          300: "#5ec8c4",
          400: "#2db5ae",
          500: "#0f948c",
          600: "#0c7a74",
          700: "#0a5f5b",
        },
        ember: {
          400: "#e8a25b",
          500: "#d9893a",
        },
      },
      fontFamily: {
        display: ['"Syne"', "sans-serif"],
        sans: ['"DM Sans"', "sans-serif"],
      },
      fontWeight: {
        700: "700",
        800: "800",
      },
      boxShadow: {
        soft: "0 20px 60px -30px rgba(7, 17, 26, 0.45)",
        glow: "0 0 0 1px rgba(15, 148, 140, 0.25), 0 18px 40px -24px rgba(15, 148, 140, 0.55)",
      },
      backgroundImage: {
        mesh: "radial-gradient(ellipse 80% 50% at 20% -10%, rgba(45, 181, 174, 0.28), transparent), radial-gradient(ellipse 60% 40% at 90% 10%, rgba(232, 162, 91, 0.18), transparent), radial-gradient(ellipse 50% 50% at 50% 100%, rgba(18, 48, 65, 0.08), transparent)",
        grid: "linear-gradient(to right, rgba(18,48,65,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(18,48,65,0.06) 1px, transparent 1px)",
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
