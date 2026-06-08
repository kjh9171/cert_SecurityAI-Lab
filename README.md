# CERT SecurityAI Lab

> KISA 기반 AI 보안 자동 진단 플랫폼 — ISMS-P 대응 SaaS

중기업과 스타트업을 위한 **ISMS-P 기반 AI 자동 보안 진단 서비스**입니다. 자산 등록 → 진단 → AI 분석 → 갭 분석 → 운영명세서 → 통합 보고서로 이어지는 **전담당 보안 컴플라이언스 워크플로우**를 제공합니다.

---

## 기술 스택

| 계층 | 기술 | 버전 |
|------|------|------|
| **프레임워크** | Next.js 14 (App Router) | 14.2.x |
| **UI** | React 18 + Tailwind CSS | 18.x |
| **언어** | TypeScript | 5.x |
| **인증** | NextAuth.js (JWT + Credentials) | 4.24.x |
| **데이터베이스** | PostgreSQL (NeonDB) | 16.x |
| **ORM** | Prisma | 5.22.x |
| **AI** | Google Generative AI (Gemini) | 0.24.x |
| **결제** | PayPal NCP | - |
| **배포** | Vercel (서울 리전 icn1) | - |
| **서버** | @swc/core | 1.15.x |
| **유틸** | bcrypt, nodemailer, recharts, dompurify | - |

---

## 프로젝트 구조

```
src/app/
├── (app)/          # 인증 필요 페이지 (15 개 주요 라우트)
│   ├── admin/      # 관리자 대시보드 (users/scans/inquiries/notices/manuals/payments 등)
│   ├── assets/     # 자산 관리 + 네트워크 다이어그램
│   ├── checklist/  # ISMS-P 자가진단 체크리스트
│   ├── dashboard/  # 메인 대시보드 (통계/위젯/공지사항)
│   ├── diagnostics/# 진단 상세 페이지
│   ├── gap/        # 갭분석 (Enterprise)
│   ├── manual/     # 운영명세서 (Enterprise)
│   ├── onboarding/ # 온보딩
│   ├── pricing/    # 구독 플랜
│   ├── reports/    # 통합 보고서 (Enterprise)
│   ├── scan/       # 취약점 스캔
│   ├── risk-assessment/ # 리스크 평가
│   ├── unified-report/ # 통합 리포트 에디터
│   ├── settings/   # 설정
│   ├── contact/    # 문의
│   └── auth/       # 로그인/회원가입/비밀번호 관리
├── api/            # REST API (80+ route handlers)
│   ├── admin/      # 관리자 CRUD + 통계 + 로그
│   ├── auth/       # NextAuth + 회원가입 + 이메일 인증
│   ├── scan/       # 진단 업로드/AI 분석 + 스크립트 관리
│   ├── gap/        # 갭분석 연산 + 연도 생성
│   ├── checklist/  # 체크리스트 CRUD + AI 초안
│   ├── compliance/ # 컴플라이언스 관리
│   ├── cve/        # CVE 검색 + 캐시
│   ├── dashboard/  # 대시보드 통계
│   ├── evaluations/# 평가 관리 + AI 초안 + export
│   ├── gap-analysis/# 갭분석 리포트 + 점수 계산
│   ├── ismsspec/   # ISMS 운영명세서
│   ├── isms-manuals/# ISMS 매뉴얼
│   ├── inquiries/  # 1:1 문의
│   ├── manual/     # 운영명세서 버전 관리
│   ├── notices/    # 공지사항
│   ├── payments/   # 결제 + 구독 관리
│   ├── reports/    # 보고서 관리
│   ├── scan/       # 스캔 결과
│   ├── unified-view/# 통합 뷰
│   └── upload/     # 증적/공지 첨부파일
├── auth/           # 인증 페이지 (login/register/password)
├── components/     # 재사용 UI 컴포넌트
│   ├── layout/     # AppLayout, Navbar, Sidebar
│   └── ui/         # Button, Card, Input, Badge, ProgressBar, DataTable, Modal
├── lib/            # 유틸리티 + 싱글톤
│   ├── auth.ts     # NextAuth 설정 (JWT + Credentials)
│   ├── prisma.ts   # Prisma 싱글톤 (로깅 설정)
│   ├── ai.ts       # Gemini 분석 엔진
│   ├── permissions.ts # 권한 체크 유틸
│   ├── plan-guard.ts # 플랜 제한 검사
│   ├── activity.ts # 활동 로그 기록
│   ├── notifications.ts # 인앱 알림 발송
│   └── telegram.ts # 텔레그램 알림 발송
├── types/          # TypeScript 타입
│   └── next-auth.d.ts # NextAuth 타입 확장
├── middleware.ts   # 인증 + 권한 + 플랜 미들웨어
├── layout.tsx      # 루트 레이아웃
├── page.tsx        # 랜딩 페이지 (use client)
├── privacy/page.tsx # 개인정보처리방침
├── terms/page.tsx   # 이용약관
└── pricing-comparison/page.tsx # 플랜 비교
```

