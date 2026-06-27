/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B1F3A",
          50: "#EEF1F6",
          100: "#D7DEEA",
          400: "#3D5A80",
          600: "#16335C",
          700: "#0F2747",
          900: "#0B1F3A",
        },
        steel: {
          DEFAULT: "#1B4F72",
          light: "#2E6B96",
        },
        growth: {
          DEFAULT: "#16A06B",
          light: "#E6F7EF",
          dark: "#0D7A4E",
        },
        loss: {
          DEFAULT: "#D64545",
          light: "#FBEAEA",
        },
        gold: {
          DEFAULT: "#E8B339",
          light: "#FBF1D9",
          dark: "#C8941F",
        },
        canvas: "#F7F9FC",
        ink: "#0B1F3A",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,31,58,0.04), 0 4px 16px rgba(11,31,58,0.06)",
        cardHover: "0 2px 4px rgba(11,31,58,0.06), 0 12px 28px rgba(11,31,58,0.10)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
      keyframes: {
        tickIn: {
          "0%": { opacity: 0, transform: "translateY(4px)" },
          "100%": { opacity: 1, transform: "translateY(0)" },
        },
        underlineGrow: {
          "0%": { transform: "scaleX(0)" },
          "100%": { transform: "scaleX(1)" },
        },
      },
      animation: {
        tickIn: "tickIn 0.25s ease-out",
        underlineGrow: "underlineGrow 0.4s cubic-bezier(0.16,1,0.3,1)",
      },
    },
  },
  plugins: [],
};
