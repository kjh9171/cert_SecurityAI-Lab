# CERT SecuAudit 2.0 — 전체 기능 구현 설계 보고서

> **문서 목적** : `https://audit2microsaas.vercel.app` 현황을 기반으로, 이용자·관리자 간 유기적 연동 및 ISMS 운영명세서 입력·관리 기능이 완전히 동작하도록 설계한 통합 구현 명세서  
> **작성일** : 2026-05-23  
> **작성자** : CERT Security Lab (주서트)  
> **버전** : v1.0

---

## 목차

1. [현황 분석 및 문제 정의](#1-현황-분석-및-문제-정의)
2. [전체 시스템 아키텍처](#2-전체-시스템-아키텍처)
3. [역할 정의 및 권한 매트릭스](#3-역할-정의-및-권한-매트릭스)
4. [데이터베이스 스키마 설계](#4-데이터베이스-스키마-설계)
5. [이용자 기능 전체 명세](#5-이용자-기능-전체-명세)
6. [관리자 기능 전체 명세](#6-관리자-기능-전체-명세)
7. [ISMS 운영명세서 모듈 설계](#7-isms-운영명세서-모듈-설계)
8. [이용자 ↔ 관리자 유기적 연동 흐름](#8-이용자--관리자-유기적-연동-흐름)
9. [API 엔드포인트 전체 명세](#9-api-엔드포인트-전체-명세)
10. [화면(페이지) 설계 명세](#10-화면페이지-설계-명세)
11. [알림·이벤트 연동 설계](#11-알림이벤트-연동-설계)
12. [요금제별 기능 잠금 제어](#12-요금제별-기능-잠금-제어)
13. [구현 우선순위 로드맵](#13-구현-우선순위-로드맵)
14. [기술 스택 권고](#14-기술-스택-권고)

---

## 1. 현황 분석 및 문제 정의

### 1-1. 현재 구현된 기능 (랜딩·공개 페이지 기준)

| 구분 | 현황 | 상태 |
|------|------|------|
| 랜딩 페이지 | 5단계 진단 흐름 설명, CTA 버튼 | ✅ 완성 |
| 회원가입 페이지 | 이름/이메일/비밀번호 입력 폼 | ⚠️ UI만 존재 |
| 로그인 페이지 | Loading... 상태로 렌더링 중단 | ❌ 동작 불가 |
| 요금제 비교 페이지 | Free/Pro/Enterprise 정의, PayPal 결제 링크 | ⚠️ 결제 후 플랜 반영 미연동 |
| 이용약관·개인정보처리방침 | 텍스트 완비 | ✅ 완성 |
| 문의 페이지 | 온라인 폼 UI 존재 | ⚠️ 백엔드 미연동 |
| 대시보드 | 로그인 필요, 접근 불가 상태 | ❌ 미구현 |
| 운영명세서 관리 | Pro 이상 제공 명시, 미구현 | ❌ 미구현 |
| ISMS-P Gap 분석 | Pro 이상 제공 명시, 미구현 | ❌ 미구현 |
| 관리자 패널 | 존재 여부 불명 | ❌ 미구현 |
| AI 분석 엔진 | 흐름 정의, 실제 연동 미확인 | ❌ 확인 필요 |

### 1-2. 핵심 문제 정의

```
문제 1. 로그인이 동작하지 않아 전체 인증 체계 붕괴
문제 2. 결제(PayPal) 완료 후 플랜 상태가 계정에 반영되지 않음
문제 3. 이용자가 진단 흐름(5단계)을 실제로 실행할 UI/백엔드 없음
문제 4. 운영명세서 입력 화면 전무 — ISMS 관련 핵심 기능 부재
문제 5. 관리자가 이용자 상태, 진단 결과, 문의를 확인할 수단 없음
문제 6. 이용자↔관리자 간 알림·메시지 채널 없음
```

---

## 2. 전체 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CERT SecuAudit 2.0                           │
│                                                                     │
│  ┌──────────────┐      ┌──────────────┐      ┌──────────────────┐  │
│  │  이용자 영역  │      │  관리자 영역  │      │   외부 연동       │  │
│  │              │      │              │      │                  │  │
│  │ • 대시보드   │◄────►│ • 어드민 패널 │      │ • PayPal Webhook │  │
│  │ • 자산관리   │      │ • 사용자 관리 │      │ • AI API(Claude) │  │
│  │ • 진단 실행  │      │ • 진단 모니터 │      │ • SMTP (이메일)  │  │
│  │ • 결과 분석  │      │ • 운영명세서  │      │ • PDF 생성 엔진  │  │
│  │ • 운영명세서 │      │   검토·승인   │      │ • 스크립트 서버  │  │
│  │ • 보고서     │      │ • 요금제 관리 │      │                  │  │
│  │ • Gap 분석   │      │ • 시스템 설정 │      │                  │  │
│  └──────┬───────┘      └──────┬───────┘      └─────────┬────────┘  │
│         │                    │                         │           │
│  ┌──────▼────────────────────▼─────────────────────────▼────────┐  │
│  │                    Next.js App Router                        │  │
│  │   (API Routes / Server Actions / Middleware Auth)            │  │
│  └──────────────────────────────┬───────────────────────────────┘  │
│                                 │                                   │
│  ┌──────────────────────────────▼───────────────────────────────┐  │
│  │                  Supabase (PostgreSQL + Auth + Storage)       │  │
│  │  users / assets / diagnostics / reports / isms_specs /       │  │
│  │  notifications / subscriptions / audit_logs                  │  │
│  └──────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 3. 역할 정의 및 권한 매트릭스

### 3-1. 역할 분류

| 역할 코드 | 명칭 | 설명 |
|-----------|------|------|
| `ROLE_FREE` | 무료 이용자 | 자산 1개, 진단 1회 |
| `ROLE_PRO` | Pro 이용자 | 무제한 진단, 운영명세서, Gap 분석 |
| `ROLE_ENTERPRISE` | Enterprise 이용자 | 전체 기능 + 전담 매니저 |
| `ROLE_ADMIN` | 관리자 | 플랫폼 전체 관리 |
| `ROLE_SUPER_ADMIN` | 슈퍼 관리자 | 관리자 계정 생성·삭제, 시스템 설정 |

### 3-2. 권한 매트릭스

| 기능 | FREE | PRO | ENTERPRISE | ADMIN | SUPER_ADMIN |
|------|:----:|:---:|:----------:|:-----:|:-----------:|
| 회원가입/로그인 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 자산 등록 | 1개 | ∞ | ∞ | ✅ | ✅ |
| 스크립트 다운로드 | ✅ | ✅ | ✅ | ✅ | ✅ |
| 결과 업로드 | 1회 | ∞ | ∞ | ✅ | ✅ |
| AI 분석 | 1회 | ∞ | ∞ | ✅ | ✅ |
| 기본 대시보드 | ✅ | ✅ | ✅ | ✅ | ✅ |
| PDF 보고서 | ❌ | ✅ | ✅ | ✅ | ✅ |
| ISMS-P Gap 분석 | ❌ | ✅ | ✅ | ✅ | ✅ |
| **운영명세서 입력·관리** | ❌ | ✅ | ✅ | ✅ | ✅ |
| 팀 멤버 초대 | ❌ | 3인 | ∞ | ✅ | ✅ |
| 정기 진단 예약 | ❌ | ✅ | ✅ | ✅ | ✅ |
| 전문가 컨설팅 요청 | ❌ | ❌ | ✅ | ✅ | ✅ |
| 화이트라벨 보고서 | ❌ | ❌ | ✅ | ✅ | ✅ |
| 전체 이용자 조회 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 운영명세서 검토·승인 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 요금제 변경 | ❌ | ❌ | ❌ | ✅ | ✅ |
| 관리자 계정 생성 | ❌ | ❌ | ❌ | ❌ | ✅ |
| 시스템 설정 | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 4. 데이터베이스 스키마 설계

### 4-1. users 테이블
```sql
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT UNIQUE NOT NULL,           -- 로그인 이메일
  name            TEXT NOT NULL,                  -- 이름 또는 회사명
  role            TEXT NOT NULL DEFAULT 'ROLE_FREE', -- 역할 코드
  plan            TEXT NOT NULL DEFAULT 'free',   -- free / pro / enterprise
  plan_expires_at TIMESTAMPTZ,                    -- 구독 만료일 (NULL = 영구무료)
  company_name    TEXT,                           -- 회사명 (별도 입력 시)
  phone           TEXT,                           -- 연락처
  is_active       BOOLEAN DEFAULT TRUE,           -- 계정 활성화 여부
  last_login_at   TIMESTAMPTZ,                    -- 마지막 로그인
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 4-2. assets 테이블
```sql
CREATE TABLE assets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,                     -- 자산명 (예: WEB-SERVER-01)
  asset_type   TEXT NOT NULL,                     -- linux / windows / network / db
  ip_address   TEXT,                              -- IP 또는 호스트명
  os_info      TEXT,                              -- OS 종류 및 버전
  description  TEXT,                              -- 자산 설명
  is_active    BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
```

### 4-3. diagnostics 테이블
```sql
CREATE TABLE diagnostics (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  asset_id        UUID REFERENCES assets(id),
  status          TEXT DEFAULT 'pending',         -- pending / running / completed / failed
  script_version  TEXT,                           -- 다운로드된 스크립트 버전
  result_raw      JSONB,                          -- 원본 진단 결과 JSON
  ai_analysis     JSONB,                          -- AI 분석 결과
  vuln_count      INT DEFAULT 0,                  -- 발견된 취약점 수
  critical_count  INT DEFAULT 0,                  -- 위험 등급 취약점 수
  isms_mapping    JSONB,                          -- ISMS-P 항목 매핑 결과
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 4-4. reports 테이블
```sql
CREATE TABLE reports (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID REFERENCES users(id) ON DELETE CASCADE,
  diagnostic_id  UUID REFERENCES diagnostics(id),
  report_type    TEXT NOT NULL,                   -- vulnerability / gap_analysis / isms
  title          TEXT NOT NULL,
  content        JSONB,                           -- 보고서 본문 구조화 데이터
  pdf_url        TEXT,                            -- 생성된 PDF S3/Storage URL
  is_whitelabel  BOOLEAN DEFAULT FALSE,           -- 화이트라벨 여부
  created_at     TIMESTAMPTZ DEFAULT NOW()
);
```

### 4-5. isms_specs 테이블 (핵심 — 운영명세서)
```sql
CREATE TABLE isms_specs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  category        TEXT NOT NULL,                  -- ISMS-P 인증기준 대분류 코드
  control_id      TEXT NOT NULL,                  -- 인증기준 항목 ID (예: 2.1.1)
  control_name    TEXT NOT NULL,                  -- 항목명
  status          TEXT DEFAULT 'draft',           -- draft / submitted / reviewing / approved / rejected
  content         JSONB NOT NULL,                 -- 명세서 본문 (항목별 구조화 입력)
  evidence_files  TEXT[],                         -- 첨부 증적 파일 URL 배열
  admin_comment   TEXT,                           -- 관리자 검토 의견
  reviewer_id     UUID REFERENCES users(id),      -- 검토 관리자
  reviewed_at     TIMESTAMPTZ,                    -- 검토 일시
  version         INT DEFAULT 1,                  -- 버전 관리
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, control_id, version)            -- 동일 항목 중복 방지
);
```

### 4-6. notifications 테이블
```sql
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,                      -- diagnostic_done / spec_approved / spec_rejected / system
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  is_read     BOOLEAN DEFAULT FALSE,
  link        TEXT,                               -- 클릭 시 이동할 페이지 경로
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

### 4-7. subscriptions 테이블
```sql
CREATE TABLE subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
  plan            TEXT NOT NULL,                  -- pro / enterprise
  payment_id      TEXT,                           -- PayPal Order/Subscription ID
  payment_status  TEXT DEFAULT 'pending',         -- pending / active / cancelled / expired
  amount          NUMERIC(10,2),                  -- 결제 금액
  currency        TEXT DEFAULT 'USD',
  started_at      TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  cancelled_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);
```

### 4-8. audit_logs 테이블 (관리자 감사)
```sql
CREATE TABLE audit_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id    UUID REFERENCES users(id),          -- 행위자 (이용자 또는 관리자)
  action      TEXT NOT NULL,                      -- 수행한 액션 (예: SPEC_SUBMITTED)
  target_type TEXT,                               -- 대상 유형 (user / asset / spec 등)
  target_id   UUID,                               -- 대상 ID
  detail      JSONB,                              -- 액션 상세 내용
  ip_address  TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 5. 이용자 기능 전체 명세

### 5-1. 인증 (Authentication)

#### 회원가입
- 입력: 이름/회사명, 업무용 이메일, 비밀번호(8자 이상, 영문+숫자+특수문자)
- 처리: Supabase Auth signUp → `users` 테이블 레코드 생성 → 이메일 인증 발송
- 완료 후: 이메일 인증 안내 페이지 이동
- **현재 버그 수정 필요**: 폼 submit 핸들러 연결, 오류 메시지 표시

#### 로그인
- 입력: 이메일, 비밀번호
- 처리: Supabase Auth signInWithPassword → JWT 발급 → `last_login_at` 업데이트
- 완료 후: `/dashboard` 리다이렉트
- **현재 버그 수정 필요**: Loading 상태에서 멈추는 렌더링 문제 → Hydration 오류 해결 필요

#### 소셜 로그인 (권장 추가)
- Google OAuth 연동 → 버튼 추가

#### 비밀번호 재설정
- 이메일 입력 → Supabase resetPasswordForEmail → 링크 발송

---

### 5-2. 대시보드 (Dashboard)

**URL**: `/dashboard`

```
┌─────────────────────────────────────────────────────┐
│  헤더: 로고 | 알림벨(N) | 플랜 배지 | 프로필 메뉴      │
├──────────┬──────────────────────────────────────────┤
│ 사이드바  │  메인 콘텐츠 영역                          │
│          │                                          │
│ 대시보드  │  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│ 자산관리  │  │ 총 자산  │ │ 총 진단  │ │ 취약점   │   │
│ 진단관리  │  │   수    │ │  횟수   │ │  현황   │   │
│ 보고서   │  └─────────┘ └─────────┘ └─────────┘   │
│ Gap 분석  │                                          │
│ 운영명세서│  최근 진단 목록 (5건)                      │
│ 팀 관리  │  알림 목록                                 │
│ 설정     │  다음 정기 진단 일정                        │
└──────────┴──────────────────────────────────────────┘
```

**표시 데이터**:
- KPI 카드: 등록 자산 수, 완료된 진단 수, 미해결 취약점 수, ISMS 명세서 제출 현황
- 최근 진단 5건 목록 (자산명, 상태, 취약점 수, 날짜)
- 읽지 않은 알림 최신 3건
- 플랜 사용량 표시 (Free: 1/1 진단 사용, Pro: 무제한)

---

### 5-3. 자산 관리 (Asset Management)

**URL**: `/dashboard/assets`

#### 자산 등록 폼
```
- 자산명 *          : [WEB-SERVER-01          ]
- 자산 유형 *       : [Linux Server ▼          ]
  옵션: Linux Server / Windows Server / Network Device / Database / Web App
- IP 주소 / 호스트명: [192.168.1.10            ]
- OS 정보          : [Ubuntu 22.04 LTS         ]
- 설명             : [프론트엔드 웹서버           ]
                    [    등록하기    ]
```

#### 자산 목록
| 자산명 | 유형 | IP | 마지막 진단 | 취약점 | 액션 |
|--------|------|----|-----------|----|------|
| WEB-01 | Linux | 192.168.1.10 | 2026-05-20 | 🔴 3 🟡 5 | 진단시작 / 편집 / 삭제 |

- **Free 플랜**: 2번째 자산 등록 시도 시 업그레이드 유도 모달 표시

---

### 5-4. 진단 실행 (Diagnostic Workflow)

**URL**: `/dashboard/diagnostics/new`

#### Step 1. 자산 선택
- 등록된 자산 목록에서 선택 (라디오 버튼)
- Free 플랜이 이미 1회 진단 완료 시 → 잠금 + 업그레이드 안내

#### Step 2. 스크립트 다운로드
- 자산 유형에 맞는 스크립트 자동 선택
  - Linux: `secuaudit_linux_v2.sh`
  - Windows: `secuaudit_windows_v2.ps1`
  - Network: `secuaudit_network_v2.py`
- 다운로드 버튼 클릭 → `/api/scripts/download?type={asset_type}&diagnostic_id={id}`
- 실행 방법 안내 (코드 블록 + 복사 버튼)

#### Step 3. 결과 파일 업로드
- 드래그앤드롭 + 파일 선택 (`.json`, `.txt`, `.log` 허용)
- 최대 50MB
- 업로드 진행률 표시
- 업로드 완료 → `diagnostics.status = 'running'`

#### Step 4. AI 분석 (자동)
- 백엔드에서 Claude API 호출
- 분석 중 실시간 상태 표시 (Polling 또는 WebSocket)
- 완료 시 알림 발송

#### Step 5. 분석 결과 확인
- 취약점 목록 (심각도별 정렬)
- ISMS-P 항목 매핑 결과
- 조치 가이드 링크 (Free: 상위 3개만, Pro: 전체)

---

### 5-5. 보고서 (Reports)

**URL**: `/dashboard/reports`

- 보고서 목록 (날짜, 자산, 유형, 다운로드)
- Free 플랜: PDF 다운로드 버튼 잠금 + 업그레이드 CTA
- Pro/Enterprise: PDF 다운로드, 이메일 발송, 링크 공유
- Enterprise: 화이트라벨 설정 (로고, 회사명 커스터마이징)

---

### 5-6. ISMS-P Gap 분석 (Gap Analysis)

**URL**: `/dashboard/gap-analysis`  
**접근 권한**: Pro, Enterprise

- 진단 결과와 ISMS-P 2.0 인증기준(80개 항목) 자동 매핑
- 충족/미충족/부분충족 현황 시각화 (도넛 차트)
- 미충족 항목별 조치 방안 제시
- Gap 분석 보고서 PDF 다운로드
- **운영명세서 연동**: 미충족 항목 클릭 → 해당 항목의 운영명세서 작성 페이지로 이동

---

## 6. 관리자 기능 전체 명세

### 6-1. 관리자 대시보드

**URL**: `/admin`  
**접근 권한**: ADMIN, SUPER_ADMIN

```
┌─────────────────────────────────────────────────────────┐
│  ADMIN 패널 헤더                                          │
├─────────────┬───────────────────────────────────────────┤
│ 사이드바     │  KPI 대시보드                               │
│             │  ┌──────────┐ ┌──────────┐ ┌──────────┐  │
│ 대시보드     │  │ 총 이용자 │ │ 활성 Pro  │ │ 오늘 진단 │  │
│ 이용자 관리  │  │  1,234명 │ │  567명   │ │  89건   │  │
│ 진단 현황   │  └──────────┘ └──────────┘ └──────────┘  │
│ 운영명세서  │                                             │
│  검토·승인  │  이용자 증가 추이 (라인 차트)                │
│ 구독 관리   │  플랜별 분포 (파이 차트)                     │
│ 알림 발송   │  최근 가입자 목록                            │
│ 시스템 설정 │  미검토 운영명세서 알림                      │
└─────────────┴───────────────────────────────────────────┘
```

---

### 6-2. 이용자 관리

**URL**: `/admin/users`

#### 목록 화면
| 이름 | 이메일 | 플랜 | 가입일 | 마지막 로그인 | 상태 | 액션 |
|------|--------|------|--------|------------|------|------|
| 홍길동 | hong@co.kr | Pro | 2026-03 | 2026-05-22 | 활성 | 보기/편집/정지 |

- 검색 필터: 이름, 이메일, 플랜, 가입일 범위, 상태
- 일괄 액션: 이메일 발송, 플랜 변경, 계정 정지

#### 이용자 상세 화면
**URL**: `/admin/users/{userId}`

- 기본 정보 (이름, 이메일, 플랜, 가입일)
- 구독 히스토리
- 자산 목록 (n개)
- 진단 이력 (n건)
- 운영명세서 제출 현황 (n건 — 상태별)
- 발송된 알림 내역
- **관리자 메모** (내부 메모, 이용자에게 비공개)
- 플랜 수동 변경 버튼 (ADMIN 전용)

---

### 6-3. 진단 현황 모니터링

**URL**: `/admin/diagnostics`

- 전체 이용자의 진단 실시간 현황
- 상태별 필터: 대기중 / 실행중 / 완료 / 실패
- 실패한 진단 재시작 트리거 버튼
- 진단별 상세 결과 조회 (이용자 데이터 읽기 전용)
- AI 분석 비용 추적 (토큰 사용량)

---

### 6-4. 운영명세서 검토·승인

**URL**: `/admin/isms-specs`

> 이용자가 제출한 ISMS 운영명세서를 검토하고 승인/반려하는 관리자 전용 워크플로우

#### 검토 대기 목록
| 이용자 | 항목 ID | 항목명 | 제출일 | 버전 | 상태 | 액션 |
|--------|---------|------|--------|------|------|------|
| ABC(주) | 2.1.1 | 보안 정책 수립 | 2026-05-20 | v1 | 검토대기 | 검토하기 |

- 필터: 상태 (검토대기 / 검토중 / 승인 / 반려), 이용자, 항목 카테고리
- 일괄 승인 (저위험 항목에 한해)

#### 검토 화면
**URL**: `/admin/isms-specs/{specId}/review`

```
┌──────────────────────────────────────────────────┐
│  항목 정보: 2.1.1 보안 정책 수립                    │
│  이용자: ABC 주식회사 | 제출일: 2026-05-20 | v1     │
├─────────────────────────┬────────────────────────┤
│  이용자 입력 내용         │  검토 패널              │
│                         │                        │
│  [명세서 본문 표시]        │  ● 승인                │
│  [증적 파일 미리보기]      │  ● 조건부 승인          │
│                         │  ● 반려                 │
│                         │                        │
│                         │  검토 의견:             │
│                         │  [             ]       │
│                         │                        │
│                         │  [검토 완료]            │
└─────────────────────────┴────────────────────────┘
```

- 검토 완료 시 → 이용자에게 자동 알림 발송
- 반려 시 → 반려 사유 필수 입력 → 이용자 이메일 발송

---

### 6-5. 구독 관리

**URL**: `/admin/subscriptions`

- PayPal Webhook 수신 내역 확인
- 구독 상태 수동 조정 (오류 발생 시 대응)
- 만료 예정 구독 목록 (7일 이내)
- 환불 처리 기록

---

### 6-6. 알림 발송

**URL**: `/admin/notifications`

- 전체 이용자 / 특정 플랜 / 개별 이용자 대상 알림 발송
- 알림 유형: 인앱 알림, 이메일, 또는 둘 다
- 템플릿 관리 (신규 기능 안내, 보안 공지 등)

---

### 6-7. 시스템 설정 (SUPER_ADMIN 전용)

**URL**: `/admin/settings`

- 관리자 계정 생성·관리
- AI 분석 엔진 설정 (모델, 토큰 한도)
- 스크립트 버전 관리 및 배포
- 유지보수 모드 토글
- 이메일 발송 서버 설정

---

## 7. ISMS 운영명세서 모듈 설계

> CERT SecuAudit 2.0의 **핵심 차별화 기능** — Pro 이상 이용자가 ISMS-P 인증기준 항목별로 운영명세서를 구조화 입력하고, 관리자가 검토·승인하는 완결된 워크플로우

### 7-1. ISMS-P 2.0 인증기준 구조

```
1. 관리체계 수립 및 운영 (16개 항목)
   ├── 1.1 관리체계 기반 마련 (4항목)
   ├── 1.2 위험관리 (4항목)
   ├── 1.3 관리체계 운영 (3항목)
   └── 1.4 관리체계 점검 및 개선 (5항목)

2. 보호대책 요구사항 (64개 항목)
   ├── 2.1 정책·조직·자산관리 (3항목)
   ├── 2.2 인적보안 (6항목)
   ├── 2.3 외부자 보안 (4항목)
   ├── 2.4 물리보안 (7항목)
   ├── 2.5 인증·권한관리 (6항목)
   ├── 2.6 접근통제 (7항목)
   ├── 2.7 암호화 적용 (2항목)
   ├── 2.8 정보시스템 도입·개발보안 (6항목)
   ├── 2.9 시스템·서비스 운영관리 (7항목)
   ├── 2.10 시스템·서비스 보안관리 (9항목)
   ├── 2.11 사고예방·대응 (5항목)
   └── 2.12 재해복구 (2항목)
```

### 7-2. 운영명세서 입력 화면

**URL**: `/dashboard/isms-specs`

#### 항목 선택 화면 (카테고리 트리)

```
┌─────────────────────────────────────────────────────────────┐
│  ISMS 운영명세서 관리                               [+ 새 항목] │
├─────────────────┬───────────────────────────────────────────┤
│  항목 트리       │  항목별 진행 현황                           │
│                 │                                           │
│ ▼ 1. 관리체계   │  전체: 80항목                              │
│   ▼ 1.1 기반마련│  ✅ 승인: 12  📝 작성중: 8  ⏳ 검토중: 5   │
│     ○ 1.1.1 ✅  │  ❌ 반려: 2  ⬜ 미작성: 53               │
│     ○ 1.1.2 📝  │                                           │
│     ○ 1.1.3 ⬜  │  Gap 분석 연동 현황:                       │
│     ○ 1.1.4 ⬜  │  진단 결과에서 미충족 항목 23개 →           │
│   ▶ 1.2 위험관리│  운영명세서 작성 필요                        │
│ ▶ 2. 보호대책   │  [Gap 분석 결과 보기]                       │
└─────────────────┴───────────────────────────────────────────┘
```

#### 항목별 명세서 입력 폼

**URL**: `/dashboard/isms-specs/edit/{controlId}`

```
┌─────────────────────────────────────────────────────────────┐
│  2.1.1 정보보안 정책 수립                                      │
│  카테고리: 보호대책 요구사항 > 정책·조직·자산관리                 │
│  현재 상태: 📝 작성 중 | 버전: v2                              │
├─────────────────────────────────────────────────────────────┤
│  ■ 인증기준 내용 (참고, 수정 불가)                              │
│  정보보안 관련 정책 및 시행문서를 수립하고 최고경영자 또는 정보보안   │
│  최고책임자(CISO)의 승인을 받아야 한다...                        │
├─────────────────────────────────────────────────────────────┤
│  ■ 이행 현황 *                             [필수]             │
│  ○ 완전 이행    ○ 부분 이행    ○ 미이행    ○ 해당없음           │
├─────────────────────────────────────────────────────────────┤
│  ■ 현황 설명 *                                               │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ 2024년 3월 정보보안 정책서 제정, 대표이사 결재 완료.     │   │
│  │ 연 1회 정기 검토 체계 수립.                             │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  ■ 이행 증거 및 방법                                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ - 정보보안 정책서 (문서번호: SEC-POL-001)              │   │
│  │ - 대표이사 결재문서                                    │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  ■ 담당 부서/담당자                                           │
│  [  정보보안팀 / 김보안 담당자              ]                  │
├─────────────────────────────────────────────────────────────┤
│  ■ 관련 문서                                                 │
│  [  SEC-POL-001, SEC-PRO-005              ]                  │
├─────────────────────────────────────────────────────────────┤
│  ■ 증적 파일 첨부                                             │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  📎 drag & drop 또는 클릭하여 파일 업로드              │  │
│  │     (PDF, DOCX, XLSX, PNG, JPG / 최대 10MB)          │  │
│  └──────────────────────────────────────────────────────┘  │
│  첨부된 파일: 📄 정보보안정책서_v3.pdf [삭제]                  │
├─────────────────────────────────────────────────────────────┤
│  ■ 개선 계획 (부분이행 또는 미이행 시)                          │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ (해당 없음)                                          │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  ■ 관리자 검토 의견 (읽기 전용)                                 │
│  ┌─────────────────────────────────────────────────────┐   │
│  │ [관리자 검토 후 표시됩니다]                             │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│         [임시저장]    [이전 버전 보기]    [검토 요청 제출]        │
└─────────────────────────────────────────────────────────────┘
```

### 7-3. 운영명세서 데이터 구조 (JSONB content 필드)

```json
{
  "compliance_status": "partial",
  "description": "2024년 3월 정보보안 정책서 제정, 대표이사 결재 완료.",
  "evidence_description": "정보보안 정책서(SEC-POL-001), 대표이사 결재문서",
  "owner_dept": "정보보안팀",
  "owner_name": "김보안",
  "related_docs": ["SEC-POL-001", "SEC-PRO-005"],
  "improvement_plan": "",
  "improvement_due_date": null,
  "last_review_date": "2026-03-01",
  "next_review_date": "2027-03-01"
}
```

### 7-4. 운영명세서 상태 전이도

```
⬜ 미작성
    │
    ▼ [이용자: 작성 시작]
📝 작성중 (draft)
    │
    ▼ [이용자: 검토 요청 제출]
⏳ 검토대기 (submitted)
    │
    ▼ [관리자: 검토 시작]
🔍 검토중 (reviewing)
    │
    ├──▶ ✅ 승인 (approved)     → 이용자 알림: "항목 승인되었습니다"
    │
    └──▶ ❌ 반려 (rejected)     → 이용자 알림: "반려 사유 확인 후 재작성"
              │
              ▼ [이용자: 수정 후 재제출]
          ⏳ 검토대기 (버전 증가)
```

---

## 8. 이용자 ↔ 관리자 유기적 연동 흐름

### 8-1. 전체 연동 시나리오 다이어그램

```
이용자                           시스템                         관리자
  │                               │                               │
  │── 회원가입 ──────────────────► │ ── 가입 알림 ────────────────► │
  │                               │                               │
  │── Pro 결제(PayPal) ──────────► │ ── PayPal Webhook 수신        │
  │                               │ ── 플랜 자동 업그레이드          │
  │ ◄── 플랜 변경 알림 ────────── │ ── 관리자 알림 ───────────────► │
  │                               │                               │
  │── 자산 등록 ─────────────────► │                               │
  │── 스크립트 다운로드 ───────────► │                               │
  │── 진단 결과 업로드 ────────────► │                               │
  │                               │ ── AI 분석 실행               │
  │ ◄── 분석 완료 알림 ────────── │ ── 진단 완료 관리자 통계 반영    │
  │                               │                               │
  │── 운영명세서 작성 ─────────────► │                               │
  │── 검토 요청 제출 ──────────────► │ ── 검토 대기 알림 ────────────► │
  │                               │                               │
  │                               │ ◄── 관리자 검토 수행 ─────────── │
  │                               │ ◄── 승인/반려 처리 ────────────── │
  │ ◄── 검토 결과 알림(이메일+인앱) │                               │
  │                               │                               │
  │── (반려 시) 명세서 수정 ────────► │                               │
  │── 재제출 ──────────────────── ► │ ── 재검토 알림 ───────────────► │
```

### 8-2. PayPal 결제 → 플랜 자동 반영 흐름

```
1. 이용자가 /pricing-comparison 에서 "프로로 업그레이드" 클릭
2. PayPal 결제 페이지로 이동 (현재 단순 링크 → 개선 필요)
3. 결제 완료 후 PayPal이 Webhook 발송 → POST /api/webhooks/paypal
4. 서버: 결제 검증 → subscriptions 테이블 INSERT
5. 서버: users.plan = 'pro', users.plan_expires_at = NOW() + 30days 업데이트
6. 서버: 이용자에게 "Pro 플랜 활성화" 이메일 발송
7. 이용자가 대시보드 접속 시 Pro 기능 즉시 이용 가능
```

**현재 문제**: PayPal 링크가 단순 외부 링크로만 존재하여 결제 완료 후 플랜 반영이 불가능함  
**해결 방법**: PayPal Subscription API 또는 Webhook 연동 구현 필수

---

## 9. API 엔드포인트 전체 명세

### 9-1. 인증 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| POST | `/api/auth/register` | 회원가입 | Public |
| POST | `/api/auth/login` | 로그인 | Public |
| POST | `/api/auth/logout` | 로그아웃 | 인증 |
| POST | `/api/auth/reset-password` | 비밀번호 재설정 요청 | Public |
| PATCH | `/api/auth/password` | 비밀번호 변경 | 인증 |

### 9-2. 이용자 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/users/me` | 내 프로필 조회 | 인증 |
| PATCH | `/api/users/me` | 프로필 수정 | 인증 |
| GET | `/api/users/me/stats` | 대시보드 통계 | 인증 |

### 9-3. 자산 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/assets` | 내 자산 목록 | 인증 |
| POST | `/api/assets` | 자산 등록 | 인증 |
| GET | `/api/assets/{id}` | 자산 상세 | 인증 |
| PATCH | `/api/assets/{id}` | 자산 수정 | 인증 |
| DELETE | `/api/assets/{id}` | 자산 삭제 | 인증 |

### 9-4. 진단 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/diagnostics` | 진단 목록 | 인증 |
| POST | `/api/diagnostics` | 진단 시작 | 인증 |
| GET | `/api/diagnostics/{id}` | 진단 상세 | 인증 |
| GET | `/api/diagnostics/{id}/status` | 실시간 진행 상태 | 인증 |
| POST | `/api/diagnostics/{id}/upload` | 결과 파일 업로드 | 인증 |
| POST | `/api/diagnostics/{id}/analyze` | AI 분석 트리거 | 인증 |

### 9-5. 스크립트 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/scripts/download` | 스크립트 다운로드 | 인증 |
| GET | `/api/scripts/versions` | 스크립트 버전 목록 | 인증 |

### 9-6. 운영명세서 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/isms-specs` | 내 명세서 목록 | Pro+ |
| GET | `/api/isms-specs/controls` | ISMS-P 항목 전체 목록 | Pro+ |
| GET | `/api/isms-specs/{controlId}` | 특정 항목 명세서 조회 | Pro+ |
| POST | `/api/isms-specs` | 명세서 저장 (임시) | Pro+ |
| PUT | `/api/isms-specs/{id}` | 명세서 수정 | Pro+ |
| POST | `/api/isms-specs/{id}/submit` | 검토 요청 제출 | Pro+ |
| POST | `/api/isms-specs/{id}/files` | 증적 파일 업로드 | Pro+ |
| DELETE | `/api/isms-specs/{id}/files/{fileId}` | 증적 파일 삭제 | Pro+ |
| GET | `/api/isms-specs/{id}/history` | 버전 히스토리 조회 | Pro+ |

### 9-7. 보고서 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/reports` | 보고서 목록 | 인증 |
| POST | `/api/reports/generate` | 보고서 생성 | Pro+ |
| GET | `/api/reports/{id}/pdf` | PDF 다운로드 | Pro+ |
| GET | `/api/reports/{id}/gap-analysis` | Gap 분석 보고서 | Pro+ |

### 9-8. 관리자 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/admin/stats` | 관리자 대시보드 통계 | ADMIN |
| GET | `/api/admin/users` | 전체 이용자 목록 | ADMIN |
| GET | `/api/admin/users/{id}` | 이용자 상세 | ADMIN |
| PATCH | `/api/admin/users/{id}` | 이용자 정보/플랜 수정 | ADMIN |
| GET | `/api/admin/isms-specs/pending` | 검토 대기 명세서 목록 | ADMIN |
| POST | `/api/admin/isms-specs/{id}/review` | 검토 결과 등록 | ADMIN |
| GET | `/api/admin/diagnostics` | 전체 진단 현황 | ADMIN |
| POST | `/api/admin/notifications/broadcast` | 알림 일괄 발송 | ADMIN |
| GET | `/api/admin/subscriptions` | 구독 내역 | ADMIN |

### 9-9. 웹훅 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| POST | `/api/webhooks/paypal` | PayPal 결제 이벤트 수신 | PayPal IP 허용 |

### 9-10. 알림 API

| Method | Endpoint | 설명 | 권한 |
|--------|----------|------|------|
| GET | `/api/notifications` | 내 알림 목록 | 인증 |
| PATCH | `/api/notifications/{id}/read` | 읽음 처리 | 인증 |
| PATCH | `/api/notifications/read-all` | 전체 읽음 | 인증 |

---

## 10. 화면(페이지) 설계 명세

### 10-1. 전체 라우트 맵

```
/                           → 랜딩 페이지 (현재 완성)
/auth/register              → 회원가입
/auth/login                 → 로그인 (버그 수정 필요)
/auth/verify-email          → 이메일 인증 안내
/auth/reset-password        → 비밀번호 재설정
/pricing-comparison         → 요금제 비교 (현재 완성)
/terms                      → 이용약관
/privacy                    → 개인정보처리방침
/contact                    → 문의 (백엔드 연결 필요)

/dashboard                  → 이용자 메인 대시보드
/dashboard/assets           → 자산 관리
/dashboard/assets/new       → 자산 등록
/dashboard/assets/{id}      → 자산 상세/편집
/dashboard/diagnostics      → 진단 목록
/dashboard/diagnostics/new  → 새 진단 시작 (5단계 위저드)
/dashboard/diagnostics/{id} → 진단 상세 결과
/dashboard/reports          → 보고서 목록
/dashboard/reports/{id}     → 보고서 상세
/dashboard/gap-analysis     → ISMS-P Gap 분석
/dashboard/isms-specs       → 운영명세서 관리 (항목 트리)
/dashboard/isms-specs/{controlId}/edit  → 명세서 작성/편집
/dashboard/team             → 팀 멤버 관리 (Pro+)
/dashboard/settings         → 계정 설정
/dashboard/billing          → 요금제·결제 관리

/admin                      → 관리자 대시보드
/admin/users                → 이용자 관리
/admin/users/{id}           → 이용자 상세
/admin/diagnostics          → 진단 현황
/admin/isms-specs           → 운영명세서 검토 큐
/admin/isms-specs/{id}/review → 명세서 검토 화면
/admin/subscriptions        → 구독 관리
/admin/notifications        → 알림 관리
/admin/scripts              → 스크립트 버전 관리
/admin/settings             → 시스템 설정 (SUPER_ADMIN)
```

### 10-2. 네비게이션 가드 (Middleware)

```typescript
// middleware.ts — Next.js Route 접근 제어
const PROTECTED_ROUTES = ['/dashboard', '/admin'];
const ADMIN_ROUTES = ['/admin'];
const PRO_ROUTES = [
  '/dashboard/gap-analysis',
  '/dashboard/isms-specs',
  '/dashboard/reports',
  '/dashboard/team',
];

// 미인증 → /auth/login 리다이렉트
// 인증 후 /auth/login 접근 → /dashboard 리다이렉트
// /admin 접근 시 ROLE 확인 → 미인가 시 /dashboard 리다이렉트
// PRO_ROUTES 접근 시 플랜 확인 → Free 플랜 시 업그레이드 페이지로
```

---

## 11. 알림·이벤트 연동 설계

### 11-1. 알림 트리거 목록

| 트리거 이벤트 | 대상 | 알림 유형 | 이메일 발송 |
|-------------|------|---------|-----------|
| 회원가입 완료 | 이용자 | 인앱 | ✅ 환영 이메일 |
| 이메일 인증 완료 | 이용자 | 인앱 | - |
| Pro 결제 완료 | 이용자 | 인앱 | ✅ 결제 영수증 |
| 진단 분석 완료 | 이용자 | 인앱 | ✅ |
| 운영명세서 제출 | 관리자 | 인앱 | ✅ 관리자 알림 |
| 운영명세서 승인 | 이용자 | 인앱 | ✅ |
| 운영명세서 반려 | 이용자 | 인앱 | ✅ (반려 사유 포함) |
| 구독 만료 7일 전 | 이용자 | 인앱 | ✅ |
| 구독 만료 | 이용자 | 인앱 | ✅ |
| 신규 기능 공지 | 전체/특정 플랜 | 인앱 | 선택 |
| 관리자가 문의 처리 | 이용자 | 인앱 | ✅ |

### 11-2. 실시간 알림 구현 방식
- **Supabase Realtime** (PostgreSQL Replication) → `notifications` 테이블 INSERT 시 클라이언트 자동 수신
- 헤더 알림벨에 읽지 않은 알림 카운트 실시간 표시
- 알림 드롭다운: 최신 5건 표시, "전체 보기" 링크

---

## 12. 요금제별 기능 잠금 제어

### 12-1. UI 잠금 패턴

**잠금 컴포넌트 표준 디자인**:
```
┌─────────────────────────────────────────────┐
│  🔒  이 기능은 Pro 플랜에서 사용 가능합니다     │
│                                             │
│  운영명세서 관리로 ISMS-P 인증을 준비하세요.    │
│                                             │
│      [Pro 플랜으로 업그레이드 →]              │
└─────────────────────────────────────────────┘
```

### 12-2. 서버사이드 플랜 검증

```typescript
// 모든 Pro+ API 엔드포인트에 미들웨어 적용
async function requirePlan(
  userId: string,
  minPlan: 'pro' | 'enterprise'
): Promise<boolean> {
  const user = await getUserById(userId);
  const planOrder = { free: 0, pro: 1, enterprise: 2 };
  return planOrder[user.plan] >= planOrder[minPlan];
}
```

### 12-3. Free 플랜 사용량 한도 체크

```typescript
// 자산 등록 전 한도 체크
async function checkAssetLimit(userId: string): Promise<LimitCheck> {
  const user = await getUserById(userId);
  if (user.plan !== 'free') return { allowed: true };
  const count = await getAssetCount(userId);
  if (count >= 1) return { allowed: false, reason: 'FREE_ASSET_LIMIT' };
  return { allowed: true };
}

// 진단 시작 전 한도 체크
async function checkDiagnosticLimit(userId: string): Promise<LimitCheck> {
  const user = await getUserById(userId);
  if (user.plan !== 'free') return { allowed: true };
  const count = await getDiagnosticCount(userId);
  if (count >= 1) return { allowed: false, reason: 'FREE_DIAGNOSTIC_LIMIT' };
  return { allowed: true };
}
```

---

## 13. 구현 우선순위 로드맵

### Phase 1 — 즉시 수정 (1~2주)

> **목표**: 기존 페이지의 동작하지 않는 기능 모두 수정

| 우선순위 | 항목 | 예상 공수 |
|---------|------|---------|
| 🔴 P0 | 로그인 페이지 Hydration 오류 수정 | 0.5일 |
| 🔴 P0 | 회원가입 폼 백엔드 연결 (Supabase Auth) | 1일 |
| 🔴 P0 | 이메일 인증 플로우 구현 | 0.5일 |
| 🔴 P0 | 로그인 후 대시보드 기본 화면 구현 | 2일 |
| 🟠 P1 | 문의 폼 백엔드 연결 (이메일 발송) | 0.5일 |
| 🟠 P1 | PayPal Webhook 연동 및 플랜 자동 반영 | 2일 |

---

### Phase 2 — 핵심 기능 구현 (3~4주)

> **목표**: 진단 5단계 완전 동작, 자산·보고서 관리 구현

| 우선순위 | 항목 | 예상 공수 |
|---------|------|---------|
| 🟠 P1 | 자산 관리 CRUD | 2일 |
| 🟠 P1 | 스크립트 다운로드 API | 1일 |
| 🟠 P1 | 결과 업로드 + AI 분석 연동 | 3일 |
| 🟠 P1 | 진단 결과 상세 화면 | 2일 |
| 🟡 P2 | 대시보드 통계 KPI | 1일 |
| 🟡 P2 | 기본 PDF 보고서 생성 | 2일 |
| 🟡 P2 | 인앱 알림 시스템 | 2일 |

---

### Phase 3 — ISMS 운영명세서 모듈 (4~6주)

> **목표**: 운영명세서 완전 구현 — 이용자 입력 + 관리자 검토 워크플로우

| 우선순위 | 항목 | 예상 공수 |
|---------|------|---------|
| 🟠 P1 | ISMS-P 항목 DB 시딩 (80개 항목) | 1일 |
| 🟠 P1 | 운영명세서 항목 트리 화면 | 2일 |
| 🟠 P1 | 항목별 명세서 입력 폼 | 3일 |
| 🟠 P1 | 증적 파일 업로드·관리 | 2일 |
| 🟠 P1 | 검토 요청 제출 워크플로우 | 1일 |
| 🟠 P1 | 버전 관리 및 히스토리 | 2일 |
| 🟠 P1 | 관리자 명세서 검토·승인 화면 | 3일 |
| 🟡 P2 | Gap 분석 → 운영명세서 연동 | 2일 |
| 🟡 P2 | ISMS-P Gap 분석 차트 화면 | 2일 |

---

### Phase 4 — 관리자 패널 고도화 (6~8주)

> **목표**: 관리자가 플랫폼 전체를 완전 통제 가능한 상태

| 우선순위 | 항목 | 예상 공수 |
|---------|------|---------|
| 🟡 P2 | 관리자 대시보드 통계 | 2일 |
| 🟡 P2 | 이용자 목록·상세·플랜 관리 | 3일 |
| 🟡 P2 | 진단 현황 모니터링 | 2일 |
| 🟡 P2 | 알림 일괄 발송 | 1일 |
| 🟢 P3 | 구독 관리 상세 | 2일 |
| 🟢 P3 | 팀 멤버 관리 (Pro) | 2일 |
| 🟢 P3 | 정기 진단 예약 스케줄러 | 2일 |
| 🟢 P3 | 화이트라벨 보고서 (Enterprise) | 3일 |

---

## 14. 기술 스택 권고

### Frontend
| 항목 | 권고 | 이유 |
|------|------|------|
| 프레임워크 | Next.js 14 (App Router) | 현재 Vercel 배포 환경과 호환 |
| 상태관리 | Zustand + React Query | 서버 상태(React Query)와 클라이언트 상태(Zustand) 분리 |
| UI 컴포넌트 | shadcn/ui + Tailwind CSS | 빠른 구현, 다크테마 지원 |
| 차트 | Recharts | Gap 분석 시각화 |
| 폼 검증 | React Hook Form + Zod | 타입 안전한 폼 처리 |
| 실시간 | Supabase Realtime | 알림 실시간 수신 |

### Backend
| 항목 | 권고 | 이유 |
|------|------|------|
| 인증 | Supabase Auth | 이메일/소셜 로그인, JWT, RLS 지원 |
| 데이터베이스 | Supabase PostgreSQL | Row Level Security로 이용자 데이터 격리 |
| 파일 스토리지 | Supabase Storage | 증적 파일, 스크립트, PDF 저장 |
| AI 분석 | Anthropic Claude API | KISA 취약점 가이드 기반 분석 프롬프트 |
| PDF 생성 | Puppeteer / @react-pdf/renderer | 서버사이드 PDF 렌더링 |
| 이메일 | Resend | 트랜잭션 이메일 (인증, 알림) |
| 결제 웹훅 | PayPal SDK (Node.js) | 구독 관리 자동화 |
| 스케줄러 | Vercel Cron Jobs | 정기 진단 예약, 구독 만료 체크 |

### 보안
| 항목 | 방법 |
|------|------|
| API 인증 | Supabase JWT 검증 미들웨어 |
| 데이터 격리 | Supabase RLS (Row Level Security) — 본인 데이터만 접근 |
| 파일 업로드 | MIME 타입 검증 + Supabase Storage 정책 |
| 관리자 접근 | 별도 ADMIN role 체크 + 2FA 권고 |
| 감사 로그 | 모든 민감 액션 `audit_logs` 기록 |

---

## 부록. 즉시 실행 체크리스트

### ✅ Phase 1 시작 전 확인사항

- [ ] Supabase 프로젝트 생성 및 환경변수 설정 (`.env.local`)
- [ ] 위 DB 스키마 마이그레이션 실행
- [ ] PayPal Developer 계정에서 Webhook URL 등록
- [ ] Resend 계정 생성 및 도메인 인증 (이메일 발송)
- [ ] Claude API 키 환경변수 설정
- [ ] Vercel 환경변수 등록
- [ ] `/auth/login` 페이지 Hydration 오류 원인 파악 (클라이언트 컴포넌트 `"use client"` 선언 누락 가능성)

---

*본 보고서는 CERT Security Lab (주서트) 내부 구현 가이드 문서입니다.*  
*문서 버전: v1.0 | 최종 수정: 2026-05-23*
