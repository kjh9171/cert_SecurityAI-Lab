# CERT SecuAudit 2.0

수익형 보안 감사 플랫폼 — AI 자동 취약점 진단 및 ISMS-P 갭 분석 MicroSaaS

## 📖 프로젝트 구조

```
audit2microsaas/
├── apps/
│   ├── web/          # Next.js 웹 애플리케이션 (포트 3001)
│   └── admin/        # 관리자 패널 (포트 3002)
├── packages/
│   ├── types/        # TypeScript 타입 정의
│   ├── ui/           # React UI 컴포넌트 라이브러리
│   ├── utils/        # 유틸리티 함수
│   └── db/           # 데이터베이스 스키마 및 시드 데이터
├── docs/             # 문서 (API, 아키텍처)
├── .env.example      # 환경 변수 템플릿
├── package.json      # 루트 패키지 파일
└── build.sh          # 빌드 스크립트
```

## 🚀 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.example` 파일을 복사하고 필요에 맞게 수정하세요:

```bash
cp .env.example .env
```

필수 환경 변수:

- `DATABASE_URL`: PostgreSQL 연결 문자열
- `NEXTAUTH_SECRET`: 인증 시크릿 키

### 3. 데이터베이스 설정

```bash
npm run db:migrate
npm run db:seed
```

### 4. 개발 서버 시작

```bash
npm run dev
```

개발 서버는 다음 포트를 사용합니다:

- Web App: http://localhost:3001
- Admin Panel: http://localhost:3002

### 5. 프로덕션 빌드

```bash
./build.sh
```

## 📚 기술 스택

| 레이어 | 기술 |
|--------|------|
| Frontend | Next.js 14 + TypeScript + Tailwind CSS |
| Backend API | Node.js (Fastify) |
| Database | PostgreSQL + Redis |
| AI Engine | Python FastAPI + LangChain |
| Auth | Supabase Auth + OAuth 2.0 |
| Deploy | Vercel (Frontend), AWS ECS (Backend) |

## 🎯 주요 기능

- **보안 자가진단 체크리스트**: KISA 가이드 기반 셀프 진단 (80+ 항목)
- **AI 취약점 스캔**: API 기반 에이전트리스 방식 자동 탐지
- **ISMS-P 갭 분석**: 102 개 통제항목 매핑 및 미충족 분류
- **보안 리포트 생성**: PDF/Word 형식 정형 리포트 자동 생성
- **팀 협업 관리**: RBAC 기반 권한 관리 (Admin/Analyst/Viewer)

## 💰 플랜

| 구분 | Free | Pro | Enterprise |
|------|------|-----|------------|
| 가격 | 무료 | ₩79,000/월 | ₩390,000/월~ |
| 사용자 수 | 1 인 | 최대 3 인 | 무제한 |
| AI 스캔 | 제공 안 함 | 월 5 회 | 무제한 |
| 리포트 | 요약 온라인 | PDF 다운로드 | 화이트라벨 |

## 📖 문서

- [기능정의서](CERT_SecuAudit_기능정의서_v1.0.md)
- [UX 정의서](CERT_SecuAudit_UX정의서_v1.0.md)
- [API 문서](docs/api.md)
- [아키텍처](docs/architecture.md)

## 📄 라이선스

MIT License

---

**CERT Security Lab (주서트)** | 보안을 쉽게, 신뢰를 빠르게
