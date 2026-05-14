# CERTLAB AI Inc. - SecuAudit AI Platform

> 중소기업 보안 진단 플랫폼 - KISA 기술적 취약점 가이드 기반 자동화된 서버 진단, AI 기반 분석 보고서, ISMS-P/ISO 27001 컴플라이언스 매핑

> 📄 **[프로젝트 완료 보고서 →](docs/PROJECT_COMPLETION_REPORT.md)**
> 📄 **[개인정보 처리방침 →](src/app/privacy-policy/page.tsx)**

---

## 🚀 주요 기능

### 인증 시스템
- 회원가입 / 로그인 (NextAuth v5)
- 비밀번호 재설정 (이메일 인증 포함)
- 세션 관리 (JWT, 30일 만료)
- 이메일 인증 필수 (PENDING_VERIFICATION → ACTIVE)

### 서버 보안 진단
- 파일 업로드 (txt/log/sh, 최대 20MB)
- Unix/Linux/AIX/HP-UX/Solaris 파싱
- 취약점 자동 분류 (CRITICAL/HIGH/MEDIUM/LOW)
- ISMS-P / ISO 27001 매핑

### AI 분석
- OpenRouter LLM 연동 (무료 모델: nvidia/nemotron-nano-12b-v2-vl:free)
- **개인정보 사전 필터링** (비밀번호, API 키, 프라이빗 키 자동 마스킹)
- 취약점 원인 분석 및 권고사항
- 한국어 해설

### 결제 시스템
- PayPal 결제 연동
- 계좌이체 (카카오뱅크) + 관리자 승인
- 플랜: FREE / STANDARD (₩99,000) / PREMIUM (문의)

### 관리자 콘솔
- 유저 관리 (CRUD)
- 스크립트 관리
- 결제 승인
- 게시판 / 로그 모니터링

### 문서화
- PDF 보고서 생성 (@react-pdf/renderer)
- ISMS-P 문서 구조 (PREMIUM)

### 개인정보 보호
- 개인정보 처리방침 페이지 (`/privacy-policy`)
- 쿠키 정책 페이지 (`/cookie-policy`)
- 회원가입 동의 체크박스 필수화
- 개인정보 열람/정정/삭제 API (`POST /api/privacy/request`)
- LLM 분석 전 민감정보 자동 마스킹
- 시스템 로그 90일 자동 삭제 Cron Job

---

## 📂 프로젝트 구조

```
src/
├── app/                          # Next.js 14 App Router
│   ├── (auth)/                   # 인증 페이지
│   ├── (dashboard)/              # 사용자 대시보드
│   │   ├── page.tsx              # 메인 대시보드
│   │   ├── diagnose/page.tsx     # 서버 진단
│   │   ├── documents/page.tsx    # 인증 문서
│   │   ├── compliance/page.tsx   # 컴플라이언스
│   │   └── billing/page.tsx      # 결제/플랜 관리
│   ├── (admin)/                  # 관리자 콘솔
│   │   ├── admin/                # 관리자 페이지들
│   │   │   ├── page.tsx          # 관리자 대시보드
│   │   │   ├── users/page.tsx    # 유저 관리
│   │   │   ├── scripts/page.tsx  # 스크립트 관리
│   │   │   ├── payments/page.tsx # 결제 관리
│   │   │   ├── boards/page.tsx   # 게시판 관리
│   │   │   └── logs/page.tsx     # 로그 모니터링
│   │   └── layout.tsx            # 관리자 레이아웃
│   ├── api/                      # API Routes (24+개)
│   │   ├── auth/                 # 인증 API
│   │   ├── diagnose/             # 진단 API
│   │   ├── ai/                   # AI 분석 API
│   │   ├── payments/             # 결제 API
│   │   ├── documents/            # 문서 API
│   │   ├── reports/              # 보고서 API
│   │   ├── admin/                # 관리자 API
│   │   └── privacy/              # 개인정보 API (신규)
│   ├── login/                    # 로그인
│   ├── register/                 # 회원가입 (+ 동의 체크박스)
│   ├── forgot-password/          # 비밀번호 재설정 요청
│   ├── reset-password/           # 비밀번호 재설정 완료
│   ├── demo/                     # 데모 페이지
│   ├── paypal/                   # PayPal 결제 리다이렉트
│   ├── privacy-policy/           # 개인정보 처리방침 (신규)
│   ├── cookie-policy/            # 쿠키 정책 (신규)
│   ├── layout.tsx                # 루트 레이아웃
│   └── page.tsx                  # 랜딩 페이지
├── components/                   # UI 컴포넌트 (shadcn/ui)
├── lib/                          # 유틸리티/비즈니스 로직
│   ├── auth.ts                   # NextAuth 설정
│   ├── ai-analyzer.ts            # OpenRouter LLM + 민감정보 필터링
│   ├── prisma.ts                 # Prisma 클라이언트
│   ├── pdf-generator.tsx         # PDF 보고서 생성기
│   ├── resend-email.ts           # Resend 이메일 발송
│   ├── telegram-notify.ts        # Telegram 알림
│   ├── isms-mapping.ts           # ISMS-P 통제항목 매핑
│   ├── cron/
│   │   └── cleanup-logs.ts       # 로그 자동 정리 (90일)
│   └── parser/                   # 보안 진단 파서
│       ├── unix-parser.ts        # UNIX/Linux 25+ 체크
│       ├── windows-parser.ts     # Windows 보안 점검
│       ├── network-parser.ts     # 네트워크 장비
│       ├── security-parser.ts    # 보안장비
│       ├── cloud-parser.ts       # 클라우드
│       └── zero-day-scanner.ts   # 제로데이 탐지
└── middleware.ts                  # 인증 미들웨어 (JWT 검증)
```

