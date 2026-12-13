/**
 * 서버 정규화 모델 ↔ 클라이언트 워크스페이스 타입 변환 레이어.
 *
 * 이원화 해소의 핵심: 보고서·Gap·위험·체크리스트 패널이 서버 모델
 * (RiskAssessmentItem, GapAnalysis/ISMSControl, Vulnerability)을
 * 클라이언트 타입(RiskItem, IsmsChecklistItem, VulnerabilityItem)으로
 * 변환해 소비할 수 있게 한다. 변환 규칙은 이 파일 한 곳에만 둔다.
 *
 * - ID 체계: 클라이언트는 `risk_<uuid>` 형태, 서버는 cuid.
 *   toClientId/toServerId로 가역 변환한다(접두사는 이미 붙은 경우 유지).
 * - 산식 3종:
 *   1) 위험도(DoR) — 클라이언트 1~5 × 1~5 × 1~5(최대 125),
 *      서버 자산가치(CIA 합 3~9) × 가능성 × 심각도(최대 225).
 *      스케일을 선형 변환(클라이언트 1~5 ↔ 서버 3~9)한 뒤
 *      각 엔진의 산식으로 재계산한다(값을 그대로 복사하지 않는다).
 *   2) 자산 점수 — 클라이언트 감점식(100 - 심각도 가중치 합),
 *      서버 비율식(양호 가중치 / 판정 가중치 × 100, diagnosis-core와 동일).
 *      serverAssetScore가 서버 산식을 그대로 재현한다.
 *   3) ISMS 준비율 — 양쪽 모두 (이행 + 부분×0.5) / (전체 - 해당없음)으로 동일.
 *      calculateIsmsReadiness를 그대로 재사용한다.
 */

import { calculateDor, calculateIsmsReadiness, clamp } from '@/lib/security-utils';
import type {
  IsmsChecklistItem,
  IsmsDomain,
  IsmsStatus,
  RiskItem,
  RiskTreatmentStatus,
  Severity,
  VulnerabilityItem,
} from '@/types/security';

// ---------------------------------------------------------------------------
// ID 체계 변환
// ---------------------------------------------------------------------------

/** 서버 cuid → 클라이언트 ID (`risk_<cuid>`). 이미 접두사가 있으면 그대로 둔다. */
export function toClientId(serverId: string, prefix: string): string {
  return serverId.startsWith(`${prefix}_`) ? serverId : `${prefix}_${serverId}`;
}

/** 클라이언트 ID → 서버 cuid (`risk_<cuid>` → `<cuid>`). 접두사가 없으면 그대로 둔다. */
export function toServerId(clientId: string, prefix: string): string {
  return clientId.startsWith(`${prefix}_`) ? clientId.slice(prefix.length + 1) : clientId;
}

/**
 * 서버 자산 목록으로 serverId → clientId 맵을 만든다.
 * 클라이언트 스토어 자산(`asset_<uuid>`)과 서버 자산(cuid)이 섞여 있을 때
 * 위험·취약점의 assetId 참조를 클라이언트 ID 기준으로 맞추는 용도.
 */
export function buildAssetIdMap(
  pairs: Array<{ serverId: string; clientId?: string }>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const pair of pairs) {
    map.set(pair.serverId, pair.clientId && pair.clientId.startsWith('asset_') ? pair.clientId : toClientId(pair.serverId, 'asset'));
  }
  return map;
}

// ---------------------------------------------------------------------------
// 위험 (RiskAssessmentItem ↔ RiskItem)
// ---------------------------------------------------------------------------

