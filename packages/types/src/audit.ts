export interface Audit {
  id: string;
  organizationId: string;
  status: 'in_progress' | 'completed';
  checklistScore: number;
  gapAnalysisResults?: GapAnalysisResult[];
  reportUrl?: string;
  createdAt: Date;
  completedAt?: Date;
}

export interface ChecklistCategory {
  id: string;
  name: string;
  description: string;
  weight: number;
  questions: ChecklistQuestion[];
}

export interface ChecklistQuestion {
  id: string;
  categoryId: string;
  text: string;
  kisaGuidelineUrl?: string;
  riskDescription?: string;
  options: {
    yes: boolean;
    no: boolean;
    not_applicable: boolean;
  }[];
}

export interface GapAnalysisResult {
  controlId: string;
  controlName: string;
  standard: 'ISMS-P' | 'ISO_27001' | 'GDPR';
  status: 'compliant' | 'partial' | 'non_compliant';
  evidence?: string[];
  gapDescription?: string;
  recommendedActions?: string[];
  priority: 'high' | 'medium' | 'low';
}
