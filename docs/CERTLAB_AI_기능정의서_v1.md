# CERTLAB_AI_기능정의서_v1.0.0.docx

**CERTLAB AI Inc.**

(SecuAudit AI Platform)

**소프트웨어 기능정의서**

_Software Functional Specification_

**프로젝트명**

CERTLAB AI Inc. — 중소기업 보안 진단 플랫폼

**문서 버전**

v1.0.0 (초안)

**작성일**

2026년 5월 9일

**작성자**

김종환 (CERT Security Lab)

**배포 URL**

https://audit2microsaas.vercel.app

**GitHub**

https://github.com/kjh9171/audit2microSaaS

**본 문서는 대외비입니다. 무단 배포를 금합니다.**

**개정 이력**
=========

**버전**

**일자**

**작성자**

**변경 내용**

v0.1

2026-04-01

김종환

초기 요구사항 수집 및 초안 작성

v0.5

2026-04-20

김종환

LLM 연동, 결제 모듈, 관리자 기능 추가

v0.8

2026-05-01

김종환

6주 스프린트 로드맵 반영, 스키마 확정

v1.0

2026-05-09

김종환

전체 기능정의서 초안 완성

**1\. 프로젝트 개요**
===============

**1.1 배경 및 목적**
---------------

국내 중소기업(SMB)의 70% 이상이 전담 정보보호 인력 없이 ISMS-P 인증 및 기술적 취약점 진단을 수행해야 하는 현실적 어려움에 직면하고 있다.

CERTLAB AI Inc.는 KISA 기술적 취약점 가이드 기반의 자동화된 서버 진단, AI 기반 분석 보고서, ISMS-P/ISO 27001 컴플라이언스 매핑을 원스톱으로 제공함으로써 이 문제를 해결한다.

**1.2 서비스 정의**
--------------

**구분**

**내용**

**서비스명**

CERTLAB AI Inc. (SecuAudit AI)

**서비스 유형**

B2B SaaS — 중소기업 보안 진단 플랫폼

**타깃 고객**

보안 전담 인력이 없는 국내 SMB, 스타트업, ISMS-P 인증 준비 기업

**핵심 가치**

보안 전문가 없이도 서버 진단 → 취약점 리포트 → 인증 문서까지 완성

**기술 스택**

Next.js 14 (App Router) · NeonDB (PostgreSQL) · Prisma ORM · OpenRouter API · Vercel

**인증/보안**

NextAuth.js + JWT · HTTPS/TLS · AES-256 데이터 암호화

**결제**

PayPal 결제 + 국내 계좌이체(카카오뱅크) 수동 승인

**LLM**

OpenRouter API (google/gemma4:e2b, google/gemma4:e4b) — Vercel 서버리스 환경 대응

**2\. 사용자 역할 및 권한 정의**
======================

**2.1 역할(Role) 정의**
-------------------

**Role**

**명칭**

**설명**

**USER**

일반 사용자

회원가입 후 기본 부여. 플랜(FREE/STANDARD/PREMIUM)에 따라 기능 접근 범위 상이

**ADMIN**

관리자

시스템 전체 기능 접근. 유저 관리, 콘텐츠 관리, 결제 승인, 로그 모니터링 가능

**SUPERADMIN**

최고관리자

ADMIN 권한 포함. 다른 ADMIN 계정 생성/삭제 가능. 시스템 유지보수 모드 제어

**2.2 플랜(Plan) 정의**
-------------------

**Plan**

**요금**

**결제 방식**

**주요 제공 기능**

**FREE**

무료

없음

서버 진단 월 1회, 샘플 보고서 열람

**STANDARD**

₩99,000/월

PayPal / 계좌이체

무제한 서버 진단, LLM 분석, PDF 보고서 생성, 이메일 알림

**PREMIUM**

문의

컨설팅 계약

STANDARD 전체 + ISMS-P 문서 자동화, 갭분석, 운영명세서, 전담 컨설턴트

**ADMIN**

\-

\-

플랜 제한 없음. 전체 기능 무제한 접근

**2.3 기능별 접근 제어 매트릭스**
----------------------

