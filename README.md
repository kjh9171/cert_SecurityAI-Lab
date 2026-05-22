# CERT SecuAudit 2.0

> KISA 기반 AI 보안 자동 진단 플랫폼

중기업과 스타트업을 위한 ISMS-P 기반 AI 자동 보안 진단 서비스입니다. 다크 네이비와 시안 컬러를 기반으로 한 전문적인 보안 대시보드 UI를 제공합니다. 다크 네이비와 시안 컬러를 기반으로 한 전문적인 보안 대시보드 UI를 제공합니다.

## 기술 스택

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, NextAuth.js
- **Database**: PostgreSQL (Neon), Prisma ORM
- **AI**: Google Gemini API (취약점 스캔)
- **Payment**: PayPal NCP (Pro $69/mo, Enterprise $499/mo)

## 주요 기능

### 인증 및 회원 관리
- 이메일/비밀번호 기반 회원가입/로그인 (bcrypt 해싱)
- JWT 세션 관리 (NextAuth.js)
- 역할 기반 접근 제어 (USER / ADMIN)
- 구독 플랜 (FREE / PRO / ENTERPRISE)

### 보안 자가진단 체크리스트
- ISMS-P 기반 진단 항목
- 실시간 진행률 표시
- DB 저장 및 이전 답변 불러오기
- 카테고리별 분류 (망분리, 접근제어, 암호화, 백업, 보안정책)

### AI 취약점 스캔
- Google Gemini 기반 자동 취약점 분석
- IP/도메인 대상 스캔
- Critical/High/Medium/Low 심각도 분류
- 스캔 이력 관리

### 관리자 대시보드
- 전체 회원 목록 조회
- 사용자 플랜/권한 관리
- 가입자 통계

### 결제 연동
- PayPal NCP 직접 결제 링크
- Pro: https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN ($69/월)
- Enterprise: https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2 ($499/월)

## 시작하기

### 1. 환경 변수 설정

`.env` 파일을 프로젝트 루트에 생성하세요:

```env
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3001
GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-api-key
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 데이터베이스 동기화

```bash
npx prisma db push
```

### 4. 관리자 계정 생성

```bash
npm run seed:admin
```

기본 관리자 계정:
- 이메일: `admin@certsecuaudit.com`
- 비밀번호: `Admin1234!`

### 5. 개발 서버 실행

```bash
npm run dev
```

http://localhost:3001 에서 확인하세요.

## 프로젝트 구조

```
├── prisma/
│   └── schema.prisma          # DB 스키마 (User, Account, Session, ScanHistory, ChecklistAnswer)
├── scripts/
│   └── seed-admin.ts          # 관리자 계정 시드 스크립트
├── src/
│   ├── app/
│   │   ├── (app)/             # 인증된 사용자 전용 페이지
│   │   │   ├── admin/         # 관리자 대시보드
│   │   │   ├── checklist/     # 보안 자가진단
│   │   │   ├── dashboard/     # 메인 대시보드
│   │   │   ├── pricing/       # 요금제
│   │   │   └── scan/          # 취약점 스캔
│   │   ├── api/
│   │   │   ├── auth/          # NextAuth 로그인/회원가입
│   │   │   ├── checklist/     # 체크리스트 CRUD
│   │   │   └── scan/          # AI 스캔 API
│   │   ├── auth/
│   │   │   ├── login/         # 로그인 페이지
│   │   │   └── register/      # 회원가입 페이지
│   │   └── page.tsx           # 랜딩 페이지
│   ├── components/
│   │   ├── layout/            # AppLayout, Navbar
│   │   └── ui/                # Button, Card, Input, Badge, ProgressBar
│   ├── lib/
│   │   ├── auth.ts            # NextAuth 설정
│   │   └── prisma.ts          # Prisma 클라이언트 싱글톤
│   └── types/
│       └── next-auth.d.ts     # NextAuth 타입 확장
└── middleware.ts               # 인증 미들웨어
```

## 데이터베이스 스키마

- **User**: id, name, email, password, role, plan, createdAt, updatedAt
- **Account**: OAuth 연동 계정
- **Session**: JWT 세션
- **ScanHistory**: 스캔 대상, 상태, 점수, 취약점 수
- **ChecklistAnswer**: 사용자별 체크리스트 응답 (userId + question 유니크)

## 라이선스

MIT

## Vercel 배포 가이드

### 1. Vercel 프로젝트 연결

GitHub 저장소를 Vercel에 연결하거나 CLI를 사용합니다:

```bash
npm i -g vercel
vercel
```

### 2. 환경 변수 설정

Vercel 대시보드에서 다음 환경 변수를 설정하세요:

| 변수 | 설명 | 예시 |
|------|------|------|
| `DATABASE_URL` | PostgreSQL 연결 문자열 (Neon 권장) | `postgresql://...` |
| `NEXTAUTH_SECRET` | JWT 시크릿 키 | `openssl rand -base64 32` 결과 |
| `NEXTAUTH_URL` | 배포 URL | `https://your-app.vercel.app` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google Gemini API 키 | `AIza...` |
| `JWT_SECRET` | JWT 시크릿 (NEXTAUTH_SECRET과 동일 가능) | `your-secret` |
| `CLIENT_URL` | 프론트엔드 URL | `https://your-app.vercel.app` |

### 3. 데이터베이스 마이그레이션

Vercel 배포 후 초기 데이터베이스 설정:

```bash
# 로컬에서 실행 (DATABASE_URL을 Vercel Postgres URL로 설정)
npx prisma db push
npm run seed:admin  # 관리자 계정 생성
```

### 4. Vercel Postgres 연동 (선택)

Vercel 대시보드에서 Storage > Postgres를 생성하고 연결하면 `POSTGRES_URL` 환경 변수가 자동으로 설정됩니다. `DATABASE_URL`과 동일하게 사용하세요.

### 5. 빌드 설정

`vercel.json`에 이미 최적화된 설정이 포함되어 있습니다:
- 빌드 명령어: `prisma generate && next build`
- 리전: 서울 (icn1)

### 주의사항

- `.env` 파일은 git에 커밋하지 마세요
- 프로덕션에서는 `npx prisma db push` 대신 `npx prisma migrate deploy`를 권장합니다
