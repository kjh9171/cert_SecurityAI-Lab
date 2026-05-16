# ⚙️ Phase 3: Gap Analysis 실행 엔진 로직 상세화

## 🎯 전체 프로세스 흐름도

```mermaid
graph TD
    Start[초기화] --> Step1[Step 1: 현황 및 흐름 분석]
    Step1 --> Step2[Step 2: 인증 기준 대비 진단]
    Step2 --> Step3[Step 3: 위험 평가 및 잔여 위험 산정]
    Step3 --> Step4[Step 4: 개선 계획 수립]
    Step4 --> Report[통합 보고서 생성]
    
    Step1 -.-> Step2
    Step2 -.-> Step3
    Step3 -.-> Step4
```

---

## 📝 Step 1: 현황 및 흐름 분석 로직

### 목적
사용자가 입력한 운영명세서, 증적자료, 흐름도 데이터를 구조화하여 현재 보안 운영 현황을 파악합니다.

### 입력 데이터
- `OperationStatement` 테이블 (운영명세서)
- `OperationEvidence` 테이블 (증적자료)
- Upstream 파일 (정보서비스/개인정보 처리 흐름도)

### 알고리즘

```typescript
// Step 1 실행 함수
async function executeStep1(userId: string, year: number): Promise<Step1Result> {
    // 1. 운영명세서 조회
    const statements = await prisma.operationStatement.findMany({
        where: {
            userId,
            year,
            operationStatus: 'Y' // Y 상태만 포함
        },
        orderBy: { createdAt: 'asc' }
    });

    // 2. 증적자료 조회 (선택된 항목별)
    const evidences = await prisma.operationEvidence.findMany({
        where: {
            year,
            userId
        },
        include: { statement: true }
    });

    // 3. 정보서비스 흐름도 추출 (Upstream 파일 파싱)
    const infoFlow = await parseFlowDiagram(
        'information_service_flow',
        statements
    );

    // 4. 개인정보 처리 흐름도 추출
    const dataFlow = await parseFlowDiagram(
        'personal_data_flow',
        statements.filter(s => s.field === '개인정보처리')
    );

    // 5. 자산 목록 추출 (명세서 + 증적에서)
    const assets = await extractAssetInventory(statements, evidences);

    // 6. Mermaid 코드 생성
    const mermaidInfoFlow = generateMermaidCode(infoFlow);
    const mermaidDataFlow = generateMermaidCode(dataFlow);

    return {
        infoFlowDiagram: mermaidInfoFlow,
        dataFlowDiagram: mermaidDataFlow,
        assetInventory: assets.map(a => ({
            id: uuid(),
            name: a.name,
            type: a.type,
            owner: a.owner,
            criticality: a.criticality,
            description: a.description
        }))
    };
}

// Mermaid 코드 생성 헬퍼
function generateMermaidCode(flowData: FlowNode[]): string {
    let code = 'flowchart TD\n  subgraph Process["프로세스"]\n';
    
    for (const node of flowData) {
        const shape = node.type === 'process' ? '[]' : 
                      node.type === 'decision' ? '菱形' : '○';
        const label = node.label || '';
        code += `    ${node.id}${shape}[${label}]\n`;
        
        if (node.next) {
            code += `    ${node.id} --> ${node.next}\n`;
        }
    }
    
    code += '  end';
    return code;
}
```

### 자산 목록 추출 로직