---

## 🛠️ 기술 스택

| 분야 | 기술 |
|------|------|
| **Framework** | Next.js 14.2.7 (App Router) |
| **Database** | PostgreSQL (NeonDB) |
| **ORM** | Prisma 5.20 |
| **Auth** | NextAuth v5 Beta (JWT) |
| **Styling** | Tailwind CSS + shadcn/ui |
| **Icons** | Lucide React |
| **AI/LLM** | OpenRouter API (무료 모델) |
| **Payments** | PayPal SDK + 카카오뱅크 계좌이체 |
| **Email** | Resend |
| **PDF** | @react-pdf/renderer (한글 지원) |
| **Testing** | Playwright E2E |
| **Deployment** | Vercel |

---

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
CRON_SECRET=your-cron-secret
```

### 2. 의존성 설치 & 실행

```bash
npm install
npm run dev
```

### 3. 데이터베이스 설정

```bash
npm run db:generate   # Prisma 클라이언트 생성
npm run db:push       # 스키마 푸시
```

---

## 🧪 테스트

```bash
# E2E 테스트
npm run test:e2e
```

---

## 📊 현재 구현 상태

| 영역 | 완성도 | 상태 |
|------|--------|------|
| 인증 시스템 | 95% | ✅ 완료 (이메일 인증 + 동의 체크박스 + 개인정보 API) |
| 진단 파일 업로드 | 100% | ✅ 완료 |
| AI 분석 (OpenRouter) | 100% | ✅ 완료 (민감정보 필터링 추가) |
| PDF 보고서 생성 | 100% | ✅ 완료 |
| 관리자 콘솔 | 95% | ✅ 완료 (개인정보 요청 API 연동) |
| 결제 시스템 | 50% | 🔧 진행중 |
| ISMS-P 문서화 | 30% | ⏳ 미완 |
| 개인정보 보호 | 100% | ✅ 완료 (방침 + 쿠키 + 동의 + 권리 API + 필터링 + Cron) |

### 완료된 작업 (v1.2.2)

- [x] 랜딩 페이지 + Pricing 3단 구조
- [x] 로그인 / 회원가입 UI (동의 체크박스 포함)
- [x] NextAuth v5 통합 (이메일 인증)
- [x] 서버 진단 파싱 로직 (UNIX/Linux 25+ 체크)
- [x] OpenRouter LLM 연동 (민감정보 자동 필터링)
- [x] PDF 보고서 생성기 (한글 폰트 지원)
- [x] 관리자 대시보드 + 레이아웃
- [x] E2E 테스트 (Playwright 6/6 통과)
- [x] OWASP 보안 점검 완료
- [x] OG 태그 + 이미지 최적화
- [x] 개인정보 처리방침 페이지
- [x] 쿠키 정책 페이지
- [x] 개인정보 열람/정정/삭제 API
- [x] 시스템 로그 90일 자동 삭제 Cron Job
- [x] LLM 전용 민감정보 마스킹 필터

### TODO (v1.3)

- [ ] Chart.js 대시보드 차트
- [ ] 스켈레톤 UI 전체 적용
- [ ] PayPal 라이브 결제 테스트
- [ ] Lighthouse 90점+ 최적화
- [ ] 소셜 로그인 (Google OAuth)
- [ ] PayPal Subscription (정기 구독)

---

## 🌐 배포

Vercel 또는 Docker로 배포 가능:

```bash
# Vercel
vercel deploy

# Docker
docker build -t certlab-ai .
docker run -p 3000:3000 certlab-ai
```

---

## 📄 라이선스

© 2026 CERTLAB AI Inc. All rights reserved.

## 👤 제작자

**코서트(Kocert)** - AI 개발 부장

---

*중소기업 보안의 새로운 기준 - CERTLAB AI Inc.*