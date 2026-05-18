# Audit2MicroSaaS - 코드베이스 개요

## 📁 프로젝트 구조

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API 라우트 (백엔드)
│   │   ├── auth/          # 인증 API
│   │   │   ├── login/route.ts      # 로그인
│   │   │   └── register/route.ts   # 회원가입
│   │   ├── payment/       # 결제 API
│   │   │   └── route.ts            # PayPal 연동
│   │   └── reports/       # 진단 보고서 API
│   │       └── route.ts            # 파일 제출 및 분석
│   └── (페이지들)         # 프론트엔드 라우팅
├── components/ui/         # UI 컴포넌트
├── hooks/                 # 커스텀 React 훅
├── lib/                   # 유틸리티 라이브러리
│   ├── ai-analyzer.ts     # AI 분석 엔진 (핵심)
│   ├── resend-email.ts    # 이메일 발송 서비스
│   └── prisma.ts          # 데이터베이스 클라이언트
└── types/                 # TypeScript 타입 정의

prisma/schema.prisma       # 데이터 모델 스키마
```

## 🔧 핵심 기능 구현 파일

### 1. AI 분석 엔진 (`src/lib/ai-analyzer.ts`)
- openrouter/free models 을 활용한 코드 보안 취약점 분석
- CWE/OWASP Top 10 기준 평가
- 위험도 레벨링 (CRITICAL/HIGH/MEDIUM/LOW)
- 점수 체계: A~F 등급 + 수치 스코어

### 2. 인증 시스템 (`src/app/api/auth/*`)
- Email/Password 기반 로그인/회원가입
- bcrypt 비밀번호 해싱
- JWT 세션 관리 (next-auth v5)
- 이메일 검증 토큰 발행

### 3. 결제 시스템 (`src/app/api/payment/route.ts`)
- PayPal REST API 연동
- 자동환불 정책 준수
- KRW/USD 지원
- 플랜별 요금 관리

### 4. 보고서 제출 API (`src/app/api/reports/route.ts`)
- 파일 업로드 및 유효성 검증
- SHA256 체크섬 기반 중복 분석 방지
- MIME 타입별 허용 필터링
- 비동기 분석 처리

## 🚀 설정 가이드

1. **의존성 설치**
```bash
npm install
```

2. **환경 변수 설정**
```bash
cp .env.example .env.local
# .env.local 파일에 실제 값 입력
```

3. **데이터베이스 초기화**
```bash
npm run db:push      # 스키마 적용
npm run db:studio    # 데이터베이스 관리 UI
```

4. **개발 서버 실행**
```bash
npm run dev
# http://localhost:3000 에서 접근
```

## 🔐 보안 고려사항

- 비밀번호는 bcrypt로 해싱 (salt rounds: 12)
- 파일 업로드 시 MIME 타입 및 크기 검증
- AI API 키는 서버 사이드에서만 노출
- CORS 설정으로 외부 접근 제한
- SQL 인젝션 방지 (Prisma ORM 사용)
