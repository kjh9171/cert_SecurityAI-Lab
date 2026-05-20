# CERT SecuAudit 2.0

**ISMS-P 갭 분석 및 보안 진단 MicroSaaS 플랫폼**

ISMS-P (정보보호 및 개인정보보호 관리체계) 인증 준비를 위한 통합 보안 관리 플랫폼입니다. 자산 관리, 취약점 진단, 운영명세서 관리, 갭 분석, 보고서 생성을 하나의 시스템에서 유기적으로 연동하여 제공합니다.

---

## 주요 기능

### 📊 대시보드
- 보안 현황 한눈에 보기: 등록 자산, ISMS-P 준수율, 갭 미이행 현황
- 최근 진단 이력 및 통계 차트

### 🖥️ 자산 관리
- 보안 진단 대상 시스템 등록/수정/삭제
- Linux, Windows, Network 장비 유형별 관리
- OS, IP, 포트 정보 관리

### 🔍 서버 취약점 진단
- 5단계 위저드 방식: 대상 선택 → 스크립트 확인 → 데이터 업로드 → AI 분석 → 결과
- KISA 보안 가이드 기반 자동 진단
- 취약점 심각도별 분류 (치명/높음/보통/낮음)

### 📋 ISMS-P 운영명세서
- 80+ 통제항목별 이행 현황 관리
- 운영 현황, 참조 문서, 증적 자료 기록
- 연도별 데이터 관리 및 비교

### 📈 갭 분석
- ISMS-P 인증 기준 대비 통제 격차 분석
- 도메인별/통제항목별 상세 평가
- 연도별 비교 및 추세 분석
- 운영명세서와 실시간 연동

### 📑 보고서
- **취약점 진단 보고서**: 자산별 취약점 상세 내역
- **운영명세서 보고서**: 통제항목별 운영 현황
- **갭 분석 보고서**: ISMS-P 준수 격차 평가
- **연도별 비교 보고서**: 전년 대비 개선 추이

### 👥 고객센터
- 공지사항 관리 (일반/시스템/보안/업데이트)
- 문의사항 접수 및 답변
- 관리자 문의 처리 시스템

### ⚙️ 관리자 페이지
- **사용자 관리**: 역할별 권한 관리 (Viewer/Security Manager/Compliance Officer/Org Admin/Admin)
- **가입 승인**: 신규 회원가입 요청 승인/거절
- **계정 복구**: 계정 분실 시 관리자 승인 후 임시 비밀번호 발급
- **자산 관리**: 전체 자산 목록 조회 및 관리
- **진단 관리**: 서버 진단 이력 조회
- **공지사항 관리**: 공지사항 등록/삭제
- **문의사항 관리**: 사용자 문의 답변
- **결제 관리**: 요금제별 결제 승인/관리
- **시스템 설정**: 시스템 이름, 보안 설정, API 제한 등 환경 설정 저장/관리

---

## Vercel 배포 가이드

