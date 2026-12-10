/**
 * Phase 5a — 위험평가 엔진.
 *
 * DoR(Degree of Risk) = 자산가치(CIA 합계 3-9) × 위협 발생 가능성(1-5) × 취약점 심각도(1-5)
 * DoA(Degree of Acceptable Risk, 기본 36)를 초과하면 보호대책 선정 대상.
 * 잔여위험은 보호대책(컨트롤) 적용 후 취약점 심각도를 재평가하여 산출한다.
 * 모든 계산은 순수 함수 — 외부 의존 없음.
 */

export interface CIAInput {
  confidentiality?: unknown;
  integrity?: unknown;
  availability?: unknown;
}

export interface RiskInput {
  assetValue?: unknown; // 직접 지정 시 3-9로 클램프
  confidentiality?: unknown;
  integrity?: unknown;
  availability?: unknown;
  threatLikelihood?: unknown; // 1-5
  vulnerabilitySeverity?: unknown; // 1-5
  doa?: unknown; // 선택 — 직접 지정 DoA
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export const DEFAULT_DOA = 36;

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

/** CIA 점수 1-3 개별 클램프, 합계(3-9) 반환 */
export function ciaTotal(input: CIAInput): { confidentiality: number; integrity: number; availability: number; total: number } {
  const confidentiality = clampInt(input.confidentiality, 1, 3, 1);
  const integrity = clampInt(input.integrity, 1, 3, 1);
  const availability = clampInt(input.availability, 1, 3, 1);
  return { confidentiality, integrity, availability, total: confidentiality + integrity + availability };
}

/** 자산가치 결정 — assetValue 직접 지정 우선, 없으면 CIA 합계 */
export function resolveAssetValue(input: RiskInput): number {
  if (input.assetValue !== undefined && input.assetValue !== null) {
    return clampInt(input.assetValue, 3, 9, 3);
  }
  return ciaTotal(input).total;
}

export function resolveDoA(input: RiskInput): number {
  return clampInt(input.doa, 1, 225, DEFAULT_DOA);
}

export function computeDoR(input: RiskInput): number {
  const assetValue = resolveAssetValue(input);
  const threatLikelihood = clampInt(input.threatLikelihood, 1, 5, 1);
  const vulnerabilitySeverity = clampInt(input.vulnerabilitySeverity, 1, 5, 1);
  return assetValue * threatLikelihood * vulnerabilitySeverity;
}

/** DoA 대비 비율로 등급 산정 */
export function riskLevel(dor: number, doa: number = DEFAULT_DOA): RiskLevel {
  const ratio = doa > 0 ? dor / doa : Infinity;
  if (ratio <= 0.5) return 'LOW';
  if (ratio <= 1) return 'MEDIUM';
  if (ratio <= 2) return 'HIGH';
  return 'CRITICAL';
}

export function exceedsDoA(dor: number, doa: number = DEFAULT_DOA): boolean {
  return dor > doa;
}

export interface RiskEvaluation {
  assetValue: number;
  confidentiality: number;
  integrity: number;
  availability: number;
  threatLikelihood: number;
  vulnerabilitySeverity: number;
  dor: number;
  doa: number;
  exceedsDoA: boolean;
  level: RiskLevel;
  /** DoA 초과 시 권장 처리전략 힌트 */
  treatmentHint: 'ACCEPT' | 'MITIGATE';
}

/** 입력 → 평가 결과 (DB 저장 전 검증/표시에 사용) */
export function evaluateRisk(input: RiskInput): RiskEvaluation {
  const cia = ciaTotal(input);
  const assetValue = resolveAssetValue(input);
  const threatLikelihood = clampInt(input.threatLikelihood, 1, 5, 1);
  const vulnerabilitySeverity = clampInt(input.vulnerabilitySeverity, 1, 5, 1);
  const doa = resolveDoA(input);
  const dor = assetValue * threatLikelihood * vulnerabilitySeverity;
  const exceeds = exceedsDoA(dor, doa);
  return {
    assetValue,
    confidentiality: cia.confidentiality,
    integrity: cia.integrity,
    availability: cia.availability,
    threatLikelihood,
    vulnerabilitySeverity,
    dor,
    doa,
    exceedsDoA: exceeds,
    level: riskLevel(dor, doa),
    treatmentHint: exceeds ? 'MITIGATE' : 'ACCEPT',
  };
}

/** 잔여위험: 컨트롤 적용 후 심각도를 재평가 */
export function residualDoR(assetValue: number, threatLikelihood: number, residualSeverity: number): number {
  return assetValue * threatLikelihood * clampInt(residualSeverity, 1, 5, 1);
}
