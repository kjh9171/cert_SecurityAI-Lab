'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from '@/lib/auth-client';
import toast from 'react-hot-toast';
import { RiskWorkspacePanel } from '@/components/security/RiskWorkspacePanel';

// ── Types ──────────────────────────────────────────────────────
interface AssetClassificationRow {
  type: string;
  description: string;
}

interface RiskStep {
  phase: string;
  title: string;
  desc: string;
}

interface AssetItem {
  id: string;
  name: string;
  type: string;
  c: number;
  i: number;
  a: number;
}

type RiskResponse = '미판정' | '수용' | '감소' | '회피' | '전이';

interface RiskItem {
  id: string;
  assetId: string;
  scenario: string;
  t: number; // threat level
  control: number; // control level (1, 0.8, 0.5, 0.2, 0)
  action: string;
  response?: RiskResponse;
  rationale?: string;
}

interface GlobalData {
  company: string;
  date: string;
  manager: string;
  director: string;
  doa: number;
  doaBasis?: string;
}

interface SystemMetricsData {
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

const DEFAULT_SYSTEM_METRICS: SystemMetricsData = {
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

interface Section1Data {
  purpose: string;
  purposeDetail: string;
  assetClassification: AssetClassificationRow[];
  steps: RiskStep[];
}

// ── Helpers ────────────────────────────────────────────────────
function getAssetGrade(score: number): { label: string; style: string } {
  if (score >= 7) return { label: '1등급 (최우수)', style: 'bg-red-600 text-[#1a1a1a]' };
  if (score >= 5) return { label: '2등급 (중요)', style: 'bg-slate-700 text-[#1a1a1a]' };
  return { label: '3등급 (일반)', style: 'bg-slate-500 text-[#1a1a1a]' };
}

function calculateERV(t: number, control: number): number {
  // 잔여위협(ERV) = 위협수준 × (1 - 통제효과)
  // e.g., t=3(상), control=0 → 3.0 / t=3, control=0.8 → 0.6
  return parseFloat((t * (1 - control)).toFixed(1));
}

function calculateRV(risk: RiskItem, assetList: AssetItem[]): number {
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
const DEFAULT_ASSET_CLASSIFICATION: AssetClassificationRow[] = [
  { type: '서버', description: '업무를 위하여 대·내외적으로 사용되고 있는 운영체계가 설치된 서버 장비(EC2)' },
  { type: 'DBMS', description: '업무를 위하여 대·내외적으로 사용되고 있는 Database 시스템(RDS)' },
  { type: '웹서비스', description: '서비스 제공 및 업무 수행 목적으로 개발/구축한 웹어플리케이션 도메인 및 모바일 어플' },
  { type: '네트워크 장비', description: '라우터, 스위치 등 서비스 운영 및 제반 업무를 위해 설치된 네트워크 장비' },
  { type: '정보보호시스템', description: '서비스 보안 운영을 위한 방화벽, IDS 및 DDoS 대응 등의 보안 장비 및 솔루션' },
  { type: 'PC', description: '업무 수행 목적으로 정보를 처리하는 단말기 (PC, 노트북 등의 이동형 단말기)' },
  { type: '소프트웨어', description: '서비스 운영 및 업무용 패키지(개발 툴, DBMS 및 업무용 Utility 프로그램)' },
  { type: '문서정보', description: '정보보호 및 서비스 보안 운영상에서 발생하는 사내 지침서, 대외비 성격의 보고서 및 설계서' },
];

const DEFAULT_STEPS: RiskStep[] = [
  { phase: '1단계', title: '자산분석', desc: '정보보호관리체계 범위 내 정보자산 식별 및 CIA 중요성 평가 실시' },
  { phase: '2단계', title: '잠재위험 분석', desc: '식별된 자산 별 잠재 위협 시나리오 도출 및 발생 빈도 평가' },
  { phase: '3단계', title: '보호대책 분석', desc: '자산별 실 운용 환경 취약점 진단 및 인증기준 GAP 분석을 통한 수준 평가' },
  { phase: '4단계', title: '위험도 평가', desc: '잠재위험 및 보호 대책 강도 기반 위험도 산출 및 허용 위험(DoA) 결정' },
  { phase: '5단계', title: '이행계획 수립', desc: '수용 기준 초과 위험 감소를 위한 최적 통제 계획 및 담당자 매핑' },
];

const DEFAULT_ASSETS: AssetItem[] = [
  { id: 'AST01', name: '백엔드 서버 API', type: '서버', c: 3, i: 3, a: 3 },
  { id: 'AST02', name: '고객 정보 DB', type: 'DBMS', c: 3, i: 3, a: 3 },
  { id: 'AST03', name: '웹 서비스', type: '웹서비스', c: 2, i: 3, a: 3 },
  { id: 'AST04', name: '임직원 사내 PC', type: 'PC', c: 2, i: 2, a: 2 },
  { id: 'AST05', name: '정보보호 시스템 설정', type: '정보보호시스템', c: 3, i: 2, a: 3 },
  { id: 'AST06', name: '내부 관리자 웹', type: '웹서비스', c: 3, i: 3, a: 2 },
];

const DEFAULT_RISKS: RiskItem[] = [
  { id: 'RSK01', assetId: 'AST01', scenario: '외부 DDoS 공격 발생으로 인한 백엔드 API 서비스 일시 마비 및 비정상 요청 유입', t: 3, control: 0.8, action: '안티 DDoS 및 CDN 서비스 우회 경로 고도화', response: '미판정' },
  { id: 'RSK02', assetId: 'AST02', scenario: '랜섬웨어 감염 및 비인가 SQL Injection 인젝션에 의한 고객 거래 원장 변조 위협', t: 3, control: 1.0, action: 'DB 접근 제어 규제 강화 및 주기적 감사 기록 보관', response: '미판정' },
  { id: 'RSK03', assetId: 'AST03', scenario: '개발 환경 내 유해 소스코드 주입 및 비인가 접근에 의한 중요 소스 노출 및 유출', t: 2, control: 0.5, action: '개발 서버 통합 인증 모듈(IAM) 탑재 및 이중 인증(MFA) 도입', response: '미판정' },
  { id: 'RSK04', assetId: 'AST04', scenario: '임직원 사내 업무망 메일 침투 피싱 사이트 유도를 통한 관리 계정 탈취 위협', t: 2, control: 0.2, action: 'PC 가상 영역 백신 검사 고도화 및 정기 모의 훈련', response: '미판정' },
  { id: 'RSK05', assetId: 'AST05', scenario: '정보보호 시스템 관리 정책 미흡으로 백도어 공격 유입에 의한 전체 세션 장악', t: 2, control: 1.0, action: 'CISO 인가자 이외 방화벽 Rule 변경 불허 정책', response: '미판정' },
  { id: 'RSK06', assetId: 'AST06', scenario: '가상자산 월렛 키를 물리 보관하지 않고 개인 계정에 노출 보관하여 키 탈취 위협', t: 3, control: 0.0, action: '하드웨어 콜드 월렛 소산 보관 도입 시급', response: '미판정' },
];

const RISK_RESPONSE_OPTIONS: { value: RiskResponse; label: string; color: string; desc: string }[] = [
  { value: '미판정', label: '미판정', color: 'slate', desc: '판정 미완료' },
  { value: '수용', label: '위험수용', color: 'emerald', desc: '비용 대비 위험이 작아 현재 수준 유지' },
  { value: '감소', label: '위험감소', color: 'amber', desc: '보호대책을 적용하여 위험도를 감소시킴' },
  { value: '회피', label: '위험회피', color: 'blue', desc: '위험이 발생하는 근본 원인을 제거' },
  { value: '전이', label: '위험전이', color: 'purple', desc: '보험 가입 등 간접 대응으로 전가' },
];

interface TocSection {
  id: string;
  label: string;
  href: string;
  subs?: { id: string; label: string; href: string }[];
  visible: boolean;
}

const DEFAULT_TOC_SECTIONS: TocSection[] = [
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

const LS_KEYS = {
  global: 'certsec_risk_global',
  assets: 'certsec_risk_assets',
  risks: 'certsec_risk_risks',
  toc: 'certsec_risk_toc',
};

// ── Component ──────────────────────────────────────────────────
export default function RiskAssessmentPage() {
  const { data: session } = useSession();
  const printRef = useRef<HTMLDivElement>(null);

  const [editMode, setEditMode] = useState(false);
  const [, setSavingToDB] = useState(false);
  const [gapSummary, setGapSummary] = useState<{ complianceRate: number; total: number; compliant: number; partial: number; nonCompliant: number } | null>(null);
  const [suggestedDoa, setSuggestedDoa] = useState<number | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const autoSaveTimer = useRef<NodeJS.Timeout | null>(null);

  const currentDate = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit' });
  const [globalData, setGlobalData] = useState<GlobalData>({
    company: '',
    date: currentDate,
    manager: '',
    director: '',
    doa: 22,
    doaBasis: '',
  });
  const [sec1, setSec1] = useState<Section1Data>({
    purpose: '회사의 정보보호관리체계 범위 내 정보자산을 대상으로 발생 가능한 잠재 위험을 식별 및 측정하고, 측정된 위험의 허용 여부를 판단할 수 있는 근거를 마련하기 위함이다.',
    purposeDetail: '정보자산 위험평가 결과에 따라, 각 위험에 대한 효과적인 대응책을 수립하여 자산의 위험수준을 감소시키는데 그 목적이 있다.',
    assetClassification: [...DEFAULT_ASSET_CLASSIFICATION],
    steps: [...DEFAULT_STEPS],
  });
  const [assetList, setAssetList] = useState<AssetItem[]>([]);
  const [riskList, setRiskList] = useState<RiskItem[]>([]);
  const [sysMetrics, setSysMetrics] = useState<SystemMetricsData>({ ...DEFAULT_SYSTEM_METRICS });
  const [sysMetricsLoading, setSysMetricsLoading] = useState(false);
  const [tocSections, setTocSections] = useState<TocSection[]>(DEFAULT_TOC_SECTIONS);
  const [editingTocIndex, setEditingTocIndex] = useState<number | null>(null);
  const [editingSubIndex, setEditingSubIndex] = useState<{ parent: number; child: number } | null>(null);

  // ── TOC 편집 핸들러 ───────────────────────────────────────
  const updateTocLabel = (index: number, label: string) => {
    setTocSections(prev => prev.map((s, i) => i === index ? { ...s, label } : s));
  };
  const updateSubLabel = (parentIdx: number, childIdx: number, label: string) => {
    setTocSections(prev => prev.map((s, i) => i === parentIdx && s.subs
      ? { ...s, subs: s.subs.map((sub, j) => j === childIdx ? { ...sub, label } : sub) }
      : s));
  };
  const addTocSection = () => {
    const newIdx = tocSections.length + 1;
    setTocSections(prev => [...prev, {
      id: `sec-custom-${Date.now()}`,
      label: `${newIdx}. 새 섹션`,
      href: `#sec-custom-${Date.now()}`,
      visible: true,
    }]);
  };
  const removeTocSection = (index: number) => {
    if (tocSections.length <= 1) return;
    setTocSections(prev => prev.filter((_, i) => i !== index));
  };
  const toggleTocVisibility = (index: number) => {
    setTocSections(prev => prev.map((s, i) => i === index ? { ...s, visible: !s.visible } : s));
  };
  const addSubSection = (parentIdx: number) => {
    setTocSections(prev => prev.map((s, i) => i === parentIdx
      ? { ...s, subs: [...(s.subs || []), { id: `sub-${Date.now()}`, label: '새 하위 항목', href: `#sub-${Date.now()}` }] }
      : s));
  };
  const removeSubSection = (parentIdx: number, childIdx: number) => {
    setTocSections(prev => prev.map((s, i) => i === parentIdx && s.subs
      ? { ...s, subs: s.subs.filter((_, j) => j !== childIdx) }
      : s));
  };

  // ── Load from localStorage / API ───────────────────────────
  useEffect(() => {
    const savedGlobal = localStorage.getItem(LS_KEYS.global);
    const savedAssets = localStorage.getItem(LS_KEYS.assets);
    const savedRisks = localStorage.getItem(LS_KEYS.risks);
    const savedToc = localStorage.getItem(LS_KEYS.toc);
    if (savedGlobal) {
      try { setGlobalData(JSON.parse(savedGlobal)); } catch { /* fall through */ }
    }
    if (savedAssets) {
      try { setAssetList(JSON.parse(savedAssets)); } catch { /* fall through */ }
    }
    if (savedRisks) {
      try {
        const parsed = JSON.parse(savedRisks) as RiskItem[];
        setRiskList(parsed.map(r => ({ ...r, response: r.response || '미판정' })));
      } catch { setRiskList(DEFAULT_RISKS); }
    } else {
      setRiskList(DEFAULT_RISKS);
    }
    if (savedToc) {
      try { setTocSections(JSON.parse(savedToc)); } catch { /* fall through */ }
    }
    loadUserProfile();
    loadLatestRiskReport();
    loadGapData();
    loadScanResults();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount; loaders are recreated each render
  }, []);

  // ── 자동 저장 (debounced 1.2s) ──────────────────────────────
  const saveReportToDB = async () => {
    setSavingToDB(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `위험분석 평가 보고서 - ${globalData.company || '미지정'}`,
          type: 'risk_assessment',
          content: JSON.stringify({ globalData, sec1, assetList, riskList }),
          status: 'draft',
        }),
      });
      if (res.ok) {
        setLastSavedAt(new Date());
      } else {
        toast.error('자동 저장 실패');
      }
    } catch {
      toast.error('서버 연결 실패');
    }
    setSavingToDB(false);
  };

