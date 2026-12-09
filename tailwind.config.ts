import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // flowtask reference palette
        pagePurple: "#8b7ab8",
        peach: "#ffd9c7",
        pinkSoft: "#f5d5e8",
        lavender: "#c9b8f0",
        rail: "#ffe7d8",
        coral: "#ff6b4a",
        coralDark: "#e8552f",
        coralSoft: "#ffe3dc",
        ink: "#1e1a1f",
        plum: "#2a2438",
        plumLight: "#3a3348",
        muted: "#7a7480",
        card: "#fff9f6",
        paper: "#f6f1ec",
        line: "#e9e2dc",
        pillGreenBg: "#e3f5e4",
        pillGreenText: "#1e7a34",
        pillRedBg: "#ffe3dc",
        pillRedText: "#c93a1e",
        pillGrayBg: "#efedea",
        pillGrayText: "#6b7280",
        pillPurpleBg: "#e9def9",
        pillPurpleText: "#6d4fc4",
        // legacy names kept so older classes still resolve
        navy: "#221e2e",
        navyDark: "#171221",
        navyLight: "#3a3348",
        accent: "#ff6b4a",
        accentDark: "#e8552f",
        cream: "#fff9f6",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Space Grotesk", "Inter", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SF Mono", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
