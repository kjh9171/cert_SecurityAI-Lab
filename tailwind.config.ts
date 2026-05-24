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
        /* ── 배경 계층 ── */
        'bg-base': '#0A0E1A',
        'bg-surface': '#0F1629',
        'bg-elevated': '#161E35',
        'bg-hover': '#1E2A45',

        /* ── 브랜드 강조색 ── */
        'accent-cyan': '#00D4FF',
        'accent-cyan-2': '#00B8DC',
        'accent-blue': '#3B82F6',
        'accent-green': '#10B981',
        'accent-yellow': '#F59E0B',
        'accent-red': '#EF4444',
        'accent-purple': '#8B5CF6',

        /* ── 텍스트 계층 ── */
        'text-primary': '#F1F5F9',
        'text-secondary': '#94A3B8',
        'text-muted': '#475569',
        'text-accent': '#00D4FF',

        /* ── 보더 ── */
        'border-default': 'rgba(0, 212, 255, 0.12)',
        'border-focus': 'rgba(0, 212, 255, 0.50)',
        'border-hover': 'rgba(0, 212, 255, 0.30)',

        /* 레거시 호환성 유지 (점진적 마이그레이션을 위해) */
        'bg': '#050B16',
        'surface': '#08111F',
        'sidebar': '#060D1C',
        'card': '#0C1828',
        'cardH': '#12253F',
        'b': '#162435',
        'b1': '#1E3048',
        'acc': '#00D0FF',
        'crit': '#FF3D3D',
        'high': '#FF8500',
        'med': '#2C9EFF',
        'low': '#8A2BE2',
        'safe': '#1ED97A',
        't0': '#D4E6F8',
        't1': '#8AA2B8',
        't2': '#2A3F55',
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
        display: ['Rajdhani', 'system-ui', '-apple-system', 'sans-serif'],
        body: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
        /* Pretendard 제거 및 새로운 폰트 패밀리 적용 */
      },
      boxShadow: {
        /* 새 디자인 시스템 그림자 추가 */
        'soft': '0 2px 12px rgba(0, 0, 0, 0.5)',
        'medium': '0 4px 24px rgba(0, 0, 0, 0.6)',
        'card': '0 4px 24px rgba(0,0,0,0.4), 0 0 0 1px rgba(0, 212, 255, 0.12)',
        'glow': '0 0 20px rgba(0,212,255,0.15)',
        'glow-lg': '0 0 40px rgba(0,212,255,0.2)',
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
