# CERT SecurityAI Lab — Agent Guidelines

Compact, repo-specific facts for working safely in this codebase.

## Stack & Runtime
- Next.js 14.2 App Router, React 18, TypeScript, Tailwind CSS (`next.config.mjs`: `output: 'standalone'`). Dev server: `npm run dev` → **port 3001** (`NEXTAUTH_URL` must match).
- **Full Docker architecture supported**: `docker-compose.yml` (`app` + `postgres:16`), `Dockerfile`, `docker/entrypoint.sh` (wait/retry + `prisma db push` on start), volumes for DB and `public/uploads`.
- Auth: NextAuth v4 Credentials + JWT (`src/lib/auth.ts`, `src/types/next-auth.d.ts`).
- DB: PostgreSQL + Prisma v5 (`prisma/schema.prisma`). Prisma singleton: `src/lib/prisma.ts` (Neon pooler detection via hostname includes `pooler`, but Docker/local Postgres also supported).
- AI: Gemini via `src/lib/ai.ts`. Payments/pricing: env-driven config in `src/lib/pricing.ts` + `/api/payments/subscriptions` (no backend payment verification). Tests: Jest 30 + jsdom (`@/ -> src/`).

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

## Auth / Access / Rate Limits / Plan Gates (source of truth: `middleware.ts`, `src/lib/plan-guard.ts`)
- Public: `/`, `/auth/*`, `/api/auth/*`, `/pricing*`, `/inquiry*`, `/contact*`, `/api/inquiries*`, `/api/contact*`, `/terms*`, `/privacy*`, `/notices*`, `/api/notices*`, `/training*`, `/api/training*`.
- Auth required otherwise; `emailVerified === null` → `/auth/verify-email`; `mustChangePassword === true` → `/auth/update-password`.
- PRO-gated routes include `/gap`, `/manual`, `/risk-assessment`, `/scan/results`, `/reports` (middleware redirect for FREE; APIs also enforce plan/limits where applicable).
- `/admin/*`: `role=ADMIN` or `canInitiateIsmsReview`.
- API rate limits (in-memory): auth 10/15m, upload 20/1h, scan POST 10/1m, default 100/1m. `DELETE /api/assets` policy-blocked in middleware.

## Domain / Implementation Notes
- **Pricing/limits**: `src/lib/pricing.ts` (tiers, env-driven USD price/payment URLs), `src/lib/plan-guard.ts` (feature/page checks, asset count + monthly scan count limits). Update UI/API guards together.
- **Scan**: primary persisted flow `POST /api/scan` (multipart) creating `ScanUpload`/`ScanResult`/`Vulnerability`/`Report`; script metadata `GET /api/scan/script`; history/summary/results via `/api/scan*` and `/scan/results`. Legacy/alternate flows (`/api/scan/upload`, `/api/diagnose`, diagnostics subsystem) exist—avoid mixing IDs.
- **Reports/Gap/Manual/Risk**: monetized features with API-level gating in key routes (reports/share/list, manual/version/finalize/review, gap, remediation, etc.); PDF/export via `src/lib/pdf-export.ts`.
- **Training**: DB videos/progress/reviews + live channel feed `GET /api/training/channel-videos` for `@certlab_SecuAI` (`YOUTUBE_API_KEY` or `GOOGLE_API_KEY`, graceful fallback).
- **Uploads/storage**: evidence files saved to `public/uploads/evidence` (`/api/upload/evidence`) — in Docker mount/persist this path; notice uploads may use Vercel Blob when configured.

## Config / Quirks
- `next.config.mjs`: `output: 'standalone'`, `eslint.ignoreDuringBuilds: true`.
- Docker env templates: `.env.example`, `.env.docker.example`. Key vars: `DATABASE_URL`, `NEXTAUTH_*`, `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY`/`GOOGLE_API_KEY`, `PLAN_PRO_PRICE_USD`, `NEXT_PUBLIC_PAYPAL_*_PAYMENT_URL`, `SMTP_*`.
- `vercel.json` remains for Vercel deploys; Docker is the full-stack local/live composition in-repo.
- `.env` is gitignored; never commit secrets. Prisma cascades/indexes defined in schema—review before destructive ops.
