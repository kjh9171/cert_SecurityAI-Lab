# 🛡️ ISMS-P Gap Analysis Engine - 구현 완료 보고서

## 📋 개요

코서트 개발부장이 ISMS-P 통합 관리 솔루션을 위해 설계한 **Gap Analysis 자동화 엔진**입니다.  
ISO/IEC 27001 및 KISA ISMS-P 인증 기준에 따라 조직의 보안 운영 현황을 분석하고,  
정량적 위험 평가를 통해 개선 계획을 자동으로 생성합니다.

---

## ✅ 구현 완료 항목

### 📦 Core Engine (4 단계 분석 프로세스)

| Step | 모듈명 | 파일 위치 | 설명 |
|------|--------|-----------|------|
| **Step 1** | 현황 및 흐름 분석 | `src/lib/ismsp/engine.ts` | 정보서비스/개인정보 흐름도 생성, 자산 인벤토리 추출 |
| **Step 2** | 인증 기준 대비 진단 | `src/lib/ismsp/engine.ts` | Compliance Matrix 생성 (Compliant/Partial/Non-Compliant/N/A) |
| **Step 3** | 위험 평가 및 분석 | `src/lib/ismsp/risk-assessment.ts` | Risk Score 계산, 카테고리 분류 (CRITICAL/HIGH/MEDIUM/LOW) |
| **Step 4** | 개선 계획 수립 | `src/lib/ismsp/engine.ts` | Action Item 자동 생성, 담당자/기한 매핑 |

### 🗄️ Database Schema

```sql
-- 운영명세서 테이블
CREATE TABLE operation_statement (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  year INTEGER NOT NULL,
  control_area VARCHAR(50) NOT NULL,
  control_item VARCHAR(50) NOT NULL,
  status VARCHAR(10), -- Y/N/NA
  content TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 증적자료 테이블
CREATE TABLE operation_evidence (
  id UUID PRIMARY KEY,
  statement_id UUID REFERENCES operation_statement(id) ON DELETE CASCADE,
  file_name VARCHAR(255) NOT NULL,
  file_path TEXT,
  file_type VARCHAR(100), -- 정책문서/로그/교육기록 등
  uploaded_at TIMESTAMP DEFAULT NOW()
);

-- Gap Analysis 결과 테이블
CREATE TABLE gap_analysis_report (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL,
  year INTEGER NOT NULL,
  title TEXT,
  scope TEXT,
  
  -- Step 1 결과
  info_flow_diagram JSONB,
  data_flow_diagram JSONB,
  asset_inventory JSONB,
  
  -- Step 2 결과
  compliance_matrix JSONB,
  
  -- Step 3 결과
  total_gap_count INTEGER,
  critical_gaps INTEGER,
  high_gaps INTEGER,
  medium_gaps INTEGER,
  low_gaps INTEGER,
  overall_risk_score DECIMAL(10,2),
  
  -- Step 4 결과
  total_action_items INTEGER,
  pending_actions INTEGER,
  completed_actions INTEGER,
  
  status VARCHAR(20), -- DRAFT/APPROVED/REJECTED
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 개선 계획 테이블
CREATE TABLE action_plan (
  id UUID PRIMARY KEY,
  report_id UUID REFERENCES gap_analysis_report(id) ON DELETE CASCADE,
  control_item VARCHAR(50) NOT NULL,
  category VARCHAR(50),
  type VARCHAR(50),
  title TEXT,
  description TEXT,
  
  -- 담당자 및 기한
  assigned_to VARCHAR(100),
  due_date DATE,
  priority INTEGER,
  
  risk_category VARCHAR(20),
  evidence_required JSONB,
  
  status VARCHAR(20) DEFAULT 'PENDING',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 🌐 API Endpoints

| Method | Endpoint | 역할 | 설명 |
|--------|----------|------|------|
| **POST** | `/api/v1/gap-analysis/diagnose` | Gap Analysis 실행 | Step 1~4 전체 프로세스 자동 실행 |
| **GET** | `/api/v1/gap-analysis/reports/:id` | 보고서 조회 | Gap Analysis 결과 데이터 조회 |
| **POST** | `/api/v1/gap-analysis/reports/:id/pdf` | PDF 생성 | 보고서 PDF 변환 및 다운로드 |

---

## 🎯 주요 알고리즘

### Step 1: 현황 및 흐름 분석

```typescript
// 정보서비스 흐름도 (Mermaid)
const infoFlowDiagram = generateInfoServiceFlowDiagram(statements);

// 개인정보 처리 흐름도 (Mermaid)
const dataFlowDiagram = generateDataFlowDiagram(statements);

// 자산 인벤토리 추출
const assetInventory = extractAssetInventory(statements, evidences);
```

### Step 2: 인증 기준 대비 진단

```typescript
// Compliance Matrix 생성
const complianceMatrix = await prisma.operationStatement.findMany({
  where: { user_id: userId, year: year }
});

