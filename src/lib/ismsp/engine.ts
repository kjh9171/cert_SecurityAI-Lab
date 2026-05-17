/**
 * ISMS-P Gap Analysis Engine - Main Implementation
 * Step 1: 현황 분석 → Step 2: 진단 → Step 3: 위험 평가 → Step 4: 개선 계획
 */

import { StatementInput, EvidenceFile, Step1Result, Step2Result, RiskAssessment, Step3Result, ActionItem, Step4Result, AssetItem } from './types';
import { 
  calculateLikelihood, 
  scoreFromLikelihood, 
  getCategoryFromRiskScore, 
  getMitigationCategory, 
  mapMitigationToType, 
  getPriorityFromCategory,
  getResponsibleDepartment,
  calculateDueDate 
} from './risk-assessment';

/**
 * Step 1: 현황 및 흐름 분석
 */
export function executeStep1(statements: StatementInput[], evidences: EvidenceFile[]): Step1Result {
  // 정보서비스 흐름도 생성 (Mermaid)
  const infoFlowDiagram = generateInfoServiceFlowDiagram(statements);
  
  // 개인정보 처리 흐름도 생성 (Mermaid)

type GapItem = {
  itemId: string;
  requirement: string;
  currentStatus: string;
  assessment: string;
  notes: string;
};
  // 개인정보 처리 흐름도 생성 (Mermaid)
  const dataFlowDiagram = generateDataFlowDiagram(statements);
  
  // 자산 목록 추출
  const assetInventory = extractAssetInventory(statements, evidences);
  
  return { infoFlowDiagram, dataFlowDiagram, assetInventory };
}

/**
 * Step 2: 인증 기준 대비 진단
 */
export function executeStep2(
  statements: StatementInput[], 
  controlItems: string[],
  evidenceScores: Map<string, number>
): Step2Result {
  const complianceMatrix: GapItem[] = [];
  
  for (const item of controlItems) {
    const statement = statements.find(s => s.control_item === item);
    const assessment = determineAssessment(statement, evidenceScores.get(item) || 0);
    
    let notes = '';
    if (!statement) {
      notes = '운영명세서 미등록';
    } else if (statement.status === 'N') {
      notes = statement.content || '비적합 이유 없음';
    }
    
    complianceMatrix.push({
      itemId: item,
      requirement: getControlItemRequirement(item),
      currentStatus: statement?.status || 'NA',
      assessment,
      notes
    });
  }
  
  const summary = {
    compliantCount: complianceMatrix.filter(c => c.assessment === 'Compliant').length,
    partialCount: complianceMatrix.filter(c => c.assessment === 'Partial').length,
    nonCompliantCount: complianceMatrix.filter(c => c.assessment === 'Non-Compliant').length,
    nACount: complianceMatrix.filter(c => c.assessment === 'N/A').length
  };
  
  return { complianceMatrix, summary };
}

/**
 * Step 3: 취약점 평가 및 위험 분석
 */
export function executeStep3(
  complianceMatrix: GapItem[],
  evidenceCounts: Map<string, number>
): Step3Result {
  const gaps = complianceMatrix
    .filter(c => c.assessment === 'Non-Compliant')
    .map((item, index) => ({
      ...item,
      gapId: `G-${String(index + 1).padStart(3, '0')}`,
      evidenceCount: evidenceCounts.get(item.itemId) || 0
    }));
  
  const assessments = gaps.map(gap => {
    const likelihood = calculateLikelihood(gap.currentStatus);
    const impact = calculateImpact(gap.assessment);
    const riskScore = scoreFromLikelihood(likelihood) * scoreFromImpact(impact);
    
    return {
      gapId: gap.gapId,
      controlItem: gap.itemId,
      requirement: gap.requirement,
      currentStatus: gap.currentStatus,
      assessment: gap.assessment,
      likelihood,
      impact,
      riskScore,
      category: getCategoryFromRiskScore(riskScore),
      notes: gap.notes
    };
  });
  
  // 위험 집계
  const summary = aggregateRiskStats(assessments);
  
  return { assessments, summary };
}

/**
 * Step 4: 개선 계획 수립
 */