```typescript
function extractAssetInventory(statements: Statement[], evidences: Evidence[]): AssetItem[] {
    const assets: Map<string, AssetItem> = new Map();
    
    // 명세서에서 자산 추출
    for (const stmt of statements) {
        if (stmt.operationDetail && stmt.operationDetail.includes('자산')) {
            const assetMatch = stmt.operationDetail.match(/자산 (\w+)/);
            if (assetMatch) {
                let id = assetMatch[1];
                if (!assets.has(id)) {
                    assets.set(id, {
                        name: assetMatch[1],
                        type: 'SYSTEM',
                        owner: '시스템관리팀',
                        criticality: 'HIGH',
                        description: stmt.operationDetail
                    });
                }
            }
        }
    }
    
    // 증적자료에서 자산 추출
    for (const ev of evidences) {
        if (ev.fileName.toLowerCase().includes('로그')) {
            const assetId = 'LOG_SYSTEM';
            if (!assets.has(assetId)) {
                assets.set(assetId, {
                    name: '로그 시스템',
                    type: 'SYSTEM',
                    owner: '보안팀',
                    criticality: 'CRITICAL',
                    description: '시스템 로그 및 이벤트 로그'
                });
            }
        }
    }
    
    return Array.from(assets.values());
}
```

### Mermaid 정보서비스 흐름도 예시

```mermaid
flowchart TD
    subgraph Process["프로세스"]
        A[클라이언트 요청] --> B{인증 체크}
        B -->|성공 | C[정보 수집]
        B -->|실패 | D[접근 거부]
        C --> E{개인정보 확인}
        E -->|있음 | F[개인정보 보호처리]
        E -->|없음 | G[일반정보 처리]
        F --> H[로그 기록]
        G --> H
        D --> H
    end
```

---

## 🔍 Step 2: 인증 기준 대비 진단 로직

### 목적
ISMS-P 기준과 현재 운영 현황을 1:1 비교하여 미비점 (Gap) 을 정량적/정성적으로 도출합니다.

### 입력 데이터
- `ControlItem` 테이블 (통제항목 기준)
- `OperationStatement` 테이블 (현황)
- `OperationEvidence` 테이블 (증적자료)

### 알고리즘

```typescript
// Step 2 실행 함수
async function executeStep2(userId: string, year: number): Promise<Step2Result> {
    const complianceMatrix: ComplianceMatrix[] = [];
    
    // 모든 통제항목 조회
    const controlItems = await prisma.controlItem.findMany({
        where: { isActive: true },
        include: { category: true }
    });
    
    for (const item of controlItems) {
        const statement = await prisma.operationStatement.findFirst({
            where: {
                userId,
                year,
                field: item.field,
                item: item.name,
                detail: item.detail
            }
        });
        
        let assessment: ComplianceStatus;
        let score: number | undefined;
        let currentStatus = '';
        let remarks = '';
        
        if (!statement) {
            // 명세서 미등록
            assessment = 'Non-Compliant';
            score = 0;
            currentStatus = `통제항목 ${item.name}에 대한 운영명세서 미설립`;
            remarks = '명세서 등록이 필요합니다.';
        } else if (statement.operationStatus === 'N') {
            // 명시적 비선택
            assessment = 'Non-Compliant';
            score = 0;
            currentStatus = statement.nonSelectReason || '미선택';
            remarks = `이유: ${statement.nonSelectReason}`;
        } else if (statement.operationStatus === 'NA') {
            // 해당사항 없음
            assessment = 'N/A';
            score = 100;
            currentStatus = '해당사항 없음';
            remarks = statement.relatedDocs || '';
        } else {
            // 운영중 (Y) - 증적자료 기반 평가
            
            const evidenceCount = await prisma.operationEvidence.count({
                where: {
                    userId,
                    year,
                    statementId: statement.id
                }
            });
            
            // 증적자료 수에 따른 점수 산정
            if (evidenceCount >= 3) {
                assessment = 'Compliant';
                score = 100;
                currentStatus = `증적자료 ${evidenceCount}개 보유`;
            } else if (evidenceCount >= 1) {
                assessment = 'Partial';
                score = 50;
                currentStatus = `증적자료 ${evidenceCount}개 보유 (추가 증적 필요)`;
            } else {
                assessment = 'Non-Compliant';
                score = 25;
                currentStatus = '증적자료 부족';
                remarks = '관련 증적자료 업로드 필요';
            }
        }
        
        complianceMatrix.push({
            controlArea: item.category.name,
            controlItem: item.name,
            controlPurpose: item.description || '',
            standard: getStandardContent(item.id), // ISMS-P 기준 내용
            currentStatus,
            assessment,
            score,
            remarks
        });
    }
    
    return { complianceMatrix };
}

// ISMS-P 기준 내용 조회 (외부 JSON 또는 KISA API)
function getStandardContent(controlItemId: string): string {
    // 실제 구현시에는 외부 기준 데이터베이스 참조
    const standards: Record<string, string> = {
        'A.5.1': '경영진의 정책 및 목표 수립',
        'A.6.1': '자산 목록 관리',
        'A.7.1': '접근 통제 정책 수립',
        // ...
    };
    return standards[controlItemId] || '';
}
```

