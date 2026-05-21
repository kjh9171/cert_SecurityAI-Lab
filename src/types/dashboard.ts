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
  active_assets?: number;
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
  description: string; // 비전문가 대상 한글 설명
  impact?: string; // 영향 설명
  recommendation?: string; // 권장 조치
  effort?: 'low' | 'medium' | 'high'; // 난이도
  estimatedTime?: string; // 예상 소요 시간 (예: "30 분")
  assets: string[]; // 영향 받는 자산 목록
  severity: 'critical' | 'high' | 'medium' | 'low';
  isOnboarding?: boolean;
}

export interface AssetTimeline {
  id: string;
  name: string;
  type: string;
  address: string;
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
  cveId: string;
  title: string;
  description: string; // 비전문가 대상 한글 설명
  impact: string; // 영향 설명
  recommendation: string; // 권장 조치
  effort: 'low' | 'medium' | 'high'; // 난이도
  estimatedTime: string; // 예상 소요 시간 (예: "30분")
  assets: string[]; // 영향 받는 자산 목록
  severity: 'critical' | 'high' | 'medium' | 'low';
}