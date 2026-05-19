# 구조 정의서 (Structure Definition)

본 문서는 `audit2microsaas` 프로젝트의 파일 디렉토리 구조 및 데이터베이스 설계 아키텍처를 정의합니다.

## 1. 디렉토리 구조 (Directory Structure)

프로젝트는 Next.js 14 App Router 기반으로 구성되어 있으며 다음과 같은 주요 디렉토리를 가집니다.

```
/
├── prisma/                 # Prisma 스키마 및 마이그레이션 파일
│   ├── schema.prisma       # 메인 데이터베이스 스키마
│   └── seed.ts             # 초기 데이터 시딩 스크립트
├── public/                 # 정적 리소스 (이미지, 아이콘 등)
├── src/                    # 애플리케이션 소스 코드
│   ├── app/                # Next.js App Router 뷰(View) 및 API
│   │   ├── (admin)/        # 관리자 레이아웃 그룹
│   │   ├── (public)/       # 퍼블릭 레이아웃 그룹 (로그인 전)
│   │   ├── api/            # REST API 라우트 핸들러
│   │   ├── admin/          # 관리자 대시보드 페이지
│   │   ├── dashboard/      # 사용자 대시보드 페이지
│   │   ├── gap/            # Gap 분석 기능 (요약/결과)
│   │   └── ... (기타 페이지)
│   ├── components/         # 재사용 가능한 React 컴포넌트
│   ├── data/               # 더미 데이터 또는 상수 매핑 정보
│   ├── lib/                # 코어 라이브러리 (auth, db, utils)
│   └── types/              # TypeScript 타입 정의
├── docs/                   # 프로젝트 명세서 및 아카이브 (프로토타입 등)
├── README.md               # 프로젝트 요약본
└── package.json            # 의존성 모듈 명세
```

## 2. 시스템 아키텍처 (System Architecture)

- **프론트엔드**: React 서버 컴포넌트(Server Components)와 클라이언트 컴포넌트(Client Components)를 분리하여 성능 향상. 상태 관리는 React Hooks 및 URL Params를 주로 활용.
- **백엔드**: Next.js Route Handlers (`/api/*`)를 활용한 서버리스 아키텍처. 
- **데이터베이스**: PostgreSQL 기반의 NeonDB 활용. Prisma ORM으로 데이터 스키마 모델링 및 마이그레이션.
- **인증 파이프라인**: 
  - `NextAuth.js v5` + JWT Session 방식. 
  - `middleware.ts`에서 글로벌 쿠키 감지(`authjs.session-token`)를 통해 비정상 접근 차단 및 리다이렉트 제어.

## 3. 핵심 데이터베이스 스키마 (Database Models)

- **인증 및 유저 (Auth & User)**
  - `User`: 계정 정보, 패스워드 해시, 상태(Status), 역할(Role), 플랜 종류 저장.
  - `Session`, `VerificationToken`, `PasswordResetToken`: 상태 관리를 위한 임시 토큰 관리.
- **비즈니스 데이터 (Business Data)**
  - `AuditReport`: 자산별 진단 결과 요약 데이터 (AI 분석 결과, 취약점 개수).
  - `FileUpload`: 진단 로그 등 파일 메타데이터 저장.
  - `GapAnalysis` / `GapAnalysisItem`: 컴플라이언스(ISMS-P)별 통제항목 현황 평가 및 점수화.
  - `OperationStatement`: 운영명세서 작성 데이터 저장.
  - `Script`: Unix/Windows/Network 자산 유형별 진단 템플릿 스크립트.
  - `Board`: 문의하기(Inquiry), 공지사항 통합 관리(비회원/회원 외래키 Optional 설정 적용).
- **결제 및 구독 (Billing)**
  - `Plan`: Free, Standard, Premium 플랜 정의.
  - `Payment`: PayPal 및 계좌이체 결제 내역 관리.
