# 🏛️ ISMS-P 통합 관리 플랫폼 - 시스템 설계 청사진

## 📋 프로젝트 개요

**프로젝트명:** ISMS-P 통합 관리 시스템  
**목표:** ISO/IEC 27001 및 KISA ISMS-P 인증 기준에 부합하는 운영명세서 자동화 및 Gap 분석 엔진을 통한 정보보호관리체계 구축 지원 플랫폼  
**버전:** v1.0.0  
**설계일:** 2026-05-16

---

## 🗺️ 전체 구조도

```mermaid
graph TB
    subgraph Frontend["Frontend (Next.js + React)"]
        AdminDash[Admin Dashboard]
        OperatorPortal[Operator Portal]
        ReviewerConsole[Reviewer Console]
        ReportViewer[Report Viewer]
    end
    
    subgraph Backend["Backend API Layer"]
        AuthSvc[Auth Service]
        GapEngine[Gap Analysis Engine]
        FileMgr[File Manager]
        ReviewerSvc[Reviewer Service]
        PolicySvc[Policy Service]
    end
    
    subgraph Database["Database (PostgreSQL)"]
        Users[(Users)]
        Statements[operation_statements]
        Evidences[operation_evidences]
        GapReports[gap_analysis_reports]
        Actions[action_plans]
    end
    
    Frontend --> Backend
    Backend --> Database
```

---

## 📚 설계 문서 목록

| 문서 | 파일명 | 내용 | 페이지 |
|------|--------|------|--------|
| **기획서** | PLAN.md | 전체 프로젝트 기획 및 요구사항 정의 | 1 |
| **API 명세서** | api-endpoints.md | 전체 API 엔드포인트 및 역할별 접근 제어 | 2 |
| **엔진 로직** | engine-logic.md | Gap Analysis 엔진 Step 1~4 상세 알고리즘 | 3 |
| **UI/UX 설계** | ui-ux-wireframes.md | 화면 와이어프레임 및 디자인 가이드라인 | 4 |

---

## 🎯 핵심 기능 요약

### 사용자 역할 (Role Matrix)

| 역할 | 권한 | 주요 기능 |
|------|------|----------|
| **관리자 (Admin)** | 전체 시스템 관리 | 기준 데이터 업로드, 보고서 생성/다운로드, 대시보드 |
| **운영자 (Operator)** | 범위별 운영명세서 작성 | 운영명세서 등록, 증적자료 업로드, Gap 분석 실행 |
| **검토자 (Reviewer)** | Gap 결과 검토 승인 | Gap 분석 결과 검토, 승인 기록 남기기 |

### 핵심 모듈

1. **Module A: 운영명세서 관리**
   - Scope 설정 및 통제 항목 기반 템플릿 생성
   - 동적 폼 입력 및 증적자료 업로드
   
2. **Module B: 흐름/자산 분석**
   - 정보서비스 흐름도 (Mermaid) 생성
   - 개인정보 처리 흐름도 구조화
   - 자산 목록 관리

3. **Module C: Gap Analysis 엔진**
   - Step 1: 현황 및 흐름 분석
   - Step 2: 인증 기준 대비 진단 (Compliant/Partial/Non-Compliant/N/A)
   - Step 3: 위험 평가 (Risk = Likelihood × Impact)
   - Step 4: 개선 계획 수립 (Action Plan)

4. **Module D: 정책/위험 관리**
   - 보안 정책 수립 가이드라인
   - 위험 개선 계획 및 실행 로드맵

---

## 🗄️ 데이터베이스 스키마

### 주요 테이블 구조

