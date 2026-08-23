# CERT SecurityAI Lab — Agent Guidelines

## 🔑 Stack
- **Framework**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Auth**: NextAuth.js v4 Credentials only, JWT sessions (1h expiry)
- **DB**: PostgreSQL (NeonDB) via Prisma ORM v5 — `prisma db push` for dev
- **AI**: Google Gemini API via `src/lib/ai.ts` (not `gemini.ts`)
- **Payments**: PayPal NCP — links only, no backend verification
- **Testing**: Jest + jsdom via `next/jest` (`@/` → `./src/`)
- **Port**: dev runs on **3001** (`npm run dev`)
- **React**: 18 — `'use client'` directive for interactive components
- **Icons**: lucide-react

## ⚙️ Essential Commands
```
npm run dev              # next dev -p 3001
npm run build            # prisma generate && next build
npm run lint             # next lint
npm test                 # jest
npm run test:watch       # jest --watch
npx prisma db push       # push schema to dev DB
npx prisma generate      # after ANY schema change
npm run seed:admin       # admin@certsecuaudit.com / Admin1234!
npm run seed:compliance  # ISMS-P 80 control items
npm run seed:vuln-mappings
npm run seed:scripts     # diagnostic scan scripts
npm run seed:kisa-controls   # KISA CIIP 2026 controls
npm run seed:feature-flags   # feature flag seed
npx tsx scripts/seed-*.ts    # any seed script
```

## 🏛️ Project Structure (verified)
```
src/app/
├── (app)/               # Authenticated route group (AppLayout wrapper)
│   ├── dashboard/       # Main dashboard + notices sub-page
│   ├── my-page/         # User profile page
│   ├── assets/          # Asset management + AI network diagram
│   ├── scan/            # Vulnerability scan workflow
│   ├── reports/         # Reports (PRO: FREE blocked)
│   ├── risk-assessment/ # Risk analysis (PRO: FREE blocked)
│   ├── gap/             # Gap analysis (PRO: FREE blocked)
│   ├── manual/          # Operation manual (PRO: FREE blocked)
│   ├── training/        # Security training (PUBLIC, inside (app) for layout)
│   ├── checklist/       # ISMS-P self-assessment
│   ├── diagnostics/     # Diagnostic details
│   ├── unified-report/  # Unified report editor
│   ├── pricing/         # Subscription plans
│   ├── onboarding/      # Onboarding wizard
│   ├── settings/        # User settings
│   ├── contact/         # Contact page (PUBLIC)
│   └── inquiry/         # 1:1 inquiries
├── admin/               # **SEPARATE** from (app) group — own AdminLayout
│   └── layout.tsx       # AdminLayout wrapper
├── api/                 # REST API route handlers (~50+ endpoints)
│   ├── admin/           # Admin CRUD + stats + logs (tab-based, unified endpoint)
│   ├── auth/            # NextAuth + register + password reset
│   ├── scan/            # Upload + AI analysis + script management
│   ├── gap/             # Gap analysis operations
│   ├── checklist/       # Checklist CRUD + AI auto-populate
│   ├── notices/         # Public notice list
│   ├── training/        # Training videos + reviews (PUBLIC)
│   ├── training-videos/ # Admin training management
│   ├── training-reviews/# Admin review management
│   └── ...              # 30+ more endpoints
├── auth/                # Login/register/password pages (PUBLIC)
├── components/
│   ├── layout/          # AppLayout (sidebar/navbar + profile modal)
│   ├── admin/           # AdminLayout (admin sidebar)
│   └── ui/              # Button, Card, Input, Badge, Modal, DataTable, ProgressBar
├── lib/
│   ├── auth.ts          # NextAuth config (JWT + Credentials)
│   ├── prisma.ts        # Prisma singleton (NeonDB pooler detection)
│   ├── ai.ts            # Gemini analysis engine for vulnerability scanning
│   ├── rate-limit.ts    # In-memory rate limiters (4 variants)
│   ├── permissions.ts   # Route access checks (canAccessRoute)
│   ├── plan-guard.ts    # Plan-enforced feature limits
│   ├── activity.ts      # Activity logging
│   ├── notifications.ts # In-app notification dispatch
│   └── telegram.ts      # Telegram alert dispatch
├── types/
│   └── next-auth.d.ts   # Extended Session/User/JWT (id, role, plan, company,
│                          canInitiateIsmsReview, mustChangePassword,
│                          isSecurityOfficer, emailVerified)
middleware.ts            # Auth + rate-limit + plan guard
vercel.json              # buildCommand: prisma generate && next build, region: icn1
next.config.mjs          # eslint ignoreDuringBuilds: true, swcMinify: true
```

## 🔐 Middleware Protection (exact rules from `middleware.ts`)

**Public** (no auth): `/`, `/auth/*`, `/api/auth/*`, `/pricing/*`, `/inquiry/*`, `/contact/*`, `/api/inquiries/*`, `/api/contact/*`, `/terms/*`, `/privacy/*`, `/notices/*`, `/api/notices/*`, `/training/*`, `/api/training/*`

**Protected** (JWT required): everything else

**Email verification gate**: if `token.emailVerified === null` and not on `/auth/*` or `/api/auth/*`, redirect to `/auth/verify-email`

**Password reset gate**: if `token.mustChangePassword === true`, force redirect to `/auth/update-password`

**PRO routes** (FREE users blocked → `/pricing-comparison`): `/gap`, `/manual`, `/risk-assessment`, `/scan/results` — NOTE: `/reports` is FREE-accessible (v2.x plan matrix); PDF export gated internally via `canPdfReport`

