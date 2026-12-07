# Vite SPA (web)

Next.js 앱(`../src`)의 **클라이언트 페이지를 그대로 재사용**하는 Vite React SPA입니다.
Next 앱은 API/인증/DB 백엔드 역할로 유지됩니다.

## 왜 이 구조인가

- 페이지 56개 중 54개가 이미 `'use client'` 컴포넌트이고, 페이지에서 Prisma를 직접 호출하지 않습니다.
- 따라서 페이지를 복사하지 않고 `next/link`, `next/navigation`, `next-auth/react`, `next/dynamic`만
  shim(`src/shims/`)으로 대체하면 Vite에서 그대로 렌더링할 수 있습니다.
- 서버 라우트(`/api/*`), NextAuth, 미들웨어, Prisma는 기존 Next 앱이 계속 담당합니다.

## 실행

```bash
# 터미널 1 - API/인증 백엔드 (Next, :3001)
npm run dev

# 터미널 2 - Vite SPA (:3002)
npm run web:install   # 최초 1회
npm run web:dev
```

- SPA: http://localhost:3002
- `/api/*` 요청은 Vite dev proxy 로 `http://localhost:3001` 에 전달됩니다.
- 프록시 대상 변경: `API_PROXY_TARGET=http://... npm run web:dev`

## 빌드

```bash
npm run web:build   # web/dist
```

## 구조

| 경로 | 역할 |
|---|---|
| `src/App.tsx` | React Router 라우트 정의 (공개/앱/관리자) |
| `src/shims/next-link.tsx` | `next/link` → React Router `Link` |
| `src/shims/next-navigation.ts` | `useRouter`, `usePathname`, `useSearchParams`, `useParams` |
| `src/shims/next-auth-react.tsx` | `useSession`, `signIn`, `signOut`, `SessionProvider`, `getSession` (NextAuth REST API 사용) |
| `src/shims/next-dynamic.tsx` | `next/dynamic` → `React.lazy` |
| `tailwind.config.ts` | 루트 디자인 시스템(`../tailwind.config.ts`) 재사용 |
| `src/index.css` | `next/font` CSS 변수 대체 |

## Vercel 배포

별도 프로젝트가 아니라 **기존 Next 배포에 통합**됩니다 (`/spa` 경로).

- 루트 `vercel.json` 이 설치/빌드 명령을 지정합니다.
  - install: `npm install && npm --prefix web install`
  - build: `npm run web:build:integrated && npm run build`
- `scripts/build-spa.mjs` 가 `VITE_BASE=/spa/` 로 SPA 를 빌드해 `public/spa` 에 복사합니다.
- Next rewrites 가 `/spa/*` 딥링크를 `public/spa/index.html` 로 폴백합니다.
- SPA 와 API 가 같은 도메인이라 NextAuth 쿠키/CSRF 가 그대로 동작합니다.
- 미들웨어는 `/spa` 를 공개 경로로 허용하고, SPA 내부에서 세션 기반으로 보호합니다.

로컬에서 통합 빌드 확인:

```bash
npm run web:build:integrated
npm run dev   # http://localhost:3001/spa
```

## 남은 작업

- 페이지별 런타임 검증 (인증 후 대시보드/관리자 화면)
- `next/image` 등 미사용 Next API 추가 shim 필요 시 대응
- 번들 코드 스플리팅 (현재 단일 청크 ~1.86MB)
- 페이지를 점진적으로 Next 의존성 없는 컴포넌트로 리팩토링
