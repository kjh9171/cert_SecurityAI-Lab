# QA 테스트 버그 수정 결과 보고서 (REPORT.md)

**작업:** SecuAudit AI Platform QA 보고서(v1.0) 기반 11개 버그 수정
**수행자:** 코서트(Kocert) — AI 개발 부장
**일자:** 2026-05-14

---

## 수행 결과

| 버그 ID | 심각도 | 작업 내용 | 상태 |
|---------|--------|----------|:----:|
| BUG-001 | 🔴 CRITICAL | 로그인 페이지 Forgot password 링크 추가 (`/forgot-password`) | ✅ |
| BUG-002 | 🔴 CRITICAL | 이용약관 페이지 신규 생성 (`src/app/terms-of-service/page.tsx`) | ✅ |
| BUG-003 | 🔴 CRITICAL | metadataBase fallback → `https://audit2microsaas.vercel.app` | ✅ |
| BUG-004 | 🟠 HIGH | og:url 도메인 → `https://audit2microsaas.vercel.app` | ✅ |
| BUG-005 | 🟠 HIGH | 브랜드 상수 파일 생성 (`src/lib/constants.ts`) | ✅ |
| BUG-006 | 🟠 HIGH | 토큰 유효 시간 24h 통일 (코드+정책 문서 4건) | ✅ |
| BUG-007 | 🟡 MEDIUM | 로그인 페이지 문구 → 친근한 UX 문구로 수정 | ✅ |
| BUG-008 | 🟡 MEDIUM | 데모 페이지 ISMS-P 114개 통제항목 표기로 수정 | ✅ |
| BUG-009 | 🟡 MEDIUM | CPO 직책 → "개인정보 보호 책임자(CPO)"로 변경 | ✅ |
| BUG-010 | 🔵 INFO | Twitter Card — BUG-003과 동시 해결 | ✅ |
| BUG-011 | 🔵 INFO | 데모 페이지 "준비 중" 배지 추가 | ✅ |
| **합계** | **11건 전부 해결** | | **✅ 11/11** |

## 검증 결과

| 항목 | 결과 |
|------|:----:|
| **빌드** | ✅ `✓ Compiled successfully` |
| **정적 페이지 생성** | ✅ 31/31 완료 (`/terms-of-service` 포함) |
| **TypeScript 타입 검사** | ✅ 통과 |
| **린트** | ✅ 통과 |

## 변경 파일 목록 (11개)

| 파일 | 변경 유형 |
|------|:--------:|
| `src/app/login/page.tsx` | 수정 — Forgot 링크 추가, UX 문구 개선 |
| `src/app/terms-of-service/page.tsx` | **신규 생성** — 이용약관 10개 조항 |
| `src/app/layout.tsx` | 수정 — metadataBase, og:url 프로덕션 URL |
| `src/app/demo/page.tsx` | 수정 — 통제항목 수 114개, 준비 중 배지 |
| `src/app/privacy-policy/page.tsx` | 수정 — CPO 직책 변경 |
| `src/app/cookie-policy/page.tsx` | 수정 — 토큰 만료 1h→24h |
| `src/app/api/auth/reset-password/route.ts` | 수정 — 토큰 만료 1h→24h |
| `src/lib/constants.ts` | **신규 생성** — 브랜드 상수 |
| `src/lib/resend-email.ts` | 수정 — 이메일 문구 1h→24h |
| `docs/PROJECT_COMPLETION_REPORT.md` | 수정 — 토큰 유효 6h→24h |
| `next.config.mjs` | 수정 — remotePatterns에 배포 도메인 추가 |
| `.env.example` | 수정 — NEXT_PUBLIC_APP_URL 배포 URL로 변경 |

## 발생 이슈 (Troubleshooting)
- 없음. 모든 수정이 정적 페이지/문서/문구 수준으로 안전하게 적용됨
- `Script generation failed` 경고는 기존 코드의 Dynamic API Route 특성으로 인한 것이며, 본 수정과 무관
