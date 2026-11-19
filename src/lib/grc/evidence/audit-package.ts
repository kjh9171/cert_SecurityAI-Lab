/**
 * Phase 5b — 심사 증적 패키징 (Audit Evidence Packager).
 *
 * 통제항목 코드별 폴더 + Excel 호환 인덱스(CSV, UTF-8 BOM) + 요약 Markdown을
 * ZIP으로 묶어 반환한다. SHA-256을 계산해 패키지 무결성 영수증으로 사용한다.
 */

import JSZip from 'jszip';
import { createHash } from 'crypto';
import ExcelJS from 'exceljs';

export interface AuditControlRow {
  controlCode: string;
  domain: string;
  area: string;
  title: string;
  status: string; // COMPLIANT | PARTIAL | GAP | NOT_ASSESSED 등
  score: number;
  operationStatus: string | null;
  remediation: string | null;
  updatedAt: Date | null;
}

export interface EvidenceAttachment {
  controlCode: string;
  fileName: string;
  buffer: Buffer;
}

export interface AuditPackageInput {
  year: number;
  workspaceName: string;
  generatedByName?: string | null;
  rows: AuditControlRow[];
  /** 각 컨트롤 폴더에 실파일로 첨부되는 증적 (route에서 미리 로딩) */
  attachments?: EvidenceAttachment[];
  /** 패키지에 포함하지 못한 첨부 사유 목록 (루트에 000_첨부누락.md로 기록) */
  missing?: string[];
}

const SAFE_NAME = /[\\/:*?"<>|\x00-\x1f]/g;

export function safePathSegment(name: string, maxLength = 80): string {
  const cleaned = name.replace(SAFE_NAME, '_').replace(/\s+/g, ' ').trim();
  return (cleaned || 'untitled').slice(0, maxLength);
}

const CSV_HEADERS = ['control_code', 'domain', 'area', 'title', 'status', 'score', 'operation_status', 'remediation', 'updated_at'];

function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/** Excel(KO) 호환 UTF-8 BOM CSV 인덱스 */
/** Excel(KO) 호환 워크북 인덱스 — 심사원 제출용 목차 */
export async function buildAuditIndexXlsx(rows: AuditControlRow[], year: number): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CERT SecurityAI Lab — AI GRC';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(`ISMS-P ${year} 목차`, { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = [
    { header: '통제항목 코드', key: 'controlCode', width: 16 },
    { header: '영역', key: 'domain', width: 28 },
    { header: '분야', key: 'area', width: 28 },
    { header: '통제항목명', key: 'title', width: 52 },
    { header: '이행 상태', key: 'status', width: 16 },
    { header: '점수', key: 'score', width: 8 },
    { header: '운영 상태', key: 'operationStatus', width: 18 },
    { header: '보완조치', key: 'remediation', width: 60 },
    { header: '최근 수정', key: 'updatedAt', width: 22 },
  ];

  // 헤더 스타일
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F1629' } };
  headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
  headerRow.height = 20;
  sheet.autoFilter = { from: 'A1', to: 'I1' };

  const STATUS_FILL: Record<string, string> = {
    COMPLIANT: 'FF065F46',
    PARTIAL: 'FF92400E',
    GAP: 'FF7F1D1D',
    NOT_ASSESSED: 'FF1E293B',
  };

  for (const row of rows) {
    const added = sheet.addRow({
      controlCode: row.controlCode,
      domain: row.domain,
      area: row.area,
      title: row.title,
      status: row.status,
      score: row.score,
      operationStatus: row.operationStatus ?? '',
      remediation: row.remediation ?? '',
      updatedAt: row.updatedAt ? row.updatedAt.toISOString().slice(0, 10) : '',
    });
    added.alignment = { vertical: 'top', wrapText: true };
    const key = (row.status || 'NOT_ASSESSED').toUpperCase();
    const fill = STATUS_FILL[key];
    if (fill) {
      added.getCell('E').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: fill } };
      added.getCell('E').font = { color: { argb: 'FFFFFFFF' }, bold: true };
    }
  }

  // 요약 시트
  const summary = workbook.addWorksheet('요약');
  summary.columns = [
    { header: '이행 상태', key: 'k', width: 24 },
    { header: '건수', key: 'v', width: 12 },
  ];
  const counts = countByStatus(rows);
  const total = rows.length;
  const compliant = counts.COMPLIANT ?? 0;
  summary.addRows([
    { k: '총 통제항목', v: total },
    { k: '양호(COMPLIANT)', v: compliant },
    { k: '부분적합(PARTIAL)', v: counts.PARTIAL ?? 0 },
    { k: '취약/결함(GAP)', v: counts.GAP ?? 0 },
    { k: '미평가', v: Math.max(0, total - (compliant + (counts.PARTIAL ?? 0) + (counts.GAP ?? 0))) },
    { k: '인증 준비율(COMPLIANT 기준)', v: total > 0 ? `${Math.round((compliant / total) * 100)}%` : '0%' },
  ]);
  summary.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer as ArrayBuffer);
}

