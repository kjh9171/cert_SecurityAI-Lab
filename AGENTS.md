# CERT SecurityAI Lab - Agent Guidelines

## 🔑 Key Project Facts
- **Stack**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS
- **Auth**: NextAuth.js with JWT sessions (custom token fields: role, plan, canInitiateIsmsReview, mustChangePassword)
- **DB**: PostgreSQL via Prisma ORM (schema-driven, use `prisma db push` for dev)
- **AI**: Google Gemini API for vulnerability scanning (IP/domain analysis, ISMS-P mapping)
- **Payments**: PayPal NCP integration (hardcoded links in README for Pro/Enterprise)
- **Testing**: Jest (jsdom environment)

## ⚙️ Essential Commands

### Development
```bash
# Install dependencies
npm install

# Start dev server (runs on port 3001 per package.json)
npm run dev

# Lint code
npm run lint

# Run tests
npm test

# Watch tests
npm run test:watch
```

### Database (Prisma)
```bash
# Push schema changes to dev database
npx prisma db push

# Generate Prisma client after schema changes
npx prisma generate

# Reset dev database (loses data!)
npx prisma migrate reset

# Seed scripts (run after db push/generate)
npm run seed:admin          # Creates admin@certsecuaudit.com / Admin1234!
npm run seed:compliance     # Seeds ISMS-P compliance items
npm run seed:vuln-mappings  # Seeds vulnerability-to-control mappings
npm run seed:scripts        # Seeds diagnostic scan scripts
```

### Deployment
```bash
# Build for production (includes prisma generate)
npm run build

# Start production server
npm start

# Vercel deploy (already configured)
vercel --prod
```

## 📁 Project Structure (App Router)
```
src/
├── app/                 # Next.js 14 App Router
│   ├── (app)/           # Authenticated route group (protected by middleware)
│   │   ├── admin/       # Admin dashboard (requires ADMIN role)
│   │   │   ├── isms-specs/  # Operation manual review
│   │   │   └── ...      # Other admin sections
│   │   ├── dashboard/   # Main user dashboard
│   │   ├── checklist/   # ISMS-P self-assessment
│   │   ├── pricing/     # Subscription plans (FREE/PRO/ENTERPRISE)
│   │   └── scan/        # Vulnerability scanning workflow
│   ├── api/             # API routes (Next.js route handlers)
│   │   ├── auth/        # NextAuth handlers ([...nextauth].ts)
│   │   ├── checklist/   # Checklist CRUD operations
│   │   └── scan/        # AI scan processing & results
│   ├── auth/            # Auth pages (login/register)
│   │   ├── login/       # Credentials-based login
│   │   └── register/    # User registration
│   ├── components/      # Reusable UI components (organized by type)
│   │   ├── layout/      # AppLayout, Navbar
│   │   └── ui/          # Primitive UI (Button, Card, Input, Badge, etc.)
│   ├── lib/             # Utilities & singletons
│   │   ├── auth.ts      # NextAuth configuration
│   │   └── prisma.ts    # Prisma client singleton
│   ├── types/           # TypeScript type definitions
│   │   └── next-auth.d.ts # NextAuth module augmentation
│   └── page.tsx         # Landing page ('use client' for interactivity)
prisma/
└── schema.prisma        # Single source of truth for DB schema
scripts/
└── seed-*.ts            # Database seeding scripts (tsx)
middleware.ts            # Auth middleware (route protection logic)
```

## 🧪 Testing Conventions
- **Test runner**: Jest with jsdom environment
- **Test files**: `*.test.ts` or `*.test.tsx` colocated with source
- **Run all tests**: `npm test`
- **Watch mode**: `npm run test:watch`
- **No test separation**: Tests live alongside implementation files
- **Mocking**: Use Jest mocks for external services (Google Gemini, Prisma in unit tests)

## 🔐 Authentication & Authorization Details
### NextAuth Configuration (`src/lib/auth.ts`)
- **Provider**: Credentials only (email/password)
- **Session Strategy**: JWT (encrypted, 1 hour expiry)
- **Custom Token Fields** (added to session token):
  - `role`: 'USER' | 'ADMIN'
  - `plan`: 'FREE' | 'PRO' | 'ENTERPRISE'
  - `canInitiateIsmsReview`: boolean (for ISMS spec submission)
  - `mustChangePassword`: boolean (force password reset on first login)
- **Pages**: Custom sign-in at `/auth/login`

### Middleware Protection (`middleware.ts`)
- **Public Routes** (no auth required):
  - `/`, `/auth/*`, `/api/auth/*`, `/pricing/*`, `/inquiry/*`, `/terms/*`, `/privacy/*`, `/notices/*`, `/api/notices/*`
- **Protected Routes** (require valid JWT):
  - Everything else requires login
