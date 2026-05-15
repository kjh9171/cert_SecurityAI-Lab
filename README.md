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
- Google OAuth 지원

### 서버 보안 진단
- **8대 자산 유형** 지원: UNIX 서버, Windows 서버, PC/워크스테이션, 네트워크 장비, 보안장비, AWS/Azure/GCP 클라우드
- 파일 업로드 (txt/log/sh/csv/conf/json, 최대 20MB)
- OS별 전문 파서 (25+ 보안 체크)
- 취약점 자동 분류 (CRITICAL/HIGH/MEDIUM/LOW)
- ISMS-P / ISO 27001 컴플라이언스 매핑
- **제로데이 취약점 스캔** (CVE DB + IOC 패턴 탐지, PREMIUM 전용)

### AI 분석
- OpenRouter LLM 연동
- **개인정보 사전 필터링** (비밀번호, API 키, 프라이빗 키 자동 마스킹)
- 취약점 원인 분석 및 권고사항
- 한국어 해설

### 결제 시스템
- **PayPal 결제** (One-time payment)
- **계좌이체** (카카오뱅크) + 관리자 승인
- 플랜: FREE / STANDARD ($69/월) / PREMIUM ($499/월)

### 이용자 권한 관리
- **페이지별 읽기/쓰기 권한** 개별 설정
- 관리자 콘솔에서 사용자별 권한 관리
- 권한 없는 페이지 자동 숨김 및 접근 차단
- 기본 7개 페이지: 대시보드, 서버진단, 갭분석, 운영명세서, 인증문서, 고객센터, 빌링

### 고객센터
- 공지사항 / FAQ / Q&A / 후기 게시판
- **1:1 문의** (로그인 없이도 가능)
- Q&A 비공개 처리 (작성자 + 관리자만 열람)
- 관리자 답변 시스템
- 글 등록 시 **텔레그램 알림** 자동 발송

### 관리자 콘솔
- 유저 관리 (CRUD + 권한 관리)
- 통제항목 관리
- 스크립트 관리
- 결제 승인/거절/환불
- 게시판 관리 (답변/삭제/공개여부)
- 로그 모니터링

### 문서화
- PDF 보고서 생성 (@react-pdf/renderer, 한글 지원)
- ISMS-P 문서 구조 (PREMIUM)
- 종합 보고서 (Executive Summary, 취약점 상세, 권고사항, 컴플라이언스 점수)

### 개인정보 보호
- 개인정보 처리방침 페이지 (`/privacy-policy`)
- 쿠키 정책 페이지 (`/cookie-policy`)
- 이용약관 페이지 (`/terms-of-service`)
- 회원가입 동의 체크박스 필수화
- 개인정보 열람/정정/삭제 API (`POST /api/privacy/request`)
- LLM 분석 전 민감정보 자동 마스킹
- 시스템 로그 90일 자동 삭제 Cron Job

### 알림 시스템
- **텔레그램 알림**: 신규 회원, 진단 완료, 결제, 문의 등록, 비밀번호 초기화, 이상 활동
- 이메일 발송 (Resend)

---

## 📂 프로젝트 구조

