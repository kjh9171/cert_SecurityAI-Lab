# PLAN.md - 운영명세서(OP_STATEMENT) 작성 및 관리 고도화

## 목표
ISMS-P 인증 대비 운영명세서(OP_STATEMENT) 기능을 대폭 고도화하여 실무에서 바로 활용 가능한 수준으로 개선

## 분석 결과 (현재 상태)
- `document-generator.ts`의 OP_STATEMENT 생성 로직이 지나치게 단순 (도메인명 + 상태 2단계만 출력)
- 문서 목록만 제공하고 상세 조회/편집 UI 부재
- PDF 출력 시 OP_STATEMENT 전용 포맷 없음
- 운영 항목별 진행 상태, 담당자, 증적, 검토 주기 등의 필수 메타데이터 누락

## 개선 방향
1. **운영명세서 데이터 구조 확장** — ISMS-P 12개 도메인의 48개 세부 통제항목에 대한 운영 현황, 이행 증적, 담당자, 일정 정보 포함
2. **문서 상세 조회/편집 UI** — 운영 항목별로 상태를 시각화하고 인라인 편집 가능한 대시보드 형태
3. **PDF 템플릿** — 운영명세서 전용 PDF 출력 (A4, 한글, 기업 로고/서명 영역 포함)
4. **API 확장** — 문서 내용 부분 업데이트, 버전 증가

## 수정 파일 목록

| 파일 | 변경 내용 | 난이도 |
|---|---|---|
| `src/lib/document-generator.ts` | OP_STATEMENT 생성 로직 대폭 강화 (48개 통제항목, 운영 상태 5단계, 증적, 담당자 등) | 상 |
| `src/app/(dashboard)/documents/page.tsx` | 문서 상세 조회 모달 + 운영 항목 편집 UI + 진행률 시각화 | 상 |
| `src/lib/pdf-generator.tsx` | OP_STATEMENT 전용 PDF 템플릿 추가 | 중 |
| `src/app/api/documents/[id]/route.ts` | PATCH에 content 부분 업데이트 + version 증가 로직 추가 | 하 |

## 데이터 구조 (OP_STATEMENT)

### 확장된 JSON 구조
```typescript
{
  title: "운영명세서",
  metadata: {
    reportId, companyName, auditor, auditDate, scope, standard,
    documentVersion: "1.0",
    lastReviewedAt: "ISO date",
    nextReviewAt: "ISO date",
    reviewer: "홍길동",
  },
  executiveSummary: {
    totalFindings, critical, high, medium, low,
    complianceRate, overallRiskLevel,
    overallStatus: "양호" | "보통" | "취약",
    implementationRate: 78, // %
    topRecommendations: [...]
  },
  domains: [
    {
      domainId: "SECURITY_POLICY",
      domainName: "보안정책",
      totalControls: 3,
      compliantCount: 2,
      nonCompliantCount: 1,
      implementationRate: 66.7,
      status: "진행중" | "완료" | "미시작",
      controls: [
        {
          id: "SECURITY_POLICY_01",
          name: "정보보호 정책 수립",
          standard: "ISMS-P 2.1.1",
          status: "이행" | "문서화" | "수립" | "모니터링" | "개선",
          evidence: "정보보호 정책서 v3.2.pdf",
          responsiblePerson: "보안팀장",
          reviewCycle: "연 1회",
          lastReviewDate: "2025-12-01",
          findings: [
            { title, severity, ismsControl }
          ],
        }
      ]
    }
  ],
  summary: "12개 영역, 48개 통제항목 분석 완료. 전체 이행율: 78%"
}
```

## 로직 흐름

### 1. 문서 생성 (기존 유지, 데이터만 확장)
```
POST /api/documents { documentType: "OP_STATEMENT", reportId }
  → report에서 findings 추출
  → 48개 통제항목 템플릿 생성
  → findings를 각 통제항목에 매핑
  → 운영 상태 자동 판정 (준수/개선필요)
  → DB 저장
```

### 2. 문서 상세 조회 (신규)
```
GET /api/documents/[id]
  → 문서 + 연관 report 정보 포함 반환
  → content의 domains[]을 계층적으로 렌더링
```

### 3. 운영 항목 상태 업데이트 (신규)
```
PATCH /api/documents/[id] { controlId, status, evidence, responsiblePerson }
  → 특정 통제항목의 상태/증적 업데이트
  → 상위 도메인의 implementationRate 재계산
  → version 증가
```

## 보안 리스크
- 문서 접근 권한: 본인 소유 문서만 조회/수정 가능 (기존 PATCH 로직 유지)
- 통제항목 상태 변경은 로그 기록 (향후 SystemLog 연동 고려)
- Premium 플랜 전환 체크 유지