```sql
-- Users 테이블
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100),
    role VARCHAR(20) CHECK (role IN ('ADMIN', 'OPERATOR', 'REVIEWER')),
    department VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- operation_statements 테이블
CREATE TABLE operation_statements (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    year INT NOT NULL,
    control_area VARCHAR(50) NOT NULL,          -- '관리체계', '보호대책', '개인정보처리'
    control_item VARCHAR(100) NOT NULL,          -- 예: 'A.5.1', 'A.6.1'
    statement_item VARCHAR(100),                 -- 상세 항목 (예: 'A.5.1.1')
    status VARCHAR(3) DEFAULT 'Y' CHECK (status IN ('Y', 'N', 'NA')),
    content TEXT,                                -- 운영 내용
    flowchart_diagram TEXT,                      -- Mermaid 코드
    evidence_file_count INT DEFAULT 0,           -- 증적자료 개수
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- operation_evidences 테이블
CREATE TABLE operation_evidences (
    id UUID PRIMARY KEY,
    statement_id UUID REFERENCES operation_statements(id),
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_type VARCHAR(50),                       -- 'PDF', 'JPG', 'PNG'
    uploaded_at TIMESTAMP DEFAULT NOW(),
    verified BOOLEAN DEFAULT FALSE,
    verification_note TEXT
);

-- gap_analysis_reports 테이블
CREATE TABLE gap_analysis_reports (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    year INT NOT NULL,
    title VARCHAR(255),
    scope TEXT,
    
    -- Step 1 결과
    info_flow_diagram TEXT,                      -- Mermaid 코드
    data_flow_diagram TEXT,
    asset_inventory JSONB,                       -- 자산 목록 JSON
    
    -- Step 2 결과
    compliance_matrix JSONB,                     -- 진단표 JSON
    
    -- Step 3 결과
    total_gap_count INT,
    critical_gaps INT,
    high_gaps INT,
    medium_gaps INT,
    low_gaps INT,
    overall_risk_score NUMERIC(5,2),
    max_risk_item JSONB,                         -- 최대 위험 항목 JSON
    
    -- Step 4 결과
    total_action_items INT,
    pending_actions INT,
    completed_actions INT,
    
    status VARCHAR(20) DEFAULT 'DRAFT',          -- 'DRAFT', 'REVIEWING', 'APPROVED', 'PUBLISHED'
    approval_date TIMESTAMP,
    approved_by UUID REFERENCES users(id),
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- action_plans 테이블
CREATE TABLE action_plans (
    id UUID PRIMARY KEY,
    gap_report_id UUID REFERENCES gap_analysis_reports(id),
    control_item VARCHAR(100) NOT NULL,
    category VARCHAR(50),                        -- '정책', '기술', '프로세스'
    type VARCHAR(50),                            -- '정책개정', '보안장치설치' 등
    title TEXT NOT NULL,
    description TEXT,
    
    assigned_to UUID REFERENCES users(id),       -- 담당자
    due_date DATE,                               -- 마감기한
    
    risk_category VARCHAR(20) CHECK (risk_category IN ('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')),
    priority INT DEFAULT 1,                      -- 1:최우선, 2:중요, 3:보통
    
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED')),
    
    evidence_required TEXT[],                    -- 필요 증적 목록
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## 🔌 핵심 API 엔드포인트

### Gap Analysis 엔진

| Method | Endpoint | 역할 | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/gap-analysis/diagnose` | Gap 분석 실행 | Step 1~4 전체 프로세스 실행 |
| GET | `/api/v1/gap-analysis/reports/:id` | 보고서 조회 | 완료된 Gap分析报告 반환 |

### 운영명세서 관리

| Method | Endpoint | 역할 | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/user/statements` | 운영명세서 등록 | 새로운 Statement 생성 |
| GET | `/api/v1/user/statements?year=:year&status=:status` | 목록 조회 | 연도별/상태별 필터링 |
| GET | `/api/v1/user/statements/:id` | 단일 조회 | 상세 정보 및 증적자료 반환 |
| PUT | `/api/v1/user/statements/:id` | 수정 | 운영 내용, 증적자료 업데이트 |
| DELETE | `/api/v1/user/statements/:id` | 삭제 | Statement 제거 |

### 증적자료 관리

| Method | Endpoint | 역할 | Description |
|--------|----------|------|-------------|
| POST | `/api/v1/user/reports/:reportId/files` | 업로드 | 파일 업로드 및 저장 |
| GET | `/api/v1/user/reports/:reportId/files` | 목록 조회 | 증적자료 목록 반환 |
| DELETE | `/api/v1/user/reports/:reportId/files/:fileId` | 삭제 | 증적자료 제거 |

### Gap Analysis 결과 검토 (Reviewer)

| Method | Endpoint | 역할 | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/reviewer/reports/:gapReportId/review` | 검토 화면 | Gap 항목별 검토 정보 반환 |
| PUT | `/api/v1/reviewer/reports/:reportId/approve` | 승인 | 보고서 승인 및 기록 남기기 |

