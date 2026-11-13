# CERT SecurityAI Lab — Agent Guidelines

Compact, repo-specific facts for working safely in this codebase.

## Stack & Runtime
- Next.js 14.2 App Router, React 18, TypeScript, Tailwind CSS (`next.config.mjs`: `output: 'standalone'`, security headers, `poweredByHeader: false`). Dev server: `npm run dev` → **port 3001**. Docker Compose 기본 호스트 포트: **3011** (`APP_PORT`, 컨테이너 내부 3001).
- **Full Docker architecture supported**: `docker-compose.yml` (`app` + `postgres:16`), `Dockerfile`, `docker/entrypoint.sh` (wait/retry + `prisma db push` on start), volumes for DB (`postgres_data`) and private uploads (`uploads_data` → `/app/uploads`).
- Auth: NextAuth v4 Credentials + JWT (`src/lib/auth.ts`, `src/types/next-auth.d.ts`). SMTP 설정 시 이메일 인증 토큰 발송/검증 흐름 활성화.
- DB: PostgreSQL + Prisma v5 (`prisma/schema.prisma`). Prisma singleton: `src/lib/prisma.ts`.
- AI: Gemini via `src/lib/ai.ts`. Payments/pricing: `src/lib/pricing.ts` + `/api/payments/subscriptions` (정적 결제 링크 + 관리자 승인 기본, PayPal 자격증명 설정 시 승인 전 거래 검증/웹훅 서명 검증 지원). Tests: Jest 30 + jsdom (`@/ -> src/`).
- SEO/Launch: `NEXT_PUBLIC_SITE_URL` 기반 metadata, `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/{not-found,error,global-error}.tsx`, 공개 헬스체크 `GET /api/health`.

## Commands (verified)
- Docker: `cp .env.docker.example .env` → `docker compose up -d --build` | logs `docker compose logs -f app` | exec seeds `docker compose exec app npx tsx scripts/seed-*.ts`
- Local: `npm run dev` | `npm run build` (`prisma generate && next build`) | `npm run lint` | `npm test` | `npm run test:watch`
- Prisma: `npx prisma db push` then `npx prisma generate` after schema changes (Docker app runs `db push` at startup).
- Seeds: `npm run seed:admin|seed:compliance|seed:vuln-mappings|seed:scripts|seed:kisa-controls|seed:feature-flags` or `npx tsx scripts/seed-*.ts`
- One-off admin reset/create: `scripts/reset-login-admin-once.ts` (destructive; requires `DATABASE_URL`).

## Structure & Boundaries
- `src/app/(app)/...` authenticated app pages under `AppLayout`: `dashboard`, `assets`, `scan`, `reports`, `risk-assessment`, `gap`, `manual`, `training`, `checklist`, `diagnostics`, `unified-report`, `pricing`, `onboarding`, `settings`, `contact`, `inquiry`, etc.
- `src/app/admin/...` separate admin area (`src/components/admin/AdminLayout.tsx`, `AdminSidebar.tsx`).
- `src/app/api/...` REST handlers (admin unified `GET /api/admin?tab=...` plus resource routes).
- `src/app/auth/...` public auth pages. UI primitives in `src/app/components/ui/*`, `src/app/(app)/ui/*`, `src/components/ui/*`.

## Auth / Access / Rate Limits / Plan Gates (source of truth: `src/middleware.ts`, `src/lib/plan-guard.ts`)
- Public: `/`, `/auth/*`, `/api/auth/*`, `/pricing*`, `/inquiry*`, `/contact*`, `/api/inquiries*`, `/api/contact*`, `/terms*`, `/privacy*`, `/notices*`, `/api/notices*`, `/training*`, `/api/training*`, `/api/webhooks/*`, `/api/health`.
- Auth required otherwise; `emailVerified === null` → `/auth/verify-email`; `mustChangePassword === true` → `/auth/update-password`.
- PRO-gated routes include `/gap`, `/manual`, `/risk-assessment`, `/scan/results`, `/reports` (middleware redirect for FREE; APIs also enforce plan/limits where applicable).
- `/admin/*`: `role=ADMIN` or `canInitiateIsmsReview`.
- API rate limits (best-effort): auth 10/15m, upload 20/1h, scan POST 10/1m, default 100/1m. `REDIS_URL` 설정 시 Node runtime에서 Redis 분산 카운터 사용, Edge/미설정/실패 시 in-memory fallback (`src/lib/rate-limit.ts`, `src/lib/redis.ts`). `DELETE /api/assets` 정책상 403.

## Domain / Implementation Notes
- **Pricing/limits**: `src/lib/pricing.ts` (tiers, env-driven USD price/payment URLs), `src/lib/plan-guard.ts` (feature/page checks, asset count + monthly scan count limits). Update UI/API guards together.
- **Scan**: primary persisted flow `POST /api/scan` (multipart) creating `ScanUpload`/`ScanResult`/`Vulnerability`/`Report`; script metadata `GET /api/scan/script`; history/summary/results via `/api/scan*` and `/scan/results`. Legacy/alternate flows (`/api/scan/upload`, `/api/diagnose`, diagnostics subsystem) exist—avoid mixing IDs.
- **Reports/Gap/Manual/Risk**: monetized features with API-level gating in key routes (reports/share/list, manual/version/finalize/review, gap, remediation, etc.); PDF/export via `src/lib/pdf-export.ts`.
- **Training**: DB videos/progress/reviews + live channel feed `GET /api/training/channel-videos` for `@certlab_SecuAI` (`YOUTUBE_API_KEY` or `GOOGLE_API_KEY`, graceful fallback).
- **Uploads/storage**: evidence files are stored in private storage (`UPLOAD_DIR`, default `uploads/evidence`) via `POST /api/upload/evidence` and served only to authorized users via `GET /api/uploads/evidence/[...path]`. Docker mounts/persists this path (`uploads_data` → `/app/uploads`). Notice uploads may use Vercel Blob when configured.
- **Payments**: `/api/payments/subscriptions` handles upgrade requests (static payment links + admin approval). `/api/webhooks/paypal` supports fail-closed signature verification; admin approval can verify submitted PayPal capture/sale IDs when credentials are configured. Automatic activation requires proper payment attribution (`custom_id=userId:plan`) and deployment configuration.

## Config / Quirks
- `next.config.mjs`: `output: 'standalone'`, security headers, `poweredByHeader: false`, `eslint.ignoreDuringBuilds: true`.
- Docker env templates: `.env.example`, `.env.docker.example`. Key vars: `NEXT_PUBLIC_SITE_URL`, `DATABASE_URL`, `NEXTAUTH_*`, `UPLOAD_DIR`, `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY`/`GOOGLE_API_KEY`, `PLAN_PRO_PRICE_USD`, `NEXT_PUBLIC_PAYPAL_*`, `PAYPAL_*`, `SMTP_*`, optional `REDIS_URL`, `TELEGRAM_*`, `NVD_API_KEY`.
- Fonts are loaded via `next/font` in `src/app/layout.tsx` (Inter/JetBrains Mono/Noto Sans KR); avoid re-adding render-blocking CSS font imports.
- `.env` is gitignored; never commit secrets. Prisma cascades/indexes defined in schema—review before destructive ops.