export function executeStep4(
  riskAssessments: RiskAssessment[],
  today?: Date
): Step4Result {
  const actionItems: ActionItem[] = [];
  
  for (const risk of riskAssessments) {
    const department = getResponsibleDepartment(risk.category);
    const dueDate = calculateDueDate(risk.category, 0);
    
    actionItems.push({
      id: generateActionId(),
      controlItem: risk.controlItem,
      category: risk.assessment === 'Non-Compliant' ? getMitigationCategory(risk.controlItem) : '정책개정',
      type: mapMitigationToType(getMitigationCategory(risk.controlItem)),
      
      title: `${risk.controlItem} ${getMitigationCategory(risk.controlItem)}`,
      description: generateDetailedDescription(risk),
      
      assignedTo: department,
      dueDate,
      priority: getPriorityFromCategory(risk.category),
      riskCategory: risk.category,
      evidenceRequired: ['증적자료']
    });
  }
  
  const summary = {
    totalActions: actionItems.length,
    pendingCount: actionItems.filter(a => !a.assignedTo).length,
    completedCount: 0
  };
  
  return { actionItems, summary };
}

// --- Helper Functions ---

function generateInfoServiceFlowDiagram(statements: StatementInput[]): string {
  let diagram = 'flowchart TD\n';
  
  diagram += '    subgraph Process["정보서비스 흐름"]\n';
  
  for (const stmt of statements) {
    const area = stmt.control_area === '관리체계' ? 'A' : 
                 stmt.control_area === '보호대책' ? 'B' : 'C';
    
    diagram += `        ${area}_${stmt.control_item.replace(/\\./g, '_')}["${stmt.control_item}"]\n`;
  }
  
  diagram += '    end\n';
  return diagram;
}

function generateDataFlowDiagram(statements: StatementInput[]): string {
  let diagram = 'flowchart TD\n';
  diagram += '    subgraph PDPA["개인정보 처리 흐름"]\n';
  
  for (const stmt of statements) {
    if (stmt.control_area === '개인정보처리') {
      const area = stmt.control_item.replace(/\\./g, '');
      diagram += `        ${area}["${stmt.control_item}"]\n`;
    }
  }
  
  diagram += '    end\n';
  return diagram;
}

function extractAssetInventory(statements: StatementInput[], evidences: EvidenceFile[]): AssetItem[] {
  const assets: AssetItem[] = [];
  
  // 운영명세서에서 자산 정보 추출
  for (const stmt of statements) {
    if (stmt.content && !assets.some(a => a.name === stmt.control_item)) {
      assets.push({
        id: `asset-${stmt.control_item}`,
        name: stmt.control_item,
        type: '소프트웨어',
        criticality: 'HIGH'
      } as AssetItem);
    }
  }
  
  return assets;
}

function determineAssessment(statement: StatementInput | undefined, evidenceScore: number): 'Compliant' | 'Partial' | 'Non-Compliant' | 'N/A' {
  if (!statement) return 'N/A';
  if (statement.status === 'Y') return 'Compliant';
  if (statement.status === 'NA') return 'N/A';
  
  // 증적자료 수 기반 판단
  if (evidenceScore >= 5) return 'Partial';
  return 'Non-Compliant';
}

function getControlItemRequirement(itemId: string): string {
  const map: Record<string, string> = {
    'A.5.1': '정보보호 정책 수립',
    'A.6.1': '접근 통제 정책',
    'B.3.2': '로그 관리',
    'C.1.2': '개인정보 처리 기준'
  };
  return map[itemId] || `통제 항목 ${itemId}`;
}

function generateDetailedDescription(risk: RiskAssessment): string {
  const description = `
- 현재 상태: ${risk.currentStatus}
- 위험 점수: ${risk.riskScore}점 (${risk.category})
- 발생 가능성: ${risk.likelihood}
- 영향도: ${risk.impact}
  
조치 필요: ${risk.notes || '증적자료 부족'}
  `.trim();
  
  return description;
}

function aggregateRiskStats(assessments: RiskAssessment[]): Step3Result['summary'] {

function aggregateRiskStats(assessments: RiskAssessment[]): Step3Result['summary'] {
  const totalGapCount = assessments.length;
  const criticalGaps = assessments.filter(a => a.category === 'CRITICAL').length;
  const highGaps = assessments.filter(a => a.category === 'HIGH').length;
  const mediumGaps = assessments.filter(a => a.category === 'MEDIUM').length;
  const lowGaps = assessments.filter(a => a.category === 'LOW').length;
  
  const maxRiskItem = assessments.reduce((max, current) => 
    current.riskScore > (max as RiskAssessment).riskScore ? current : max, assessments[0] || {} as RiskAssessment);
  
  // 총 위험 점수 평균
  const totalScore = assessments.reduce((sum, a) => sum + a.riskScore, 0);
  const overallRiskScore = totalGapCount > 0 ? (totalScore / totalGapCount).toFixed(2) : '0.00';
  
  return {
    totalGapCount,
    criticalGaps,
    highGaps,
    mediumGaps,
    lowGaps,
    overallRiskScore: Number(overallRiskScore),
    maxRiskItem
  };
}

function generateActionId(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `A-${timestamp}-${random}`;
}