### 보고서 다운로드

| Method | Endpoint | 역할 | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/admin/reports/:id/gap-analysis-pdf` | PDF 다운로드 | Gap 분석 결과 PDF |
| GET | `/api/v1/user/reports/:id/operation-spec-pdf` | 운영명세서 PDF | 운영명세서 전체 PDF |
| GET | `/api/v1/admin/reports/:id/gap-analysis-json` | JSON 다운로드 | Gap Analysis 원본 데이터 |

### 대시보드

| Method | Endpoint | 역할 | Description |
|--------|----------|------|-------------|
| GET | `/api/v1/admin/dashboard` | 관리자 대시보드 | KPI, 위험 분포도, 최근 활동 |
| GET | `/api/v1/user/dashboard/:userId` | 운영자 대시보드 | 진행 상황, 마감기한 |

---

## ⚙️ Gap Analysis 엔진 알고리즘 상세

### Step 1: 현황 및 흐름 분석

```typescript
async function executeStep1(userId: string): Promise<Step1Result> {
    // 1. 운영명세서 조회 (사용자의 연도별 데이터)
    const statements = await findStatementsByUserAndYear(userId, year);
    
    // 2. 증적자료 수집
    const evidences = await collectEvidences(statements);
    
    // 3. 정보서비스 흐름도 생성
    const infoFlowDiagram = generateInfoServiceFlow(statements, evidences);
    
    // 4. 개인정보 처리 흐름도 생성
    const dataFlowDiagram = generateDataFlow(statements, evidences);
    
    // 5. 자산 목록 추출
    const assets = extractAssetInventory(statements, evidences);
    
    return {
        infoFlowDiagram,
        dataFlowDiagram,
        assetInventory: JSON.stringify(assets)
    };
}
```

### Step 2: 인증 기준 대비 진단

```typescript
async function executeStep2(userId: string): Promise<Step2Result> {
    // 1. 운영명세서 상태 집계
    const statusCounts = await aggregateStatementStatus(userId, year);
    
    // 2. 증적자료 수 기반 점수 산정
    const evidenceScores = calculateEvidenceScores(statements, evidences);
    
    // 3. ControlItem 기준과 Statement 비교
    const complianceMatrix = [];
    for (const item of controlItems) {
        const statement = statements.find(s => s.control_item === item.id);
        const assessment = determineAssessment(statement, evidenceScores[item.id]);
        
        complianceMatrix.push({
            itemId: item.id,
            requirement: item.requirement,
            currentStatus: statement?.status || 'N/A',
            assessment: assessment,  // Compliant/Partial/Non-Compliant/N/A
            notes: generateNotes(statement, evidenceScores[item.id])
        });
    }
    
    return { complianceMatrix };
}
```

### Step 3: 위험 평가

```typescript
async function executeStep3(userId: string): Promise<Step3Result> {
    // 1. Non-Compliant 항목 식별
    const gaps = complianceMatrix
        .filter(c => c.assessment === 'Non-Compliant')
        .map((item, index) => ({
            ...item,
            gapId: `G-${String(index + 1).padStart(3, '0')}`,
            evidenceCount: item.evidenceCount || 0
        }));
    
    // 2. Likelihood × Impact 계산
    const riskAssessments = gaps.map(gap => {
        const likelihood = calculateLikelihood(gap);  // 상/중/하
        const impact = calculateImpact(gap);          // 큰 영향/중간 영향/작은 영향
        
        const riskScore = scoreFromLikelihood(likelihood) * scoreFromImpact(impact);
        
        return {
            ...gap,
            likelihood: likelihood,
            impact: impact,
            riskScore: riskScore,
            category: getCategoryFromRiskScore(riskScore),  // CRITICAL/HIGH/MEDIUM/LOW
            mitigation: getMitigationCategory(gap)
        };
    });
    
    // 3. 위험 집계 및 최대 위험 항목 식별
    const summary = aggregateRiskStats(riskAssessments);
    
    return { assessments, summary };
}
```

### Step 4: 개선 계획 수립

```typescript
async function executeStep4(userId: string): Promise<Step4Result> {
    // 1. 위험 평가 결과 기반 조치 생성
    const actionItems = [];
    for (const risk of riskAssessments) {
        const department = getResponsibleDepartment(risk.category);
        const dueDate = calculateDueDate(risk.category, today);
        
        actionItems.push({
            id: generateActionId(),
            controlItem: risk.itemId,
            category: risk.mitigation,
            type: mapMitigationToType(risk.mitigation),
            
            title: `${risk.controlItem} ${risk.mitigation}`,
            description: generateDetailedDescription(risk),
            
            assignedTo: department,
            dueDate: dueDate,
            priority: getPriorityFromCategory(risk.category),
            
            evidenceRequired: getEvidenceRequirements(risk)
        });
    }
    
    // 2. 요약 정보 생성
    const summary = {
        totalActions: actionItems.length,
        pendingCount: countPending(actionItems),
        completedCount: countCompleted(actionItems)
    };
    
    return { actionItems, summary };
}
```

---

## 📊 보고서 생성 로직

### PDF 구조 (Gap Analysis Report)

```
Page 1: 표지
├─ 보고서 제목: ISMS-P Gap Analysis Report
├─ 연도 및 범위 정보
├─ 생성자 및 생성일

