# CERT SecurityAI Lab

KISA 기반 AI 보안 자동 진단 플랫폼 (ISMS-P 대응) — Next.js 14(App Router) + Prisma/PostgreSQL(NeonDB) + NextAuth + Gemini.

## Stack
- **Framework**: Next.js 14.2 (App Router), React 18, TypeScript, Tailwind CSS
- **Auth**: NextAuth v4 (Credentials, JWT)
- **DB/ORM**: PostgreSQL (NeonDB) + Prisma v5 (`prisma db push` for dev)
- **AI**: Google Gemini via `src/lib/ai.ts`
- **Payments**: PayPal NCP 링크 기반(백엔드 결제 검증 없음)
- **Editor/Export**: TipTap v3, jsPDF + html2canvas (`src/lib/pdf-export.ts`)
- **Tests**: Jest 30 + jsdom (`next/jest`, `@/ -> src/`)
- **Deploy**: Vercel (Seoul `icn1`)

## Quick Start
```bash
cp .env.example .env   # DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, GOOGLE_GENERATIVE_AI_API_KEY 등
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
| `npm run build` | `prisma generate && next build` |
| `npm run lint` | `next lint` (build는 `next.config.mjs`의 `eslint.ignoreDuringBuilds: true`로 막히지 않음) |
| `npm test` / `npm run test:watch` | Jest |
| `npx prisma db push` / `npx prisma generate` | 스키마 반영/클라이언트 생성 (스키마 변경 후 generate 필수) |
| `npx tsx scripts/seed-*.ts` | 개별 시드 실행 |

## Project Structure (key paths)
- `src/app/(app)/` — 인증 사용자 영역(AppLayout). 주요 메뉴: `dashboard`, `assets`, `scan`, `reports`, `risk-assessment`, `gap`, `manual`, `training`, `checklist`, `diagnostics`, `unified-report`, `pricing`, `onboarding`, `settings`, `contact`, `inquiry` 등
- `src/app/admin/` — 관리자 영역(별도 `AdminLayout`, `(app)`와 분리)
- `src/app/api/` — REST API 라우트(진단/갭/보고서/관리자/교육/공지/문의 등)
- `src/app/auth/` — 로그인/회원가입/비밀번호/인증 페이지
- `src/components/` 및 `src/app/components/` — 공용/레이아웃/관리자/UI 컴포넌트
- `src/lib/` — `auth.ts`, `prisma.ts`, `ai.ts`, `rate-limit.ts`, `permissions.ts`, `plan-guard.ts` 등 핵심 로직
- `middleware.ts` — 인증/접근제어/플랜 가드/레이트리밋의 단일 소스
- `prisma/schema.prisma` — DB 스키마(다수 모델/enum/index/cascade)

## Access Control & Behavior (summary)
- **Public**: `/`, `/auth/*`, `/api/auth/*`, `/pricing*`, `/inquiry*`, `/contact*`, `/api/inquiries*`, `/api/contact*`, `/notices*`, `/api/notices*`, `/training*`, `/api/training*`, `/terms*`, `/privacy*`
- **Auth required**: 그 외 경로 (미인증 시 `/auth/login`)
- **Email verify gate**: `emailVerified === null`이면 `/auth/*`,`/api/auth/*` 외 접근 시 `/auth/verify-email`
- **Password reset gate**: `mustChangePassword === true`이면 `/auth/update-password`로 강제 이동
- **PRO-gated routes**: `/gap`, `/manual`, `/risk-assessment`, `/scan/results` (FREE 차단 → `/pricing-comparison`)
- **Admin**: `/admin/*`는 `role=ADMIN` 또는 `canInitiateIsmsReview` 필요 (`canAccessRoute`)
- **Rate limits (in-memory, API)**: auth 10/15m, upload 20/1h, scan POST 10/1m, default 100/1m
- **Asset DELETE**: 정책상 403 반환

## Key Flows
- **취약점 진단(Scan)**: `/scan` UI는 자산 선택 후 스크립트 다운로드(`GET /api/scan/script`) → 결과 파일 업로드 → `POST /api/scan`으로 분석/저장(ScanUpload/Vulnerability/ScanResult/Report 등) → 결과/이력 조회(`GET /api/scan`, `/scan/results`). `/api/diagnose` + `DiagnosticRun` 기반 비동기 경로도 코드상 존재.
- **AI 분석**: `src/lib/ai.ts`가 Gemini(또는 fallback)로 결과 파싱/분석.
- **보고서/위험/갭/운영명세서**: `/reports`, `/risk-assessment`, `/gap`, `/manual`, `/unified-report` 및 관련 API에서 데이터 생성·편집·PDF 내보내기(`src/lib/pdf-export.ts`)를 제공.
- **온라인 보안교육**: `/training`에서 DB 교육영상/진도/후기 조회·시청 + `GET /api/training/channel-videos`를 통해 YouTube 채널 `@certlab_SecuAI` 최신 영상 조회/시청(서버에 `YOUTUBE_API_KEY` 또는 `GOOGLE_API_KEY` 설정 시 자동 조회, 미설정 시 채널 링크 폴백).
- **관리자**: `/admin` 및 `/api/admin?tab=...` 중심의 통합 관리(회원/결제/자산/진단/보고서/공지/문의/교육영상 등).

## Plans / Pricing (reference)
- 정의: `src/lib/pricing.ts`, `src/lib/plan-guard.ts`, UI: `src/app/pricing-comparison/page.tsx`
- Free / Pro / Enterprise 구분 및 페이지 접근 제어 존재. Pro 결제는 PayPal NCP 링크 기반이며 업그레이드 반영은 관리자 처리 흐름을 포함할 수 있음(백엔드 자동 결제검증 없음).

## Operational Notes
- **Port**: 개발 서버 `3001` (`NEXTAUTH_URL` 일치 필요)
- **Admin route**: `/admin`은 `(app)` 밖의 별도 레이아웃
- **DB**: 스키마 변경 시 `db push` 후 `prisma generate`; Neon pooler 감지 로직은 `src/lib/prisma.ts`
- **계정 초기화 스크립트**: `scripts/reset-login-admin-once.ts` — `Session/Account/VerificationToken/User` 삭제 후 지정 관리자 계정 생성(`DATABASE_URL` 필요, 전체 사용자 삭제 주의)

## Deployment
```bash
npm run build
vercel --prod
```
- `vercel.json`: `prisma generate && next build`, region `icn1`
- 필수 환경변수는 `.env.example` 및 배포 환경 설정 참고

## References
- `middleware.ts`, `prisma/schema.prisma`, `src/lib/auth.ts`, `src/lib/ai.ts`, `src/lib/plan-guard.ts`, `src/lib/rate-limit.ts`
- 에이전트 작업 가이드: `AGENTS.md`
