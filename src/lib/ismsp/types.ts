/**
 * ISMS-P Gap Analysis Engine - Step 1~4 로직 정의
 * @module ismsp/engine
 */

export interface StatementInput {
  year: number;
  control_area: '관리체계' | '보호대책' | '개인정보처리';
  control_item: string;
  statement_item?: string;
  status: 'Y' | 'N' | 'NA';
  content?: string;
  flowchart_diagram?: string;
}

export interface EvidenceFile {
  fileName: string;
  filePath: string;
  fileType: string;
  uploadedAt: Date;
}

export interface Step1Result {
  infoFlowDiagram: string;
  dataFlowDiagram: string;
  assetInventory: AssetItem[];
}

export interface GapItem {
  itemId: string;
  requirement: string;
  currentStatus: 'Y' | 'N' | 'NA';
  assessment: 'Compliant' | 'Partial' | 'Non-Compliant' | 'N/A';
  notes?: string;
  evidenceCount?: number;
}

export interface Step2Result {
  complianceMatrix: GapItem[];
  summary: {
    compliantCount: number;
    partialCount: number;
    nonCompliantCount: number;
    nACount: number;
  };
}

export type Likelihood = '상' | '중' | '하';
export type Impact = '큰 영향' | '중간 영향' | '작은 영향';
export type RiskCategory = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RiskAssessment {
  gapId: string;
  controlItem: string;
  requirement: string;
  currentStatus: 'Y' | 'N' | 'NA';
  assessment: 'Compliant' | 'Partial' | 'Non-Compliant' | 'N/A';
  likelihood: Likelihood;
  impact: Impact;
  riskScore: number;
  category: RiskCategory;
  notes?: string;
}

export interface Step3Result {
  assessments: RiskAssessment[];
  summary: {
    totalGapCount: number;
    criticalGaps: number;
    highGaps: number;
    mediumGaps: number;
    lowGaps: number;
    overallRiskScore: number;
    maxRiskItem?: RiskAssessment;
  };
}

export type MitigationCategory = '정책개정' | '기술도입' | '프로세스개선' | '교육훈련';
export type ActionType = '정책개정' | '보안장치설치' | '절차문서작성' | '직원교육' | '모니터링시스템구축';

export interface ActionItem {
  id: string;
  controlItem: string;
  category: MitigationCategory;
  type: ActionType;
  title: string;
  description: string;
  assignedTo?: string;
  dueDate?: Date;
  priority: number;
  riskCategory: RiskCategory;
  evidenceRequired: string[];
}

export interface Step4Result {
  actionItems: ActionItem[];
  summary: {
    totalActions: number;
    pendingCount: number;
    completedCount: number;
  };
}

export interface GapAnalysisReport {
  step1: Step1Result | null;
  step2: Step2Result | null;
  step3: Step3Result | null;
  step4: Step4Result | null;
}

export interface AssetItem {
  id: string;
  name: string;
  type: '하드웨어' | '소프트웨어' | '데이터' | '인력';
  criticality: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  owner?: string;
}