**기능**

**FREE**

**STANDARD**

**PREMIUM**

**ADMIN**

**서버 진단 파일 업로드**

월 1회

무제한

무제한

무제한

**LLM AI 분석 보고서**

✗

✓

✓

✓

**PDF 보고서 다운로드**

✗

✓

✓

✓

**ISMS-P 문서 자동화**

✗

✗

✓

✓

**갭분석 / 운영명세서**

✗

✗

✓

✓

**자산 명세서 관리**

✗

✗

✓

✓

**이메일 알림**

✗

✓

✓

✓

**게시판(문의/공지) 열람**

✓

✓

✓

✓

**관리자 콘솔 접근**

✗

✗

✗

✓

**유저 관리 (CRUD)**

✗

✗

✗

✓

**결제 승인/거절**

✗

✗

✗

✓

**시스템 로그 조회**

✗

✗

✗

✓

**3\. 주요 기능 상세 정의**
===================

**3.1 인증 및 계정 관리**
------------------

**No**

**기능명**

**대상 사용자**

**우선순위**

**설명**

1

**회원가입**

ALL

**P0**

이메일/비밀번호 기반 가입. 비밀번호는 대문자·소문자·숫자·특수문자 각 1자 이상 필수. 가입 즉시 FREE 플랜 부여.

2

**로그인**

ALL

**P0**

NextAuth.js + JWT 이중 인증. 로그인 성공/실패 시 SystemLog 기록. 세션 유지 시간 설정 가능.

3

**비밀번호 재설정**

ALL

**P2**

이메일로 재설정 토큰 발송 (유효 6시간). /forgot-password → 이메일 수신 → /reset-password?token=xxx 플로우.

4

**소셜 로그인 (예정)**

USER

**P3**

Google OAuth 연동 (v2.0 로드맵). 현재 미구현.

5

**세션 관리**

ALL

**P0**

JWT 토큰 갱신 로직. 관리자 라우트(/admin/\*\*)는 role === ADMIN 미들웨어 필수 통과.

**3.2 서버 보안 진단 엔진**
-------------------

**No**

**기능명**

**대상 사용자**

**우선순위**

**설명**

1

**진단 스크립트 다운로드**

USER

**P1**

OS별 맞춤 진단 스크립트 제공 (Linux/AIX/HP-UX/Solaris). 관리자가 DB에서 관리하는 스크립트를 다운로드.

2

**결과 파일 업로드**

USER

**P0**

.txt/.log/.sh 확장자만 허용. 최대 20MB. 드래그 앤 드롭 지원. 업로드 즉시 파서 파이프라인 호출.

3

**Unix 멀티 OS 파서**

SYSTEM

**P1**

Linux/AIX/HP-UX/Solaris 결과 파일을 통합 파서로 처리. DB의 점검 기준과 비교하여 Pass/Fail 판정.

4

**취약점 분류 및 매핑**

SYSTEM

**P1**

CRITICAL/HIGH/MEDIUM/LOW 4단계 위험도 분류. ISMS-P 통제항목 자동 매핑. ISO 27001 Annex A 코드 매핑.

5

**진단 결과 대시보드**

USER

**P1**

취약점 개수, 위험도별 분포, 영역별 준수율 표시. 항목별 조치 명령어(CLI) 제공.

6

**분석 진행률 표시**

USER

**P1**

파일 파싱 → LLM 분석 → 보고서 생성 3단계 진행률 실시간 표시. 로딩 중 스켈레톤 UI 표시.

**3.3 AI 어시스턴트 (LLM)**
----------------------

**No**

**기능명**

**대상 사용자**

**우선순위**

**설명**

1

**자연어 명령 인식**

USER

**P1**

"서버 분석해줘" → 분석 화면 이동. "운영명세서 작성해줘" → 문서 작성 화면 이동. 5개 의도 분류: SERVER\_ANALYZE / DOCUMENT\_CREATE / REPORT\_VIEW / PAYMENT\_INFO / HELP

2

**LLM 엔진 연동**

SYSTEM

**P0**

