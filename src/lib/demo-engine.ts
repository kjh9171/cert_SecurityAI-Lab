/**
 * 데모 전용 엔진
 * Step 1~4 시뮬레이션 로직 (실제 DB 없이 모의 데이터 기반)
 */

import {
  MOCK_OPERATION_STATEMENTS,
  MOCK_GAP_ANALYSIS,
  MOCK_RISK_ASSESSMENTS,
  MOCK_ACTION_ITEMS,
  MOCK_REPORT_SUMMARY,
  MOCK_AI_ANALYSIS,
} from './demo-mock-data';

export interface DemoStepResult {
  step: number;
  title: string;
  description: string;
  data: any;
}

// Step 1: 현황 및 흐름 분석
export function executeDemoStep1(): DemoStepResult {
  const statements = MOCK_OPERATION_STATEMENTS;
  
  const infoFlowDiagram = `flowchart TD
    subgraph Management["1. 관리체계 수립 및 운영"]
        A1["1.1 관리체계 기반 마련"]
        A2["1.2 위험 관리"]
        A3["1.3 내부심사"]
        A4["1.4 관리측정"]
    end
    
    subgraph Protection["2. 보호대책 요구사항"]
        B1["2.1 접근 통제"]
        B2["2.2 암호 관리"]
        B3["2.3 물리적 보안"]
        B4["2.4 시스템 개발"]
        B5["2.5 운영 보안"]
        B6["2.6 네트워크 보안"]
        B7["2.7 악성코드 방어"]
        B8["2.8 로그 관리"]
        B9["2.9 취약점 관리"]
    end
    
    subgraph Privacy["3. 개인정보 처리단계별 요구사항"]
        C1["3.1 개인정보 수집"]
        C2["3.2 개인정보 이용·제공"]
        C3["3.3 개인정보 파기"]
        C4["3.4 개인정보 기술적 보호"]
        C5["3.5 개인정보 영향평가"]
    end
    
    Management --> Protection
    Protection --> Privacy`;

  const dataFlowDiagram = `flowchart LR
    subgraph Collection["수집"]
        S1["온라인 동의"]
        S2["서면 동의"]
    end
    
    subgraph Storage["보관"]
        S3["암호화 저장"]
        S4["접근 통제"]
    end
    
    subgraph Usage["이용"]
        S5["목적 내 이용"]
        S6["제공 동의"]
    end
    
    subgraph Disposal["파기"]
        S7["자동 파기"]
        S8["수동 파기"]
    end
    
    Collection --> Storage --> Usage --> Disposal`;

  const assetInventory = statements.map((s, i) => ({
    id: `ASSET-${String(i + 1).padStart(3, '0')}`,
    name: s.detail,
    type: s.field.includes('개인정보') ? '데이터' as const : s.field.includes('보호대책') ? '소프트웨어' as const : '인력' as const,
    criticality: s.operationStatus === 'N' ? 'HIGH' as const : s.operationStatus === 'Y' ? 'MEDIUM' as const : 'LOW' as const,
    owner: s.operationStatus === 'N' ? '미지정' : '보안관리자',
  }));

  return {
    step: 1,
    title: '현황 및 흐름 분석',
    description: '정보서비스 흐름도, 개인정보 처리 흐름도, 자산 인벤토리 생성',
    data: {
      infoFlowDiagram,
      dataFlowDiagram,
      assetInventory,
      totalAssets: assetInventory.length,
      criticalAssets: assetInventory.filter(a => a.criticality === 'HIGH').length,
    },
  };
}

// Step 2: 인증 기준 대비 진단
export function executeDemoStep2(): DemoStepResult {
  const complianceMatrix = MOCK_OPERATION_STATEMENTS.map(s => ({
    itemId: `${s.field.charAt(0)}-${s.item}-${s.detail}`,
    field: s.field,
    item: s.item,
    detail: s.detail,
    description: s.description,
    currentStatus: s.operationStatus,
    assessment: s.operationStatus === 'Y' ? 'Compliant' as const : 
                 s.operationStatus === 'N' ? 'Non-Compliant' as const : 
                 s.operationStatus === 'NA' ? 'N/A' as const : 'Partial' as const,
    operationDetail: s.operationDetail,
    nonSelectReason: s.nonSelectReason,
    relatedDocs: s.relatedDocs,
    evidenceRecord: s.evidenceRecord,
  }));

  const summary = {
    compliantCount: complianceMatrix.filter(c => c.assessment === 'Compliant').length,
    partialCount: complianceMatrix.filter(c => c.assessment === 'Partial').length,
    nonCompliantCount: complianceMatrix.filter(c => c.assessment === 'Non-Compliant').length,
    nACount: complianceMatrix.filter(c => c.assessment === 'N/A').length,
    totalItems: complianceMatrix.length,
  };

  return {
    step: 2,
    title: '인증 기준 대비 진단',
    description: 'ISMS-P 114개 통제항목 대비 준수 여부 평가',
    data: {
      complianceMatrix,
      summary,
      complianceRate: Math.round((summary.compliantCount / summary.totalItems) * 100),
    },
  };
}

