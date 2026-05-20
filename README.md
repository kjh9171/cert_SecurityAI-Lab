# CERT SecuAudit 2.0 - 보안 감사 플랫폼

> KISA 기반 AI 자동 취약점 진단 + ISMS-P 갭 분석 MicroSaaS

[![CI](https://github.com/kjh9171/audit2microsaas/actions/workflows/ci.yml/badge.svg)](https://github.com/kjh9171/audit2microsaas/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-proprietary-red.svg)]()
[![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-green.svg)]()
[![Python](https://img.shields.io/badge/python-3.11+-blue.svg)]()

---

## 📋 개요

CERT SecuAudit 2.0은 전문 보안 인력이 없는 중소기업(SMB) 및 스타트업을 대상으로,
KISA 보안 가이드 기반의 AI 자동 취약점 진단과 ISMS-P 갭 분석을 SaaS 형태로 제공하는 수익형 플랫폼입니다.

기존 보안 컨설팅의 진입 장벽(고비용·전문성 요구)을 허물고, 셀프서비스 방식으로 24/7 보안 진단을 가능하게 합니다.

## 🚀 빠른 시작 (Docker)

### 1. 저장소 클론
```bash
git clone https://github.com/kjh9171/audit2microsaas.git
cd audit2microsaas
```

### 2. 환경 변수 설정
```bash
cp .env.example .env
# .env 파일에서 필수 API 키 설정
```

### 3. 전체 서비스 실행
```bash
docker compose up -d --build
```

### 4. 서비스 접속
| 서비스 | URL | 설명 |
|--------|-----|------|
| 웹 앱 | http://localhost | 메인 사용자 인터페이스 |
| 관리자 | http://localhost/admin | 관리자 패널 |
| API | http://localhost/api/health | REST API + 헬스체크 |
| 엔진 | http://localhost/engine/api/health | AI/스캔 엔진 |

### 5. 중지 및 정리
```bash
docker compose down              # 서비스 중지 (데이터 유지)
docker compose down -v           # 서비스 중지 + DB 데이터 초기화
docker compose logs -f           # 실시간 로그 확인
```

---

## 🏗️ 아키텍처

### 시스템 구성도

```
┌─────────────────────────────────────────────────────────────────┐
│                        Nginx (port 80)                          │
│                    Reverse Proxy + Load Balancer                │
└──────┬──────────────┬──────────────┬──────────────┬─────────────┘
       │              │              │              │
       ▼              ▼              ▼              ▼
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐
│  Web     │  │  Admin   │  │   API    │  │   Engine     │
│ Next.js  │  │ Next.js  │  │ Express  │  │   FastAPI    │
│ :3000    │  │ :3002    │  │ :3001    │  │   :8000      │
└────┬─────┘  └────┬─────┘  └────┬─────┘  └──────┬───────┘
     │              │              │               │
     └──────────────┴──────────────┘               │
                     │                             │
              ┌──────┴──────┐              ┌───────┴───────┐
              │  PostgreSQL │              │  OpenRouter   │
              │  :5432      │              │  / Gemini AI  │
              └─────────────┘              └───────────────┘
              │  Redis :6379│              │  NVD / KISA   │
              └─────────────┘              └───────────────┘
```

### 서비스 구성

| 서비스 | 기술 | 포트 | 설명 |
|--------|------|------|------|
| **nginx** | Nginx Alpine | 80, 443 | 리버스 프록시, WebSocket 지원, SSL 종료 |
| **web** | Next.js 14 | 3000 | 메인 웹 앱 (SSR/SSG, App Router) |
| **admin** | Next.js 14 | 3002 | 관리자 패널 (사용자/결제/설정 관리) |
| **api** | Express.js | 3001 | REST API Gateway (JWT 인증, RBAC) |
| **engine** | FastAPI | 8000 | AI 분석, 취약점 스캔, 위협 인텔리전스 |
| **db** | PostgreSQL 16 | 5432 | 관계형 데이터베이스 (스키마 자동 적용) |
| **redis** | Redis 7 | 6379 | 세션 캐싱, Rate Limiting |

### 네트워크 분리

```
frontend network: nginx ↔ web, admin
backend network:  web, admin ↔ api, engine, db, redis
```

프론트엔드와 백엔드 네트워크를 분리하여 보안 격리 구현.

---

## 📁 프로젝트 구조

```
audit2microsaas/
├── apps/
│   ├── web/                    # Next.js 14 메인 웹
│   │   ├── src/app/
│   │   │   ├── (auth)/         # 인증 영역 (로그인/가입/복구)
│   │   │   └── (dashboard)/    # 대시보드 영역 (체크리스트/스캔/갭분석/리포트)
│   │   ├── src/components/     # 레이아웃, 피드백 컴포넌트
│   │   └── Dockerfile
│   └── admin/                  # Next.js 14 관리자 패널
│       ├── src/app/            # 사용자/가입승인/결제/공지/설정
│       └── Dockerfile
│
├── packages/
│   ├── api/                    # Express.js API Gateway
│   │   ├── src/
│   │   │   ├── routes/         # 기능별 라우트 (11개 모듈)
│   │   │   │   ├── auth.js     # 인증/가입/복구/비밀번호변경
│   │   │   │   ├── assets.js   # 자산 CRUD
│   │   │   │   ├── audit.js    # 진단 시작/결과/AI분석
│   │   │   │   ├── gap.js      # ISMS-P 갭분석
│   │   │   │   ├── reports.js  # 리포트 생성/조회
│   │   │   │   ├── dashboard.js# 대시보드 통계
│   │   │   │   ├── payments.js # PayPal 결제
│   │   │   │   ├── inquiries.js# 문의사항
│   │   │   │   ├── notices.js  # 공지사항
│   │   │   │   ├── operations.js# 운영명세서
│   │   │   │   └── users.js    # 사용자 프로필
│   │   │   └── middleware/     # auth.js, rbac.js
│   │   └── Dockerfile
│   │
│   ├── engine/                 # Python FastAPI AI/스캔 엔진
│   │   ├── src/
│   │   │   ├── ai/             # analyzer.py (GPT/Gemini), cvss.py
│   │   │   ├── intel/          # cve.py (NVD API), kisa.py (RSS)
│   │   │   └── report/         # pdf.py, whitelabel.py
│   │   └── Dockerfile
│   │
│   ├── db/                     # 데이터베이스
│   │   └── src/schema.sql      # 전체 스키마 + ISMS-P 102개 통제항목
│   │
│   ├── ui/                     # 공통 React 컴포넌트
│   │   └── src/                # Button, Input, Badge, Card, Toast, EmptyState
│   │
│   ├── types/                  # 공통 TypeScript 타입
│   │   └── src/                # User, Asset, Audit, Gap, Report
│   │
│   └── utils/                  # 공통 유틸리티
│       └── src/                # format, validation, constants
│
├── nginx/                      # Nginx 리버스 프록시 설정
│   └── nginx.conf
│
├── infra/                      # Terraform IaC (AWS)
│   ├── main.tf
│   └── variables.tf
│
├── .github/workflows/          # CI/CD
│   ├── ci.yml                  # 빌드/테스트
│   └── deploy.yml              # 배포
│
├── docker-compose.yml          # 전체 서비스 오케스트레이션
├── .dockerignore               # Docker 빌드 최적화
└── .env.example                # 환경 변수 템플릿
```

---

## 💡 주요 기능

### 기능 목록 (기능정의서 기준)

| No | 기능명 | 설명 | Free | Pro | Enterprise |
|----|--------|------|:----:|:---:|:----------:|
| F-01 | 보안 자가진단 체크리스트 | KISA 기반 80+ 항목 셀프 체크 | ○(20) | ●전체 | ●커스텀 |
| F-02 | AI 취약점 자동 스캔 | 서버/네트워크 취약점 자동 탐지 + CVSS | ✕ | ●(월5회) | ●무제한 |
| F-03 | ISMS-P 갭 분석 | 102개 통제항목 현황 매핑 + 갭 분류 | ✕ | ● | ●다중조직 |
| F-04 | 보안 대시보드 | 종합 점수, 위험 분포, 트렌드 시각화 | ○요약 | ●전체 | ●멀티뷰 |
| F-05 | 취약점 리포트 | PDF/Word 정형 리포트 자동 생성 | ✕ | ● | ●화이트라벨 |
| F-06 | 위험 우선순위 관리 | Critical/High/Medium/Low 분류 + 조치 로드맵 | ✕ | ● | ● |
| F-07 | 조치 가이드 라이브러리 | 취약점별 KISA 권고 조치 방법 DB (800+) | ○제한 | ●전체 | ●API연동 |
| F-08 | 컴플라이언스 추적기 | ISMS-P/ISO 27001/GDPR 준수율 진행 추적 | ✕ | ● | ● |
| F-09 | 팀 협업 관리 | 다중 사용자 초대, 역할 기반 권한(RBAC) | ✕ | ○3인 | ●무제한 |
| F-10 | 알림/스케줄링 | 정기 진단 예약, 이메일·Slack 알림 | ✕ | ● | ● |
| F-11 | 위협 인텔리전스 | CVE/NVD 실시간 연동, 신규 취약점 자동 반영 | ✕ | ✕ | ● |
| F-12 | 개인정보 처리 현황 | 개인정보 흐름도, 처리 목적·보유기간 관리 | ✕ | ○기본 | ●전체 |
| F-13 | 감사 로그 | 모든 진단·접근 활동 불변 로그 기록 | ✕ | ● | ● |
| F-14 | 화이트라벨/API | 컨설턴트용 자체 브랜딩 리포트 + REST API | ✕ | ✕ | ● |

### 💰 요금제

| 구분 | Free | Pro | Enterprise |
|------|------|-----|------------|
| 가격 | 무료 | ₩79,000/월 | ₩390,000/월~ |
| 사용자 | 1인 | 최대 3인 | 무제한 |
| 진단 조직 | 1개 | 1개 | 다중 조직 |
| AI 스캔 | 제공 안 함 | 월 5회 | 무제한 |
| 리포트 | 요약 온라인 | PDF 다운로드 | 화이트라벨 PDF/Word |
| ISMS-P 갭 분석 | 제공 안 함 | 포함 | 포함 + 커스텀 |
| 위협 인텔리전스 | 제공 안 함 | 제공 안 함 | 포함 |
| SLA | Best Effort | 이메일 지원 | 전담 매니저 + SLA |

---

## 🛠️ 기술 스택

### Frontend
| 기술 | 버전 | 용도 |
|------|------|------|
| Next.js | 14.x | SSR/SSG, App Router, API Routes |
| React | 18.x | UI 컴포넌트 |
| TypeScript | 5.x | 타입 안전성 |
| Tailwind CSS | 3.x | 유틸리티 퍼스트 스타일링 |
| Recharts | 2.x | 차트 시각화 |
| Zustand | 4.x | 상태 관리 |

### Backend
| 기술 | 버전 | 용도 |
|------|------|------|
| Node.js | 20 LTS | API 서버 런타임 |
| Express.js | 4.x | REST API 프레임워크 |
| Python | 3.11+ | AI/스캔 엔진 런타임 |
| FastAPI | 0.109+ | AI 엔진 API 프레임워크 |
| PostgreSQL | 16 | 관계형 데이터베이스 |
| Redis | 7 | 캐싱, 세션 관리 |

### AI/보안
| 기술 | 용도 |
|------|------|
| OpenAI GPT-4o (OpenRouter) | 취약점 분석, 갭 분석 자동화 |
| Google Gemini 2.0 | AI 분석 폴백 |
| OpenVAS / Nuclei | 취약점 스캔 엔진 |
| NVD API | CVE 데이터베이스 연동 |
| KISA RSS | 국내 취약점 advisories |

### 인프라
| 기술 | 용도 |
|------|------|
| Docker Compose | 로컬 개발 환경 |
| Nginx | 리버스 프록시, SSL 종료 |
| Terraform | AWS IaC |
| GitHub Actions | CI/CD 파이프라인 |
| AWS ECS Fargate | 프로덕션 배포 |
| AWS RDS | PostgreSQL 관리형 DB |

---

## 🚀 개발 환경

### 사전 요구사항
- Node.js >= 18.0.0
- Python >= 3.11
- Docker & Docker Compose
- PostgreSQL 16 (로컬 개발 시)

### 로컬 개발

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 설정
cp .env.example .env

# 3. 데이터베이스 초기화 (로컬 PostgreSQL 필요)
npm run db:setup

# 4. 개발 서버 시작
npm run dev           # 웹 + API + 엔진 동시 실행
npm run dev:web       # 웹만 (포트 3000)
npm run dev:api       # API만 (포트 3001)
npm run dev:engine    # Python 엔진만 (포트 8000)

# 5. Docker로 전체 실행
npm run docker:up
npm run docker:logs   # 로그 확인
npm run docker:down   # 중지
```

### 환경 변수

| 변수 | 설명 | 필수 |
|------|------|:----:|
| `DATABASE_URL` | PostgreSQL 연결 문자열 | ✅ |
| `JWT_SECRET` | JWT 서명 키 | ✅ |
| `OPENROUTER_API_KEY` | OpenRouter API 키 (GPT-4o) | ✅ |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google Gemini API 키 | ✅ |
| `TELEGRAM_BOT_TOKEN` | 텔레그램 알림 봇 토큰 | |
| `TELEGRAM_CHAT_ID` | 텔레그램 채팅 ID | |
| `PAYPAL_CLIENT_ID` | PayPal 클라이언트 ID | |
| `PAYPAL_CLIENT_SECRET` | PayPal 시크릿 키 | |
| `PAYPAL_MODE` | PayPal 모드 (sandbox/live) | |

---

## 📊 데이터베이스

### 핵심 테이블

| 테이블 | 설명 | 주요 컬럼 |
|--------|------|-----------|
| `users` | 사용자 정보 | id, name, email, role, is_active |
| `organizations` | 조직 정보 | id, name, industry, size |
| `assets` | 진단 대상 자산 | id, name, type, ip_address, os |
| `audit_jobs` | 진단 작업 | id, asset_id, status, started_at |
| `audit_results` | 진단 결과 | id, asset_id, score, critical_count |
| `vulnerabilities` | 취약점 목록 | id, audit_id, severity, cvss |
| `gap_analysis` | ISMS-P 통제항목 | id, control_id, domain, gap_status |
| `gap_analysis_history` | 갭분석 이력 | id, gap_item_id, year, gap_status |
| `operations` | 운영명세서 | id, item_id, status, evidence |
| `reports` | 생성된 리포트 | id, title, format, file_path |
| `payments` | 결제 내역 | id, user_id, plan_type, amount |
| `signup_requests` | 가입 승인 요청 | id, name, email, status |
| `inquiries` | 문의사항 | id, user_id, title, status |
| `notices` | 공지사항 | id, title, content, is_pinned |
| `admin_settings` | 시스템 설정 | id, setting_key, setting_value |
| `audit_logs` | 감사 로그 | id, user_id, action, ip_address |

### ISMS-P 통제항목

`gap_analysis` 테이블에 102개 통제항목이 기본 데이터로 포함됩니다:
- 도메인 1: 관리체계 수립 및 운영 (16개)
- 도메인 2: 보호대책 요구사항 (64개)
- 도메인 3: 개인정보보호 (22개)

---

## 🔐 보안

### 인증/인가
- **JWT** 기반 인증 (24시간 만료)
- **bcrypt** 비밀번호 해싱 (cost: 12)
- **RBAC** 역할 기반 접근 제어 (5개 역할)
- **Rate Limiting**: auth 10회/15분, global 200회/15분

### 데이터 보호
- **TLS 1.3** 전송 암호화
- **AES-256** 저장 암호화 (프로덕션)
- **Helmet** 보안 헤더
- **CORS** 출처 제한
- **XSS/CSRF** 보호

### 네트워크
- 프론트엔드/백엔드 네트워크 분리
- Nginx 리버스 프록시를 통한 단일 진입점
- WebSocket 지원 (진단 실시간 스트리밍)

---

## 🔄 CI/CD

### GitHub Actions

```
push → CI (lint + build + test) → Deploy (main branch only)
```

| 워크플로우 | 트리거 | 작업 |
|-----------|--------|------|
| `ci.yml` | push/PR | 의존성 설치, 빌드, 테스트 |
| `deploy.yml` | main push | 프로덕션 배포 |

### 배포 전략

| 환경 | 방식 | 설명 |
|------|------|------|
| 개발 | Docker Compose | 로컬 전체 서비스 |
| 스테이징 | Vercel (Web) + Railway (API) | 테스트 환경 |
| 프로덕션 | AWS ECS Fargate + RDS | Terraform IaC |

---

## 🛡️ 유지보수

### 로그 관리

```bash
# 서비스 로그 확인
docker compose logs -f web        # 웹 앱 로그
docker compose logs -f api        # API 서버 로그
docker compose logs -f engine     # AI 엔진 로그
docker compose logs -f db         # 데이터베이스 로그

# 로그 레벨 설정 (API)
# packages/api/src/index.js에서 console.log 조정
```

### 데이터베이스 관리

```bash
# 스키마 마이그레이션
docker compose exec db psql -U secu_audit -d secu_audit -f /docker-entrypoint-initdb.d/schema.sql

# 백업
docker compose exec db pg_dump -U secu_audit secu_audit > backup_$(date +%Y%m%d).sql

# 복구
docker compose exec -T db psql -U secu_audit secu_audit < backup_20240101.sql

# 시드 데이터 (데모 데이터)
docker compose exec api node src/seed.js
```

### 모니터링

| 항목 | 확인 방법 |
|------|-----------|
| 서비스 상태 | `docker compose ps` |
| API 헬스체크 | `curl http://localhost/api/health` |
| DB 연결 | `docker compose exec db pg_isready -U secu_audit` |
| 리소스 사용량 | `docker stats` |
| 컨테이너 로그 | `docker compose logs --tail=100` |

### 업데이트 절차

1. **코드 업데이트**
   ```bash
   git pull origin main
   docker compose up -d --build
   ```

2. **DB 스키마 변경 시**
   ```bash
   # packages/db/src/schema.sql 수정 후
   docker compose down -v   # 주의: 데이터 초기화
   docker compose up -d --build
   ```

3. **환경 변수 변경 시**
   ```bash
   # .env 파일 수정 후
   docker compose restart api engine
   ```

### 문제 해결

| 증상 | 해결 방법 |
|------|-----------|
| 웹 앱 500 에러 | `docker compose logs web` 확인, `.next` 캐시 삭제 후 재빌드 |
| API DB 연결 실패 | `docker compose logs db` 확인, `DATABASE_URL` 검증 |
| AI 분석 실패 | `OPENROUTER_API_KEY` 또는 `GOOGLE_GENERATIVE_AI_API_KEY` 확인 |
| 포트 충돌 | `docker compose down` 후 `docker compose up -d` |
| 빌드 실패 | `docker compose build --no-cache` |

---

## 📈 MVP 로드맵

| 단계 | 기간 | 주요 기능 | 목표 |
|------|------|-----------|------|
| **Phase 1** (MVP) | Month 1 | 체크리스트(F-01) + 대시보드(F-04) + Free 플랜 | 첫 유료 고객 3건, 체크리스트 완료율 60%+ |
| **Phase 2** (Pro) | Month 2 | AI 스캔(F-02) + 갭 분석(F-03) + PDF 리포트(F-05) | Pro 전환율 15%, MRR ₩500,000 |
| **Phase 3** (Scale) | Month 3 | 위협 인텔(F-11) + 팀 협업(F-09) + Enterprise | MRR ₩2,000,000, 첫 Enterprise 계약 |

---

## 📞 연락처

- **개발팀**: gimjonghwan319@gmail.com
- **CERT Security Lab** (주서트)
- **보안을 쉽게, 신뢰를 빠르게**
