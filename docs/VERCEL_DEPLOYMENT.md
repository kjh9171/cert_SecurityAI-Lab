# Vercel 배포 가이드

CERT SecurityAI Lab 을 Vercel 에 배포하기 위한 설정입니다.

## 1. 구성 요약

| 구성요소 | Vercel 환경 |
|---|---|
| 앱 런타임 | Vite SPA + Hono API · Node.js 24 |
| DB | PostgreSQL (Neon / Supabase / Vercel Postgres 등 외부 관리형) |
| 증적자료 저장 | Vercel Blob **private** 스토어 (`EVIDENCE_BLOB_READ_WRITE_TOKEN`) |
| 공지 첨부 저장 | Vercel Blob public 스토어 (`BLOB_READ_WRITE_TOKEN`) |
| 레이트리밋 | (선택) Upstash Redis 등 `REDIS_URL` |
| 파일 시스템 | 서버리스에서는 읽기 전용 → `UPLOAD_DIR` 대신 Blob 사용 |

> Next.js는 제거되었습니다. 실제 배포는 `vercel.json`의 `web`(Vite) + `server`(Hono) 두 프로젝트로 이루어지며, Docker는 `Dockerfile`이 `web/dist`를 복사합니다.

## 2. 사전 준비

1. **PostgreSQL**: Database URL 2개를 준비합니다.
   - `DATABASE_URL`: 앱 런타임용 **pooled** URL (Neon `-pooler` 호스트 + `pgbouncer=true&connection_limit=1`)
   - 마이그레이션용 **direct** URL (Prisma CLI 실행 시에만 사용, Neon `-pooler` 없는 호스트)
   - Neon URL 에 `channel_binding=require` 가 포함되면 연결 오류(P1013 등) 시 제거합니다.
2. **Vercel Blob**:
   - 증적자료용 **private** 스토어 생성 → `EVIDENCE_BLOB_READ_WRITE_TOKEN`
   - 공지 첨부용 **public** 스토어 생성 → `BLOB_READ_WRITE_TOKEN`
   - 스토어가 하나뿐이라면 증적자료에는 private, 공지 첨부에는 public 접근이 모두 필요하므로 두 개를 권장합니다.
3. (선택) Redis: 다중 인스턴스 레이트리밋을 위해 Upstash 등의 `REDIS_URL`.

## 3. 환경 변수

Vercel 프로젝트 → Settings → Environment Variables 에 등록합니다.

### 필수

