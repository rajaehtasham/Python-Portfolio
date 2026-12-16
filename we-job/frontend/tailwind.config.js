/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#EEF3FA",
          100: "#D9E4F2",
          600: "#1D3B6E",
          700: "#16305B",
          800: "#0F2547",
          900: "#0A1931",
        },
        brand: {
          50: "#EFF6FF",
          100: "#DBEAFE",
          500: "#3B82F6",
          600: "#2563EB",
          700: "#1D4ED8",
        },
        surface: {
          bg: "#F8FAFC",
          card: "#FFFFFF",
          border: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15, 37, 71, 0.06), 0 1px 2px rgba(15, 37, 71, 0.04)",
        "card-hover": "0 10px 25px -5px rgba(15, 37, 71, 0.08), 0 4px 10px -6px rgba(15, 37, 71, 0.05)",
      },
    },
  },
  plugins: [],
};