### 1. GitHub 저장소 연결
1. [Vercel](https://vercel.com)에 접속하여 GitHub 계정으로 로그인
2. **Add New → Project** 선택
3. `audit2microsaas` 저장소 임포트
4. Framework Preset: **Other** (자동 감지되지 않는 경우)

### 2. Vercel 환경 변수 설정
Vercel Dashboard → 프로젝트 → **Settings → Environment Variables**에서 다음 변수들을 설정:

| 변수 | 설명 | 예시 |
|------|------|------|
| `DATABASE_URL` | PostgreSQL 연결 문자열 (NeonDB) | `postgresql://user:pass@host/db?sslmode=require` |
| `JWT_SECRET` | JWT 서명 키 (변경 필수) | `your-random-secret-string` |
| `CLIENT_URL` | Vercel 배포 URL | `https://your-app.vercel.app` |
| `NODE_ENV` | 배포 환경 | `production` |

> **⚠️ 주의**: `DATABASE_URL`의 기본값에는 실제 NeonDB 접속 정보가 포함되어 있습니다. 배포 전 반드시 변경하세요.

### 3. Vercel 설정 확인
- **Root Directory**: `./` (프로젝트 루트)
- **Build Command**: `cd apps/web && npm run build` (자동 설정)
- **Output Directory**: `apps/web/dist` (자동 설정)
- **Install Command**: `npm install` (자동 설정)

### 4. 배포 결과
- **Frontend**: `https://{project-name}.vercel.app` (메인 페이지)
- **API**: `https://{project-name}.vercel.app/api` (서버리스 함수)
- **Health Check**: `https://{project-name}.vercel.app/api/health`

### 5. 배포 후 확인 사항
- [ ] `https://{domain}/api/health` 응답 확인 (`{"status":"healthy"}`)
- [ ] 관리자 계정으로 로그인 테스트 (`admin@certsecurity.co.kr`)
- [ ] 자산 등록 및 서버 진단 정상 동작 확인
- [ ] 갭 분석 및 운영명세서 연동 확인

### 6. 수동 재배포
```bash
# Vercel CLI 설치
npm i -g vercel

# 배포 (프로젝트 루트에서)
vercel --prod

# 환경 변수 확인
vercel env ls
```

> **참고**: 로컬 개발 환경에서는 `npm run dev` 명령어로 API(3001) + Web(3000)을 동시에 실행합니다.
> Vite dev server가 `/api` 요청을 자동으로 Express(3001)로 프록시합니다.

---

## 시스템 아키텍처

```
개발 환경 (Local):
┌─────────────────────┐     ┌──────────────────┐
│  Vite Dev Server    │────▶│  Express API     │
│  (Port 3000)        │     │  (Port 3001)     │
│  /api → proxy to 3001│     └───────┬──────────┘
└─────────────────────┘             │
                            ┌───────▼──────────┐
                            │   PostgreSQL      │
                            │   (NeonDB)        │
                            └──────────────────┘

배포 환경 (Vercel):
┌─────────────────────────────┐
│      Vercel Edge/CDN         │
│  ┌───────────────────────┐  │
│  │  Static Assets (SPA)  │  │
│  │  apps/web/dist        │  │
│  └───────────┬───────────┘  │
│              │              │
│  ┌───────────▼───────────┐  │
│  │  Serverless Function  │  │
│  │  api/index.js         │  │
│  │  (Express.js)          │  │
│  └───────────┬───────────┘  │
└──────────────┼──────────────┘
               │
       ┌───────▼──────────┐
       │   PostgreSQL      │
       │   (NeonDB)        │
       └──────────────────┘
```

### 기술 스택
| 계층 | 기술 |
|------|------|
| Frontend | React 18, TypeScript, Vite, TailwindCSS, Recharts |
| Backend | Node.js, Express.js, JWT, bcrypt |
| Database | PostgreSQL 16 (NeonDB) |
| Auth | JWT (24h) + bcrypt (cost 12) |
| Security | Helmet, CORS, Rate Limiting |

---

## 시작하기

### 사전 요구사항
- Node.js >= 18.0.0
- PostgreSQL 16 (NeonDB 계정 또는 로컬 DB)
- npm

### 설치 및 실행

```bash
# 1. 저장소 클론
git clone https://github.com/kjh9171/audit2microsaas.git
cd audit2microsaas

# 2. 환경 변수 설정
cp .env.example .env
# .env 파일을 편집하여 DATABASE_URL 등 설정

# 3. 의존성 설치
npm install
cd packages/api && npm install && cd ../..
cd apps/web && npm install && cd ../..

# 4. 데이터베이스 마이그레이션
npm run db:migrate

# 5. 시드 데이터 (선택사항)
npm run db:seed

# 6. 개발 서버 실행
npm run dev
```

### 접속 정보
- **Web App**: http://localhost:3000
- **API Server**: http://localhost:3001
- **Health Check**: http://localhost:3001/api/health

### 기본 계정
| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 관리자 | admin@certsecurity.co.kr | admin1234 |
| 매니저 | manager@certsecurity.co.kr | admin1234 |

---

## API 엔드포인트

### 인증 (`/api/auth`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/api/auth/login` | 로그인 |
| POST | `/api/auth/register` | 직접 회원가입 |
| POST | `/api/auth/signup-request` | 가입 승인 요청 |
| POST | `/api/auth/recovery-request` | 계정 복구 요청 |
| GET | `/api/auth/me` | 현재 사용자 정보 |

### 자산 (`/api/assets`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/assets` | 자산 목록 |
| POST | `/api/assets` | 자산 등록 |
| PATCH | `/api/assets/:id` | 자산 수정 |
| DELETE | `/api/assets/:id` | 자산 삭제 |

### 진단 (`/api/audit`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/api/audit/start` | 진단 시작 |
| GET | `/api/audit/results/:assetId` | 진단 결과 |

### 갭 분석 (`/api/gap`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/gap/items?year=` | 갭 분석 항목 (연도별) |
| PATCH | `/api/gap/:id` | 갭 상태 업데이트 |
| GET | `/api/gap/comparison` | 연도별 비교 |

### 운영명세서 (`/api/operations`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | `/api/operations` | 운영명세서 저장 (upsert) |

### 보고서 (`/api/reports`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/reports` | 보고서 목록 |
| GET | `/api/reports/vulnerabilities/:assetId` | 취약점 진단 보고서 |
| GET | `/api/reports/gap?year=` | 갭 분석 보고서 |
| GET | `/api/reports/operations?year=` | 운영명세서 보고서 |
| GET | `/api/reports/comparison` | 연도별 비교 보고서 |

### 관리자 (`/api/admin`)
| 메서드 | 경로 | 설명 |
|--------|------|------|
| GET | `/api/admin/users` | 사용자 목록 |
| PATCH | `/api/admin/users/:id` | 사용자 수정 |
| GET | `/api/admin/signup-requests` | 가입 요청 목록 |
| PATCH | `/api/admin/signup-requests/:id` | 가입 승인/거절 |
| GET | `/api/admin/recovery-requests` | 복구 요청 목록 |
| PATCH | `/api/admin/recovery-requests/:id` | 복구 승인/거절 |
| GET | `/api/admin/settings` | 시스템 설정 조회 |
| PUT | `/api/admin/settings` | 시스템 설정 저장 |
| GET | `/api/admin/notices` | 공지사항 목록 |
| POST | `/api/admin/notices` | 공지사항 등록 |
| DELETE | `/api/admin/notices/:id` | 공지사항 삭제 |
| GET | `/api/inquiries` | 문의사항 목록 |
| POST | `/api/inquiries` | 문의사항 등록 |
| PATCH | `/api/inquiries/:id` | 문의사항 답변 |
| GET | `/api/admin/payments` | 결제 내역 |
| PATCH | `/api/admin/payments/:id` | 결제 승인/거절 |
| POST | `/api/admin/payments` | 결제 수동 등록 |

---

## 데이터 관계

```
사용자 (users)
  ├── 자산 (assets) → 진단작업 (audit_jobs) → 진단결과 (audit_results) → 취약점 (vulnerabilities) → 보고서 (reports)
  ├── 갭분석 (gap_analysis) → 갭분석이력 (gap_analysis_history)
  │     └── 운영명세서 (operations) → 운영명세서이력 (operations_history)
  ├── 가입요청 (signup_requests)
  ├── 계정복구요청 (account_recovery_requests)
  ├── 문의사항 (inquiries)
  └── 결제 (payments)
```

- **운영명세서 ↔ 갭 분석**: 동일 통제항목(`item_id`) 기준으로 상호 연동
- **갭 분석 이력**: 연도별(`year`) 히스토리 저장으로 전년 대비 비교 분석 가능
- **운영명세서 이력**: 연도별 운영 현황 저장으로 추세 분석 가능

---

## Docker 배포 (로컬/서버 환경)

> **참고**: Docker는 Vercel 배포와 별도로 로컬 개발 또는 자체 서버 운영 시 사용합니다.

```bash
docker-compose up -d --build
```

Docker Compose 구성:
- `postgres:16-alpine` - 데이터베이스
- `redis:7-alpine` - 캐시
- `api` - Express.js API 서버

---

## 최근 업데이트 (v2.0)

### Phase 9 (성능 최적화)
- **코드 스플리팅**: React.lazy + Suspense 적용
- **번들 최적화**: 메인 번들 715KB → 160KB
- **키보드 단축키**: 1-8 메뉴 이동, ? 도움말, Esc 모달 닫기

### Phase 10 (접근성 + PWA)
- **PWA 지원**: manifest.json + service worker (오프라인 캐싱)
- **접근성 개선**: role 속성, aria-label 추가
- **보안 헤더**: X-Content-Type-Options, X-Frame-Options, Referrer-Policy

### Phase 11 (실시간 알림)
- **WebSocket**: ws://localhost:3001/ws 실시간 연결
- **useWebSocket hook**: useNotifications() 사용

### Phase 12 (보안 강화)
- **API 레이트 리밋**: 인증 10회/15분, 일반 200회/15분
- **보안 헤더**: X-Request-ID, Permissions-Policy
- **CSP**: Helmet contentSecurityPolicy

### Phase 13 (모바일 앱)
- **Capacitor**: iOS/Android 네이티브 앱 지원
- `npm run cap:ios` / `npm run cap:android`

### Phase 14 (다국어 지원)
- **i18n**: 한국어, English, 日本語 지원
- localStorage에 언어 설정 저장

### Phase 15 (테스트)
- **Vitest**: `npm run test`
- **Testing Library**: RTL + jest-dom
- **커버리지**: `npm run test:coverage`

---

## 라이선스

Copyright 2026 CERT SecuAudit. All rights reserved.
