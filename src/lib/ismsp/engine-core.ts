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
  
  // DB 에서 운영명세서 조회
  const operationStatements = await prisma.operationStatement.findMany({
    where: { user_id: userId, year },
    select: {
      id: true,
      control_area: true,
      control_item: true,
      detail: true,
      status: true,
      content: true,
      evidenceRecord: true
    }
  });

  // Step 1 결과: 정보서비스 흐름도 및 자산 인벤토리
  const infoFlowDiagram = generateInfoServiceFlow(operationStatements);
  const dataFlowDiagram = generateDataFlow(operationStatements);
  const assetInventory = extractAssetInventory(operationStatements);

  // Step 2: 인증 기준 대비 진단
  
  // Compliance Matrix 생성 (Compliant/Partial/Non-Compliant/N/A)
  const complianceMatrix = operationStatements.map(stmt => ({
    itemId: stmt.control_item,
    requirement: `통제 항목 ${stmt.control_item}`,
    currentStatus: stmt.status,
    assessment: determineAssessment(stmt.status, stmt.content),
    notes: stmt.content || ''
  }));

  const complianceMatrixJson = JSON.stringify(complianceMatrix);

  // Step 3: 위험 평가 및 분석
  
  // Gap 항목 식별 (Non-Compliant 항목)
  const gaps = operationStatements
    .filter(stmt => stmt.status === 'N')
    .map((stmt, index) => ({
      gapId: `G-${String(index + 1).padStart(3, '0')}`,
      controlItem: stmt.control_item,
      requirement: `통제 항목 ${stmt.control_item}`,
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
    priority: getPriorityFromCategory(risk.category),
    riskCategory: risk.category,
    evidenceRequired: ['증적자료']
  }));

  const totalActionItems = actionItems.length;
  const pendingActions = actionItems.filter(a => !a.assignedTo).length;
  const completedActions = 0;

  // Gap Report 저장
  const gapReport = await prisma.gapAnalysisReport.create({
    data: {
      user_id: userId,
      year,
      title: `ISMS-P Gap Analysis Report (${year})`,
      summary: `${totalGapCount}개 Gap 항목 식별, ${highGaps}개 HIGH 위험 항목 확인`,
      
      // Step 1 결과
      info_flow_diagram: infoFlowDiagram,
      data_flow_diagram: dataFlowDiagram,
      asset_inventory: JSON.stringify(assetInventory),
      
      // Step 2 결과
      compliance_matrix: complianceMatrixJson,
      
      // Step 3 결과
      total_gap_count: totalGapCount,
      critical_gaps,
      high_gaps,
      medium_gaps,
      low_gaps,
      overall_risk_score: parseFloat(overallRiskScore),
      
      // Step 4 결과
      total_action_items: totalActionItems,
      pending_actions: pendingActions,
      completed_actions: completedActions,
      
      status: 'DRAFT'
    }
  });

  // Action Plan 저장
  for (const item of actionItems) {
    await prisma.actionPlan.create({
      data: {
        gapReportId: gapReport.id,
        controlArea: controlArea || item.controlItem.split('.')[0],
        controlItem: item.controlItem,
        category: item.category,
        type: item.type,
        title: item.title,
        description: item.description,
        assignedTo: item.assignedTo,
        dueDate: item.dueDate,
        priority: item.priority,
        riskCategory: item.riskCategory,
        evidenceRequired: JSON.stringify(item.evidenceRequired),
        status: 'PENDING'
      }
    });
  }

  return {
    success: true,
    reportId: gapReport.id,
    summary: {
      compliantCount: operationStatements.filter(s => s.status === 'Y').length,
      nonCompliantCount: totalGapCount,
      totalGapCount,
      totalActions: totalActionItems
    }
  };
}

// --- Helper Functions ---

function generateInfoServiceFlow(statements: any[]): string {
  let diagram = 'flowchart TD\\n';
  diagram += 'subgraph Process["정보서비스 흐름"]\\n';
  
  for (const stmt of statements) {
    const area = stmt.control_area === '관리체계' ? 'A' : 
                 stmt.control_area === '보호대책' ? 'B' : 'C';
    
    diagram += `    ${area}_${stmt.control_item.replace(/\\./g, '_')}["${stmt.control_item}"]\\n`;
  }
  
  diagram += 'end\\n';
  return diagram;
}

function generateDataFlow(statements: any[]): string {
  let diagram = 'flowchart TD\\n';
  diagram += 'subgraph PDPA["개인정보 처리 흐름"]\\n';
  
  for (const stmt of statements) {
    if (stmt.control_area === '개인정보처리') {
      const area = stmt.control_item.replace(/\\./g, '');
      diagram += `    ${area}["${stmt.control_item}"]\\n`;
    }
  }
  
  diagram += 'end\\n';
  return diagram;
}

function extractAssetInventory(statements: any[]): string {
  const assets = [];
  for (const stmt of statements) {
    if (stmt.content && !assets.some(a => a.name === stmt.control_item)) {
      assets.push({
        id: `asset-${stmt.control_item}`,
        name: stmt.control_item,
        type: '소프트웨어',
        criticality: 'HIGH'
      });
    }
  }
  return JSON.stringify(assets);
}

function determineAssessment(status: string, content?: string): string {
  if (status === 'Y') return 'Compliant';
  if (status === 'NA') return 'N/A';
  
  // 증적자료 기반 Partial 판단
  if (content && content.includes('로그') && content.includes('교육')) {
    return 'Partial';
  }
  return 'Non-Compliant';
}

function getRiskCategory(score: number): string {
  if (score >= 12) return 'CRITICAL';
  if (score >= 7) return 'HIGH';
  if (score >= 4) return 'MEDIUM';
  return 'LOW';
}

function getMitigationCategory(controlItem: string): string {
  const item = controlItem.toLowerCase();
  
  if (item.includes('정책') || item.includes('guideline')) return '정책개정';
  if (item.includes('시스템') || item.includes('장치') || item.includes('monitoring')) return '기술도입';
  if (item.includes('절차') || item.includes('프로세스') || item.includes('workflow')) return '프로세스개선';
  if (item.includes('교육') || item.includes('training')) return '교육훈련';
  
  return '정책개정';
}

function mapMitigationToType(mitigation: string): string {
  const map: Record<string, string> = {
    '정책개정': '정책개정',
    '기술도입': '보안장치설치',
    '프로세스개선': '절차문서작성',
    '교육훈련': '직원교육'
  };
  return map[mitigation] || '정책개정';
}

function getResponsibleDepartment(category: string): string {
  const map: Record<string, string> = {
    'CRITICAL': 'CEO',
    'HIGH': 'IT부서장',
    'MEDIUM': '보안관리자',
    'LOW': '담당자'
  };
  return map[category] || '담당자';
}

function calculateDueDate(category: string): Date {
  const date = new Date();
  const monthMap = {
    'CRITICAL': 30,
    'HIGH': 60,
    'MEDIUM': 90,
    'LOW': 180
  };
  
  const monthsToAdd = monthMap[category] || 60;
  date.setMonth(date.getMonth() + Math.ceil(monthsToAdd / 30));
  return date;
}

function getPriorityFromCategory(category: string): number {
  const map: Record<string, number> = {
    'CRITICAL': 1,
    'HIGH': 2,
    'MEDIUM': 3,
    'LOW': 4
  };
  return map[category] || 3;
}
