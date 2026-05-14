# SecuAudit AI Platform — QA 테스트 결과 보고서 및 신규 기능 정의서

**플랫폼:** SecuAudit AI (CERTLAB AI Inc.)  
**대상 URL:** https://audit2microsaas.vercel.app  
**테스트 일자:** 2026년 5월 14일  
**작성자:** 코서트(Kocert) — AI 개발 부장  
**문서 버전:** v1.0

---

## 목차

1. [QA 테스트 개요](#1-qa-테스트-개요)  
2. [버그 및 이슈 목록](#2-버그-및-이슈-목록)  
3. [심각도별 분류 요약](#3-심각도별-분류-요약)  
4. [ISMS 문서 관리 신규 기능 정의](#4-isms-문서-관리-신규-기능-정의)  
5. [기능 구현 우선순위 로드맵](#5-기능-구현-우선순위-로드맵)  

---

## 1. QA 테스트 개요

### 1.1 테스트 범위

| 구분 | 테스트 항목 |
|------|------------|
| **퍼블릭 페이지** | 랜딩, 로그인, 회원가입, 데모, 개인정보처리방침, 쿠키 정책, 이용약관 |
| **메타데이터** | OG 태그, Twitter Card, robots, canonical URL |
| **링크 유효성** | 내부 링크 라우팅, 404 확인 |
| **브랜드 일관성** | 네이밍, 로고, 페이지 타이틀 통일성 |
| **문서 정합성** | 내부 정책 문서 간 수치/기간 일치 여부 |

### 1.2 테스트 방법

- 배포 URL 직접 접근(HTTP 응답 코드 확인)
- HTML 메타태그 파싱 및 검증
- 페이지 간 내용 교차 검증
- 프로젝트 완료 보고서(v1.2.2) 대비 실제 배포 상태 비교

---

## 2. 버그 및 이슈 목록

### BUG-001 🔴 CRITICAL — 비밀번호 재설정 링크 404 오류

| 항목 | 내용 |
|------|------|
| **발견 위치** | `/login` 페이지 → "Forgot?" 링크 |
| **현재 동작** | `/forgot` 로 라우팅 → **HTTP 404** |
| **기대 동작** | `/forgot-password` 페이지로 이동 |
| **영향** | 비밀번호 분실 사용자의 계정 복구 불가 → 이탈 직결 |
| **조치 방법** | `login/page.tsx`의 Forgot 링크 href를 `/forgot-password`로 수정 |

```tsx
// ❌ 현재 (버그)
<Link href="/forgot">Forgot?</Link>

// ✅ 수정 후
<Link href="/forgot-password">Forgot?</Link>
```

---

### BUG-002 🔴 CRITICAL — 이용약관 페이지 404 오류

| 항목 | 내용 |
|------|------|
| **발견 위치** | 랜딩 페이지 Footer → "이용약관" 링크 |
| **현재 동작** | `/terms-of-service` → **HTTP 404** |
| **기대 동작** | 이용약관 페이지 정상 렌더링 |
| **영향** | 법적 의무 이행 미흡 (전자상거래법, 정보통신망법) |
| **조치 방법** | `src/app/terms-of-service/page.tsx` 생성 또는 `/privacy-policy`와 동일한 패턴으로 작성 |

---

### BUG-003 🔴 CRITICAL — OG 이미지 URL이 localhost 주소 참조

| 항목 | 내용 |
|------|------|
| **발견 위치** | 모든 페이지 `<meta>` 태그 |
| **현재 상태** | `og:image = http://localhost:3000/og-image.svg` |
| **기대 상태** | `og:image = https://audit2microsaas.vercel.app/og-image.svg` |
| **영향** | 카카오톡, 슬랙, 링크드인 등 SNS 공유 시 미리보기 이미지 로드 실패 → 마케팅 신뢰도 저하 |
| **조치 방법** | `next.config.js` 또는 `layout.tsx`의 metadataBase를 프로덕션 URL로 설정 |

```ts
// layout.tsx 또는 next.config.js
export const metadata: Metadata = {
  metadataBase: new URL('https://audit2microsaas.vercel.app'),
  // 또는 환경변수로 분리
  // metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL!),
}
```

---

### BUG-004 🟠 HIGH — OG Canonical URL 도메인 불일치

| 항목 | 내용 |
|------|------|
| **발견 위치** | 모든 페이지 `<meta og:url>` |
| **현재 상태** | `og:url = https://certlab.ai` (미등록 도메인) |
| **기대 상태** | `og:url = https://audit2microsaas.vercel.app` |
| **영향** | 검색엔진 SEO 페널티, SNS 크롤러 오작동 가능성 |
| **조치 방법** | `NEXT_PUBLIC_BASE_URL` 환경변수로 통합 관리 |

---

### BUG-005 🟠 HIGH — 브랜드 네임 혼용 (회원가입 vs 나머지 페이지)

| 항목 | 내용 |
|------|------|
| **발견 위치** | `/register` 페이지 전체 |
| **현재 상태** | 로고 및 타이틀에 **"SecuAudit AI"** 사용 |
| **나머지 페이지** | **"CERTLAB AI Inc."** 사용 |
| **영향** | 브랜드 혼선, 첫 전환 시점(회원가입)에서 신뢰 훼손 |
| **조치 방법** | 브랜드 네임을 "CERTLAB AI Inc." 또는 "SecuAudit AI" 중 하나로 통일, 모든 컴포넌트에 상수 변수 적용 |

```ts
// lib/constants.ts 신규 생성 권장
export const BRAND = {
  name: 'CERTLAB AI Inc.',
  product: 'SecuAudit AI Platform',
  tagline: '중소기업 보안의 새로운 기준',
}
```

---

### BUG-006 🟠 HIGH — 비밀번호 재설정 토큰 유효 시간 3개 문서 불일치

| 문서 | 명시된 유효 시간 |
|------|----------------|
| 프로젝트 완료 보고서 (v1.2.2, §3.1) | **6시간** |
| 개인정보처리방침 (§4) | **24시간** |
| 쿠키 정책 (쿠키명: password_reset_token) | **1시간** |

| 항목 | 내용 |
|------|------|
| **영향** | 법적 정합성 문제, 실제 코드와 정책 문서 불일치 시 ISMS-P 심사 지적 사항 |
| **조치 방법** | 실제 코드의 토큰 만료 시간을 기준으로 3개 문서 모두 통일 (권장: **24시간**) |

---

### BUG-007 🟡 MEDIUM — 로그인 페이지 UX 문구 오해 소지

| 항목 | 내용 |
|------|------|
| **발견 위치** | `/login` 페이지 |
| **현재 문구** | `"인증된 보안 관리자만 접근 가능합니다"` |
| **영향** | 일반 사용자(USER 플랜)가 로그인 진입 시 "관리자 전용"으로 오인하여 이탈 가능 |
| **조치 방법** | `"보안 전문가가 아니어도 OK — 지금 시작하세요"` 또는 `"회원 로그인"` 수준으로 문구 수정 |

---

### BUG-008 🟡 MEDIUM — 데모 페이지 통제항목 수 불일치

| 항목 | 내용 |
|------|------|
| **발견 위치** | `/demo` 페이지 "ISMS-P 컴플라이언스" 항목 |
| **현재 문구** | `"102개 통제항목 준수 현황 추적"` |
| **프로젝트 문서** | `ISMS-P 114항목 + ISO 27001 114항목` |
| **영향** | 고객 신뢰도 저하, 영업 시 설명과 불일치 |
| **조치 방법** | 데모 페이지 문구를 `"ISMS-P 114개 통제항목"` 으로 수정 |

---

### BUG-009 🟡 MEDIUM — 개인정보처리방침 담당자 직책 부적합

| 항목 | 내용 |
|------|------|
| **발견 위치** | `/privacy-policy` §9 개인정보 보호 담당자 |
| **현재 직책** | `"AI 개발 부장"` |
| **영향** | 개인정보보호법 제31조에 따른 개인정보 보호 책임자(CPO)는 공식 직책으로 명시해야 함. 감독기관 심사 시 지적 가능 |
| **조치 방법** | `개인정보 보호 책임자(CPO)` 또는 `대표이사` 로 변경 권장 |

---

### BUG-010 🔵 INFO — Twitter Card 이미지도 localhost 참조

| 항목 | 내용 |
|------|------|
| **발견 위치** | 전체 페이지 `<meta twitter:image>` |
| **현재 상태** | `twitter:image = http://localhost:3000/og-image.svg` |
| **조치 방법** | BUG-003과 동일하게 `metadataBase` 설정으로 일괄 수정 |

---

### BUG-011 🔵 INFO — 데모 페이지 "이메일 보안 분석 / ISMS-P 컴플라이언스" 기능 미완성

| 항목 | 내용 |
|------|------|
| **발견 위치** | `/demo` 페이지 |
| **현재 상태** | "체험하기" 버튼이 있으나 실제 인터랙션 없는 Placeholder 상태로 추정 |
| **영향** | 방문자 체험 기회 손실, 이탈률 증가 |
| **조치 방법** | Mock 데이터로 인터랙티브 데모 구현 또는 "준비 중" 배지 추가 |

---

## 3. 심각도별 분류 요약

| 심각도 | 건수 | 항목 |
|--------|------|------|
| 🔴 CRITICAL | 3건 | BUG-001, BUG-002, BUG-003 |
| 🟠 HIGH | 3건 | BUG-004, BUG-005, BUG-006 |
| 🟡 MEDIUM | 3건 | BUG-007, BUG-008, BUG-009 |
| 🔵 INFO | 2건 | BUG-010, BUG-011 |
| **합계** | **11건** | |

### 즉시 조치 필요 항목 (v1.2.3 핫픽스 권장)

```
1. BUG-001: /forgot → /forgot-password 링크 수정 (2분 작업)
2. BUG-002: /terms-of-service 페이지 생성
3. BUG-003 + BUG-010: metadataBase 프로덕션 URL 설정
4. BUG-006: 토큰 유효 시간 정책 문서 통일
```

---

## 4. ISMS 문서 관리 신규 기능 정의

> 현재 v1.2.2 기준 ISMS-P 문서화는 PREMIUM 플랜 한정으로 자산명세서·갭분석·운영명세서·신청서 양식 생성 기능이 구현되어 있음. 아래는 인증 실무 수준의 완성도를 위한 확장 기능 정의.

---

### 4.1 인증 문서 버전 관리 시스템 (Document Version Control)

#### 기능 배경

ISMS-P 심사에서 문서는 단순히 존재하는 것만으로는 부족하며, **개정 이력(버전)** 이 명확히 관리되어야 한다. 현재 `Document` 모델은 단일 content 필드만 존재하여 덮어쓰기 발생 시 이전 버전 복구 불가.

#### 기능 정의

**기능 ID:** FEAT-DOC-001  
**기능명:** 인증 문서 버전 관리 (ISMS Document Versioning)  
**대상 플랜:** PREMIUM

| 세부 기능 | 설명 |
|----------|------|
| 버전 자동 증가 | 문서 저장 시 v1.0 → v1.1 → v2.0 형식으로 자동 부여 |
| 변경 이력 로그 | 수정자, 수정 일시, 변경 요약 저장 |
| 버전 비교(Diff) | 이전 버전과 현재 버전의 변경 내용을 시각적으로 비교 |
| 버전 롤백 | 특정 버전으로 원클릭 복구 |
| 개정 사유 입력 | 저장 시 개정 사유 필수 입력(심사 요건) |
| PDF 버전 잠금 | 특정 버전을 "확정" 상태로 잠금, 이후 새 버전으로만 편집 |

#### 데이터베이스 스키마 변경안

```prisma
// 기존 Document 모델 확장
model Document {
  id          String   @id @default(cuid())
  userId      String
  docType     DocType
  title       String
  currentVersion Int   @default(1)    // 현재 활성 버전 번호
  isLocked    Boolean  @default(false) // 확정(잠금) 여부
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  user        User     @relation(fields: [userId], references: [id])
  versions    DocumentVersion[]  // 버전 이력과 1:N 관계
}

// 신규: 버전 이력 테이블
model DocumentVersion {
  id           String   @id @default(cuid())
  documentId   String
  version      String   // "v1.0", "v1.1", "v2.0"
  content      Json     // 해당 버전의 문서 내용 (전체 스냅샷)
  changeReason String   // 개정 사유 (ISMS-P 심사 요건)
  changedBy    String   // 수정자 User ID
  createdAt    DateTime @default(now())
  
  document     Document @relation(fields: [documentId], references: [id])
  author       User     @relation(fields: [changedBy], references: [id])
}
```

#### API 엔드포인트

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | `/api/documents/[id]/versions` | 버전 목록 조회 |
| POST | `/api/documents/[id]/versions` | 새 버전 저장 |
| GET | `/api/documents/[id]/versions/[versionId]` | 특정 버전 내용 조회 |
| POST | `/api/documents/[id]/versions/[versionId]/restore` | 버전 롤백 |
| PATCH | `/api/documents/[id]/lock` | 버전 확정(잠금) |

---

### 4.2 ISMS-P 통제항목별 증적 자료 관리 (Evidence Management)

#### 기능 배경

ISMS-P 인증 심사에서 가장 핵심적인 작업은 **통제항목별 증적 자료** 제출이다. 현재 플랫폼은 자동 매핑까지 제공하나, 실제 증거 파일(스크린샷, 정책 문서, 회의록 등)을 통제항목에 연결하여 관리하는 기능이 없음.

#### 기능 정의

**기능 ID:** FEAT-DOC-002  
**기능명:** 통제항목 증적 자료 연결 관리 (Evidence Attachment)  
**대상 플랜:** PREMIUM

| 세부 기능 | 설명 |
|----------|------|
| 증적 파일 업로드 | 통제항목별로 PDF, 이미지, 문서 파일 첨부 |
| 통제항목 연결 | ISMS-P 114개 / ISO 27001 114개 항목별 증적 바인딩 |
| 증적 만료 알림 | 유효기간 있는 증적(예: 교육 이수증)의 만료일 알림 |
| 준수 상태 대시보드 | 증적 있음/없음/만료 임박으로 항목별 현황 시각화 |
| 일괄 다운로드 | 심사 제출용 증적 패키지 ZIP 다운로드 |
| 심사원 뷰 링크 | 외부 심사원에게 읽기 전용 공유 링크 생성 |

#### 데이터베이스 스키마

```prisma
// 신규: 증적 자료 테이블
model Evidence {
  id              String    @id @default(cuid())
  userId          String
  controlItemCode String    // "ISMS-P-2.2.1", "ISO-A.9.1.1" 형식
  framework       Framework @default(ISMS_P) // ISMS_P | ISO_27001
  fileName        String
  fileUrl         String    // Vercel Blob 또는 S3 저장 경로
  fileSize        Int
  mimeType        String
  description     String?   // 증적 설명
  expiresAt       DateTime? // 만료일 (교육이수증 등)
  uploadedAt      DateTime  @default(now())
  
  user            User      @relation(fields: [userId], references: [id])
}

enum Framework {
  ISMS_P
  ISO_27001
}
```

#### UI 화면 구성

```
[컴플라이언스 페이지 → 통제항목 클릭]
  ┌─────────────────────────────────────┐
  │ ISMS-P 2.2.1 — 사용자 등록 및 권한 부여    │
  │ 상태: ✅ 준수 | 증적: 3건              │
  ├─────────────────────────────────────┤
  │ 📎 사용자계정관리지침_v2.pdf           │
  │ 📎 권한부여승인대장_2026Q1.xlsx        │
  │ 📎 계정생성교육이수증_홍길동.pdf ⚠️만료임박│
  │                                     │
  │ [+ 증적 추가]  [📦 ZIP 다운로드]      │
  └─────────────────────────────────────┘
```

---

### 4.3 문서 승인 워크플로우 (Approval Workflow)

#### 기능 배경

실제 기업에서 ISMS-P 정책 문서는 작성자 → 검토자 → 승인자(CISO/대표이사) 단계를 거쳐 확정된다. 현재 플랫폼은 단일 사용자 기반이라 이 워크플로우를 지원하지 않음.

#### 기능 정의

**기능 ID:** FEAT-DOC-003  
**기능명:** 문서 결재 라인 승인 워크플로우 (Multi-step Approval)  
**대상 플랜:** PREMIUM

| 세부 기능 | 설명 |
|----------|------|
| 결재 라인 설정 | 문서별 작성자 → 검토자 → 승인자 지정 (이메일 기반) |
| 승인 요청 알림 | 각 단계 담당자에게 이메일 + 대시보드 알림 |
| 온라인 전자서명 | 승인자 이름 + 일시 기록 (법적 효력은 별도) |
| 반려 및 재검토 | 반려 사유 입력 후 작성자에게 반송 |
| 승인 이력 PDF | 결재 이력(서명 포함)을 문서 말미에 자동 첨부 |
| 임시 외부 검토자 | 내부 계정 없는 외부 컨설턴트에게 토큰 기반 검토 링크 발송 |

#### 상태 플로우

```
[DRAFT] → [IN_REVIEW] → [APPROVED] → [PUBLISHED]
                ↓                         
           [REJECTED] → [DRAFT] (수정 후 재요청)
```

#### 데이터베이스 스키마

```prisma
model DocumentApproval {
  id           String          @id @default(cuid())
  documentId   String
  versionId    String
  step         Int             // 1=검토, 2=승인
  approverEmail String
  status       ApprovalStatus  @default(PENDING)
  comment      String?         // 승인 의견 또는 반려 사유
  signedAt     DateTime?
  
  document     Document        @relation(fields: [documentId], references: [id])
}

enum ApprovalStatus {
  PENDING
  APPROVED
  REJECTED
}
```

---

### 4.4 인증 일정 관리 캘린더 (Certification Timeline)

#### 기능 배경

ISMS-P 인증 프로세스는 신청 → 예비 심사 → 본 심사 → 시정조치 → 인증서 발급까지 통상 6~12개월 소요된다. 각 단계별 마감일과 갱신 주기를 관리하는 전용 캘린더가 필요하다.

#### 기능 정의

**기능 ID:** FEAT-DOC-004  
**기능명:** ISMS 인증 일정 관리 (Certification Calendar)  
**대상 플랜:** STANDARD+

| 세부 기능 | 설명 |
|----------|------|
| 인증 유형 등록 | ISMS-P, ISO 27001, PIMS 등 인증 종류 등록 |
| 단계별 일정 설정 | 예비심사, 본심사, 결과통보, 시정조치, 인증서 발급일 관리 |
| 마감 D-Day 위젯 | 대시보드 상단에 다음 주요 일정 카운트다운 표시 |
| 갱신 알림 | 인증 만료 90일/30일/7일 전 이메일 자동 발송 |
| 내부 준비 체크리스트 | 심사 전 사전 준비 항목 체크(자가 점검표) |
| Google Calendar 연동 | iCal(.ics) 파일 내보내기 또는 Google Calendar API 연동 |

#### 데이터베이스 스키마

```prisma
model CertificationSchedule {
  id               String    @id @default(cuid())
  userId           String
  certType         String    // "ISMS-P", "ISO 27001"
  certBody         String?   // 심사기관 (KISA, KAB 등)
  currentStatus    CertStatus
  prelimAuditDate  DateTime?
  mainAuditDate    DateTime?
  resultDate       DateTime?
  certIssuedDate   DateTime?
  certExpireDate   DateTime?
  notes            String?
  
  user             User      @relation(fields: [userId], references: [id])
  milestones       CertMilestone[]
}

model CertMilestone {
  id           String    @id @default(cuid())
  scheduleId   String
  title        String
  dueDate      DateTime
  isCompleted  Boolean   @default(false)
  completedAt  DateTime?
  
  schedule     CertificationSchedule @relation(fields: [scheduleId], references: [id])
}

enum CertStatus {
  PREPARING      // 준비 중
  APPLIED        // 신청 완료
  PRELIM_AUDIT   // 예비심사
  MAIN_AUDIT     // 본심사
  REMEDIATION    // 시정조치
  CERTIFIED      // 인증 완료
  RENEWAL        // 갱신 심사
}
```

---

### 4.5 ISMS-P 갭분석 자동화 고도화 (Enhanced Gap Analysis)

#### 기능 배경

현재 AI 기반 갭분석 문서 초안 작성 기능이 있으나, 서버 진단 결과와 ISMS-P 통제항목 간 실제 연계 분석이 자동화되어 있지 않음. 진단 결과를 읽어 항목별 갭을 정량화하는 고도화 필요.

#### 기능 정의

**기능 ID:** FEAT-DOC-005  
**기능명:** 진단 연계 갭분석 자동화 고도화 (AI-powered Gap Analysis v2)  
**대상 플랜:** PREMIUM

| 세부 기능 | 설명 |
|----------|------|
| 진단 결과 자동 반영 | AuditReport의 취약점을 ISMS-P 통제항목 갭으로 자동 변환 |
| 갭 수준 정량화 | 각 통제항목별 이행률(%) 자동 산출 |
| 개선 과제 우선순위 | CRITICAL > HIGH > MEDIUM 순으로 개선 과제 자동 정렬 |
| 이행 계획 초안 | 각 갭항목별 조치 계획(담당자, 일정, 예산) 템플릿 자동 생성 |
| Before/After 비교 | 진단 후 재진단 시 갭 개선 현황 시각적 비교 |
| 경영진 보고서 형식 | 비전문가용 Executive Summary 형식 PDF 별도 출력 |

#### 갭분석 보고서 구조 (자동 생성 템플릿)

```markdown
# ISMS-P 갭분석 보고서

## 1. 종합 현황
- 전체 이행률: 68% (77/114개 항목)
- 미이행: 37개 항목
- 부분 이행: 12개 항목

## 2. 영역별 이행 현황
| 영역 | 이행률 | 미이행 항목 수 |
|------|--------|--------------|
| 2.관리체계 수립 및 운영 | 82% | 4개 |
| 3.보호대책 요구사항 | 61% | 28개 |
| ...

## 3. 취약점-통제항목 연계 갭 목록
| 취약점 ID | 심각도 | 연계 통제항목 | 갭 내용 | 조치 기한 |
|----------|--------|--------------|--------|---------|
| LNX-ACCT-001 | CRITICAL | 2.2.1 | 패스워드 복잡도 미설정 | 즉시 |
...

## 4. 개선 로드맵
[단기 - 1개월] / [중기 - 3개월] / [장기 - 6개월]
```

---

### 4.6 인증 문서 템플릿 라이브러리 (Template Library)

#### 기능 배경

ISMS-P 인증을 위해 기업이 작성해야 하는 정책/지침/절차서는 통상 30~50종에 달한다. 현재 AI 초안 기능은 있으나 KISA 가이드라인에 맞춘 표준 양식 템플릿 라이브러리가 없음.

#### 기능 정의

**기능 ID:** FEAT-DOC-006  
**기능명:** ISMS-P 정책 문서 템플릿 라이브러리 (Policy Template Library)  
**대상 플랜:** STANDARD+

| 세부 기능 | 설명 |
|----------|------|
| 템플릿 카테고리 | 정보보호정책, 접근통제지침, 패스워드관리절차, 사고대응절차 등 분류 |
| 가이드라인 버전 관리 | KISA 가이드라인 개정 시 템플릿 자동 업데이트 알림 |
| 변수 치환 엔진 | 회사명, 담당자, 날짜 등 플레이스홀더를 사용자 정보로 자동 치환 |
| AI 커스터마이징 | 기존 템플릿 기반으로 기업 특성에 맞게 AI가 내용 조정 |
| 내부 커스텀 템플릿 저장 | 기업이 자체 완성한 문서를 조직 내 템플릿으로 저장/재사용 |
| 버전 연동 | 4.1 버전 관리 시스템과 연동하여 템플릿 기반 문서도 버전 추적 |

#### 기본 제공 템플릿 목록 (예시)

| 분류 | 문서명 | ISMS-P 통제항목 |
|------|--------|----------------|
| 정책 | 정보보호정책서 | 1.1.1 |
| 지침 | 접근통제지침 | 2.4 전체 |
| 지침 | 패스워드 관리지침 | 2.2.1 |
| 절차 | 취약점 관리절차서 | 2.9.1 |
| 절차 | 보안사고 대응절차서 | 2.11 전체 |
| 양식 | 개인정보 처리방침 (표준) | 3.1 전체 |
| 양식 | 개인정보 영향평가 요청서 | 3.4.1 |
| 대장 | 개인정보 처리 현황 대장 | 3.1.1 |
| 대장 | 정보자산 분류 대장 | 2.1.1 |

---

## 5. 기능 구현 우선순위 로드맵

### v1.3 (4주 내 — 즉시 실행)

| 우선순위 | 항목 |
|---------|------|
| P0 | BUG-001~003 핫픽스 (링크 수정, 404 페이지, metadataBase) |
| P1 | BUG-004~006 수정 (브랜드 통일, 토큰 정책 문서 통일) |
| P1 | FEAT-DOC-001 문서 버전 관리 (Prisma 스키마 + API 5개) |
| P2 | FEAT-DOC-006 템플릿 라이브러리 기초 구축 (정책 5종) |

### v1.4 (8주 내)

| 우선순위 | 항목 |
|---------|------|
| P1 | FEAT-DOC-002 증적 자료 연결 관리 |
| P1 | FEAT-DOC-004 인증 일정 관리 캘린더 |
| P2 | BUG-007~011 UX 개선 |

### v2.0 (3개월 내)

| 우선순위 | 항목 |
|---------|------|
| P1 | FEAT-DOC-003 문서 승인 워크플로우 |
| P1 | FEAT-DOC-005 갭분석 자동화 고도화 |
| P2 | Google OAuth 소셜 로그인 |
| P2 | PayPal Subscription 정기 구독 |
| P3 | Lighthouse 90점+ 최적화 |

---

## 부록 — 이슈 추적 테이블 (GitHub Issues 등록용)

| 이슈 ID | 유형 | 심각도 | 제목 | 예상 공수 |
|--------|------|--------|------|---------|
| BUG-001 | Bug | Critical | `/forgot` → `/forgot-password` 링크 수정 | 0.5h |
| BUG-002 | Bug | Critical | `/terms-of-service` 404 — 이용약관 페이지 생성 | 3h |
| BUG-003 | Bug | Critical | OG Image localhost URL → 프로덕션 URL 수정 | 0.5h |
| BUG-004 | Bug | High | `og:url` certlab.ai → vercel.app 수정 | 0.5h |
| BUG-005 | Bug | High | 브랜드 네임 혼용 — SecuAudit AI / CERTLAB 통일 | 2h |
| BUG-006 | Bug | High | 토큰 유효 시간 3개 문서 통일 (24h 기준) | 1h |
| BUG-007 | UX | Medium | 로그인 페이지 문구 수정 | 0.5h |
| BUG-008 | Content | Medium | 데모 페이지 ISMS-P 통제항목 수 102→114 수정 | 0.5h |
| BUG-009 | Legal | Medium | 개인정보처리방침 담당자 직책 수정 | 0.5h |
| BUG-010 | Bug | Info | Twitter Card 이미지 localhost 수정 | 0h (BUG-003 동시 해결) |
| BUG-011 | UX | Info | 데모 페이지 미완성 기능 상태 표시 | 2h |
| FEAT-DOC-001 | Feature | — | 인증 문서 버전 관리 시스템 | 16h |
| FEAT-DOC-002 | Feature | — | 통제항목 증적 자료 연결 관리 | 24h |
| FEAT-DOC-003 | Feature | — | 문서 승인 워크플로우 | 32h |
| FEAT-DOC-004 | Feature | — | ISMS 인증 일정 관리 캘린더 | 20h |
| FEAT-DOC-005 | Feature | — | 갭분석 자동화 고도화 | 24h |
| FEAT-DOC-006 | Feature | — | 정책 문서 템플릿 라이브러리 | 16h |

---

*CERTLAB AI Inc. — 중소기업 보안의 새로운 기준*  
*문서 생성: 2026-05-14 | 다음 검토: v1.3 배포 후*
