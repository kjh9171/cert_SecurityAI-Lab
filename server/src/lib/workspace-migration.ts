// 기존 보안 워크스페이스(JSON) → 서버 테이블 이관 계획 계산(DB 접근 없는 순수 함수)
import { normalizeKind, type AssetKind, type Severity } from './diagnosis-catalog.js'; // 유형 표준화

export interface PlannedFinding { title: string; severity: string; description: string; recommendation: string } // 이관할 취약점
export interface PlannedAsset { sourceId: string; name: string; address: string; os: string; kind: AssetKind; score: number | null; counts: Record<Severity, number>; findings: PlannedFinding[] } // 이관할 자산

type Json = Record<string, unknown>; // JSON 객체
const list = (v: unknown): Json[] => (Array.isArray(v) ? v.filter((x): x is Json => typeof x === 'object' && x !== null) : []); // 객체 배열만 추출
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : ''); // 문자열만 허용
const WEIGHT: Record<Severity, number> = { CRITICAL: 10, HIGH: 7, MEDIUM: 4, LOW: 1 }; // 신규 진단과 같은 가중치

export function planMigration(payload: unknown): { assets: PlannedAsset[]; skippedDemo: number } { // 이관 대상 산출
  const root = (typeof payload === 'object' && payload ? payload : {}) as Json; // 잘못된 입력 방어
  const vulns = list(root.vulnerabilities); // 전체 취약점
  const assets: PlannedAsset[] = []; // 결과
  let skippedDemo = 0; // 제외한 데모 자산 수
  for (const asset of list(root.assets)) { // 자산별 처리
    const sourceId = text(asset.id); // 원본 식별자
    const name = text(asset.hostname); // 호스트명
    if (!sourceId || !name) continue; // 식별 불가 항목 제외
    const own = vulns.filter((v) => v.assetId === sourceId); // 이 자산의 항목
    if (own.some((v) => v.scanId === 'demo-scan')) { skippedDemo++; continue; } // 데모 데이터는 이관하지 않음
    const counts: Record<Severity, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 }; // 심각도별 취약 수
    const findings: PlannedFinding[] = []; // 취약 목록
    let total = 0; // 판정 가중치 합
    let safe = 0; // 양호 가중치 합
    for (const v of own) { // 항목 순회
      const severity = (text(v.severity) in WEIGHT ? text(v.severity) : 'MEDIUM') as Severity; // 알 수 없는 값은 보통
      if (v.status !== 'SAFE' && v.status !== 'VULNERABLE') continue; // 수동 점검 대기는 점수 제외
      total += WEIGHT[severity]; // 분모 누적
      if (v.status === 'SAFE') { safe += WEIGHT[severity]; continue; } // 양호
      counts[severity]++; // 취약 계수
      findings.push({ title: `[${text(v.code)}] ${text(v.title)}`, severity: severity.toLowerCase(), description: text(v.evidence), recommendation: text(v.remediationCmd) }); // 기존 보고서 형태
    } // 항목 끝
    const os = [text(asset.osType), text(asset.osVersion)].filter(Boolean).join(' '); // OS 표기
    assets.push({ sourceId, name, address: text(asset.ip) || '미입력', os, kind: normalizeKind(text(asset.osType), os), score: total ? Math.round((safe / total) * 100) : null, counts, findings }); // 계획 추가
  } // 자산 끝
  return { assets, skippedDemo }; // 계획 반환
} // 계획 끝

// ---------------------------------------------------------------------------
// 위험·체크리스트·승인 이관 계획 (자산 이관과 같은 순수 함수 패턴)
// 클라이언트 스케일(자산가치 1~5) → 서버 스케일(CIA 합계 3~9) 변환은
// src/lib/security-converters.ts와 동일 규칙을 쓴다.
// ---------------------------------------------------------------------------

