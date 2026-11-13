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
        'bg-base': '#080B11',
        'bg-surface': '#0D1321',
        'bg-elevated': '#111827',
        'bg-hover': '#1E2A45',

        'accent-cyan': '#06B6D4',
        'accent-cyan-2': '#0891B2',
        'accent-blue': '#3B82F6',
        'accent-green': '#10B981',
        'accent-yellow': '#F59E0B',
        'accent-red': '#EF4444',
        'accent-rose': '#F43F5E',
        'accent-purple': '#8B5CF6',

        'text-primary': '#F1F5F9',
        'text-secondary': '#94A3B8',
        'text-muted': '#475569',
        'text-accent': '#06B6D4',

        'border-default': 'rgba(31, 41, 55, 0.8)',
        'border-focus': 'rgba(6, 182, 212, 0.50)',
        'border-hover': 'rgba(6, 182, 212, 0.30)',

        'bg': '#080B11',
        'surface': '#0D1321',
        'surface-hover': '#141D33',
        'surface-active': '#1B2745',
        'sidebar': '#0D1321',
        'card': '#111827',
        'cardH': '#1F2937',
        'b': '#1F2937',
        'b1': '#374151',
        'line': 'rgba(148, 163, 184, 0.12)',
        'line-strong': 'rgba(148, 163, 184, 0.22)',
        'acc': '#06B6D4',
        'crit': '#F43F5E',
        'high': '#F59E0B',
        'med': '#3B82F6',
        'low': '#6B7280',
        'safe': '#10B981',
        't0': '#F1F5F9',
        't1': '#94A3B8',
        't2': '#475569',
        brand: {
          primary: '#06B6D4',
          secondary: '#111827',
          accent: '#06B6D4',
          success: '#10B981',
          warning: '#F59E0B',
          danger: '#F43F5E',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-noto-sans-kr)', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['var(--font-inter)', 'var(--font-noto-sans-kr)', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        /* 새 디자인 시스템 그림자 추가 */
        'soft': '0 2px 12px rgba(0, 0, 0, 0.5)',
        'medium': '0 4px 24px rgba(0, 0, 0, 0.6)',
        'card': '0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px rgba(0, 212, 255, 0.12)',
        'glow': '0 0 20px rgba(0,212,255,0.15)',
        'glow-lg': '0 0 40px rgba(0,212,255,0.2)',
        'lift': '0 12px 28px rgba(0,0,0,0.45), 0 0 20px rgba(6,182,212,0.08)',
        'popover': '0 16px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(148,163,184,0.08)',
      },
      keyframes: {
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s infinite',
        'fade-in': 'fade-in 0.25s ease-out',
        'slide-up': 'slide-up 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-down': 'slide-down 0.2s ease-out',
        'scale-in': 'scale-in 0.18s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      borderRadius: {
        /* 새 디자인 시스템 반경 추가 */
        'xl': '0.75rem',
        '2xl': '1rem',
        'full': '9999px',
      },
      spacing: {
        /* 새 디자인 시스템 간격 추가 (기본 간격은 그대로 유지하고 추가) */
        '1': '0.25rem',
        '2': '0.5rem',
        '3': '0.75rem',
        '4': '1rem',
        '5': '1.25rem',
        '6': '1.5rem',
        '8': '2rem',
        '10': '2.5rem',
        '12': '3rem',
        '16': '4rem',
        '20': '5rem',
        '24': '6rem',
        '28': '7rem',
        '32': '8rem',
        '36': '9rem',
        '40': '10rem',
      },
    },
  },
  plugins: [],
};
export default config;