export function buildAuditIndexCsv(rows: AuditControlRow[]): string {
  const lines = [CSV_HEADERS.join(',')];
  for (const row of rows) {
    lines.push(
      [
        csvEscape(row.controlCode),
        csvEscape(row.domain),
        csvEscape(row.area),
        csvEscape(row.title),
        csvEscape(row.status),
        csvEscape(row.score),
        csvEscape(row.operationStatus),
        csvEscape(row.remediation),
        csvEscape(row.updatedAt ? row.updatedAt.toISOString() : ''),
      ].join(','),
    );
  }
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function countByStatus(rows: AuditControlRow[]) {
  const counts: Record<string, number> = {};
  for (const r of rows) {
    const key = (r.status || 'NOT_ASSESSED').toUpperCase();
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function buildSummaryMarkdown(input: AuditPackageInput): string {
  const { rows, year, workspaceName, generatedByName } = input;
  const counts = countByStatus(rows);
  const compliant = counts.COMPLIANT ?? 0;
  const partial = counts.PARTIAL ?? 0;
  const gap = counts.GAP ?? 0;
  const assessed = compliant + partial + gap;
  const readiness = rows.length > 0 ? Math.round((compliant / rows.length) * 100) : 0;

  const lines = [
    `# ISMS-P 심사 증적 패키지 요약 — ${year}`,
    '',
    `- 조직/워크스페이스: ${workspaceName}`,
    `- 생성자: ${generatedByName ?? '시스템'}`,
    `- 생성일시: ${new Date().toISOString()}`,
    `- 대상 통제항목 수: ${rows.length}`,
    `- 평가 완료: ${assessed} / ${rows.length}`,
    `- 인증 준비율(COMPLIANT 기준): ${readiness}%`,
    '',
    '## 이행 상태 분포',
    `- 양호(COMPLIANT): ${compliant}`,
    `- 부분적합(PARTIAL): ${partial}`,
    `- 취약/결함(GAP): ${gap}`,
    `- 미평가: ${Math.max(0, rows.length - assessed)}`,
    '',
    '## 구성',
    '- `00_목차_index.xlsx` — 통제항목별 이행 상태·점수 목록 (Excel 기본 형식, 필터/정렬/색상)',
    '- `00_목차_index.csv` — 동일 내용의 UTF-8 BOM CSV (호환용)',
    '- `<통제항목코드>_<제목>/증적.md` — 항목별 이행 상태, 점수, 보완조치 요약',
    '',
    '> 본 패키지는 제출 증적의 목차와 메타데이터 요약이며, 실제 증적 파일(캡처/로그/결재문서)은 각 항목 폴더에 심사 담당자가 추가해야 합니다.',
  ];
  return lines.join('\n');
}

export function buildControlEvidenceMarkdown(row: AuditControlRow): string {
  const lines = [
    `# ${row.controlCode} — ${row.title}`,
    '',
    `- 영역: ${row.domain} / ${row.area}`,
    `- 이행 상태: ${row.status || 'NOT_ASSESSED'}`,
    `- 점수: ${row.score}`,
    `- 운영 상태: ${row.operationStatus ?? '-'}`,
    `- 최근 수정: ${row.updatedAt ? row.updatedAt.toISOString() : '-'}`,
    '',
    '## 보완조치 계획 (입력된 GAP 분석 기준)',
    row.remediation?.trim() || '입력된 보완조치 없음',
    '',
    '## 첨부 증적',
    '- 본 폴더에 심사 증적 파일(스크린샷, 로그, 결재문서, 설정 증적 등)을 수집하세요.',
  ];
  return lines.join('\n');
}

export interface AuditPackageResult {
  filename: string;
  buffer: Buffer;
  sha256: string;
  controlCount: number;
  folderCount: number;
  attachmentCount: number;
  counts: Record<string, number>;
}

export async function generateAuditPackage(input: AuditPackageInput): Promise<AuditPackageResult> {
  const { rows, year } = input;
  const zip = new JSZip();
  const root = `audit-package-${year}`;

  zip.file(`${root}/00_목차_index.csv`, buildAuditIndexCsv(rows));
  zip.file(`${root}/00_목차_index.xlsx`, await buildAuditIndexXlsx(rows, year));
  zip.file(`${root}/00_요약_summary.md`, buildSummaryMarkdown(input));
  if (input.missing && input.missing.length > 0) {
    zip.file(
      `${root}/000_첨부누락.md`,
      ['# 패키지에 포함되지 않은 첨부', '', ...input.missing.map((m) => `- ${m}`), ''].join('\n'),
    );
  }

  let folderCount = 0;
  const rowByCode = new Map(rows.map((r) => [r.controlCode, r]));
  for (const row of rows) {
    const folder = safePathSegment(`${row.controlCode}_${row.title}`);
    zip.file(`${root}/${folder}/증적.md`, buildControlEvidenceMarkdown(row));
    folderCount += 1;
  }

  // 증적 실파일 첨부 — 컨트롤 코드가 패키지에 포함된 경우만 해당 폴더에 배치
  const attached: Record<string, number> = {};
  for (const att of input.attachments ?? []) {
    const row = rowByCode.get(att.controlCode);
    if (!row) continue; // 최상위 패키지에 없는 코드는 스킵 (오태깅 방어)
    const folder = safePathSegment(`${row.controlCode}_${row.title}`);
    zip.file(`${root}/${folder}/첨부_${safePathSegment(att.fileName, 120)}`, att.buffer);
    attached[att.controlCode] = (attached[att.controlCode] ?? 0) + 1;
  }

  const buffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });
  const sha256 = createHash('sha256').update(buffer).digest('hex');

  const attachmentCount = Object.values(attached).reduce((sum, n) => sum + n, 0);

  return {
    filename: `audit-package-${year}.zip`,
    buffer,
    sha256,
    controlCount: rows.length,
    folderCount,
    attachmentCount,
    counts: countByStatus(rows),
  };
}
