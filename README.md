# CERT SecurityAI Lab

KISA 기반 AI 보안 자동 진단 플랫폼 (ISMS-P 대응) — Next.js 14(App Router) + Prisma + PostgreSQL + NextAuth + Gemini.  
**풀 Docker 기반 구성(app + db)** 을 기본 실행 환경으로 지원합니다.

## Stack
- **Framework**: Next.js 14.2 (App Router), React 18, TypeScript, Tailwind CSS (`output: standalone`)
- **Auth**: NextAuth v4 (Credentials, JWT)
- **DB/ORM**: PostgreSQL 16 + Prisma v5 (`prisma db push` 기반 스키마 동기화)
- **AI**: Google Gemini via `src/lib/ai.ts`
- **Payments**: PayPal 링크/구독요청 기반(환경변수로 결제 URL/가격 설정, 백엔드 결제검증 없음)
- **Editor/Export**: TipTap v3, jsPDF + html2canvas (`src/lib/pdf-export.ts`)
- **Tests**: Jest 30 + jsdom (`next/jest`, `@/ -> src/`)
- **Container**: Docker / Docker Compose (`app` + `db` + 볼륨)

## Docker Quick Start (권장)
```bash
cp .env.docker.example .env
# 필수값 수정: NEXTAUTH_SECRET, DATABASE_URL(기본값 사용 가능), 결제/AI 키 등

docker compose up -d --build
# App: http://localhost:3001
# DB:  localhost:5432 (기본)
```

### Docker 동작 방식
- `db`: `postgres:16-alpine`, 데이터 영속 볼륨 `postgres_data`
- `app`: Next.js standalone 컨테이너, 시작 시 `prisma db push` 자동 실행(재시도 포함)
- 증빙 업로드 파일 영속화: `uploads_data` → `/app/public/uploads`
- 주요 환경변수: `.env.docker.example` 참고 (`PLAN_PRO_PRICE_USD`, `NEXT_PUBLIC_PAYPAL_*`, `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY` 등)

### 유용한 Docker 명령
```bash
docker compose ps
docker compose logs -f app
docker compose logs -f db
docker compose exec app npx tsx scripts/seed-admin.ts
docker compose exec app npx tsx scripts/seed-scripts.ts
docker compose down          # 컨테이너 중지/삭제 (볼륨 유지)
docker compose down -v       # 볼륨 포함 삭제 (DB/업로드 데이터 삭제)
```

## Local (Non-Docker) Development
```bash
cp .env.example .env   # 로컬/외부 PostgreSQL 또는 Docker DB 연결 문자열 설정
npm install
npx prisma db push
npx prisma generate

# optional seeds
npm run seed:admin
npm run seed:compliance
npm run seed:vuln-mappings
npm run seed:scripts
npm run seed:kisa-controls
npm run seed:feature-flags

npm run dev   # http://localhost:3001
```

## Essential Commands
| Command | Notes |
|---|---|
| `npm run dev` | `next dev -p 3001` |
| `npm run build` | `prisma generate && next build` (`output: standalone`) |
| `npm start` | `next start` (non-standalone 실행 시) |
| `npm run lint` | `next lint` (`eslint.ignoreDuringBuilds: true`) |
| `npm test` / `npm run test:watch` | Jest |
| `npx prisma db push` / `npx prisma generate` | 스키마 반영/클라이언트 생성 |
| `npx tsx scripts/seed-*.ts` | 개별 시드 실행 |

