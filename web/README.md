# CERT SecurityAI Lab — Web (Vite SPA)

`../src` 의 공용 페이지·컴포넌트를 그대로 사용하는 Vite + React 18 SPA입니다. API는 `../server` 의 Hono 서버가 담당합니다.

## 실행

```bash
# 저장소 루트에서
npm install

# 터미널 1 — API (:3003)
npm run dev

# 터미널 2 — Web (:3002)
API_PROXY_TARGET=http://localhost:3003 npm run web:dev
```

- Web: http://localhost:3002
- `/api/*` 는 Vite 개발 프록시를 통해 Hono 서버로 전달됩니다.
- 프록시 대상 변경: `API_PROXY_TARGET=http://host:port npm run web:dev`

## 빌드

```bash
npm run web:build   # 결과물: web/dist
```

## 구조

| 경로 | 역할 |
|---|---|
| `src/main.tsx` | BrowserRouter, SessionProvider, SecurityProvider 마운트 |
| `src/App.tsx` | 공개·앱·관리자 라우트 정의 |
| `vite.config.ts` | `@/*` → `../src/*` 별칭, API 프록시, 빌드 설정 |
| `public/audit/` | KISA/CIS 진단 스크립트 배포본 |

루트 저장소의 [`README.md`](../README.md) 와 [`docs/VERCEL_DEPLOYMENT.md`](../docs/VERCEL_DEPLOYMENT.md) 도 참고하세요.