export interface ServerRiskRow {
  id: string;
  assetId?: string | null;
  organizationId?: string | null;
  title: string;
  category?: string | null;
  assetValue: number;
  threatLikelihood: number;
  vulnerabilitySeverity: number;
  dor: number;
  doa?: number;
  status: string;
  treatment?: string | null;
  note?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServerRiskPayload {
  title: string;
  assetId?: string;
  organizationId?: string;
  confidentiality: number;
  integrity: number;
  availability: number;
  assetValue: number;
  threatLikelihood: number;
  vulnerabilitySeverity: number;
  doa?: number;
  status?: string;
  treatment?: string;
  note?: string;
}

export interface ConvertContext {
  tenantId: string;
  organizationId: string;
  /** 서버 자산 cuid → 클라이언트 자산 ID */
  assetIdMap?: Map<string, string>;
}

const SERVER_RISK_STATUS: Record<string, RiskTreatmentStatus> = {
  ACCEPTED: 'ACCEPTED',
  MITIGATED: 'MITIGATED',
  TRANSFERRED: 'PLANNED',
  OPEN: 'IDENTIFIED',
};

const CLIENT_RISK_STATUS: Partial<Record<RiskTreatmentStatus, string>> = {
  ACCEPTED: 'ACCEPTED',
  MITIGATED: 'MITIGATED',
};

/** 서버 자산가치(3~9) → 클라이언트(1~5) 선형 변환 */
export function serverAssetValueToClient(serverAssetValue: number): number {
  return clamp(Math.round((clamp(serverAssetValue, 3, 9) / 9) * 5), 1, 5);
}

/** 클라이언트 자산가치(1~5) → 서버(3~9) 선형 변환 */
export function clientAssetValueToServer(clientAssetValue: number): number {
  return clamp(Math.round((clamp(clientAssetValue, 1, 5) / 5) * 9), 3, 9);
}

/** 서버 산식 DoR = 자산가치 × 위협 가능성 × 취약점 심각도 */
export function serverDor(assetValue: number, threatLikelihood: number, vulnerabilitySeverity: number): number {
  return clamp(assetValue, 3, 9) * clamp(threatLikelihood, 1, 5) * clamp(vulnerabilitySeverity, 1, 5);
}

function parseOwnerFromNote(note: string | null | undefined): { owner: string; treatmentPlan: string } {
  const text = note ?? '';
  const match = text.match(/^담당자:\s*(.+)$/m);
  if (!match) return { owner: '', treatmentPlan: text };
  return { owner: match[1].trim(), treatmentPlan: text.replace(match[0], '').trim() };
}

/** 서버 RiskAssessmentItem 행 → 클라이언트 RiskItem (산식은 클라이언트 엔진으로 재계산) */
export function serverRiskToClient(row: ServerRiskRow, ctx: ConvertContext): RiskItem {
  const assetValue = serverAssetValueToClient(row.assetValue);
  const threatLikelihood = clamp(row.threatLikelihood, 1, 5);
  const vulnerabilityLevel = clamp(row.vulnerabilitySeverity, 1, 5);
  const { owner, treatmentPlan } = parseOwnerFromNote(row.note);
  const serverAssetId = row.assetId ?? '';
  return {
    id: toClientId(row.id, 'risk'),
    tenantId: ctx.tenantId,
    organizationId: row.organizationId ?? ctx.organizationId,
    assetId: serverAssetId ? (ctx.assetIdMap?.get(serverAssetId) ?? toClientId(serverAssetId, 'asset')) : '',
    title: row.title,
    assetValue,
    threatLikelihood,
    vulnerabilityLevel,
    dor: calculateDor(assetValue, threatLikelihood, vulnerabilityLevel),
    doaExceeded: typeof row.doa === 'number' ? row.dor > row.doa : false,
    treatmentPlan,
    owner,
    status: SERVER_RISK_STATUS[row.status] ?? 'IDENTIFIED',
    createdAt: row.createdAt ?? '',
    updatedAt: row.updatedAt ?? row.createdAt ?? '',
  };
}

/** 클라이언트 RiskItem → 서버 생성/수정 페이로드 (산식은 서버 엔진으로 재계산) */
export function clientRiskToServer(item: RiskItem, organizationId?: string): ServerRiskPayload {
  const assetValue = clientAssetValueToServer(item.assetValue);
  const cia = clamp(Math.round(assetValue / 3), 1, 3);
  const serverAssetId = item.assetId ? toServerId(item.assetId, 'asset') : '';
  const noteParts = [item.owner ? `담당자: ${item.owner}` : '', item.treatmentPlan].filter(Boolean);
  return {
    title: item.title,
    ...(serverAssetId ? { assetId: serverAssetId } : {}),
    ...(organizationId ? { organizationId } : {}),
    confidentiality: cia,
    integrity: cia,
    availability: cia,
    assetValue,
    threatLikelihood: clamp(Math.round(item.threatLikelihood), 1, 5),
    vulnerabilitySeverity: clamp(Math.round(item.vulnerabilityLevel), 1, 5),
    status: CLIENT_RISK_STATUS[item.status] ?? 'OPEN',
    ...(item.status === 'ACCEPTED' ? { treatment: 'ACCEPT' } : {}),
    ...(item.status === 'MITIGATED' ? { treatment: 'MITIGATE' } : {}),
    ...(noteParts.length ? { note: noteParts.join('\n') } : {}),
  };
}

// ---------------------------------------------------------------------------
// Gap/체크리스트 (ISMSControl + GapAnalysis ↔ IsmsChecklistItem)
// ---------------------------------------------------------------------------

export interface ServerGapRecord {
  status?: string | null;
  evidenceRecords?: string | null;
  evidence?: string | null;
  assessment?: string | null;
  remediation?: string | null;
  managerName?: string | null;
  interviewee?: string | null;
  score?: number | null;
  updatedAt?: string;
}

/** GET /api/gap 응답 행: ISMSControl + gap 레코드 */
export interface ServerGapItemRow {
  id: string;
  code?: string;
  domain?: string;
  ismsDomain?: string;
  title?: string;
  objective?: string | null;
  requirement?: string | null;
  gap?: ServerGapRecord | null;
}

const SERVER_DOMAIN_TO_CLIENT: Record<string, IsmsDomain> = {
  MANAGEMENT: '1.관리체계',
  PROTECTION: '2.보호대책',
  PERSONAL_INFO: '3.개인정보',
};

const CLIENT_DOMAINS: readonly string[] = ['1.관리체계', '2.보호대책', '3.개인정보'];

function isIsmsStatus(value: string | null | undefined): value is IsmsStatus {
  return value === 'Y' || value === 'P' || value === 'N' || value === 'NA';
}

function defaultRiskScore(status: IsmsStatus): number {
  return status === 'Y' ? 1 : status === 'P' ? 3 : status === 'NA' ? 0 : 5;
}

/**
 * 서버 Gap 행 → 클라이언트 IsmsChecklistItem.
 * id에는 서버 통제항목 id(complianceItemId)를 그대로 실어 서버 모드에서
 * 저장 요청에 그대로 사용할 수 있게 한다.
 */
export function serverGapToChecklistItem(row: ServerGapItemRow, ctx: ConvertContext): IsmsChecklistItem {
  const gap = row.gap ?? null;
  const status: IsmsStatus = isIsmsStatus(gap?.status) ? gap.status : 'N';
  const domain: IsmsDomain =
    (row.ismsDomain && SERVER_DOMAIN_TO_CLIENT[row.ismsDomain]) ||
    (row.domain && CLIENT_DOMAINS.includes(row.domain) ? (row.domain as IsmsDomain) : '2.보호대책');
  return {
    id: row.id,
    tenantId: ctx.tenantId,
    organizationId: ctx.organizationId,
    domain,
    controlNo: row.code ?? row.id,
    title: row.title ?? '',
    question: row.requirement ?? row.objective ?? '',
    status,
    evidenceMemo: gap?.evidenceRecords ?? gap?.evidence ?? '',
    owner: gap?.managerName ?? gap?.interviewee ?? '',
    riskScore: defaultRiskScore(status),
    actionPlan: gap?.remediation ?? '',
    soaJustification: gap?.assessment ?? '',
    assetIds: [],
    updatedAt: gap?.updatedAt ?? '',
  };
}

export interface ServerGapPayload {
  complianceItemId: string;
  status: IsmsStatus;
  evidenceRecords?: string;
  assessment?: string;
  remediation?: string;
  managerName?: string;
}

/** 클라이언트 IsmsChecklistItem → POST /api/gap 페이로드 */
export function clientChecklistToGapPayload(item: IsmsChecklistItem, complianceItemId?: string): ServerGapPayload {
  return {
    complianceItemId: complianceItemId ?? item.id,
    status: item.status,
    ...(item.evidenceMemo ? { evidenceRecords: item.evidenceMemo } : {}),
    ...(item.soaJustification ? { assessment: item.soaJustification } : {}),
    ...(item.actionPlan ? { remediation: item.actionPlan } : {}),
    ...(item.owner ? { managerName: item.owner } : {}),
  };
}

// ---------------------------------------------------------------------------
// 취약점 (Vulnerability ↔ VulnerabilityItem) 및 자산 점수 산식
// ---------------------------------------------------------------------------

/** 서버 diagnosis-core와 동일한 심각도 가중치 */
export const SERVER_SEVERITY_WEIGHT: Record<Severity, number> = {
  CRITICAL: 10,
  HIGH: 7,
  MEDIUM: 4,
  LOW: 1,
};

/**
 * 서버 비율식 자산 점수: 양호 가중치 / 판정 가중치 × 100.
 * 판정 항목이 없으면 null(미진단) — 클라이언트 감점식과 달리 가짜 100점을 만들지 않는다.
 */
export function serverAssetScore(
  items: Array<{ severity: Severity; status: string }>,
): number | null {
  const judged = items.filter((item) => item.status === 'SAFE' || item.status === 'VULNERABLE');
  if (judged.length === 0) return null;
  const total = judged.reduce((sum, item) => sum + SERVER_SEVERITY_WEIGHT[item.severity], 0);
  const safe = judged
    .filter((item) => item.status === 'SAFE')
    .reduce((sum, item) => sum + SERVER_SEVERITY_WEIGHT[item.severity], 0);
  return Math.round((safe / total) * 100);
}

export interface ServerVulnerabilityRow {
  id: string;
  scanUploadId?: string;
  title?: string;
  description?: string | null;
  impact?: string | null;
  recommendation?: string | null;
  severity: string;
  assetName?: string | null;
  remediationStatus?: string;
  createdAt?: string;
}

const SEVERITIES: readonly string[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

function serverSeverity(value: string): Severity {
  const upper = value.toUpperCase();
  return (SEVERITIES.includes(upper) ? upper : 'MEDIUM') as Severity;
}

/** 서버 Vulnerability 행 → 클라이언트 VulnerabilityItem */
export function serverVulnerabilityToClient(
  row: ServerVulnerabilityRow,
  ctx: ConvertContext & { assetIdByName?: Map<string, string> },
): VulnerabilityItem {
  const codeMatch = (row.title ?? '').match(/^\[([^\]]+)\]\s*/);
  const completed = row.remediationStatus === 'COMPLETED' || row.remediationStatus === 'MITIGATED';
  const assetClientId = row.assetName ? ctx.assetIdByName?.get(row.assetName) : undefined;
  return {
    id: toClientId(row.id, 'vuln'),
    tenantId: ctx.tenantId,
    organizationId: ctx.organizationId,
    assetId: assetClientId ?? (row.assetName ? toClientId(row.assetName, 'asset') : ''),
    code: codeMatch?.[1] ?? row.id,
    category: row.assetName ?? '',
    title: codeMatch ? (row.title ?? '').slice(codeMatch[0].length) : (row.title ?? ''),
    severity: serverSeverity(row.severity),
    status: completed ? 'SAFE' : 'VULNERABLE',
    kisaCriteria: '',
    evidence: row.description ?? '',
    remediationCmd: row.recommendation ?? '',
    impact: row.impact ?? '',
    detectedAt: row.createdAt ?? '',
    resolvedAt: completed ? (row.createdAt ?? null) : null,
    scanId: row.scanUploadId ?? '',
  };
}

/** ISMS 준비율 — 서버 /api/gap/summary와 동일한 산식(calculateIsmsReadiness 재사용) */
export function readinessOf(items: IsmsChecklistItem[]): number {
  return calculateIsmsReadiness(items);
}
