# CERT SecurityAI Lab — Agent Guidelines

## Stack & Runtime
- **Vite 8 React SPA** in `web/` (dev port 3002, `npm run web:build` → `web/dist`) + **Hono API server** in `server/` (dev port 3003, `tsx watch`). Next.js는 제거됨(`next.config.mjs`, `src/app/api/*`, `src/middleware.ts` 없음).
- npm workspaces: root, `web`, `server`. 루트 `npm run dev`는 서버만 기동. Docker Compose 호스트 포트 3011, `docker/entrypoint.sh`는 `prisma migrate deploy` 후 필요 시 `prisma db push --skip-generate`.
- DB: PostgreSQL + Prisma 5(`prisma/schema.prisma`). 서버는 `server/src/lib/prisma.ts`, 화면 쪽은 `src/lib/prisma.ts`. 마이그레이션: `prisma/migrations/`, 변경 후 `npx prisma generate`.
- Auth: 자체 JWT(`server/src/lib/session.ts`, 쿠키 `certlab_session`, 30일) + 전환기 NextAuth JWE 브리지(`server/src/lib/nextauth-bridge.ts`). `src/lib/auth-client.tsx`가 화면 세션 훅.
- AI: `server/src/lib/ai.ts`, `llm-gateway.ts` (Gemini, 키 없으면 로컬 대체). 요금제: `server/src/lib/plan-guard.ts`.
- Tests: Jest 30 + jsdom, `@/ -> src/`, 서버 코드는 Node 환경 주석(`@jest-environment node`)으로 직접 검증. `jest.polyfills.js`가 TextEncoder 보충.

## Commands (verified)
- `npm test` (전체), `npm --prefix server run typecheck`, `npx tsc --noEmit -p web/tsconfig.json`, `npm run web:build`.
- `npm run db:push` / `npx prisma migrate deploy` / `npx prisma generate`.
- Seeds: `npm run seed:admin|seed:compliance|seed:vuln-mappings|seed:scripts|seed:kisa-controls|seed:feature-flags`.
- `npx tsx scripts/migrate-workspace.ts` (모의 실행 기본, `--apply` 필요), `npx tsx scripts/backfill-organizations.ts` (동일).
- ❌ `npm run lint` 스크립트 없음 — CI에서도 제거됨. 품질 관문은 타입검사+테스트.

## Structure
- `web/src/App.tsx`: react-router 라우트 정의. `src/app/(app)/...`, `src/app/admin/...`, `src/app/auth/...`의 `page.tsx`를 lazy import.
- `server/src/routes/*`: Hono REST 핸들러, `server/src/index.ts`의 `ROUTES` 표에 마운트.
- `server/src/middleware/auth.ts`: `requireSession` — JWT 서명 + 매 요청 DB 상태(정지/역할/플랜/비밀번호 지문) 확인, Bearer 에이전트 키도 허용.
- UI: `src/components/ui/*`, `src/app/(app)/ui/*`, `src/components/security/*`(이 영역은 아직 브라우저 스토어 기반 — 아래 잔여 이원화 참고).
- 정적 SEO 산출물: `web/index.html`(OG/canonical/favicon), `web/public/{favicon.svg,logo.svg,robots.txt,sitemap.xml}`.

## Auth / Access / Plan Gates
- 공개: `/`, `/auth/*`, `/pricing-comparison`, `/privacy`, `/terms`, `/notices`, `/inquiry*`, `/contact*`, `/training`(일부), `/api/health`, `/api/webhooks/*`.
- 로그인 필요: 그 외 전 경로. `emailVerified === null` → `/auth/verify-email`, `mustChangePassword` → `/auth/update-password`.
- `/admin/*`: `role=ADMIN` 또는 `canInitiateIsmsReview`. `/api/admin/*`은 ADMIN 우선(정의서 표 준수).
- PRO 게이트: `/gap`, `/manual`, `/risk-assessment`, `/scan/results`, `/reports` 및 관련 API. Free 한도(자산 3, 월 진단 5)는 `server/src/lib/plan-guard.ts`.
- 비밀번호 변경 시 기존 토큰 폐기: 토큰의 `pwd` 지문(shasum of bcrypt hash)을 매 요청 DB 해시와 비교. `sessionVersion` 컬럼 없음.
- 에이전트 키(F-306): `POST /api/agent-keys`로 발급(원본 1회 표시), `GET` 목록(해시/원본 미노출), `DELETE` 폐기. `AgentApiKey` 테이블에 sha256 해시만 저장, `Authorization: Bearer cslab_...`로 인증.
- 인증 요청 제한 10/15분, 업로드 20/1h, scan POST 10/1m, 기본 100/1m (`server/src/lib/rate-limit.ts`, `REDIS_URL` 설정 시 분산 카운터).

