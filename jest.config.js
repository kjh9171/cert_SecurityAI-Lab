/** @type {import('jest').Config} */ // 편집기용 타입 힌트
module.exports = { // Jest 설정
  testEnvironment: 'jsdom', // 기본 환경(서버 테스트는 파일 상단 주석으로 node 지정)
  setupFiles: ['<rootDir>/jest.polyfills.js'], // jsdom에 없는 TextEncoder 보충
  moduleNameMapper: { // 경로 해석 규칙
    '^@/(.*)$': '<rootDir>/src/$1', // 화면 코드의 별칭
    '^(\\.{1,2}/.*)\\.js$': '$1', // 서버 ESM의 '.js' 상대 import를 TypeScript 원본으로 연결
  }, // 규칙 끝
  transform: { // 변환 설정
    '^.+\\.[jt]sx?$': [ // JS·TS 파일
      'babel-jest', // Babel 변환기
      { presets: [['@babel/preset-env', { targets: { node: 'current' } }], ['@babel/preset-react', { runtime: 'automatic' }], '@babel/preset-typescript'] }, // 프리셋
    ], // 항목 끝
  }, // 변환 끝
  modulePathIgnorePatterns: ['<rootDir>/.next/'], // 이전 빌드 산출물 제외
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/node_modules/'], // 테스트 탐색 제외
}; // 설정 끝
