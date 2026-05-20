# CERT SecuAudit 2.0 - 보안_audit MicroSaaS 아키텍처

## 📋 시스템 개요

CERT Security Audit Platform v2.0 은 ISMS-P 인증 대비 Gap 분석, 취약점 진단, 
운영명세서 작성 기능을 제공하는 엔터프라이즈급 보안_audit SaaS 서비스입니다.

---

## 🏗️ 아키텍처 다이어그램

```
┌─────────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (Frontend)                       │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │   Web App    │    │ Admin Panel  │    │  Mobile/Tablet   │  │
│  │  (React +    │    │ (React +     │    │  Responsive      │  │
│  │   Tailwind)  │◄──►│   AntD)      │    │  PWA Support     │  │
│  │  TypeScript  │    │              │    │  Offline Mode    │  │
│  └──────────────┘    └──────────────┘    └──────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    API GATEWAY LAYER                            │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │   Auth       │    │   Rate Limit │    │   SSL/TLS        │  │
│  │  Middleware  │    │   & WAF      │    │   Termination    │  │
│  └──────────────┘    └──────────────┘    └──────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND SERVICES (Node.js + Express)         │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │   User Mgmt  │    │   Audit API  │    │   Gap Analysis   │  │
│  │   Service    │    │   Service    │    │   Service        │  │
│  └──────────────┘    └──────────────┘    └──────────────────┘  │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────────┐  │
│  │   Report Gen │    │   Asset Mgt  │    │   Notification   │  │
│  │   Service    │    │   Service    │    │   Service        │  │
│  └──────────────┘    └──────────────┘    └──────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                    ┌─────────┼─────────┬────────────────────────┐
                    ▼         ▼         ▼                        ▼
┌─────────────────────────┐ ┌──────────────┐ ┌──────────────────┐
│  PostgreSQL Database    │ │ Redis Cache  │ │   File Storage   │
│  └──────────────────┘   │   ────────────┤   │   (S3/Azure)   │
│  - Users                │ │   Session    │   │   Audit Logs   │
│  - Organizations        │ │   Cache      │   │   JSON Reports │
│  - Assets               │ │              │   └────────────────┘
│  - Audit Results        │ └──────────────┘         ▲          │
│  - Gap Analysis Data    │                          │          │
│  - ISMS Controls        │                          │          │
└─────────────────────────┘                          │          │
                                                     │          │
                    ┌─────────────────────────────────┴────────┐ │
                    ▼                                           │ │
            ┌──────────────────────────────────────────────────┤ │
            │   External Integrations                           │ │
            │  - VirusTotal API                                 │ │
            │  - Shodan API                                      │ │
            │  - Slack Notifications                             │ │
            └──────────────────────────────────────────────────┘ │
```

---

## 👥 사용자 역할 및 권한 (RBAC)

### **Role Hierarchy**

1. **System Administrator** - 전체 시스템 관리 (DevOps)
2. **Organization Admin** - 조직 내 모든 기능 접근
3. **Security Audit Manager** - 진단 및 Gap 분석 실행
4. **Compliance Officer** - 운영명세서 작성 및 Gap 수정
5. **Viewer** - 보고서 읽기 전용

---

## 🗄️ 데이터베이스 스키마 (핵심 테이블)

### Core Tables:

1. **users** - 사용자 정보 (id, username, email, password_hash, role_id, status)
2. **organizations** - 조직/회사 정보 (name, industry, size, contact_info)
3. **assets** - 보안_audit 대상 자산 (name, type, ip, os, port, status)
4. **audit_results** - 취약점 진단 결과 (asset_id, scan_time, score, vulnerabilities)
5. **gap_analysis** - ISMS-P Gap 평가 데이터 (item_id, control_point, gap_status, score)
6. **operations** - 운영명세서 기록 (control_item, status, evidence, notes)
7. **reports** - 생성된 보고서 (title, generated_at, format, download_count)
8. **roles_permissions** - 역할 및 권한 매핑
9. **audit_logs** - 감사 로그 (action, user_id, timestamp, ip_address)

---

## 🔐 인증 보안 체계

- JWT 기반 인증 (Access Token + Refresh Token rotation)
- 2FA 지원 준비 (TOTP/SMS)
- OAuth2 / OIDC 연동 준비
- API Rate Limiting (100 req/min/user)
- CORS & CSRF 보호
- Input Validation & Sanitization

---

## 📊 기술 스택

### Frontend Stack:
- **React 18** + TypeScript 5.4+
- **Tailwind CSS** - 디자인 시스템
- **React Query (TanStack)** - 서버 상태 관리
- **Recharts** - 차트 시각화
- **Lucide React** - 아이콘 라이브러리