Page 2-3: 관리자 요약
├─ 실행 개요 (10 줄 이내 요약)
├─ 핵심 지표 (준수율, 총 Gap 수, 최대 위험 항목)

Page 4-6: Step 1 - 현황 및 흐름 분석
├─ 정보서비스 흐름도 (Mermaid → SVG 변환)
├─ 개인정보 처리 흐름도 (Mermaid → SVG 변환)
├─ 자산 목록 (테이블 형식)

Page 7-9: Step 2 - 진단 결과
├─ Compliance Matrix (테이블)
├─ 준수율 통계 (Compliant/Partial/Non-Compliant/N/A 수량)

Page 10-12: Step 3 - 위험 평가
├─ 위험 분포도 차트 (CRITICAL/HIGH/MEDIUM/LOW)
├─ 최우선 위험 항목 상세
├─ 잔여 위험 점수 및 중요도

Page 13-15: Step 4 - 개선 계획
├─ Action Plan 테이블 (ID, 항목, 조치방안, 담당자, 기한)
├─ 우선순위 요약
├─ 증적자료 목록

Appendix: 증적자료 상세
├─ 파일명, 업로드일, 크기, URL
```

---

## 🎨 UI/UX 설계 가이드라인

### 색상 체계

| 용도 | 색상 코드 | 설명 |
|------|-----------|------|
| Primary | `#2563EB` | 버튼, 링크 (파란색) |
| Success | `#10B981` | Compliant, 완료 (초록) |
| Warning | `#F59E0B` | Partial, 경고 (노랑) |
| Danger | `#EF4444` | Non-Compliant, 위험 (빨강) |

### 역할별 화면 접근 제어

| 기능 | Admin | Operator | Reviewer |
|------|-------|----------|----------|
| Gap Analysis 결과 생성 | ✅ | ✅ | ❌ |
| 운영명세서 등록/수정 | ✅ | ✅ | ❌ |
| 증적자료 업로드 | ✅ | ✅ | ❌ |
| Gap 분석 실행 | ✅ | ✅ | ❌ |
| 보고서 검토 (Approve/Reject) | ✅ | ❌ | ✅ |
| PDF 다운로드 (자신의 보고서) | ✅ | ✅ | ✅ |