## Domain Notes
- 진단 단일 원본: `server/src/lib/diagnosis-catalog.ts`. 저장 경로 `ScanUpload → ScanResult → Vulnerability`를 한 트랜잭션으로 처리. 유형은 UNIX/WINDOWS/NETWORK/DATABASE/SECURITY/CLOUD/PC/WEB/ETC.
- `/diagnosis` 통합 화면, `/scan`은 리다이렉트. 점검 스크립트 단일 원본 `web/public/audit/`.
- 결제: 계좌이체 우선(`PAYMENT_METHODS=bank` 기본). `PLAN_PRO_PRICE_KRW`/`BANK_TRANSFER_*` 미설정 시 신청 거부. PayPal은 `PAYMENT_METHODS=bank,paypal`로 재활성화.
- 조직 범위: `organizationId`는 실제 `Organization.id`, `tenantId`/스토어의 `org_*`는 가짜 별칭. `server/src/lib/tenancy.ts`의 `resolveWorkspace`/`workspaceWhere`/`canWrite`가 기준(중복 구현 `src/lib/grc/tenancy.ts` 있음).
- 해결된 보안 이슈: 인증 레이트리밋, 세션 매 요청 DB 확인, 비밀번호 변경 토큰 폐기, 데모 덮어쓰기 차단, 미진단 점수 제외, 취약 의존성 다수 갱신.

## Config
- 환경변수 템플릿: `.env.example`, `.env.docker.example`. 핵심: `DATABASE_URL`, `AUTH_SECRET`/`NEXTAUTH_SECRET`, `NEXT_PUBLIC_SITE_URL`(현재 정적 HTML에 반영되지 않음 — 도메인 변경 시 `web/index.html`·`web/public/*` 직접 수정), `UPLOAD_DIR`, `GOOGLE_GENERATIVE_AI_API_KEY`, `YOUTUBE_API_KEY`/`GOOGLE_API_KEY`, `PAYMENT_METHODS`, `PLAN_PRO_PRICE_KRW`, `BANK_TRANSFER_*`, `REDIS_URL`, `NVD_API_KEY`.
- `.env`는 gitignored. 시크릿 커밋 금지.
- `eslint` 미설정 → 린트 단계 없음. `npm audit` 잔여 high 2건은 `exceljs`/`unzipper`(코드는 xlsx 쓰기 전용이라 읽기 경로 미사용; 해결책이 3.4.0 다운그레이드뿐이라 보류).

## Known Remaining Work (기획서 기준) — 2026-12-13 완료
- 이원화 해소: 변환 레이어 `src/lib/security-converters.ts`(ID 가역 변환 + 산식 3종 스케일 변환) + 서버 클라이언트 `src/lib/security-server.ts`를 만들고, 위험·체크리스트·SoA(Gap)·취약점 보고서·통합 보고서 패널을 서버 정규화 모델 우선(실패 시 스토어 폴백)으로 전환. 자산 등록·스캔 인제스트·승인 자동화·AI 콘솔 패널은 스토어 기반(서버 워크스페이스 동기화 유지).
- 조직 공유 자산: `resolveUserOrgIds`/`assertAssetAccess`로 assets DELETE/counts/PATCH·diagnosis·scan·network-diagram까지 소속 조직 범위 판정 완료.
- 기준 버전 관리(F-502): `standardVersion`/`effectiveFrom` + `/versions`·`/diff`·`?version=`. 상시 점검(F-506): `ISMSControl.isAlwaysOn` + `?alwaysOn=true`·`GET /always-on`·생성/수정 필드. 심사 패키지(F-507): `server/src/lib/audit-package.ts` + `/api/grc/evidence` 다운로드. 통제항목 자동 매핑: `server/src/lib/control-mapping.ts` + `POST /api/compliance/auto-map`(VulnISMSMapping 정확 일치→키워드 폴백, 읽기 전용).
- 이관 확장: `planRiskMigration`·`planChecklistMigration`(GapAnalysis upsert)·`planApprovalMigration`(신규 `ApprovalRequest` 모델+마이그레이션 5) 추가, `scripts/migrate-workspace.ts`가 위험·체크리스트·승인까지 적용(모의 실행 기본).
- P2 해소: 8~11px 잔존 0건(최소 12px), UI hex 직접 입력 0건(토큰 `var(--*)`·심각도 팔레트 변수로 교체; 이메일 HTML·보고서 템플릿 `:root` 정의부는 독립 문서라 리터럴 유지), 1,500줄 초과 화면 분리 완료(보고서 1494·위험분석 1455·마이페이지 712행 + 추출 파일들).
- 운영자 보류(코드 완료와 별개): 결제 값(`PLAN_PRO_PRICE_KRW`/`BANK_TRANSFER_*`) 설정, 배포, 실제 PG 마이그레이션 적용(`prisma migrate deploy`로 4·5 포함), 시드·백필 실행.

## Deployment
- 정식 배포: GitHub `main` 푸시 → Vercel 자동 배포. 배포 상태 확인은 `npx vercel inspect https://certsecurityai-lab.vercel.app`.
- 로컬 Docker 컨테이너 기동·재빌드 금지 (사용자 지시). 부득이 `docker compose down` 할 때도 볼륨 삭제(`-v`) 금지.

## Response Style
- 결론 우선, 불릿/표 활용, 인사말·맺음말 생략. 파괴적 명령·DB 변경·외부 전송 전 승인 요청.
