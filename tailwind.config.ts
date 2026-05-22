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
        brand: {
          primary: '#06b6d4',
          secondary: '#1e293b',
          accent: '#818cf8',
          success: '#10b981',
          warning: '#f59e0b',
          danger: '#ef4444',
        },
        status: {
          critical: '#dc2626',
          high: '#f97316',
          medium: '#eab308',
          low: '#22c55e',
        },
        neutral: {
          bg: '#0b1220',
          textPrimary: '#f1f5f9',
          textSecondary: '#94a3b8',
        },
        surface: {
          DEFAULT: '#0f172a',
          elevated: '#1e293b',
          hover: '#334155',
          border: '#1e293b',
        }
      },
      fontFamily: {
        sans: ['Pretendard', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 12px rgba(0, 0, 0, 0.3)',
        'medium': '0 4px 24px rgba(0, 0, 0, 0.4)',
        'glow': '0 0 20px rgba(6, 182, 212, 0.15)',
      }
    },
  },
  plugins: [],
};
export default config;