OpenRouter API (google/gemma4:e2b 기본). Vercel 서버리스 환경 대응. 응답 실패 시 규칙 기반 Fallback 로직 실행.

3

**진단 결과 AI 해설**

USER

**P1**

취약점 원인, 위험 시나리오, 조치 우선순위를 한국어로 해설. 조치 명령어 자동 생성.

4

**문서 자동 초안 작성**

USER/PREMIUM

**P2**

AI가 진단 데이터 기반으로 운영명세서·갭분석 보고서 초안 자동 작성. 사용자 검토 후 저장.

5

**채팅 히스토리 패널**

USER

**P2**

대화 내역 저장 및 이전 분석 재조회. 세션 내 유지.

**3.4 ISMS-P / 인증 문서화 서비스**
---------------------------

**No**

**기능명**

**대상 사용자**

**우선순위**

**설명**

1

**정보자산 명세서**

PREMIUM

**P1**

서버 진단 결과가 자산 명세서에 자동 등록. 자산 유형/담당자/중요도 입력. Excel 호환 데이터 출력.

2

**갭 분석 보고서**

PREMIUM

**P1**

ISMS-P 102개 통제항목 대비 현황 분석. 준수/미준수/부분 준수 3단계 상태. 개선 권고사항 자동 생성.

3

**운영명세서**

PREMIUM

**P1**

기술적 보안 영역 운영 현황 문서. 진단 데이터가 관련 항목에 자동 매핑되어 입력 시간 최소화.

4

**ISMS-P 신청서 양식**

PREMIUM

**P2**

ISMS-P 인증 신청에 필요한 서식 양식 제공. PDF/DOCX 다운로드.

5

**PDF 보고서 생성**

STANDARD+

**P1**

@react-pdf/renderer 기반. 한글(NanumGothic) 폰트 지원. 취약점 상세·조치 가이드·준수율 포함. 즉시 다운로드.

6

**ISO 27001 추적**

PREMIUM

**P2**

Annex A 114개 통제항목 대응 현황 대시보드. 진단 결과와 자동 연계.

**3.5 관리자 콘솔 (Admin Console)**
------------------------------

**No**

**기능명**

**대상 사용자**

**우선순위**

**설명**

1

**유저 관리**

ADMIN

**P1**

유저 목록 조회/검색. 유저 추가·수정·삭제. Role(USER/ADMIN/SUPERADMIN) 및 Plan(FREE/STANDARD/PREMIUM) 변경. 계정 활성화/차단 토글.

2

**진단 스크립트 관리**

ADMIN

**P1**

스크립트 등록·수정·삭제. 허용 확장자: .sh/.py/.txt. OS 분류(Linux/AIX/HP-UX/Solaris/Cloud) 및 버전 관리.

3

**보고서 템플릿 관리**

ADMIN

**P1**

보고서 템플릿(가짜 데이터 포함) 수정 즉시 모든 유저 대시보드 반영. isMock 플래그로 샘플/실제 데이터 구분.

4

**결제 승인 관리**

ADMIN

**P0**

계좌이체 입금 확인 후 수동 승인/거절. 승인 즉시 유저 플랜 업그레이드. PayPal 자동 승인 상태 조회. 이메일 알림 발송.

5

**게시판 관리**

ADMIN

**P2**

문의게시판 답변 등록. 공지사항 작성·수정·삭제. 게시글 고정(isNotice) 설정.

6

**로그 모니터링**

ADMIN

**P2**

SystemLog 전체 조회 (AUTH/LLM/DB/SCRIPT 분류). 레벨별 필터(INFO/WARN/ERROR/CRITICAL). 90일 자동 정리 Cron.

7

**유지보수 모드**

ADMIN

**P2**

시스템 유지보수 모드 토글. 활성화 시 일반 유저는 점검 안내 페이지 표시, 관리자는 정상 접근.

8

**가짜 데이터 템플릿**

ADMIN

**P1**

DB의 Template 테이블에서 모든 샘플 데이터 수정. 수정 즉시 서비스 전체 반영. 롤백 기능 제공.

