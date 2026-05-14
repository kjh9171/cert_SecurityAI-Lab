# CERTLAB AI Inc. - SecuAudit AI Platform

> 중소기업 보안 진단 플랫폼 - KISA 기술적 취약점 가이드 기반 자동화된 서버 진단, AI 기반 분석 보고서, ISMS-P/ISO 27001 컴플라이언스 매핑
>
> 📄 **[프로젝트 완료 보고서 →](docs/PROJECT_COMPLETION_REPORT.md)**

## 🚀 주요 기능

### 인증 시스템
- 회원가입 / 로그인 (NextAuth v5)
- 비밀번호 재설정
- 세션 관리 (JWT)

### 서버 진단
- 파일 업로드 (txt/log/sh, 최대 20MB)
- Unix/Linux/AIX/HP-UX/Solaris 파싱
- 취약점 자동 분류 (CRITICAL/HIGH/MEDIUM/LOW)
- ISMS-P / ISO 27001 매핑

### AI 분석
- OpenRouter LLM 연동 (무료 모델: nvidia/nemotron-nano-12b-v2-vl:free)
- 취약점 원인 분석 및 권고사항
- 한국어 해설

### 결제 시스템
- PayPal 결제 연동
- 계좌이체 (카카오뱅크) + 관리자 승인
- 플랜: FREE / STANDARD (₩99,000) / PREMIUM (문의)

### 관리자 콘솔
- 유저 관리
- 스크립트 관리
- 결제 승인
- 게시판 / 로그 모니터링

### 문서화
- PDF 보고서 생성 (@react-pdf/renderer)
- ISMS-P 문서 구조 (PREMIUM)

## 📂 프로젝트 구조

```
src/
├── app/                    # Next.js 14 App Router
│   ├── (auth)/            # 인증 페이지
│   ├── (dashboard)/       # 대시보드
│   ├── (admin)/admin/     # 관리자
│   ├── api/               # API Routes
│   ├── demo/              # 데모 페이지
│   ├── login/             # 로그인
│   ├── register/          # 회원가입
│   └── page.tsx           # 랜딩 페이지
├── components/            # UI 컴포넌트
├── lib/                   # 유틸리티
│   ├── auth.ts           # NextAuth 설정
│   ├── ai-analyzer.ts    # OpenRouter 클라이언트
│   └── prisma.ts         # Prisma 클라이언트
└── middleware.ts          # 인증 미들웨어
```

## 🛠️ 기술 스택

- **Framework**: Next.js 14.2.7 (App Router)
- **Database**: PostgreSQL (Neon)
- **ORM**: Prisma 5.20
- **Auth**: NextAuth v5 Beta
- **Styling**: Tailwind CSS
- **UI**: shadcn/ui + Lucide Icons
- **AI**: OpenRouter API (무료 모델)
- **Payments**: PayPal SDK
- **Email**: Resend
- **PDF**: @react-pdf/renderer
- **Testing**: Playwright

## 🚀 시작하기

### 1. 환경 변수 설정

```bash
cp .env .env.local
```

필수 환경 변수:
```env
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=your-secret
NEXTAUTH_URL=http://localhost:3000
OPENROUTER_API_KEY=sk-or-v1-...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 데이터베이스 설정

```bash
npm run db:generate   # Prisma 클라이언트 생성
npm run db:push       # 스키마 푸시
```

### 4. 개발 서버 실행

```bash
npm run dev
```

### 5. 빌드 & 프로덕션

```bash
npm run build
npm start
```

## 🧪 테스트

```bash
# E2E 테스트
npm run test:e2e
```

## 📊 현재 구현 상태

| 영역 | 완성도 | 상태 |
|------|--------|------|
| 인증 시스템 | 90% | ✅ 완료 |
| 진단 파일 업로드 | 100% | ✅ 완료 |
| AI 분석 (OpenRouter) | 100% | ✅ 완료 |
| PDF 보고서 생성 | 100% | ✅ 완료 |
| 관리자 콘솔 | 70% | 🔧 진행중 |
| 결제 시스템 | 50% | 🔧 진행중 |
| ISMS-P 문서화 | 30% | ⏳ 미완 |

### 완료된 작업 (v1.0.0)

- [x] 랜딩 페이지 + Pricing 3단 구조
- [x] 로그인 / 회원가입 UI
- [x] NextAuth v5 통합
- [x] 서버 진단 파싱 로직
- [x] OpenRouter LLM 연동 (무료 모델)
- [x] PDF 보고서 생성기
- [x] 관리자 대시보드 + 레이아웃
- [x] E2E 테스트 (Playwright 6/6 통과)
- [x] OWASP 보안 점검 완료
- [x] OG 태그 + 이미지 최적화

### TODO (v1.0.1)

- [ ] Chart.js 대시보드 차트
- [ ] 스켈레톤 UI 전체 적용
- [ ] 비밀번호 재설정 이메일 실제 발송
- [ ] Cron Job (로그 정리)
- [ ] PayPal 라이브 결제 테스트
- [ ] Lighthouse 90점+ 최적화
- [ ] 소셜 로그인 (Google OAuth)
- [ ] PayPal Subscription (정기 구독)

## 🌐 배포

Vercel 또는 Docker로 배포 가능:

```bash
# Vercel
vercel deploy

# Docker
docker build -t certlab-ai .
docker run -p 3000:3000 certlab-ai
```

## 📄 라이선스

© 2026 CERTLAB AI Inc. All rights reserved.

## 👤 제작자

**코서트(Kocert)** - AI 개발 부장

---

*중소기업 보안의 새로운 기준 - CERTLAB AI Inc.*