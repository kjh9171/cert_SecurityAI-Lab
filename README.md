# CERT SecurityAI Lab

KISA ISMS-P 기반 AI 보안 자동 진단 플랫폼입니다. 자산 관리, 취약점 진단, Gap 분석, 운영명세서, 위험 분석, 통합 보고서를 한 흐름으로 제공합니다.

## 아키텍처

| 경로 | 역할 |
|---|---|
| `web/` | Vite + React 18 SPA (브라우저 진입점) |
| `server/` | Hono API 서버 (Node.js) |
| `src/` | SPA 페이지·컴포넌트·공용 타입 |
| `prisma/` | PostgreSQL 스키마와 마이그레이션 |
| `scripts/` | 시드·점검·운영 스크립트 |

- 인증: 이메일/비밀번호 로그인 + HttpOnly 세션 쿠키
- 배포: Vercel Services (`/api/*` → `server`, 그 외 → `web`)
- 홈(`/`)은 검색 중심 포털이며, 업무 화면은 로그인 후 이용합니다.

## 보안 워크스페이스

대시보드·자산·진단·보고서·체크리스트·SoA·위험분석·AI 콘솔·통합보고서는 하나의 테넌트 스코프 저장소를 공유합니다.

- 저장소: `src/store/useSecurityStore.tsx` (React Context + localStorage, 탭 간 동기화, 서버 워크스페이스 동기화)
- 서버 영속화: `GET/PUT /api/security-workspace` (Prisma `SecurityWorkspace`, 테넌트 격리)
- 승인·자동화: 초기 진단/보고서 발행/이행 진단 승인 워크플로우, 취약점 기반 위험 자동 생성, 자동화 규칙 설정
- 자산 연계 ISMS-P: 통제항목별 연결 자산(`assetIds`)과 자산별 준비율·Gap 집계
- 도메인 타입: `src/types/security.ts`
- 진단 스크립트(읽기 전용): `web/public/audit/`
  - `cert_kisa_linux_audit_2026.sh`
  - `cert_kisa_win_audit_2026.ps1`
  - `cert_cis_k8s_audit_2026.sh`
- API:
  - `POST /api/scan/parse` — JSON 확장자/MIME/5MB 검증 + Zod 스키마 검증
  - `POST /api/grc-copilot` — 최대 1,000자 질의, 시스템/사용자 프롬프트 분리
- 데모 데이터 및 초기화: 대시보드 우측 상단 또는 보안 워크스페이스 패널

## 요구 사항

- Node.js 24.x
- PostgreSQL 16 (로컬 DB 또는 Docker)
- npm (workspaces 사용)

## 빠른 시작 (로컬)

```bash
cp .env.example .env
# .env 편집: DATABASE_URL, NEXTAUTH_SECRET, CLIENT_URL, AI 키 등

npm install
npm run db:push
npm run db:generate
```

API 서버와 웹 개발 서버를 각각 실행합니다.

```bash
# 터미널 1 — API: http://localhost:3003
npm run dev

# 터미널 2 — Web: http://localhost:3002
API_PROXY_TARGET=http://localhost:3003 npm run web:dev
```

> Vite 개발 서버는 기본적으로 `http://localhost:3001` 로 API를 프록시합니다. 로컬 API 포트가 3003이므로 `API_PROXY_TARGET` 을 지정하세요.

관리자 계정과 기준 데이터 시드:

```bash
npm run seed:admin
npm run seed:compliance
npm run seed:kisa-controls
npm run seed:vuln-mappings
npm run seed:scripts
npm run seed:feature-flags
```

## Docker

앱·DB·모니터링 스택을 한 번에 실행합니다.

```bash
cp .env.docker.example .env
docker compose up -d --build

# 앱: http://localhost:3011
# 헬스: http://localhost:3011/api/health
# 로그: docker compose logs -f app
```

## 주요 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | API 개발 서버 (기본 포트 3003) |
| `npm run web:dev` | Vite 웹 개발 서버 (포트 3002) |
| `npm run build` | Hono 서버 타입체크 |
| `npm run web:build` | Vite 프로덕션 빌드 (`web/dist`) |
| `npm test` | Jest 테스트 |
| `npm run db:push` | Prisma 스키마를 DB에 반영 |
| `npm run db:migrate` | Prisma 마이그레이션 생성·적용 |
| `npm run db:migrate:deploy` | 배포 환경 마이그레이션 적용 |
| `npm run db:generate` | Prisma Client 생성 |
| `npm run seed:*` | 관리자·컴플라이언스·KISA 통제 등 시드 |
| `npm run start` | API 서버 실행 |

## 환경 변수

`.env.example` 을 기준으로 설정합니다. 핵심 항목:

| 변수 | 용도 |
|---|---|
| `DATABASE_URL` | PostgreSQL 연결 문자열 |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | 세션/JWT 기준 URL과 서명 키 |
| `CLIENT_URL` | 인증 메일 링크 기준 URL |
| `PORT` | API 서버 포트 (로컬 기본 3003) |
| `APP_PORT` | Docker 호스트 포트 (기본 3011) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | AI 진단·보고서 생성 |
| `SMTP_*` | 이메일 인증·비밀번호 재설정 발송 |
| `PAYPAL_*` | 결제/구독 |
| `REDIS_URL` | (선택) 다중 인스턴스 레이트리밋 |
| `TELEGRAM_*` | (선택) 운영 알림 |
| `NVD_API_KEY` | (선택) CVE 조회 |

`.env` 는 git에 포함되지 않습니다. 시크릿을 커밋하지 마세요.

## 테스트

```bash
npm test
npm run build
npm run web:build
```

## Vercel 배포

`vercel.json` 이 두 서비스를 정의합니다.

| 서비스 | root | framework | 공개 경로 |
|---|---|---|---|
| `web` | `web` | Vite | `/` 및 모든 비 API 경로 |
| `server` | `.` | Hono (Node) | `/api/*` |

- 저장소 루트를 Root Directory로 지정하고 Services 프리셋으로 배포합니다.
- `DATABASE_URL`, `NEXTAUTH_*`, `CLIENT_URL`, Blob 토큰 등 `docs/VERCEL_DEPLOYMENT.md` 의 환경 변수를 등록합니다.
- 배포 전/후 `npm run db:migrate:deploy` 로 DB 스키마를 적용합니다.
- 서버 코드의 상대 import는 반드시 `.js` 확장자를 사용합니다. Vercel의 Hono 프리셋이 TypeScript를 ESM으로 출력하기 때문입니다.

자세한 내용: [`docs/VERCEL_DEPLOYMENT.md`](docs/VERCEL_DEPLOYMENT.md)

## 디렉터리 구조

```text
.
├── web/                  # Vite SPA (index.html, vite 설정)
├── server/src/           # Hono API (routes, lib, middleware, services)
├── src/                  # 공용 SPA 페이지·컴포넌트·훅
├── prisma/               # schema.prisma, migrations
├── scripts/              # 시드 및 운영 스크립트
├── docs/                 # 배포·운영 문서
├── docker-compose.yml    # app, db, redis, prometheus, grafana, scanner
└── vercel.json           # Vercel Services 라우팅
```

## 보안 원칙

- 모든 권한 검사는 서버(`server/src/middleware`, `lib/plan-guard`)에서 수행합니다.
- 증적자료는 비공개 저장소에 보관하고 권한이 있는 사용자에게만 제공합니다.
- API 레이트리밋과 테넌트 격리를 기본 적용합니다.
- 시크릿은 환경 변수로만 관리하고 저장소에 커밋하지 않습니다.
