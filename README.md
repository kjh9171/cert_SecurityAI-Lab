# CERT SecuAudit 2.0 - 보안 감사 플랫폼

> KISA 기반 AI 자동 취약점 진단 + ISMS-P 갭 분석 MicroSaaS

## 🚀 Docker로 시작하기

### 1. 환경 변수 설정
```bash
cp .env.example .env
# .env 파일에서 API 키 등 필수 값 설정
```

### 2. 전체 서비스 실행
```bash
docker-compose up -d --build
```

### 3. 서비스 확인
```bash
docker-compose ps
docker-compose logs -f
```

### 4. 접속
- **웹 앱**: http://localhost
- **관리자**: http://localhost/admin
- **API**: http://localhost/api/health

### 5. 중지
```bash
docker-compose down
docker-compose down -v  # 볼륨까지 삭제 (DB 데이터 초기화)
```

## 📋 서비스 구성

| 서비스 | 포트 | 설명 |
|--------|------|------|
| nginx | 80, 443 | 리버스 프록시 |
| web | 3000 | Next.js 메인 웹 |
| admin | 3002 | Next.js 관리자 패널 |
| api | 3001 | Express.js API 서버 |
| engine | 8000 | FastAPI AI/스캔 엔진 |
| db | 5432 | PostgreSQL |
| redis | 6379 | Redis 캐시 |

## 📁 프로젝트 구조

```
audit2microsaas/
├── apps/
│   ├── web/                 # Next.js 14 메인 웹
│   └── admin/               # Next.js 14 관리자 패널
├── packages/
│   ├── api/                 # Express.js API Gateway
│   ├── engine/              # FastAPI AI/스캔 엔진
│   ├── db/                  # PostgreSQL 스키마
│   ├── ui/                  # 공통 UI 컴포넌트
│   ├── types/               # TypeScript 타입
│   └── utils/               # 공통 유틸리티
├── nginx/                   # Nginx 리버스 프록시
├── infra/                   # Terraform IaC
├── .github/workflows/       # CI/CD
└── docker-compose.yml       # Docker 전체 서비스
```

## 🛠️ 개발 환경

```bash
npm install
npm run dev          # 웹 + API + 엔진 동시 실행
npm run dev:web      # 웹만 (포트 3000)
npm run dev:api      # API만 (포트 3001)
npm run dev:engine   # Python 엔진만 (포트 8000)
```

## 📊 주요 기능

| 기능 | 설명 | 플랜 |
|------|------|------|
| F-01 보안 자가진단 체크리스트 | KISA 기반 80+ 항목 | Free/Pro/Ent |
| F-02 AI 취약점 자동 스캔 | 서버/네트워크 취약점 탐지 | Pro/Ent |
| F-03 ISMS-P 갭 분석 | 102개 통제항목 매핑 | Pro/Ent |
| F-04 보안 대시보드 | 종합 점수, 위험 분포 | Free/Pro/Ent |
| F-05 취약점 리포트 | PDF/Word 리포트 생성 | Pro/Ent |
| F-11 위협 인텔리전스 | CVE/NVD 실시간 연동 | Ent |
| F-14 화이트라벨/API | 자체 브랜딩 + REST API | Ent |

## 💰 요금제

| 구분 | Free | Pro | Enterprise |
|------|------|-----|------------|
| 가격 | 무료 | ₩79,000/월 | ₩390,000/월~ |
| 사용자 | 1인 | 최대 3인 | 무제한 |
| AI 스캔 | - | 월 5회 | 무제한 |

## 📞 연락처

- 개발팀: gimjonghwan319@gmail.com
- CERT Security Lab (주서트)