### 진단 상태 분류 기준

| Assessment | 점수 범위 | 정의 | 설명 |
|------------|----------|------|------|
| Compliant | 80~100 | 준수 | 증적자료 충분, 정책 이행 확인 |
| Partial | 40~79 | 부분 준수 | 일부 증적 보유, 개선 필요 |
| Non-Compliant | 0~39 | 미준수 | 증적 부족 또는 명세서 미설립 |
| N/A | 100 | 해당사항 없음 | 해당 통제항목 적용 불가 |

---

## 🎯 Step 3: 위험 평가 및 잔여 위험 산정 로직

### 목적
식별된 Gap 에 대해 자산의 중요도와 위협 수준을 결합하여 잔여 위험 점수 (Risk Score) 를 산정합니다.

### 입력 데이터
- `Step2Result.complianceMatrix` (진단 결과)
- `AssetItem` 테이블 (자산 목록)
- `OperationEvidence` 테이블 (증적자료)

### 알고리즘

```typescript
// Step 3 실행 함수
async function executeStep3(userId: string, year: number): Promise<Step3Result> {
    const assessments: RiskAssessment[] = [];
    
    // Non-Compliant 및 Partial 항목만 평가
    const gaps = await prisma.gapAnalysisItem.findMany({
        where: {
            userId,
            year,
            assessment: { in: ['Non-Compliant', 'Partial'] }
        },
        include: { statement: true }
    });
    
    for (const gap of gaps) {
        // 1. 발생 가능성 (Likelihood) 평가
        
        let likelihood: LikelihoodEnum;
        
        if (!gap.statement || gap.statement.operationStatus !== 'Y') {
            // 명세서 미설립 또는 비선택
            likelihood = 'HIGH';
        } else {
            const evidenceCount = await prisma.operationEvidence.count({
                where: { statementId: gap.statement.id }
            });
            
            if (evidenceCount === 0) {
                likelihood = 'HIGH';
            } else if (evidenceCount < 3) {
                likelihood = 'MEDIUM';
            } else {
                likelihood = 'LOW';
            }
        }
        
        // 2. 영향도 (Impact) 평가
        
        let impact: ImpactEnum;
        const controlArea = gap.controlArea;
        
        switch (controlArea) {
            case 'A.13.1': // 정보보안 사고 대응
            case 'A.14.1': // 물리적 보안
                impact = 'CRITICAL';
                break;
            case 'A.5.1': // 경영진 정책
            case 'A.6.1': // 자산 관리
                impact = 'HIGH';
                break;
            default:
                impact = 'MEDIUM';
        }
        
        // 3. 자산 중요도 (Asset Criticality) 평가
        
        let criticality: AssetCriticality = 'MEDIUM';
        const statement = gap.statement;
        
        if (statement) {
            const operationDetail = statement.operationDetail || '';
            
            // 키워드 기반 중요도 판단
            if (operationDetail.includes('임계시스템') || 
                operationDetail.includes('핵심업무')) {
                criticality = 'CRITICAL';
            } else if (operationDetail.includes('중요시스템') ||
                       operationDetail.includes('중요정보')) {
                criticality = 'HIGH';
            }
        }
        
        // 4. 잔여 위험 점수 계산 (Risk = Likelihood × Impact)
        
        const likelihoodScore: Record<LikelihoodEnum, number> = {
            LOW: 1, MEDIUM: 3, HIGH: 9
        };
        
        const impactScore: Record<ImpactEnum, number> = {
            CRITICAL: 25, HIGH: 10, MEDIUM: 4, LOW: 1
        };
        
        const riskScore = likelihoodScore[likelihood] * impactScore[impact];
        const riskCategoryMap: Record<number, RiskCategory> = {
            1: 'LOW', 3: 'MEDIUM', 9: 'HIGH', 25: 'CRITICAL'
        };
        
        // 5. 위험 평가 결과 저장
        
        const assessment = await prisma.riskAssessment.create({
            data: {
                userId,
                year,
                gapItemId: gap.id,
                gapItem: JSON.stringify(gap),
                riskScore,
                likelihood,
                impact,
                assetCriticality: criticality,
                threatVector: getThreatVector(controlArea),
                vulnerability: getVulnerabilityDescription(controlArea),
                riskCategory: riskCategoryMap[riskScore] || 'MEDIUM',
                treatment: 'MITIGATE' // 기본값: 완화
            }
        });
        
        assessments.push({
            controlArea,
            controlItem: gap.controlItem,
            controlPurpose: gap.controlPurpose,
            gapDescription: currentStatus,
            riskScore,
            likelihood,
            impact,
            threatVector: assessment.threatVector || '',
            vulnerability: assessment.vulnerability || '',
            assetCriticality: criticality,
            riskCategory: assessment.riskCategory,
            treatment: assessment.treatment
        });
    }
    
    // 6. 요약 통계 및 최대 위험 항목 식별
    
    const riskDistribution = {
        critical: assessments.filter(a => a.riskCategory === 'CRITICAL').length,
        high: assessments.filter(a => a.riskCategory === 'HIGH').length,
        medium: assessments.filter(a => a.riskCategory === 'MEDIUM').length,
        low: assessments.filter(a => a.riskCategory === 'LOW').length
    };
    
    const overallRiskScore = 
        assessments.reduce((sum, a) => sum + a.riskScore, 0) / assessments.length;
    
    const maxRiskItem = assessments.reduce((prev, current) => 
        (prev.riskScore > current.riskScore) ? prev : current
    );
    
    return {
        riskAssessments: assessments.map(a => ({
            controlArea: a.controlArea,
            controlItem: a.controlItem,
            gapDescription: a.gapDescription,
            riskScore: Math.round(a.riskScore),
            likelihood: a.likelihood,
            impact: a.impact,
            threatVector: a.threatVector || '',
            vulnerability: a.vulnerability || '',
            assetCriticality: a.assetCriticality || 'MEDIUM',
            riskCategory: a.riskCategory,
            treatment: a.treatment
        })),
        summary: {
            totalGaps: assessments.length,
            criticalCount: riskDistribution.critical,
            highCount: riskDistribution.high,
            mediumCount: riskDistribution.medium,
            lowCount: riskDistribution.low,
            overallRiskScore: Math.round(overallRiskScore * 10) / 10,
            maxRiskItem: maxRiskItem ? {
                controlArea: maxRiskItem.controlArea,
                controlItem: maxRiskItem.controlItem,
                gapDescription: maxRiskItem.gapDescription,
                riskScore: Math.round(maxRiskItem.riskScore),
                likelihood: maxRiskItem.likelihood,
                impact: maxRiskItem.impact,
                assetCriticality: maxRiskItem.assetCriticality || 'MEDIUM',
                riskCategory: maxRiskItem.riskCategory
            } : undefined
        }
    };
}

// 위협 벡터 매핑
function getThreatVector(controlArea: string): string {
    const threatVectors: Record<string, string> = {
        'A.5': '정책 미준수로 인한 규정 위반',
        'A.6': '자산 손실/유출로 인한 피해',
        'A.7': '불법 침입 및 데이터 유출',
        'A.8': '소프트웨어 취약점 악용',
        'A.13': '정보보안 사고 발생 시 복구 불가',
        'A.14': '물리적 접근으로 인한 손상'
    };
    return threatVectors[controlArea] || '';
}

// 취약점 설명 매핑
function getVulnerabilityDescription(controlArea: string): string {
    const vulnerabilities: Record<string, string> = {
        'A.5': '보안 정책 불명확',
        'A.6': '자산 관리 체계 부재',
        'A.7': '접근 통제 미흡',
        'A.8': '패치 관리 누락',
        'A.13': '사고 대응 계획 부재',
        'A.14': '물리적 보안 장치 미설치'
    };
    return vulnerabilities[controlArea] || '';
}
```