### Backend Stack:
- **Node.js 20 LTS** + Express.js
- **PostgreSQL 16** - 관계형 데이터베이스
- **Redis 7** - 캐싱 및 세션 관리
- **Bcrypt** - 비밀번호 해싱 (cost: 12)
- **JWT** - 토큰 인증

### DevOps Stack:
- **Docker** + Docker Compose
- **PM2** - 프로세스 관리자
- **Nginx** - Reverse Proxy
- **Let's Encrypt** - SSL/TLS

---

## 🚀 주요 기능 모듈

| Module | Purpose | Key Endpoints |
|--------|---------|---------------|
| **Auth Service** | 인증 및 권한 관리 | POST /api/auth/login, POST /api/auth/register |
| **Organization Service** | 조직/회사 관리 | GET/POST /api/orgs, DELETE /api/orgs/:id |
| **Asset Management** | 자산 등록 및 상태 | GET/POST/PUT /api/assets, DELETE /api/assets/:id |
| **Audit Engine** | 취약점 진단 | POST /api/audit/schedule, GET /api/audit/:id/results |
| **Gap Analysis** | ISMS-P Gap 평가 | GET/POST /api/gap/items, PUT /api/gap/:id/status |
| **Report Generator** | 보고서 생성 | GET /api/reports/:id/download, POST /api/reports/export |
| **Notification Service** | 알림 발송 | POST /api/notifications/send, GET /api/notifications |

---

## 📁 프로젝트 구조 (Monorepo)

```
audit2microsaas/
├── apps/
│   ├── web/                 # 프론트엔드 웹 애플리케이션
│   │   ├── src/
│   │   │   ├── components/  # React 컴포넌트들
│   │   │   ├── pages/       # 페이지 및 라우팅
│   │   │   ├── services/    # API 클라이언트
│   │   │   ├── hooks/       # Custom React Hooks
│   │   │   └── types/       # TypeScript 타입 정의
│   │   └── package.json
│   └── admin/               # 관리자 대시보드
│       └── src/
│           └── ...
├── packages/
│   ├── api/                 # 백엔드 API 서버
│   │   ├── src/
│   │   │   ├── controllers/  # HTTP 컨트롤러
│   │   │   ├── routes/       # API 라우팅
│   │   │   ├── services/     # 비즈니스 로직
│   │   │   ├── middleware/   # 인증, 유효성 검사 미들웨어
│   │   │   └── utils/        # 유틸리티 함수
│   │   └── package.json
│   └── db/                  # 데이터베이스 레이어
│       ├── src/
│       │   ├── models/      # DB 모델 정의
│       │   ├── migrations/  # 마이그레이션 스크립트
│       │   └── seeders/     # 초기 데이터 seeding
│       └── package.json
├── docs/                    # 문서
│   ├── architecture.md      # 이 파일
│   └── api-spec.md          # API 명세서 (to be created)
└── docker-compose.yml       # 컨테이너 환경 설정
```

---

## 🔧 개발 환경 구축

### 1. 의존성 설치
```bash
npm install
```

### 2. 환경 변수 설정
```bash
cp .env.example .env
# 필수 환경 변수:
DATABASE_URL=postgresql://user:pass@localhost:5432/audit2
JWT_SECRET=your-random-secret-key
REDIS_URL=redis://localhost:6379
CLIENT_URL=http://localhost:3000
```

### 3. 데이터베이스 마이그레이션
```bash
npm run db:migrate
npm run db:seed
```

### 4. 개발 서버 시작
```bash
npm run dev              # 웹 + API 동시 실행
npm run dev:api         # 백엔드만 실행
npm run dev:web         # 프론트엔드만 실행
```

---

## 📝 API 문서 (상세)

각 모듈별 API 명세는 `docs/api-spec.md`에 생성됨

---

## 🎯 개발 Roadmap

- [ ] **Phase 1** (2 주): 인증 시스템 + 기본 CRUD 기능 구현
- [ ] **Phase 2** (3 주): 자산 관리 및 진단 엔진 개발  
- [ ] **Phase 3** (3 주): Gap 분석 모듈 + ISMS-P 매핑 완성
- [ ] **Phase 4** (2 주): 보고서 생성 + PDF export 구현
- [ ] **Phase 5** (1 주): 알림 서비스 + 텔레그램 연동
- [ ] **Phase 6** (1 주): 성능 최적화 및 보안 Hardening

---

## 📞 연락처

개발 팀: gimjonghwan319@gmail.com
문서 이슈: gimjonghwan319@gmail.com
```

