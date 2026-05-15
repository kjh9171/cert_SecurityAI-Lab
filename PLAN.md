# 📋 수정 계획 2 (PLAN.md)

## 1. 제로데이 스캔 비활성화 오류 수정

### 원인
- 프론트엔드 `diagnose/page.tsx:198`에서 `useState(true)`로 하드코딩
- FREE/STANDARD 사용자가 기본값 `true`로 진단 요청 → 백엔드에서 403 에러 반환

### 해결
- `userPlan`이 `PREMIUM`이 아니면 `zeroDayEnabled`를 `false`로 초기화
- 토글 UI를 비활성화 + 잠금 아이콘 표시
- 프론트엔드에서도 `false`로 API 전송

---

## 2. 이용자 권한 관리 시스템

### 데이터베이스
- `UserPermission` 모델 추가 (Prisma)
- 필드: `userId`, `pageKey`, `canRead`, `canWrite`, `createdAt`, `updatedAt`
- `pageKey`: `dashboard`, `diagnose`, `gap-analysis`, `operation-statement`, `documents`, `boards`, `billing`

### 관리자 페이지
- `/admin/users` - 사용자 목록 + 권한 관리
- 각 사용자별로 페이지별 읽기/쓰기 권한 토글
- 기본값: 모든 페이지 읽기/쓰기 허용

### 대시보드 레이아웃
- 메뉴 아이템 필터링 (권한 없는 페이지 숨김)
- 페이지 진입 시 권한 체크

### API
- `/api/admin/users` - 사용자 목록 조회
- `/api/admin/users/[id]/permissions` - 권한 조회/수정

### 수정 파일
1. `prisma/schema.prisma` - UserPermission 모델 추가
2. `src/app/(dashboard)/diagnose/page.tsx` - 제로데이 토글 수정
3. `src/app/(dashboard)/layout.tsx` - 권한 기반 메뉴 필터링
4. `src/app/(admin)/admin/users/page.tsx` - 신규 생성 (권한 관리)
5. `src/app/api/admin/users/route.ts` - 신규 생성
6. `src/app/api/admin/users/[id]/permissions/route.ts` - 신규 생성
7. `src/lib/permissions.ts` - 권한 체크 유틸리티
