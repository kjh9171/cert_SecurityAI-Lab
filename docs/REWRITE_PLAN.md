# Vite + 경량 백엔드 재설계안

> 목표: Next.js 의존을 제거하고 **Vite SPA + 경량 API 서버** 구조로 전환한다.
> 전환 기간에는 기존 Next 앱을 유지하고, API 단위로 트래픽을 옮기는 **strangler** 방식을 사용한다.

## 1. 최종 구조

```
.
├─ web/                     # Vite + React SPA (프론트엔드)
│  └─ src/
│     ├─ pages/             # Next 페이지에서 이관한 라우트 컴포넌트
│     ├─ features/          # 도메인별 UI + api client
│     ├─ layouts/           # AppLayout / AdminLayout
│     └─ shims/             # 전환기 한정 next/* 호환 레이어 (최종적으로 제거)
├─ server/                  # 경량 API 서버 (Hono, Node runtime)
│  └─ src/
│     ├─ index.ts           # Hono app + 미들웨어
│     ├─ middleware/        # auth, plan, rbac, rate-limit, error
│     ├─ routes/            # auth, users, assets, scans, reports, gap, ...
│     ├─ lib/               # prisma, jwt, password, storage, paypal
│     └─ services/          # 기존 src/lib 의 도메인 로직 이관
├─ packages/shared/         # 공용 타입 + zod 스키마 (web/server 공유)
├─ prisma/                  # 기존 스키마 유지 (DB 재사용)
└─ vercel.json              # Services: web(/) + server(/api)
```

핵심 원칙:

- **DB 스키마는 그대로 재사용**한다 (`prisma/schema.prisma`). 데이터 마이그레이션 없이 애플리케이션 계층만 교체한다.
- 프론트와 백엔드는 `packages/shared` 의 타입/검증 스키마만 공유한다.
- `next/*` shim 은 전환기 동안만 유지하고, 페이지 이관이 끝나면 삭제한다.

## 2. 백엔드 설계 (Hono)

Hono 를 선택하는 이유: Vercel Node 런타임에서 단일 엔트리로 동작하고, 미들웨어 조합이 가볍다.

```ts
// server/src/index.ts (개념)
const app = new Hono();
app.use('*', requestId());
app.use('*', errorHandler());
app.use('/api/*', rateLimit());
app.route('/api/auth', authRoutes);
app.route('/api/assets', assetRoutes);
...
```

### 인증 (NextAuth 대체)

| 항목 | 설계 |
|---|---|
| 세션 | HS256 JWT, HttpOnly + Secure + SameSite=Lax 쿠키 (`certlab_session`) |
| 서명 키 | `AUTH_SECRET` (미설정 시 `NEXTAUTH_SECRET` 재사용) |
| 클레임 | `sub`, `role`, `plan`, `emailVerified`, `mustChangePassword`, `isSecurityOfficer`, `canInitiateIsmsReview`, `iat`, `exp` |
| 갱신 | `/api/auth/session` 호출 시 1시간 경과 또는 만료 임박이면 DB 재조회 후 재발급 |
| 비밀번호 | `bcryptjs` (기존 해시 호환) |
| CSRF | SameSite=Lax + 변경 요청에 `X-Requested-With: XMLHttpRequest` 검증 |
| OAuth | Google/GitHub 는 후속 단계 (현재 credentials 우선) |
| 정지 계정 | 로그인/세션 갱신 시 `status=SUSPENDED` 차단 |

### API 권한

- `requireAuth`: 세션 필수
- `requirePlan('PRO'|'ENTERPRISE')`: 플랜 게이트
- `requireRole('ADMIN')` / `requireAdminOrIsmsReviewer`: RBAC
- 멀티테넌시: 모든 쿼리에 `userId` 또는 `organizationId` 스코프 강제

### 파일 저장

