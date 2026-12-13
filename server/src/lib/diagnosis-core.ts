// 진단 판정의 순수 로직: DB 없이 테스트할 수 있도록 라우트에서 분리한다
import { CATALOG, ASSET_KINDS, normalizeKind, type AssetKind, type Severity } from './diagnosis-catalog.js'; // 점검 항목 원본

export type ResultStatus = 'SAFE' | 'VULNERABLE' | 'MANUAL' | 'NA'; // 양호·취약·미판정·해당없음
export interface InputResult { code: string; status: ResultStatus; evidence?: string } // 업로드/수동 입력 1건

const WEIGHT: Record<Severity, number> = { CRITICAL: 10, HIGH: 7, MEDIUM: 4, LOW: 1 }; // 심각도별 점수 가중치

export function evaluate(kind: AssetKind, results: InputResult[]) { // 입력 결과를 카탈로그 기준으로 정리하고 점수를 계산
  const items = CATALOG[kind].items; // 해당 유형의 점검 항목
  const known = new Set(items.map((item) => item.code)); // 허용 코드 집합
  const unknown = results.filter((r) => !known.has(r.code)).map((r) => r.code); // 다른 유형의 결과 파일을 올린 경우를 탐지
  const byCode = new Map(results.map((r) => [r.code, r])); // 코드로 빠르게 찾고, 중복 코드는 마지막 값을 사용
  const rows = items.map((item) => ({ // 카탈로그의 모든 항목을 결과에 포함해 누락을 숨기지 않는다
    ...item, // 항목 설명을 그대로 보존
    status: byCode.get(item.code)?.status ?? ('MANUAL' as ResultStatus), // 결과가 없으면 미판정
    evidence: (byCode.get(item.code)?.evidence ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''), // 제어문자 제거
  })); // 행 생성 끝
  const judged = rows.filter((r) => r.status === 'SAFE' || r.status === 'VULNERABLE'); // 점수는 판정된 항목만 대상
  const total = judged.reduce((sum, r) => sum + WEIGHT[r.severity], 0); // 판정 항목 가중치 합(분모)
  const safe = judged.filter((r) => r.status === 'SAFE').reduce((sum, r) => sum + WEIGHT[r.severity], 0); // 양호 가중치 합(분자)
  const applicable = rows.filter((r) => r.status !== 'NA').length; // 해당없음은 진행률 분모에서 제외
  const vulnerable = rows.filter((r) => r.status === 'VULNERABLE'); // 조치 대상 목록
  const count = (severity: Severity) => vulnerable.filter((r) => r.severity === severity).length; // 심각도별 취약 건수 계산기
  return { // 계산 결과 반환
    rows, // 전체 항목별 결과
    unknown, // 카탈로그에 없는 코드
    vulnerable, // 취약 항목
    score: total === 0 ? null : Math.round((safe / total) * 100), // 판정이 없으면 0점이 아니라 '점수 없음'
    coverage: applicable === 0 ? 0 : Math.round((judged.length / applicable) * 100), // 점검 진행률(점수와 함께 표시해야 오해가 없다)
    critical: count('CRITICAL'), // 치명 건수
    high: count('HIGH'), // 높음 건수
    medium: count('MEDIUM'), // 보통 건수
    low: count('LOW'), // 낮음 건수
  }; // 반환 끝
} // 평가 끝

export interface AssetRow { name: string; type: string; address: string; os?: string; owner?: string; location?: string } // 자산 일괄 등록 1행

export function validateAssetRows(rows: AssetRow[], existing: Array<{ name: string; address: string }>) { // CSV 행 검증과 중복 판정
  const key = (name: string, address: string) => `${name.trim().toLowerCase()}|${address.trim().toLowerCase()}`; // 이름+주소를 중복 기준으로 사용
  const seen = new Set(existing.map((a) => key(a.name, a.address))); // 이미 등록된 자산
  const valid: Array<AssetRow & { kind: AssetKind; line: number }> = []; // 등록 가능한 행
  const errors: Array<{ line: number; reason: string }> = []; // 행 번호와 사유(사용자가 고칠 위치)
  rows.forEach((row, index) => { // 입력 순서대로 검사
    const line = index + 2; // 헤더 1줄을 감안한 CSV 줄 번호
    const name = String(row.name ?? '').trim(); // 자산명 정리
    const address = String(row.address ?? '').trim(); // 주소 정리
    if (!name || !address) return void errors.push({ line, reason: '자산명과 주소는 필수입니다.' }); // 필수값 누락
    if (name.length > 100 || address.length > 253) return void errors.push({ line, reason: '자산명 100자, 주소 253자를 넘을 수 없습니다.' }); // 과도한 길이 차단
    if (seen.has(key(name, address))) return void errors.push({ line, reason: '이미 등록되었거나 파일 안에서 중복됩니다.' }); // 중복 등록 방지
    seen.add(key(name, address)); // 파일 내부 중복도 감지
    valid.push({ ...row, name, address, line, kind: normalizeKind(String(row.type ?? ''), String(row.os ?? '')) }); // 표준 유형을 붙여 통과
  }); // 순회 끝
  return { valid, errors }; // 검증 결과
} // 검증 끝

export { CATALOG, ASSET_KINDS, normalizeKind }; // 라우트와 테스트가 한 모듈에서 가져오도록 재노출
