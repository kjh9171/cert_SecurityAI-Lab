import type { Config } from "tailwindcss";

const config: Config = {
  // src/ 디렉토리를 포함하도록 content 경로 설정
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#1E3A5F',  // 네이비 - 신뢰/보안 이미지
          accent: '#00B4D8',   // 시안 - 기술/혁신 이미지
        },
        status: {
          critical: '#DC2626', // 위험 레드
          high: '#F97316',     // 고위험 오렌지
          medium: '#EAB308',   // 중위험 옐로우
          low: '#22C55E',      // 저위험 그린
        },
        neutral: {
          bg: '#E8F4FD',          // 배경 라이트 블루
          textPrimary: '#1A1A2E', // 주요 텍스트
          textSecondary: '#6B7280', // 보조 텍스트
        }
      },
      fontFamily: {
        sans: ['Pretendard', 'sans-serif'], // 한국어 최적화 폰트
      }
    },
  },
  plugins: [],
};
export default config;
