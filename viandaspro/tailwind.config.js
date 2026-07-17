/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        clay: {
          50: "#FBF3EC",
          100: "#F5E4D3",
          300: "#E8B78A",
          500: "#D97757",
          600: "#C15F3F",
          700: "#9C4A30",
        },
        basil: {
          500: "#5B7B4F",
          600: "#4A6540",
        },
        char: {
          900: "#2B2420",
        },
      },
      fontFamily: {
        display: ["'Fraunces'", "serif"],
        body: ["'Inter'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