  // ── DB에서 가장 최근 위험분석 보고서 자동 불러오기 ─────────
  const loadLatestRiskReport = async () => {
    try {
      const res = await fetch('/api/reports?type=risk_assessment&limit=1');
      if (res.ok) {
        const data = await res.json();
        const riskReports = (data.reports || []).filter((r: { type?: string }) => r.type === 'risk_assessment');
        if (riskReports.length > 0) {
          const latest = riskReports[0];
          const detailRes = await fetch(`/api/reports?id=${latest.id}&includeDetails=true`);
          if (detailRes.ok) {
            const detail = await detailRes.json();
            if (detail.report?.parsedContent) {
              const content = detail.report.parsedContent;
              if (content.globalData) setGlobalData(content.globalData);
              if (content.sec1) setSec1(content.sec1);
              if (content.assetList) setAssetList(content.assetList);
              if (content.riskList) setRiskList(content.riskList.map((r: RiskItem) => ({ ...r, response: r.response || '미판정' })));
            }
          }
        }
      }
    } catch { /* ignore */ }
  };

  // ── Gap 분석 데이터 자동 불러오기 ─────────────────────────
  const loadGapData = async () => {
    try {
      const res = await fetch('/api/gap/summary?year=2026');
      if (res.ok) {
        const gapData = await res.json();
        if (gapData.summary) {
          const complianceRate = gapData.summary.complianceRate || 0;
          setGapSummary({
            complianceRate,
            total: gapData.summary.total || 0,
            compliant: gapData.summary.compliant || 0,
            partial: gapData.summary.partial || 0,
            nonCompliant: gapData.summary.nonCompliant || 0,
          });
          // DoA 자동 산정: 준수율 기반 위험허용한계 계산
          let doa = 22;
          if (complianceRate < 40) doa = 26;
          else if (complianceRate < 60) doa = 24;
          else if (complianceRate >= 80) doa = 20;
          setSuggestedDoa(doa);
        }
      }
    } catch { /* ignore */ }
  };

  // ── 진단 결과 자동 불러오기 (Critical/High 취약점 → 위험 시나리오) ──
  const loadScanResults = async () => {
    try {
      const res = await fetch('/api/scan?limit=10');
      if (!res.ok) return;
      const data = await res.json();
      const scans: Array<{ id?: string; target?: string; vulnerabilities?: Array<{ severity?: string; title?: string; cveId?: string }>; score?: number }> = data.scans || data || [];
      const newRisks: RiskItem[] = [];
      let counter = 0;
      for (const scan of scans) {
        const vulns = scan.vulnerabilities || [];
        for (const v of vulns) {
          const sev = (v.severity || '').toUpperCase();
          if (sev !== 'CRITICAL' && sev !== 'HIGH') continue;
          counter += 1;
          const t = sev === 'CRITICAL' ? 3 : 2;
          const control = sev === 'CRITICAL' ? 0 : 0.2;
          newRisks.push({
            id: `RSK_SCAN_${String(counter).padStart(2, '0')}`,
            assetId: assetList[0]?.id || 'AST01',
            scenario: `[진단결과] ${scan.target || '서버'} — ${v.title || v.cveId || '취약점'} (심각도: ${sev})`,
            t, control,
            action: `${v.cveId || '해당 취약점'} 패치 적용 및 보안 설정 강화`,
            response: '미판정',
            rationale: `진단(${scan.id || 'scan'})에서 자동 추출`,
          });
          if (newRisks.length >= 20) break;
        }
        if (newRisks.length >= 20) break;
      }
      if (newRisks.length > 0) {
        setRiskList(prev => {
          const existingIds = new Set(prev.map(r => r.id));
          const merged = [...prev];
          for (const nr of newRisks) {
            if (!existingIds.has(nr.id)) merged.push(nr);
          }
          return merged;
        });
      }

      try {
        setSysMetricsLoading(true);
        const diagRes = await fetch('/api/diagnostics?limit=1');
        if (diagRes.ok) {
          const diagData = await diagRes.json();
          const diagnostic = diagData.diagnostics?.[0] || diagData.diagnostic;
          if (diagnostic) {
            setSysMetrics({
              osVersion: diagnostic.osInfo || diagnostic.osVersion || '확인되지 않음',
              kernelVersion: diagnostic.kernelVersion || '확인되지 않음',
              uptime: diagnostic.uptime || '확인되지 않음',
              cpuCores: diagnostic.cpuCores || diagnostic.cpu?.cores || 0,
              cpuLoad: diagnostic.cpuLoad || diagnostic.cpu?.load || '확인되지 않음',
              totalMemory: diagnostic.totalMemory || diagnostic.memory?.total || '확인되지 않음',
              usedMemory: diagnostic.usedMemory || diagnostic.memory?.used || '확인되지 않음',
              memoryUsagePercent: diagnostic.memoryUsagePercent ?? diagnostic.memory?.usagePercent ?? 0,
              totalProcesses: diagnostic.totalProcesses ?? 0,
              runningServices: diagnostic.runningServices ?? 0,
              openServicePorts: diagnostic.openServicePorts ?? 0,
            });
          }
        }
      } catch { /* empty */ }
      finally { setSysMetricsLoading(false); }
    } catch { /* ignore */ }
  };

  const loadUserProfile = async () => {
    // ── 1. Load user profile (name, company) ──
    try {
      const res = await fetch('/api/users/me');
      if (res.ok) {
        const data = await res.json();
        setGlobalData(prev => ({
          ...prev,
          manager: data.user?.name || prev.manager,
          company: data.user?.company || prev.company,
        }));
      }
    } catch { /* ignore */ }

    // ── 2. Load assets from API (store locally to avoid stale closure) ──
    let loadedAssets: AssetItem[] = [];
    try {
      const res = await fetch('/api/assets');
      if (res.ok) {
        const data = await res.json();
        if (data.assets && data.assets.length > 0) {
          loadedAssets = data.assets.map((a: { name: string; type: string }, i: number) => ({
            id: `AST${String(i + 1).padStart(2, '0')}`,
            name: a.name,
            type: a.type === 'SERVER' ? '서버' : a.type === 'NETWORK' ? '네트워크 장비' : a.type === 'DATABASE' ? 'DBMS' : a.type === 'WEB' ? '웹서비스' : a.type === 'CLOUD' ? '웹서비스' : a.type,
            c: 2,
            i: 2,
            a: 2,
          }));
          setAssetList(loadedAssets);
        }
      }
    } catch { /* ignore */ }

    // ── 3. Load diagnostic data to inform CIA scoring ──
    try {
      const diagRes = await fetch('/api/diagnostics');
      if (diagRes.ok) {
        const diagData = await diagRes.json();
        const diagnostics = diagData.diagnostics || [];
        // Use loadedAssets (from step 2) instead of state closure
        if (diagnostics.length > 0 && loadedAssets.length > 0) {
          const assetCiaUpdates: Record<string, { c: number; i: number; a: number }> = {};
          for (const d of diagnostics) {
            if (!d.asset?.name) continue;
            const matchAsset = loadedAssets.find(a => a.name === d.asset.name);
            if (matchAsset) {
              const totalVulns = (d.critical || 0) + (d.high || 0) + (d.medium || 0) + (d.low || 0);
              if (totalVulns > 0) {
                assetCiaUpdates[matchAsset.id] = {
                  c: Math.min(3, 1 + ((d.critical || 0) + (d.high || 0) > 0 ? 1 : 0)),
                  i: Math.min(3, 1 + ((d.medium || 0) > 0 ? 1 : 0)),
                  a: Math.min(3, 1 + ((d.low || 0) > 0 ? 1 : 0)),
                };
              }
            }
          }
          if (Object.keys(assetCiaUpdates).length > 0) {
            setAssetList(prev => prev.map(a =>
              assetCiaUpdates[a.id] ? { ...a, ...assetCiaUpdates[a.id] } : a
            ));
          }
        }
      }
    } catch { /* ignore */ }
  };

