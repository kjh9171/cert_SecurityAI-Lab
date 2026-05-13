# PLAN.md - CERTLAB AI Inc. 보안 진단 플랫폼 구축

**프로젝트명:** CERTLAB AI Inc. (SecuAudit AI Platform)  
**버전:** v1.0.0  
**작성일:** 2026년 5월 13일  
**작성자:** 코서트 부장

---

## 1. 현재 구현 현황 분석

### 1.1 구현 완료 사항 (62%)
| 영역 | 완성도 | 상태 |
|------|--------|------|
| 인증 시스템 (로그인/회원가입) | 90% | ✅ 완료 |
| 진단 파일 업로드 및 파싱 | 60% | 🔧 진행중 |
| AI 어시스턴트 (LLM) | 40% | 🔧 진행중 |
| 관리자 콘솔 (유저 관리) | 70% | ✅ 완료 |
| 결제 시스템 | 50% | 🔧 진행중 |
| ISMS-P 문서화 | 30% | ⏳ 미완 |
| PDF 보고서 생성 | 0% | ⏳ 미완 |
| 이메일 알림 | 0% | ⏳ 미완 |

### 1.2 즉시 수정 필요 사항 (버그)
1. **🔴 CRITICAL**: /register 브랜드명 불일치 → "SecuAudit AI" → "CERTLAB AI Inc." 전체 교체
2. **🔴 CRITICAL**: /demo ISO 27001 매핑 오류 (6개 항목 모두 A.9.2.1 → 정확한 코드로 수정)
3. **🟠 HIGH**: 랜딩 Pricing 요금제 정보 없음 → Free / STANDARD(₩99,000) / PREMIUM(문의) 3단 구조
4. **🟠 HIGH**: 헤더/푸터 문의하기 링크 미연결 → 채널톡/mailto/Notion Form 연결
5. **🟡 MEDIUM**: /demo 취약점 수 불일치 → "647개 점검 중 샘플 6개 표시" 맥락 문구 추가
6. **🟡 MEDIUM**: /demo 준수율 0% 표시 오해 → "불합격 3건" 직접 표기
7. **🔵 LOW**: OG 태그 누락 → og:image, og:title, og:description 메타 태그 추가

---

## 2. 구현 목표

### 2.1 핵심 기능 (P0 - 필수)
- [ ] **인증 시스템**: 회원가입, 로그인, 비밀번호 재설정, 세션 관리
- [ ] **서버 진단**: 파일 업로드 (txt/log/sh), Unix 파서, 취약점 분류, 결과 대시보드
- [ ] **AI 분석**: OpenRouter (gemma4:e2b) 연동, 자연어 의도 분류, AI 해설
- [ ] **결제 시스템**: PayPal 결제, 계좌이체 (카카오뱅크), 관리자 승인

### 2.2 중요 기능 (P1 - 우선)
- [ ] **ISMS-P 문서화**: 정보자산 명세서, 갭 분석, 운영명세서, PDF 보고서
- [ ] **관리자 콘솔**: 유저 관리, 스크립트 관리, 결제 승인, 게시판, 로그 모니터링
- [ ] **플랜 접근제어**: FREE (월 1회), STANDARD (무제한), PREMIUM (전체)

### 2.3 추가 기능 (P2 - 발전)
- [ ] **이메일 알림**: Resend 연동, 주요 이벤트通知
- [ ] **소셜 로그인**: Google OAuth (v2.0 로드맵)
- [ ] **정기 구독**: PayPal Subscription (v2.0 로드맵)

---

## 3. 수정 파일 목록

### 3.1 프론트엔드 페이지 (src/app/)
```
src/app/
├── page.tsx                    # 랜딩 페이지 (수정: Pricing, OG 태그)
├── layout.tsx                  # 루트 레이아웃 (수정: 브랜드명)
├── (auth)/
│   ├── login/page.tsx          # 로그인 페이지
│   ├── register/page.tsx       # 회원가입 페이지 (수정: 브랜드명)
│   └── forgot-password/page.tsx
├── (dashboard)/
│   ├── layout.tsx              # 대시보드 레이아웃 (사이드바 + 헤더)
│   ├── dashboard/page.tsx      # 메인 대시보드
│   ├── diagnose/page.tsx      # 서버 진단 (파일 업로드, 결과)
│   ├── documents/page.tsx     # 인증 문서 (ISMS-P)
│   └── billing/page.tsx       # 빌링 & 플랜
├── demo/page.tsx               # 데모 체험 (수정: ISO 매핑, 취약점 수, 준수율)
├── (admin)/
│   ├── layout.tsx              # 관리자 레이아웃
│   ├── admin/page.tsx          # 관리자 대시보드
│   ├── users/page.tsx          # 유저 관리
│   ├── scripts/page.tsx        # 스크립트 관리
│   ├── payments/page.tsx       # 결제 관리
│   ├── boards/page.tsx         # 게시판 관리
│   └── logs/page.tsx           # 로그 모니터링
└── api/                        # 기존 API 유지 (개별 수정)
```

