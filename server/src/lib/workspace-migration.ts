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
