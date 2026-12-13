// 위험평가 페이지 공용 타입·기본 데이터·계산식 (page.tsx에서 분리)

// ── Types ──────────────────────────────────────────────────────
export interface AssetClassificationRow {
  type: string;
  description: string;
}

export interface RiskStep {
  phase: string;
  title: string;
  desc: string;
}

export interface AssetItem {
  id: string;
  name: string;
  type: string;
  c: number;
  i: number;
  a: number;
}

export type RiskResponse = '미판정' | '수용' | '감소' | '회피' | '전이';

export interface RiskItem {
  id: string;
  assetId: string;
  scenario: string;
  t: number; // threat level
  control: number; // control level (1, 0.8, 0.5, 0.2, 0)
  action: string;
  response?: RiskResponse;
  rationale?: string;
}

export interface GlobalData {
  company: string;
  date: string;
  manager: string;
  director: string;
  doa: number;
  doaBasis?: string;
}

export interface SystemMetricsData {
  osVersion: string;
  kernelVersion: string;
  uptime: string;
  cpuCores: number;
  cpuLoad: string;
  totalMemory: string;
  usedMemory: string;
  memoryUsagePercent: number;
  totalProcesses: number;
  runningServices: number;
  openServicePorts: number;
}

export const DEFAULT_SYSTEM_METRICS: SystemMetricsData = {
  osVersion: '확인되지 않음',
  kernelVersion: '확인되지 않음',
  uptime: '확인되지 않음',
  cpuCores: 0,
  cpuLoad: '확인되지 않음',
  totalMemory: '확인되지 않음',
  usedMemory: '확인되지 않음',
  memoryUsagePercent: 0,
  totalProcesses: 0,
  runningServices: 0,
  openServicePorts: 0,
};

export interface Section1Data {
  purpose: string;
  purposeDetail: string;
  assetClassification: AssetClassificationRow[];
  steps: RiskStep[];
}

// ── Helpers ────────────────────────────────────────────────────
export function getAssetGrade(score: number): { label: string; style: string } {
  if (score >= 7) return { label: '1등급 (최우수)', style: 'bg-red-600 text-primary' };
  if (score >= 5) return { label: '2등급 (중요)', style: 'bg-slate-700 text-primary' };
  return { label: '3등급 (일반)', style: 'bg-slate-500 text-primary' };
}

export function calculateERV(t: number, control: number): number {
  // 잔여위협(ERV) = 위협수준 × (1 - 통제효과)
  // e.g., t=3(상), control=0 → 3.0 / t=3, control=0.8 → 0.6
  return parseFloat((t * (1 - control)).toFixed(1));
}

export function calculateRV(risk: RiskItem, assetList: AssetItem[]): number {
  const asset = assetList.find(a => a.id === risk.assetId);
  if (!asset) return 0;
  // 자산가치(AV) = max(C, I, A) → 1~3
  const av = Math.max(asset.c, asset.i, asset.a);
  // 잔여위협(RT) = t × (1 - control) → 0~3
  const rt = calculateERV(risk.t, risk.control);
  // 위험도(RV) = AV × RT × 3.33 → 0~30 (DoA 최대값 30에 맞춤 스케일)
  // 표준 KISA 방식: 위험 = 자산가치 × (위협 - 통제)
  return Math.round(av * rt * 3.33);
}

// ── Default Data ───────────────────────────────────────────────
export const DEFAULT_ASSET_CLASSIFICATION: AssetClassificationRow[] = [
  { type: '서버', description: '업무를 위하여 대·내외적으로 사용되고 있는 운영체계가 설치된 서버 장비(EC2)' },
  { type: 'DBMS', description: '업무를 위하여 대·내외적으로 사용되고 있는 Database 시스템(RDS)' },
  { type: '웹서비스', description: '서비스 제공 및 업무 수행 목적으로 개발/구축한 웹어플리케이션 도메인 및 모바일 어플' },
  { type: '네트워크 장비', description: '라우터, 스위치 등 서비스 운영 및 제반 업무를 위해 설치된 네트워크 장비' },
  { type: '정보보호시스템', description: '서비스 보안 운영을 위한 방화벽, IDS 및 DDoS 대응 등의 보안 장비 및 솔루션' },
  { type: 'PC', description: '업무 수행 목적으로 정보를 처리하는 단말기 (PC, 노트북 등의 이동형 단말기)' },
  { type: '소프트웨어', description: '서비스 운영 및 업무용 패키지(개발 툴, DBMS 및 업무용 Utility 프로그램)' },
  { type: '문서정보', description: '정보보호 및 서비스 보안 운영상에서 발생하는 사내 지침서, 대외비 성격의 보고서 및 설계서' },
];

export const DEFAULT_STEPS: RiskStep[] = [
  { phase: '1단계', title: '자산분석', desc: '정보보호관리체계 범위 내 정보자산 식별 및 CIA 중요성 평가 실시' },
  { phase: '2단계', title: '잠재위험 분석', desc: '식별된 자산 별 잠재 위협 시나리오 도출 및 발생 빈도 평가' },
  { phase: '3단계', title: '보호대책 분석', desc: '자산별 실 운용 환경 취약점 진단 및 인증기준 GAP 분석을 통한 수준 평가' },
  { phase: '4단계', title: '위험도 평가', desc: '잠재위험 및 보호 대책 강도 기반 위험도 산출 및 허용 위험(DoA) 결정' },
  { phase: '5단계', title: '이행계획 수립', desc: '수용 기준 초과 위험 감소를 위한 최적 통제 계획 및 담당자 매핑' },
];

