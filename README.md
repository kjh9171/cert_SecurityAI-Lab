# CERT SecurityAI Lab

> KISA 기반 AI 보안 자동 진단 플랫폼 — ISMS-P 대응 SaaS

중기업과 스타트업을 위한 **ISMS-P 기반 AI 자동 보안 진단 서비스**입니다.  
자산 등록 → 진단 → AI 분석 → 갭 분석 → 운영명세서 → 통합 보고서로 이어지는 전담당 보안 컴플라이언스 워크플로우를 제공합니다.

---

## Stack

| Layer | Tech | Version |
|-------|------|---------|
| Framework | Next.js 14 (App Router) | 14.2.x |
| UI | React 18 + Tailwind CSS | 18.x |
| Language | TypeScript | 5.x |
| Auth | NextAuth.js v4 (JWT + Credentials) | 4.24.x |
| Database | PostgreSQL (NeonDB) | 16.x |
| ORM | Prisma ORM v5 | 5.22.x |
| AI | Google Generative AI (Gemini) | 0.24.x |
| Payments | PayPal NCP (links only — no backend verify) | — |
| Editor | TipTap (unified report) | 3.x |
| Testing | Jest 30 + jsdom (Babel, not SWC) | 30.x |
| Charts | Recharts | 3.x |
| Icons | lucide-react | — |
| Deployment | Vercel (Seoul `icn1`) | — |

---

## Quick Start

```bash
# 1. Environment
cp .env.example .env  # DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, GOOGLE_GENERATIVE_AI_API_KEY

# 2. Install
npm install

# 3. Database
npx prisma db push
npx prisma generate

# 4. Seed (optional, order independent)
npm run seed:admin           # admin@certsecuaudit.com / Admin1234!
npm run seed:compliance      # ISMS-P 80 control items
npm run seed:vuln-mappings   # vulnerability-to-control mappings
npm run seed:scripts         # diagnostic scan scripts
npm run seed:kisa-controls   # KISA CIIP 2026 controls
npm run seed:feature-flags   # feature flags

# 5. Dev server (port 3001)
npm run dev
```

---

## Commands

| Command | What |
|---------|------|
| `npm run dev` | `next dev -p 3001` |
| `npm run build` | `prisma generate && next build` |
| `npm run lint` | `next lint` (does not block build — see `next.config.mjs`) |
| `npm test` | Jest (jsdom, Babel transpiled) |
| `npm run test:watch` | Jest watch |
| `npx prisma db push` | Push schema to dev DB |
| `npx prisma generate` | Regenerate Prisma client (after ANY schema change) |
| `npx prisma migrate reset` | Reset dev DB (drops all data) |
| `npx tsx scripts/seed-*.ts` | Run any individual seed script |

---

## Architecture

### Route Groups

```
src/app/
├── (app)/            # Authenticated routes — AppLayout (sidebar + inline profile modal)
│                     # Contains: dashboard, my-page, assets, scan, reports,
│                     # risk-assessment, gap, manual, training, checklist,
│                     # diagnostics, unified-report, pricing, onboarding,
│                     # settings, contact, inquiry
├── admin/            # Admin routes — SEPARATE layout (AdminLayout)
│                     # Opens target="_blank" from AppLayout
├── api/              # REST API route handlers (~50+)
├── auth/             # Login / register / password pages (PUBLIC)
├── components/
│   ├── layout/       # AppLayout (sidebar, profile modal, password change)
│   ├── admin/        # AdminLayout (admin sidebar)
│   └── ui/           # Button, Card, Input, Badge, Modal, DataTable, etc.
├── lib/
│   ├── auth.ts       # NextAuth config (Credentials + JWT)
│   ├── prisma.ts     # Prisma singleton (NeonDB pooler-aware)
│   ├── ai.ts         # Gemini analysis engine (10 pure functions)
│   ├── rate-limit.ts # 4 in-memory rate limiters
│   ├── permissions.ts# Route access (canAccessRoute)
│   └── plan-guard.ts # Plan-enforced feature limits + admin override
├── types/
│   └── next-auth.d.ts# Custom JWT: role, plan, company,
│                     # canInitiateIsmsReview, mustChangePassword,
│                     # isSecurityOfficer, emailVerified
middleware.ts         # Auth + rate-limit + plan guard (single source of truth)
prisma/schema.prisma  # 35+ models, enums, indexes, cascade rules
```

### Data Flow

```
Client ←→ Next.js API Routes ←→ Prisma ORM ←→ NeonDB (PostgreSQL)
                   ↕
            Google Gemini AI
                   ↕
            File upload: public/uploads/
```