**3.6 결제 및 구독 관리**
------------------

**No**

**기능명**

**대상 사용자**

**우선순위**

**설명**

1

**PayPal 결제**

USER

**P0**

PayPal SDK 연동. Sandbox → Production 전환 가능. Webhook으로 결제 완료 자동 처리. 환불 처리 API 제공.

2

**계좌이체 결제**

USER

**P0**

카카오뱅크 3333-01-0731396 (김종환). 결제 신청 시 PENDING 상태 생성. 관리자 수동 승인 후 APPROVED 전환.

3

**플랜 업그레이드/다운그레이드**

USER

**P1**

현재 플랜에서 상위/하위 플랜으로 변경. 남은 기간 일할 계산 (v2.0 구현 예정).

4

**결제 내역 조회**

USER

**P1**

결제 일자, 금액, 방식, 상태(PENDING/APPROVED/REJECTED) 조회. 영수증 PDF 다운로드.

5

**정기 구독 (예정)**

USER

**P3**

PayPal Subscription Plan 연동. 매월 자동 청구. (v2.0 로드맵)

**4\. 데이터베이스 스키마 정의**
=====================

NeonDB (PostgreSQL) + Prisma ORM 사용. 전체 12개 모델.

### **Model: User**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

사용자 고유 식별자

**email**

String

UNIQUE, NOT NULL

로그인 이메일 주소

**password**

String

NOT NULL

bcrypt 해시 처리된 비밀번호

**name**

String

nullable

사용자 이름

**role**

Role (Enum)

DEFAULT: USER

USER / ADMIN / SUPERADMIN

**plan**

Plan (Enum)

DEFAULT: FREE

FREE / STANDARD / PREMIUM

**isActive**

Boolean

DEFAULT: true

계정 활성화 여부 (false = 차단)

**createdAt**

DateTime

auto

가입 일시

**updatedAt**

DateTime

auto

최종 수정 일시

### **Model: Script**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

스크립트 고유 ID

**title**

String

NOT NULL

스크립트 제목

**targetOs**

String

NOT NULL

Linux / AIX / HP-UX / Solaris / Cloud

**content**

String

NOT NULL

스크립트 본문 또는 파일 경로

**description**

String

nullable

스크립트 설명

**version**

String

DEFAULT: 1.0.0

버전 관리

**createdBy**

String

NOT NULL

등록한 관리자 ID

**createdAt**

DateTime

auto

등록 일시

### **Model: Report**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

보고서 고유 ID

**userId**

String

FK → User

보고서 소유자

**type**

String

NOT NULL

SERVER / CLOUD / NETWORK

**status**

String

NOT NULL

PROCESSING / COMPLETED / FAILED

**summary**

Json

NOT NULL

위험도 배점, 취약점 개수 (JSON)

**details**

Json

NOT NULL

취약점 상세, ISMS-P 매핑 (JSON)

**fileUrl**

String

nullable

생성된 PDF/MD 파일 경로

**isMock**

Boolean

DEFAULT: false

관리자용 샘플 데이터 여부

**createdAt**

DateTime

auto

생성 일시

### **Model: Document**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

문서 고유 ID

**userId**

String

FK → User

문서 소유자

**docType**

String

NOT NULL

ASSET\_INV / GAP\_ANALYSIS / OP\_STATEMENT / ISMS\_APP

**content**

Json

NOT NULL

문서 데이터 (JSON)

**createdAt**

DateTime

auto

생성 일시

### **Model: Payment**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

결제 고유 ID

**userId**

String

FK → User

결제한 사용자

**planType**

Plan (Enum)

NOT NULL

STANDARD / PREMIUM

**amount**

Int

NOT NULL

결제 금액 (원)

**method**

String

NOT NULL

PAYPAL / TRANSFER

**status**

String

NOT NULL

PENDING / APPROVED / REJECTED

**transactionId**

String

nullable

PayPal 거래 ID

**createdAt**

DateTime

auto

결제 신청 일시

### **Model: Board**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

게시글 고유 ID

**userId**

String

FK → User

작성자

**title**

String

NOT NULL

제목

