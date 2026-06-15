# Data Model Architecture

> **CER-4 Deliverable** — Core data model design, principles, and entity relationships.
> Last updated: 2026-06-15

## Overview

The application uses **PostgreSQL** via **Prisma ORM** as the single source of truth for data modeling. The schema is defined in `prisma/schema.prisma` and migrations are managed through Prisma Migrate.

**Stack**: Prisma 5.22.0 / PostgreSQL (Neon) / TypeScript

## Architecture Principles

1. **Prisma-first** — All schema changes go through `prisma/schema.prisma`. The database is derived from the schema, not the other way around.
2. **Type safety** — TypeScript types are generated from the schema via `prisma generate`. No hand-written DB types.
3. **Auth integration** — User/Auth models follow the [NextAuth.js Prisma adapter](https://authjs.dev/reference/adapter/prisma) convention for compatibility.
4. **Enum-driven** — State fields use Prisma enums (`Role`, `Plan`, `UserStatus`, etc.) rather than stringly-typed fields.
5. **Soft reference via `@@map`** — Tables with natural plural naming use `@@map` for explicit table name control when the model name doesn't match the desired table name.

---

## Entity Relationship Map

```
User ────────────────────────────────────────────────────┐
  ├── Account (OAuth provider accounts)                  │
  ├── Session (login sessions)                           │
  ├── ActivityLog (audit trail)                          │
  ├── Notification (in-app notifications)                │
  ├── Asset (registered devices/servers)                 │
  │     ├── ScanScript (diagnostic scripts per asset)    │
  │     └── Diagnostic (scan diagnostics)                │
  │           └── Evaluation (ISMS-P evaluation results) │
  ├── ScanUpload (uploaded scan results) ────────────────┤
  │     ├── Vulnerability (CVE findings)                 │
  │     ├── ScanResult (ISMS control linkage)            │
  │     └── Finding (KISA CIIP finding rows)             │
  ├── ScanHistory (scan execution history)               │
  ├── ChecklistAnswer (self-assessment answers)          │
  ├── ISMSSpec (ISMS-P operation manual specs)           │
  ├── GapAnalysis (gap analysis per control)             │
  ├── OperationManual (security operation manuals)       │
  ├── Report (security reports)                          │
  ├── UnifiedReport (comprehensive reports)              │
  ├── Inquiry (user inquiries)                           │
  ├── PageAccessOverride (custom page access rules)      │
  ├── Subscription (payment subscription records)        │
  ├── NetworkTopology (AI-generated network diagrams)    │
  ├── DiagnosticRun (AI analysis run history)            │
  ├── AIUsageLog (AI API usage tracking)                 │
  ├── Organization (team/company owned by user)          │
  │     ├── OrganizationMember (membership)              │
  │     └── OrganizationInvitation (pending invites)     │
  ├── TrainingReview (user training reviews)             │
  └── UserTrainingProgress (training video progress)     │
                                                        │
Organization ────────────────────────────────────────────┘
  ├── Asset
  └── ScanUpload

ISMSControl (master ISMS-P control library) ─────────────┐
  ├── Evaluation (eval results per diagnostic)            │
  ├── ISMSSpec (per-user spec per control)                │
  ├── GapAnalysis (gap analysis per control per year)     │
  ├── VulnISMSMapping (vulnerability → control mapping)   │
  └── ScanResult (scan → control linkage)                 │

KisaControl (KISA CIIP 2026 master table) ───────────────┤
  ├── KisaISMSMapping (KISA ↔ ISMS-P mapping)            │
  └── Finding (per-scan finding rows)                     │

TrainingVideo ────────────────────────────────────────────┘
  └── UserTrainingProgress (per-user watch progress)
```

---

## Core Domain Models

### 1. User & Authentication (`User`, `Account`, `Session`, `VerificationToken`)

| Model | Purpose | Key Fields |
|-------|---------|------------|
| `User` | Core user profile & auth | email, password, role, plan, status |
| `Account` | OAuth provider accounts (NextAuth) | provider, providerAccountId |
| `Session` | Login sessions (NextAuth) | sessionToken, expires |
| `VerificationToken` | Email verification tokens | identifier, token, expires |

**Auth flow**: NextAuth.js with JWT session strategy (1h expiry). Credentials provider (email/password). Custom JWT fields: `role`, `plan`, `canInitiateIsmsReview`, `mustChangePassword`.

**Enums**: `Role` (USER | MANAGER | ADMIN), `Plan` (FREE | PRO | ENTERPRISE), `UserStatus` (ACTIVE | SUSPENDED)

### 2. Asset Management (`Asset`, `Diagnostic`, `Evaluation`, `ScanScript`)

`Asset` represents a registered device/server. Each asset can have:
- Multiple `Diagnostic` scans (vulnerability analysis)
- Multiple `ScanScript` assignments (which scripts apply)
- Each `Diagnostic` can have many `Evaluation` results mapped to ISMS-P controls

### 3. Vulnerability Scanning (`ScanUpload`, `Vulnerability`, `Finding`, `ScanResult`)

- `ScanUpload` — Uploaded scan result files (diagnostic scripts output, Nmap, etc.)
- `Vulnerability` — CVE-level vulnerability records from scan analysis
- `Finding` — Normalized finding rows from KISA CIIP diagnostic scripts (v3.0)
- `ScanResult` — Linkage between scan uploads and ISMS-P controls (gap analysis bridge)

### 4. Compliance & ISMS-P (`ISMSControl`, `ISMSSpec`, `GapAnalysis`)

- `ISMSControl` — Master library of ISMS-P control items (80+ controls across management/protection/personal info domains)
- `ISMSSpec` — Per-user per-control operational spec status (operating status, evidence, review cycle)
- `GapAnalysis` — Annual gap analysis per control (status, score, remediation plan)
- `YearAssessmentFinalization` — Annual sign-off workflow with multi-approver support

### 5. Collaboration (`Organization`, `OrganizationMember`, `OrganizationInvitation`)

Multi-tenant team support with hierarchical roles: OWNER → ADMIN → MEMBER → VIEWER → AUDITOR.

### 6. Training (`TrainingVideo`, `UserTrainingProgress`, `TrainingReview`)

Training video library with per-user progress tracking and review system.

---

## Schema Conventions

### Naming
- **Models**: PascalCase, singular (e.g., `ScanUpload`, `GapAnalysis`)
- **Fields**: camelCase (e.g., `userId`, `createdAt`)
- **Enums**: PascalCase (e.g., `Role.ADMIN`, `Plan.ENTERPRISE`)
- **Table names**: Default Prisma (model name) unless `@@map` is specified
- **Map'd tables**: `scan_uploads`, `notifications`, `subscriptions`, `diagnostic_runs`, `kisa_controls`, `findings`, `network_topologies`, `training_videos`, `user_training_progress`, `page_access_overrides`

### Indexing
- **Foreign keys**: Always indexed (`@@index([userId])`, etc.)
- **Unique constraints**: Business-level uniqueness enforced (`@@unique([provider, providerAccountId])`)
- **Query patterns**: Composite indexes for common query filters (e.g., `@@index([userId, isRead])` on Notification)

### Relations
- **Cascade deletes**: Foreign relations cascade on User delete (the user is the root entity)
- **Optional relations**: Marked with `?` suffix (e.g., `approvedById String?`)
- **Implicit M2M**: GapAnalysis ↔ UnifiedReport uses Prisma implicit join table

### Timestamps
- **Required**: `createdAt DateTime @default(now())`
- **Required** (for mutable entities): `updatedAt DateTime @updatedAt`

---

## Migration Strategy

| Approach | Use Case |
|----------|----------|
| `prisma db push` | Development — fast iteration, data-loss risk |
| `prisma migrate dev` | Development — creates migration files, preserves data |
| `prisma migrate deploy` | Production — applies pending migrations |

**Current state**: Baseline migration `0_init` has been created and marked as applied. The database is in sync with `prisma/schema.prisma`. Future schema changes should use `prisma migrate dev` to create proper migration files.

---

## Seed Data Flow

```
prisma db push / migrate
       ↓
prisma generate
       ↓
npm run seed:admin           → Admin user (admin@certsecuaudit.com)
npm run seed:compliance       → ISMS-P control items (80+ controls)
npm run seed:vuln-mappings    → Vulnerability-to-control mappings
npm run seed:scripts          → Diagnostic scan script definitions
npm run seed:kisa-controls    → KISA CIIP 2026 control master table
npm run seed:feature-flags    → Feature flags configuration
```

**Seed order**: Any order after `prisma generate`. Idempotent (skips existing records).

---

## Future Considerations (CER-6+)

- **Core product domain models** — Blocked on CER-6 (product definition from CEO)
- **Analytics/materialized views** — For dashboard aggregation performance
- **Soft delete pattern** — Currently no consistent soft-delete strategy
- **Audit log retention** — ActivityLog needs retention policy for production
- **Prisma 7 upgrade** — Current version 5.22.0; major version 7.x available
