# CERT SecuAudit 2.0 - 아키텍처 문서

## 📋 시스템 개요

CERT SecuAudit 2.0은 KISA 기반 AI 자동 취약점 진단과 ISMS-P 갭 분석을 제공하는 MicroSaaS 플랫폼입니다.

## 🏗️ 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │  Web App     │  │ Admin Panel  │  │  Landing Page    │  │
│  │  Next.js 14  │  │  Next.js 14  │  │  Next.js 14      │  │
│  │  (port 3000) │  │  (port 3002) │  │                  │  │
│  └──────────────┘  └──────────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  API GATEWAY (Node.js/Express)               │
│  ┌────────┐ ┌────────┐ ┌──────┐ ┌────────┐ ┌────────────┐  │
│  │ Auth   │ │ Assets │ │Audit │ │ Gap    │ │ Reports    │  │
│  │ Routes │ │ Routes │ │Routes│ │ Routes │ │ Routes     │  │
│  └────────┘ └────────┘ └──────┘ └────────┘ └────────────┘  │
│  ┌────────┐ ┌────────┐ ┌──────┐ ┌────────┐ ┌────────────┐  │
│  │Dash-   │ │Payments│ │Admin │ │Inquiry │ │ Operations │  │
│  │board   │ │ Routes │ │Routes│ │ Routes │ │ Routes     │  │
│  └────────┘ └────────┘ └──────┘ └────────┘ └────────────┘  │
└─────────────────────────────────────────────────────────────┘
                            │
                ┌───────────┼───────────┐
                ▼           ▼           ▼
┌──────────────────┐ ┌──────────┐ ┌────────────────────────┐
│  PostgreSQL 16   │ │  Redis 7 │ │  Python Engine (FastAPI)│
│  - Users         │ │  Cache   │ │  - AI Analysis (GPT)   │
│  - Organizations │ │  Session │ │  - CVE/NVD Sync        │
│  - Assets        │ │          │ │  - OpenVAS/Nuclei Scan │
│  - Audit Results │ │          │ │  - PDF Report Gen      │
│  - Gap Analysis  │ │          │ │  - Whitelabel (F-14)   │
│  - Reports       │ │          │ │  - KISA RSS Feed       │
│  - Payments      │ │          │ │  (port 8000)           │
└──────────────────┘ └──────────┘ └────────────────────────┘
```

## 👥 사용자 역할 (RBAC)

1. **admin** - 전체 시스템 관리
2. **organization_admin** - 조직 내 모든 기능
3. **security_manager** - 진단 및 갭 분석 실행
4. **compliance_officer** - 운영명세서 작성
5. **viewer** - 보고서 읽기 전용

## 🗄️ 데이터베이스

핵심 테이블:
- `users` - 사용자 정보
- `organizations` - 조직 정보
- `assets` - 진단 대상 자산
- `audit_jobs` / `audit_results` - 진단 작업/결과
- `vulnerabilities` - 취약점 목록
- `gap_analysis` / `gap_analysis_history` - ISMS-P 갭 분석
- `operations` / `operations_history` - 운영명세서
- `reports` - 생성된 리포트
- `payments` - 결제 내역
- `signup_requests` / `account_recovery_requests` - 가입/복구 요청
- `notices` / `inquiries` - 공지/문의
- `admin_settings` - 시스템 설정
- `audit_logs` - 감사 로그

## 🔐 보안

- JWT 인증 (24시간 만료)
- bcrypt 비밀번호 해싱 (cost: 12)
- Rate Limiting (auth: 10/15분, global: 200/15분)
- Helmet 보안 헤더
- CORS 제한
- TLS 1.3 전송 암호화
- AES-256 저장 암호화

## 📊 정보 아키텍처 (UX정의서 기준)

```
🏠 홈 (대시보드)
  ├── 종합 보안 점수
  └── 빠른 액션

📋 자가진단 (F-01)
  ├── 체크리스트 진행
  └── 진단 이력

🔍 취약점 스캔 (F-02)
  ├── 새 스캔 시작
  ├── 스캔 결과
  └── 스캔 이력

📊 갭 분석 (F-03)
  ├── ISMS-P (102개 통제항목)
  ├── ISO 27001
  └── 다중 기준 비교

📄 리포트 (F-05)
  ├── 리포트 생성
  └── 리포트 이력

⚙️ 설정
  ├── 조직 관리
  ├── 보안 설정
  ├── 알림 설정
  └── 플랜 & 결제
```

## 🚀 배포

- **Web/Admin**: Vercel 또는 AWS ECS
- **API**: AWS ECS Fargate
- **Engine**: AWS ECS Fargate (Python)
- **DB**: AWS RDS PostgreSQL (Seoul region)
- **CI/CD**: GitHub Actions