### 위험 점수 계산 로직 (상세)

| Likelihood | Impact | Risk Score | Risk Category | 설명 |
|------------|--------|------------|---------------|------|
| LOW (1) | CRITICAL (25) | 25 | HIGH | 드물지만 영향도가 큼 |
| MEDIUM (3) | HIGH (10) | 30 | HIGH | 중간 빈도, 큰 영향 |
| HIGH (9) | MEDIUM (4) | 36 | HIGH | 자주 발생, 중간 영향 |
| CRITICAL (25) | LOW (1) | 25 | HIGH | 항상 발생하지만 영향은 작음 |

---

## 📋 Step 4: 개선 계획 수립 로직

### 목적
식별된 위험을 해결하기 위한 구체적인 통제 방안을 담당자 및 기한이 명시된 실행 가능한 로드맵으로 설계합니다.

### 입력 데이터
- `Step3Result.riskAssessments` (위험 평가 결과)
- `ControlItem` 테이블 (통제항목 기준)

### 알고리즘

```typescript
// Step 4 실행 함수
async function executeStep4(userId: string, year: number): Promise<Step4Result> {
    const actionPlans: ActionPlan[] = [];
    
    // 위험 항목별 개선 계획 생성
    for (const risk of assessments) {
        let actionCategory: '정책' | '기술' | '프로세스' | '교육';
        let actionType: string;
        let title: string;
        let description: string;
        
        // 카테고리 및 유형 매핑
        switch (risk.controlArea) {
            case 'A.5': // 관리체계
                actionCategory = '정책';
                actionType = '정책개정';
                title = `정보보호관리체계 운영규정 ${risk.controlItem} 개정`;
                description = `${risk.controlItem}에 대한 정책 문서 작성 및 승인 절차`;
                break;
            
            case 'A.6': // 보호대책 - 물리적 보안
                actionCategory = '기술';
                actionType = '보안장치설치';
                title = `물리적 보안 장치 (${risk.controlItem}) 도입`;
                description = `카메라, 감지기 등 ${risk.controlItem} 관련 장비 구매 및 설치`;
                break;
            
            case 'A.7': // 접근통제
                actionCategory = '기술';
                actionType = '시스템도입';
                title = `접근통제 시스템 (${risk.controlItem}) 도입`;
                description = `IAM/AD 시스템 도입 및 권한 관리 정책 수립`;
                break;
            
            case 'A.8': // 개발보안
                actionCategory = '프로세스';
                actionType = '절차정립';
                title = `개발보안 절차 (${risk.controlItem}) 정립`;
                description = `SDLC 내 보안 요구사항 검증 절차 도입`;
                break;
            
            case 'A.12': // 교육훈련
                actionCategory = '교육';
                actionType = '교육프로그램';
                title = `정보보호 교육 (${risk.controlItem}) 프로그램 운영`;
                description = `${risk.controlItem} 관련 교육 커리큘럼 개발 및 실행`;
                break;
            
            default:
                actionCategory = '정책';
                actionType = '규정개정';
                title = `정보보호관리체계 ${risk.controlItem} 개선`;
                description = `${risk.controlItem}에 대한 통제 방안 수립`;
        }
        
        // 담당자 및 기한 자동 할당
        
        const ownerDepartment = getOwnerDepartment(risk.controlArea);
        const ownerName = `보안팀_${generateEmployeeCode()}`;
        const dueDate = calculateDueDate(risk.riskCategory, new Date());
        
        // 우선순위 계산 (위험 점수 기반)
        const priorityMap: Record<number, number> = {
            25: 1,   // CRITICAL
            30: 2,   // HIGH
            36: 2,   // HIGH
            45: 3    // MEDIUM (대부분)
        };
        
        const actionPlan = await prisma.actionPlan.create({
            data: {
                userId,
                year,
                gapItemId: risk.id,
                actionCategory,
                actionType,
                title,
                description,
                targetStatus: '준수',
                ownerName,
                ownerDepartment,
                dueDate,
                priority: priorityMap[risk.riskScore] || 3,
                status: 'PENDING'
            }
        });
        
        actionPlans.push({
            id: actionPlan.id,
            controlArea: risk.controlArea,
            controlItem: risk.controlItem,
            actionCategory,
            actionType,
            title,
            description,
            targetStatus: '준수',
            ownerName,
            ownerDepartment,
            dueDate,
            priority,
            status: 'PENDING' as ActionStatus
        });
    }
    
    // 7. 요약 통계
    
    const pendingCount = actionPlans.filter(a => a.status === 'PENDING').length;
    const completedCount = actionPlans.filter(a => a.status === 'COMPLETED').length;
    
    return { actionPlans, summary: { totalActions: actionPlans.length, pendingCount, completedCount } };
}

// 담당 부서 매핑
function getOwnerDepartment(controlArea: string): string {
    const departmentMap: Record<string, string> = {
        'A.5': '정보보호관리팀',      // 경영진 정책
        'A.6': '물리적보안팀',        // 물리적 보안
        'A.7': '접근통제팀',          // 접근 통제
        'A.8': '개발보안팀',          // 개발 보안
        'A.12': '교육훈련팀',         // 교육 훈련
        'A.13': '사고대응팀',         // 사고 대응
        'A.14': '물리적보안팀'        // 물리적 보안
    };
    return departmentMap[controlArea] || '정보보호관리팀';
}

// 마감 기한 계산 (위험 등급별)
function calculateDueDate(riskCategory: RiskCategory, today: Date): Date {
    const categoriesCriticality: Record<RiskCategory, number> = {
        CRITICAL: 7,   // 1 주 이내
        HIGH: 14,      // 2 주
        MEDIUM: 30,    // 1 개월
        LOW: 90        // 3 개월
    };
    
    const days = categoriesCriticality[riskCategory];
    return new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
}

// 직원 코드 생성
function generateEmployeeCode(): string {
    return 'SEC' + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
}
```

