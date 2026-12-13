# CERT SecurityAI Lab — Launch Checklist

## Pre-Launch (필수)

### 환경/보안
- [ ] `NEXTAUTH_SECRET` 강력한 값으로 교체 (openssl rand -base64 32)
- [ ] `NEXT_PUBLIC_SITE_URL` / `NEXTAUTH_URL`을 실제 도메인으로 설정 (https://)
- [ ] (PayPal 사용 시에만, `PAYMENT_METHODS=bank,paypal`) `PAYPAL_SKIP_VERIFICATION=false` 확인
- [ ] (PayPal 사용 시에만) `PAYPAL_MODE=live` + 실계정 자격증명 (`PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`)
- [ ] (PayPal 사용 시에만) `PAYPAL_WEBHOOK_ID` 설정 + PayPal Developer Dashboard에 웹훅 등록 (`/api/webhooks/paypal`)
- [ ] (기본값 계좌이체) `PAYMENT_METHODS=bank` + `PLAN_PRO_PRICE_KRW`/`BANK_TRANSFER_*` 실값 설정 (미설정 시 계좌이체 신청 거부됨)
- [ ] `SMTP_*` 설정 (이메일 인증·비밀번호 재설정)
- [ ] `CLIENT_URL`을 프로덕션 도메인으로 설정
- [ ] `UPLOAD_DIR` 설정 (Docker: `/app/uploads/evidence`)
- [ ] `DATABASE_URL` 프로덕션 DB 연결
- [ ] `GOOGLE_GENERATIVE_AI_API_KEY` (AI 분석)
- [ ] `YOUTUBE_API_KEY` (교육 채널 피드)
- [ ] `OMODEPS_URL` (로컬 모델 fallback, 선택)
- [ ] `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` (관리자 알림, 선택)
- [ ] `NVD_API_KEY` (CVE 검색, 선택)
- [ ] `REDIS_URL` (다중 인스턴스 운영 시, 선택)

### 데이터/계정
- [ ] 관리자 계정 생성 (`scripts/seed-admin.ts` 또는 `reset-login-admin-once.ts`)
- [ ] 시드 데이터 적용 (compliance items, kisa controls, vuln mappings, scripts, feature flags)
- [ ] pgvector 확장 + 통제항목 임베딩 테이블 (`psql < scripts/ensure-pgvector.sql` 후 `npx tsx scripts/backfill-control-embeddings.ts --apply`, 비파괴·멱등 — bge-m3 권장, `OMODEPS_EMBED_MODEL=text-embedding-bge-m3`)
- [ ] (선택) 격리 스캔 워커: `docker compose --profile scanner up -d redis scanner` 후 `/grc` → 외부 스캔 (Enterprise)
- [ ] (선택) 모니터링: `docker compose --profile monitoring up -d prometheus grafana` → Grafana :3012 (PROMETHEUS_PORT/GRAFANA_PORT로 변경 가능) (지표: `/api/metrics`, admin 비밀번호 `GRAFANA_ADMIN_PASSWORD`)
- [ ] (선택) 법령 개정 감시 cron: `0 9 * * * cd /path/to/audit2microsaas && docker compose exec -T app npx tsx scripts/law-watch.ts`
- [ ] 조직 백필 (`scripts/backfill-organizations.ts` — dry-run 확인 후 `--apply`, 비파괴·멱등)
- [ ] pgvector 확장 + 통제항목 임베딩 테이블 (`psql < scripts/ensure-pgvector.sql` 후 `npx tsx scripts/backfill-control-embeddings.ts --apply`, 비파괴·멱등)
- [ ] DB 백업/복구 계획 수립

### 기능 검증
- [ ] 회원가입 → 이메일 인증 → 로그인 흐름
- [ ] 비밀번호 재설정 흐름
- [ ] 자산 등록 → 진단 스크립트 다운로드 → 결과 업로드 → AI 분석
- [ ] Gap 분석 / 운영명세서 / 위험분석 (Pro 플랜)
- [ ] PDF 보고서 생성 (Pro 플랜)
- [ ] 플랜 업그레이드 → PayPal 결제 → 웹훅/캡처 → 자동 활성화
- [ ] 결제 거래ID 제출 → 관리자 승인 → 활성화 (정적 링크 모드)
- [ ] 관리자 페이지 (사용자/구독/공지/문의 관리)
- [ ] 증빙자료 업로드·다운로드 (인증된 사용자만)
- [ ] 온라인 교육 채널 피드

### 인프라/운영
- [ ] Docker Compose 빌드 (`docker compose up -d --build`)
- [ ] `/api/health` 모니터링 연결
- [ ] 로그/에러 트래킹 (Sentry 등) 연결 (선택)
- [ ] `docker compose down -v` 사용 금지 (볼륨 삭제)
- [ ] 레이트리밋 (Redis) 다중 인스턴스 운영 시 설정

### 보안/SEO
- [ ] `/robots.txt` 접근 확인
- [ ] `/sitemap.xml` 접근 확인
- [ ] Open Graph 메타데이터 (소셜 공유 시 미리보기)
- [ ] HTTPS 적용
- [ ] `PAYPAL_SKIP_VERIFICATION=false` (웹훅 서명 검증 활성화)
- [ ] `eslint.ignoreDuringBuilds: true` 정책 재검토 (CI에서 lint 실행)

### 품질 게이트
- [ ] `npm run build`(서버 타입검사) + `npm run web:build` 통과
- [ ] `npm test` 통과
- [ ] lint 스크립트 없음(eslint 미설정) — 품질 관문은 타입검사+테스트
- [ ] `tsc --noEmit`(서버·웹) 통과

## Post-Launch (권장)
- [ ] Sentry (또는 동등) 에러 트래킹 도입
- [ ] 구조화 로깅 도입
- [ ] Redis 기반 분산 레이트리밋 (다중 인스턴스)
- [ ] 디자인 시스템 토큰 통합 (하드코딩 색상 제거)
- [ ] E2E 테스트 (Playwright/Cypress) 도입
- [ ] 결제 자동화 UX 완성 (return URL 처리, 상태 폴링)
- [ ] 관리자 대시보드 KPI 모니터링
