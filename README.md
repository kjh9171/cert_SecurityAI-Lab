# CERT SecurityAI Lab

KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼 — Next.js 14(App Router) + Prisma + PostgreSQL + NextAuth + Google Gemini.  
취약점 진단, Gap 분석, 운영명세서/위험분석, 보고서 생성을 지원합니다.

## Stack
- **Framework**: Next.js 14.2 (App Router), React 18, TypeScript, Tailwind CSS (`output: standalone`)
- **Auth**: NextAuth v4 (Credentials, JWT), 선택적 OAuth(Google/GitHub)
- **DB/ORM**: PostgreSQL 16 + Prisma v5
- **AI**: Google Gemini (`src/lib/ai.ts`)
- **Tests**: Jest 30 + jsdom (`@/ -> src/`)
- **Container**: Docker / Docker Compose (`app` + `db`)

## Docker Quick Start (권장)
```bash
cp .env.docker.example .env
# 최소 필수값 수정: NEXTAUTH_SECRET, NEXT_PUBLIC_SITE_URL, NEXTAUTH_URL
# (프로덕션에서는 SMTP, PAYPAL_*, GOOGLE_GENERATIVE_AI_API_KEY 등도 설정)

docker compose up -d --build
```

- **App**: http://localhost:3011 (기본, `APP_PORT`로 변경 가능 — 컨테이너 내부는 3001)
- **DB**: 기본적으로 호스트에 포트를 노출하지 않음 (컨테이너 간 `db:5432` 사용). 로컬 툴 접속이 필요하면 `docker-compose.yml`의 `db.ports` 주석 해제.

### Docker 동작 방식
- `db`: `postgres:16-alpine`, 영속 볼륨 `postgres_data`
- `app`: Next.js standalone. 시작 시 `docker/entrypoint.sh`가 DB 준비를 기다린 뒤 `prisma db push`를 재시도 적용
- 증빙자료 업로드: **인증된 다운로드 전용** private 저장소(`uploads_data` → `/app/uploads`, `UPLOAD_DIR` 기본 `/app/uploads/evidence`) — `/public` 아래에 저장하지 않음
- 헬스체크: `GET /api/health` (DB 연결 확인, 실패 시 503)

### 유용한 Docker 명령
```bash
docker compose ps
docker compose logs -f app
docker compose logs -f db

# 관리자/시드 (필요 시)
docker compose exec app npx tsx scripts/seed-admin.ts
docker compose exec app npx tsx scripts/seed-compliance.ts
docker compose exec app npx tsx scripts/seed-vuln-mappings.ts
docker compose exec app npx tsx scripts/seed-scripts.ts
docker compose exec app npx tsx scripts/seed-kisa-controls.ts
docker compose exec app npx tsx scripts/seed-feature-flags.ts

docker compose down          # 컨테이너 중지/삭제 (볼륨 유지)
docker compose down -v       # 볼륨 포함 삭제 (DB/업로드 데이터 삭제) ⚠️
```

## Local (Non-Docker) Development
```bash
cp .env.example .env   # DATABASE_URL, NEXTAUTH_* 등 설정
npm install
npx prisma db push
npx prisma generate

npm run dev            # http://localhost:3001
```

## Essential Commands
| Command | Notes |
|---|---|
| `npm run dev` | `next dev -p 3001` |
| `npm run build` | `prisma generate && next build` |
| `npm start` | `next start` (non-standalone) |
| `npm run lint` | `next lint` |
| `npm test` / `npm run test:watch` | Jest |
| `npx prisma db push` / `npx prisma generate` | 스키마 반영/클라이언트 생성 |
| `npm run seed:*` / `npx tsx scripts/seed-*.ts` | 시드 데이터 |

## Project Structure (key paths)
- `src/app/(app)/` — 인증 사용자 영역: `dashboard`, `assets`, `scan`, `reports`, `risk-assessment`, `gap`, `manual`, `training`, `checklist`, `diagnostics`, `unified-report`, `pricing`, `settings` 등
- `src/app/admin/` — 관리자 영역
- `src/app/api/` — REST API (진단/갭/보고서/관리자/교육/공지/문의/결제/웹훅/헬스체크 등)
- `src/app/auth/` — 로그인/회원가입/비밀번호/이메일 인증 페이지
- `src/lib/` — `auth.ts`, `prisma.ts`, `ai.ts`, `rate-limit.ts`, `permissions.ts`, `plan-guard.ts`, `pricing.ts`, `paypal.ts` 등
- `src/middleware.ts` — 인증/접근제어/플랜 가드/레이트리밋 (Next.js App Router 활성 미들웨어)
- `prisma/schema.prisma` — DB 스키마
- `docker-compose.yml`, `Dockerfile`, `docker/entrypoint.sh` — Docker 구성