---

## 🔐 보안 및 인증

### Authentication Flow

```typescript
// 1. 로그인 (JWT 기반)
POST /api/v1/auth/login
{
    "email": "user@example.com",
    "password": "********"
}
// Response: { accessToken, refreshToken, role }

// 2. 토큰 검증 (Middleware)
function authenticateToken(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded;
    
    // 역할별 권한 체크
    if (!hasPermission(req.user.role, req.path)) {
        return res.status(403).json({ error: '권한 없음' });
    }
    
    next();
}

// 3. 역할별 API 보호
function roleMiddleware(requiredRoles: string[]) {
    return (req, res, next) => {
        const userRole = req.user.role;
        if (!requiredRoles.includes(userRole)) {
            return res.status(403).json({ error: '권한 없음' });
        }
        next();
    };
}
```

### File Upload Security

- **파일 형식 제한:** PDF, JPG, PNG 만 허용
- **최대 파일 크기:** 운영자 10MB, 관리자 20MB
- **업로드 개수 제한:** 운영자 최대 5개/file, 관리자 최대 10개/file
- **Malware 검사:** 업로드 시 바이러스 검사를 수행

---

## 📈 성능 및 확장성

### 캐싱 전략

```typescript
// Redis 기반 캐시
const cacheKey = `gap-analysis:year:${year}`;
const cachedResult = await redis.get(cacheKey);

if (cachedResult) {
    return JSON.parse(cachedResult);  // 캐시 히트
}

// 분석 실행 후 캐시에 저장
await redis.setex(cacheKey, 300, JSON.stringify(result));
```

### 데이터베이스 인덱싱

```sql
-- 자주 쿼리는되는 필드에 인덱스 생성
CREATE INDEX idx_statements_user_id_year ON operation_statements(user_id, year);
CREATE INDEX idx_statements_control_area_item ON operation_statements(control_area, control_item);
CREATE INDEX idx_evidences_statement_id ON operation_evidences(statement_id);
CREATE INDEX idx_reports_user_year ON gap_analysis_reports(user_id, year);
```

---

## 🚀 배포 및 모니터링

### 환경 변수

```bash
# .env 파일
DATABASE_URL=postgresql://user:password@localhost:5432/ismsp_platform
JWT_SECRET_KEY=your-secure-jwt-secret-key
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
STORAGE_PATH=./uploads/evidences
```

### 모니터링 지표

- **API 응답 시간:** 평균 < 500ms (GET), < 2s (POST)
- **데이터베이스 쿼리 수:** Gap Analysis 실행 시 < 50 개
- **파일 업로드 성공률:** > 99%
- **동시 사용자 처리:** 최대 100 명

---

## 📋 개발 체크리스트

### Phase 1: Backend Implementation (완료)
- [x] 데이터베이스 스키마 설계
- [x] Gap Analysis 엔진 알고리즘 구현
- [x] API 엔드포인트 정의

### Phase 2: Frontend Development (다음 단계)
- [ ] Admin Dashboard 구현
- [ ] Operator Portal 구현
- [ ] Reviewer Console 구현
- [ ] Responsive UI 최적화

### Phase 3: Integration & Testing
- [ ] API 연동 테스트
- [ ] End-to-end Gap Analysis 테스트
- [ ] 보안 취약점 점검

### Phase 4: Deployment
- [ ] Production 환경 배포
- [ ] 모니터링 시스템 설정
- [ ] 문서화 완료

---

## 📞 연락처 및 지원

**개발 부서:** 정보보호관리팀  
**프로젝트 관리자:** 코서트 부장  
**이메일:** isms-platform@audit2microsaas.com  

---

*본 설계 문서는 ISMS-P 통합 관리 플랫폼 v1.0 구현을 위한 공식 청사진입니다.*
*최종 수정일: 2026-05-16 | 버전: v1.0.0*
