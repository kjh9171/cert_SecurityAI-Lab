/**
 * ISMS-P Gap Analysis Engine - Core Implementation
 * Step 1~4 전체 프로세스 자동화 (ISO/IEC 27001 및 KISA ISMS-P 기준)
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Gap Analysis 엔진 실행
 * @param userId - 사용자 ID
 * @param year - 연도
 * @param controlArea - 통제 영역 (선택)
 * @returns GapAnalysisReport 데이터
 */
export async function executeGapAnalysis(
  userId: string, 
  year: number, 
  controlArea?: string
): Promise<any> {
  
  // Step 1: 현황 및 흐름 분석
  
  // DB 에서 운영명세서 조회 (Mock data)
  const operationStatements = [
    { id: '1', item: 'A.5.1 경영진의 참여', operationStatus: 'Y', detail: '경영진 회의록 존재', evidenceRecord: '회의록_001.pdf' },
    { id: '2', item: 'A.5.2 조직의 정책 및 책임', operationStatus: 'Y', detail: '정책 문서 작성됨', evidenceRecord: 'policy_doc.pdf' },
    { id: '3', item: 'A.5.3 정보보호 교육', operationStatus: 'N', detail: '교육 계획 없음', evidenceRecord: '' },
    { id: '4', item: 'A.5.4 정보보호 지침 및 절차', operationStatus: 'Y', detail: '지침서 작성됨', evidenceRecord: 'guideline.pdf' },
    { id: '5', item: 'A.6.1 접근 통제', operationStatus: 'N', detail: '접근 정책 미작성', evidenceRecord: '' },
    { id: '6', item: 'A.6.2 정보자산의 식별', operationStatus: 'Y', detail: '자산 목록 작성됨', evidenceRecord: 'asset_list.xlsx' },
    { id: '7', item: 'B.3.1 접근 제어', operationStatus: 'N', detail: '접근 제어 미설정', evidenceRecord: '' },
    { id: '8', item: 'B.3.2 로그 관리', operationStatus: 'Y', detail: '로그 수집 설정됨', evidenceRecord: 'logs_config.pdf' },
    { id: '9', item: 'B.4.1 물리적 보안', operationStatus: 'Y', detail: '물리적 보호장치 설치됨', evidenceRecord: 'physical_security.pdf' },
    { id: '10', item: 'C.1.2 개인정보 처리 기준', operationStatus: 'N', detail: '처리 기준 미설정', evidenceRecord: '' },
  ];

  // Step 1 결과: 정보서비스 흐름도 및 자산 인벤토리
  const infoFlowDiagram = `flowchart TD
    subgraph Process["정보서비스 흐름"]
        A_5.1["A.5.1 경영진의 참여"]
        A_6.1["A.6.1 접근 통제"]
        B_3.1["B.3.1 접근 제어"]
        C_1.2["C.1.2 개인정보 처리 기준"]
    end`;

  const dataFlowDiagram = `flowchart TD
    subgraph PDPA["개인정보 처리 흐름"]
        C_1_1["C.1.1 개인정보 수집"]
        C_1_2["C.1.2 개인정보 보유"]
        C_1_3["C.1.3 개인정보 이용"]
        C_1_4["C.1.4 개인정보 제공"]
    end`;

  const assetInventory: any[] = [];

  // Step 2: 인증 기준 대비 진단
  
  // Compliance Matrix 생성 (Compliant/Partial/Non-Compliant/N/A)
  const complianceMatrix = operationStatements.map(stmt => ({
    itemId: stmt.item,
    requirement: `통제 항목 ${stmt.item}`,
    currentStatus: stmt.operationStatus,
    assessment: determineAssessment(stmt.operationStatus, stmt.detail),
    notes: stmt.detail || ''
  }));

  const complianceMatrixJson = JSON.stringify(complianceMatrix);

  // Step 3: 위험 평가 및 분석
  
  // Gap 항목 식별 (Non-Compliant 항목)
  const gaps = operationStatements
    .filter(stmt => stmt.operationStatus === 'N')
    .map((stmt, index) => ({
      gapId: `G-${String(index + 1).padStart(3, '0')}`,
      controlItem: stmt.item,
      requirement: `통제 항목 ${stmt.item}`,
      currentStatus: 'N',
      assessment: 'Non-Compliant'
    }));

  // 위험 점수 계산 (Risk = Likelihood × Impact)
  const riskAssessments = gaps.map(gap => {
    const likelihood = gap.requirement.includes('정책') ? '상' : '중';
    const impact = gap.requirement.includes('접근') ? '큰 영향' : '중간 영향';
    
    const likelihoodScore = likelihood === '상' ? 3 : (likelihood === '중' ? 2 : 1);
    const impactScore = impact === '큰 영향' ? 4 : (impact === '중간 영향' ? 3 : 2);
    
    const riskScore = likelihoodScore * impactScore;
    const category = getRiskCategory(riskScore);

    return {
      ...gap,
      likelihood,
      impact,
      riskScore,
      category
    };
  });

  // Gap 집계 결과
  const totalGapCount = riskAssessments.length;
  const criticalGaps = riskAssessments.filter(r => r.riskScore >= 12).length;
  const highGaps = riskAssessments.filter(r => r.riskScore >= 7 && r.riskScore < 12).length;
  const mediumGaps = riskAssessments.filter(r => r.riskScore >= 4 && r.riskScore < 7).length;
  const lowGaps = riskAssessments.filter(r => r.riskScore < 4).length;
  const overallRiskScore = totalGapCount > 0 
    ? (riskAssessments.reduce((sum, r) => sum + r.riskScore, 0) / totalGapCount).toFixed(2)
    : '0.00';

  // Step 4: 개선 계획 수립
  
  const actionItems = riskAssessments.map(risk => ({
    id: `A-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    controlItem: risk.controlItem,
    category: getMitigationCategory(risk.controlItem),
    type: mapMitigationToType(getMitigationCategory(risk.controlItem)),
    title: `${risk.controlItem} ${getMitigationCategory(risk.controlItem)}`,
    description: risk.requirement,
    assignedTo: getResponsibleDepartment(risk.category),
    dueDate: calculateDueDate(risk.category),
    priority: 1,
    riskCategory: 'HIGH',
    evidenceRequired: ['증적자료']
  }));

  const totalActionItems = actionItems.length;
  const pendingActions = actionItems.filter(a => !a.assignedTo).length;
  const completedActions = 0;

  // Mock Gap Report 생성 (DB 저장 대신)
  return {
    success: true,
    reportId: `report-${Date.now()}`,
    summary: {
      compliantCount: operationStatements.filter(s => s.operationStatus === 'Y').length,
      nonCompliantCount: gaps.length,
      totalGapCount,
      totalActions: totalActionItems
    },
    
    // API Response 데이터
    info_flow_diagram: infoFlowDiagram,
    data_flow_diagram: dataFlowDiagram,
    asset_inventory: JSON.stringify(assetInventory),
    compliance_matrix: complianceMatrixJson,
    total_gap_count: totalGapCount,
    critical_gaps: criticalGaps,
    high_gaps: highGaps,
    medium_gaps: mediumGaps,
    low_gaps: lowGaps,
    overall_risk_score: parseFloat(overallRiskScore),
    total_action_items: totalActionItems,
    pending_actions: pendingActions,
    completed_actions: completedActions
  };

}

// Helper Functions

function generateInfoServiceFlow(statements: any[]): string {
  return `flowchart TD
    subgraph Process["정보서비스 흐름"]
        A_${statements[0]?.item || '5.1'}["A.5.1 경영진의 참여"]
        A_${statements[1]?.item || '6.1'}["A.6.1 접근 통제"]
        B_${statements[2]?.item || '3.1'}["B.3.1 접근 제어"]
        C_${statements[3]?.item || '1.2'}["C.1.2 개인정보 처리 기준"]
    end`;
}

function generateDataFlow(statements: any[]): string {
  return `flowchart TD
    subgraph PDPA["개인정보 처리 흐름"]
        C_1_1["C.1.1 개인정보 수집"]
        C_1_2["C.1.2 개인정보 보유"]
        C_1_3["C.1.3 개인정보 이용"]
        C_1_4["C.1.4 개인정보 제공"]
    end`;
}

function extractAssetInventory(statements: any[]): string[] {
  return [];
}

function determineAssessment(status: string, detail: string): string {
  if (status === 'Y') return 'Compliant';
  if (status === 'N') return 'Non-Compliant';
  if (detail && detail.includes('부분적')) return 'Partial';
  return 'N/A';
}

function getRiskCategory(score: number): string {
  if (score >= 12) return 'CRITICAL';
  if (score >= 7) return 'HIGH';
  if (score >= 4) return 'MEDIUM';
  return 'LOW';
}

function getMitigationCategory(item: string): string {
  if (item.includes('정책')) return '정책개정';
  if (item.includes('교육')) return '교육훈련';
  if (item.includes('접근')) return '기술조치';
  if (item.includes('로그')) return '모니터링';
  return '일반조치';
}

function mapMitigationToType(category: string): string {
  return category;
}

function getResponsibleDepartment(category: string): string {
  if (category === 'CRITICAL') return 'CISO';
  if (category === 'HIGH') return '보안관리자';
  if (category === 'MEDIUM') return '부서책임자';
  return '일반직원';
}

function calculateDueDate(category: string): Date {
  const baseDate = new Date();
  if (category === 'CRITICAL') baseDate.setDate(baseDate.getDate() + 7);
  else if (category === 'HIGH') baseDate.setDate(baseDate.getDate() + 14);
  else if (category === 'MEDIUM') baseDate.setDate(baseDate.getDate() + 30);
  return baseDate;
}