---

## Middleware Protection

Source of truth: `middleware.ts`

| Route Pattern | Condition | If Not Met |
|---------------|-----------|------------|
| `/`, `/auth/*`, `/api/auth/*`, `/pricing/*`, `/inquiry/*`, `/contact/*`, `/api/inquiries/*`, `/api/contact/*`, `/notices/*`, `/api/notices/*`, `/training/*`, `/api/training/*`, `/terms/*`, `/privacy/*` | Always public | — |
| Everything else | JWT required | Redirect `/auth/login` |
| `/gap`, `/manual`, `/risk-assessment`, `/scan/results` | Plan ≠ FREE | Redirect `/pricing-comparison` |
| `/admin/*` | `role === 'ADMIN'` or `canInitiateIsmsReview` | Redirect `/dashboard` |
| Email not verified (`emailVerified === null`) | On `/auth/*` or `/api/auth/*` | Redirect `/auth/verify-email` |
| `mustChangePassword === true` | On `/auth/*` or `/api/auth/*` | Redirect `/auth/update-password` |

### Rate Limiting (API routes, in-memory)

| Limiter | Window | Max Requests |
|---------|--------|-------------|
| Auth (`/api/auth/` POST) | 15 min | 10 |
| Upload (`/api/upload` POST, `/api/scan` POST) | 1 hour | 20 |
| Scan (`/api/scan` POST) | 1 min | 10 |
| Default (all other API) | 1 min | 100 |

### Asset DELETE

Returns `403` with Korean message — policy restriction (`restrictDelete` in `middleware.ts`).

---

## Plans

Actual pricing from `src/lib/pricing.ts` and `src/app/(app)/pricing/page.tsx`:

| Plan | Price | Key Features |
|------|-------|-------------|
| **Free** | **$0** (영구 무료) | 자산 등록 무제한, 스크립트 진단 무제한, AI 분석 무제한, 기본 대시보드, 조치 가이드(제한) |
| **Pro** | **$499/월** (~₩689,000) | 전체 Free + 조치 가이드 전체, 팀 협업(3인), 정기 진단 예약, PDF 보고서, ISMS-P Gap 분석, 운영명세서 관리, 24/7 기술지원 |
| **Enterprise** | **별도 견적** (맞춤형) | 전체 Pro + 화이트라벨 리포트, 사용자 무제한, 전담 매니저, 전문가 컨설팅, 365일 기술지원 |

**PayPal NCP links** (no backend verification — admin approves upgrades manually):
- Pro: `https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2`
- Enterprise: `https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2`

**Plan guard** (`src/lib/plan-guard.ts`):
- `/reports`, `/gap`, `/manual`, `/risk-assessment` → requires Pro+
- No hard scan/asset limits on any plan (`maxAssets: Infinity`, `maxDiagnostics: Infinity`)
- Admin can override via `PageAccessOverride` model (dynamic allow/deny per user+page)

---

## AI Scanning Flow

1. Upload diagnostic file(s) → `POST /api/scan`
2. `src/lib/ai.ts` parses JSON/TXT result via Gemini API
3. Results mapped to ISMS-P controls via `VulnISMSMapping` table
4. Storage: `ScanHistory`, `Vulnerability`, `ScanUpload`, `ScanResult`, `Finding` (normalized KISA)
5. KISA CIIP 2026: separate `KisaControl` + `KisaISMSMapping` + `Finding` models (additive — legacy `ScanUpload.findings` JSON preserved)
6. `DiagnosticRun` model for async AI analysis (poll by `runId`)

---

## Database

- **ORM**: Prisma v5 (`prisma/schema.prisma` — 35+ models)
- **Provider**: PostgreSQL (NeonDB)
- **Connection**: Pooler detection via `.hostname.includes('pooler')` (session mode)
- **Singleton**: `globalThis.prismaGlobal` pattern (`src/lib/prisma.ts`)
- **Logging**: Query logging in dev; warn+error only in production
- **Cascade**: User → child models all `onDelete: Cascade`
- **Key indexes**: `User(role, plan, status)`, `Inquiry(status, userId)`, `ScanHistory(userId, target, status)`, `Notice(createdAt)`, `Vulnerability(scanUploadId, severity)`

### Notable Models

