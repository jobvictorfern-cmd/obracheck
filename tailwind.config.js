/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        concrete: {
          50: "#f5f5f7",
          100: "#e8e8ed",
          500: "#6e6e73",
          700: "#424245",
          900: "#1d1d1f"
        },
        safety: "#f59e0b",
        trust: "#0071e3"
      },
      boxShadow: {
        panel: "0 22px 70px rgba(0, 0, 0, 0.10)",
        soft: "0 10px 30px rgba(0, 0, 0, 0.06)"
      }
    }
  },
  plugins: []
};