  // ── Persistence ────────────────────────────────────────────
  const saveState = useCallback(() => {
    localStorage.setItem(LS_KEYS.global, JSON.stringify(globalData));
    localStorage.setItem(LS_KEYS.assets, JSON.stringify(assetList));
    localStorage.setItem(LS_KEYS.risks, JSON.stringify(riskList));
    localStorage.setItem(LS_KEYS.toc, JSON.stringify(tocSections));
  }, [globalData, assetList, riskList, tocSections]);

  useEffect(() => {
    if (assetList.length > 0 || riskList.length > 0) saveState();
  }, [globalData, assetList, riskList, tocSections, saveState]);

  // ── Helpers ────────────────────────────────────────────────
  const getAssetName = (id: string) => assetList.find(a => a.id === id)?.name || '미등록 자산';
  const getReductionCount = () => riskList.filter(r => calculateRV(r, assetList) > globalData.doa).length;

  // ── Row Manipulation ───────────────────────────────────────
  const addAssetClassRow = () => {
    setSec1(prev => ({
      ...prev,
      assetClassification: [...prev.assetClassification, { type: '신규 유형', description: '설명을 입력하세요.' }],
    }));
  };
  const removeAssetClassRow = (index: number) => {
    if (sec1.assetClassification.length <= 1) return;
    setSec1(prev => ({
      ...prev,
      assetClassification: prev.assetClassification.filter((_, i) => i !== index),
    }));
  };

  const addAssetRow = () => {
    const newId = `AST${String(assetList.length + 1).padStart(2, '0')}`;
    setAssetList(prev => [...prev, { id: newId, name: '새로운 중요 자산', type: '서버', c: 2, i: 2, a: 2 }]);
  };
  const removeAssetRow = (id: string) => {
    if (assetList.length <= 1) return;
    if (riskList.some(r => r.assetId === id)) {
      if (!confirm('해당 자산을 참조하고 있는 위험도 상세 평가 항목도 삭제 또는 변경될 수 있습니다. 진행할까요?')) return;
    }
    setAssetList(prev => prev.filter(a => a.id !== id));
    setRiskList(prev => prev.filter(r => r.assetId !== id));
  };

  const addRiskRow = () => {
    if (assetList.length === 0) return alert('먼저 최소 1개 이상의 정보자산을 등록하셔야 합니다.');
    const newId = `RSK${String(riskList.length + 1).padStart(2, '0')}`;
    setRiskList(prev => [...prev, { id: newId, assetId: assetList[0].id, scenario: '신규 위협 시나리오 내용을 입력해 주세요.', t: 2, control: 0.5, action: '대응 조치 방안 마련', response: '미판정' }]);
  };
  const removeRiskRow = (id: string) => {
    if (riskList.length <= 1) return alert('최소 한 개 이상의 위험 분석 시나리오 항목이 존재해야 합니다.');
    setRiskList(prev => prev.filter(r => r.id !== id));
  };

  // ── Save assets to server (persist to /api/assets) ───────
  const [savingAssets, setSavingAssets] = useState(false);
  const saveAssetsToServer = async () => {
    setSavingAssets(true);
    try {
      for (const asset of assetList) {
        const body: Record<string, unknown> = {
          name: asset.name,
          type: asset.type === '서버' ? 'SERVER' : asset.type === 'DBMS' ? 'DATABASE' : asset.type === '웹서비스' ? 'WEB' : 'SERVER',
          address: asset.name,
          description: `${asset.type}, CIA: ${asset.c}/${asset.i}/${asset.a}`,
        };
        const assetId = asset.id.startsWith('AST') ? asset.id : null;
        if (assetId && assetList.find(a => a.id === assetId)) {
          // Check if this asset exists in the DB by searching by name
          const searchRes = await fetch('/api/assets');
          if (searchRes.ok) {
            const { assets: existingAssets } = await searchRes.json();
            const match = existingAssets.find((a: { id: string; name: string }) => a.name === asset.name);
            if (match) {
              body.id = match.id;
              await fetch('/api/assets', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
              });
              continue;
            }
          }
        }
        await fetch('/api/assets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
      }
      toast.success('자산 정보가 서버에 저장되었습니다.');
    } catch {
      toast.error('자산 저장 중 오류 발생');
    }
    setSavingAssets(false);
  };

  // ── Print ──────────────────────────────────────────────────
  const handlePrint = () => {
    setEditMode(false);
    setTimeout(() => window.print(), 100);
  };

  const handleReset = () => {
    if (confirm('모든 직접 수정 내용이 초기 템플릿 데이터로 되돌아갑니다. 초기화하시겠습니까?')) {
      localStorage.removeItem(LS_KEYS.global);
      localStorage.removeItem(LS_KEYS.assets);
      localStorage.removeItem(LS_KEYS.risks);
      localStorage.removeItem(LS_KEYS.toc);
      setGlobalData({ company: '', date: currentDate, manager: session?.user?.name || '', director: '', doa: 22, doaBasis: '' });
      setSec1({ purpose: '위험평가 목적', purposeDetail: '', assetClassification: [...DEFAULT_ASSET_CLASSIFICATION], steps: [...DEFAULT_STEPS] });
      setAssetList(DEFAULT_ASSETS);
      setRiskList(DEFAULT_RISKS);
      setTocSections(DEFAULT_TOC_SECTIONS);
      setLastSavedAt(null);
    }
  };

