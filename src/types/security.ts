/**
 * CERT Security Workspace 도메인 타입.
 *
 * 모든 고객 데이터 레코드는 테넌트 경계를 증명할 수 있도록
 * `tenantId`와 `organizationId`를 필수로 가진다.
 */

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type VulnerabilityStatus = 'VULNERABLE' | 'SAFE' | 'MANUAL';

export type AssetOs = 'Linux' | 'Windows' | 'Kubernetes';

export type AssetEnvironment = 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT' | 'DR';

export type AssetStatus = 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';

export type IsmsDomain = '1.관리체계' | '2.보호대책' | '3.개인정보';

export type IsmsStatus = 'Y' | 'P' | 'N' | 'NA';

export type RiskTreatmentStatus = 'IDENTIFIED' | 'PLANNED' | 'IN_PROGRESS' | 'ACCEPTED' | 'MITIGATED';

export interface TenantIdentity {
  tenantId: string;
  organizationId: string;
  organizationName: string;
  plan: 'FREE' | 'PRO' | 'ENTERPRISE';
}

export interface Asset {
  id: string;
  tenantId: string;
  organizationId: string;
  hostname: string;
  ip: string;
  osType: AssetOs;
  osVersion: string;
  environment: AssetEnvironment;
  tags: string[];
  securityScore: number;
  lastScanAt: string | null;
  status: AssetStatus;
  createdAt: string;
  updatedAt: string;
}

export interface VulnerabilityItem {
  id: string;
  tenantId: string;
  organizationId: string;
  assetId: string;
  code: string;
  category: string;
  title: string;
  severity: Severity;
  status: VulnerabilityStatus;
  kisaCriteria: string;
  evidence: string;
  remediationCmd: string;
  impact: string;
  detectedAt: string;
  resolvedAt: string | null;
  scanId: string;
}

export interface IsmsChecklistItem {
  id: string;
  tenantId: string;
  organizationId: string;
  domain: IsmsDomain;
  controlNo: string;
  title: string;
  question: string;
  status: IsmsStatus;
  evidenceMemo: string;
  owner: string;
  riskScore: number;
  actionPlan: string;
  soaJustification: string;
  updatedAt: string;
}

export interface RiskItem {
  id: string;
  tenantId: string;
  organizationId: string;
  assetId: string;
  title: string;
  assetValue: number;
  threatLikelihood: number;
  vulnerabilityLevel: number;
  dor: number;
  doaExceeded: boolean;
  treatmentPlan: string;
  owner: string;
  status: RiskTreatmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeyRecord {
  id: string;
  tenantId: string;
  organizationId: string;
  label: string;
  value: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface ScanMeta {
  hostname: string;
  ip: string;
  os: string;
  scannedAt: string;
  scriptVersion: string;
}

export interface ParsedVulnerability {
  code: string;
  category: string;
  title: string;
  severity: Severity;
  status: VulnerabilityStatus;
  evidence: string;
  remediation: string;
}

export interface ScanParseResult {
  meta: ScanMeta;
  results: ParsedVulnerability[];
  tenantId: string;
  organizationId: string;
}

export interface SecuritySettings {
  doaThreshold: number;
  riskAppetite: string;
}

export interface SecurityState {
  version: 1;
  tenant: TenantIdentity;
  assets: Asset[];
  vulnerabilities: VulnerabilityItem[];
  checklist: IsmsChecklistItem[];
  risks: RiskItem[];
  apiKeys: ApiKeyRecord[];
  settings: SecuritySettings;
  lastUpdated: string;
}

export interface AssetInput {
  hostname: string;
  ip: string;
  osType: AssetOs;
  osVersion?: string;
  environment: AssetEnvironment;
  tags: string[];
}

export interface ChecklistPatch {
  status?: IsmsStatus;
  evidenceMemo?: string;
  owner?: string;
  riskScore?: number;
  actionPlan?: string;
  soaJustification?: string;
}

export interface IngestScanInput {
  assetId: string;
  meta: ScanMeta;
  results: ParsedVulnerability[];
}

export interface CopilotPriority {
  rank: number;
  assetHostname: string;
  code: string;
  title: string;
  severity: Severity;
  reason: string;
}

export interface CopilotRecommendation {
  controlNo: string;
  title: string;
  status: IsmsStatus;
  action: string;
}

export interface CopilotAnswer {
  summary: string;
  priorities: CopilotPriority[];
  recommendations: CopilotRecommendation[];
  narrative: string | null;
  source: 'gemini' | 'local-model' | 'rule-based';
  generatedAt: string;
}

export interface CopilotContextPayload {
  assets: Array<{ hostname: string; osType: AssetOs; environment: AssetEnvironment; securityScore: number }>;
  vulnerabilities: Array<{
    code: string;
    title: string;
    severity: Severity;
    assetHostname: string;
    status: VulnerabilityStatus;
  }>;
  checklistGaps: Array<{ controlNo: string; title: string; status: IsmsStatus; riskScore: number }>;
  readiness: number;
}

export interface ApiErrorBody {
  message?: string;
  error?: string;
  issues?: Array<{ path: string; message: string }>;
}
