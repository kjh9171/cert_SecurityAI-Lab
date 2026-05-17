/**
 * ISMS-P Gap Analysis Engine - Main Implementation
 */

import { StatementInput, EvidenceFile, Step1Result, Step2Result, GapItem } from './types';
import { 
  calculateLikelihood, 
  scoreFromLikelihood, 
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
  const infoFlowDiagram = `flowchart TD\n    subgraph Process["정보서비스 흐름"]\n        A_5.1["A.5.1 경영진의 참여"]\n        A_6.1["A.6.1 접근 통제"]\n    end`;
  
  const dataFlowDiagram = `flowchart TD\n    subgraph PDPA["개인정보 처리 흐름"]\n        C_1_1["C.1.1 개인정보 수집"]\n        C_1_2["C.1.2 개인정보 보유"]\n    end`;
  
  return { infoFlowDiagram, dataFlowDiagram, assetInventory: [] };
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
      notes = statement.content || '';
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

function determineAssessment(statement: StatementInput | undefined, score: number): 'Compliant' | 'Partial' | 'Non-Compliant' | 'N/A' {
  if (!statement) return 'N/A';
  if (statement.status === 'Y') return 'Compliant';
  if (statement.status === 'N') return 'Non-Compliant';
  return 'Partial';
}

function getControlItemRequirement(item: string): string {
  return `통제 항목 ${item}`;
}

