/**
 * 통제항목 자동 매핑 (순수 함수).
 *
 * 진단 발견(finding)을 ISMS-P 통제항목 코드 목록으로 변환한다.
 * 우선순위:
 *  1) 점검 코드 정확 일치 — finding.code 또는 제목의 [CODE] 접두사를
 *     VulnISMSMapping.checkId와 대조 (scan.ts의 스캔 시점 매핑과 동일 규칙)
 *  2) vulnType 키워드가 제목·설명·카테고리에 포함 (checklist auto-populate와 동일 규칙)
 */

export interface VulnMappingRow {
  vulnType: string;
  checkId: string;
  controlId: string;
  impactLevel?: string;
}

export interface FindingLike {
  code?: string;
  title?: string;
  description?: string;
  category?: string;
}

export interface MappedFinding {
  code: string;
  title: string;
  controlCodes: string[];
}

/** 제목에서 [CODE] 접두사를 추출한다 (없으면 빈 문자열). */
export function extractFindingCode(title: string | undefined): string {
  const match = (title ?? '').match(/^\[([^\]]+)\]/);
  return match ? match[1].trim() : '';
}

export function resolveMappedControls(
  findings: FindingLike[],
  mappings: VulnMappingRow[],
): MappedFinding[] {
  const byCheckId = new Map<string, string[]>();
  for (const mapping of mappings) {
    const list = byCheckId.get(mapping.checkId) ?? [];
    if (!list.includes(mapping.controlId)) list.push(mapping.controlId);
    byCheckId.set(mapping.checkId, list);
  }

  return findings.map((finding) => {
    const title = finding.title ?? '';
    const code = (finding.code ?? '').trim() || extractFindingCode(title);

    // 1) 점검 코드 정확 일치
    const exact = code ? byCheckId.get(code) : undefined;
    if (exact && exact.length > 0) {
      return { code, title, controlCodes: [...exact] };
    }

    // 2) vulnType 키워드 포함 매칭
    const haystack = `${title} ${finding.description ?? ''} ${finding.category ?? ''}`.toLowerCase();
    const controlCodes: string[] = [];
    for (const mapping of mappings) {
      const keyword = mapping.vulnType.trim().toLowerCase();
      if (keyword && haystack.includes(keyword) && !controlCodes.includes(mapping.controlId)) {
        controlCodes.push(mapping.controlId);
      }
    }
    return { code, title, controlCodes };
  });
}