// Step 3: 위험 평가 및 분석
export function executeDemoStep3(): DemoStepResult {
  const assessments = MOCK_RISK_ASSESSMENTS;

  const summary = {
    totalGapCount: assessments.length,
    criticalGaps: assessments.filter(a => a.category === 'CRITICAL').length,
    highGaps: assessments.filter(a => a.category === 'HIGH').length,
    mediumGaps: assessments.filter(a => a.category === 'MEDIUM').length,
    lowGaps: assessments.filter(a => a.category === 'LOW').length,
    overallRiskScore: assessments.reduce((sum, a) => sum + a.riskScore, 0) / assessments.length,
    maxRiskItem: assessments.reduce((max, a) => a.riskScore > max.riskScore ? a : max, assessments[0]),
  };

  return {
    step: 3,
    title: '위험 평가 및 분석',
    description: 'Gap 항목별 위험도 산정 (Likelihood × Impact)',
    data: {
      assessments,
      summary,
    },
  };
}

// Step 4: 개선 계획 수립
export function executeDemoStep4(): DemoStepResult {
  const actionItems = MOCK_ACTION_ITEMS;

  const summary = {
    totalActions: actionItems.length,
    pendingCount: actionItems.filter(a => !a.assignedTo).length,
    completedCount: 0,
    criticalActions: actionItems.filter(a => a.riskCategory === 'CRITICAL').length,
    highActions: actionItems.filter(a => a.riskCategory === 'HIGH').length,
  };

  return {
    step: 4,
    title: '개선 계획 수립',
    description: '위험 항목별 개선 조치 계획 및 담당자 할당',
    data: {
      actionItems,
      summary,
    },
  };
}

// 전체 Gap Analysis 리포트 생성
export function executeFullDemoAnalysis(): {
  step1: DemoStepResult;
  step2: DemoStepResult;
  step3: DemoStepResult;
  step4: DemoStepResult;
  summary: typeof MOCK_REPORT_SUMMARY;
  aiAnalysis: string;
} {
  const step1 = executeDemoStep1();
  const step2 = executeDemoStep2();
  const step3 = executeDemoStep3();
  const step4 = executeDemoStep4();

  return {
    step1,
    step2,
    step3,
    step4,
    summary: MOCK_REPORT_SUMMARY,
    aiAnalysis: MOCK_AI_ANALYSIS,
  };
}

// 운영명세서 초안 자동 생성
export function generateOperationStatementDraft(scope: string, selectedControls: string[]): string {
  const filteredStatements = MOCK_OPERATION_STATEMENTS.filter(s => 
    selectedControls.length === 0 || selectedControls.includes(s.item)
  );

  let draft = `# 운영명세서 초안\n\n`;
  draft += `## 기본 정보\n`;
  draft += `- 점검 범위: ${scope}\n`;
  draft += `- 생성 일자: ${new Date().toISOString().split('T')[0]}\n`;
  draft += `- 인증 구분: ISMS-P\n`;
  draft += `- 총 통제항목: ${filteredStatements.length}개\n\n`;

  // 분야별 그룹화
  const grouped = filteredStatements.reduce((acc, s) => {
    if (!acc[s.field]) acc[s.field] = [];
    acc[s.field].push(s);
    return acc;
  }, {} as Record<string, typeof MOCK_OPERATION_STATEMENTS>);

  for (const [field, statements] of Object.entries(grouped)) {
    draft += `---\n\n## ${field}\n\n`;
    
    for (const s of statements) {
      draft += `### ${s.item} - ${s.detail}\n\n`;
      draft += `**통제항목 설명**: ${s.description}\n\n`;
      draft += `**운영여부**: ${s.operationStatus}\n\n`;
      
      if (s.operationStatus === 'Y') {
        draft += `**운영현황**: ${s.operationDetail || '미입력'}\n\n`;
        draft += `**관련문서**: ${s.relatedDocs || '미입력'}\n\n`;
        draft += `**증적자료**: ${s.evidenceRecord || '미입력'}\n\n`;
      } else if (s.operationStatus === 'N') {
        draft += `**미선택 사유**: ${s.nonSelectReason || '미입력'}\n\n`;
      }
      
      draft += `---\n\n`;
    }
  }

  return draft;
}