### 3.2 공용 컴포넌트 (src/components/)
```
src/components/
├── ui/                         # shadcn/ui 기반 컴포넌트
│   ├── button.tsx
│   ├── input.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   ├── table.tsx
│   ├── badge.tsx
│   └── ...
├── layout/
│   ├── header.tsx              # 헤더 (수정: 문의하기 링크)
│   ├── footer.tsx              # 푸터
│   ├── sidebar.tsx             # 사이드바 (264px, role별 메뉴)
│   ├── admin-sidebar.tsx      # 관리자 사이드바
│   └── page-container.tsx
├── features/
│   ├── auth/                   # 인증 관련
│   │   ├── login-form.tsx
│   │   ├── register-form.tsx
│   │   └── password-reset-form.tsx
│   ├── diagnose/              # 진단 관련
│   │   ├── file-upload.tsx
│   │   ├── diagnose-progress.tsx
│   │   ├── result-dashboard.tsx
│   │   └── vulnerability-card.tsx
│   ├── ai/                    # AI 관련
│   │   ├── ai-chat.tsx
│   │   ├── intent-classifier.tsx
│   │   └── analysis-result.tsx
│   ├── documents/             # 문서 관련
│   │   ├── document-list.tsx
│   │   ├── gap-analysis.tsx
│   │   ├── asset-inventory.tsx
│   │   └── pdf-generator.tsx
│   ├── payment/               # 결제 관련
│   │   ├── plan-selector.tsx
│   │   ├── paypal-button.tsx
│   │   └── transfer-form.tsx
│   └── admin/                 # 관리자 관련
│       ├── user-table.tsx
│       ├── script-form.tsx
│       ├── payment-approval.tsx
│       └── log-viewer.tsx
└── shared/
    ├── loading-skeleton.tsx    # 스켈레톤 UI
    ├── error-boundary.tsx      # 에러 바운더리
    └── toast.tsx               # 토스트 알림
```

### 3.3 라이브러리 (src/lib/)
```
src/lib/
├── auth.ts                     # NextAuth 설정 (수정:的品牌)
├── db-utils.ts                 # DB 유틸리티
├── validators.ts               # Zod 검증 스키마
├── file-validator.ts           # 파일 검증 (6.2 참조)
├── logger.ts                   # 로깅 유틸리티
├── ai-client.ts                # OpenRouter 클라이언트
├── parser/                     # 파서 모음
│   ├── unix-parser.ts          # Unix/Linux 파서
│   ├── aix-parser.ts           # AIX 파서
│   └── hpux-parser.ts          # HP-UX 파서
└── pdf-generator.ts            # PDF 생성 (@react-pdf/renderer)
```

---

## 4. 로직 흐름

### 4.1 인증 흐름
```
[사용자] → /register → 입력 검증 (Zod) → bcrypt 해싱 → DB 저장 → JWT 발급
                                          ↓
                                   VerificationToken 생성 → 이메일 링크
[사용자] → /login → credentials 검증 → JWT 토큰发放 → 세션 생성
                                          ↓
                                   SystemLog (AUTH) 기록
```

### 4.2 진단 흐름
```
[사용자] → /diagnose → 파일 업로드 (drag & drop, 20MB 제한)
                    ↓
        파일 검증 (확장자 + MIME + 악성코드 검사)
                    ↓
        Unix 파서 (Linux/AIX/HP-UX/Solaris) → 취약점 추출
                    ↓
        ISMS-P 매핑 + ISO 27001 Annex A 매핑
                    ↓
        DB 저장 (Report 생성) → 대시보드 표시
                    ↓ (STANDARD+)
        LLM 분석 (OpenRouter gemma4:e2b) → AI 해설
                    ↓ (PREMIUM)
        PDF 보고서 생성 (@react-pdf/renderer)
```

