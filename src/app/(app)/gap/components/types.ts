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
  revertedBy?: string | null;
  revertedAt?: string | null;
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

// ============================================================
// NEW: Enhanced Interactive Types
// ============================================================

export type FilterStatus = 'all' | 'Y' | 'P' | 'N' | 'NA' | 'unassessed';

export interface StatCardConfig {
  key: FilterStatus;
  label: string;
  count: number;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: React.ReactNode;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  color: string;
  domain?: string;
  area?: string;
}

export interface RingChartProps {
  complianceRate: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
}

export interface DomainBarChartProps {
  data: ChartDataPoint[];
  height?: number;
  showGrid?: boolean;
}

export interface AreaRadarChartProps {
  data: ChartDataPoint[];
  height?: number;
}

export interface AIGuideResponse {
  text: string;
  source: 'ai' | 'fallback';
  w1hTemplate?: W1HTemplate;
}

export interface W1HTemplate {
  who: string;
  when: string;
  where: string;
  what: string;
  why: string;
  how: string;
  evidenceFiles: string[];
}

export interface UtilityBarProps {
  currentIndex: number;
  totalItems: number;
  hasChanges: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSave: () => void;
  saving?: boolean;
  disabled?: boolean;
}

export interface FilterState {
  status: FilterStatus;
  domain: string;
  search: string;
}

export interface DetailTabConfig {
  key: ActiveTab;
  label: string;
  icon: React.ReactNode;
  description: string;
}