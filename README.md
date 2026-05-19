# SecuAudit MicroSaaS

보안 진단, Gap 분석, 증적 관리 및 자동화된 규정 준수(Compliance) 리포팅을 지원하는 차세대 보안 관리 플랫폼입니다. (CERTLAB AI Inc. / Ailly)

## 📌 개요 (Overview)
본 플랫폼은 기업의 ISMS, ISMS-P 인증 및 보안 체계 운영을 간소화하기 위한 MicroSaaS입니다. 사용자가 손쉽게 서버 인프라의 보안을 진단하고, 컴플라이언스(Compliance) 요구사항과 실제 운영 상태 간의 갭(Gap)을 분석하여 개선 계획을 수립할 수 있도록 돕습니다.

## 🛠️ 기술 스택 (Tech Stack)
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL (NeonDB)
- **ORM**: Prisma
- **Authentication**: NextAuth.js v5 (Auth.js) + JWT 기반 세션
- **Notifications**: Telegram Bot API
- **Payments**: PayPal SDK

## 🏗️ 시스템 아키텍처 (Architecture)

### 1. 인증 파이프라인 (Authentication & Authorization)
- `next-auth@5` 기반의 Credentials 로그인 및 이메일 검증 프로세스 적용
- **보안 쿠키 세션**: 미들웨어(`middleware.ts`)에서 `authjs.session-token` 및 `next-auth.session-token` 쿠키를 모두 확인하여 Edge 환경과 Node.js 런타임 간의 하위 호환성 유지.
- **비밀번호 암호화**: `bcryptjs`를 통한 비밀번호 단방향 암호화(Hashing)
- **비밀번호 찾기**: Telegram 기반 관리자 문의 알림 시스템 연동 (`api/auth/forgot-password`)

### 2. 주요 기능 모듈
*   **보안 진단 (Diagnose)**: 자산(Unix, Windows 등)별 취약점 진단 및 제로데이(Zero-day) 탐지.
*   **운영명세서 (Operation Statement)**: 140여 개의 ISMS-P 통제항목에 대한 운영 여부 및 증적 문서 통합 관리 UI.
*   **Gap 분석 (Gap Analysis)**:
    - 263개 전체 통제항목에 대한 **Y/P/N/NA 평가** 및 현황 입력
    - **Recharts**를 활용한 도메인별(관리체계, 보호대책, 개인정보 처리단계) 보안 성숙도 시각화(Radar Chart, Bar Chart)
    - 취약 항목 집중 관리를 위한 요약 대시보드
*   **텔레그램 알림 연동**: 사용자 회원가입, 비밀번호 초기화 문의, 결제 발생, 진단 완료 등 시스템 주요 이벤트를 텔레그램을 통해 실시간 알림.
*   **문의하기 (Inquiry)**: 회원 및 비회원(Guest) 모두 자유롭게 문의를 남길 수 있으며, 데이터베이스 무결성(Optional UserId)을 보장하여 시스템 안정성 강화.

### 3. 데이터베이스 구조 (Data Model Summary)
- **User / Session / VerificationToken**: 사용자 인증 및 상태 관리
- **AuditReport / FileUpload**: 진단 결과 요약 및 업로드된 로그/증적 자산 관리
- **GapAnalysis / GapAnalysisItem**: Gap 분석 프로젝트 및 항목별 상세 평가 내용 기록
- **OperationStatement / OperationEvidence**: 운영명세서 및 관련된 파일 증거 관리
- **Board / Comment**: 시스템 공지사항, 고객 문의(Inquiry), QnA 게시판 통합 관리
- **Plan / Payment**: SaaS 구독 플랜(Free, Standard, Premium) 및 PayPal 결제 이력 관리

## 📝 최근 주요 변경 사항 (Changelog)
- **Gap 분석 모듈 추가**: `secuaudit_ux_gap_analysis.jsx` 기반의 직관적인 아코디언 UI 및 차트 대시보드 구현.
- **NextAuth v5 세션 오류 해결**: `authjs.session-token` 쿠키 정책 변경에 대응하여 Middleware 로그인 루프 현상 픽스.
- **인증 설정 보완**: `auth.ts` 내에 누락된 시크릿 키 명시적 할당을 통한 JWT 안정성 강화.
- **비회원 문의 무결성 개선**: `Board` 모델의 `userId` 필드를 Optional(Nullable)로 스키마를 갱신하여 비회원 문의 시 외래키(Foreign Key) 에러 해결.

---
© 2026 CERTLAB AI Inc. All rights reserved.