  // ── 자동 저장 (debounced 1.2s) ──────────────────────────────
  useEffect(() => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      saveReportToDB();
    }, 1200);
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- autosave debounce; saveReportToDB is recreated each render and would reset the timer constantly
  }, [globalData, sec1, assetList, riskList]);

  const CIA_LEVELS = [
    { value: 3, label: '3 (상)' },
    { value: 2, label: '2 (중)' },
    { value: 1, label: '1 (하)' },
  ];

  const CONTROL_OPTIONS = [
    { value: 1, label: 'Y (1.0)' },
    { value: 0.8, label: 'P (0.8)' },
    { value: 0.5, label: 'P (0.5)' },
    { value: 0.2, label: 'P (0.2)' },
    { value: 0, label: 'N (0.0)' },
  ];

  const THREAT_OPTIONS = [
    { value: 3, label: '3 (상)' },
    { value: 2, label: '2 (중)' },
    { value: 1, label: '1 (하)' },
  ];

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen">
      {/* ── Sticky Header ── */}
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] bg-[#f8fafc] px-4 py-3 no-print">
        <div className="flex items-center gap-2">
          <div className="border border-[#d1d5db] p-1.5 text-[#666666]">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          </div>
          <div>
            <h1 className="text-[13px] font-medium leading-tight text-[#3a3a3a]">위험분석 및 평가 보고서</h1>
            <p className="font-mono text-[12px] text-[#929292]">ISMS 인증 대비 위험 평가 도구</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setEditMode(!editMode)}
            className={`flex items-center gap-1.5 border px-3 py-1.5 text-[12px] font-medium transition-colors duration-300 ${editMode ? 'border-[#b0b0b0] text-[#1a1a1a]' : 'border-[#d9dde3] text-[#666666]'}`}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={editMode ? "M15 12a3 3 0 11-6 0 3 3 0 016 0z" : "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"} /></svg>
            {editMode ? '최종 보고서 보기' : '내용 수정하기'}
          </button>
          {lastSavedAt && (
            <span className="flex items-center gap-1 font-mono text-[12px] text-[#888888]">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
              자동 저장됨 · {lastSavedAt.toLocaleTimeString('ko-KR')}
            </span>
          )}
          <button onClick={handlePrint}
            className="flex items-center gap-1.5 border border-[#10b981] bg-[#10b981] px-3 py-1.5 text-[12px] font-medium text-white transition-colors duration-300 hover:bg-transparent hover:text-[#10b981]">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            인쇄 / PDF 저장
          </button>
          <button onClick={handleReset} className="border border-[#dc2626]/30 px-2 py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#dc2626]/80 transition-colors duration-300 hover:border-[#dc2626] hover:text-[#dc2626]" title="초기화">
            <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            초기화
          </button>
        </div>
      </div>

      <div className="no-print px-4 pt-4 md:px-6">
        <RiskWorkspacePanel />
      </div>

      <div className="flex w-full flex-col gap-6 p-4 md:flex-row md:p-6">
        {/* ── Sidebar (no-print) ── */}
        <aside className="w-full md:w-72 flex-shrink-0 flex flex-col gap-4 no-print">
          {/* Global Controls */}
          <div className="border border-[#e2e8f0] bg-white p-4">
            <h3 className="mb-3 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">
              <svg className="h-3.5 w-3.5 text-[#888888]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
              글로벌 평가 변수
            </h3>
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1.5">
                  <label className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">위험허용 한계치 (DoA)</label>
                  <span className="border border-emerald-500/30 px-2 py-0.5 font-mono text-[12px] text-emerald-600/80">≤ {globalData.doa} 점</span>
                </div>
                <div className="flex items-center gap-1.5 mb-1">
                  <button type="button" onClick={() => setGlobalData(prev => ({ ...prev, doa: Math.max(15, prev.doa - 1) }))} className="border-[#d9dde3] text-[#666666] w-6 h-6  text-xs font-bold">−</button>
                  <input type="number" min={15} max={30} step={1} value={globalData.doa}
                    onChange={e => setGlobalData(prev => ({ ...prev, doa: Math.min(30, Math.max(15, Number(e.target.value) || 22)) }))}
                    className="flex-1 border border-[#e2e8f0] bg-transparent px-1 py-1 text-center text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                  <button type="button" onClick={() => setGlobalData(prev => ({ ...prev, doa: Math.min(30, prev.doa + 1) }))} className="border-[#d9dde3] text-[#666666] w-6 h-6  text-xs font-bold">+</button>
                </div>
                <div className="flex items-center justify-between mb-1">
                  <p className="font-mono text-[12px] text-[#929292]">15~30점 범위 · DoA 초과 위험도는 위험 조치 대상</p>
                  {suggestedDoa !== null && suggestedDoa !== globalData.doa && (
                    <button
                      onClick={() => setGlobalData(prev => ({ ...prev, doa: suggestedDoa! }))}
                      className="border border-[#d9dde3] px-1.5 py-0.5 font-mono text-[12px] text-[#7d7d7d] transition-colors hover:border-[#10b981]/60 hover:text-[#10b981]"
                      title="갭분석 준수율 기반 자동 산정"
                    >
                      자동 산정: {suggestedDoa}점
                    </button>
                  )}
                </div>

              <details className="text-[12px]">
                <summary className="cursor-pointer font-mono text-[12px] uppercase tracking-[0.06em] text-[#7d7d7d] hover:text-[#10b981]">DoA 산출 기준 (ISMS-RI-01 §2.4)</summary>
                <table className="mt-1.5 w-full border border-[#e2e8f0] text-[12px] text-[#7d7d7d]">
                  <thead className="bg-[#f7f7f7] text-[#666666]">
                    <tr><th className="p-1 text-left">자산유형</th><th className="p-1 text-left">고려요소</th><th className="p-1">예상 DoA</th></tr>
                  </thead>
                  <tbody>
                    <tr className="border-t border-[#e2e8f0]"><td className="p-1">공통자산</td><td className="p-1">법적 요구사항 미준수 시 벌금·과태료</td><td className="p-1 text-center font-bold">26</td></tr>
                    <tr className="border-t border-[#e2e8f0]"><td className="p-1">공통자산</td><td className="p-1">관리과정 통제영역, 기존 보호대책 ≥0.8</td><td className="p-1 text-center font-bold">26</td></tr>
                    <tr className="border-t border-[#e2e8f0]"><td className="p-1">정보자산</td><td className="p-1">자산등급 2등급 이상 (자산평가 합계 5점+)</td><td className="p-1 text-center font-bold">22</td></tr>
                  </tbody>
                </table>
                <p className="mt-1.5 leading-tight text-[#929292]">※ 공통자산 = ISMS 인증 통제항목 80개 / 정보자산 = 서버·DBMS·웹 등</p>
                <p className="leading-tight text-[#929292]">※ DoA 초과건은 이행계획 수립, 수용건도 필요 시 포함 가능</p>
              </details>

              <div className="mt-2">
                <label className="font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888]">DoA 산출 근거 (선택)</label>
                <textarea value={globalData.doaBasis || ''} onChange={e => setGlobalData(prev => ({ ...prev, doaBasis: e.target.value }))} rows={2} placeholder="예: 정보자산 2등급 이상 다수, 법적 요구사항 준수 필요" className="mt-0.5 w-full border border-[#e2e8f0] bg-transparent px-1.5 py-1 text-[12px] text-[#4a4a4a] focus:border-[#10b981] focus:outline-none" />
              </div>
            </div>
            <hr className="my-3 border-[#e2e8f0]" />
            <div className="space-y-2">
              <div>
                <label className="font-mono text-[12px] text-[#929292] block mb-0.5">발행 기관</label>
                <input type="text" value={globalData.company} onChange={e => setGlobalData(prev => ({ ...prev, company: e.target.value }))}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
              </div>
              <div>
                <label className="font-mono text-[12px] text-[#929292] block mb-0.5">발행 일자</label>
                <input type="text" value={globalData.date} onChange={e => setGlobalData(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-mono text-[12px] text-[#929292] block mb-0.5">담당자</label>
                  <input type="text" value={globalData.manager} onChange={e => setGlobalData(prev => ({ ...prev, manager: e.target.value }))}
                    className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                </div>
                <div>
                  <label className="font-mono text-[12px] text-[#929292] block mb-0.5">책임자</label>
                  <input type="text" value={globalData.director} onChange={e => setGlobalData(prev => ({ ...prev, director: e.target.value }))}
                    className="w-full border border-[#e2e8f0] bg-transparent px-2 py-1 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none" />
                </div>
              </div>
            </div>
            {editMode && (
              <button onClick={saveAssetsToServer} disabled={savingAssets}
                className="mt-3 flex w-full items-center justify-center gap-1 border border-[#d1d5db] py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#666666] transition-colors hover:border-[#10b981] hover:text-[#10b981] disabled:opacity-40">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                {savingAssets ? '저장 중...' : '자산 서버 저장'}
              </button>
            )}
          </div>

          {/* Navigation */}
          <div className="border border-[#e2e8f0] bg-white p-4 md:sticky md:top-24">
            <h3 className="mb-3 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">
              <svg className="h-3.5 w-3.5 text-[#888888]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
              보고서 목차
            </h3>
            <nav className="space-y-0.5 text-xs">
              {tocSections.filter(s => s.visible).map((section, i) => (
                <div key={section.id}>
                  <div className="flex items-center gap-1 group">
                    <a href={section.href} className="block flex-1 px-2 py-1.5 text-[12px] font-medium text-[#737373] transition-colors hover:bg-[#f7f7f7] hover:text-[#10b981]">
                      {editMode && editingTocIndex === i ? (
                        <input
                          type="text" value={section.label}
                          onChange={e => updateTocLabel(i, e.target.value)}
                          onBlur={() => setEditingTocIndex(null)}
                          onKeyDown={e => e.key === 'Enter' && setEditingTocIndex(null)}
                          className="w-full border border-[#c0c0c0] bg-transparent px-1 py-0.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none"
                          autoFocus
                        />
                      ) : (
                        section.label
                      )}
                    </a>
                    {editMode && (
                      <div className="flex gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => { setEditingTocIndex(i); setEditingSubIndex(null); }} className="p-0.5 text-[#929292] hover:text-[#10b981]" title="이름 수정">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                        </button>
                        <button onClick={() => addSubSection(i)} className="p-0.5 text-[#929292] hover:text-emerald-600/80" title="하위 항목 추가">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                        </button>
                        <button onClick={() => toggleTocVisibility(i)} className="p-0.5 text-[#929292] hover:text-amber-600/80" title="표시/숨김">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                        </button>
                        <button onClick={() => removeTocSection(i)} className="p-0.5 text-[#929292] hover:text-[#dc2626]" title="삭제">
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                    )}
                  </div>
                  {section.subs?.map((sub, j) => (
                    <div key={sub.id} className="flex items-center gap-1 group ml-2">
                      <a href={sub.href} className="block flex-1 border-l border-[#e2e8f0] py-1 pl-4 pr-2 text-[12px] text-[#888888] transition-colors hover:text-[#10b981]">
                        {editMode && editingSubIndex?.parent === i && editingSubIndex?.child === j ? (
                          <input
                            type="text" value={sub.label}
                            onChange={e => updateSubLabel(i, j, e.target.value)}
                            onBlur={() => setEditingSubIndex(null)}
                            onKeyDown={e => e.key === 'Enter' && setEditingSubIndex(null)}
                            className="w-full border border-[#c0c0c0] bg-transparent px-1 py-0.5 text-[12px] text-[#3a3a3a] focus:border-[#10b981] focus:outline-none"
                            autoFocus
                          />
                        ) : (
                          sub.label
                        )}
                      </a>
                      {editMode && (
                        <div className="flex gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingSubIndex({ parent: i, child: j }); setEditingTocIndex(null); }} className="p-0.5 text-[#929292] hover:text-[#10b981]" title="이름 수정">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                          </button>
                          <button onClick={() => removeSubSection(i, j)} className="p-0.5 text-[#929292] hover:text-[#dc2626]" title="삭제">
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ))}
            </nav>
            {editMode && (
              <button onClick={addTocSection} className="mt-2 flex w-full items-center justify-center gap-1 border border-dashed border-[#d9dde3] py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] text-[#888888] transition-colors hover:border-[#10b981]/60 hover:text-[#10b981]">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                목차 항목 추가
              </button>
            )}
            <div className="mt-4 space-y-1 border border-[#e2e8f0] p-2.5 text-[12px] text-[#888888]">
              <p className="font-mono uppercase tracking-[0.08em] text-[#737373]">팁</p>
              <p className="text-[#929292]">연한 테두리 상자는 <strong className="text-[#666666]">직접 클릭하여 수정</strong>할 수 있습니다.</p>
              <p className="text-[#929292]">표 하단의 ⊕ 단추로 새 자산과 위협을 등록하세요.</p>
              {editMode && <p className="text-[#929292]">목차 항목에 마우스를 올리면 <strong className="text-[#666666]">편집/추가/삭제</strong> 버튼이 나타납니다.</p>}
            </div>

            {gapSummary !== null && gapSummary.total > 0 && (
              <div className="border border-[#e2e8f0] bg-white p-4">
                <h4 className="mb-2 flex items-center gap-1.5 font-mono text-[12px] uppercase tracking-[0.12em] text-[#7d7d7d]">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /></svg>
                  Gap 분석 현황 (자동 연동)
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-amber-600/80">{gapSummary.complianceRate}%</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">준수율</div>
                  </div>
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-[#4a4a4a]">{gapSummary.total}</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">전체 항목</div>
                  </div>
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-emerald-600/80">{gapSummary.compliant}</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">적합</div>
                  </div>
                  <div className="border border-[#e2e8f0] p-2 text-center">
                    <div className="text-[13px] font-medium text-[#dc2626]">{gapSummary.nonCompliant}</div>
                    <div className="font-mono text-[12px] uppercase text-[#929292]">부적합</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ── Main Content ── */}
        <div ref={printRef} className="risk-report-content print-container flex-grow max-w-full overflow-x-auto break-keep border border-slate-200 bg-white p-6 md:p-12 print:border-none [&_input]:text-gray-900 [&_textarea]:text-gray-900 [&_select]:text-gray-900">
          {/* ══════ COVER ══════ */}
          <section id="sec-cover" className="min-h-[500px] flex flex-col justify-between py-8 relative">
            {editMode && (
              <div className="flex justify-end no-print">
                <span className="border border-slate-300 px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.06em] text-slate-600"><svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> 표지 및 날인 수정 중</span>
              </div>
            )}
            <div className="flex justify-end">
              <table className="w-56 border border-slate-300 text-center text-[12px]">
                <tbody>
                  <tr>
                    <td className="bg-slate-100 border border-slate-300 font-bold py-1.5 w-10 text-gray-800" rowSpan={2}>결재</td>
                    <td className="bg-slate-50 border border-slate-300 py-1 font-semibold text-gray-800">담당자</td>
                    <td className="bg-slate-50 border border-slate-300 py-1 font-semibold text-gray-800">책임자</td>
                  </tr>
                  <tr className="h-12">
                    <td className="border border-slate-300 p-1.5 text-center align-middle">
                      {editMode ? (
                        <input type="text" value={globalData.manager} onChange={e => setGlobalData(p => ({ ...p, manager: e.target.value }))} className="w-full text-center border-b border-slate-400 focus:outline-none text-xs" />
                      ) : (
                        <span className="font-bold text-slate-700 text-xs">{globalData.manager}</span>
                      )}
                    </td>
                    <td className="border border-slate-300 p-1.5 text-center align-middle">
                      {editMode ? (
                        <input type="text" value={globalData.director} onChange={e => setGlobalData(p => ({ ...p, director: e.target.value }))} className="w-full text-center border-b border-slate-400 focus:outline-none text-xs" />
                      ) : (
                        <span className="font-bold text-slate-700 text-xs">{globalData.director}</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="my-16 text-center">
              <p className="mb-2 font-mono text-[12px] font-semibold uppercase tracking-[0.2em] text-slate-500">Information Security Risk Assessment</p>
              <h1 className="mb-4 inline-block border-b border-slate-900 pb-4 text-3xl font-semibold leading-tight tracking-tight text-slate-900 md:text-4xl">
                위험분석 및 평가 보고서
              </h1>
              <div className="mt-6 flex items-center justify-center gap-2">
                <span className="h-px w-10 bg-slate-300"></span>
                <p className="text-slate-500 text-xs tracking-widest uppercase">{globalData.company || '정보보안 위험평가 보고서'}</p>
                <span className="h-px w-10 bg-slate-300"></span>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-3">
              <div>
                <p className="font-semibold text-slate-700">{globalData.company}</p>
                <p className="text-[12px]">정보보호 관리체계(ISMS) 전담 조직</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-800 text-sm">{globalData.date}</p>
              </div>
            </div>
          </section>

          {/* ══════ SECTION 1 ══════ */}
          <section id="sec-1" className="mt-12 border-t pt-8 border-slate-200 print:break-before-page">
            <div className="flex items-center gap-3 mb-5">
              <span className="bg-slate-900 text-white text-base font-bold w-8 h-8 flex items-center justify-center ">1</span>
              <h2 className="text-xl font-bold text-slate-900">위험평가 개요</h2>
            </div>

            {/* 1.1 */}
            <div id="sec-1-1" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                1.1 위험평가 목적
              </h3>
              <div className="bg-slate-50 p-4  border border-slate-100 text-xs text-gray-800 leading-relaxed space-y-2">
                {editMode ? (
                  <>
                    <textarea value={sec1.purpose} onChange={e => setSec1(p => ({ ...p, purpose: e.target.value }))}
                      className="w-full h-20 p-2 text-xs  border border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white" />
                    <textarea value={sec1.purposeDetail} onChange={e => setSec1(p => ({ ...p, purposeDetail: e.target.value }))}
                      className="w-full h-20 p-2 text-xs  border border-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white" />
                  </>
                ) : (
                  <>
                    <p>{sec1.purpose}</p>
                    <p>{sec1.purposeDetail}</p>
                  </>
                )}
              </div>
            </div>

            {/* 1.2 */}
            <div id="sec-1-2" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                1.2 위험평가 대상 범위
              </h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                본 위험평가의 대상은 정보보호관리체계(ISMS) 인증 범위 내에 종속된 <span className="font-semibold text-slate-800">정보자산</span> 일체이며, 주요 자산 유형 분류 및 범위 정의는 다음과 같습니다.
              </p>
              <div className="overflow-x-auto border border-slate-200 ">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      {editMode && <th className="p-2 font-semibold text-center w-8 no-print">관리</th>}
                      <th className="p-2 font-semibold border-r border-slate-800 w-1/4">자산 유형</th>
                      <th className="p-2 font-semibold">주요 내역 및 범위 설명</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec1.assetClassification.map((row, i) => (
                      <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                        {editMode && (
                          <td className="p-2 text-center border-r border-slate-200 no-print">
                            <button onClick={() => removeAssetClassRow(i)} className="text-red-500 hover:text-red-700"><svg className="w-3.5 h-3.5 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" /></svg></button>
                          </td>
                        )}
                        <td className="p-2 font-semibold text-slate-800 border-r border-slate-200">
                          {editMode ? <input type="text" value={row.type} onChange={e => { const c = [...sec1.assetClassification]; c[i] = { ...c[i], type: e.target.value }; setSec1(p => ({ ...p, assetClassification: c })); }} className="w-full px-1.5 py-0.5 text-xs border border-slate-400  focus:outline-none" /> : <span>{row.type}</span>}
                        </td>
                        <td className="p-2 text-slate-600">
                          {editMode ? <input type="text" value={row.description} onChange={e => { const c = [...sec1.assetClassification]; c[i] = { ...c[i], description: e.target.value }; setSec1(p => ({ ...p, assetClassification: c })); }} className="w-full px-1.5 py-0.5 text-xs border border-slate-400  focus:outline-none" /> : <span>{row.description}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {editMode && (
                <div className="mt-1.5 text-right no-print">
                  <button onClick={addAssetClassRow} className="bg-slate-900 text-white hover:bg-slate-700 text-[12px] px-2 py-1  font-semibold transition">
                    <svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg> 자산 유형 추가
                  </button>
                </div>
              )}
            </div>

            {/* 1.3 */}
            <div id="sec-1-3" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                1.3 위험평가 수행절차 및 방법
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4">
                {sec1.steps.map((step, i) => (
                  <div key={i} className="bg-slate-50 border border-slate-200 p-3  relative ">
                    <div className="absolute top-1.5 right-2 text-2xl font-semibold text-slate-400">{i + 1}</div>
                    <div className="relative z-10">
                      <span className="border border-slate-300 px-1.5 py-0.5 font-mono text-[12px] uppercase text-slate-600">{step.phase}</span>
                      {editMode ? (
                        <input type="text" value={step.title} onChange={e => { const s = [...sec1.steps]; s[i] = { ...s[i], title: e.target.value }; setSec1(p => ({ ...p, steps: s })); }} className="w-full text-xs font-semibold border-b border-slate-400 focus:outline-none mt-1 bg-white" />
                      ) : (
                        <h4 className="font-bold text-slate-800 text-xs mt-1">{step.title}</h4>
                      )}
                      {editMode ? (
                        <textarea value={step.desc} onChange={e => { const s = [...sec1.steps]; s[i] = { ...s[i], desc: e.target.value }; setSec1(p => ({ ...p, steps: s })); }} className="w-full text-[12px] h-12 border border-slate-400  p-0.5 mt-0.5 focus:outline-none bg-white" />
                      ) : (
                        <p className="text-[12px] text-slate-500 leading-relaxed mt-1">{step.desc}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3  border border-slate-200">
                  <span className="bg-slate-200 text-slate-800 text-[12px] font-bold px-2 py-0.5 ">정량적 기법</span>
                  <ul className="mt-2 text-[12px] text-slate-600 space-y-1 list-disc pl-3 leading-relaxed">
                    <li>화폐 단위로 손실 수치를 식별 가능 시 사용</li>
                    <li>장점: 정량 자료로 비용 대비 효과가 직관적</li>
                    <li>단점: 신뢰도 높은 기준 자료 수집에 많은 리소스</li>
                  </ul>
                </div>
                <div className="border border-slate-300 bg-slate-50 p-3">
                  <span className="bg-slate-900 px-2 py-0.5 font-mono text-[12px] uppercase text-white">정성적 기법 (적용)</span>
                  <ul className="mt-2 text-[12px] text-slate-700 space-y-1 list-disc pl-3 leading-relaxed">
                    <li>위험의 세기를 구간이나 기술변수(상/중/하)로 표현</li>
                    <li>장점: 정량화 불가 정보 평가 용이 및 빠른 평가</li>
                    <li>단점: 평가 과정에 주관적 개입 여지 다수</li>
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* ══════ SECTION 2 ══════ */}
          <section id="sec-2" className="mt-12 border-t pt-8 border-slate-200 print:break-before-page">
            <div className="flex items-center gap-3 mb-5">
              <span className="bg-slate-900 text-white text-base font-bold w-8 h-8 flex items-center justify-center ">2</span>
              <h2 className="text-xl font-bold text-slate-900">위험평가 수행결과</h2>
            </div>

            {/* 2.1 Asset Analysis with CIA */}
            <div id="sec-2-1" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                2.1 자산 분석
              </h3>
              <p className="text-xs text-slate-600 mb-4">자산분석은 회사 자산의 중요성(CIA)을 정의하여 정보보호 가중치를 산정하는 기초 분석 과정입니다.</p>

              {/* CIA Criteria */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                {[
                  { title: '기밀성 (Confidentiality)', icon: 'C', color: 'bg-red-500', items: ['3점 (H): 유출 시 대외 이미지 및 중대 손실', '2점 (M): 유출 시 조직 내 부분적 손실', '1점 (L): 대외 공개 가능하며 영향도 거의 없음'] },
                  { title: '무결성 (Integrity)', icon: '✓', color: 'bg-slate-500', items: ['3점 (H): 변조 시 금융사고 또는 복구 불가', '2점 (M): 변조 시 업무 지연이나 검증 가능', '1점 (L): 변조 가능성 희박하며 영향 미미'] },
                  { title: '가용성 (Availability)', icon: 'A', color: 'bg-emerald-500', items: ['3점 (H): 사고 시 즉각 핵심 서비스 중단', '2점 (M): 장애 시 서비스 마비 방어되나 능률 감소', '1점 (L): 장애 시 우회 처리 가능 또는 지장 없음'] },
                ].map((cia, i) => (
                  <div key={i} className="bg-white border border-slate-200  overflow-hidden ">
                    <div className={`${cia.color} text-[#1a1a1a] px-3 py-1.5 text-[12px] font-bold uppercase tracking-wider flex justify-between items-center`}>
                      <span>{cia.title}</span>
                      <span>{cia.icon}</span>
                    </div>
                    <div className="p-2.5 text-[12px] space-y-1.5">
                      {cia.items.map((item, j) => (
                        <div key={j} className="flex items-start gap-1.5 text-slate-600">
                          <span className={`font-bold px-1  shrink-0 ${j === 0 ? `${cia.color} text-[#1a1a1a]` : 'bg-slate-100 text-slate-700'}`}>
                            {item.split(':')[0]}
                          </span>
                          <span>{item.split(':')[1] || item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Asset List Table */}
              <div className="mb-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                    [첨부1] 정보자산 식별 대장 및 보안 등급 평가표
                  </p>
                  <span className="text-[12px] text-slate-400 no-print">C, I, A 변경 시 자동 재계산</span>
                </div>
                <div className="overflow-x-auto border border-slate-200  ">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white text-center">
                        {editMode && <th className="p-2 font-semibold w-8 no-print">관리</th>}
                        <th className="p-2 font-semibold w-10">번호</th>
                        <th className="p-2 font-semibold text-left">자산명</th>
                        <th className="p-2 font-semibold w-20">자산 유형</th>
                        <th className="p-2 font-semibold w-14 text-red-600">C</th>
                        <th className="p-2 font-semibold w-14 text-slate-500">I</th>
                        <th className="p-2 font-semibold w-14 text-emerald-600">A</th>
                        <th className="p-2 font-semibold w-12">합계</th>
                        <th className="p-2 font-semibold w-20 text-center">보안 등급</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assetList.map((asset, i) => {
                        const total = asset.c + asset.i + asset.a;
                        const grade = getAssetGrade(total);
                        return (
                          <tr key={asset.id} className="border-b border-slate-100 hover:bg-slate-50/80 transition-all text-center">
                            {editMode && (
                              <td className="p-2 border-r border-slate-100 no-print">
                                <button onClick={() => removeAssetRow(asset.id)} className="text-red-500 hover:text-red-700"><svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                              </td>
                            )}
                            <td className="p-2 border-r border-slate-100 text-slate-500 font-mono">{String(i + 1).padStart(2, '0')}</td>
                            <td className="p-2 border-r border-slate-100 text-left text-slate-800 font-medium">
                              {editMode ? <input type="text" value={asset.name} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, name: e.target.value } : a))} className="w-full px-1.5 py-0.5 text-xs border border-slate-400  focus:outline-none" /> : <span>{asset.name}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-slate-600">
                              {editMode ? (
                                <select value={asset.type} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, type: e.target.value } : a))} className="w-full p-0.5 text-xs border border-slate-300  bg-white">
                                  {sec1.assetClassification.map(cls => <option key={cls.type} value={cls.type}>{cls.type}</option>)}
                                </select>
                              ) : <span>{asset.type}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold">
                              {editMode ? (
                                <select value={asset.c} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, c: Number(e.target.value) } : a))} className="w-full text-center border  p-0.5 text-xs bg-white border-slate-300">
                                  {CIA_LEVELS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span>{asset.c}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold">
                              {editMode ? (
                                <select value={asset.i} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, i: Number(e.target.value) } : a))} className="w-full text-center border  p-0.5 text-xs bg-white border-slate-300">
                                  {CIA_LEVELS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span>{asset.i}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold">
                              {editMode ? (
                                <select value={asset.a} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, a: Number(e.target.value) } : a))} className="w-full text-center border  p-0.5 text-xs bg-white border-slate-300">
                                  {CIA_LEVELS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span>{asset.a}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-mono font-bold text-slate-700 bg-slate-50">{total}</td>
                            <td className="p-2 text-center">
                              <span className={`inline-block border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.06em] ${grade.style}`}>{grade.label}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {editMode && (
                  <div className="mt-2 text-right no-print">
                    <button onClick={addAssetRow} className="border border-slate-900 bg-slate-900 px-3 py-1.5 font-mono text-[12px] uppercase text-white transition-colors hover:bg-transparent hover:text-slate-900">
                      <svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg> 새 정보자산 등록
                    </button>
                  </div>
                )}
              </div>

              {/* 자산 보안등급 산정 기준 */}
              <div className="mt-4 border-l-2 border-slate-400 bg-slate-50 p-3">
                <h4 className="text-xs font-bold text-blue-900 mb-2">자산 보안등급 산정 기준</h4>
                <p className="text-[12px] text-slate-700 mb-2">자산 중요도 합계 = 기밀성(C) + 무결성(I) + 가용성(A). 합계 점수에 따라 아래 등급을 부여합니다 (1등급 자산의 점수 분포를 가장 넓게하여 중요자산 보안관리 강화).</p>
                <table className="w-full text-[12px] border-collapse">
                  <thead><tr className="bg-blue-100 text-blue-900"><th className="p-1.5 text-left">등급</th><th className="p-1.5 text-left">자산 중요도 합계</th><th className="p-1.5 text-left">관리 강도</th></tr></thead>
                  <tbody>
                    <tr className="border-t border-slate-300"><td className="p-1.5 font-bold text-red-700">1등급 (상)</td><td className="p-1.5 text-slate-800">7 ~ 9점</td><td className="p-1.5 text-slate-800">최우선 보안관리 대상, 전건 위험조치</td></tr>
                    <tr className="border-t border-slate-300"><td className="p-1.5 font-bold text-amber-700">2등급 (중)</td><td className="p-1.5 text-slate-800">5 ~ 6점</td><td className="p-1.5 text-slate-800">중요 자산, DoA(22) 초과 시 전건 위험조치</td></tr>
                    <tr className="border-t border-slate-300"><td className="p-1.5 font-bold text-slate-700">3등급 (하)</td><td className="p-1.5 text-slate-800">3 ~ 4점</td><td className="p-1.5 text-slate-800">일반 자산, 위험 수용 검토 가능</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ── 진단 시스템 분석 참조 데이터 (Section 2.1 내 통합) ── */}
            <details className="mb-5 bg-slate-50 border border-slate-200  overflow-hidden group">
              <summary className="px-4 py-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-100 transition-colors flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <svg className="w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>
                  진단 시스템 분석 참조 데이터
                </span>
                <span className="flex items-center gap-1.5">
                  {sysMetricsLoading && (
                    <svg className="w-3 h-3 text-slate-400 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  )}
                  <span className="text-[12px] text-slate-400 group-hover:text-slate-600 transition-colors">진단 결과 기반 자동 수집</span>
                </span>
              </summary>
              <div className="p-4 border-t border-slate-200">
                {sysMetricsLoading ? (
                  <div className="flex items-center justify-center py-8 text-xs text-slate-400">
                    <svg className="w-5 h-5 mr-2 text-slate-400 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                    진단 데이터 불러오는 중...
                  </div>
                ) : (<>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 text-[12px]">
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">OS 버전</span>
                    {editMode ? (
                      <input type="text" value={sysMetrics.osVersion} onChange={e => setSysMetrics(p => ({ ...p, osVersion: e.target.value }))} className="w-full mt-0.5 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.osVersion}</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">커널 버전</span>
                    {editMode ? (
                      <input type="text" value={sysMetrics.kernelVersion} onChange={e => setSysMetrics(p => ({ ...p, kernelVersion: e.target.value }))} className="w-full mt-0.5 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.kernelVersion}</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">가동 시간</span>
                    {editMode ? (
                      <input type="text" value={sysMetrics.uptime} onChange={e => setSysMetrics(p => ({ ...p, uptime: e.target.value }))} className="w-full mt-0.5 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.uptime}</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">CPU</span>
                    {editMode ? (
                      <div className="flex gap-1 items-center mt-0.5">
                        <input type="number" value={sysMetrics.cpuCores} onChange={e => setSysMetrics(p => ({ ...p, cpuCores: Number(e.target.value) }))} className="w-10 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                        <span className="text-slate-400 text-[12px]">코어</span>
                        <input type="text" value={sysMetrics.cpuLoad} onChange={e => setSysMetrics(p => ({ ...p, cpuLoad: e.target.value }))} className="w-14 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                      </div>
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.cpuCores}코어 ({sysMetrics.cpuLoad})</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">메모리</span>
                    {editMode ? (
                      <div className="flex gap-1 items-center mt-0.5">
                        <input type="text" value={sysMetrics.usedMemory} onChange={e => setSysMetrics(p => ({ ...p, usedMemory: e.target.value }))} className="w-14 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" placeholder="사용" />
                        <span className="text-slate-400">/</span>
                        <input type="text" value={sysMetrics.totalMemory} onChange={e => setSysMetrics(p => ({ ...p, totalMemory: e.target.value }))} className="w-14 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" placeholder="전체" />
                        <span className="text-slate-400 text-[12px]">({sysMetrics.memoryUsagePercent}%)</span>
                      </div>
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.usedMemory} / {sysMetrics.totalMemory} ({sysMetrics.memoryUsagePercent}%)</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">프로세스</span>
                    {editMode ? (
                      <input type="number" value={sysMetrics.totalProcesses} onChange={e => setSysMetrics(p => ({ ...p, totalProcesses: Number(e.target.value) }))} className="w-full mt-0.5 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.totalProcesses}개</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">실행 서비스</span>
                    {editMode ? (
                      <input type="number" value={sysMetrics.runningServices} onChange={e => setSysMetrics(p => ({ ...p, runningServices: Number(e.target.value) }))} className="w-full mt-0.5 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.runningServices}개</span>
                    )}
                  </div>
                  <div className="bg-white  p-2.5 border border-slate-100">
                    <span className="text-slate-400 block text-[12px]">열린 포트</span>
                    {editMode ? (
                      <input type="number" value={sysMetrics.openServicePorts} onChange={e => setSysMetrics(p => ({ ...p, openServicePorts: Number(e.target.value) }))} className="w-full mt-0.5 text-xs font-semibold text-slate-800 border border-slate-400  px-1 py-0.5" />
                    ) : (
                      <span className="font-semibold text-slate-800">{sysMetrics.openServicePorts}개</span>
                    )}
                  </div>
                </div>
                <p className="text-[12px] text-slate-400 mt-2 leading-relaxed">※ 시스템 분석 데이터는 진단 결과에서 자동 추출되었으며, 자산 중요도(CIA) 평가 및 위험도 산정의 참고 자료로 활용됩니다. 편집 모드에서 수정할 수 있습니다.</p>
                </>)}
              </div>
            </details>

            {/* 2.2 Threat Analysis */}
            <div id="sec-2-2" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                2.2 잠재위험 분석
              </h3>
              <p className="text-xs text-slate-600 mb-3">
                잠재위험 분석은 자산이 보유한 취약점을 침해하여 조직에 정보 보안 문제를 유발하는 시나리오를 정의하고 분석하는 단계입니다.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                <div className="bg-slate-50 border border-slate-200 p-3 ">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-1.5">
                    <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    고의적 위협
                  </h4>
                  <p className="text-[12px] text-slate-500 leading-relaxed">사람에 의한 의도적 침해 활동 (외부 해커 침해, 자원 오남용, 핵심 데이터 도난, 물리적 단말 및 문서 탈취 등)</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-3 ">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-1.5">
                    <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                    비고의적 위협
                  </h4>
                  <p className="text-[12px] text-slate-500 leading-relaxed">내부 관리자의 인적 실수 또는 장애 (사용자 권한 오설정, 랜섬웨어 등 감염, 시스템 및 서비스 장애, 인프라 단절 등)</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-3 ">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-1.5">
                    <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-4.5-7.2A3.5 3.5 0 005.5 10 4.5 4.5 0 003 15z" /></svg>
                    환경적 위협
                  </h4>
                  <p className="text-[12px] text-slate-500 leading-relaxed">천재지변 등 외부 물리 요인 (서버실 화재, IDC 정전, 침수 피해, 물리 백업 전력 공급 차단 등)</p>
                </div>
              </div>
              <div className="bg-blue-50/50 border border-blue-100 p-3 ">
                <h4 className="text-[12px] font-bold text-blue-800 mb-1.5">잠재위험 발생빈도 및 위협 점수 기준</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[12px] text-slate-600">
                  <div><strong className="text-slate-800">상 (3점):</strong> 매주 1회 이상 높은 빈도로 예상되거나 벌금 및 과징금을 수반하는 강력한 컴플라이언스 훼손 위협</div>
                  <div><strong className="text-slate-800">중 (2점):</strong> 한 달에 1회 이상 발생하여 시스템 성능에 고부하가 생기거나 부분적 정보 훼손 위협</div>
                  <div><strong className="text-slate-800">하 (1점):</strong> 자연재해 수준의 이례적인 주기이거나 복원 절차가 단순하고 가벼운 취약 요소</div>
                </div>
              </div>

              <div className="mt-4 border-l-2 border-amber-500 bg-amber-50/60 p-3">
                <h4 className="text-xs font-bold text-amber-900 mb-2">잠재위험 수준 평가 기준 (ISMS-RI-01 §2.2 [표7])</h4>
                <p className="text-[12px] text-slate-700 mb-2">각 자산별 잠재위험 시나리오에 대해 위협이 실현될 가능성(발생빈도 × 영향도)을 다음 3단계로 평가합니다.</p>
                <table className="w-full text-[12px] border-collapse">
                  <thead><tr className="bg-amber-100 text-amber-900"><th className="p-1.5 text-left">평가</th><th className="p-1.5">가치</th><th className="p-1.5 text-left">평가 기준</th></tr></thead>
                  <tbody>
                    <tr className="border-t border-amber-200"><td className="p-1.5 font-bold text-red-700">상 (H)</td><td className="p-1.5 text-center text-slate-800">3</td><td className="p-1.5 text-slate-800">취약성을 이용해 위협이 실현될 가능성이 <strong>큰</strong> 위험 — 1주 1회 이상 발생 가능 또는 1주 1회 이하이나 법규위반(벌금·과태료) 수반</td></tr>
                    <tr className="border-t border-amber-200"><td className="p-1.5 font-bold text-amber-700">중 (M)</td><td className="p-1.5 text-center text-slate-800">2</td><td className="p-1.5 text-slate-800">위협 실현 가능성이 <strong>있는</strong> 위험 — 1개월 1회 이상 발생 가능 또는 1개월 1회 이하이나 주요 업무에 높은 영향</td></tr>
                    <tr className="border-t border-amber-200"><td className="p-1.5 font-bold text-slate-700">하 (L)</td><td className="p-1.5 text-center text-slate-800">1</td><td className="p-1.5 text-slate-800">위협 실현 가능성이 <strong>거의 없는</strong> 위험 — 발생 가능성 희박, 1년 1회 이하, 주요업무 미미한 영향</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2.3 Control Analysis */}
            <div id="sec-2-3" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                2.3 기존 보호대책 분석 및 미흡 수준(취약점) 산출
              </h3>
              <p className="text-xs text-slate-600 mb-3">
                기존 보호대책의 완성도에 따라 잠재 위험의 발생 확률이 감소합니다. 각 위험 통제 항목별로 평가 값(<strong className="text-slate-800">1: 최우수, 0: 미구현</strong>)을 산정해 잔존 노출위험 계산에 사용합니다.
              </p>
              <div className="bg-slate-50 border border-slate-200 p-3  text-[12px] space-y-1.5 max-w-lg">
                <div className="flex items-center gap-2"><span className="bg-emerald-500 text-white w-12 font-bold text-center py-0.5  text-[12px]">Y (1.0)</span><span className="text-slate-600">취약점을 완전히 보완하는 기존 보안 대책이 올바르게 설계 및 실시간 운용 중임</span></div>
                <div className="flex items-center gap-2"><span className="bg-amber-500 text-[#1a1a1a] w-12 font-bold text-center py-0.5  text-[12px]">P (0.5)</span><span className="text-slate-600">보안 기능이 기획 또는 구축 중이나, 완벽히 보편화되지 않아 잠재 우려가 남아있음</span></div>
                <div className="flex items-center gap-2"><span className="bg-red-500 text-[#1a1a1a] w-12 font-bold text-center py-0.5  text-[12px]">N (0.0)</span><span className="text-slate-600">보안 대책이 전무하거나, 설계와 다른 치명적 예외 운영 등으로 통제할 수 없음</span></div>
              </div>

              <div className="mt-4 border-l-2 border-slate-900 bg-slate-50 p-3">
                <h4 className="mb-2 font-mono text-[12px] uppercase tracking-[0.08em] text-slate-700">기존 보호대책 수준 평가 기준 (ISMS-RI-01 §2.3 [표8])</h4>
                <p className="text-[12px] text-slate-700 mb-2">각 통제항목별 이행현황에 따라 다음 점수를 부여하여 잠재위험 감소 효과를 산출합니다. P(부분이행)는 이행 수준에 따라 0.2~0.9까지 세분화됩니다.</p>
                <table className="w-full text-[12px] border-collapse">
                  <thead><tr className="bg-slate-200 text-slate-800"><th className="p-1.5 text-left">평가결과</th><th className="p-1.5 text-left">통제항목별 이행현황</th><th className="p-1.5">부여 점수</th></tr></thead>
                  <tbody>
                    <tr className="border-t border-slate-200"><td className="p-1.5 font-bold text-emerald-700">Y (적용)</td><td className="p-1.5 text-slate-800">잠재위험을 잘 방지할 수 있을 수준으로 현재 보호대책이 잘 적용되어 있음</td><td className="p-1.5 text-center font-bold text-slate-800">1.0</td></tr>
                    <tr className="border-t border-slate-200"><td className="p-1.5 font-bold text-amber-700">P (부분)</td><td className="p-1.5 text-slate-800">잠재위험을 일부 방지할 수 있을 수준으로 보호대책이 부분적으로 적용됨 (이행 수준에 따라 0.2~0.9)</td><td className="p-1.5 text-center font-bold text-slate-800">0.2 ~ 0.9</td></tr>
                    <tr className="border-t border-slate-200"><td className="p-1.5 font-bold text-red-700">N (미적용)</td><td className="p-1.5 text-slate-800">잠재위험을 방지하기 위한 보호대책이 적용되지 않음</td><td className="p-1.5 text-center font-bold text-slate-800">0.0</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2.4 Risk Evaluation */}
            <div id="sec-2-4" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="h-3.5 w-1 bg-slate-900"></span>
                2.4 위험도 평가 및 위험 허용 수준(DoA) 대응
              </h3>

              {/* RV Formula */}
              <div className="bg-slate-900 text-white p-5  mb-5">
                <h4 className="mb-2 font-mono text-[12px] font-bold uppercase tracking-[0.1em] text-slate-500">
                  <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  위험도(RV) 최종 계산식
                </h4>
                <div className="space-y-2 font-mono text-[12px]">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-1.5">
                    <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5  text-[12px]">노출위험</span>
                    <span className="text-slate-100">ERV = (잠재위험 값 - (잠재위험 값 × 기존 보호대책 값)) × 2</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5  text-[12px]">최종 위험도</span>
                    <span className="text-slate-100">RV = RV(C) + RV(I) + RV(A)</span>
                  </div>
                  <div className="text-[12px] text-slate-400 leading-normal pl-3 space-y-0.5">
                    <p>• RV(X) = ERV + 자산 중요도(X) + 자산등급 가중치 점수</p>
                    <p>• 자산등급 가중치 점수 ━ 1등급: 3점, 2등급: 2점, 3등급: 1점</p>
                  </div>
                </div>
              </div>

              {/* DoA 산출 기준 + 위험처리 방안 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
                <div className="border-l-2 border-red-500 bg-red-50/60 p-3">
                  <h4 className="text-xs font-bold text-red-900 mb-2">DoA(위험허용수준) 산출 기준 (ISMS-RI-01 §2.4)</h4>
                  <p className="text-[12px] text-slate-700 mb-2">자산유형별 고려요소를 검토하여 수용 가능한 위험수준(DoA)을 선정합니다. 공통자산은 법적 요건 준수를 위해 더 엄격한 DoA를 적용합니다.</p>
                  <table className="w-full text-[12px] border-collapse">
                    <thead><tr className="bg-red-100 text-red-900"><th className="p-1 text-left">자산유형</th><th className="p-1 text-left">고려요소</th><th className="p-1">예상 DoA</th></tr></thead>
                    <tbody>
                      <tr className="border-t border-red-200"><td className="p-1 text-slate-800">공통자산</td><td className="p-1 text-slate-800">조치 이행이 법적 요구사항 (벌금·과태료)</td><td className="p-1 text-center font-bold text-slate-800">26</td></tr>
                      <tr className="border-t border-red-200"><td className="p-1 text-slate-800">공통자산</td><td className="p-1 text-slate-800">관리과정 통제영역, 기존 보호대책 ≥0.8</td><td className="p-1 text-center font-bold text-slate-800">26</td></tr>
                      <tr className="border-t border-red-200"><td className="p-1 text-slate-800">정보자산</td><td className="p-1 text-slate-800">자산등급 2등급 이상 (자산평가 합계 5점+)</td><td className="p-1 text-center font-bold text-slate-800">22</td></tr>
                    </tbody>
                  </table>
                  <p className="text-[12px] text-slate-600 mt-1.5">※ 사용자 입력 DoA: <strong className="text-red-700">{globalData.doa}점</strong>{globalData.doaBasis ? ` · 근거: ${globalData.doaBasis}` : ''}</p>
                </div>

                <div className="border-l-2 border-slate-400 bg-slate-50 p-3">
                  <h4 className="mb-2 font-mono text-[12px] uppercase tracking-[0.08em] text-slate-700">위험처리 방안 4유형 (ISMS-RI-01 §2.4 [표9])</h4>
                  <p className="text-[12px] text-slate-700 mb-2">식별된 모든 위험을 처리하기에는 시간·비용 비효율. 위험 특성에 따라 4가지 방안 중 선택합니다.</p>
                  <table className="w-full text-[12px] border-collapse">
                    <thead><tr className="bg-slate-200 text-slate-800"><th className="p-1 text-left">구분</th><th className="p-1 text-left">처리 방안</th></tr></thead>
                    <tbody>
                    <tr className="border-t border-slate-200"><td className="p-1 font-bold text-emerald-700">위험 수용</td><td className="p-1 text-slate-800">비용효율 불리하거나 위험이 작아 별도 활동 없음 (예: 백업센터 구축 전 자연재해 수용)</td></tr>
                    <tr className="border-t border-slate-200"><td className="p-1 font-bold text-amber-700">위험 감소</td><td className="p-1 text-slate-800">보호대책을 적용하여 취약성 제거 → 위험도 감소 (예: 서버 보안설정 적용)</td></tr>
                    <tr className="border-t border-slate-200"><td className="p-1 font-bold text-blue-700">위험 회피</td><td className="p-1 text-slate-800">위험 근본 원인 제거 (예: 서비스 폐지, 서버 폐기)</td></tr>
                    <tr className="border-t border-slate-200"><td className="p-1 font-bold text-slate-700">위험 전이</td><td className="p-1 text-slate-800">간접 대응 (예: 보험 가입)</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Risk Assessment Table */}
              <div className="mb-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-2">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    [첨부5] 위험평가 상세 결과표
                  </p>
                  <div className="border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-[12px] uppercase text-slate-600 no-print">
                    DoA 기준: <span className="text-red-600 font-semibold">{globalData.doa}</span> 점 이하 수용
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200  ">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white text-center">
                        {editMode && <th className="p-2 font-semibold w-8 no-print">관리</th>}
                        <th className="p-2 font-semibold w-24 text-left">자산 정보</th>
                        <th className="p-2 font-semibold text-left">잠재위험 시나리오</th>
                        <th className="p-2 font-semibold w-14">위협(T)</th>
                        <th className="p-2 font-semibold w-16">대책수준</th>
                        <th className="p-2 font-semibold w-14">ERV</th>
                        <th className="p-2 font-semibold w-14 bg-slate-800">RV</th>
                        <th className="p-2 font-semibold w-28">대응 판정</th>
                      </tr>
                    </thead>
                    <tbody>
                      {riskList.map(risk => {
                        const rv = calculateRV(risk, assetList);
                        const erv = calculateERV(risk.t, risk.control);
                        return (
                          <tr key={risk.id} className={`border-b border-slate-100 hover:bg-slate-50 transition-all text-center ${rv > globalData.doa ? 'bg-red-50/50' : 'bg-white'}`}>
                            {editMode && (
                              <td className="p-2 border-r border-slate-100 no-print">
                                <button onClick={() => removeRiskRow(risk.id)} className="text-red-500 hover:text-red-700"><svg className="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
                              </td>
                            )}
                            <td className="p-2 border-r border-slate-100 text-left text-slate-700 font-semibold">
                              {editMode ? (
                                <select value={risk.assetId} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, assetId: e.target.value } : r))} className="w-full p-0.5 text-xs text-slate-800 border border-slate-300  bg-white" style={{ color: '#1e293b' }}>
                                  {assetList.map(ast => <option key={ast.id} value={ast.id}>{ast.name}</option>)}
                                </select>
                              ) : <span>{getAssetName(risk.assetId)}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-left text-slate-600">
                              {editMode ? (
                                <textarea value={risk.scenario} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, scenario: e.target.value } : r))} className="w-full p-0.5 text-xs text-slate-800 border border-slate-300  focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white" style={{ color: '#1e293b' }} rows={2} />
                              ) : <span className="text-[12px]">{risk.scenario}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100">
                              {editMode ? (
                                <select value={risk.t} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, t: Number(e.target.value) } : r))} className="w-full text-center border  p-0.5 text-xs font-bold text-slate-800 bg-white border-slate-300" style={{ color: '#1e293b' }}>
                                  {THREAT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span className="font-bold text-slate-800">{risk.t}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100">
                              {editMode ? (
                                <select value={risk.control} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, control: Number(e.target.value) } : r))} className="w-full text-center border  p-0.5 text-xs font-bold text-slate-800 bg-white border-slate-300" style={{ color: '#1e293b' }}>
                                  {CONTROL_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : (
                                <span className={`font-bold ${risk.control === 1 ? 'text-emerald-600' : risk.control === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                                  {risk.control === 1 ? 'Y (1.0)' : risk.control === 0 ? 'N (0.0)' : `P (${risk.control})`}
                                </span>
                              )}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-mono font-bold text-slate-700 bg-slate-50">{erv}</td>
                            <td className={`p-2 border-r border-slate-100 font-mono font-bold ${rv > globalData.doa ? 'text-white bg-red-700' : 'text-white bg-slate-800'}`}>{rv}</td>
                            <td className="p-2">
                              <div className="flex flex-col items-center gap-0.5">
                                {editMode ? (
                                  <select value={risk.response || '미판정'} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, response: e.target.value as RiskResponse } : r))} className="w-full text-center border  p-0.5 text-[12px] font-semibold text-slate-800 bg-white border-slate-300" style={{ color: '#1e293b' }}>
                                    {RISK_RESPONSE_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                  </select>
                                ) : (() => {
                                  const resp = risk.response || '미판정';
                                  const opt = RISK_RESPONSE_OPTIONS.find(o => o.value === resp) || RISK_RESPONSE_OPTIONS[0];
                                  const colorClass = { slate: 'bg-slate-100 text-slate-700 border-slate-200', emerald: 'bg-emerald-100 text-emerald-800 border-emerald-200', amber: 'bg-amber-100 text-amber-800 border-amber-200', blue: 'bg-slate-100 text-slate-700 border-slate-300', purple: 'bg-slate-100 text-slate-700 border-slate-300' }[opt.color];
                                  const icon = { 수용: '○', 감소: '△', 회피: '×', 전이: '→', 미판정: '?' }[resp];
                                  return <span className={`inline-block text-[12px] font-semibold px-1.5 py-0.5  border ${colorClass}`}>{icon} {opt.label}</span>;
                                })()}
                                {editMode ? (
                                  <input type="text" value={risk.action} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, action: e.target.value } : r))} className="w-full text-[12px] text-slate-800 border border-slate-300  px-0.5 bg-white" style={{ color: '#1e293b' }} placeholder="조치 방안" />
                                ) : (
                                  <span className="text-[12px] text-slate-500 truncate max-w-[120px] block" title={risk.action}>{risk.action}</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {editMode && (
                  <div className="mt-2 text-right no-print">
                    <button onClick={addRiskRow} className="bg-amber-600 hover:bg-amber-700 text-[#1a1a1a] text-[12px] px-3 py-1.5  font-bold  transition">
                      <svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg> 새 위험 시나리오 추가
                    </button>
                  </div>
                )}
              </div>

              {/* Dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                <div className="border border-slate-200 p-3  bg-slate-50">
                  <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /></svg>
                    위험 평가 현황
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2  border border-slate-100">
                      <p className="text-[12px] text-slate-400">총 시나리오</p>
                      <p className="text-base font-semibold text-slate-700">{riskList.length}</p>
                    </div>
                    <div className="bg-white p-2  border border-slate-100">
                      <p className="text-[12px] text-red-600">감소 조치 대상</p>
                      <p className="text-base font-semibold text-red-600">{getReductionCount()}</p>
                    </div>
                    <div className="bg-white p-2  border border-slate-100">
                      <p className="text-[12px] text-emerald-600">수용 가능</p>
                      <p className="text-base font-semibold text-emerald-600">{riskList.length - getReductionCount()}</p>
                    </div>
                  </div>
                </div>
                <div className="border border-slate-200 p-3  bg-slate-50">
                  <h4 className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    위험처리 사후 절차 방침
                  </h4>
                  <p className="text-[12px] text-slate-500 leading-relaxed">
                    위험 감소 대상(위험도 초과 자산)은 통제 설계 기준에 따라 보안 조치 이행 계획서를 수립하여 담당자 및 목표 일정을 배정해야 하며, 최종 잔존위험도가 본 <span className="font-bold text-slate-800">DoA 이하(≤ {globalData.doa})</span>로 수렴되는 것을 목표로 통제 검증을 진행해야 합니다.
                  </p>
                </div>
              </div>
            </div>
          </section>



          {/* ══════ FOOTER ══════ */}
          <footer className="mt-12 border-t border-slate-200 pt-5 text-center text-[12px] text-slate-400">
            <p>© {globalData.company || '정보보안 위험평가 기관'}. All Rights Reserved. 본 문서는 대외비 정보 자산으로 인가되지 않은 무단 복제 및 전재를 전면 금지합니다.</p>
            <p className="mt-1 font-mono">Printed by Risk Assessment System v2.0</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
