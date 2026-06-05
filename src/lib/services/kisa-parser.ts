// ============================================================
// KISA scan output → Finding row 변환 (pure logic, no I/O)
//
// 테스트 가능하도록 DB 호출 분리. 라우트에서 이 함수를 호출해
// 추출된 rows를 prisma.finding.createMany 로 insert.
// ============================================================

export interface KisaFindingRow {
  controlCode: string;
  controlName: string;
  category: string | null;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string | null;
  recommendation: string | null;
  evidence: string | null;
  status: 'pass' | 'fail' | 'manual';
  scriptName: string | null;
}

export interface KisaExtractionResult {
  codes: string[];
  rows: KisaFindingRow[];
}

const VALID_SEVERITY: ReadonlyArray<KisaFindingRow['severity']> = [
  'critical', 'high', 'medium', 'low',
];
const VALID_STATUS: ReadonlyArray<KisaFindingRow['status']> = [
  'pass', 'fail', 'manual',
];

const KISA_STATUS_COMPAT: Record<string, KisaFindingRow['status']> = {
  compliant: 'pass',
  non_compliant: 'fail',
  ok: 'pass',
  vulnerable: 'fail',
  n_a: 'manual',
  na: 'manual',
  good: 'pass',
  bad: 'fail',
  manual: 'manual',
  양호: 'pass',
  취약: 'fail',
  수동진단: 'manual',
  미진단: 'manual',
};

function pickSeverity(value: unknown): KisaFindingRow['severity'] {
  if (typeof value === 'string' && (VALID_SEVERITY as readonly string[]).includes(value)) {
    return value as KisaFindingRow['severity'];
  }
  return 'medium';
}

function pickStatus(value: unknown): KisaFindingRow['status'] {
  if (typeof value === 'string') {
    if ((VALID_STATUS as readonly string[]).includes(value)) {
      return value as KisaFindingRow['status'];
    }
    const key = value.toLowerCase();
    if (KISA_STATUS_COMPAT[key] !== undefined) {
      return KISA_STATUS_COMPAT[key];
    }
  }
  return 'manual';
}

function pickString(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

/**
 * KISA 진단 스크립트 출력 JSON 문자열을 받아 Finding rows 배열로 변환.
 * - JSON 파싱 실패 시 { codes: [], rows: [] } 반환 (throw 안 함)
 * - controlCode가 'KISA-'로 시작하지 않거나, KisaControl 미등록 코드는 무시
 * - severity/status가 enum 외 값이면 안전한 기본값으로 매핑
 */
export function extractKisaFindingRowsFromJson(
  jsonString: string,
): KisaExtractionResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return { codes: [], rows: [] };
  }

  const findings = (parsed as { findings?: unknown })?.findings;
  if (!Array.isArray(findings)) {
    return { codes: [], rows: [] };
  }

  const scriptName = pickString((parsed as { script?: unknown })?.script);

  const byCode = new Map<string, KisaFindingRow>();
  const codesSet = new Set<string>();

  for (const f of findings) {
    if (!f || typeof f !== 'object') continue;
    const raw = f as Record<string, unknown>;
    const controlCode = typeof raw.controlCode === 'string' ? raw.controlCode : '';
    if (!controlCode.startsWith('KISA-')) continue;

    codesSet.add(controlCode);
    const controlName = typeof raw.controlName === 'string' ? raw.controlName : '';

    const row: KisaFindingRow = {
      controlCode,
      controlName,
      category: pickString(raw.category),
      severity: pickSeverity(raw.severity),
      title: pickString(raw.title) ?? controlName ?? controlCode,
      description: pickString(raw.description),
      recommendation: pickString(raw.recommendation),
      evidence: pickString(raw.evidence),
      status: pickStatus(raw.status),
      scriptName,
    };
    byCode.set(controlCode, row);
  }

  return { codes: Array.from(codesSet), rows: Array.from(byCode.values()) };
}
