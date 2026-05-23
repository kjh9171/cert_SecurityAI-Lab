import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#050B16",
        surface: "#08111F",
        sidebar: "#060D1C",
        card: "#0C1828",
        cardH: "#12253F",
        b: "#162435",
        b1: "#1E3048",
        acc: "#00D0FF",
        crit: "#FF3D3D",
        high: "#FF8500",
        med: "#2C9EFF",
        low: "#8A2BE2",
        safe: "#1ED97A",
        t0: "#D4E6F8",
        t1: "#8AA2B8",
        t2: "#2A3F55",
        brand: {
          primary: '#00D0FF',
          secondary: '#0C1828',
          accent: '#00D0FF',
          success: '#1ED97A',
          warning: '#FF8500',
          danger: '#FF3D3D',
        },
      },
      fontFamily: {
        sans: ['Pretendard', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 12px rgba(0, 0, 0, 0.5)',
        'medium': '0 4px 24px rgba(0, 0, 0, 0.6)',
        'glow': '0 0 20px rgba(0, 208, 255, 0.15)',
      },
    },
  },
  plugins: [],
};
export default config;
