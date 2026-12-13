import type {
  Asset,
  AssetInput,
  IsmsChecklistItem,
  RiskItem,
  Severity,
  VulnerabilityItem,
} from '@/types/security';

export const SEVERITY_ORDER: Severity[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  CRITICAL: 20,
  HIGH: 12,
  MEDIUM: 6,
  LOW: 2,
};

export const SEVERITY_LABEL: Record<Severity, string> = {
  CRITICAL: '치명',
  HIGH: '높음',
  MEDIUM: '보통',
  LOW: '낮음',
};

export const ISMS_STATUS_LABEL: Record<IsmsChecklistItem['status'], string> = {
  Y: '이행',
  P: '부분이행',
  N: '미이행',
  NA: '해당없음',
};

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

/** 사용자/스캔 원문을 HTML 문자열에 넣기 전에 반드시 통과시킨다. */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function safeNumber(value: unknown, fallback = 0): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** 취약점 상태를 반영한 자산 보안 점수 (0~100). */
export function calculateAssetScore(vulnerabilities: VulnerabilityItem[]): number {
  const open = vulnerabilities.filter((item) => item.status === 'VULNERABLE');
  const penalty = open.reduce((sum, item) => sum + SEVERITY_WEIGHT[item.severity], 0);
  return clamp(100 - penalty, 0, 100);
}

export function averageAssetScore(assets: Asset[]): number {
  const scanned = assets.filter((asset) => asset.lastScanAt !== null); // 미진단 자산(기본 100점)은 평균에서 제외
  if (scanned.length === 0) return 0; // 진단 이력이 없으면 0
  const total = scanned.reduce((sum, asset) => sum + asset.securityScore, 0); // 진단 자산 점수 합
  return Math.round(total / scanned.length); // 진단 자산 평균
}

/**
 * ISMS-P 준비율. N/A 는 분모에서 제외하며, 분모가 0이면 NaN 대신 0을 반환한다.
 */
export function calculateIsmsReadiness(items: IsmsChecklistItem[]): number {
  const effective = items.filter((item) => item.status !== 'NA');
  if (effective.length === 0) return 0;
  const implemented = effective.filter((item) => item.status === 'Y').length;
  const partial = effective.filter((item) => item.status === 'P').length;
  return Math.round(((implemented + partial * 0.5) / effective.length) * 100);
}

export function countOpenBySeverity(
  vulnerabilities: VulnerabilityItem[],
): Record<Severity, number> {
  const counts: Record<Severity, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
  for (const item of vulnerabilities) {
    if (item.status === 'VULNERABLE') counts[item.severity] += 1;
  }
  return counts;
}

export function severityFromCode(code: string): Severity {
  if (/^U-0[1-4]$|^U-4[4]$/.test(code)) return 'CRITICAL';
  if (/^U-(0[5-9]|1[0-9]|2[0-9])$/.test(code)) return 'HIGH';
  if (/^U-[3-5][0-9]$/.test(code)) return 'MEDIUM';
  return 'LOW';
}

export function riskLevel(dor: number): 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' {
  if (dor >= 80) return 'CRITICAL';
  if (dor >= 60) return 'HIGH';
  if (dor >= 30) return 'MEDIUM';
  return 'LOW';
}

export function calculateDor(assetValue: number, likelihood: number, vulnerabilityLevel: number): number {
  return clamp(assetValue, 1, 5) * clamp(likelihood, 1, 5) * clamp(vulnerabilityLevel, 1, 5);
}

export function riskLevelLabel(level: ReturnType<typeof riskLevel>): string {
  return { CRITICAL: '초고위험', HIGH: '고위험', MEDIUM: '중위험', LOW: '저위험' }[level];
}

const IPV4 =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}(\/(3[0-2]|[12]?\d))?$/;

export function isValidIpv4OrCidr(value: string): boolean {
  return IPV4.test(value.trim());
}

const HOSTNAME = /^(?=.{1,253}$)(?!-)[a-zA-Z0-9-]{1,63}(?<!-)(\.(?!-)[a-zA-Z0-9-]{1,63}(?<!-))*$/;