- `EVIDENCE_BLOB_READ_WRITE_TOKEN`(private) / `BLOB_READ_WRITE_TOKEN`(public)
- 미설정 시 로컬 FS (Docker 개발용) — 기존 `src/lib/evidence-storage.ts` 로직 이관

## 3. 프론트엔드 설계

- React Router 기반 라우트 트리 유지 (`web/src/App.tsx`).
- 페이지는 `src/app/**/page.tsx` 에서 `web/src/pages/**` 로 순차 이관.
- API 호출은 `web/src/lib/api.ts` 로 통합 (fetch wrapper, 401 시 세션 갱신, 에러 토스트).
- `useSession` 인터페이스는 유지하되 구현만 새 `/api/auth/session` 기반으로 교체.
- 디자인 시스템(Tailwind 토큰, `src/components/ui`)은 재사용한다.

## 4. 전환 전략 (무중단)

Vercel Services 라우팅을 API prefix 단위로 나눈다.

```json
"rewrites": [
  { "source": "/api/auth/(.*)",   "destination": { "service": "server" } },
  { "source": "/api/assets/(.*)", "destination": { "service": "server" } },
  { "source": "/api/(.*)",        "destination": { "service": "app" } },
  { "source": "/(.*)",            "destination": { "service": "web" } }
]
```

이관된 prefix 만 새 서버로 보내고, 나머지는 기존 Next API 가 처리한다.
각 단계는 독립 배포 가능하며 롤백은 rewrite 한 줄 제거로 끝난다.

## 5. 단계별 계획

| 단계 | 내용 | 완료 기준 |
|---|---|---|
| Phase 0 | `server/` 스캐폴드, Hono + Prisma, health, 공용 타입 | ✅ `/api/health` 신규 서버 응답 |
| Phase 1 | 인증 이관 (login/logout/session/register/password) | 🔄 세션 브리지 완료 · OAuth/로그인 이관 진행 중 |
| Phase 2 | 자산·대시보드·사용자 프로필 | ✅ `assets`, `dashboard/*`, `notifications`, `user/profile`, `users/me` 이관 완료 |
| Phase 3 | 스캔·보고서 | 🔄 `scan`(GET/POST/upload/summary/from-checklist), `reports` 전체 이관 완료 · `scan/script` 남음 |
| Phase 4 | Gap·Manual·Risk·GRC | ✅ 전체 이관 완료 (`/api/gap*`, `/api/manual*`, `/api/isms-manuals`, `/api/grc/*`) |
| Phase 5 | Admin·결제·교육 | ✅ 전체 이관 완료 (Training, Payments, Admin 메인+하위) |
| Phase 6 | Next 제거 | 🔄 기타 API 그룹 이관 중 · `notices`, `contact/mine`, `inquiries`, `compliance`, `checklist`, `isms*`, `evaluations`, `network-diagram`, `cve/search`, `exchange-rate`, `users/me/stats`, `organizations`, `upload(s)`, `diagnostics`/`diagnose`, `change-password`, `webhooks/paypal`, `scripts`, 커스텀 `auth/*` ✅ · NextAuth 최종 전환 남음 |
| Phase 6 | Next 페이지/API 제거, shim 삭제 | `next` 의존성 제거 |

각 Phase 는 별도 세션으로 진행하는 것을 권장한다. Phase 6 에서야 `next` 패키지를 삭제한다.

## 6. 리스크

- **인증 회귀**: 이메일 인증·비밀번호 변경·플랜 갱신 등 NextAuth 콜백 로직이 여러 곳에 분산되어 있다. Phase 1 에서 통합 테스트를 먼저 만든다.
- **API 표면적**: `/api` 라우트가 100개 이상이다. prefix 단위 strangler 로 리스크를 제한한다.
- **파일 저장**: Vercel FS 는 비영구적이다. Blob 설정이 없는 환경은 Docker 로컬로 한정한다.
- **번들 크기**: 페이지 lazy 로딩을 유지한다.
