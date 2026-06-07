// Gap Analysis Types - Shared types for gap page components

export interface GapData {
  id: string;
  status: string;
  operationStatus: string | null;
  certType: string | null;
  operationDetail: string | null;
  relatedDocs: string | null;
  evidenceRecords: string | null;
  evidence: string | null;
  assessment: string | null;
  remediation: string | null;
  relatedEvidence: string | null;
  interviewee: string | null;
  score: number;
  managerName: string | null;
  reviewDate: string | null;
}

export interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  description: string | null;
  requirement: string | null;
  objective: string | null;
  keyChecks: string | null;
  order: number;
  gap: GapData | null;
}

export interface DomainStat {
  domain: string;
  total: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  score: number;
}

export interface GapSummary {
  year: number;
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  complianceRate: number;
  domainStats: DomainStat[];
  years: number[];
}

export interface ManualItem {
  id: string;
  title: string;
  content: string;
  version: string;
  status: string;
  domain: string | null;
  area: string | null;
  submittedAt: string | null;
  approvedBy: string | null;
  approvedAt: string | null;
  rejectReason: string | null;
  createdAt: string;
  updatedAt: string;
  approver?: { name: string | null; email: string | null } | null;
  versions?: { id: string; version: string; status: string; changeLog: string | null; createdAt: string }[];
}

export interface FinalizationApproval {
  id: string;
  approverName: string;
  approverComment?: string | null;
  approvedAt: string;
}

export interface Finalization {
  id?: string;
  status: string;
  approvedBy?: string | null;
  approvedAt?: string | null;
  approverComment?: string | null;
  approvals?: FinalizationApproval[];
}

export interface FinalizeStats {
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  notAssessed: number;
  complianceRate: number;
}

export type ViewMode = 'summary' | 'write' | 'review';
export type ActiveTab = 'edit' | 'guide' | 'evidence';