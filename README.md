# CERT SecurityAI Lab

KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼 — 취약점 진단, Gap 분석, 운영명세서, 위험분석, 통합 보고서를 자동화합니다.

**스택**: Next.js 14 (App Router) · React 18 · TypeScript · Tailwind · Prisma v5 · PostgreSQL 16 · NextAuth v4 · Gemini · PayPal

---

## 1. 빠른 시작 (Docker — 권장)

```bash
cp .env.docker.example .env
# .env 편집: NEXTAUTH_SECRET (openssl rand -base64 32), NEXT_PUBLIC_SITE_URL, NEXTAUTH_URL, SMTP_*, PayPal_*, AI 키
docker compose up -d --build

# 앱: http://localhost:3011  (APP_PORT 변경 가능, 컨테이너 내부 3001)
# 헬스: http://localhost:3011/api/health
# 로그: docker compose logs -f app
```

### Vercel 배포

Vercel(서버리스)에서는 로컬 파일 시스템 대신 PostgreSQL + Vercel Blob 을 사용합니다.

```bash
# 1) DB 마이그레이션 (direct URL)
DATABASE_URL="postgresql://...direct..." npx prisma migrate deploy

# 2) Vercel 환경 변수: DATABASE_URL, NEXTAUTH_URL, NEXTAUTH_SECRET,
#    NEXT_PUBLIC_SITE_URL, CLIENT_URL,
#    EVIDENCE_BLOB_READ_WRITE_TOKEN(private), BLOB_READ_WRITE_TOKEN(public)

# 3) Vercel 에 Git 연결 후 배포 (Framework: Next.js, Node 20, npm run build)
```

자세한 내용은 [`docs/VERCEL_DEPLOYMENT.md`](docs/VERCEL_DEPLOYMENT.md) 를 참고하세요.

시드 데이터 (선택):
```bash
docker compose exec app npx tsx scripts/seed-admin.ts
docker compose exec app npx tsx scripts/seed-compliance.ts
docker compose exec app npx tsx scripts/seed-kisa-controls.ts
docker compose exec app npx tsx scripts/seed-scripts.ts
docker compose exec app npx tsx scripts/seed-vuln-mappings.ts
docker compose exec app npx tsx scripts/seed-feature-flags.ts
```

## 2. 로컬 개발 (Docker DB 또는 외부 Postgres)

```bash
cp .env.example .env
npm install
npx prisma db push
npx prisma generate
npm run dev   # http://localhost:3001
```

## 3. 빌드·테스트

```bash
npm run lint
npm test
npm run build   # prisma generate && next build
```

## 4. 필수 환경 변수

| 변수 | 용도 | 비고 |
|---|---|---|
| `DATABASE_URL` | Postgres 연결 | Docker: `postgresql://postgres:postgres@db:5432/certlab?schema=public` |
| `NEXTAUTH_URL` | 인증 콜백 base | `http://localhost:3001` (dev), 프로덕션 도메인 |
| `NEXTAUTH_SECRET` | JWT 서명 | `openssl rand -base64 32` |
| `NEXT_PUBLIC_SITE_URL` | SEO (sitemap/robots/OG) | 프로덕션 도메인 |
| `UPLOAD_DIR` | 증빙자료 private 저장 경로 | Docker 기본 `/app/uploads/evidence` · Vercel 에서는 Blob 토큰 사용 |
| `EVIDENCE_BLOB_READ_WRITE_TOKEN` | 증적자료 Vercel Blob (private) | Vercel 배포 시 권장 |
| `BLOB_READ_WRITE_TOKEN` | 공지 첨부 Vercel Blob (public) | Vercel 배포 시 필요 |
| `GOOGLE_GENERATIVE_AI_API_KEY` | AI 분석 | 없으면 룰 기반 fallback |
| `YOUTUBE_API_KEY`/`GOOGLE_API_KEY` | 교육 채널 피드 | 선택 |
| `PLAN_PRO_PRICE_USD` | Pro 가격 (USD) | 기본 49 |
| `NEXT_PUBLIC_PAYPAL_PRO_PAYMENT_URL` | Pro 결제 링크 (정적) | PayPal.me / 정적 링크 |
| `NEXT_PUBLIC_PAYPAL_ENTERPRISE_PAYMENT_URL` | Enterprise 결제 링크 | 보통 `/contact` |
| `PAYPAL_CLIENT_ID` / `PAYPAL_CLIENT_SECRET` | PayPal Orders API | 설정 시 자동 캡처/검증 활성화 |
| `PAYPAL_MODE` | `sandbox`/`live` | 프로덕션: `live` |
| `PAYPAL_WEBHOOK_ID` | 웹훅 서명 검증 | 프로덕션 필수 |
| `PAYPAL_SKIP_VERIFICATION` | 웹훅 검증 우회 | **프로덕션에서 true 금지** |
| `SMTP_HOST/PORT/USER/PASS/FROM` | 이메일 인증·비밀번호 재설정 | 미설정 시 가입 즉시 인증 처리 (dev 편의) |
| `CLIENT_URL` | 인증 메일 링크 base | `http://localhost:3001` |
| `REDIS_URL` | 분산 레이트리밋 (선택) | 미설정 시 인메모리 fallback |
| `TELEGRAM_BOT_TOKEN`/`TELEGRAM_CHAT_ID` | 관리자 알림 (선택) | |
| `NVD_API_KEY` | CVE 검색 (선택) | |
| `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_CLIENT_ID/SECRET` | OAuth (선택) | |

