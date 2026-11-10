# CERT SecurityAI Lab — Agent Guidelines

Compact, repo-specific facts for working safely in this codebase.

## Stack & Runtime
- Next.js 14.2 App Router, React 18, TypeScript, Tailwind CSS. Dev server: `npm run dev` → **port 3001** (`NEXTAUTH_URL` must match).
- Auth: NextAuth v4 Credentials + JWT (`src/lib/auth.ts`, `src/types/next-auth.d.ts`).
- DB: PostgreSQL (NeonDB) + Prisma v5 (`prisma/schema.prisma`). Prisma singleton: `src/lib/prisma.ts` (Neon pooler detection via hostname includes `pooler`).
- AI: Gemini via `src/lib/ai.ts` (not `gemini.ts`). Payments: PayPal NCP links only (no backend verification). Icons: `lucide-react`. Tests: Jest 30 + jsdom via `next/jest`, `@/ -> src/`.

## Commands (verified)
- `npm run dev` | `npm run build` (`prisma generate && next build`) | `npm run lint` | `npm test` | `npm run test:watch`
- `npx prisma db push` then `npx prisma generate` after schema changes.
- Seeds: `npm run seed:admin|seed:compliance|seed:vuln-mappings|seed:scripts|seed:kisa-controls|seed:feature-flags` or `npx tsx scripts/seed-*.ts`
  - `seed:scripts` is additive (appends missing check items, bumps patch version; never clobbers). Asset types: SERVER, NETWORK, DATABASE, WEB, CLOUD (bash), ENDPOINT (PowerShell).
- One-off admin reset/create: `scripts/reset-login-admin-once.ts` (deletes all `Session/Account/VerificationToken/User`, creates specified admin; requires `DATABASE_URL`; destructive).

## Structure & Boundaries
- `src/app/(app)/...` authenticated app pages under `AppLayout` (`src/app/components/layout/AppLayout.tsx`): `dashboard`, `assets`, `scan`, `reports`, `risk-assessment`, `gap`, `manual`, `training`, `checklist`, `diagnostics`, `unified-report`, `pricing`, `onboarding`, `settings`, `contact`, `inquiry`, etc.
- `src/app/admin/...` is **separate** from `(app)` and uses `src/components/admin/AdminLayout.tsx` + `AdminSidebar.tsx` (admin link opens in new tab from AppLayout). Admin sidebar menu is defined in `AdminSidebar.tsx` (includes inquiries/notices/training-videos).
- `src/app/api/...` REST handlers; admin APIs are largely tab/action-driven via `GET /api/admin?tab=...` (`src/app/api/admin/route.ts`) plus resource-specific admin routes.
- `src/app/auth/...` public auth pages. UI primitives live in `src/app/components/ui/*`, `src/app/(app)/ui/*`, and `src/components/ui/*` (mixed lineages exist).

## Auth / Access / Rate Limits (source of truth: `middleware.ts`)
- Public: `/`, `/auth/*`, `/api/auth/*`, `/pricing*`, `/inquiry*`, `/contact*`, `/api/inquiries*`, `/api/contact*`, `/terms*`, `/privacy*`, `/notices*`, `/api/notices*`, `/training*`, `/api/training*`.
- Other routes require JWT; unauth → `/auth/login`.
- `emailVerified === null` (outside `/auth/*`,`/api/auth/*`) → `/auth/verify-email`. `mustChangePassword === true` → `/auth/update-password`.
- PRO-gated: `/gap`, `/manual`, `/risk-assessment`, `/scan/results` → FREE redirected to `/pricing-comparison`. `/reports` is not PRO-gated by middleware (plan matrix/PDF gating handled in-app/libs).
- `/admin/*`: allowed for `role=ADMIN` or `canInitiateIsmsReview` (`src/lib/permissions.ts` / middleware). `ENTERPRISE_ROUTES` currently empty.
- API rate limits (in-memory, `src/lib/rate-limit.ts`): auth 10/15m, upload 20/1h, scan POST 10/1m, default 100/1m. Matcher excludes `_next/static|_next/image|favicon|*.*`.
- `DELETE /api/assets` is policy-blocked in middleware (403, Korean message).

## Domain / Implementation Notes
- **Scan flow**: `/scan` UI uploads diagnostic files via `POST /api/scan` (multipart, stable persisted pipeline: `ScanUpload`, `ScanResult`/ISMS linkage, `Vulnerability`, `Report`, file hash dedupe). Script metadata/download: `GET /api/scan/script`. History/summary: `GET /api/scan`, `GET /api/scan/summary`, results UI at `/scan/results`.
  - Alternate/legacy paths exist: `POST /api/scan/upload` (different side effects), async `POST /api/diagnose` + `GET /api/diagnose/status/[id]` storing `DiagnosticRun`/`aiReport`; diagnostics subsystem (`/api/diagnostics*`, `Diagnostic` model) is separate from `ScanUpload`. Avoid mixing IDs/pipelines when changing behavior.
- **Training**: `/training` is public (inside `(app)` layout). DB videos/progress/reviews via `/api/training/*`; channel feed for `https://www.youtube.com/@certlab_SecuAI` via `GET /api/training/channel-videos` (uses `YOUTUBE_API_KEY` or `GOOGLE_API_KEY`; falls back gracefully when unset). Admin management at `/admin/training-videos` and `/api/admin/training-videos` (+ reviews/youtube routes).
- **Reports/risk/gap/manual**: feature-rich client editors/pages with mixed persistence (localStorage, `Report` records via `/api/reports`, `UnifiedReportEditorState` via `/api/unified-view`, gap/manual/finalize APIs). "Manual/운영명세서" spans multiple concepts (`GapAnalysis` operation fields/finalization, `/manual` UI, `OperationManual` review flow) — check which entity/API a change targets.
- **PDF export**: `src/lib/pdf-export.ts` (html2canvas + jsPDF, rasterized A4 multi-page, Korean-safe) used by reports/unified-report flows.

## Config / Quirks
- `next.config.mjs`: `eslint.ignoreDuringBuilds: true`, `swcMinify: true` (lint failures won't block prod build).
- `vercel.json`: `buildCommand: prisma generate && next build`, `framework: nextjs`, `regions: ["icn1"]`.
- Date formatting in UI commonly `toLocaleDateString('ko-KR')`/`toLocaleString('ko-KR')`.
- Custom JWT/session fields: `id`, `role(USER|MANAGER|ADMIN)`, `plan(FREE|PRO|ENTERPRISE)`, `company`, `canInitiateIsmsReview`, `mustChangePassword`, `isSecurityOfficer`, `emailVerified`.
- Prisma: prefer `db push` in dev; always `generate` after schema changes. Cascades and indexes are defined in schema (review before destructive data ops).

## Read First for Changes
- `middleware.ts` (access/rate-limit/plan gates), `prisma/schema.prisma`, `src/lib/auth.ts`, `src/lib/ai.ts`, `src/lib/plan-guard.ts`, `src/lib/permissions.ts`, `src/lib/rate-limit.ts`, `src/lib/prisma.ts`, relevant route/page under `src/app/(app)` or `src/app/admin`, and matching `src/app/api/...` handler.