| Model | Purpose |
|-------|---------|
| `User` | Custom roles (USER/MANAGER/ADMIN), plans (FREE/PRO/ENTERPRISE), status |
| `Asset` | IP/domain/hostname assets, network zone (DMZ/Internal/External) |
| `ScanUpload` | Uploaded diagnostic file (raw data, score, severity counts) |
| `Vulnerability` | Parsed vulnerability findings (remediation tracking) |
| `Finding` | Normalized KISA CIIP finding rows (replaces legacy JSON) |
| `KisaControl` | KISA CIIP 2026 control codes master table |
| `TrainingVideo` / `TrainingReview` | Online security training content + user reviews |
| `Organization` / `OrganizationMember` | Team collaboration (P1 — OWNER/ADMIN/MEMBER/VIEWER/AUDITOR) |
| `FeatureFlag` | Admin feature toggles, scoped by plan |
| `ActivityLog` | Audit trail (logins, CRUD, admin actions) |
| `DiagnosticRun` | Async AI analysis runs (poll by runId) |
| `PageAccessOverride` | Dynamic per-user plan override |

---

## Important Gotchas

- **Port**: Always `3001` — `NEXTAUTH_URL` must match
- **Admin layout**: Lives at `/admin`, NOT inside `(app)` group — own `AdminLayout` with separate sidebar; opens `target="_blank"` from AppLayout
- **Training is PUBLIC**: `/training/*` and `/api/training/*` in middleware authorized callback (no auth required); wrapped by `(app)` layout
- **Admin API is unified**: `GET /api/admin?tab=X` returns tab-specific paginated data
- **Date formatting**: `toLocaleDateString('ko-KR')` throughout
- **`next.config.mjs`**: `eslint.ignoreDuringBuilds: true` — lint errors will NOT fail production build
- **TipTap editor**: `@tiptap/react` v3 for unified report editing
- **Exchange rate**: Live USD/KRW rate from `/api/exchange-rate` (fallback to 1380)
- **Prisma**: Always `generate` after `db push`; in production, prefer `prisma migrate deploy`

---

## Deployment

```bash
vercel --prod
```

Set env vars in Vercel dashboard (same as `.env` plus `JWT_SECRET`, `CLIENT_URL`).

`vercel.json`:
```json
{
  "buildCommand": "prisma generate && next build",
  "framework": "nextjs",
  "regions": ["icn1"]
}
```

---

## Key Reference Files

- `middleware.ts` — Single source of truth for auth/access/rate-limit
- `prisma/schema.prisma` — Full DB schema (35+ models)
- `src/lib/auth.ts` — NextAuth config
- `src/lib/ai.ts` — Gemini parsing engine
- `src/lib/pricing.ts` — Plan definitions and prices
- `src/lib/plan-guard.ts` — Plan enforcement logic
- `src/lib/rate-limit.ts` — Rate limiters
- `vercel.json` + `next.config.mjs` — Deployment config

For agent instructions, see **`AGENTS.md`**.

---

## License

MIT

---

## 최신 개선사항 (2026-10-19)

### 버그/오류 수정
- `register` API: `userId: 0` 하드코딩 → `user.id` 반환
- `payments/subscriptions`: ENTERPRISE 플랜이 PRO와 동일한 링크/가격이던 오류 수정 (`/contact` + 맞춤 견적)
- `pages/api/user/profile` / `change-password`: App Router 충돌 제거 → `app/api/user/` 신규 생성
- `AppLayout`: FREE 사용자가 대시보드 진입 시 업셀 배너 정상 노출 확인

### 디자인/스타일 개선
- `pricing-comparison`: 그라디언트 카드, 호버 리프트, "가장 인기 — Pro 플랜" 배지 강화, 헤더 그라디언트
- `gap` / `reports` / `scan/results`: FREE 기능 게이트 시 `PlanUpgradePrompt` 자동 삽입
- `onboarding`: 3단계 가이드 + Pro 업그레이드 CTA 완전 재작성
- `contact`: 그라디언트 배경 + 기업 규모/관심 플랜 폼 확장

### 수익화/수익 개선
- `UpgradeBanner` / `PlanUpgradePrompt` 신규 컴포넌트
- `AppLayout` FREE 자동 업셀 배너
- `pricing-comparison` ROI 메시지 추가 ("이메일 1건, PDF 보고서 1건, Gap 분석 1건")

### 시뮬레이션 검증 완료
- A 이용자 흐름: 가입 → 로그인 → 대시보드 → 서비스 이용(기능 제한) → Pro 업그레이드 유도 정상
- 결제 흐름: PayPal NCP 링크 + 웹훅 서명 검증 정상
- 관리자 대시보드: `/api/admin?tab=users/overview/compliance-stats/scan-stats` unified endpoint 정상
- DB 일관성: User↔Subscription FK + Cascade 확인, Schema 오류 없음
- 빌드: `npm run build` PASS (exit 0)