### 개선 계획 카테고리 및 유형 매핑

| Control Area | Category | Type | Title Example | Description |
|--------------|----------|------|---------------|-------------|
| A.5 (관리체계) | 정책 | 정책개정 | 정보보호관리체계 운영규정 개정 | 보안 정책 문서 작성 및 승인 절차 |
| A.6 (물리적 보안) | 기술 | 보안장치설치 | 물리적 보안 장치 도입 | 카메라, 감지기 등 장비 구매 및 설치 |
| A.7 (접근통제) | 기술 | 시스템도입 | 접근통제 시스템 도입 | IAM/AD 시스템 도입 및 권한 관리 정책 |
| A.8 (개발보안) | 프로세스 | 절차정립 | 개발보안 절차 정립 | SDLC 내 보안 요구사항 검증 절차 |
| A.12 (교육훈련) | 교육 | 교육프로그램 | 정보보호 교육 프로그램 운영 | 교육 커리큘럼 개발 및 실행 |

---

## 📊 통합 보고서 생성 로직

### 목적
Step 1~4 결과를 통합하여 최종 GAP 분석 보고서를 생성합니다.

### 알고리즘

```typescript
// 통합 보고서 생성 함수
async function generateGapAnalysisReport(
    step1Result: Step1Result,
    step2Result: Step2Result,
    step3Result: Step3Result,
    step4Result: Step4Result
): Promise<GapAnalysisReport> {
    
    // 1. 관리자 요약 생성
    
    const compliantCount = step2Result.complianceMatrix.filter(
        c => c.assessment === 'Compliant' || c.assessment === 'N/A'
    ).length;
    
    const nonCompliantCount = step2Result.complianceMatrix.filter(
        c => c.assessment === 'Non-Compliant'
    ).length;
    
    const overallScore = Math.round((compliantCount / step2Result.complianceMatrix.length) * 100);
    
    const executiveSummary = `
