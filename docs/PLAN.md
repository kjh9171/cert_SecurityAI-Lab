# 갭 분석 보고서 서비스 - 구현 계획 (PLAN.md)

## 목표
비즈니스 전 영역(기술, 마케팅, 자금, 인력 등)에 대한 연도별 갭 분석을 기록하고 시각화하여 성장 추이를 한눈에 파악할 수 있는 서비스를 구축한다.

## 수정/추가 파일 목록

| 파일 | 설명 |
|------|------|
| `prisma/schema.prisma` | `GapReport` 모델 추가 |
| `src/app/api/gap-reports/route.ts` | 갭 분석 API (목록/저장) |
| `src/app/api/gap-reports/[id]/route.ts` | 갭 분석 API (상세/삭제) |
| `src/app/(dashboard)/gap-analysis/page.tsx` | 갭 분석 메인 페이지 |
| `src/app/(dashboard)/layout.tsx` | 사이드바 메뉴에 '갭 분석' 추가 |

## 데이터 흐름

```
사용자 입력 (카테고리별 current/target 점수 + action plan)
    → POST /api/gap-reports (DB 저장)
    → 대시보드 조회 GET /api/gap-reports
    → Recharts로 시각화 (BarChart 비교, RadarChart, LineChart 추이)
```

## 보안 리스크
- ❌ 없음 (인증된 사용자만 접근, 사용자 자신의 데이터만 CRUD)
