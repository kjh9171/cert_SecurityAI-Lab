# CERT SecurityAI Lab

> KISA 기반 AI 보안 자동 진단 플랫폼 — ISMS-P 대응 SaaS

중기업과 스타트업을 위한 **ISMS-P 기반 AI 자동 보안 진단 서비스**입니다. 자산 등록 → 진단 → AI 분석 → 갭 분석 → 운영명세서 → 통합 보고서로 이어지는 전담당 보안 컴플라이언스 워크플로우를 제공합니다.

---

## Stack

| Layer | Tech | Version |
|-------|------|---------|
| Framework | Next.js (App Router) | 14.2.x |
| UI | React 18 + Tailwind CSS | 18.x |
| Language | TypeScript | 5.x |
| Auth | NextAuth.js (JWT + Credentials) | 4.24.x |
| Database | PostgreSQL (NeonDB) | 16.x |
| ORM | Prisma | 5.22.x |
| AI | Google Generative AI (Gemini) | 0.24.x |
| Payments | PayPal NCP (links only, no backend verify) | — |
| Deployment | Vercel (Seoul `icn1`) | — |

Full dependency list: `package.json`

---

## Quick Start

### 1. Environment

```env
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=<openssl rand -base64 32>
NEXTAUTH_URL=http://localhost:3001
GOOGLE_GENERATIVE_AI_API_KEY=<your-gemini-key>
```

### 2. Install & Sync

```bash
npm install
npx prisma db push     # push schema to dev DB
npx prisma generate    # generate Prisma client
```

### 3. Seed (order independent, all optional)

```bash
npm run seed:admin           # admin@certsecuaudit.com / Admin1234!
npm run seed:compliance      # ISMS-P 80 control items
npm run seed:vuln-mappings   # vulnerability-to-control mappings
npm run seed:scripts         # diagnostic scan scripts
npm run seed:kisa-controls   # KISA CIIP 2026 controls
npm run seed:feature-flags   # feature flags
```

### 4. Dev

```bash
npm run dev       # next dev -p 3001 → http://localhost:3001
```

---

## Commands

| Command | What |
|---------|------|
| `npm run dev` | Dev server on port 3001 |
| `npm run build` | `prisma generate && next build` |
| `npm run lint` | `next lint` (does not fail build — see `next.config.mjs`) |
| `npm test` | Jest (jsdom via `next/jest`, Babel transpiled) |
| `npm run test:watch` | Jest watch mode |
| `npx prisma db push` | Push schema to dev DB |
| `npx prisma generate` | Regenerate Prisma client (required after any schema change) |
| `npx tsx scripts/seed-*.ts` | Run any seed script individually |

---

## Structure (key paths)

```
src/app/
├── (app)/              # Authenticated routes (AppLayout wrapper)
│   ├── dashboard/      # Main dashboard + notices sub-page
│   ├── scan/           # Vulnerability scan workflow
│   ├── gap/            # Gap analysis (PRO: FREE blocked)
│   ├── manual/         # Operation manual (PRO: FREE blocked)
│   ├── reports/        # Reports (PRO: FREE blocked)
│   ├── training/       # Security training (PUBLIC — see middleware)
│   └── ...             # assets, checklist, pricing, settings, inquiry, etc.
├── admin/              # Admin pages (SEPARATE layout — AdminLayout)
├── api/                # REST API route handlers (~50+)
├── auth/               # Login / register / password pages (PUBLIC)
├── components/
│   ├── layout/         # AppLayout (sidebar + inline profile modal)
│   ├── admin/          # AdminLayout (admin sidebar)
│   └── ui/             # Button, Card, Input, Badge, DataTable, Modal, etc.
├── lib/
│   ├── auth.ts         # NextAuth config (Credentials + JWT)
│   ├── prisma.ts       # Prisma singleton (NeonDB pooler-aware)
│   ├── ai.ts           # Gemini analysis engine (10 pure functions)
│   ├── rate-limit.ts   # 4 in-memory rate limiters
│   ├── permissions.ts  # Route access checks
│   └── plan-guard.ts   # Plan-enforced feature limits
├── types/
│   └── next-auth.d.ts  # Custom JWT fields (role, plan, isSecurityOfficer, etc.)
middleware.ts           # Auth + rate-limit + plan guard
prisma/schema.prisma    # 35+ models, full DDL
vercel.json             # Build: prisma generate && next build, region icn1
next.config.mjs         # eslint ignoreDuringBuilds: true, swcMinify: true
```

Full detail → **`AGENTS.md`**

---

## Middleware Protection

| Route Pattern | Condition | If Not Met |
|---------------|-----------|------------|
| `/`, `/auth/*`, `/api/auth/*`, `/pricing/*`, `/inquiry/*`, `/contact/*`, `/notices/*`, `/api/notices/*`, `/training/*`, `/api/training/*`, `/terms/*`, `/privacy/*` | Always public | — |
| Everything else | JWT required | Redirect to `/auth/login` |
| `/gap`, `/manual`, `/scan/results`, `/reports/summary`, `/reports`, `/risk-assessment` | Plan ≠ FREE | Redirect to `/pricing-comparison` |
| `/admin/*` | `role === 'ADMIN'` or `canInitiateIsmsReview` | Redirect to `/dashboard` |
| Email not verified | `emailVerified !== null` | Redirect to `/auth/verify-email` |
| Must change password | `mustChangePassword === false` | Redirect to `/auth/update-password` |

---

## Plans

| Plan | Monthly Scans | Gap/Manual/Reports | Price |
|------|--------------|-------------------|-------|
| FREE | 5 | ❌ | Free |
| PRO | 50 | ❌ | $69/mo |
| ENTERPRISE | Unlimited | ✅ | $499/mo |

PayPal NCP payment links (no backend verification):
- PRO: `https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN`
- ENTERPRISE: `https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2`

---

## Deployment

```bash
vercel --prod
```

Set env vars in Vercel dashboard (same as `.env` plus `JWT_SECRET` and `CLIENT_URL`).
Build command (`vercel.json`): `prisma generate && next build`
Region: `icn1` (Seoul)

For production, prefer `prisma migrate deploy` over `db push`.

---

## License

MIT