조직의 정보보호관리체계 운영 현황을 분석한 결과, 
총 ${step2Result.complianceMatrix.length}개 항목 중 
${compliantCount}개 항목이 준수되었으며, 
${nonCompliantCount}개 항목에서 개선이 필요한 것으로 식별되었습니다.

가장 중요한 위험은 ${step3Result.summary.maxRiskItem?.controlItem || '특정 항목'}로,
잔여 위험 점수는 ${step3Result.summary.overallRiskScore}입니다.

총 ${step4Result.summary.totalActions}개의 개선 조치가 필요하며,
그 중 ${step4Result.summary.pendingCount}개는 즉시 실행이 필요합니다.
`.trim();
    
    // 2. 보고서 생성
    
    const report = await prisma.gapAnalysisReport.create({
        data: {
            userId,
            year,
            title: `ISMS-P Gap Analysis Report (${year})`,
            scope: userScope || '전체 시스템',
            executiveSummary,
            
            // Step 1 결과
            infoFlowDiagram: step1Result.infoFlowDiagram,
            dataFlowDiagram: step1Result.dataFlowDiagram,
            assetInventory: JSON.stringify(step1Result.assetInventory),
            
            // Step 2 결과
            complianceMatrix: JSON.stringify(step2Result.complianceMatrix),
            
            // Step 3 결과
            totalGapCount: step3Result.summary.totalGaps,
            criticalGaps: step3Result.summary.criticalCount,
            highGaps: step3Result.summary.highCount,
            mediumGaps: step3Result.summary.mediumCount,
            lowGaps: step3Result.summary.lowCount,
            overallRiskScore: step3Result.summary.overallRiskScore,
            maxRiskItem: step3Result.summary.maxRiskItem ? JSON.stringify(step3Result.summary.maxRiskItem) : null,
            
            // Step 4 결과
            totalActionItems: step4Result.summary.totalActions,
            pendingActions: step4Result.summary.pendingCount,
            completedActions: step4Result.summary.completedCount,
            
            status: 'DRAFT',
            evidenceIds: [] // 관련 증적 ID 목록 (비어있을 수 있음)
        }
    });
    
    return report;
}
```