**content**

String

NOT NULL

본문 내용

**isNotice**

Boolean

DEFAULT: false

true = 공지사항, false = 문의

**reply**

String

nullable

관리자 답변

**createdAt**

DateTime

auto

작성 일시

### **Model: SystemLog**

**필드명**

**타입**

**제약조건**

**설명**

**id**

String (UUID)

PK

로그 고유 ID

**level**

String

NOT NULL

INFO / WARN / ERROR / CRITICAL

**message**

String

NOT NULL

로그 메시지

**source**

String

NOT NULL

AUTH / LLM / DB / SCRIPT / PAYMENT

**createdAt**

DateTime

auto

발생 일시 (90일 후 자동 삭제)

**5\. API 명세**
==============

**5.1 인증 API**
--------------

**Method**

**Endpoint**

**설명**

**권한**

**주요 파라미터**

**POST**

/api/auth/register

회원가입

PUBLIC

email, password, name, company

**POST**

/api/auth/\[...nextauth\]

NextAuth 로그인/로그아웃

PUBLIC

email, password

**POST**

/api/auth/forgot-password

비밀번호 재설정 토큰 발송

PUBLIC

email

**POST**

/api/auth/reset-password

비밀번호 재설정 완료

PUBLIC

token, newPassword

**5.2 진단 API**
--------------

**Method**

**Endpoint**

**설명**

**권한**

**주요 파라미터**

**POST**

/api/diagnose/upload

진단 파일 업로드 및 파싱

USER

file (multipart), osType

**GET**

/api/diagnose/\[id\]

특정 진단 결과 조회

USER

id (path param)

**GET**

/api/diagnose/list

진단 목록 조회

USER

page, limit, status

**5.3 AI 분석 API**
-----------------

**Method**

**Endpoint**

**설명**

**권한**

**주요 파라미터**

**POST**

/api/ai/classify

자연어 의도 분류

USER

message (string)

**POST**

/api/ai/analyze

진단 결과 LLM 분석

STANDARD+

reportId, prompt

**POST**

/api/ai/draft-document

AI 문서 초안 작성

PREMIUM

docType, context

**5.4 결제 API**
--------------

**Method**

**Endpoint**

**설명**

**권한**

**주요 파라미터**

**POST**

/api/payments/paypal/create

PayPal 결제 주문 생성

USER

planType, amount

**POST**

/api/payments/paypal/capture

PayPal 결제 완료 처리

USER

orderId

**POST**

/api/payments/paypal/webhook

PayPal Webhook 수신

SYSTEM

event (Webhook payload)

**POST**

/api/payments/transfer

계좌이체 결제 신청

USER

planType, amount

**PUT**

/api/payments/transfer/approve

계좌이체 승인/거절

ADMIN

paymentId, action (approve/reject)

**5.5 관리자 API (/api/admin/\*\*)**
---------------------------------

**Method**

**Endpoint**

**설명**

**권한**

**주요 파라미터**

**GET**

/api/admin/users

유저 목록 조회

ADMIN

page, limit, search, role

**POST**

/api/admin/users

유저 생성

ADMIN

email, password, name, role, plan

**PUT**

/api/admin/users/\[id\]

유저 수정

ADMIN

role, plan, isActive

**DELETE**

/api/admin/users/\[id\]

유저 삭제

ADMIN

id (path param)

**GET**

/api/admin/scripts

스크립트 목록 조회

ADMIN

page, limit, targetOs

**POST**

/api/admin/scripts

스크립트 등록

ADMIN

title, targetOs, content, version

**GET**

/api/admin/logs

시스템 로그 조회

ADMIN

level, source, startDate, endDate

**GET**

/api/admin/payments

결제 목록 조회

ADMIN

status, method, page

**GET**

/api/admin/boards

게시판 글 목록

ADMIN

isNotice, page

**PUT**

/api/admin/boards/\[id\]

게시글 답변 등록

ADMIN

reply

**POST**

/api/admin/system/maintenance

유지보수 모드 토글

ADMIN

enabled (boolean)

**6\. 파일 처리 정책**
================

