# CERT SecuAudit 2.0 - 아키텍처

## 기술 스택

### Frontend
- **Next.js 14** + TypeScript + Tailwind CSS
- Vercel 배포, App Router 사용

### Backend (API Gateway)
- **Node.js** (Fastify)
- RESTful API 제공

### Database
- **PostgreSQL**: 멀티테넌트 스키마 구조
- **Redis**: 세션/캐싱용

### AI 엔진
- **Python FastAPI**: 취약점 분석 및 AI 모델
- OpenAI GPT-4o + LangChain

### 인프라
- AWS Seoul (ECS Fargate)
- RDS PostgreSQL
- S3: 리포트 저장소

---

## 아키텍처 다이어그램

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                             │
│  ┌──────────────┐    ┌──────────────┐                       │
│  │   Web App    │    │ Admin Panel  │                       │
│  │  (Next.js)   │    │  (Next.js)   │                       │
│  └──────────────┘    └──────────────┘                       │
└─────────────────────────────────────────────────────────────┘
                        ↓ HTTPS/TLS
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway Layer                         │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Node.js API Gateway                     │    │
│  │  - 인증/인가 (JWT)                                  │    │
│  │  - 라우팅                                           │    │
│  │  -レート制限                                         │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                        ↓ gRPC/REST
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │ Auth     │  │ Audit    │  │ Report   │                  │
│  │ Service  │  │ Service  │  │ Service  │                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
│  ┌──────────┐  ┌──────────┐                                │
│  │ Scan     │  │ Gap      │                                │
│  │ Service  │  │ Analysis │                                │
│  └──────────┘  └──────────┘                                │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│                    AI Engine Layer                           │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Python FastAPI Server                   │    │
│  │  - 취약점 분석                                       │    │
│  │  - AI 모델 (GPT-4o)                                 │    │
│  │  - CSV 스캔 엔진                                    │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                                │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │PostgreSQL│  │ Redis    │  │ S3       │                  │
│  ├──[DB]───┤  ├──[Cache]─┤  ├──[Storage]──┤                │
│  └──────────┘  └──────────┘  └──────────┘                  │
└─────────────────────────────────────────────────────────────┘
```

---

## 데이터 흐름

### 취약점 스캔 플로우

1. **클라이언트**: `/scans` endpoint 를 통해 스캔 요청
2. **API Gateway**: 인증 검증 후 `ScanService.create()` 호출
3. **Database**: `scan` 테이블에 기록, 상태 `running` 으로 설정
4. **AI Engine**: Python 서버가 스캔 작업 수행 (백그라운드)
5. **결과 저장**: 각 취약점 데이터 PostgreSQL 에 저장
6. **클라이언트**: WebSocket 또는 polling 로 결과 실시간 수신

### 리포트 생성 플로우

1. **API**: `/reports` endpoint 호출
2. **AuditService**: 감사 결과 조회
3. **ReportGenerator**: PDF/Word 템플릿 렌더링
4. **S3**: 리포트 파일 업로드, URL 반환
5. **클라이언트**: 공유 링크 생성 및 다운로드

---

## 보안 아키텍처

### 인증/인가

```
User → OAuth 2.0 (Google/Kakao) → JWT 토큰 발급 → API 요청
                    ↓
             RBAC 권한 검증 (Admin/Analyst/Viewer)
```

### 데이터 암호화

- **전송**: TLS 1.3
- **저장**: AES-256 (S3, PostgreSQL)
- **비밀번호**: bcrypt 해싱

### 감사 로그

모든 API 호출은 `audit_logs` 테이블에 기록:
- 사용자 ID
- 행동을 위한 액션
- 리소스 타입 및 ID
- 타임스탬프

---

## 배포 아키텍처

### Development
```
Local Machine → GitHub Codespace (Optional)
```

### Staging/Production
```
Vercel: Frontend 자동 배포 (Webhook)
AWS ECS Fargate: Backend 서비스
  └─ Blue/Green 배포 전략
RDS PostgreSQL: 다중 AZ 설정
S3: 리포트 저장소 + CDN 연동
```

### 모니터링
- CloudWatch Logs/Alarms
- X-Ray: 분산 추적
- Sentry: 에러 모니터링