---

## 📁 완전한 보고서 객체 구조

### GapAnalysisReport 테이블 필드

```typescript
interface GapAnalysisReport {
  id: string;
  userId: string;
  year: number;
  
  // 기본 정보
  title: string;
  scope?: string;          // 분석 범위
  executiveSummary: string;// 관리자 요약
  
  // Step 1: 현황 및 흐름 분석 결과
  infoFlowDiagram: string;      // Mermaid 코드 (정보서비스 흐름도)
  dataFlowDiagram: string;      // Mermaid 코드 (개인정보 처리 흐름도)
  assetInventory: string;       // JSON 형식 자산 목록
  
  // Step 2: 진단 결과
  complianceMatrix: string;     // JSON 형식 진단표
  
  // Step 3: 위험 평가 결과
  totalGapCount: number;        // 총 Gap 수
  criticalGaps: number;         // 임계 위험 수
  highGaps: number;             // 높은 위험 수
  mediumGaps: number;           // 중간 위험 수
  lowGaps: number;              // 낮은 위험 수
  overallRiskScore: number;     // 전체 평균 위험 점수
  maxRiskItem?: string;         // 가장 높은 위험 항목 (JSON)
  
  // Step 4: 개선 계획 개요
  totalActionItems: number;      // 총 개선 항목 수
  pendingActions: number;        // 미해결 수
  completedActions: number;      // 완료 수
  
  // 보고서 상태 및 증적
  status: 'DRAFT' | 'REVIEWING' | 'APPROVED' | 'PUBLISHED';
  approvalDate?: Date;
  approvedBy?: string;
  
  createdAt: Date;
  updatedAt: Date;
}
```