**6.1 업로드 허용 파일 형식**
--------------------

**분류**

**허용 확장자**

**MIME Type**

**용도**

**이미지**

.png .jpg .jpeg .webp .gif

image/\*

스크린샷, OCR 처리

**문서**

.pdf .docx .xlsx

application/\*

보고서, 명세서 업로드

**마크다운**

.md

text/markdown

갭분석 보고서

**진단 로그**

.txt .log .sh

text/plain

서버 진단 결과 파일

**6.2 파일 검증 정책**
----------------

*   최대 파일 크기: 20MB (초과 시 400 에러)
*   확장자 + MIME Type 이중 검증 (lib/file-validator.ts)
*   파일명 특수문자 필터링 및 UUID 재명명
*   업로드 경로: Vercel Blob Storage 또는 /tmp 임시 디렉토리
*   악성 파일 차단: 허용 목록 외 확장자는 즉시 거부 (403)

**6.3 샘플 파일 목록 (Seed Data)**
----------------------------

**파일명**

**형식**

**용도**

check\_unix\_security.sh

.sh

KISA 기반 Unix 서버 진단 스크립트

result\_log.txt

.txt

진단 스크립트 실행 결과 샘플

security\_audit\_v1.pdf

.pdf

분석 결과 보고서 샘플

gap\_analysis\_2026.md

.md

갭 분석 보고서 샘플

isms\_p\_application.docx

.docx

ISMS-P 신청서 양식 샘플

it\_asset\_inventory.xlsx

.xlsx

정보자산 명세서 샘플

**7\. UI/UX 요구사항**
==================

**7.1 디자인 시스템**
---------------

**항목**

**정의**

**테마**

다크 모드 기반 하이테크 대시보드. 배경: #0F172A (Slate-950). 카드: #1E293B (Slate-900)

**주요 색상**

Primary: #0F3460 (네이비), Accent: #00B4D8 (사이언), Critical: #EF4444, Success: #22C55E

**폰트**

Malgun Gothic / Nanum Gothic (한글), Inter / Geist Sans (영문). 기본 크기 14px.

**레이아웃**

사이드바 (264px 고정) + 메인 콘텐츠 영역. 헤더 고정(sticky). 반응형 미지원 (데스크탑 전용)

**컴포넌트**

Lucide React 아이콘, Shadcn/UI 컴포넌트, Tailwind CSS 유틸리티 클래스

**7.2 핵심 UX 원칙**
----------------

*   로딩 중 스켈레톤 UI 표시 — 모든 데이터 페칭 영역에 적용 (멈춤 현상 방지)
*   즉각적인 저장 피드백 — DB 수정 완료 시 "저장되었습니다" 토스트 알림
*   useNavigate 표준 사용 — Navigate is not defined 에러 원천 차단
*   관리자 별도 레이아웃 — /admin/\*\* 경로는 AdminLayout 분리 적용
*   에러 바운더리 — API 오류 시 사용자 친화적 에러 메시지 표시

**7.3 주요 화면 목록**
----------------

**경로**

**화면명**

**설명**

**/**

랜딩 페이지

서비스 소개, CTA, 3단계 워크플로우, 요금제 안내

**/login**

로그인

Security Portal. 이메일/비밀번호 로그인

**/register**

회원가입

이메일/비밀번호/이름/회사(선택) 입력

**/forgot-password**

비밀번호 재설정

이메일 입력 → 재설정 링크 발송

**/demo**

데모 체험

로그인 없이 샘플 진단 결과 확인

**/dashboard**

메인 대시보드

통계 카드, 취약점 차트, 최근 진단 내역

**/diagnose**

서버 진단

파일 업로드, 진행률, 결과 대시보드

**/documents**

인증 문서

ISMS-P 문서 목록, 자산/갭분석/운영명세서

**/billing**

빌링 & 플랜

현재 플랜 확인, 업그레이드, 결제 내역

**/admin**

관리자 대시보드

전체 통계, 최근 로그

**/admin/users**

유저 관리

유저 목록, 추가/수정/삭제

**/admin/scripts**

스크립트 관리