**Script updates**: `npm run seed:scripts` is additive — appends missing check items to the latest ScanScript per asset type, bumps version (patch) when items are added; never clobbers existing items. 6 asset types covered: SERVER, NETWORK, DATABASE, WEB, CLOUD (bash), ENDPOINT (PowerShell). Users see script version + last-updated date on `/scan`.

**PDF export**: `src/lib/pdf-export.ts` (jsPDF + html2canvas rasterize — Korean-safe) wired into `/reports` and `/unified-report`; A4 multi-page slicing. `GET /api/scan/summary` aggregates user's scans (totals, latest-per-asset severity sums, 6-month trend, worst assets); rendered by `ScanSummary` component on `/scan/results`.

**Admin routes** (`/admin/*`): requires `role === 'ADMIN'` OR `canInitiateIsmsReview === true` (checked via `canAccessRoute()`)

**ENTERPRISE_ROUTES**: currently empty array (was `/consulting`, removed)

**Rate limiting** (in-memory, API routes only):
- Auth: 10 req/15min (`authRateLimiter`)
- Upload: 20 req/hr (`uploadRateLimiter`)
- Scan POST: 10 req/min (`scanRateLimiter`)
- Default: 100 req/min (`apiRateLimiter`)

**Asset DELETE**: returns 403 with Korean message (policy restriction)

**Middleware matcher**: `['/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)']`

## 🧪 Testing
- Jest 30.x, jsdom via `next/jest` (Babel transpiled, not SWC)
- `@/` path mapped to `<rootDir>/src/`
- Colocated `*.test.ts`/`*.test.tsx` alongside source
- Mock external services (Gemini, Prisma) in unit tests

## 💾 Prisma Notes
- **Singleton**: `globalThis.prismaGlobal` pattern (`src/lib/prisma.ts`); import via `@/lib/prisma`
- **NeonDB**: auto-detects pooled connections (`.hostname.includes('pooler')`) for session mode
- **Logging**: `['query', 'warn', 'error']` in dev, `['warn', 'error']` in production
- **Seeds**: run `db push` → `generate` first, then any seed order
- **Cascade**: User→child models all `onDelete: Cascade`
- **Key indexes**: User(role, plan, status), Inquiry(status, userId), ScanHistory(userId, target, status), Notice(createdAt), Vulnerability(scanUploadId, severity)

## 🧠 AI Scanning Flow
1. Upload diagnostic file(s) → `POST /api/scan`
2. `src/lib/ai.ts` parses JSON/TXT result via Gemini API
3. Results mapped to ISMS-P controls via `VulnISMSMapping` table
4. Storage: `ScanHistory`, `Vulnerability`, `ScanUpload`, `ScanResult`, `Finding` (normalized KISA findings)
5. KISA CIIP 2026: separate `KisaControl` + `KisaISMSMapping` + `Finding` models (additive, legacy `ScanUpload.findings` JSON blob preserved for back-compat)
6. DiagnosticRun model for async AI analysis (poll by runId)

## 🤝 NextAuth JWT Token Fields
```typescript
interface CustomToken {
  id: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  company: string | null;
  canInitiateIsmsReview: boolean;
  mustChangePassword: boolean;
  isSecurityOfficer: boolean;
  emailVerified: Date | null | undefined;
}
```

## 🎨 Tailwind Theme
- Background: `#080B11` (bg-base), `#0D1321` (surface), `#111827` (card)
- Accent: cyan `#06B6D4`, blue `#3B82F6`, green `#10B981`
- Severity: crit `#F43F5E`, high `#F59E0B`, med `#3B82F6`, low `#6B7280`
- Fonts: `Rajdhani` (display), `Inter` (body), `JetBrains Mono` (mono)
- Shorthand tokens: `bg`, `surface`, `card`, `cardH`, `b`, `b1`, `acc`, `crit`, `high`, `med`, `low`, `safe`, `t0`/`t1`/`t2`
- Shadows: `soft`, `medium`, `card`, `glow`, `glow-lg`

## ⚡ Gotchas
- **Port**: always 3001 (`next dev -p 3001`); `NEXTAUTH_URL` must match
- **AppLayout inline modal**: profile editing + password change built into sidebar (admin link opens `target="_blank"`)
- **Admin lives at `/admin`**, NOT inside `(app)` group — has own AdminLayout with separate sidebar
- **Training is PUBLIC** (`/training/*` in middleware authorized callback); `(app)/training/` for AppLayout wrapping
- **`next.config.mjs` has `eslint.ignoreDuringBuilds: true`** — lint won't fail production builds
- **Admin API is unified**: `GET /api/admin?tab=X` returns tab-specific data with pagination
- **Date formatting**: `toLocaleDateString('ko-KR')` throughout
- **Vercel**: region `icn1` (Seoul); build command set in both `vercel.json` and `package.json`
- **TipTap editor**: used for unified report editing (`@tiptap/react` v3)
- **Organization/Team models** exist (P1): Organization, OrganizationMember, OrganizationInvitation with OWNER/ADMIN/MEMBER/VIEWER/AUDITOR roles
- **Feature flags**: `FeatureFlag` model with `enabled: Boolean` + `plans: Plan[]`; seeded via `seed:feature-flags`

## 📚 Must-Read Reference Files
- `middleware.ts` — source of truth for ALL auth/access/rate-limit rules
- `prisma/schema.prisma` — 35+ models, all relationships, enums, indexes
- `src/lib/auth.ts` — NextAuth config with custom JWT callbacks
- `src/lib/ai.ts` — Gemini parsing engine (refactored into 10 pure functions)
- `src/lib/rate-limit.ts` — 4 in-memory rate limiters
- `src/lib/prisma.ts` — NeonDB pooler-aware singleton
- `vercel.json` + `next.config.mjs` — deployment config