```
audit2microsaas/
├── prisma/
│   └── schema.prisma              # 데이터베이스 스키마 (16개 모델, 8개 Enum)
│
├── src/
│   ├── app/                       # Next.js 14 App Router
│   │   ├── (admin)/               # 관리자 콘솔 (Route Group)
│   │   │   ├── layout.tsx         # 관리자 레이아웃 (사이드바 + 인증가드)
│   │   │   └── admin/
│   │   │       ├── page.tsx       # 관리자 대시보드
│   │   │       ├── users/page.tsx # 👤 사용자 관리 + 권한 관리
│   │   │       ├── controls/      # 통제항목 관리
│   │   │       ├── scripts/       # 스크립트 관리
│   │   │       ├── payments/      # 💳 결제 관리 (승인/거절/환불)
│   │   │       ├── boards/        # 📋 게시판 관리 (답변/삭제)
│   │   │       └── logs/          # 📊 로그 모니터링
│   │   │
│   │   ├── (dashboard)/           # 사용자 대시보드 (Route Group)
│   │   │   ├── layout.tsx         # 대시보드 레이아웃 (권한 기반 메뉴)
│   │   │   ├── dashboard/page.tsx # 메인 대시보드
│   │   │   ├── diagnose/page.tsx  # 🔍 서버 진단 (자산/OS 선택, 제로데이)
│   │   │   ├── gap-analysis/      # 갭 분석 보고서
│   │   │   ├── operation-statement/ # 운영명세서
│   │   │   ├── documents/         # 📄 인증 문서 (PDF 생성)
│   │   │   ├── compliance/        # 컴플라이언스
│   │   │   ├── boards/            # 📬 고객센터 (공지/FAQ/Q&A/후기)
│   │   │   └── billing/           # 💰 빌링 & 플랜 관리
│   │   │
│   │   ├── api/                   # API Routes (30+개)
│   │   │   ├── auth/              # 인증 API
│   │   │   │   ├── [...nextauth]/ # NextAuth 핸들러
│   │   │   │   ├── login/         # 커스텀 로그인
│   │   │   │   ├── register/      # 회원가입
│   │   │   │   ├── verify/        # 이메일 인증
│   │   │   │   ├── forgot-password/ # 비밀번호 재설정 요청
│   │   │   │   └── reset-password/  # 비밀번호 재설정 완료
│   │   │   ├── diagnose/          # 🔍 진단 API (파일 파싱 + 제로데이)
│   │   │   ├── ai/                # 🤖 AI 분석 API
│   │   │   ├── payment/           # 💳 결제 API
│   │   │   │   ├── precheck/      # 결제 사전검증 + PayPal 주문
│   │   │   │   └── ...
│   │   │   ├── payments/
│   │   │   │   ├── transfer/      # 계좌이체 신청
│   │   │   │   └── [id]/          # 결제 상태 관리
│   │   │   ├── paypal/
│   │   │   │   ├── return/        # PayPal 리턴 핸들러
│   │   │   │   ├── cancel/        # PayPal 취소 핸들러
│   │   │   │   └── webhook/       # PayPal 웹훅
│   │   │   ├── boards/            # 📋 게시판 API (공개/비공개 필터링)
│   │   │   ├── admin/
│   │   │   │   ├── boards/        # 관리자 게시판 CRUD + PATCH 답변
│   │   │   │   ├── payments/      # 관리자 결제 승인/거절
│   │   │   │   ├── users/         # 👤 사용자 목록 + 권한 CRUD
│   │   │   │   └── logs/          # 로그 API
│   │   │   ├── public/
│   │   │   │   └── inquiry/       # 📬 비로그인 1:1 문의 API
│   │   │   ├── me/
│   │   │   │   └── permissions/   # 본인 권한 조회 API
│   │   │   ├── documents/         # 문서 생성 API
│   │   │   ├── reports/           # 보고서 PDF API
│   │   │   ├── scripts/           # 진단 스크립트 생성 API
│   │   │   └── privacy/           # 개인정보 API
│   │   │
│   │   ├── page.tsx               # 🏠 랜딩 페이지 (Pricing + 1:1 문의)
│   │   ├── login/                 # 로그인
│   │   ├── register/              # 회원가입
│   │   ├── forgot-password/       # 비밀번호 재설정 요청
│   │   ├── reset-password/        # 비밀번호 재설정 완료
│   │   ├── demo/                  # 데모 페이지
│   │   ├── privacy-policy/        # 개인정보 처리방침
│   │   ├── cookie-policy/         # 쿠키 정책
│   │   ├── terms-of-service/      # 이용약관
│   │   ├── layout.tsx             # 루트 레이아웃
│   │   └── providers.tsx          # SessionProvider
│   │
│   ├── components/                # UI 컴포넌트
│   ├── lib/                       # 유틸리티/비즈니스 로직
│   │   ├── auth.ts                # NextAuth v5 설정
│   │   ├── prisma.ts              # Prisma 클라이언트
│   │   ├── permissions.ts         # 🔐 권한 관리 유틸리티
│   │   ├── paypal.ts              # PayPal 액세스 토큰
│   │   ├── telegram-notify.ts     # 📱 텔레그램 알림 (8개 함수)
│   │   ├── resend-email.ts        # 이메일 발송
│   │   ├── report-generator.ts    # 종합 보고서 생성
│   │   ├── pdf-generator.tsx      # PDF 보고서 생성기
│   │   ├── isms-mapping.ts        # ISMS-P 통제항목 매핑
│   │   ├── parser/                # 보안 진단 파서
│   │   │   ├── unix-parser.ts     # UNIX/Linux 25+ 체크
│   │   │   ├── windows-parser.ts  # Windows 보안 점검
│   │   │   ├── network-parser.ts  # 네트워크 장비
│   │   │   ├── security-parser.ts # 보안장비
│   │   │   ├── cloud-parser.ts    # 클라우드 (AWS/Azure/GCP)
│   │   │   └── zero-day-scanner.ts # 🔒 제로데이 탐지 (CVE + IOC)
│   │   └── cron/
│   │       └── cleanup-logs.ts    # 로그 자동 정리 (90일)
│   │
│   ├── types/                     # TypeScript 타입 정의
│   └── middleware.ts              # Next.js 미들웨어
│
├── .env                           # 환경 변수
├── next.config.mjs
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 🗄️ 데이터베이스 스키마

### 주요 모델 (16개)

| 모델 | 설명 |
|------|------|
| `User` | 사용자 (role, status, planType, loginCount) |
| `UserPermission` | 🔐 페이지별 권한 (canRead, canWrite) |
| `Account` | OAuth 계정 (NextAuth) |
| `Session` | 세션 (NextAuth) |
| `VerificationToken` | 이메일 인증 토큰 |
| `PasswordResetToken` | 비밀번호 재설정 토큰 |
| `AuditReport` | 보안 진단 보고서 (vulnCount, zeroDayVulns, results) |
| `FileUpload` | 업로드된 파일 (checksum, scanResult) |
| `Payment` | 💳 결제 기록 (PayPal/TRANSFER, status) |
| `Board` | 📋 게시판 (NOTICE/FAQ/QNA/REVIEW, reply, isPublic) |
| `Comment` | 게시판 답글 |
| `Document` | 생성된 문서 (JSON) |
| `GapReport` | 갭 분석 보고서 |
| `ControlCategory` / `ControlItem` / `UserControlStatus` | ISMS-P 통제항목 |
| `OperationStatement` / `OperationEvidence` | 운영명세서 + 증적 |
| `Script` / `ScriptVersion` / `ScriptError` | 진단 스크립트 |
| `ZeroDayConfig` | 제로데이 스캔 설정 |
| `SystemLog` / `AdminLog` | 시스템/관리자 로그 |
| `Policy` | 이용약관/개인정보처리방침 |

### Enum

| Enum | 값 |
|------|------|
| `Role` | USER, ADMIN, SUPER_ADMIN |
| `Status` | ACTIVE, INACTIVE, SUSPENDED, PENDING_VERIFICATION |
| `PlanType` | FREE, STANDARD, PREMIUM |
| `PaymentStatus` | PENDING, COMPLETED, FAILED, REFUNDED, REJECTED, CANCELLED |
| `AssetType` | SERVER_UNIX, SERVER_WINDOWS, WORKSTATION, NETWORK_DEVICE, SECURITY_DEVICE, CLOUD_AWS, CLOUD_AZURE, CLOUD_GCP |
| `OsType` | 20+ OS (RHEL, UBUNTU, WINDOWS_SERVER_*, CISCO_IOS, FORTIGATE, AWS_CLOUD, etc.) |

---

## 🛠️ 기술 스택

| 분야 | 기술 |
|------|------|
| **Framework** | Next.js 14.2.7 (App Router) |
| **Language** | TypeScript |
| **Database** | PostgreSQL (NeonDB) |
| **ORM** | Prisma 5.22 |
| **Auth** | NextAuth v5 Beta (JWT + Credentials + Google OAuth) |
| **Styling** | Tailwind CSS |
| **Icons** | Lucide React |
| **AI/LLM** | OpenRouter API |
| **Payments** | PayPal REST API + 카카오뱅크 계좌이체 |
| **Email** | Resend |
| **PDF** | @react-pdf/renderer (한글 지원) |
| **Charts** | Recharts |
| **Notifications** | Telegram Bot API |
| **Deployment** | Vercel |

---

## 🚀 시작하기

### 1. 저장소 클론

```bash
git clone https://github.com/kjh9171/audit2microsaas.git
cd audit2microsaas
```

### 2. 환경 변수 설정

```bash
cp .env .env.local
```

필수 환경 변수:
```env
# Database
DATABASE_URL=postgresql://...