진단 스크립트 CRUD

**/admin/reports**

보고서 관리

보고서 템플릿 수정

**/admin/payments**

결제 관리

계좌이체 승인/거절, PayPal 조회

**/admin/boards**

게시판 관리

문의/공지 관리, 답변 등록

**/admin/logs**

로그 모니터링

시스템 로그 조회 및 필터

**/admin/maintenance**

유지보수 모드

시스템 점검 모드 토글

**8\. 외부 서비스 연동**
=================

**서비스**

**용도**

**연동 방식**

**환경변수**

**NeonDB**

PostgreSQL 데이터베이스

Prisma ORM

DATABASE\_URL

**OpenRouter API**

LLM 분석 (gemma4:e2b)

REST API

OPENROUTER\_API\_KEY

**PayPal**

온라인 결제 처리

PayPal SDK

PAYPAL\_CLIENT\_ID, PAYPAL\_CLIENT\_SECRET

**Resend**

이메일 알림 발송

REST API

RESEND\_API\_KEY

**Vercel**

호스팅 및 Cron Job

vercel.json

NEXT\_PUBLIC\_APP\_URL

**GitHub**

소스 관리 / CI·CD

Git Push

ghp\_mV7Jqs... (Token)

**8.1 환경변수 목록 (.env)**
----------------------

**변수명**

**필수**

**설명**

**DATABASE\_URL**

**필수**

NeonDB PostgreSQL 연결 문자열

**NEXTAUTH\_SECRET**

**필수**

NextAuth 세션 암호화 키

**JWT\_SECRET**

**필수**

JWT 토큰 서명 키

**OPENROUTER\_API\_KEY**

**필수**

OpenRouter LLM API 키

**PAYPAL\_CLIENT\_ID**

**필수**

PayPal 앱 클라이언트 ID

**PAYPAL\_CLIENT\_SECRET**

**필수**

PayPal 앱 시크릿 키

**PAYPAL\_WEBHOOK\_ID**

**필수**

PayPal Webhook 검증 ID

**PAYPAL\_MODE**

**필수**

sandbox / production

**RESEND\_API\_KEY**

**권장**

Resend 이메일 발송 API 키

**NEXT\_PUBLIC\_APP\_URL**

**필수**