export function isValidHostname(value: string): boolean {
  return HOSTNAME.test(value.trim());
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateAssetInput(input: AssetInput): ValidationResult {
  const errors: string[] = [];
  if (!isValidHostname(input.hostname)) errors.push('호스트명 형식이 올바르지 않습니다.');
  if (!isValidIpv4OrCidr(input.ip)) errors.push('IPv4 또는 CIDR 형식이 올바르지 않습니다.');
  if (!input.osType) errors.push('OS 유형을 선택하세요.');
  if (!input.environment) errors.push('환경 구분을 선택하세요.');
  return { valid: errors.length === 0, errors };
}

export interface CsvAssetRow extends AssetInput {
  line: number;
}

export interface CsvParseResult {
  rows: CsvAssetRow[];
  errors: string[];
}

/**
 * 자산 CSV 일괄 등록 파서.
 * 허용 컬럼: hostname,ip,os,environment,tags[,osVersion]
 * 헤더가 없으면 위 순서로 간주한다.
 */
export function parseAssetCsv(text: string): CsvParseResult {
  const rows: CsvAssetRow[] = [];
  const errors: string[] = [];
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  if (lines.length === 0) return { rows, errors: ['CSV 내용이 비어 있습니다.'] };

  const split = (line: string): string[] =>
    line
      .split(',')
      .map((cell) => cell.trim().replace(/^"|"$/g, ''));

  const header = split(lines[0]).map((cell) => cell.toLowerCase());
  const hasHeader = header.includes('hostname') && header.includes('ip');
  const start = hasHeader ? 1 : 0;
  const indexOf = (name: string, fallback: number): number => {
    const index = header.indexOf(name);
    return index >= 0 ? index : fallback;
  };

  const hostnameIndex = hasHeader ? indexOf('hostname', 0) : 0;
  const ipIndex = hasHeader ? indexOf('ip', 1) : 1;
  const osIndex = hasHeader ? indexOf('os', 2) : 2;
  const envIndex = hasHeader ? indexOf('environment', 3) : 3;
  const tagsIndex = hasHeader ? indexOf('tags', 4) : 4;
  const osVersionIndex = hasHeader ? indexOf('osversion', 5) : 5;

  for (let i = start; i < lines.length; i += 1) {
    const cells = split(lines[i]);
    const osRaw = (cells[osIndex] ?? 'Linux').toLowerCase();
    const osType: AssetInput['osType'] =
      osRaw.startsWith('win') ? 'Windows' : osRaw.startsWith('k8') || osRaw.startsWith('kube') ? 'Kubernetes' : 'Linux';
    const envRaw = (cells[envIndex] ?? 'PRODUCTION').toUpperCase();
    const environment: AssetInput['environment'] =
      envRaw === 'STAGING' || envRaw === 'DEVELOPMENT' || envRaw === 'DR' ? envRaw : 'PRODUCTION';
    const input: AssetInput = {
      hostname: cells[hostnameIndex] ?? '',
      ip: cells[ipIndex] ?? '',
      osType,
      osVersion: cells[osVersionIndex] ?? '',
      environment,
      tags: (cells[tagsIndex] ?? '')
        .split(/[;|]/)
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    const validation = validateAssetInput(input);
    if (!validation.valid) {
      errors.push(`${i + 1}행: ${validation.errors.join(' ')}`);
      continue;
    }
    rows.push({ ...input, line: i + 1 });
  }

  return { rows, errors };
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function maskApiKey(value: string): string {
  if (value.length <= 10) return '••••••••';
  return `${value.slice(0, 8)}••••••••${value.slice(-4)}`;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function copyToClipboard(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // fall through to legacy path
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    return copied;
  } catch {
    return false;
  }
}

export function isRiskAboveDoa(risk: RiskItem, threshold: number): boolean {
  return risk.dor > threshold;
}

export function uniqueBy<T, K>(items: T[], key: (item: T) => K): T[] {
  const seen = new Set<K>();
  return items.filter((item) => {
    const value = key(item);
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}