# Auth
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3000

# AI
OPENROUTER_API_KEY=sk-or-v1-...

# PayPal
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_MODE=sandbox  # 또는 live

# Telegram
telegram_token=...
telegram_Id=...

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. 의존성 설치 & 실행

```bash
npm install
npm run dev
```

### 4. 데이터베이스 설정

```bash
npm run db:generate   # Prisma 클라이언트 생성
npm run db:push       # 스키마 푸시
```

---

## 🔐 권한 관리 시스템

### 개요
관리자가 각 사용자의 페이지별 접근 권한을 **읽기/쓰기** 단위로 개별 설정할 수 있습니다.

### 기본 페이지 키
| 페이지 키 | 설명 | 기본값 |
|-----------|------|--------|
| `dashboard` | 메인 대시보드 | 읽기/쓰기 |
| `diagnose` | 서버 진단 | 읽기/쓰기 |
| `gap-analysis` | 갭 분석 | 읽기/쓰기 |
| `operation-statement` | 운영명세서 | 읽기/쓰기 |
| `documents` | 인증 문서 | 읽기/쓰기 |
| `boards` | 고객센터 | 읽기/쓰기 |
| `billing` | 빌링 & 플랜 | 읽기/쓰기 |

### 관리 방법
1. 관리자 콘솔 → **유저 관리** (`/admin/users`) 접속
2. 사용자 행의 **권한 관리** 버튼 클릭
3. 페이지별 읽기(👁)/쓰기(✏️) 토글
4. 저장

