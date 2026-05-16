# Phase 1: DB 스키마 확장

## 목표
- 기존 기능을 100% 유지하면서 신규 테이블 5개 추가
- 기존 GapAnalysisItem에 risk 필드 추가
- Prisma migration 생성 및 적용

## 작업 목록
1. `prisma/schema.prisma` 수정 (신규 테이블 5개 + 기존 필드 추가)
2. `prisma migrate dev` 실행
3. Prisma client 재생성

## 신규 테이블
- `RiskAssessment` - 위험 평가 결과
- `ActionPlan` - 개선 계획
- `FlowDiagram` - 흐름도 (Mermaid)
- `GapAnalysisReport` - 통합 보고서
- `ReviewLog` - 검토 이력

## 기존 테이블 수정
- `GapAnalysisItem`: `riskScore`, `likelihood`, `impact` 필드 추가

## 정책 유지
- FREE/STANDARD/PREMIUM 플랜 구조 변경 없음
- ADMIN/SUPER_ADMIN 권한 구조 변경 없음
- 기존 모든 테이블/관계 보존