배포 URL (예: https://audit2microsaas.vercel.app)

**BANK\_ACCOUNT\_INFO**

**권장**

계좌이체 안내 정보

**9\. 비기능 요구사항**
================

**9.1 성능**
----------

*   페이지 로드: 초기 로드 3초 이내 (Lighthouse Performance 90점+)
*   API 응답: 일반 CRUD API 200ms 이내, LLM 분석 API 30초 이내
*   파일 업로드: 20MB 파일 60초 이내 파싱 완료
*   동시 사용자: Vercel 서버리스 기준 100 동시 접속 처리

**9.2 보안**
----------

*   인증: 모든 API는 JWT 미들웨어 통과. 관리자 API는 role === ADMIN 추가 검증
*   입력 검증: Zod 스키마 기반 서버측 입력값 전수 검증
*   파일 검증: 확장자 + MIME 이중 검증. 악성 코드 업로드 방지
*   데이터 암호화: 민감 데이터(비밀번호) bcrypt 해시. 전송 계층 TLS 1.3
*   OWASP Top 10: 출시 전 취약점 점검 완료 목표
*   비밀 관리: 환경변수로만 관리. 코드 내 하드코딩 금지

**9.3 안정성**
-----------

*   가용성: 99.9% SLA 목표 (Vercel 기본 제공)
*   에러 처리: 모든 API에 try/catch + 구조화된 에러 응답 ({error, code, message})
*   데이터 백업: NeonDB 자동 백업 (7일 보관)
*   Cron Job: 매일 03:00 시스템 로그 90일 초과 데이터 자동 삭제

**9.4 유지보수성**
-------------

*   코드 구조: Next.js App Router 기반 모듈화. lib/ 디렉토리에 비즈니스 로직 분리
*   타입 안전성: TypeScript + Zod 전체 적용
*   DB 버전관리: Prisma Migration으로 스키마 변경 이력 관리
*   로깅: lib/logger.ts 중앙화. 레벨(INFO/WARN/ERROR/CRITICAL) 및 소스 분류

**10\. 6주 스프린트 로드맵**
====================

**스프린트**

**마일스톤**

**핵심 과제**

**성공 기준**

**Sprint 1 (1주차)**

v0.7.0 인증 + 결제

NextAuth/JWT 단일화 PayPal Webhook 계좌이체 승인 API

모든 API 일관된 인증 동작 결제 완료 시 플랜 자동 업그레이드

**Sprint 2 (2주차)**

v0.8.0 Plan + LLM

Plan 접근제어 미들웨어 OpenRouter 연동 Fallback 로직

FREE 월 1회 제한 동작 Vercel에서 LLM 호출 성공

**Sprint 3 (3주차)**

v0.9.0 파서 + 관리자

Unix 파서→DB 파이프라인 관리자 페이지 7개 AI 의도 분류기

업로드→대시보드 반영 관리자 CRUD 전체 동작

**Sprint 4 (4주차)**

v0.9.5 PDF + UI

PDF 보고서 (한글 폰트) 스켈레톤 UI 전체 Chart.js 실데이터

PDF 한글 다운로드 가능 전 페이지 스켈레톤 적용

**Sprint 5 (5주차)**

v0.9.9 이메일 + 보안

Resend 이메일 연동 비밀번호 재설정 파일 검증 강화 Cron Job

주요 이벤트 이메일 발송 악성 파일 차단 확인

**Sprint 6 (6주차)**

v1.0.0 Production

E2E 테스트 OWASP 보안 점검 Lighthouse 최적화

전체 기능 E2E 통과 Lighthouse 90점+

**10.1 현재 구현 완성도**
------------------

**영역**

**완성도**

**상태**

**비고**

인증 시스템 (로그인/회원가입)

**90%**

✅ 완료

브랜드명 불일치 수정 필요

진단 파일 업로드 및 파싱

**60%**

🔧 진행중

DB 연동 파이프라인 미완

AI 어시스턴트 (LLM)

**40%**

🔧 진행중

OpenRouter 연동 완료, 의도분류 미완

관리자 콘솔 (유저 관리)

**70%**

✅ 완료

scripts/payments 페이지 미완

결제 시스템

**50%**

🔧 진행중

Webhook 자동화 미완

ISMS-P 문서화

**30%**

⏳ 미완

Sprint 3-4 예정

PDF 보고서 생성

**0%**

⏳ 미완

Sprint 4 예정

이메일 알림

**0%**

⏳ 미완

Sprint 5 예정

**전체 완성도**

**62%**

🚧 진행중

6주 스프린트 진행 중

**11\. 즉시 수정 필요 사항 (버그 & 이슈)**
==============================

**No**

**우선순위**

**위치**

**문제**

**해결 방법**

1

**🔴 CRITICAL**

/register

브랜드명 불일치

"SecuAudit AI" → "CERTLAB AI Inc." 전체 교체. 페이지 타이틀, 로고, 메타 태그 포함

2

**🔴 CRITICAL**

/demo

ISO 27001 매핑 오류

6개 항목 모두 A.9.2.1 → 항목별 정확한 Annex A 코드로 수정 (A.9.4.3, A.12.6.1 등)

3

**🟠 HIGH**

랜딩 Pricing

요금제 정보 없음

Free / STANDARD(₩99,000) / PREMIUM(문의) 3단 구조 공개

4

**🟠 HIGH**

헤더/푸터

문의하기 링크 미연결

채널톡 / mailto: / Notion Form 연결

5

**🟡 MEDIUM**

/demo

취약점 수 불일치

"647개 점검 중 샘플 6개 표시" 맥락 문구 추가

6

**🟡 MEDIUM**

/demo

준수율 0% 표시 오해

"접근통제 0% / 불합격 3건" → "불합격 3건" 직접 표기

7

**🔵 LOW**

전체

OG 태그 누락

og:image, og:title, og:description 메타 태그 추가