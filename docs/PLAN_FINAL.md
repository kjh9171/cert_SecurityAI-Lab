# 📋 최종 실행 코드 & 기능 구현 계획서

## 🎯 목표
모듈 A(운영명세서), 모듈 C(갭분석 엔진), 백엔드 보안 계층을 완성하여 '규제 준수형 SaaS 솔루션'으로 업그레이드

---

## 📦 수정/생성 파일 목록

### 1. 데모 체험 환경 구축 (Demo Mockup Implementation)
| 파일 | 작업 | 내용 |
|------|------|------|
| `src/app/demo/page.tsx` | 수정 | 기존 데모에 운영명세서 시뮬레이션, 갭분석 엔진 시뮬레이션 추가 |
| `src/lib/demo-mock-data.ts` | 생성 | 모의 데이터 팩토리 (운영명세서, 갭분석, 위험점수) |
| `src/lib/demo-engine.ts` | 생성 | 데모 전용 엔진 (Step 1~4 시뮬레이션 로직) |

### 2. PDF 최종 보고서 자동 생성/다운로드
| 파일 | 작업 | 내용 |
|------|------|------|
| `src/app/api/report/download/route.ts` | 생성 | PDF 생성 API 엔드포인트 (GET) |
| `src/lib/pdf-generator.tsx` | 수정 | 갭분석 + 운영명세서 통합 PDF 템플릿 추가 |
| `src/components/pdf/GapAnalysisPDF.tsx` | 생성 | 갭분석 결과 전용 PDF 컴포넌트 |

### 3. 관리자 권한 제어 시스템 (RBAC)
| 파일 | 작업 | 내용 |
|------|------|------|
| `prisma/schema.prisma` | 수정 | ActivityLog 테이블 추가 |
| `src/lib/activity-logger.ts` | 생성 | 활동 로그 기록 유틸리티 |
| `src/lib/rbac-middleware.ts` | 생성 | API 보안 필터 (권한 검증 미들웨어) |
| `src/app/api/admin/users/[id]/activity/route.ts` | 생성 | 사용자 활동 로그 API |
| `src/app/api/admin/users/[id]/permissions/route.ts` | 수정 | 권한 관리 API 고도화 |
| `src/app/(admin)/admin/users/page.tsx` | 수정 | 활동 로그 조회 UI 추가 |

---

## 🔐 보안 리스크 점검
- **RBAC 미들웨어**: 모든 API 요청에 대해 권한 검증 필터 적용
- **ActivityLog**: 모든 CRUD 작업 로깅 (감사 추적)
- **SUPER_ADMIN 우회 방지**: 코드 레벨에서 강제 검증

---

## 📊 구현 순서
1. 모의 데이터 팩토리 및 데모 엔진 생성
2. 데모 페이지 고도화 (운영명세서 + 갭분석 시뮬레이션)
3. PDF 생성 API 및 통합 템플릿
4. ActivityLog DB 스키마 추가
5. RBAC 미들웨어 및 활동 로그 API
6. 관리자 UI 고도화
