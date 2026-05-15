# 📋 정책 관리 시스템 구현 계획

## 목표
랜딩페이지의 개인정보처리방침과 이용약관을 버전별로 관리할 수 있는 시스템 구축

## 수정/생성 파일 목록

| 파일 | 작업 | 설명 |
|------|------|------|
| `prisma/schema.prisma` | 수정 | Policy 모델에 `publishStartAt`, `publishEndAt` 추가, `title` unique 제거 |
| `src/app/api/admin/policies/route.ts` | 수정 | GET/POST 로직 개선, 기간 기반 필터링 추가 |
| `src/app/api/admin/policies/[id]/route.ts` | 수정 | PUT 로직 개선 |
| `src/app/api/public/policies/route.ts` | 생성 | 공개용 정책 조회 API (현재 활성화된 버전) |
| `src/app/(admin)/admin/policies/page.tsx` | 생성 | 정책 관리 Admin UI |
| `src/app/(admin)/layout.tsx` | 수정 | 메뉴에 "정책 관리" 추가 |
| `src/app/privacy-policy/page.tsx` | 수정 | DB 기반 동적 페이지로 변경 |
| `src/app/terms-of-service/page.tsx` | 수정 | DB 기반 동적 페이지로 변경 |

## 로직 흐름

### 1. 버전 관리
- 동일한 `type`(TERMS/PRIVACY_POLICY)의 정책을 여러 버전으로 생성
- 버전 번호 자동 증가 (최신 버전 = max(version) + 1)
- 버전별 내용 수정/삭제 가능

### 2. 공개/비공개 관리
- `isActive` 토글로 즉시 공개/비공개
- `publishStartAt`, `publishEndAt`으로 기간 설정
- 공개 페이지에서는 현재 시각 기준으로 `isActive=true`이고 기간 내인 버전만 표시

### 3. Admin UI 기능
- 정책 목록 조회 (버전별 그룹화)
- 새 버전 생성 (자동 버전 증가)
- 기존 버전 내용 수정
- 공개/비공개 토글
- 공개 기간 설정 (시작일/종료일)
- 버전 삭제

## 보안 리스크
- Admin API는 인증/인가 체크 필수 (기존 구현 확인)
- XSS 방지를 위해 content 렌더링 시 주의 (마크다운 또는 HTML sanitize)
