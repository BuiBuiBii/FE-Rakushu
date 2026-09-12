import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        primary: {
          DEFAULT: "#e11d48", // Rose Red
          hover: "#be123c",
        },
        brand: {
          green: "#5B8267",
          greenHover: "#4a6b54",
          orange: "#E8A33D",
          blue: "#2E90D9",
          blueHover: "#257bbb",
          teal: "#1DBBB4",
        },
        surface: {
          50: "#f8fafc",
          100: "#f1f5f9",
          800: "#1e293b",
          900: "#0f172a",
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        japanese: ["'Noto Sans JP'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
