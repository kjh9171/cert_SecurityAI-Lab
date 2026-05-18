export type AssetType =
  | 'SERVER_UNIX'
  | 'SERVER_WINDOWS'
  | 'WORKSTATION'
  | 'NETWORK_DEVICE'
  | 'SECURITY_DEVICE'
  | 'CLOUD_AWS'
  | 'CLOUD_AZURE'
  | 'CLOUD_GCP'
  | 'WEB_LOG';

export type AssetTag = 'linux' | 'windows' | 'network';

export type UploadStatus = 'idle' | 'uploading' | 'parsing' | 'analyzing' | 'completed' | 'error';

export type WizardStep = 0 | 1 | 2 | 3 | 4;

export interface OsOption {
  value: string;
  label: string;
  extensions: string[];
}

export interface AssetTypeOption {
  value: AssetType;
  label: string;
  icon: React.ReactNode;
  description: string;
  osOptions: OsOption[];
  scriptType: AssetTag;
}

export interface PastReport {
  id: string;
  title: string;
  status: string;
  riskLevel: string;
  score: number;
  createdAt: string;
}

export interface DiagnosisResult {
  id?: string;
  assetType?: string;
  osType?: string;
  criticalCount?: number;
  highCount?: number;
  mediumCount?: number;
  lowCount?: number;
  zeroDayCount?: number;
  complianceScore?: number;
  findings?: Array<any>;
  metadata?: {
    reportId: string;
    generatedAt: string;
    scanDuration: string;
    assetType: string;
    osType: string;
    totalChecks: number;
    toolVersion: string;
    scanPolicy: string;
  };
  executiveSummary?: {
    totalVulns: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
    complianceScore: number;
    riskLevel: string;
    trend?: string;
    topRisk?: string;
  };
  vulnerabilities?: Array<any>;
  zeroDayVulns?: Array<any>;
  recommendations?: Array<{
    priority: string;
    category: string;
    action: string;
    impact: string;
    affectedSystems?: string[];
    estimatedEffort?: string;
  }>;
}

export interface ScriptInfo {
  file: string;
  version: string;
  lastUpdated: string;
  changelog: string;
  scp: (ip: string) => string;
  cmd: string;
  items: number;
  output: string;
  lang: string;
  versionHistory: Array<{
    version: string;
    date: string;
    changes: string;
  }>;
  checklist?: Array<{
    category: string;
    checks: string[];
  }>;
}
