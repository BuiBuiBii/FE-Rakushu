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
        // Vibrant Japanese Immersion Design System
        primary: {
          DEFAULT: "#2E90D9",
          50: "#f0f8ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc",
          400: "#38bdf8",
          500: "#2E90D9",
          600: "#0284c7",
          700: "#0369a1",
          800: "#075985",
          900: "#0c4a6e",
          hover: "#1d7bc0",
        },
        secondary: {
          DEFAULT: "#5B8267",
          50: "#f3f7f4",
          100: "#e2ede5",
          200: "#c7dccd",
          300: "#a3c4ad",
          400: "#7da78c",
          500: "#5B8267",
          600: "#476852",
          700: "#395342",
          800: "#2f4337",
          900: "#27372e",
        },
        tertiary: {
          DEFAULT: "#E8A33D",
          50: "#fdf8ee",
          100: "#faeed4",
          200: "#f5dbaa",
          300: "#efc275",
          400: "#E8A33D",
          500: "#db8b21",
          600: "#c06d17",
          700: "#994f15",
          800: "#7e3f17",
          900: "#683516",
        },
        neutral: {
          DEFAULT: "#2D3436",
          50: "#f8fafc",
          100: "#f1f5f9",
          200: "#e2e8f0",
          300: "#cbd5e1",
          400: "#94a3b8",
          500: "#64748b",
          600: "#475569",
          700: "#334155",
          800: "#1e293b",
          900: "#2D3436",
          dark: "#1e2426",
        },
        surface: {
          50: "#FFFFFF",
          100: "#F8FAFC",
          200: "#F1F5F9",
          300: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: ["var(--font-hanken)", "sans-serif"],
        japanese: ["'Noto Sans JP'", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
    },
  },
  plugins: [],
};
export default config;