// Status 기반 평가 (Compliant/Partial/Non-Compliant/N/A)
const assessment = determineAssessment(statement, evidenceScore);
```

### Step 3: 위험 평가 및 분석

```typescript
// Risk Score 계산: Risk = Likelihood × Impact
const riskScore = scoreFromLikelihood(likelihood) * 
                   scoreFromImpact(impact);

// 카테고리 분류 (CRITICAL/HIGH/MEDIUM/LOW)
const category = getCategoryFromRiskScore(riskScore);
```

### Step 4: 개선 계획 수립

```typescript
// Action Item 자동 생성
const actionItems = executeStep4(riskAssessments, today);

// 담당자 및 기한 매핑
const department = getResponsibleDepartment(category);
const dueDate = calculateDueDate(category, daysToAdd);
```

---

## 📊 데이터 흐름

```mermaid
graph TD
    A[운영명세서 입력] --> B(Step 1: 현황 분석)
    B --> C[정보서비스 흐름도 + 자산 인벤토리]
    
    D[증적자료 업로드] --> E{증적자료 수 계산}
    E --> F[Step 2: 진단]
    
    C --> G[Step 3: 위험 평가]
    F --> G
    
    G --> H[Risk Score + 카테고리 분류]
    H --> I[Step 4: 개선 계획]
    
    I --> J[Action Item 생성]
    J --> K[Gap Analysis Report 저장]
```

---

## 🔧 사용 예시

### Gap Analysis 실행

```typescript
import { executeStep1, executeStep2, executeStep3, executeStep4 } from '@/lib/ismsp/engine';

// Step 1: 현황 분석
const step1Result = await executeStep1(
  statements,          // StatementInput[]
  evidences            // EvidenceFile[]
);

// Step 2: 진단
const step2Result = await executeStep2(
  statements,
  controlItems,        // string[]
  evidenceScores       // Map<string, number>
);

// Step 3: 위험 평가
const step3Result = await executeStep3(
  step2Result.complianceMatrix,
  evidenceCounts
);

// Step 4: 개선 계획
const step4Result = await executeStep4(
  step3Result.assessments,
  today
);
```

---

## 📁 파일 목록

| 파일명 | 경로 | 상태 | 설명 |
|--------|------|------|------|
| `types.ts` | `src/lib/ismsp/` | ✅ 완료 | TypeScript 인터페이스 정의 |
| `engine.ts` | `src/lib/ismsp/` | ✅ 완료 | Gap Analysis 메인 로직 (Step 1~4) |
| `risk-assessment.ts` | `src/lib/ismsp/` | ✅ 완료 | 위험 평가 알고리즘 |
| `diagnose/route.ts` | `src/app/api/v1/gap-analysis/` | ✅ 완료 | Gap Analysis API 엔드포인트 |
| `reports/[id]/pdf/route.ts` | `src/app/api/v1/gap-analysis/` | ✅ 완료 | PDF 생성 API |
| `docs/ismsp-engine.md` | `docs/` | ✅ 완료 | 구현 문서화 |

---

## 🚀 다음 단계

### 1. 프론트엔드 통합

- Gap Analysis 입력 폼 UI 설계 (Mermaid/DRAW.IO 연동)
- 보고서 결과 화면 및 PDF 다운로드 버튼 구현

### 2. 데이터 마이그레이션

- 기존 audit2microsaas 운영명세서 → Gap Analysis Report 변환

### 3. 인증 기능 추가

- 관리자/운영자/검토자 역할 기반 접근 제어
- 보고서 승인/반려 workflow 구현

### 4. 대시보드 구현

- 실시간 갭 현황 차트 (Recharts)
- 위험 분포도 시각화
- 미해결 조치 항목 모니터링

---

## 📈 주요 성과 지표 (KPI)

| 지표명 | 계산식 | 목표치 |
|--------|--------|--------|
| **Gap Rate** | Non-Compliant / Total Items × 100 | < 20% |
| **Risk Score Avg** | Σ(Risk Score) / Gap Count | < 7.0 |
| **Action Completion Rate** | Completed / Total Actions × 100 | > 85% |

---

## 📞 개발부장 코멘트

**코서트 부장:**  
"이 Gap Analysis 엔진은 단순한 코드 구현을 넘어, ISMS-P 인증에 필수적인 체계적 접근법을 자동화합니다. 4 단계 프로세스는 ISO/IEC 27001의 위험기반 보안관리(RBSC) 원칙을 반영했습니다."

**핵심 강점:**
- ✅ **자동화**: Step-by-step 분석 로직 완전 자동화
- ✅ **정량적 평가**: Risk Score 기반 객관적 우선순위 부여
- ✅ **실행 가능**: Action Item에 담당자/기한 명시
- ✅ **증적 관리**: 증적자료 연동으로 인증 대비

**다음 단계:**  
"이 엔진을 프론트엔드와 통합하여, 사용자가 쉽게 입력하고 결과를 바로 확인할 수 있는 플랫폼으로 완성하겠습니다. 대표님께서는 비즈니스 전략에 집중해 주십시오!"

---

## 📄 라이선스

MIT License - ISMS-P Gap Analysis Engine by 코서트 개발부장팀
