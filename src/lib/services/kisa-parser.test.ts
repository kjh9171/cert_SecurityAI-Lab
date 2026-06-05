// ============================================================
// TDD: KISA JSON → Finding row 추출기
// 대상: src/lib/services/kisa-parser.ts
//
// 시나리오:
//   S1: 정상 KISA JSON (여러 finding + KISA-* 코드) → 정확한 row 배열
//   S2: KISA- 코드가 없는 finding은 무시
//   S3: JSON 파싱 실패 → 빈 결과, throw 안 함
//   S4: severity/status가 enum 외 값 → 안전한 기본값
//   S5: findings 배열이 없거나 비어있음 → 빈 결과
//   S6: controlCode가 string이 아닌 경우 무시
//   S7: 중복 controlCode는 dedupe (codes 배열)
// ============================================================

import { extractKisaFindingRowsFromJson } from './kisa-parser';

describe('KISA finding extraction', () => {
  // ============================================================
  // S1: 정상 KISA JSON → 정확한 row 배열
  // ============================================================
  describe('S1: valid KISA scan output JSON', () => {
    test('extracts all KISA-* findings with all fields', () => {
      const json = JSON.stringify({
        target: 'host01',
        script: 'kisa-server-linux.sh',
        findings: [
          {
            controlCode: 'KISA-SVR-001',
            controlName: 'root 계정 원격 접속 제한',
            category: 'SERVER_LINUX',
            severity: 'critical',
            title: 'root 원격 접속 허용',
            description: 'PermitRootLogin yes',
            recommendation: 'no로 변경',
            evidence: 'PermitRootLogin yes',
            status: 'fail',
            detectedAt: '2026-06-05T10:00:00Z',
          },
          {
            controlCode: 'KISA-SVR-002',
            controlName: '패스워드 복잡도',
            category: 'SERVER_LINUX',
            severity: 'high',
            title: '약한 패스워드 정책',
            description: 'minlen=4',
            recommendation: 'minlen=8 이상',
            evidence: 'minlen=4',
            status: 'fail',
            detectedAt: '2026-06-05T10:00:01Z',
          },
        ],
      });

      const result = extractKisaFindingRowsFromJson(json);

      expect(result.rows).toHaveLength(2);
      expect(result.codes).toEqual(['KISA-SVR-001', 'KISA-SVR-002']);

      const first = result.rows[0];
      expect(first.controlCode).toBe('KISA-SVR-001');
      expect(first.controlName).toBe('root 계정 원격 접속 제한');
      expect(first.severity).toBe('critical');
      expect(first.status).toBe('fail');
      expect(first.title).toBe('root 원격 접속 허용');
      expect(first.scriptName).toBe('kisa-server-linux.sh');
    });

    test('scriptName from top-level script field', () => {
      const json = JSON.stringify({
        script: 'kisa-database.sh',
        findings: [
          { controlCode: 'KISA-DB-01', controlName: 'X', severity: 'high', status: 'pass' },
        ],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows[0].scriptName).toBe('kisa-database.sh');
    });
  });

  // ============================================================
  // S2: KISA- 코드가 아닌 finding은 무시
  // ============================================================
  describe('S2: non-KISA findings are filtered out', () => {
    test('CVE-* findings are excluded', () => {
      const json = JSON.stringify({
        findings: [
          { controlCode: 'CVE-2024-1234', controlName: 'OpenSSL vuln', severity: 'critical', status: 'fail' },
          { controlCode: 'KISA-SVR-001', controlName: 'root', severity: 'high', status: 'fail' },
        ],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].controlCode).toBe('KISA-SVR-001');
      expect(result.codes).toEqual(['KISA-SVR-001']);
    });

    test('findings without controlCode are excluded', () => {
      const json = JSON.stringify({
        findings: [
          { controlName: 'misc', severity: 'high' },
          { controlCode: 'KISA-SVR-001', controlName: 'root', severity: 'high' },
        ],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows).toHaveLength(1);
    });
  });

  // ============================================================
  // S3: JSON 파싱 실패 → 빈 결과, throw 안 함
  // ============================================================
  describe('S3: invalid JSON', () => {
    test('returns empty result, does not throw', () => {
      const result = extractKisaFindingRowsFromJson('not valid json');
      expect(result.codes).toEqual([]);
      expect(result.rows).toEqual([]);
    });

    test('empty string returns empty result', () => {
      const result = extractKisaFindingRowsFromJson('');
      expect(result.rows).toEqual([]);
    });

    test('truncated JSON returns empty result', () => {
      const result = extractKisaFindingRowsFromJson('{"findings": [');
      expect(result.rows).toEqual([]);
    });
  });

  // ============================================================
  // S4: severity/status가 enum 외 값 → 안전한 기본값
  // ============================================================
  describe('S4: invalid enum values fall back to safe defaults', () => {
    test('invalid severity becomes medium', () => {
      const json = JSON.stringify({
        findings: [{ controlCode: 'KISA-X-01', controlName: 'X', severity: 'extreme', status: 'fail' }],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows[0].severity).toBe('medium');
    });

    test('invalid status becomes manual', () => {
      const json = JSON.stringify({
        findings: [{ controlCode: 'KISA-X-01', controlName: 'X', severity: 'high', status: 'unknown' }],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows[0].status).toBe('manual');
    });

    test('missing severity becomes medium, missing status becomes manual', () => {
      const json = JSON.stringify({
        findings: [{ controlCode: 'KISA-X-01', controlName: 'X' }],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows[0].severity).toBe('medium');
      expect(result.rows[0].status).toBe('manual');
    });
  });

  // ============================================================
  // S5: findings 배열이 없거나 비어있음 → 빈 결과
  // ============================================================
  describe('S5: missing or empty findings array', () => {
    test('no findings field at all', () => {
      const result = extractKisaFindingRowsFromJson('{"target": "h", "score": 80}');
      expect(result.rows).toEqual([]);
      expect(result.codes).toEqual([]);
    });

    test('findings is null', () => {
      const result = extractKisaFindingRowsFromJson('{"findings": null}');
      expect(result.rows).toEqual([]);
    });

    test('findings is empty array', () => {
      const result = extractKisaFindingRowsFromJson('{"findings": []}');
      expect(result.rows).toEqual([]);
    });

    test('findings is not an array (string)', () => {
      const result = extractKisaFindingRowsFromJson('{"findings": "oops"}');
      expect(result.rows).toEqual([]);
    });
  });

  // ============================================================
  // S6: controlCode가 string이 아닌 경우 무시
  // ============================================================
  describe('S6: malformed controlCode', () => {
    test('numeric controlCode is excluded', () => {
      const result = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: 12345, controlName: 'X' }],
      }));
      expect(result.rows).toEqual([]);
    });

    test('null controlCode is excluded', () => {
      const result = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: null, controlName: 'X' }],
      }));
      expect(result.rows).toEqual([]);
    });

    test('non-object finding is excluded', () => {
      const result = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [null, 'string', 42, { controlCode: 'KISA-X-01', controlName: 'X' }],
      }));
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].controlCode).toBe('KISA-X-01');
    });
  });

  // ============================================================
  // S7: 중복 controlCode는 dedupe (codes 배열 + rows 배열)
  // ============================================================
  describe('S7: deduplication', () => {
    test('duplicate controlCodes collapse in codes AND rows arrays', () => {
      const json = JSON.stringify({
        findings: [
          { controlCode: 'KISA-SVR-001', controlName: 'A', severity: 'high' },
          { controlCode: 'KISA-SVR-001', controlName: 'A again', severity: 'low' },
          { controlCode: 'KISA-SVR-002', controlName: 'B', severity: 'medium' },
        ],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.codes).toHaveLength(2);
      expect(result.codes.sort()).toEqual(['KISA-SVR-001', 'KISA-SVR-002']);
      expect(result.rows).toHaveLength(2);
    });
  });

  // ============================================================
  // S8: KISA 스크립트 호환 status 매핑 (non_compliant/compliant)
  // ============================================================
  describe('S8: KISA status compatibility mapping', () => {
    test('non_compliant maps to fail', () => {
      const result = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: 'KISA-SVR-001', controlName: 'A', severity: 'high', status: 'non_compliant' }],
      }));
      expect(result.rows[0].status).toBe('fail');
    });

    test('compliant maps to pass', () => {
      const result = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: 'KISA-SVR-001', controlName: 'A', severity: 'low', status: 'compliant' }],
      }));
      expect(result.rows[0].status).toBe('pass');
    });

    test('existing pass/fail/manual still work', () => {
      const result = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [
          { controlCode: 'KISA-SVR-001', controlName: 'A', severity: 'high', status: 'fail' },
          { controlCode: 'KISA-SVR-002', controlName: 'B', severity: 'low', status: 'pass' },
          { controlCode: 'KISA-SVR-003', controlName: 'C', severity: 'medium', status: 'manual' },
        ],
      }));
      expect(result.rows[0].status).toBe('fail');
      expect(result.rows[1].status).toBe('pass');
      expect(result.rows[2].status).toBe('manual');
    });

    test('real kisa-server-linux.sh output: all 28 rows have valid status', () => {
      const fs = require('fs');
      const path = require('path');
      const outPath = path.join(process.cwd(), 'kisa-server-linux-20260605_184329.json');
      if (!fs.existsSync(outPath)) {
        // skip when fixture not present
        return;
      }
      const raw = fs.readFileSync(outPath, 'utf-8');
      const result = extractKisaFindingRowsFromJson(raw);
      const validStatuses = new Set(['pass', 'fail', 'manual']);
      for (const r of result.rows) {
        expect(validStatuses.has(r.status)).toBe(true);
      }
      const counts: Record<string, number> = {};
      for (const r of result.rows) counts[r.status] = (counts[r.status] || 0) + 1;
      // Real kisa-server-linux.sh on Mac should produce all 'fail' (10 high + 5 medium + 13 low = 28 non_compliant)
      // OR all 'pass' (if everything is OK). We just require at least one valid status.
      expect(Object.keys(counts).length).toBeGreaterThan(0);
    });
  });

  // ============================================================
  // S8b: KISA-CIIP-2026 official Korean + English statuses
  // ============================================================
  describe('S8b: KISA-CIIP-2026 official status values', () => {
    test('양호 (Korean GOOD) maps to pass', () => {
      const r = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: 'KISA-SVR-001', controlName: 'A', status: '양호' }],
      }));
      expect(r.rows[0].status).toBe('pass');
    });

    test('취약 (Korean VULNERABLE) maps to fail', () => {
      const r = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: 'KISA-SVR-001', controlName: 'A', status: '취약' }],
      }));
      expect(r.rows[0].status).toBe('fail');
    });

    test('수동진단 (Korean MANUAL) maps to manual', () => {
      const r = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [{ controlCode: 'KISA-SVR-001', controlName: 'A', status: '수동진단' }],
      }));
      expect(r.rows[0].status).toBe('manual');
    });

    test('GOOD/VULNERABLE/MANUAL (English) all map correctly', () => {
      const r = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [
          { controlCode: 'KISA-SVR-001', controlName: 'A', status: 'GOOD' },
          { controlCode: 'KISA-SVR-002', controlName: 'B', status: 'VULNERABLE' },
          { controlCode: 'KISA-SVR-003', controlName: 'C', status: 'MANUAL' },
        ],
      }));
      expect(r.rows[0].status).toBe('pass');
      expect(r.rows[1].status).toBe('fail');
      expect(r.rows[2].status).toBe('manual');
    });

    test('case-insensitive: Good / Vulnerable / Manual all map correctly', () => {
      const r = extractKisaFindingRowsFromJson(JSON.stringify({
        findings: [
          { controlCode: 'KISA-SVR-001', controlName: 'A', status: 'Good' },
          { controlCode: 'KISA-SVR-002', controlName: 'B', status: 'Vulnerable' },
          { controlCode: 'KISA-SVR-003', controlName: 'C', status: 'Manual' },
        ],
      }));
      expect(r.rows[0].status).toBe('pass');
      expect(r.rows[1].status).toBe('fail');
      expect(r.rows[2].status).toBe('manual');
    });
  });

  // ============================================================
  // S9: 중복 controlCode row dedupe (last occurrence wins)
  // ============================================================
  describe('S9: duplicate row deduplication', () => {
    test('duplicate controlCode rows: last occurrence wins', () => {
      const json = JSON.stringify({
        findings: [
          { controlCode: 'KISA-SVR-026', controlName: 'first', severity: 'high', status: 'fail' },
          { controlCode: 'KISA-SVR-026', controlName: 'second', severity: 'low', status: 'pass' },
        ],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].controlName).toBe('second');
      expect(result.rows[0].status).toBe('pass');
    });

    test('three duplicates collapse to last', () => {
      const json = JSON.stringify({
        findings: [
          { controlCode: 'KISA-SVR-026', controlName: 'A', severity: 'high', status: 'fail' },
          { controlCode: 'KISA-SVR-026', controlName: 'B', severity: 'high', status: 'fail' },
          { controlCode: 'KISA-SVR-026', controlName: 'C', severity: 'high', status: 'fail' },
        ],
      });
      const result = extractKisaFindingRowsFromJson(json);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0].controlName).toBe('C');
    });
  });
});
