/**
 * Phase 5b 심사 증적 패키지 단위 테스트.
 */

import JSZip from 'jszip';
import {
  buildAuditIndexCsv,
  buildSummaryMarkdown,
  buildControlEvidenceMarkdown,
  generateAuditPackage,
  safePathSegment,
  type AuditControlRow,
} from '@/lib/grc/evidence/audit-package';

const ROWS: AuditControlRow[] = [
  { controlCode: '2.5.1', domain: '보호대책', area: '접근통제', title: '사용자 계정 관리', status: 'COMPLIANT', score: 90, operationStatus: '운영중', remediation: null, updatedAt: new Date('2026-11-01T00:00:00Z') },
  { controlCode: '2.9.2', domain: '보호대책', area: '백업', title: '백업 관리', status: 'GAP', score: 20, operationStatus: null, remediation: '백업 절차 수립', updatedAt: null },
  { controlCode: '1.1.1', domain: '관리체계', area: '수립', title: '경영진의 참여', status: 'NOT_ASSESSED', score: 0, operationStatus: null, remediation: null, updatedAt: null },
];

describe('safePathSegment', () => {
  test('경로 구분자와 제어문자를 제거한다', () => {
    expect(safePathSegment('a/b\\c:d*e?f"g<h>i|j')).toBe('a_b_c_d_e_f_g_h_i_j');
    expect(safePathSegment('   ')).toBe('untitled');
    expect(safePathSegment('가'.repeat(200), 80).length).toBeLessThanOrEqual(80);
  });
});

describe('buildAuditIndexCsv', () => {
  test('UTF-8 BOM으로 시작하고 제어 문자/콤마를 이스케이프한다', () => {
    const rows: AuditControlRow[] = [
      { ...ROWS[0], title: '쉼표, 포함 "제목"' },
    ];
    const csv = buildAuditIndexCsv(rows);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"쉼표, 포함 ""제목"""');
    expect(csv.trim().split('\r\n')).toHaveLength(2);
  });

  test('null 값은 빈 셀로 출력된다', () => {
    const csv = buildAuditIndexCsv([ROWS[2]]);
    const lines = csv.trim().split('\r\n');
    expect(lines[1]).toContain('NOT_ASSESSED');
    expect(lines[1].endsWith(',')).toBe(true); // remediation/updatedAt 빈 값
  });
});

describe('buildSummaryMarkdown / buildControlEvidenceMarkdown', () => {
  test('요약에 분포와 미평가 수를 포함한다', () => {
    const md = buildSummaryMarkdown({ year: 2026, workspaceName: 'ACME', rows: ROWS });
    expect(md).toContain('양호(COMPLIANT): 1');
    expect(md).toContain('미평가: 1');
    expect(md).toContain('2026');
  });

  test('증적 마크다운에 보완조치를 포함한다', () => {
    expect(buildControlEvidenceMarkdown(ROWS[1])).toContain('백업 절차 수립');
    expect(buildControlEvidenceMarkdown(ROWS[2])).toContain('입력된 보완조치 없음');
  });
});

describe('generateAuditPackage', () => {
  test('CSV/요약/컨트롤 폴더를 포함한 유효한 ZIP을 생성하고 SHA-256을 반환한다', async () => {
    const result = await generateAuditPackage({ year: 2026, workspaceName: 'ACME', rows: ROWS });
    expect(result.filename).toBe('audit-package-2026.zip');
    expect(result.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(result.controlCount).toBe(3);
    expect(result.folderCount).toBe(3);

    const zip = await JSZip.loadAsync(result.buffer);
    const paths = Object.keys(zip.files);
    expect(paths).toContain('audit-package-2026/00_목차_index.csv');
    expect(paths).toContain('audit-package-2026/00_목차_index.xlsx');
    expect(paths).toContain('audit-package-2026/00_요약_summary.md');
    expect(paths.some((p) => p.startsWith('audit-package-2026/2.5.1_') && p.endsWith('증적.md'))).toBe(true);

    // 실제 xlsx로 열리는지 검증
    const xlsxBuffer = await zip.file('audit-package-2026/00_목차_index.xlsx')!.async('nodebuffer');
    const ExcelJS = (await import('exceljs')).default;
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(xlsxBuffer as unknown as ArrayBuffer);
    const sheet = wb.getWorksheet('ISMS-P 2026 목차');
    expect(sheet).toBeDefined();
    expect(sheet!.rowCount).toBe(1 + ROWS.length); // 헤더 + 데이터
    expect(wb.getWorksheet('요약')).toBeDefined();
  });

  test('증적 실파일을 해당 컨트롤 폴더에 첨부하고 누락 목록을 기록한다', async () => {
    const result = await generateAuditPackage({
      year: 2026,
      workspaceName: 'ACME',
      rows: ROWS,
      attachments: [
        { controlCode: '2.9.2', fileName: '백업로그.pdf', buffer: Buffer.from('fake-pdf') },
        { controlCode: '9.9.9', fileName: 'orphan.txt', buffer: Buffer.from('orphan') },
      ],
      missing: ['증적A — 파일을 찾을 수 없음'],
    });

    expect(result.attachmentCount).toBe(1); // 9.9.9는 패키지에 없으므로 제외

    const zip = await JSZip.loadAsync(result.buffer);
    const paths = Object.keys(zip.files);
    expect(paths).toContain('audit-package-2026/000_첨부누락.md');
    expect(paths.find((p) => p.startsWith('audit-package-2026/2.9.2_') && p.endsWith('첨부_백업로그.pdf'))).toBeTruthy();
    expect(paths.find((p) => p.includes('orphan'))).toBeUndefined();
  });
});