### 동작 방식
- 권한이 없는 페이지는 대시보드 메뉴에서 **자동 숨김**
- 직접 URL로 접근 시 **차단 화면** 표시
- 신규 사용자는 기본값으로 **전체 허용** 생성

---

## 📱 텔레그램 알림

### 발송 트리거

| 알림 유형 | 트리거 |
|-----------|--------|
| 🆕 새 회원 가입 | 회원가입 완료 |
| 🔍 보안 진단 완료 | 진단 결과 생성 |
| 💳 결제 알림 | 결제 요청/승인/거절/환불 |
| 📬 새로운 문의사항 | Q&A 게시글 등록 |
| 📬 1:1 문의 (비회원) | 공개 문의 폼 제출 |
| 🔑 비밀번호 초기화 문의 | 비밀번호 재설정 요청 |
| 🚨 이상 활동 감지 |可疑한 로그 감지 |

---

## 💳 결제 플로우

### PayPal 결제
1. 랜딩페이지/빌링에서 플랜 선택
2. `/api/payment/precheck` → PayPal 주문 생성 + PENDING 결제 레코드
3. PayPal 결제 페이지로 리다이렉트
4. 결제 완료 → `/api/paypal/return` → 관리자 검토 대기
5. PayPal 웹훅 → 자동 상태 업데이트

### 계좌이체
1. 빌링에서 계좌이체 선택
2. `/api/payments/transfer` → PENDING 결제 레코드 생성
3. 은행 정보 표시 (카카오뱅크 3333-01-0731396)
4. 관리자 콘솔에서 입금 확인 후 **승인**
5. 승인 시 사용자 `planType` 자동 업데이트

---

## 📊 현재 구현 상태

| 영역 | 완성도 | 상태 |
|------|--------|------|
| 인증 시스템 | 100% | ✅ 완료 (Google OAuth 포함) |
| 진단 파일 업로드 | 100% | ✅ 완료 (8대 자산 유형) |
| AI 분석 (OpenRouter) | 100% | ✅ 완료 (민감정보 필터링) |
| 제로데이 스캔 | 100% | ✅ 완료 (PREMIUM 전용) |
| PDF 보고서 생성 | 100% | ✅ 완료 |
| 결제 시스템 | 95% | ✅ 완료 (PayPal + 계좌이체) |
| 권한 관리 | 100% | ✅ 완료 (페이지별 읽기/쓰기) |
| 고객센터 | 100% | ✅ 완료 (비로그인 문의 + 비공개 Q&A) |
| 관리자 콘솔 | 100% | ✅ 완료 |
| 개인정보 보호 | 100% | ✅ 완료 |
| 텔레그램 알림 | 100% | ✅ 완료 (8개 트리거) |

---

## 🧪 테스트

```bash
# E2E 테스트
npm run test:e2e
```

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
