export interface AuditPoint {
  timestamp: string;
  self_score: number;
  server_score: number;
  high_vulns: number;
  mid_vulns: number;
  gap_status: 'DANGEROUS_OVERCONFIDENCE' | 'EXCESSIVE_CAUTION' | 'BALANCED';
}

export interface ComparisonReport {
  asset_id: string;
  asset_name: string;
  masked_ip: string;
  flow: {
    initial_baseline: AuditPoint;
    latest_re_audit: AuditPoint | null;
  };
  improvement_summary?: {
    score_improved: number;
    high_risk_resolved: number;
    status: 'IMPROVED' | 'STAGNANT_OR_WORSENED';
  };
}

export interface GapAnalysis {
  id: string;
  complianceItemId: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  status: string;
  score: number;
  gap_value: number;
}

export interface DashboardStats {
  total_assets: number;
  total_scans: number;
  average_score: number;
  critical_issues?: number;
  high_issues?: number;
  medium_issues?: number;
  low_issues?: number;
  gap_dangerous_overconfidence?: number;
  gap_balanced?: number;
}

export interface AssetTimeline {
  id: string;
  name: string;
  type: string;
  address: string;
  os?: string;
  latestScan?: {
    timestamp: string;
    score: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  latestChecklist?: {
    self_score: number;
    timestamp: string;
  };
  scripts?: {
    id: string;
    assetType: string;
    version: string;
    fileName: string;
    downloaded: boolean;
    createdAt: string;
  }[];
}

export interface VulnerabilityAction {
  id: string;
  cveId?: string;
  title: string;
  description: string;
  impact?: string;
  recommendation?: string;
  effort?: 'low' | 'medium' | 'high';
  estimatedTime?: string;
  assets: string[];
  severity: 'critical' | 'high' | 'medium' | 'low';
  isOnboarding?: boolean;
}

export interface TrendDataPoint {
  month: string;
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface ComplianceStatus {
  standard: string;
  progress: number;
  totalItems: number;
  completedItems: number;
  category: string;
}

export interface ScheduledScan {
  id: string;
  name: string;
  assetGroup: string[];
  scanType: string;
  nextRun: string;
}

export interface ScanRecord {
  id: string;
  timestamp: string;
  assetName: string;
  assetType: string;
  status: 'completed' | 'failed' | 'running';
  score: number;
  issues: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}