const num = (v: unknown, fallback: number): number => { const n = typeof v === 'number' ? v : Number(v); return Number.isFinite(n) ? n : fallback; };
const clampInt = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, Math.round(v)));
const dateOrNull = (v: unknown): string | null => { if (typeof v !== 'string' || !v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString(); };

export interface PlannedRisk {
  sourceId: string;
  assetSourceId: string;
  title: string;
  confidentiality: number;
  integrity: number;
  availability: number;
  assetValue: number;
  threatLikelihood: number;
  vulnerabilitySeverity: number;
  dor: number;
  doa: number;
  status: string;
  treatment: string | null;
  note: string | null;
}

/** payload.risks(RiskItem[]) → RiskAssessmentItem 생성 데이터 계획 */
export function planRiskMigration(payload: unknown, doa = 36): { risks: PlannedRisk[]; skipped: number } {
  const root = (typeof payload === 'object' && payload ? payload : {}) as Json;
  const risks: PlannedRisk[] = [];
  let skipped = 0;
  for (const risk of list(root.risks)) {
    const title = text(risk.title);
    if (!title) { skipped++; continue; }
    const assetValue = clampInt((clampInt(num(risk.assetValue, 3), 1, 5) / 5) * 9, 3, 9);
    const cia = clampInt(assetValue / 3, 1, 3);
    const threatLikelihood = clampInt(num(risk.threatLikelihood, 1), 1, 5);
    const vulnerabilitySeverity = clampInt(num(risk.vulnerabilityLevel ?? risk.vulnerabilitySeverity, 1), 1, 5);
    const status = risk.status === 'ACCEPTED' ? 'ACCEPTED' : risk.status === 'MITIGATED' ? 'MITIGATED' : 'OPEN';
    const noteParts = [text(risk.owner) ? `담당자: ${text(risk.owner)}` : '', text(risk.treatmentPlan)].filter(Boolean);
    risks.push({
      sourceId: text(risk.id),
      assetSourceId: text(risk.assetId),
      title,
      confidentiality: cia,
      integrity: cia,
      availability: cia,
      assetValue,
      threatLikelihood,
      vulnerabilitySeverity,
      dor: assetValue * threatLikelihood * vulnerabilitySeverity,
      doa,
      status,
      treatment: status === 'ACCEPTED' ? 'ACCEPT' : status === 'MITIGATED' ? 'MITIGATE' : null,
      note: noteParts.length ? noteParts.join('\n') : null,
    });
  }
  return { risks, skipped };
}

export interface PlannedGap {
  controlNo: string;
  complianceItemId: string;
  status: string;
  score: number;
  evidenceRecords: string | null;
  assessment: string | null;
  remediation: string | null;
  managerName: string | null;
}

const GAP_STATUSES = new Set(['Y', 'P', 'N', 'NA']);

/**
 * payload.checklist(IsmsChecklistItem[]) → GapAnalysis upsert 데이터 계획.
 * controlIdByNo: 클라이언트 controlNo('2.5.1') → 서버 ISMSControl.id 매핑.
 * 매핑이 없는 항목은 건너뛰고 skippedUnmapped로 센다.
 */
export function planChecklistMigration(
  payload: unknown,
  controlIdByNo: Record<string, string>,
): { gaps: PlannedGap[]; skipped: number; skippedUnmapped: number } {
  const root = (typeof payload === 'object' && payload ? payload : {}) as Json;
  const gaps: PlannedGap[] = [];
  let skipped = 0;
  let skippedUnmapped = 0;
  for (const item of list(root.checklist)) {
    const status = text(item.status);
    const controlNo = text(item.controlNo);
    if (!GAP_STATUSES.has(status) || !controlNo) { skipped++; continue; }
    const complianceItemId = controlIdByNo[controlNo];
    if (!complianceItemId) { skippedUnmapped++; continue; }
    gaps.push({
      controlNo,
      complianceItemId,
      status,
      score: status === 'Y' ? 100 : status === 'P' ? 50 : 0,
      evidenceRecords: text(item.evidenceMemo) || null,
      assessment: text(item.soaJustification) || null,
      remediation: text(item.actionPlan) || null,
      managerName: text(item.owner) || null,
    });
  }
  return { gaps, skipped, skippedUnmapped };
}

export interface PlannedApproval {
  sourceId: string;
  kind: string;
  title: string;
  description: string;
  assetSourceId: string | null;
  scanId: string | null;
  status: string;
  requestedBy: string;
  requestedAt: string;
  decidedBy: string | null;
  decidedAt: string | null;
  decisionNote: string;
}

const APPROVAL_KINDS = new Set(['INITIAL_DIAGNOSIS', 'REPORT_PUBLISH', 'RE_DIAGNOSIS', 'RISK_TREATMENT']);
const APPROVAL_STATUSES = new Set(['PENDING', 'APPROVED', 'REJECTED']);

/** payload.approvals(ApprovalRequest[]) → ApprovalRequest 생성 데이터 계획 */
export function planApprovalMigration(payload: unknown): { approvals: PlannedApproval[]; skipped: number } {
  const root = (typeof payload === 'object' && payload ? payload : {}) as Json;
  const approvals: PlannedApproval[] = [];
  let skipped = 0;
  for (const approval of list(root.approvals)) {
    const kind = text(approval.kind);
    const status = text(approval.status);
    const title = text(approval.title);
    const requestedAt = dateOrNull(approval.requestedAt);
    if (!APPROVAL_KINDS.has(kind) || !APPROVAL_STATUSES.has(status) || !title || !requestedAt) { skipped++; continue; }
    approvals.push({
      sourceId: text(approval.id),
      kind,
      title,
      description: text(approval.description),
      assetSourceId: text(approval.assetId) || null,
      scanId: text(approval.scanId) || null,
      status,
      requestedBy: text(approval.requestedBy) || 'system',
      requestedAt,
      decidedBy: text(approval.decidedBy) || null,
      decidedAt: dateOrNull(approval.decidedAt),
      decisionNote: text(approval.decisionNote),
    });
  }
  return { approvals, skipped };
}
