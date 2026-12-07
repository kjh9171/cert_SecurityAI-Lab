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

## Vercel 배포 (Services)

Vercel **Services** 로 하나의 프로젝트에서 세 서비스를 함께 배포합니다.

```json
{
  "services": {
    "app": { "root": ".", "framework": "nextjs" },
    "web": { "root": "web", "framework": "vite" },
    "server": { "root": "server" }
  },
  "rewrites": [
    { "source": "/api/health", "destination": { "service": "server" } },
    { "source": "/api/(.*)", "destination": { "service": "app" } },
    { "source": "/_next/(.*)", "destination": { "service": "app" } },
    { "source": "/(.*)", "destination": { "service": "web" } }
  ]
}
```

- `web` 서비스가 루트(`/`)의 모든 사용자 페이지를 서빙합니다.
- `server` 서비스는 이관된 API(`/api/health`, 이후 `/api/auth` 등)를 담당합니다.
- `app` 서비스는 아직 이관되지 않은 Next API 와 `_next` 자산을 담당합니다.
- 같은 도메인이라 세션 쿠키가 그대로 동작합니다.
- `web`/`server` 서비스는 루트 `src`/Prisma Client 를 재사용하므로 설치 시 루트 의존성도 설치합니다.
- Vercel 프로젝트 설정: Framework **Services**, Root Directory **저장소 루트**.

로컬 개발:

```bash
npm run dev          # Next API 백엔드 (:3001)
npm run web:dev      # Vite SPA (:3002, /api 프록시)
npm run server:dev   # 새 Hono API (:3003)
```

## 남은 작업

- `next/image` 등 미사용 Next API 추가 shim 필요 시 대응
- 페이지를 점진적으로 Next 의존성 없는 컴포넌트로 리팩토링
- Next 페이지 라우트 제거 (SPA 전환이 안정화된 후)
