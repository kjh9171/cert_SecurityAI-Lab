export interface Asset {
  id: string;
  organizationId: string;
  type: 'ip' | 'domain' | 'url';
  value: string;
  status: 'active' | 'inactive' | 'scanning' | 'error';
  lastScannedAt?: Date;
  createdAt: Date;
}

export interface AssetVulnerability {
  id: string;
  assetId: string;
  cveId: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  cvssScore: number;
  attackVector: string;
  attackComplexity: string;
  privilegesRequired: string;
  userInteraction: string;
  status: 'new' | 'in_progress' | 'mitigated' | 'false_positive';
  aiAnalysis?: AIAIAnalysisResult;
  remediationGuideline?: RemediationGuideline;
  createdAt: Date;
}

export interface ScanResult {
  id: string;
  assetId: string;
  scanStatus: 'pending' | 'running' | 'completed' | 'failed';
  totalVulnerabilities: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  progress: number;
  results: AssetVulnerability[];
  createdAt: Date;
  completedAt?: Date;
}

export interface AIAIAnalysisResult {
  summary: string;
  attackPath: string;
  impact: string;
  confidenceScore: number;
}

export interface RemediationGuideline {
  steps: string[];
  toolsRecommended: string[];
  estimatedEffort: string;
  priority: 'immediate' | 'short_term' | 'medium_term' | 'long_term';
}