## Project Structure (key paths)
- `src/app/(app)/` — 인증 사용자 영역(AppLayout): `dashboard`, `assets`, `scan`, `reports`, `risk-assessment`, `gap`, `manual`, `training`, `checklist`, `diagnostics`, `unified-report`, `pricing`, `onboarding`, `settings`, `contact`, `inquiry` 등
- `src/app/admin/` — 관리자 영역(별도 레이아웃)
- `src/app/api/` — REST API 라우트(진단/갭/보고서/관리자/교육/공지/문의/결제요청 등)
- `src/app/auth/` — 로그인/회원가입/비밀번호/인증 페이지
- `src/components/`, `src/app/components/` — 공용/레이아웃/관리자/UI 컴포넌트
- `src/lib/` — `auth.ts`, `prisma.ts`, `ai.ts`, `rate-limit.ts`, `permissions.ts`, `plan-guard.ts`, `pricing.ts` 등 핵심 로직
- `middleware.ts` — 인증/접근제어/플랜 가드/레이트리밋
- `prisma/schema.prisma` — DB 스키마
- `docker-compose.yml`, `Dockerfile`, `docker/entrypoint.sh` — 풀 Docker 실행 구성

## Access Control & Plan Gating (summary)
- **Public**: `/`, `/auth/*`, `/api/auth/*`, `/pricing*`, `/inquiry*`, `/contact*`, `/api/inquiries*`, `/api/contact*`, `/notices*`, `/api/notices*`, `/training*`, `/api/training*`, `/terms*`, `/privacy*`
- **Auth required**: 그 외 경로 (미인증 시 `/auth/login`)
- **Email/Password gates**: 미인증 이메일 → `/auth/verify-email`, 비밀번호 변경 필요 → `/auth/update-password`
- **PRO-gated (middleware + API 가드 병행)**: `/gap`, `/manual`, `/risk-assessment`, `/scan/results`, `/reports` 등 유료 기능/관리 영역
- **Admin**: `/admin/*`는 `role=ADMIN` 또는 `canInitiateIsmsReview`
- **Rate limits (in-memory, API)**: auth 10/15m, upload 20/1h, scan POST 10/1m, default 100/1m
- **Asset DELETE**: 정책상 403

## Key Flows
- **취약점 진단(Scan)**: `/scan` → 스크립트 다운로드(`GET /api/scan/script`) → 결과 업로드 `POST /api/scan` → `ScanUpload`/`Vulnerability`/`ScanResult`/`Report` 저장 및 조회
- **플랜/결제**: `src/lib/pricing.ts` 기반 차등 한도·기능, `/api/payments/subscriptions` 업그레이드 요청/결제 URL 안내(환경변수 기반)
- **보고서/갭/운영명세서/위험분석**: 관련 페이지 및 API에서 생성·편집·관리, PDF 내보내기(`src/lib/pdf-export.ts`)
- **온라인 보안교육**: DB 교육 콘텐츠 + `GET /api/training/channel-videos` (`YOUTUBE_API_KEY`/`GOOGLE_API_KEY` 설정 시 `@certlab_SecuAI` 채널 영상 조회)
- **관리자**: `/admin`, `/api/admin?tab=...` 중심 운영/모니터링/콘텐츠·사용자 관리

## Environment Variables (핵심)
- `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`
- `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY`/`GOOGLE_API_KEY`
- `PLAN_PRO_PRICE_USD`, `NEXT_PUBLIC_PAYPAL_PRO_PAYMENT_URL`, `NEXT_PUBLIC_PAYPAL_ENTERPRISE_PAYMENT_URL` 등 결제/플랜 설정
- `SMTP_*` (메일 기능 사용 시)
- 전체 예시: `.env.example`, `.env.docker.example`

## Operational Notes
- 기본 포트: `3001`
- Prisma: 스키마 변경 후 `db push` + `generate` (Docker 앱은 시작 시 `db push` 수행)
- 증빙 업로드: `src/app/api/upload/evidence`가 `public/uploads/evidence`에 저장 → Docker에서는 볼륨 마운트 필요
- 관리자 초기화 스크립트: `scripts/reset-login-admin-once.ts` (파괴적, `DATABASE_URL` 필요)

## Deployment
- **Docker Compose (권장)**: 서버에서 `.env` 구성 후 `docker compose up -d --build`
- **Vercel 등 외부 배포**: 가능하나 파일시스템 영속성/DB 연결 방식 차이를 고려해야 함 (`vercel.json` 유지)
- 빌드: `npm run build` (`prisma generate && next build`)