---

## 🔄 Engine 로직 실행 시퀀스

### 전체 API 엔드포인트 흐름

```typescript
// POST /api/v1/gap-analysis/diagnose
async function handleDiagnose(req: Request, res: Response) {
    try {
        const { userId, year, scope } = req.body;
        
        // 1. Step 1 실행
        const step1Result = await executeStep1(userId, year);
        
        // 2. Step 2 실행
        const step2Result = await executeStep2(userId, year);
        
        // 3. Step 3 실행
        const step3Result = await executeStep3(userId, year);
        
        // 4. Step 4 실행
        const step4Result = await executeStep4(userId, year);
        
        // 5. 통합 보고서 생성
        const report = await generateGapAnalysisReport(
            step1Result, step2Result, step3Result, step4Result
        );
        
        // 6. 응답 구성
        return res.json({
            status: 'COMPLETED',
            summary: {
                totalItems: step2Result.complianceMatrix.length,
                compliantCount: countCompliant(step2Result),
                partialCount: countPartial(step2Result),
                nonCompliantCount: countNonCompliant(step2Result)
            },
            
            // 각 Step 결과 포함
            step1: {
                infoFlowDiagram: step1Result.infoFlowDiagram,
                dataFlowDiagram: step1Result.dataFlowDiagram,
                assetInventory: JSON.parse(step1Result.assetInventory || '[]')
            },
            step2: JSON.parse(step2Result.complianceMatrix || '[]'),
            step3: step3Result.summary,
            step4: { totalActions: step4Result.summary.totalActions },
            
            fullReport: report
        });
        
    } catch (error) {
        console.error('Gap Analysis 실행 에러:', error);
        return res.status(500).json({ error: '분석 실행 중 오류 발생' });
    }
}

// 유틸리티 함수: 준수 항목 수 세기
function countCompliant(matrix: ComplianceMatrix[]): number {
    return matrix.filter(c => c.assessment === 'Compliant').length;
}

function countPartial(matrix: ComplianceMatrix[]): number {
    return matrix.filter(c => c.assessment === 'Partial').length;
}

function countNonCompliant(matrix: ComplianceMatrix[]): number {
    return matrix.filter(c => c.assessment === 'Non-Compliant').length;
}
```

---

## 🎯 주요 알고리즘 요약

### Step 1 (현황 분석)
- 운영명세서 + 증적자료 파싱
- Mermaid 흐름도 생성
- 자산 목록 추출

### Step 2 (진단)
- ControlItem 기준과 Statement 비교
- 증적자료 수에 따른 점수 산정
- Compliant/Partial/Non-Compliant/N/A 분류

### Step 3 (위험 평가)
- Likelihood × Impact = Risk Score 계산
- 자산 중요도 고려
- 위험 카테고리 및 처리방안 결정

### Step 4 (개선 계획)
- 위험 등급별 담당부서 자동 할당
- 우선순위 및 마감기한 설정
- 실행 가능한 조치 방안 생성

---

**Phase 3 완료!** ✅ 다음 단계는 실제 코드 구현입니다.