export const DEFAULT_ASSETS: AssetItem[] = [
  { id: 'AST01', name: '백엔드 서버 API', type: '서버', c: 3, i: 3, a: 3 },
  { id: 'AST02', name: '고객 정보 DB', type: 'DBMS', c: 3, i: 3, a: 3 },
  { id: 'AST03', name: '웹 서비스', type: '웹서비스', c: 2, i: 3, a: 3 },
  { id: 'AST04', name: '임직원 사내 PC', type: 'PC', c: 2, i: 2, a: 2 },
  { id: 'AST05', name: '정보보호 시스템 설정', type: '정보보호시스템', c: 3, i: 2, a: 3 },
  { id: 'AST06', name: '내부 관리자 웹', type: '웹서비스', c: 3, i: 3, a: 2 },
];

export const DEFAULT_RISKS: RiskItem[] = [
  { id: 'RSK01', assetId: 'AST01', scenario: '외부 DDoS 공격 발생으로 인한 백엔드 API 서비스 일시 마비 및 비정상 요청 유입', t: 3, control: 0.8, action: '안티 DDoS 및 CDN 서비스 우회 경로 고도화', response: '미판정' },
  { id: 'RSK02', assetId: 'AST02', scenario: '랜섬웨어 감염 및 비인가 SQL Injection 인젝션에 의한 고객 거래 원장 변조 위협', t: 3, control: 1.0, action: 'DB 접근 제어 규제 강화 및 주기적 감사 기록 보관', response: '미판정' },
  { id: 'RSK03', assetId: 'AST03', scenario: '개발 환경 내 유해 소스코드 주입 및 비인가 접근에 의한 중요 소스 노출 및 유출', t: 2, control: 0.5, action: '개발 서버 통합 인증 모듈(IAM) 탑재 및 이중 인증(MFA) 도입', response: '미판정' },
  { id: 'RSK04', assetId: 'AST04', scenario: '임직원 사내 업무망 메일 침투 피싱 사이트 유도를 통한 관리 계정 탈취 위협', t: 2, control: 0.2, action: 'PC 가상 영역 백신 검사 고도화 및 정기 모의 훈련', response: '미판정' },
  { id: 'RSK05', assetId: 'AST05', scenario: '정보보호 시스템 관리 정책 미흡으로 백도어 공격 유입에 의한 전체 세션 장악', t: 2, control: 1.0, action: 'CISO 인가자 이외 방화벽 Rule 변경 불허 정책', response: '미판정' },
  { id: 'RSK06', assetId: 'AST06', scenario: '가상자산 월렛 키를 물리 보관하지 않고 개인 계정에 노출 보관하여 키 탈취 위협', t: 3, control: 0.0, action: '하드웨어 콜드 월렛 소산 보관 도입 시급', response: '미판정' },
];

export const RISK_RESPONSE_OPTIONS: { value: RiskResponse; label: string; color: string; desc: string }[] = [
  { value: '미판정', label: '미판정', color: 'slate', desc: '판정 미완료' },
  { value: '수용', label: '위험수용', color: 'emerald', desc: '비용 대비 위험이 작아 현재 수준 유지' },
  { value: '감소', label: '위험감소', color: 'amber', desc: '보호대책을 적용하여 위험도를 감소시킴' },
  { value: '회피', label: '위험회피', color: 'blue', desc: '위험이 발생하는 근본 원인을 제거' },
  { value: '전이', label: '위험전이', color: 'purple', desc: '보험 가입 등 간접 대응으로 전가' },
];

export interface TocSection {
  id: string;
  label: string;
  href: string;
  subs?: { id: string; label: string; href: string }[];
  visible: boolean;
}

export const DEFAULT_TOC_SECTIONS: TocSection[] = [
  { id: 'cover', label: '표지 / 서명 날인', href: '#sec-cover', visible: true },
  {
    id: 'sec1', label: '1. 위험평가 개요', href: '#sec-1', visible: true,
    subs: [
      { id: 'sec1-1', label: '1.1 위험평가 목적', href: '#sec-1-1' },
      { id: 'sec1-2', label: '1.2 대상 범위', href: '#sec-1-2' },
      { id: 'sec1-3', label: '1.3 수행절차 및 방법', href: '#sec-1-3' },
    ],
  },
  {
    id: 'sec2', label: '2. 위험평가 수행결과', href: '#sec-2', visible: true,
    subs: [
      { id: 'sec2-1', label: '2.1 자산 분석', href: '#sec-2-1' },
      { id: 'sec2-2', label: '2.2 잠재위험 분석', href: '#sec-2-2' },
      { id: 'sec2-3', label: '2.3 기존 보호대책 분석', href: '#sec-2-3' },
      { id: 'sec2-4', label: '2.4 위험도 평가', href: '#sec-2-4' },
    ],
  },
];

export const LS_KEYS = {
  global: 'certsec_risk_global',
  assets: 'certsec_risk_assets',
  risks: 'certsec_risk_risks',
  toc: 'certsec_risk_toc',
};

// ── Component ──────────────────────────────────────────────────