| 변수 | 설명 |
|---|---|
| `DATABASE_URL` | PostgreSQL pooled 연결 문자열 |
| `NEXTAUTH_URL` | 배포 도메인 (예: `https://app.example.com`) |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL` | 공개 사이트 URL (SEO/OG/sitemap) |
| `CLIENT_URL` | 인증 메일 링크 base (배포 도메인) |
| `EVIDENCE_BLOB_READ_WRITE_TOKEN` | 증적자료 private Blob 토큰 |
| `BLOB_READ_WRITE_TOKEN` | 공지 첨부 public Blob 토큰 |

### 기능별 (필요 시)

`SMTP_HOST/PORT/USER/PASS/FROM`, `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY` 또는 `GOOGLE_API_KEY`,
`PAYPAL_*` (`NEXT_PUBLIC_PAYPAL_*`, `PAYPAL_WEBHOOK_ID`, `PAYPAL_MODE=live`), `REDIS_URL`,
`TELEGRAM_BOT_TOKEN/CHAT_ID`, `NVD_API_KEY`.

> `UPLOAD_DIR` 는 Vercel 에서 사용하지 않습니다 (Blob 토큰이 우선).

## 4. DB 마이그레이션

Vercel 빌드에서는 DB 마이그레이션을 실행하지 않습니다 (빌드가 DB에 의존하지 않도록). 배포 전/후에 직접 실행하세요.

```bash
# direct(비풀링) URL 사용
DATABASE_URL="postgresql://...direct..." npx prisma migrate deploy
```

- `prisma/migrations/0_init` + `prisma/migrations/1_sync_schema` (현재 스키마 동기화, pgvector 확장 포함)
- pgvector 를 지원하지 않는 DB 에서는 `1_sync_schema` 의 `CREATE EXTENSION vector` 가 실패할 수 있습니다.
  Neon/Supabase 또는 pgvector 가 설치된 PostgreSQL 을 사용하세요.

초기 데이터 시드 (운영 DB URL 로 로컬에서 실행):

```bash
DATABASE_URL="postgresql://...direct..." npx tsx scripts/seed-admin.ts
DATABASE_URL="postgresql://...direct..." npx tsx scripts/seed-compliance-items.ts
DATABASE_URL="postgresql://...direct..." npx tsx scripts/seed-kisa-controls.ts
DATABASE_URL="postgresql://...direct..." npx tsx scripts/seed-vuln-mappings.ts
DATABASE_URL="postgresql://...direct..." npx tsx scripts/seed-script-items.ts
DATABASE_URL="postgresql://...direct..." npx tsx scripts/seed-feature-flags.ts
```

GRC 임베딩 검색을 사용한다면 pgvector 확장과 임베딩 백필도 적용합니다 (pgvector 지원 DB 필요):

```bash
psql "$DIRECT_DATABASE_URL" < scripts/ensure-pgvector.sql
DATABASE_URL="..." npx tsx scripts/backfill-control-embeddings.ts --apply
```

## 5. Vercel 프로젝트 설정

`vercel.json` 이 **Vercel Services** 로 두 서비스를 정의합니다.

| 서비스 | root | framework | 공개 경로 |
|---|---|---|---|
| `web` | `web` | Vite | 그 외 모든 경로 (`/`) |
| `server` | `.` | Hono (Node) | `/api/*` |

- Vercel 프로젝트 → Settings → Build and Deployment → **Framework: Services**
- **Root Directory: 저장소 루트 (`./`)**
- Node.js Version: **24.x** (Vercel 지원 버전)
- 서비스는 각각 독립 빌드됩니다. `web`/`server` 서비스는 루트 의존성(Prisma Client 등)도
  설치합니다 (`npm install && npm --prefix .. install`).
- **서버 상대 import 는 반드시 `.js` 확장자를 붙입니다** (예: `import { prisma } from '../lib/prisma.js'`).
  Vercel 의 Hono 프리셋은 TypeScript 를 ESM 으로 출력하는데, 확장자가 없으면
  `ERR_MODULE_NOT_FOUND` 로 함수가 시작 즉시 실패합니다.

## 6. 파일 업로드 동작

- 증적자료 업로드/다운로드/삭제/심사 ZIP 은 `src/lib/evidence-storage.ts` 를 통해
  Blob 토큰이 있으면 Vercel Blob(private), 없으면 로컬 파일 시스템을 사용합니다.
- 공지 첨부는 `/api/upload/notice` → Vercel Blob(public) 을 사용합니다.
- **서버리스 요청 본문 제한**: Vercel Function 요청은 최대 **4.5MB** 입니다. 현재 증적(최대 10MB)·공지(최대 50MB) 업로드는 서버 라우트를 경유하므로 4.5MB 초과 파일은 Vercel 에서 413 이 됩니다. 큰 파일이 필요하면 `@vercel/blob/client` 의 client upload(`handleUpload`) 로 전환해야 합니다.

## 7. 배포 후 확인

- `GET /api/health` → `{ status: "ok", db: "up" }`
- `/` → Vite 포털 홈, `/dashboard` 딥링크 새로고침 확인
- 로그인 → 증적자료 업로드 → 다운로드 (Blob 토큰 동작 확인)
- `/admin/notices` 에서 첨부 업로드 (public Blob)
- PayPal 웹훅을 사용한다면 `https://<domain>/api/webhooks/paypal` 등록
- SMTP 설정 시 회원가입 인증 메일 수신 확인

## 8. 문제 해결

| 증상 | 원인/해결 |
|---|---|
| `FUNCTION_INVOCATION_FAILED` (모든 `/api/*`) | 서버 상대 import 의 `.js` 확장자 누락 여부 확인 (`ERR_MODULE_NOT_FOUND`). Vercel 함수 로그에서 첫 오류를 확인 |
| `PrismaClientInitializationError` | `DATABASE_URL` 확인. Vercel 빌드 로그에서 `prisma generate` 실행 여부 확인 |
| `Prisma engine not found` | `postinstall`/`build` 의 `prisma generate` 확인. `binaryTargets` 에 `rhel-openssl-3.0.x` 포함됨 |
| 413 Request Entity Too Large | Vercel 4.5MB 본문 제한 → 더 작은 파일 또는 client upload 전환 |
| 504 FUNCTION_INVOCATION_TIMEOUT | AI/스캔 장시간 작업. 플랜의 `maxDuration` 확인 (Hobby 는 최대 60초) |
| Blob `Access denied` | 증적자료에는 **private** 스토어 토큰 필요 |
| 로그인 후 콜백 오류 | `NEXTAUTH_URL` 이 실제 도메인과 일치하는지 확인 |
| 레이트리밋이 인스턴스마다 다름 | `server/src/lib/rate-limit.ts`가 인메모리 fallback 사용. 다중 인스턴스는 `REDIS_URL` 설정 필요 |
