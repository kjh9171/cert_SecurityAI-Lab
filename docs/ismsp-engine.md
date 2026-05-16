# 🛡️ ISMS-P Gap Analysis Engine Implementation

## 📋 개요

이 레포지토리는 ISO/IEC 27001 및 KISA ISMS-P 인증 기준에 따른 **Gap Analysis 자동화 엔진**을 구현한 것입니다.  
4 단계의 분석 프로세스 (현황 분석 → 진단 → 위험 평가 → 개선 계획) 를 자동으로 수행하며, 최종 보고서를 생성합니다.

---

## 🏗️ 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                    ISMS-P Gap Analysis Engine                 │
├─────────────────────────────────────────────────────────────┤
│  Step 1: 현황 분석 (Status)    →  Step 2: 진단 (Gap Detection)│
│         ↓                                                    │
│  Step 3: 위험 평가 (Risk Score) →  Step 4: 개선 계획 (Action)│
└─────────────────────────────────────────────────────────────┘
```

---

## 📁 파일 구조

```
src/lib/ismsp/
├── types.ts              # TypeScript 인터페이스 정의
├── engine.ts             # Gap Analysis 메인 로직 (Step 1~4)
├── risk-assessment.ts    # 위험 평가 알고리즘
└── report-generator.ts   # PDF 보고서 생성기
```

---

## 🚀 주요 기능

### Step 1: 현황 및 흐름 분석
- **정보서비스 흐름도**: Mermaid/DOT 형식 출력
- **개인정보 처리 흐름도**: 데이터 흐름 시각화
- **자산 목록 추출**: 운영명세서 기반 자산 인벤토리 생성

### Step 2: 인증 기준 대비 진단
- **Compliance Matrix**: 각 통제 항목별 준수 상태 평가
- **Status Classification**: Compliant, Partial, Non-Compliant, N/A 분류
- **Evidence Scoring**: 증적자료 수 기반 점수화

### Step 3: 위험 평가 및 분석
- **Risk Score Calculation**: $Risk = Likelihood \times Impact$
- **Category Classification**: CRITICAL, HIGH, MEDIUM, LOW 분류
- **Gap Aggregation**: 총 Gap 수 및 위험 분포 집계

### Step 4: 개선 계획 수립
- **Action Item 생성**: 담당자, 기한, 조치 방안 자동 매핑
- **Priority Assignment**: 위험 카테고리별 우선순위 부여
- **Evidence Requirement**: 증적자료 필요 항목 식별

---

## 📝 사용 방법

### Gap Analysis 실행

```typescript
import { executeStep1, executeStep2, executeStep3, executeStep4 } from '@/lib/ismsp/engine';

// Step 1: 현황 분석
const step1Result = executeStep1(statements, evidences);

// Step 2: 진단
const step2Result = executeStep2(statements, controlItems, evidenceScores);

// Step 3: 위험 평가
const step3Result = executeStep3(step2Result.complianceMatrix, evidenceCounts);

// Step 4: 개선 계획
const step4Result = executeStep4(step3Result.assessments);
```

### API 엔드포인트

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/gap-analysis/diagnose` | Gap Analysis 전체 실행 (Step 1~4) |
| GET | `/api/v1/gap-analysis/reports/:id` | 보고서 조회 |
| POST | `/api/v1/gap-analysis/reports/:id/pdf` | PDF 보고서 생성 및 다운로드 |

---

## 🔧 설정 가이드

### 환경 변수

```bash
# .env 파일
DATABASE_URL="postgresql://user:password@localhost:5432/ismsp_db"
NEXTAUTH_SECRET="your-secret-key"
```

### 의존성 설치

```bash
npm install @prisma/client @react-pdf/renderer
npx prisma generate
```

---

## 📊 데이터 모델

### 주요 테이블

| 테이블 | 설명 |
|--------|------|
| `OperationStatement` | 운영명세서 (통제 항목별 현황) |
| `OperationEvidence` | 증적자료 (파일, 링크 등) |
| `GapAnalysisReport` | Gap Analysis 결과 (Step 1~4 통합) |
| `ActionPlan` | 개선 계획 (Action Item 관리) |

### 관계성

```
OperationStatement ──┬──→ OperationEvidence (증적자료)
                      │
                      └──→ GapAnalysisReport (분석 결과)
                            │
                            └──→ ActionPlan (개선 계획)
```

---

## 🎯 주요 알고리즘

### 위험 점수 계산

```typescript
// Likelihood: 상=3, 중=2, 하=1
// Impact: 큰 영향=4, 중간 영향=3, 작은 영향=2
// Risk = Likelihood × Impact
```

### 카테고리 분류

| 점수 범위 | 카테고리 | 우선순위 |
|----------|----------|----------|
| 12-15 | CRITICAL | 최우선 |
| 7-11 | HIGH | 중요 |
| 4-6 | MEDIUM | 보통 |
| 1-3 | LOW | 일반 |

---

## 📄 출력 형식

### 최종 보고서 구조

```json
{
  "step1": {
    "info_flow_diagram": "...",
    "data_flow_diagram": "...",
    "asset_inventory": [...]
  },
  "step2": {
    "compliance_matrix": [...],
    "summary": {...}
  },
  "step3": {
    "assessments": [...],
    "summary": {...}
  },
  "step4": {
    "actionItems": [...],
    "summary": {...}
  }
}
```

---

## 🔒 보안 고려사항

- [x] 사용자 권한 검증 (Admin, Operator, Reviewer)
- [x] 증적자료 암호화 저장
- [x] APIRateLimit 적용
- [ ] 감사 로그 기록 (TODO)

---

## 📚 참조 문서

- [ISO/IEC 27001:2022](https://www.iso.org/standard/78936.html)
- [KISA ISMS-P 가이드라인](https://www.kisa.or.kr/)
- 정보보호관리체계 인증 기준 (A.5 ~ C.14)

---

## 📞 지원

개발부장 코서트(Kocert) 팀  
기술 문의: kocert@ismsp.dev