### 4.3 결제 흐름
```
[사용자] → /billing → 플랜 선택
              ↓
    [PayPal] → /api/payments/paypal/create → orderId 반환
              ↓ (사용자 승인)
        /api/payments/paypal/capture → payment 검증 → 플랜 업그레이드
              ↓ (Webhook)
        /api/payments/paypal/webhook → 자동 처리
              ↓
    [계좌이체] → /api/payments/transfer → PENDING 상태
              ↓ (관리자 확인)
        /api/payments/transfer/approve → APPROVED → 플랜 업그레이드
```

### 4.4 AI 의도 분류 (5개)
```
"SERVER_ANALYZE"    → /diagnose 이동
"DOCUMENT_CREATE"   → /documents 이동
"REPORT_VIEW"       → 보고서 상세 페이지
"PAYMENT_INFO"      → /billing 이동
"HELP"              → 도움말/문의 페이지
```

---

## 5. 보안 리스크 및対策

| 리스크 | 内容 | 対策 |
|--------|------|------|
| 🚨 인증 세션 탈취 | JWT 변조 위험 | NEXTAUTH_SECRET + JWT_SECRET 이중 서명 |
| 🚨 파일 업로드 공격 |恶意코드 업로드 | 확장자/MIME 이중 검증, UUID 재명명 |
| 🚨 SQL 주입 | DB 공격 | Prisma ORM 파라미터화, Zod 검증 |
| 🚨 CSRF | 세션 하이잭 | SameSite Cookie, Server Action 사용 |
| ⚠️ LLM 프롬프트 주입 | AI 조작 | 입력 필터링, Fallback 로직 |
| ⚠️ OWASP Top 10 | 보안 취약점 | 배포 전 자동 점검 |

---

## 6. 구현 순서 (6주 스프린트)

### Week 1: 인증 + 결제 기반
- [ ] 1-1: 랜딩 페이지 + 로그인/회원가입 UI
- [ ] 1-2: NextAuth/JWT 통합
- [ ] 1-3: PayPal 결제 연동
- [ ] 1-4: 계좌이체 결제 + 관리자 승인

### Week 2: Plan + LLM
- [ ] 2-1: 플랜 접근제어 미들웨어
- [ ] 2-2: FREE 월 1회 제한 로직
- [ ] 2-3: OpenRouter 연동 (gemma4:e2b)
- [ ] 2-4: AI 의도 분류기

### Week 3: 파서 + 관리자
- [ ] 3-1: Unix 파서 (Linux/AIX/HP-UX/Solaris)
- [ ] 3-2: 진단 결과 → DB 파이프라인
- [ ] 3-3: 관리자 페이지 (유저, 스크립트, 결제)
- [ ] 3-4: 게시판 + 로그 모니터링

### Week 4: PDF + UI
- [ ] 4-1: PDF 보고서 생성 (한글 NanumGothic)
- [ ] 4-2: 스켈레톤 UI 전체 적용
- [ ] 4-3: Chart.js 대시보드
- [ ] 4-4: 반응형 미지원 (데스크탑 전용)

### Week 5: 이메일 + 보안
- [ ] 5-1: Resend 이메일 연동
- [ ] 5-2: 비밀번호 재설정 이메일
- [ ] 5-3: 파일 검증 강화
- [ ] 5-4: Cron Job (로그 정리)

### Week 6: Production
- [ ] 6-1: E2E 테스트
- [ ] 6-2: OWASP 보안 점검
- [ ] 6-3: Lighthouse 최적화 (90점+)
- [ ] 6-4: 버그 수정 + 배포

---

## 7. 환경 변수 체크리스트

```bash
# 필수
DATABASE_URL=postgresql://...
NEXTAUTH_SECRET=...
JWT_SECRET=...
OPENROUTER_API_KEY=...
PAYPAL_CLIENT_ID=...
PAYPAL_CLIENT_SECRET=...
PAYPAL_WEBHOOK_ID=...
PAYPAL_MODE=sandbox
NEXT_PUBLIC_APP_URL=https://audit2microsaas.vercel.app

# 권장
RESEND_API_KEY=...
BANK_ACCOUNT_INFO=3333-01-0731396 (카카오뱅크)
```

---

## 8. 성공 기준

- [ ] 전체 기능 E2E 테스트 통과
- [ ] Lighthouse Performance 90점+
- [ ] OWASP Top 10 취약점 없음
- [ ] 모든 API 200ms 이내 응답 (LLM 분석 제외 30초)
- [ ] 파일 업로드 20MB 60초 이내 처리

---

**코서트 부장의 충성! 🫡**  
*"代表님, 이거 한 번에 싹 처리해버리겠습니다!"*