---

## 목차

- [서비스 설계 개요](#서비스-설계-개요)
- [기능 정의서](#기능-정의서)
- [시스템 아키텍처](#시스템-아키텍처)
- [데이터 모델](#데이터-모델)
- [API 명세](#api-명세)
- [인증 및 권한](#인증-및-권한)
- [시작하기](#시작하기)
- [변경 이력](#변경-이력)
- [배포 가이드](#배포-가이드)
- [라이선스](#라이선스)

---

## 서비스 설계 개요

### 대상 고객
- **ISMS-P 인증을 준비하는 중기업 및 스타트업** (정보보호 전담인력 부재)
- **연 1회 의무 정보보호 실태보고서 제출 대상 기업**
- **기존 수동/엑셀 기반 보안 관리를 자동화하려는 조직**

### 핵심 가치
1. **AI 기반 자동화** — Google Gemini로 취약점 분석 및 ISMS-P 매핑 자동화
2. **All-in-One** — 자산관리 → 진단 → 갭분석 → 보고서 → 운영명세서 단일 플랫폼
3. **단계별 플랜** — FREE(입문) → PRO(본격진단) → ENTERPRISE(완전컴플라이언스)

### 사용자 여정

```
가입 → 자산등록 → 진단파일 업로드 → AI 취약점 분석 → 체크리스트 평가
  → 갭분석(Gap Analysis) → ISMS-P 통제항목 매핑 → 운영명세서 작성
  → 최종결제(Year Assessment) → 통합 보고서 생성 → 보고서 출력/제출
```

### 서비스 구성도 (레이어)

```
┌─────────────────────────────────────────────────────┐
│                   Web UI (Next.js App Router)         │
│  랜딩  │  대시보드  │  진단  │  갭분석  │  관리자     │
├─────────────────────────────────────────────────────┤
│              API Route Handlers (REST)                │
│  auth  │  scan  │  gap  │  compliance  │  admin     │
├─────────────────────────────────────────────────────┤
│              AI Engine (Google Gemini)                │
│  취약점 분석  │  ISMS-P 매핑  │  보고서 자동생성      │
├─────────────────────────────────────────────────────┤
│              Prisma ORM + NeonDB (PostgreSQL)         │
│  User  │  Asset  │  Scan  │  Gap  │  Report  │  ... │
└─────────────────────────────────────────────────────┘
```

---

## 기능 정의서

### 1. 인증 및 계정 관리

| 기능 | 설명 | 접근 |
|------|------|------|
| 회원가입 | 이메일/비밀번호 기반 가입 (bcrypt 해싱) | PUBLIC |
| 로그인 | Credentials Provider (NextAuth.js JWT) | PUBLIC |
| 비밀번호 재설정 | 이메일 인증 → 비밀번호 변경 | PUBLIC |
| 비밀번호 강제변경 | 최초 로그인/관리자 초기화 시 `mustChangePassword` 플래그 | USER |
| 이메일 인증 | 가입 시 이메일 검증 (선택) | PUBLIC |
| 역할 체계 | `USER` / `MANAGER` / `ADMIN` 3단계 | - |
| 구독 플랜 | `FREE` / `PRO` / `ENTERPRISE` | - |
| 계정 정지 | 관리자에 의한 일시정지/활성화 | ADMIN |

### 2. 자산 관리

| 기능 | 설명 | 플랜 |
|------|------|------|
| 자산 등록 | IP/도메인/호스트명 기반 자산 추가 | FREE+ |
| 네트워크 존 분류 | DMZ / Internal / External 구분 | PRO+ |
| IP 추적 | 다중 IP 주소 관리 (JSON 배열) | PRO+ |
| 자산 수정/삭제 | 등록된 자산 정보 변경 및 삭제 | FREE+ |
| 자산 목록 조회 | 전체 자산 현황 대시보드 | FREE+ |

### 3. AI 진단 (스캔)

| 기능 | 설명 | 플랜 |
|------|------|------|
| 진단 파일 업로드 | JSON/TXT 진단 결과 업로드 | FREE+(제한) / PRO+ |
| AI 취약점 분석 | Google Gemini 기반 자동 분석 | PRO+ |
| 심각도 분류 | Critical / High / Medium / Low | PRO+ |
| ISMS-P 자동 매핑 | 취약점 ↔ 통제항목 연계 (vuln_mappings) | PRO+ |
| 진단 이력 조회 | 과거 진단 결과 히스토리 | FREE+ |
| 진단 횟수 제한 | FREE: 월 5회, PRO: 월 50회, ENTERPRISE: 무제한 | 플랜별 |
| 개선율 추적 | 최초 vs 최신 진단 점수/위험도 비교 | PRO+ |

### 4. 자가진단 체크리스트

| 기능 | 설명 | 플랜 |
|------|------|------|
| ISMS-P 기반 체크리스트 | 80개 통제항목 자가평가 | FREE+ |
| 카테고리 분류 | 망분리/접근제어/암호화/백업/보안정책 등 | FREE+ |
| AI 초안 생성 | Gemini 기반 평가 초안 자동 작성 | PRO+ |
| 증적 파일 첨부 | 평가 항목별 증적 업로드 | PRO+ |
| 진행률 표시 | 실시간 완료율 트래킹 | FREE+ |
| 저장/복원 | 이전 답변 유지 및 재수정 | FREE+ |

### 5. 갭 분석 (Gap Analysis)

| 기능 | 설명 | 플랜 |
|------|------|------|
| 통제항목별 평가 | Y/P/N/NA 4단계 준수여부 평가 | ENTERPRISE |
| 연도별 평가 | 연도별 평가 이력 관리 (YearAssessment) | ENTERPRISE |
| 운영명세서 작성 | 통제항목별 운영 세부내용 기재 | ENTERPRISE |
| 증적 기록 | 평가별 증거 및 관련 문서 연결 | ENTERPRISE |
| 최종 결제 | 책임자 승인 워크플로우 (YearAssessmentFinalization) | ENTERPRISE |
| 갭 점수 산출 | 통제항목별/전체 컴플라이언스 점수 | ENTERPRISE |

### 6. 운영명세서 (Operation Manual)

| 기능 | 설명 | 플랜 |
|------|------|------|
| 명세서 작성 | ISMS-P 통제항목별 운영명세서 작성 | ENTERPRISE |
| 버전 관리 | 수정 이력 및 버전 추적 (ManualVersion) | ENTERPRISE |
| 승인 워크플로우 | 작성 → 제출 → 승인/반려 | ENTERPRINE |
| 서명/결재 | 전자서명 및 결재일시 기록 | ENTERPRISE |

### 7. 통합 보고서

| 기능 | 설명 | 플랜 |
|------|------|------|
| 통합 보고서 생성 | 진단 + 갭분석 + 운영명세서 통합 | ENTERPRISE |
| 보고서 타입 | comprehensive / gap-only / scan-only | ENTERPRISE |
| 편집기 상태 저장 | TipTap 기반 에디터 상태 유지 (Json) | ENTERPRISE |
| 보고서 출력 | PDF/인쇄 가능한 포맷 | ENTERPRISE |

### 8. 관리자 대시보드

| 기능 | 설명 |
|------|------|
| 개요 (Overview) | 전체 통계, 최근 활동, 알림, 구독 분석 |
| 사용자 관리 | 회원 목록/검색, 역할/플랜 변경, 정지/활성화 |
| 진단 관리 | 전체 스캔 현황, 점수 통계, 상태별 분류 |
| 문의 관리 | 사용자 문의 조회 및 답변 |
| 공지사항 관리 | 공지 CRUD, 첨부파일, 게시기간 설정 |
| 결제 관리 | 구독 현황, 승인/거절/환불/수정 |
| ISMS 검토 | 통제항목 검토요청 승인/반려 |
| 컴플라이언스 통계 | 항목별 평가 현황 집계 |

### 9. 알림 시스템

| 기능 | 설명 |
|------|------|
| 인앱 알림 | Notification 모델 기반 읽음/안읽음 |
| 역할/플랜 기반 알림 | 특정 역할 또는 플랜 사용자 대상 발송 |
| 텔레그램 알림 | 결제 요청/승인/거절 시 관리자 텔레그램 발송 |

---

## 시스템 아키텍처

### 데이터 흐름

```
[Client] ←→ [Next.js API Routes] ←→ [Prisma ORM] ←→ [NeonDB (PostgreSQL)]
                     ↕
              [Google Gemini AI]
                     ↕
              [파일 업로드: public/uploads/]
```

### 주요 관계 다이어그램

```
User 1──N Account / Session / Asset / ScanUpload / GapAnalysis
User 1──N OperationManual / Report / Notification / Inquiry
User 1──N UnifiedReportEditorState / YearAssessmentFinalization

Asset 1──N Diagnostic (진단 이력)
Diagnostic 1──N Evaluation (통제항목 평가)
Evaluation N──1 ISMSControl (통제항목)

ScanUpload 1──N Vulnerability / ScanResult / ServerCVEFinding
ScanResult N──1 ISMSControl (취약점→통제 매핑)

GapAnalysis N──1 ISMSControl (갭분석 대상)
GapAnalysis 1──N ScanResult / UnifiedReport
UnifiedReport N──1 User

OperationManual 1──N ManualVersion (버전 이력)

Notice 1──N NoticeAttachment

YearAssessmentFinalization 1──N FinalizationApproval
```

### 보안 아키텍처

```
Request → Middleware (JWT 검증)
  ├── Public Routes (/, /auth/*, /pricing/*, etc.) → 통과
  ├── Protected Routes (JWT 필수)
  │   ├── /gap, /manual, /reports → Plan === 'ENTERPRISE' (필터)
  │   ├── /admin/* → Role === 'ADMIN' or canInitiateIsmsReview
  │   └── 기타 → JWT 유효성만 확인
  └── mustChangePassword=true → /auth/update-password 강제 리다이렉트
```

---

## 기술 스택

| 계층 | 기술 | 버전 |
|------|------|------|
| 프레임워크 | Next.js (App Router) | 14.2.x |
| UI | React + Tailwind CSS | 18.x |
| 언어 | TypeScript | 5.x |
| 인증 | NextAuth.js (JWT) | 4.x |
| 데이터베이스 | PostgreSQL (NeonDB) | 16.x |
| ORM | Prisma | 5.22.x |
| AI | Google Generative AI (Gemini) | SDK |
| 결제 | PayPal NCP (결제링크) | - |
| 배포 | Vercel (서울 리전) | - |

---

## 데이터 모델

전체 스키마는 `prisma/schema.prisma`에 정의되어 있습니다. 주요 모델과 인덱스 현황:

| 모델 | 주요 필드 | 인덱스 | 비고 |
|------|----------|--------|------|
| **User** | id, email, password, role(enum), plan(enum), status(enum) | role, plan, status | JWT 토큰에 role/plan 캐시 |
| **Account** | userId, provider, providerAccountId | @@unique(provider, providerAccountId) | NextAuth OAuth 계정연동 |
| **Session** | sessionToken, userId, expires | sessionToken(unique) | NextAuth 세션 |
| **Asset** | userId, name, type, address, networkZone, status | userId | - |
| **Diagnostic** | userId, assetId, ipAddress, osInfo, status | userId, status, ipAddress | 대용량 text 필드 다수 |
| **Evaluation** | diagnosticId, checkId, severity, complianceStatus | checkId, complianceStatus, userId | @@unique(diagnosticId, checkId) |
| **Inquiry** | title, content, status(enum), userId | status, userId | 답변/게스트 지원 |
| **ScanHistory** | userId, target, status, score, rawResult | userId, target, status | - |
| **ChecklistAnswer** | userId, question, answer | @@unique(userId, question) |  |
| **ISMSControl** | code(unique), domain, area, title, order | domain, area | 80개 통제항목 마스터 |
| **ISMSSpec** | userId, controlId, version, status | userId, status, complianceStatus | @@unique(userId, controlId, version) |
| **GapAnalysis** | userId, complianceItemId, year, status | userId, year | @@unique(userId, complianceItemId, year) |
| **ScanUpload** | userId, assetId, fileName, score, rawResult | userId | scan_uploads 테이블 |
| **Vulnerability** | scanUploadId, cveId, title, severity | scanUploadId, severity | vulnerabilities 테이블 |
| **ScanResult** | userId, scanUploadId, complianceItemId, linkageType | userId, gapAnalysisId, scanUploadId, complianceItemId, linkageType | 진단↔통제 연결 |
| **Report** | userId, assetId, title, type, content, status | userId, assetId | draft/published 상태 |
| **UnifiedReport** | userId, title, year, reportType, status | userId, year, reportType, status | + user relation Cascade |
| **OperationManual** | userId, title, status, version | userId, status | 승인 워크플로우 |
| **ManualVersion** | manualId, userId, version, content | manualId, userId, createdAt | 버전 이력 |
| **Notice** | title, content, type(enum), pinned, isPublished, deletedAt | type, isPublished, createdAt | 소프트딜리트(deletedAt) |
| **Notification** | userId, type, title, isRead, plan, role | (userId, isRead), createdAt, plan, role | 인앱 알림 |
| **Subscription** | userId, plan, paymentStatus | userId, paymentStatus | 결제 이력 |
| **YearAssessmentFinalization** | userId, year, status | userId, year | @@unique(userId, year) |
| **FinalizationApproval** | finalizationId, userId, approverName | finalizationId, userId | 다중 승인 |
| **PageAccessOverride** | userId, pagePath, access, expiresAt | userId, pagePath | 동적 접근제어 |
| **ActivityLog** | userId, type(enum), action, target | userId, type, createdAt | 감사 로그 |
| **CVECache** | cveId(unique), severity, cvssScore | severity, osType, fetchedAt | CVE 정보 캐시 |
| **ServerCVEFinding** | scanUploadId, cveId, severity | userId, scanUploadId, cveId, severity | CVE 탐지 결과 |

### 관계 설정 (Cascade)

대부분의 자식 모델은 `onDelete: Cascade`로 설정되어 상위 엔티티 삭제 시 연쇄 삭제됩니다:
- User → 모든 관계 모델 (Account, Asset, ScanUpload, GapAnalysis, Report, UnifiedReport 등)
- Asset → Diagnostic, Report, ScanScript
- Diagnostic → Evaluation
- ScanUpload → ScanResult, Vulnerability, ServerCVEFinding
- ISMSControl → GapAnalysis, ISMSSpec, ScanResult, VulnISMSMapping
- OperationManual → ManualVersion
- Notice → NoticeAttachment

### 인덱스 최적화 (v2.0.1)

주요 쿼리 경로에 따라 다음 인덱스가 추가되었습니다:

| 모델 | 추가된 인덱스 | 목적 |
|------|-------------|------|
| User | `role`, `plan`, `status` | 미들웨어 권한 체크, 관리자 필터 |
| Inquiry | `status`, `userId` | 미해결 문의 조회 |
| ScanHistory | `userId`, `target`, `status` | 진단 이력 조회 |
| Notice | `createdAt` | 공지사항 시간순 정렬 |
| Vulnerability | `scanUploadId`, `severity` | 취약점 목록/심각도 필터 |

---

## API 명세

### 인증 API

| 경로 | 메서드 | 설명 | 인증 |
|------|--------|------|------|
| `/api/auth/[...nextauth]` | POST | NextAuth 인증 처리 | - |
| `/api/auth/register` | POST | 회원가입 | - |
| `/api/auth/check-email` | POST | 이메일 중복 확인 | - |
| `/api/auth/reset-password` | POST | 비밀번호 재설정 | - |
| `/api/auth/update-password` | POST | 비밀번호 변경 | JWT |
| `/api/auth/resend-verification` | POST | 인증메일 재발송 | - |
| `/api/change-password` | PATCH | 비밀번호 변경 (로그인 후) | JWT |

### 진단(스캔) API

| 경로 | 메서드 | 설명 | 플랜 |
|------|--------|------|------|
| `/api/scan` | GET | 내 진단 목록 (take:50) | FREE+ |
| `/api/scan` | POST | 진단 파일 업로드 + AI 분석 | FREE+(제한) |
| `/api/scan/from-checklist` | POST | 체크리스트 기반 진단 생성 | PRO+ |
| `/api/scan/script` | GET | 진단 스크립트 목록 | FREE+ |
| `/api/scan/upload` | POST | 진단파일 업로드 (임시) | FREE+ |

### 갭분석 API

| 경로 | 메서드 | 설명 | 플랜 |
|------|--------|------|------|
| `/api/gap` | GET | 갭분석 현황 조회 | ENTERPRISE |
| `/api/gap` | POST | 갭분석 항목 저장 | ENTERPRISE |
| `/api/gap/create-year` | POST | 신규 연도 생성 | ENTERPRISE |
| `/api/gap/summary` | GET | 갭분석 요약 통계 | ENTERPRISE |
| `/api/gap-analysis/calculate` | POST | 갭 점수 계산 | ENTERPRISE |
| `/api/gap-analysis/controls` | GET | 통제항목별 분석 | ENTERPRISE |
| `/api/gap-analysis/report` | GET | 갭분석 보고서 | ENTERPRISE |

### 체크리스트 API

| 경로 | 메서드 | 설명 |
|------|--------|------|
| `/api/checklist` | GET | 내 체크리스트 조회 |
| `/api/checklist` | POST | 답변 저장 |
| `/api/checklist/save-evaluations` | POST | 평가 일괄 저장 |
| `/api/checklist/auto-populate` | POST | AI 초안 생성 |
| `/api/checklist/by-asset-type` | GET | 자산유형별 체크리스트 |

### 관리자 API

| 경로 | 메서드 | 설명 |
|------|--------|------|
| `/api/admin` | GET | 탭별 데이터 (users/scans/inquiries/notices 등 + 페이징) |
| `/api/admin` | PATCH | 사용자/공지/문의/결제 수정 |
| `/api/admin` | POST | 공지/자산/보고서 생성 |
| `/api/admin` | DELETE | 사용자/공지/문의/스캔/스크립트 등 삭제 |
| `/api/admin/stats` | GET | 통계 데이터 |
| `/api/admin/health` | GET | 시스템 상태 확인 |
| `/api/admin/logs` | GET | 활동 로그 조회 |

### 공지사항 API

| 경로 | 메서드 | 설명 |
|------|--------|------|
| `/api/notices` | GET | 공개 공지 목록 (take:50) |
| `/api/notices` | POST | 공지 생성 (ADMIN) |
| `/api/notices/[id]` | GET | 공지 상세 |
| `/api/notices/[id]` | PATCH | 공지 수정 (ADMIN) |
| `/api/notices/[id]` | DELETE | 공지 삭제 (ADMIN) |

### 기타 API

| 경로 | 메서드 | 설명 |
|------|--------|------|
| `/api/dashboard/stats` | GET | 대시보드 통계 |
| `/api/evaluations` | GET/POST | 평가 관리 |
| `/api/inquiries` | GET/POST | 1:1 문의 |
| `/api/reports` | GET/POST | 보고서 관리 |
| `/api/unified-view` | GET | 통합 뷰 데이터 |
| `/api/upload/evidence` | POST | 증적 파일 업로드 |
| `/api/upload/notice` | POST | 공지 첨부파일 업로드 |

### 페이징 처리 현황

| 엔드포인트 | 적용 현황 |
|-----------|----------|
| `/api/scan` (GET) | `take: 50` |
| `/api/notices` (GET) | `take: 50` |
| `/api/admin?tab=users` | `skip`/`take` + `page`/`pageSize`/`totalCount` |
| `/api/admin?tab=scans` | `take: 100` |
| `/api/admin?tab=inquiries` | `take: 100` |
| `/api/admin?tab=notices` | `take: 100` |
| `/api/admin?tab=manuals` | `take: 100` |
| `/api/admin?tab=scripts` | `take: 100` |
| `/api/admin?tab=assets` | `take: 100` |
| `/api/admin?tab=reports` | `take: 100` |
| `/api/admin?tab=payments` | `take: 100` |

---

## 인증 및 권한

### JWT 토큰 커스텀 필드

`src/lib/auth.ts`에서 세션 콜백을 통해 JWT에 다음 필드를 주입합니다:

```typescript
interface CustomToken {
  id: string;
  role: 'USER' | 'MANAGER' | 'ADMIN';
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
  canInitiateIsmsReview: boolean;
  mustChangePassword: boolean;
  isSecurityOfficer: boolean;
}
```

### 미들웨어 보호 규칙 (`middleware.ts`)

| 경로 패턴 | 조건 | 미충족 시 |
|-----------|------|----------|
| `/auth/*`, `/`, `/pricing/*` | 항상 허용 | - |
| `/api/auth/*` | 항상 허용 | - |
| 그 외 모든 경로 | JWT 필수 | `/auth/login` 리다이렉트 |
| `/gap`, `/manual`, `/reports` | `plan === 'ENTERPRISE'` | 업그레이드 안내 |
| `/admin/*` | `role === 'ADMIN'` or `canInitiateIsmsReview` | `/dashboard` 리다이렉트 |
| 전체 (mustChangePassword) | `mustChangePassword === false` | `/auth/update-password` 강제 |

### 플랜 제한 (Plan Guard)

`src/lib/plan-guard.ts` — 진단 횟수 제한 등 플랜별 기능 제어:

| 플랜 | 월 진단 횟수 | 갭분석 | 운영명세서 | 통합보고서 |
|------|-------------|--------|-----------|-----------|
| FREE | 5회 | ❌ | ❌ | ❌ |
| PRO | 50회 | ❌ | ❌ | ❌ |
| ENTERPRISE | 무제한 | ✅ | ✅ | ✅ |

---

## 프로젝트 구조

```
.
├── prisma/
│   └── schema.prisma              # DB 스키마 (30개 모델, 전체 DDL)
│
├── scripts/
│   ├── seed-admin.ts              # 관리자 계정 생성
│   ├── seed-compliance.ts         # ISMS-P 80개 통제항목 시드
│   ├── seed-vuln-mappings.ts      # 취약점-통제 매핑 시드
│   └── seed-scripts.ts            # 진단 스크립트 시드
│
├── src/
│   ├── app/
│   │   ├── (app)/                 # 인증 필요 페이지 그룹
│   │   │   ├── admin/             # 관리자 대시보드 (15개 탭)
│   │   │   ├── checklist/         # ISMS-P 자가진단
│   │   │   ├── dashboard/         # 메인 대시보드 (통계/위젯)
│   │   │   ├── diagnostics/       # 진단 상세
│   │   │   ├── gap/               # 갭분석 (Enterprise)
│   │   │   ├── manual/            # 운영명세서 (Enterprise)
│   │   │   ├── reports/           # 보고서 (Enterprise)
│   │   │   ├── scan/              # 취약점 스캔
│   │   │   └── ...                # settings, pricing, contact 등
│   │   │
│   │   ├── api/                   # REST API (50+ route handlers)
│   │   │   ├── admin/             # 관리자 CRUD + 통계
│   │   │   ├── auth/              # NextAuth + 회원가입
│   │   │   ├── scan/              # 진단 업로드/AI 분석
│   │   │   ├── gap/               # 갭분석 연산
│   │   │   ├── checklist/         # 체크리스트 CRUD
│   │   │   └── ...                # 30+ 추가 엔드포인트
│   │   │
│   │   ├── auth/                  # 로그인/회원가입 페이지
│   │   └── page.tsx               # 랜딩 페이지 (use client)
│   │
│   ├── components/
│   │   ├── layout/                # AppLayout, Navbar, Sidebar
│   │   └── ui/                    # Button, Card, Input, Badge,
│   │                                ProgressBar, DataTable, Modal
│   ├── lib/
│   │   ├── auth.ts                # NextAuth 설정 (JWT + Credentials)
│   │   ├── prisma.ts              # Prisma 싱글톤 (로깅 설정 포함)
│   │   ├── ai.ts                  # Gemini 분석 엔진
│   │   ├── permissions.ts         # 권한 체크 유틸
│   │   ├── plan-guard.ts          # 플랜 제한 검사
│   │   ├── activity.ts            # 활동 로그 기록
│   │   ├── notifications.ts       # 인앱 알림 발송
│   │   └── telegram.ts            # 텔레그램 알림 발송
│   │
│   └── types/
│       └── next-auth.d.ts         # NextAuth 타입 확장 (커스텀 필드)
│
├── middleware.ts                   # 인증 + 권한 + 플랜 미들웨어
├── vercel.json                     # Vercel 배포 설정
└── tailwind.config.ts              # Tailwind 테마 (cyan/dark navy)
```

---

## 시작하기

### 1. 환경 변수 설정

`.env` 파일을 프로젝트 루트에 생성하세요:

```env
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3001
GOOGLE_GENERATIVE_AI_API_KEY=your-gemini-api-key
```

### 2. 의존성 설치

```bash
npm install
```

### 3. 데이터베이스 동기화

```bash
npx prisma db push
```

### 4. 시드 데이터 생성 (순서 무관)

```bash
npm run seed:admin           # admin@certsecuaudit.com / Admin1234!
npm run seed:compliance      # ISMS-P 80개 통제항목
npm run seed:vuln-mappings   # 취약점-통제 매핑
npm run seed:scripts         # 진단 스크립트
```

### 5. 개발 서버 실행

```bash
npm run dev
```

http://localhost:3001 에서 확인하세요.

---

## 변경 이력

### v2.0.2 — Code Refactoring & Maintainability (2026-06-09)

#### 코드 리팩토링 및 모듈화

##### src/lib/ai.ts — 복잡한 파싱 로직 모듈화 (1038줄 → 10개 함수)
- **parseTxtResult** (150줄) → 5개 순수 함수로 분할:
  - `processChecklistItems`: 체크리스트 라인 단위 파싱
  - `aggregateResults`: 결과 집계 및 점수 계산
  - `determineSeverity`: 체크 ID 기반 심각도 자동 결정
  - `extractSystemInfo`, `extractServices`: 시스템/서비스 정보 추출 (dead code 제거)
- **basicAnalyze** (158줄) → 5개 함수로 분할:
  - `tryParseJsonObject`: JSON 객체 파싱 (동적/전통적 형식 분기)
  - `tryParseJsonArray`: JSON 배열 파싱
  - `parseDynamicScriptResult`: 동적 스크립트 결과 파싱
  - `parseTraditionalFormat`: 전통적 summary 기반 형식 파싱
  - `createInvalidFileResult`: 에러 응답 생성
- **TypeScript 타입 안전성**: `any` 타입 전면 제거, `JsonItem` 인터페이스 도입
- **Dead code 제거**: 사용되지 않는 `processCheckResult`, `extractSystemInfo`, `extractServices` 함수 삭제

##### src/lib/plan-guard.ts — 중복 DB 쿼리 제거 및 정리
- **`getUser()` 헬퍼 함수 추가**: 5개 함수에서 중복되던 `prisma.user.findUnique({ select: { plan: true }})` 호출 통합
- **적용 함수**: `requirePlan`, `getUserLimits`, `checkAssetLimit`, `checkDiagnosticLimit`, `getUsageStats`
- **포맷팅 정규화**: 일관된 들여쓰기, 불필요한 주석 구분선 제거

##### src/lib/permissions.ts — 권한 로직 단순화
- **`canAccessRoute` 분할**: 40줄 if-else 체인 → `checkAdminAccess`, `checkGapManualAccess` 헬퍼 함수
- **미사용 파라미터 해결**: `method` → `_method` (eslint 경고 해소)
- **타입 캐스팅 제거**: `(session.user as any).company` → `session.user.company`

#### 개발 품질 지표
- **린터**: 리팩토링 대상 3개 파일 0개 에러
- **테스트**: 전체 104개 통과 (기존 84개 + 신규 20개)
- **빌드**: 프로덕션 빌드 성공
- **백워드 호환성**: 100% 유지

### v2.0.1 — Database Query Optimization (2026-06-04)

#### 인덱스 최적화
- `User` 모델에 `role`, `plan`, `status` 인덱스 추가 → 미들웨어 권한 체크 성능 개선
- `Inquiry` 모델에 `status`, `userId` 인덱스 추가 → 문의 목록 필터링 최적화
- `ScanHistory` 모델에 `userId`, `target`, `status` 인덱스 추가 → 진단 이력 조회 성능 개선
- `Notice` 모델에 `createdAt` 인덱스 추가 → 공지사항 정렬 최적화
- `Vulnerability` 모델에 `scanUploadId`, `severity` 인덱스 추가 → 취약점 목록 조회 최적화

#### 데이터 무결성
- `UnifiedReport` 모델에 `User` 관계 추가 + `onDelete: Cascade` — 사용자 삭제 시 통합보고서 연쇄 정리
- `User` 모델에 누락된 역참조 관계 필드 추가 (`unifiedReports`, `checklistAnswers`)

#### N+1 쿼리 제거
- `POST /api/scan`: 취약점→ISMS 제어 매핑 시 개별 `findUnique` N회 호출 → 일괄 `findMany` 1회 호출로 개선

#### 페이징 처리
- `GET /api/notices`: `take: 50` 적용 (기존: 무제한)
- `GET /api/admin?tab=users`: `skip`/`take` + `page`/`pageSize`/`totalCount` 반환
- `GET /api/admin?tab=inquiries/notices/manuals/scripts`: `take: 100` 적용

#### 로깅
- Prisma 클라이언트에 개발환경 Query 로깅 활성화

### v2.0.0 — Initial Release
- ISMS-P 기반 AI 보안 진단 SaaS 출시
- 인증/자산/진단/갭분석/보고서/운영명세서 전체 워크플로우
- Google Gemini AI 연동
- PayPal NCP 결제 링크
- 관리자 대시보드 15개 탭

---

## 배포 가이드

### 1. Vercel 프로젝트 연결

```bash
npm i -g vercel
vercel
```

### 2. 환경 변수 설정 (Vercel Dashboard)

| 변수 | 설명 | 예시 |
|------|------|------|
| `DATABASE_URL` | PostgreSQL 연결 문자열 (Neon 권장) | `postgresql://...` |
| `NEXTAUTH_SECRET` | JWT 시크릿 키 | `openssl rand -base64 32` |
| `NEXTAUTH_URL` | 배포 URL | `https://your-app.vercel.app` |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini API 키 | `AIza...` |
| `JWT_SECRET` | JWT 시크릿 (NEXTAUTH_SECRET과 동일 가능) | |
| `CLIENT_URL` | 프론트엔드 URL | `https://your-app.vercel.app` |

### 3. 데이터베이스 마이그레이션

```bash
npx prisma db push
npm run seed:admin
```

### 4. 빌드 설정 (`vercel.json`)

```json
{
  "buildCommand": "prisma generate && next build",
  "region": "icn1"
}
```

### 주의사항
- `.env` 파일은 git에 커밋하지 마세요
- 프로덕션에서는 `prisma db push` 대신 `prisma migrate deploy` 권장
- Prisma 스키마 변경 후 반드시 `prisma generate` 실행
- 파일 업로드는 `public/uploads/` 로컬 디렉토리 사용 (프로덕션 시 S3 등 고려)

---

## 라이선스

MIT