## Access Control & Plan Gating (summary)
- **Public**: `/`, `/auth/*`, `/api/auth/*`, `/pricing*`, `/inquiry*`, `/contact*`, `/api/inquiries*`, `/api/contact*`, `/notices*`, `/api/notices*`, `/training*`, `/api/training*`, `/terms*`, `/privacy*`, `/api/webhooks/*`, `/api/health`
- **Auth required**: 그 외 경로 (미인증 시 `/auth/login`)
- **Email/Password gates**: 미인증 이메일 → `/auth/verify-email`, 비밀번호 변경 필요 → `/auth/update-password`
- **PRO-gated (middleware + API 가드 병행)**: `/gap`, `/manual`, `/risk-assessment`, `/scan/results`, `/reports` 및 관련 API
- **Admin**: `/admin/*` 및 `/api/admin/*`는 `role=ADMIN` (또는 `canInitiateIsmsReview` 등 정책에 따름)
- **Rate limits (best-effort, 인메모리)**: auth 10/15m, upload 20/1h, scan POST 10/1m, default 100/1m (다중 인스턴스/재시작 시 초기화됨)
- **Asset DELETE**: 정책상 403

## Key Flows
- **취약점 진단**: 스크립트 다운로드(`GET /api/scan/script`) → 결과 업로드 `POST /api/scan` → 분석/저장 → `/reports`, `/scan/results`
- **Gap/운영명세서/위험분석**: Pro 기능 (페이지·API 게이팅)
- **결제/플랜**: 정적 결제 링크 + 구독 요청/관리자 승인 흐름을 기본으로 함. `PAYPAL_CLIENT_ID/SECRET` 설정 시 관리자 승인 전 거래 ID를 PayPal API로 서버 검증. `/api/webhooks/paypal`은 서명 검증(fail-closed) 지원 — 자동 활성화를 사용하려면 결제 생성 시 `custom_id=userId:plan` 포함 필요
- **이메일 인증**: SMTP 설정 시 회원가입 후 인증 메일 발송(24h). SMTP 미설정 시 개발 편의를 위해 가입 즉시 인증 처리
- **온라인 보안교육**: DB 교육 콘텐츠 + `GET /api/training/channel-videos` (`YOUTUBE_API_KEY`/`GOOGLE_API_KEY` 필요)

## Environment Variables (핵심)
- `NEXT_PUBLIC_SITE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `DATABASE_URL`
- `UPLOAD_DIR` (증빙자료 private 저장 경로)
- `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY`/`GOOGLE_API_KEY`
- `PLAN_PRO_PRICE_USD`, `NEXT_PUBLIC_PAYPAL_*`, `PAYPAL_*`
- `SMTP_*`, `CLIENT_URL` (메일/인증 링크)
- 선택: `TELEGRAM_*`, `NVD_API_KEY`, `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET`
- 전체 예시: `.env.example`, `.env.docker.example`

## Launch Checklist (요약)
- [ ] `NEXTAUTH_SECRET` 강력한 값으로 교체, `NEXT_PUBLIC_SITE_URL`/`NEXTAUTH_URL`을 실제 도메인으로 설정
- [ ] 프로덕션 DB/백업 구성, `docker compose down -v` 사용 주의
- [ ] SMTP 설정(이메일 인증/비밀번호 재설정), `CLIENT_URL` 확인
- [ ] PayPal: 결제 URL/자격증명/웹훅 ID 설정 및 실제 결제 플로우 점검 (관리자 승인 전 서버 검증 권장)
- [ ] 필요 시 OAuth, AI, YouTube, Telegram, NVD 키 설정
- [ ] `/api/health` 모니터링 연결, 로그/에러 트래킹(Sentry 등) 도입 검토
- [ ] 레이트리밋/세션/캐시는 현재 인메모리 — 다중 인스턴스 운영 시 Redis 등 외부 스토어 도입 권장

## Operational Notes
- 기본 개발 포트: `3001` (`npm run dev`), Docker 기본 호스트 포트: `3011`
- Prisma: 스키마 변경 후 `db push` + `generate` (Docker 앱은 시작 시 `db push` 수행)
- 증빙자료: `POST /api/upload/evidence` → private 저장, `GET /api/uploads/evidence/[...path]`로 인증된 사용자만 열람
- SEO: `src/app/robots.ts`, `src/app/sitemap.ts`가 `NEXT_PUBLIC_SITE_URL` 기준으로 생성
- 관리자 초기화: `scripts/reset-login-admin-once.ts` (파괴적, `DATABASE_URL` 필요)

## Deployment
- **Docker Compose (권장)**: `.env` 구성 후 `docker compose up -d --build`
- **Vercel 등**: 가능하나 파일 업로드 영속성(증빙자료), 환경변수, DB 연결 방식 차이를 고려해야 함
- 빌드: `npm run build`
