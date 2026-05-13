# 🚀 Project Plan: Audit2MicroSaaS Implementation

## 🎯 Goal
Implement a high-tech security auditing portal service as defined in the functional specification, focusing on a secure, scalable, and professional architecture using Next.js, Prisma, and OpenRouter AI.

## 🛠️ Phase 1: Foundation & Core Infrastructure (The "Skeleton")
- [ ] **Database Schema Completion**: Refine `prisma/schema.prisma` to include all necessary models (User, Admin, Payment, Board, Script, Report, Log, Document, etc.) based on the spec.
- [ ] **Authentication System**: Finalize NextAuth implementation with JWT and role-based access control (`ADMIN`, `USER`).
- [ ] **Middleware Setup**: Implement security middleware for API route protection and maintenance mode enforcement.
- [ ] **File Validation Engine**: Implement `lib/file-validator.ts` to enforce the strict upload policies (MIME type, size, extension).

## 🎨 Phase 2: Core User Experience (The "Body")
- [ ] **Dashboard Implementation**: Create the main dashboard with statistical cards and recent activity charts using Shadcn/UI and Lucide React.
- [ ] **Diagnosis Flow**: Build the file upload and progress tracking UI for server diagnostics (`/diagnose`).
- [ ] **Document Management**: Implement the document listing and viewing interface (`/documents`).

## ⚙️ Phase 3: Admin Control Center (The "Brain")
- [ ] **Admin Layout & API**: Create the specialized `AdminLayout` and implement all specified Admin APIs.
- [ ] **User & Script Management**: Build CRUD interfaces for user management and diagnostic script management.
/admin/scripts
- [ ] **System Maintenance Mode**: Implement the toggle functionality for maintenance mode.

## 🧠 Phase 4: AI Integration & Intelligence (The "Intelligence")
- [ ] **OpenRouter LLM Integration**: Integrate `gemma4:e2b` via OpenRouter for automated security report analysis.
- [ ] **Automated Report Generation**: Implement the backend logic to parse uploaded logs/files and generate structured findings.

## 💰 Phase 5: Monetization & Notification (The "Revenue")
- [ ] **PayPal Integration**: Implement the checkout flow and webhook handling for subscription payments.
- [ ] **Email Notifications**: Set up Resend integration for registration, password resets, and diagnostic results.

## ✅ Definition of Done
- [ ] All features pass TypeScript/Lint checks.
- [ ] API responses follow the `{error, code, message}` structure.
- [ ] UI adheres to the Dark Mode Slate-950 design system.
- [ ] Security requirements (Zod validation, JWT) are fully met.

---
*Status: 🟢 Planning Phase*
