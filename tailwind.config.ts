import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "#e5e9ef",
        primary: { DEFAULT: "#164f86", foreground: "#ffffff", 50: "#eff6fb", 100: "#dbeaf5", 600: "#164f86", 700: "#113e6a" },
        accent: { DEFAULT: "#e6a928", foreground: "#1c2733" },
        ink: "#17212b",
        muted: "#64748b",
        canvas: "#f4f6f8"
      },
      borderRadius: { xl: "14px", "2xl": "18px" },
      boxShadow: { card: "0 1px 2px rgba(15,23,42,.04), 0 8px 24px rgba(15,23,42,.04)" }
    }
  },
  plugins: []
} satisfies Config;
