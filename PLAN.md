# QA 테스트 버그 수정 계획 (PLAN.md)

**목표:** SecuAudit AI Platform QA 보고서(v1.0) 기준 11개 버그 수정
**작성자:** 코서트(Kocert) — AI 개발 부장
**일자:** 2026-05-14

---

## 수정 파일 목록

| 버그 ID | 심각도 | 작업 내용 | 수정 파일 |
|---------|--------|----------|-----------|
| BUG-001 | 🔴 CRITICAL | Forgot password 링크 추가 (→ `/forgot-password`) | `src/app/login/page.tsx` |
| BUG-002 | 🔴 CRITICAL | 이용약관 페이지 신규 생성 | `src/app/terms-of-service/page.tsx` (신규) |
| BUG-003 | 🔴 CRITICAL | metadataBase 프로덕션 URL로 변경 | `src/app/layout.tsx` |
| BUG-004 | 🟠 HIGH | og:url 도메인 certlab.ai → vercel.app | `src/app/layout.tsx` |
| BUG-005 | 🟠 HIGH | 브랜드 네임 상수 파일 생성 및 register 페이지 통일 | `src/lib/constants.ts` (신규), `src/app/register/page.tsx` |
| BUG-006 | 🟠 HIGH | 토큰 유효 시간 3개 문서+코드 24h로 통일 | `src/app/api/auth/reset-password/route.ts`, `src/app/cookie-policy/page.tsx`, `src/app/privacy-policy/page.tsx`, `docs/PROJECT_COMPLETION_REPORT.md`, `src/lib/resend-email.ts` |
| BUG-007 | 🟡 MEDIUM | 로그인 페이지 UX 문구 수정 | `src/app/login/page.tsx` |
| BUG-008 | 🟡 MEDIUM | 데모 페이지 ISMS-P 통제항목 수 102→114 수정 | `src/app/demo/page.tsx` |
| BUG-009 | 🟡 MEDIUM | 개인정보처리방침 CPO 직책 수정 | `src/app/privacy-policy/page.tsx` |
| BUG-010 | 🔵 INFO | Twitter Card 이미지 (BUG-003과 동시 해결) | `src/app/layout.tsx` |
| BUG-011 | 🔵 INFO | 데모 페이지 미완성 기능 '준비 중' 배지 추가 | `src/app/demo/page.tsx` |
| 부수 작업 | — | next.config.mjs remotePatterns에 배포 도메인 추가 | `next.config.mjs` |
| 부수 작업 | — | .env.example NEXT_PUBLIC_APP_URL 기본값 배포 URL로 변경 | `.env.example` |

## 로직 흐름

### BUG-001: 로그인 페이지 Forgot 링크
- 비밀번호 입력 필드 아래에 `/forgot-password`로 연결되는 "비밀번호를 잊으셨나요?" 링크 추가

### BUG-002: 이용약관 페이지 생성
- privacy-policy 페이지와 동일한 UI 패턴으로 terms-of-service 페이지 작성
- 푸터 링크(`/terms-of-service`)와 경로 일치

### BUG-003+004+010: metadata 통합 수정
- `metadataBase` fallback: `https://certlab.ai` → `https://audit2microsaas.vercel.app`
- `openGraph.url`: `https://certlab.ai` → 상대경로 생략 (metadataBase 기반 자동생성)
- `next.config.mjs`: remotePatterns에 `audit2microsaas.vercel.app` 추가

### BUG-005: 브랜드 네임 통일
- `src/lib/constants.ts` 생성 — BRAND 객체로 브랜드명 중앙 관리
- constants.ts의 값을 모든 페이지에서 참조 (선택적 리팩토링)

### BUG-006: 토큰 유효 시간 통일 (기준: 24시간)
- **코드:** `reset-password/route.ts` 1h → 24h
- **코드:** `resend-email.ts` 이메일 문구 1시간 → 24시간
- **문서:** `cookie-policy/page.tsx` 1시간 → 24시간
- **문서:** `privacy-policy/page.tsx` (이미 24시간 — 수정 불필요)
- **문서:** `PROJECT_COMPLETION_REPORT.md` 6시간 → 24시간

### BUG-007: 로그인 페이지 문구
- 서브타이틀 "CERTLAB AI 보안 진단 플랫폼" → "보안 전문가가 아니어도 OK, 지금 시작하세요"
- 로그인 버튼 위에 환영 문구 추가

### BUG-008: 데모 페이지 통제항목 수
- "647개 점검 중 샘플 6개 표시" → "ISMS-P 114개 통제항목 기준 샘플 6개 표시"
- 요약 통계 영역에 ISMS-P 준수율 관련 문구 추가

### BUG-009: CPO 직책
- "AI 개발 부장" → "개인정보 보호 책임자 (CPO)"

### BUG-011: 데모 페이지 '준비 중' 배지
- 데모 페이지 상단에 "일부 기능은 준비 중입니다" 안내문 추가

---

## 보안 리스크
- 없음 (코드 변경 없이 정책 문서/문구/링크 수정만 포함)
- metadataBase 변경은 프로덕션 URL로 변경하므로 보안상 문제 없음
- .env.example에 배포 URL 명시는 일반적인 관행
