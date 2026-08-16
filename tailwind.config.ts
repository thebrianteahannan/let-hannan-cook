import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#F6F0E6",
        ink: "#2A241F",
        muted: "#6B6258",
        terracotta: "#C24B2A",
        olive: "#5A6B45",
        gold: "#C4A05A",
        card: "#FFFBF4",
        rule: "#E4D8C4",
        like: "#4E6B3C",
        pass: "#8A3B32",
      },
      fontFamily: {
        sans: ["var(--font-outfit)", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ["var(--font-fraunces)", "Palatino", "Georgia", "serif"],
      },
    },
  },
  plugins: [],
};

export default config;