## 5. PayPal 결제 흐름 (중요)

- **정적 링크 모드** (`PAYPAL_CLIENT_ID` 미설정): settings에서 업그레이드 신청 → 정적 PayPal 링크 → 결제 → 사용자가 거래ID 제출 → 관리자 승인 (verifyCapture로 서버 검증).
- **자동 모드** (`PAYPAL_CLIENT_ID/SECRET` 설정): Orders v2 주문 생성 → `custom_id=userId:plan:subscriptionId` 귀속 → 결제 → 캡처 (POST `/api/payments/paypal/capture`) → 웹훅 (`PAYMENT.CAPTURE.COMPLETED`/`SALE.COMPLETED`) 자동 활성화.
- **웹훅 등록**: PayPal Developer Dashboard → Webhooks → `https://<domain>/api/webhooks/paypal` 등록, `PAYPAL_WEBHOOK_ID` 설정. 서명 검증은 fail-closed (검증 실패 시 거부).
- **프로덕션 전환**: `PAYPAL_MODE=live`, 실계정 자격증명, `PAYPAL_SKIP_VERIFICATION=false`.

## 6. 런칭 체크리스트

- [ ] `NEXTAUTH_SECRET` 강력한 값으로 교체
- [ ] `NEXT_PUBLIC_SITE_URL` / `NEXTAUTH_URL`을 실제 도메인으로 설정
- [ ] `SMTP_*` 설정 (이메일 인증·비밀번호 재설정)
- [ ] PayPal 실계정 자격증명 + 웹훅 ID + `PAYPAL_MODE=live`
- [ ] `PAYPAL_SKIP_VERIFICATION=false` 확인
- [ ] DB 백업/복구 계획 수립
- [ ] `docker compose down -v` 사용 금지 (볼륨 삭제)
- [ ] `/api/health` 모니터링 연결
- [ ] 관리자 계정 생성 (`scripts/seed-admin.ts` 또는 `reset-login-admin-once.ts`)
- [ ] 시드 데이터 (compliance items, kisa controls, vuln mappings, scripts)
- [ ] `npm run build` 통과 확인
- [ ] `npm test` 통과 확인
- [ ] 레이트리밋/Redis: 다중 인스턴스 운영 시 `REDIS_URL` 설정 (선택)

## 7. 주요 경로

- Vite SPA: `/spa` (`web/`, 기존 Next 클라이언트 페이지 재사용 · API는 Next 백엔드)
- 랜딩: `/` (mesh gradient + hero auth panel + workflow + features + notices)
- 앱: `/dashboard`, `/assets`, `/scan`, `/reports`, `/gap`, `/manual`, `/risk-assessment`, `/training`, `/checklist`, `/unified-report`, `/pricing`, `/settings`, `/my-page`, `/onboarding`
- 인증: `/auth/login`, `/auth/register`, `/auth/verify-email`, `/auth/reset-password`, `/auth/update-password`
- 공개: `/pricing-comparison`, `/contact`, `/inquiry`, `/notices`, `/terms`, `/privacy`, `/training`
- 관리자: `/admin/*` (role=ADMIN)
- API: `/api/health`, `/api/auth/*`, `/api/scan*`, `/api/payments/*`, `/api/webhooks/paypal`, `/api/uploads/evidence/*`, `/api/robots.ts`, `/api/sitemap.xml`

## 8. 디자인 시스템

- Tailwind tokens: `bg-base`, `bg-surface`, `bg-elevated`, `accent-cyan`, `text-primary`, `border-line`, `shadow-card`, `shadow-popover` 등
- CSS variables: `--bg-*`, `--accent-*`, `--text-*`, `--border-*` (globals.css)
- 폰트: Inter + Noto Sans KR (sans), JetBrains Mono (mono) — `next/font` 적용
- 랜딩: mesh gradient + glass-premium + Reveal 애니메이션
- 앱: AppSidebar + TopBar + CommandPalette (⌘K)

## 9. 운영 참고

- 기본 dev 포트: 3001 (`npm run dev`), Docker 기본 호스트 포트: 3011
- Prisma: 스키마 변경 후 `db push` + `generate` (Docker 앱은 시작 시 `db push` 수행)
- 증빙자료: `POST /api/upload/evidence` → private 저장, `GET /api/uploads/evidence/[...path]`로 인증된 사용자만 열람
- 관리자 초기화: `scripts/reset-login-admin-once.ts` (파괴적, `DATABASE_URL` 필요)
- AGENTS.md: 코드베이스 작업 시 참고 (auth/plan/rate-limit gate 정리)