- **Enterprise Plan Protection**: `/gap`, `/manual`, `/reports` and subpaths require `plan === 'ENTERPRISE'`
- **Admin/ISMS Protection**: 
  - Paths starting with `/admin/isms-specs` or `/admin` require:
    - `role === 'ADMIN'` OR `canInitiateIsmsReview === true`
  - Otherwise redirects to `/dashboard`
- **Password Reset**: If `mustChangePassword === true` and not on auth/update-password page, redirects to `/auth/update-password`

## 🤖 AI Scanning Workflow
1. **Input**: User uploads scan results (JSON/XML) or runs diagnostic scripts
2. **Processing**: 
   - Files handled by `/api/scan` endpoints (`src/app/(app)/api/scan/route.ts`)
   - Google Gemini API analyzes vulnerabilities (`@google/generative-ai`)
   - Results mapped to ISMS-P controls via `vulnMappings` table
3. **Output**: 
   - Scan history stored in `ScanHistory` model
   - Vulnerabilities stored in `Vulnerability` model
   - AI-generated reports available for download
4. **Key Files**:
   - `src/lib/gemini.ts` (if exists) - Gemini API wrapper
   - `src/app/(app)/api/scan/route.ts` - Scan processing endpoint
   - Prisma models: `ScanHistory`, `Vulnerability`, `ScanUpload`, `VulnISMSMapping`

## 💰 Payment Integration (PayPal NCP)
- **Links Hardcoded**: Found in README.md (not in code)
  - PRO: `https://www.paypal.com/ncp/payment/VN5XKUZJDP9NN` ($69/month)
  - ENTERPRISE: `https://www.paypal.com/ncp/payment/9CGWDTGUBXUT2` ($499/month)
- **No Backend Integration**: Payment verification not implemented (links only)
- **Plan Storage**: User.plan field updated manually/admin after payment confirmation
- **Plan Check**: Middleware checks `token.plan === 'ENTERPRISE'` for protected routes

## 💡 Developer Notes & Conventions
### Environment Variables (`.env` - **Never Commit**)
```
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=your-secret-key (use: openssl rand -base64 32)
NEXTAUTH_URL=http://localhost:3001
GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-api-key
```
- **Vercel**: Same variables plus `JWT_SECRET` (can copy NEXTAUTH_SECRET) and `CLIENT_URL`

### Code Style & Patterns
- **Tailwind CSS**: 
  - Custom colors: cyan (`#00D4FF`), blue, slate (dark mode base: `#050B16`)
  - Dark mode: class-based (not seen, but likely via next-themes)
  - Component organization: `src/components/ui/` for primitives
- **File Organization**:
  - API routes: `src/app/(app)/api/[section]/route.ts` (using Route Handler syntax)
  - Client components: Marked with `'use client'` directive
  - No traditional `pages/` directory (App Router only)
- **Prisma Usage**:
  - Singleton pattern in `src/lib/prisma.ts` (globalThis workaround for HMR)
  - Import: `import prisma from '@/lib/prisma'`
  - Always use await with Prisma methods (returns Promises)
- **Error Handling**:
  - API routes: Return `{ error: string }` with appropriate status codes
  - Form validation: Likely uses react-hook-form or similar (check forms)
- **Date Formatting**: `toLocaleDateString('ko-KR')` for Korean locale display

### Gotchas & Common Pitfalls
- **Port 3001**: Dev server explicitly runs on port 3001 (`next dev -p 3001`)
- **Prisma Generate Required**: Must run after ANY schema change (even in dev)
- **Env Var Prefix**: Next.js exposes only `NEXT_PUBLIC_*` vars to client; others are server-only
- **Middleware Matcher**: Complex regex excludes `_next/static`, `_next/image`, `favicon.ico`, and files with extensions
- **Vercel Build**: `vercel.json` already sets build command: `prisma generate && next build`
- **Seed Order**: Run `db push` → `generate` → then seed scripts (in any order after)
- **Admin User**: Must exist before first login; seeder creates `admin@certsecuaudit.com`/`Admin1234!`
- **AI Scanning**: Requires valid Google Gemini API key; will fail silently without it
- **Enterprise Features**: `/gap`, `/manual`, `/reports` routes exist but require ENTERPRISE plan

## 📚 Most Important Reference Files
- **README.md**: Complete setup, feature list, PayPal links, deployment guide
- **prisma/schema.prisma**: Database schema (source of truth - study relationships)
- **middleware.ts**: Authorization logic (critical for understanding access controls)
- **src/lib/auth.ts**: NextAuth configuration (see custom token fields)
- **src/lib/prisma.ts**: Prisma singleton pattern (how to import/use db)
- **src/app/(app)/api/scan/route.ts**: AI scanning implementation (if exists)
- **vercel.json**: Production build and deployment configuration
- **.eslintrc.js**: Linting rules (if you need to match code style)
- **tailwind.config.ts**: Theme and custom CSS configuration