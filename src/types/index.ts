// types/index.ts

export enum PaymentPlan {
  Free = 'free',
  Pro = 'pro',
  Premium = 'premium'
}

export enum UserRole {
  User = 'user',
  Admin = 'admin'
}

// ============================================================
// Gap Analysis Types
// ============================================================

export type EvaluationType = 'Y' | 'P' | 'N' | 'NA';

export interface GapSummary {
  domain: string;
  area: string;
  totalItems: number;
  yes: number;
  partial: number;
  no: number;
  na: number;
  score: number;
}

export interface GapAnalysisItem {
  id: string;
  domainCode: string;
  domainName: string;
  controlCode: string;
  controlName: string;
  objective: string;
  virtualAsset: boolean;
  keyChecks: string[];
  evaluation: EvaluationType;
  currentStatus: string;
  assessment: string;
  remediation: string;
  evidences: Evidence[];
  interviewees: string[];
  score: number;
}

export interface Evidence {
  id: string;
  name: string;
  type: 'pdf' | 'docx' | 'xlsx' | 'image' | 'link';
  url: string;
  uploadedAt: string;
}

// ============================================================
// Operation Statement Types
// ============================================================

export interface OperationStatementItem {
  id: string;
  status: 'Y' | 'N' | 'NA' | '';
  opDetail: string;
  relDoc: string;
  evidence: string;
}

export interface ISMSControlGroup {
  group: string;
  items: ISMSControlItem[];
}

export interface ISMSControlDomain {
  domain: string;
  groups: ISMSControlGroup[];
}

export interface ISMSControlItem {
  id: string;
  title: string;
  detail: string;
}

// ============================================================
// Admin Management Types
// ============================================================

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  planType: 'FREE' | 'STANDARD' | 'PREMIUM';
  maxDiagnosisCount: number;
  diagnosisCount: number;
  lastLoginAt: string | null;
  createdAt: string;
  isActive: boolean;
}

export interface AdminAsset {
  id: string;
  userId: string;
  name: string;
  type: 'LINUX' | 'WINDOWS' | 'NETWORK';
  os: string;
  ip: string;
  status: 'pending' | 'completed' | 'failed';
  lastScan: string | null;
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  diagnosisCount: number;
  maxDiagnosisCount: number;
  createdAt: string;
}

export interface AdminDiagnosis {
  id: string;
  userId: string;
  assetId: string;
  assetName: string;
  type: 'LINUX' | 'WINDOWS' | 'NETWORK';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  score: number | null;
  critical: number;
  high: number;
  medium: number;
  low: number;
  diagnosisDate: string | null;
  filePath: string | null;
  createdAt: string;
}

export interface AdminReport {
  id: string;
  userId: string;
  assetId: string | null;
  assetName: string | null;
  title: string;
  type: 'VULN_ANALYSIS' | 'GAP_ANALYSIS' | 'OPERATION_STATEMENT';
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  createdAt: string;
  fileUrl: string | null;
}

export interface AdminGapAnalysis {
  id: string;
  userId: string;
  assetId: string | null;
  domain: 'ISMS' | 'ISMS-P' | 'ISMS&ISMS-P';
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  progress: number;
  score: number | null;
  createdAt: string;
}

export interface AdminOperationStatement {
  id: string;
  userId: string;
  domain: 'ISMS' | 'ISMS-P' | 'ISMS&ISMS-P';
  completionRate: number;
  lastUpdated: string;
}

export interface AdminInquiry {
  id: string;
  userId: string;
  userName: string;
  email: string;
  subject: string;
  content: string;
  status: 'NEW' | 'REPLYING' | 'REPLIED' | 'CLOSED';
  priority: 'LOW' | 'NORMAL' | 'MEDIUM' | 'HIGH';
  createdAt: string;
  repliedAt: string | null;
}

export interface AdminAnnouncement {
  id: string;
  title: string;
  content: string;
  priority: 'LOW' | 'NORMAL' | 'MEDIUM' | 'HIGH';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  publishedAt: string | null;
  views: number;
  createdAt: string;
}

export interface AdminLog {
  id: string;
  userId: string | null;
  userName: string | null;
  actionType: 'LOGIN' | 'LOGOUT' | 'NAVIGATE' | 'BUTTON_CLICK' | 'SUBMIT_BUTTON' | 'FILE_UPLOAD' | 'FILE_DOWNLOAD' | 'DIAGNOSIS_START' | 'DIAGNOSIS_COMPLETE' | 'REPORT_GENERATE' | 'GAP_ANALYSIS_START' | 'GAP_ANALYSIS_COMPLETE';
  targetResource: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminScript {
  id: string;
  name: string;
  description: string;
  osType: string;
  category: string;
  content: string;
  isActive: boolean;
  version: string;
  lastUpdated: string;
  createdAt: string;
}
