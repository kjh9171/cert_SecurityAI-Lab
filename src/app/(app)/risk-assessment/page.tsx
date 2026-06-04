'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';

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

interface RiskItem {
  id: string;
  assetId: string;
  scenario: string;
  t: number; // threat level
  control: number; // control level (1, 0.8, 0.5, 0.2, 0)
  action: string;
}

interface GlobalData {
  company: string;
  date: string;
  manager: string;
  director: string;
  doa: number;
}

interface Section1Data {
  purpose: string;
  purposeDetail: string;
  assetClassification: AssetClassificationRow[];
  steps: RiskStep[];
}

// ── Helpers ────────────────────────────────────────────────────
function getAssetGrade(score: number): { label: string; style: string } {
  if (score >= 7) return { label: '1등급 (최우수)', style: 'bg-red-500 text-white' };
  if (score >= 5) return { label: '2등급 (중요)', style: 'bg-blue-500 text-white' };
  return { label: '3등급 (일반)', style: 'bg-slate-500 text-white' };
}

function calculateERV(t: number, control: number): number {
  return parseFloat(((t - t * control) * 2).toFixed(1));
}

function calculateRV(risk: RiskItem, assetList: AssetItem[]): number {
  const asset = assetList.find(a => a.id === risk.assetId);
  if (!asset) return 0;
  const erv = calculateERV(risk.t, risk.control);
  const totalAssetScore = asset.c + asset.i + asset.a;
  let weight = 1;
  if (totalAssetScore >= 7) weight = 3;
  else if (totalAssetScore >= 5) weight = 2;
  const rv_c = erv + asset.c + weight;
  const rv_i = erv + asset.i + weight;
  const rv_a = erv + asset.a + weight;
  return Math.round(rv_c + rv_i + rv_a);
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
  { id: 'RSK01', assetId: 'AST01', scenario: '외부 DDoS 공격 발생으로 인한 백엔드 API 서비스 일시 마비 및 비정상 요청 유입', t: 3, control: 0.8, action: '안티 DDoS 및 CDN 서비스 우회 경로 고도화' },
  { id: 'RSK02', assetId: 'AST02', scenario: '랜섬웨어 감염 및 비인가 SQL Injection 인젝션에 의한 고객 거래 원장 변조 위협', t: 3, control: 1.0, action: 'DB 접근 제어 규제 강화 및 주기적 감사 기록 보관' },
  { id: 'RSK03', assetId: 'AST03', scenario: '개발 환경 내 유해 소스코드 주입 및 비인가 접근에 의한 중요 소스 노출 및 유출', t: 2, control: 0.5, action: '개발 서버 통합 인증 모듈(IAM) 탑재 및 이중 인증(MFA) 도입' },
  { id: 'RSK04', assetId: 'AST04', scenario: '임직원 사내 업무망 메일 침투 피싱 사이트 유도를 통한 관리 계정 탈취 위협', t: 2, control: 0.2, action: 'PC 가상 영역 백신 검사 고도화 및 정기 모의 훈련' },
  { id: 'RSK05', assetId: 'AST05', scenario: '정보보호 시스템 관리 정책 미흡으로 백도어 공격 유입에 의한 전체 세션 장악', t: 2, control: 1.0, action: 'CISO 인가자 이외 방화벽 Rule 변경 불허 정책' },
  { id: 'RSK06', assetId: 'AST06', scenario: '가상자산 월렛 키를 물리 보관하지 않고 개인 계정에 노출 보관하여 키 탈취 위협', t: 3, control: 0.0, action: '하드웨어 콜드 월렛 소산 보관 도입 시급' },
];

const LS_KEYS = {
  global: 'certsec_risk_global',
  assets: 'certsec_risk_assets',
  risks: 'certsec_risk_risks',
};

// ── Component ──────────────────────────────────────────────────
export default function RiskAssessmentPage() {
  const { data: session } = useSession();
  const printRef = useRef<HTMLDivElement>(null);

  // ── State ──────────────────────────────────────────────────
  const [editMode, setEditMode] = useState(false);
  const [reportList, setReportList] = useState<{ id: string; title: string; createdAt: string; status: string }[]>([]);
  const [showReportHistory, setShowReportHistory] = useState(false);
  const [savingToDB, setSavingToDB] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);
  const [dbMessage, setDbMessage] = useState<string | null>(null);
  const [showGapData, setShowGapData] = useState(false);
  const [gapSummary, setGapSummary] = useState<{ complianceRate: number; total: number; compliant: number; partial: number; nonCompliant: number } | null>(null);

  const currentDate = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: '2-digit' });
  const [globalData, setGlobalData] = useState<GlobalData>({
    company: '',
    date: currentDate,
    manager: '',
    director: '',
    doa: 22,
  });
  const [sec1, setSec1] = useState<Section1Data>({
    purpose: '회사의 정보보호관리체계 범위 내 정보자산을 대상으로 발생 가능한 잠재 위험을 식별 및 측정하고, 측정된 위험의 허용 여부를 판단할 수 있는 근거를 마련하기 위함이다.',
    purposeDetail: '정보자산 위험평가 결과에 따라, 각 위험에 대한 효과적인 대응책을 수립하여 자산의 위험수준을 감소시키는데 그 목적이 있다.',
    assetClassification: [...DEFAULT_ASSET_CLASSIFICATION],
    steps: [...DEFAULT_STEPS],
  });
  const [assetList, setAssetList] = useState<AssetItem[]>([]);
  const [riskList, setRiskList] = useState<RiskItem[]>([]);

  // ── Load from localStorage / API ───────────────────────────
  useEffect(() => {
    // Always load latest data from APIs — localStorage serves only as cache
    const savedGlobal = localStorage.getItem(LS_KEYS.global);
    const savedAssets = localStorage.getItem(LS_KEYS.assets);
    const savedRisks = localStorage.getItem(LS_KEYS.risks);
    if (savedGlobal) {
      try { setGlobalData(JSON.parse(savedGlobal)); } catch { /* fall through */ }
    }
    if (savedAssets) {
      try { setAssetList(JSON.parse(savedAssets)); } catch { /* fall through */ }
    }
    if (savedRisks) {
      try { setRiskList(JSON.parse(savedRisks)); } catch { /* fall through */ }
    } else {
      setRiskList(DEFAULT_RISKS);
    }
    // Always fetch fresh data from APIs
    loadUserProfile();
    loadLatestRiskReport();
  }, []);

  // ── DB 저장 ────────────────────────────────────────────────
  const saveReportToDB = async () => {
    setSavingToDB(true);
    setDbMessage(null);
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
        setDbMessage('✅ 위험분석 보고서가 DB에 저장되었습니다.');
        loadReportList();
      } else {
        setDbMessage('❌ 저장 실패: ' + ((await res.json()).message || ''));
      }
    } catch {
      setDbMessage('❌ 서버 연결 실패');
    }
    setSavingToDB(false);
    setTimeout(() => setDbMessage(null), 4000);
  };

  // ── DB에서 보고서 목록 불러오기 ──────────────────────────
  const loadReportList = async () => {
    setLoadingReports(true);
    try {
      const res = await fetch('/api/reports?limit=20');
      if (res.ok) {
        const data = await res.json();
        setReportList((data.reports || []).map((r: any) => ({
          id: r.id,
          title: r.title,
          createdAt: r.createdAt,
          status: r.status,
        })));
      }
    } catch { /* ignore */ }
    setLoadingReports(false);
  };

  // ── DB에서 가장 최근 위험분석 보고서 불러오기 (초기 로드) ──
  const loadLatestRiskReport = async () => {
    try {
      const res = await fetch('/api/reports?limit=5');
      if (res.ok) {
        const data = await res.json();
        const riskReports = (data.reports || []).filter((r: any) => r.type === 'risk_assessment');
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
              if (content.riskList) setRiskList(content.riskList);
            }
          }
        }
      }
    } catch { /* ignore */ }
  };

  // ── DB에서 특정 보고서 불러오기 ──────────────────────────
  const loadReportFromDB = async (reportId: string) => {
    try {
      const res = await fetch(`/api/reports?id=${reportId}&includeDetails=true`);
      if (res.ok) {
        const result = await res.json();
        if (result.report?.parsedContent) {
          const content = result.report.parsedContent;
          if (content.globalData) setGlobalData(content.globalData);
          if (content.sec1) setSec1(content.sec1);
          if (content.assetList) setAssetList(content.assetList);
          if (content.riskList) setRiskList(content.riskList);
          setDbMessage('✅ 보고서를 불러왔습니다.');
          setShowReportHistory(false);
        }
      }
    } catch {
      setDbMessage('❌ 보고서 불러오기 실패');
    }
    setTimeout(() => setDbMessage(null), 3000);
  };

  // ── Gap 분석 데이터 불러오기 ─────────────────────────────
  const loadGapData = async () => {
    try {
      const res = await fetch('/api/gap/summary?year=2026');
      if (res.ok) {
        const gapData = await res.json();
        if (gapData.summary) {
          setGapSummary({
            complianceRate: gapData.summary.complianceRate || 0,
            total: gapData.summary.total || 0,
            compliant: gapData.summary.compliant || 0,
            partial: gapData.summary.partial || 0,
            nonCompliant: gapData.summary.nonCompliant || 0,
          });
        }
      }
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
          loadedAssets = data.assets.map((a: any, i: number) => ({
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
  }, [globalData, assetList, riskList]);

  useEffect(() => {
    if (assetList.length > 0 || riskList.length > 0) saveState();
  }, [globalData, assetList, riskList, saveState]);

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
    setRiskList(prev => [...prev, { id: newId, assetId: assetList[0].id, scenario: '신규 위협 시나리오 내용을 입력해 주세요.', t: 2, control: 0.5, action: '대응 조치 방안 마련' }]);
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
            const match = existingAssets.find((a: any) => a.name === asset.name);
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
      setDbMessage('✅ 자산 정보가 서버에 저장되었습니다.');
    } catch {
      setDbMessage('❌ 자산 저장 중 오류 발생');
    }
    setSavingAssets(false);
    setTimeout(() => setDbMessage(null), 4000);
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
      setGlobalData({ company: '', date: currentDate, manager: session?.user?.name || '', director: '', doa: 22 });
      setSec1({ purpose: '위험평가 목적', purposeDetail: '', assetClassification: [...DEFAULT_ASSET_CLASSIFICATION], steps: [...DEFAULT_STEPS] });
      setAssetList(DEFAULT_ASSETS);
      setRiskList(DEFAULT_RISKS);
    }
  };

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
      <div className="sticky top-0 z-50 bg-slate-900 text-white px-4 py-3 shadow-md no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-500 text-slate-900 p-1.5 rounded-lg font-bold">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight">위험분석 및 평가 보고서</h1>
            <p className="text-[10px] text-slate-400">ISMS 인증 대비 위험 평가 도구</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setEditMode(!editMode)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${editMode ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}>
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={editMode ? "M15 12a3 3 0 11-6 0 3 3 0 016 0z" : "M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"} /></svg>
            {editMode ? '최종 보고서 보기' : '내용 수정하기'}
          </button>
          {/* DB 저장 */}
          <button onClick={saveReportToDB} disabled={savingToDB}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
            {savingToDB ? '저장 중...' : 'DB 저장'}
          </button>
          {/* DB에서 불러오기 */}
          <button onClick={() => { loadReportList(); setShowReportHistory(prev => !prev); }}
            className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" /></svg>
            불러오기
          </button>
          {/* Gap 데이터 연동 */}
          <button onClick={() => { loadGapData(); setShowGapData(prev => !prev); }}
            className="bg-amber-600 hover:bg-amber-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /></svg>
            Gap 분석
          </button>
          <button onClick={handlePrint}
            className="bg-emerald-500 hover:bg-emerald-600 text-slate-900 px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            인쇄 / PDF 저장
          </button>
          <button onClick={handleReset} className="bg-red-950/40 hover:bg-red-900 border border-red-800 text-red-200 px-2 py-1.5 rounded-lg text-[10px] transition" title="초기화">
            <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            초기화
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row w-full max-w-[1600px] mx-auto p-4 md:p-6 gap-6">
        {/* ── Sidebar (no-print) ── */}
        <aside className="w-full md:w-72 flex-shrink-0 flex flex-col gap-4 no-print">
          {/* Global Controls */}
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 shadow-sm">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>
              글로벌 평가 변수
            </h3>
            <div className="mb-4">
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-medium text-slate-300">위험허용 한계치 (DoA)</label>
                <span className="text-xs font-bold bg-emerald-900/50 text-emerald-400 px-2 py-0.5 rounded">≤ {globalData.doa}</span>
              </div>
              <input type="range" min={15} max={30} step={1} value={globalData.doa}
                onChange={e => setGlobalData(prev => ({ ...prev, doa: Number(e.target.value) }))}
                className="w-full h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-emerald-500" />
              <p className="text-[10px] text-slate-400 mt-1">DoA 초과 위험도는 위험 조치 대상입니다.</p>
            </div>
            <hr className="border-slate-700 my-3" />
            <div className="space-y-2">
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">발행 기관</label>
                <input type="text" value={globalData.company} onChange={e => setGlobalData(prev => ({ ...prev, company: e.target.value }))}
                  className="w-full px-2 py-1 text-xs rounded border border-slate-600 bg-slate-800 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500" />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block mb-0.5">발행 일자</label>
                <input type="text" value={globalData.date} onChange={e => setGlobalData(prev => ({ ...prev, date: e.target.value }))}
                  className="w-full px-2 py-1 text-xs rounded border border-slate-600 bg-slate-800 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">담당자</label>
                  <input type="text" value={globalData.manager} onChange={e => setGlobalData(prev => ({ ...prev, manager: e.target.value }))}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-600 bg-slate-800 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">책임자</label>
                  <input type="text" value={globalData.director} onChange={e => setGlobalData(prev => ({ ...prev, director: e.target.value }))}
                    className="w-full px-2 py-1 text-xs rounded border border-slate-600 bg-slate-800 text-white focus:outline-none focus:ring-1 focus:ring-emerald-500" />
                </div>
              </div>
            </div>
            {editMode && (
              <button onClick={saveAssetsToServer} disabled={savingAssets}
                className="mt-3 w-full bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] py-1.5 rounded-lg font-semibold transition flex items-center justify-center gap-1 disabled:opacity-50">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                {savingAssets ? '저장 중...' : '자산 서버 저장'}
              </button>
            )}
          </div>

          {/* Navigation */}
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 shadow-sm md:sticky md:top-24">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" /></svg>
              보고서 목차
            </h3>
            <nav className="space-y-0.5 text-xs">
              <a href="#sec-cover" className="block px-2 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-emerald-400 rounded transition-colors font-medium">표지 / 서명 날인</a>
              <a href="#sec-1" className="block px-2 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-emerald-400 rounded transition-colors font-medium">1. 위험평가 개요</a>
              <a href="#sec-1-1" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">1.1 위험평가 목적</a>
              <a href="#sec-1-2" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">1.2 대상 범위</a>
              <a href="#sec-1-3" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">1.3 수행절차 및 방법</a>
              <a href="#sec-2" className="block px-2 py-1.5 text-slate-300 hover:bg-slate-800 hover:text-emerald-400 rounded transition-colors font-medium">2. 위험평가 수행결과</a>
              <a href="#sec-2-1" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">2.1 자산 분석</a>
              <a href="#sec-2-2" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">2.2 잠재위험 분석</a>
              <a href="#sec-2-3" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">2.3 기존 보호대책 분석</a>
              <a href="#sec-2-4" className="block pl-4 pr-2 py-1 text-slate-400 hover:text-emerald-400 border-l border-slate-700 ml-2">2.4 위험도 평가</a>
            </nav>
            <div className="mt-4 p-2.5 rounded-lg bg-slate-800 border border-slate-700 text-[10px] text-slate-300 space-y-1">
              <p className="font-semibold text-slate-200">💡 팁</p>
              <p className="text-slate-400">파란색 테두리 상자는 <strong className="text-blue-400">직접 클릭하여 수정</strong>할 수 있습니다.</p>
              <p className="text-slate-400">표 하단의 ⊕ 단추로 새 자산과 위협을 등록하세요.</p>
            </div>

            {/* ── DB 메시지 토스트 ── */}
            {dbMessage && (
              <div className="bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 text-xs">
                {dbMessage}
              </div>
            )}

            {/* ── Gap 데이터 패널 ── */}
            {showGapData && gapSummary !== null && gapSummary.total > 0 && (
              <div className="bg-slate-900 p-4 rounded-xl border border-amber-800/50 shadow-sm">
                <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /></svg>
                  Gap 분석 현황
                </h4>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-amber-900/30 rounded p-2 text-center">
                    <div className="text-lg font-bold text-amber-400">{gapSummary.complianceRate}%</div>
                    <div className="text-amber-400/70">준수율</div>
                  </div>
                  <div className="bg-slate-800 rounded p-2 text-center">
                    <div className="text-lg font-bold text-slate-200">{gapSummary.total}</div>
                    <div className="text-slate-400">전체 항목</div>
                  </div>
                  <div className="bg-green-900/30 rounded p-2 text-center">
                    <div className="text-lg font-bold text-green-400">{gapSummary.compliant}</div>
                    <div className="text-green-400/70">적합</div>
                  </div>
                  <div className="bg-red-900/30 rounded p-2 text-center">
                    <div className="text-lg font-bold text-red-400">{gapSummary.nonCompliant}</div>
                    <div className="text-red-400/70">부적합</div>
                  </div>
                </div>
              </div>
            )}

            {/* ── 보고서 히스토리 패널 ── */}
            {showReportHistory && (
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 shadow-sm">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide mb-2">저장된 보고서</h4>
                {loadingReports ? (
                  <p className="text-xs text-slate-400">불러오는 중...</p>
                ) : reportList.length === 0 ? (
                  <p className="text-xs text-slate-400">저장된 보고서가 없습니다.</p>
                ) : (
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {reportList.map(r => (
                      <button key={r.id}
                        onClick={() => loadReportFromDB(r.id)}
                        className="w-full text-left bg-slate-800 hover:bg-slate-700 rounded px-2 py-1.5 text-xs text-slate-200 transition flex items-center justify-between gap-2">
                        <span className="truncate">{r.title}</span>
                        <span className="shrink-0 text-slate-400 text-[10px]">{r.createdAt ? new Date(r.createdAt).toLocaleDateString('ko-KR') : ''}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* ── Main Content ── */}
        <div ref={printRef} className="flex-grow bg-white p-6 md:p-12 rounded-2xl shadow-md border border-slate-200 print:shadow-none print:border-none max-w-full overflow-x-auto print-container [&_input]:text-gray-900 [&_textarea]:text-gray-900 [&_select]:text-gray-900">
          {/* ══════ COVER ══════ */}
          <section id="sec-cover" className="min-h-[500px] flex flex-col justify-between py-8 relative">
            {editMode && (
              <div className="flex justify-end no-print">
                <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full"><svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg> 표지 및 날인 수정 중</span>
              </div>
            )}
            <div className="flex justify-end">
              <table className="w-56 border border-slate-300 text-center text-[10px]">
                <tbody>
                  <tr>
                    <td className="bg-slate-100 border border-slate-300 font-bold py-1.5 w-10" rowSpan={2}>결재</td>
                    <td className="bg-slate-50 border border-slate-300 py-1 font-semibold">담당자</td>
                    <td className="bg-slate-50 border border-slate-300 py-1 font-semibold">책임자</td>
                  </tr>
                  <tr className="h-12">
                    <td className="border border-slate-300 p-1.5 text-center align-middle">
                      {editMode ? (
                        <input type="text" value={globalData.manager} onChange={e => setGlobalData(p => ({ ...p, manager: e.target.value }))} className="w-full text-center border-b border-blue-300 focus:outline-none text-xs" />
                      ) : (
                        <span className="font-bold text-slate-700 text-xs">{globalData.manager}</span>
                      )}
                    </td>
                    <td className="border border-slate-300 p-1.5 text-center align-middle">
                      {editMode ? (
                        <input type="text" value={globalData.director} onChange={e => setGlobalData(p => ({ ...p, director: e.target.value }))} className="w-full text-center border-b border-blue-300 focus:outline-none text-xs" />
                      ) : (
                        <span className="font-bold text-slate-700 text-xs">{globalData.director}</span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="my-16 text-center">
              <p className="text-emerald-500 font-bold text-sm tracking-wider mb-2 uppercase">Information Security Risk Assessment</p>
              <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight mb-4 border-b-4 border-emerald-500 pb-4 inline-block">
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
                <p className="text-[10px]">정보보호 관리체계(ISMS) 전담 조직</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-800 text-sm">{globalData.date}</p>
              </div>
            </div>
          </section>

          {/* ══════ SECTION 1 ══════ */}
          <section id="sec-1" className="mt-12 border-t pt-8 border-slate-200 print:break-before-page">
            <div className="flex items-center gap-3 mb-5">
              <span className="bg-slate-900 text-white text-base font-bold w-8 h-8 flex items-center justify-center rounded-lg">1</span>
              <h2 className="text-xl font-bold text-slate-900">위험평가 개요</h2>
            </div>

            {/* 1.1 */}
            <div id="sec-1-1" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                1.1 위험평가 목적
              </h3>
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-600 leading-relaxed space-y-2">
                {editMode ? (
                  <>
                    <textarea value={sec1.purpose} onChange={e => setSec1(p => ({ ...p, purpose: e.target.value }))}
                      className="w-full h-20 p-2 text-xs rounded border border-blue-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" />
                    <textarea value={sec1.purposeDetail} onChange={e => setSec1(p => ({ ...p, purposeDetail: e.target.value }))}
                      className="w-full h-20 p-2 text-xs rounded border border-blue-300 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" />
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
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                1.2 위험평가 대상 범위
              </h3>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                본 위험평가의 대상은 정보보호관리체계(ISMS) 인증 범위 내에 종속된 <span className="text-emerald-600 font-semibold">정보자산</span> 일체이며, 주요 자산 유형 분류 및 범위 정의는 다음과 같습니다.
              </p>
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                          {editMode ? <input type="text" value={row.type} onChange={e => { const c = [...sec1.assetClassification]; c[i] = { ...c[i], type: e.target.value }; setSec1(p => ({ ...p, assetClassification: c })); }} className="w-full px-1.5 py-0.5 text-xs border border-blue-300 rounded focus:outline-none" /> : <span>{row.type}</span>}
                        </td>
                        <td className="p-2 text-slate-600">
                          {editMode ? <input type="text" value={row.description} onChange={e => { const c = [...sec1.assetClassification]; c[i] = { ...c[i], description: e.target.value }; setSec1(p => ({ ...p, assetClassification: c })); }} className="w-full px-1.5 py-0.5 text-xs border border-blue-300 rounded focus:outline-none" /> : <span>{row.description}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {editMode && (
                <div className="mt-1.5 text-right no-print">
                  <button onClick={addAssetClassRow} className="bg-blue-500 hover:bg-blue-600 text-white text-[10px] px-2 py-1 rounded-lg font-semibold transition">
                    <svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg> 자산 유형 추가
                  </button>
                </div>
              )}
            </div>

            {/* 1.3 */}
            <div id="sec-1-3" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                1.3 위험평가 수행절차 및 방법
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4">
                {sec1.steps.map((step, i) => (
                  <div key={i} className="bg-gradient-to-br from-slate-50 to-white border border-slate-200 p-3 rounded-xl relative shadow-sm">
                    <div className="absolute top-1.5 right-2 text-2xl font-black text-slate-100">{i + 1}</div>
                    <div className="relative z-10">
                      <span className="bg-emerald-50 text-emerald-600 font-bold px-1.5 py-0.5 rounded text-[10px]">{step.phase}</span>
                      {editMode ? (
                        <input type="text" value={step.title} onChange={e => { const s = [...sec1.steps]; s[i] = { ...s[i], title: e.target.value }; setSec1(p => ({ ...p, steps: s })); }} className="w-full text-xs font-semibold border-b border-blue-300 focus:outline-none mt-1 bg-white" />
                      ) : (
                        <h4 className="font-bold text-slate-800 text-xs mt-1">{step.title}</h4>
                      )}
                      {editMode ? (
                        <textarea value={step.desc} onChange={e => { const s = [...sec1.steps]; s[i] = { ...s[i], desc: e.target.value }; setSec1(p => ({ ...p, steps: s })); }} className="w-full text-[10px] h-12 border border-blue-300 rounded p-0.5 mt-0.5 focus:outline-none bg-white" />
                      ) : (
                        <p className="text-[10px] text-slate-500 leading-relaxed mt-1">{step.desc}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="bg-slate-200 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded">정량적 기법</span>
                  <ul className="mt-2 text-[10px] text-slate-600 space-y-1 list-disc pl-3 leading-relaxed">
                    <li>화폐 단위로 손실 수치를 식별 가능 시 사용</li>
                    <li>장점: 정량 자료로 비용 대비 효과가 직관적</li>
                    <li>단점: 신뢰도 높은 기준 자료 수집에 많은 리소스</li>
                  </ul>
                </div>
                <div className="bg-emerald-50/50 p-3 rounded-xl border-2 border-emerald-200">
                  <span className="bg-emerald-500 text-slate-900 text-[10px] font-bold px-2 py-0.5 rounded">정성적 기법 (적용)</span>
                  <ul className="mt-2 text-[10px] text-slate-700 space-y-1 list-disc pl-3 leading-relaxed">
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
              <span className="bg-slate-900 text-white text-base font-bold w-8 h-8 flex items-center justify-center rounded-lg">2</span>
              <h2 className="text-xl font-bold text-slate-900">위험평가 수행결과</h2>
            </div>

            {/* 2.1 Asset Analysis with CIA */}
            <div id="sec-2-1" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                2.1 자산 분석
              </h3>
              <p className="text-xs text-slate-600 mb-4">자산분석은 회사 자산의 중요성(CIA)을 정의하여 정보보호 가중치를 산정하는 기초 분석 과정입니다.</p>

              {/* CIA Criteria */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
                {[
                  { title: '기밀성 (Confidentiality)', icon: '🔒', color: 'bg-red-500', items: ['3점 (H): 유출 시 대외 이미지 및 중대 손실', '2점 (M): 유출 시 조직 내 부분적 손실', '1점 (L): 대외 공개 가능하며 영향도 거의 없음'] },
                  { title: '무결성 (Integrity)', icon: '✓', color: 'bg-blue-500', items: ['3점 (H): 변조 시 금융사고 또는 복구 불가', '2점 (M): 변조 시 업무 지연이나 검증 가능', '1점 (L): 변조 가능성 희박하며 영향 미미'] },
                  { title: '가용성 (Availability)', icon: '⚡', color: 'bg-emerald-500', items: ['3점 (H): 사고 시 즉각 핵심 서비스 중단', '2점 (M): 장애 시 서비스 마비 방어되나 능률 감소', '1점 (L): 장애 시 우회 처리 가능 또는 지장 없음'] },
                ].map((cia, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                    <div className={`${cia.color} text-white px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider flex justify-between items-center`}>
                      <span>{cia.title}</span>
                      <span>{cia.icon}</span>
                    </div>
                    <div className="p-2.5 text-[10px] space-y-1.5">
                      {cia.items.map((item, j) => (
                        <div key={j} className="flex items-start gap-1.5 text-slate-600">
                          <span className={`font-bold px-1 rounded shrink-0 ${j === 0 ? `${cia.color} text-white` : 'bg-slate-100 text-slate-700'}`}>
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
                  <span className="text-[10px] text-slate-400 no-print">C, I, A 변경 시 자동 재계산</span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white text-center">
                        {editMode && <th className="p-2 font-semibold w-8 no-print">관리</th>}
                        <th className="p-2 font-semibold w-10">번호</th>
                        <th className="p-2 font-semibold text-left">자산명</th>
                        <th className="p-2 font-semibold w-20">자산 유형</th>
                        <th className="p-2 font-semibold w-14 text-red-400">C</th>
                        <th className="p-2 font-semibold w-14 text-blue-400">I</th>
                        <th className="p-2 font-semibold w-14 text-emerald-400">A</th>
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
                              {editMode ? <input type="text" value={asset.name} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, name: e.target.value } : a))} className="w-full px-1.5 py-0.5 text-xs border border-blue-300 rounded focus:outline-none" /> : <span>{asset.name}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-slate-600">
                              {editMode ? (
                                <select value={asset.type} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, type: e.target.value } : a))} className="w-full p-0.5 text-xs border border-blue-200 rounded bg-white">
                                  {sec1.assetClassification.map(cls => <option key={cls.type} value={cls.type}>{cls.type}</option>)}
                                </select>
                              ) : <span>{asset.type}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold">
                              {editMode ? (
                                <select value={asset.c} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, c: Number(e.target.value) } : a))} className="w-full text-center border rounded p-0.5 text-xs bg-white border-blue-200">
                                  {CIA_LEVELS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span>{asset.c}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold">
                              {editMode ? (
                                <select value={asset.i} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, i: Number(e.target.value) } : a))} className="w-full text-center border rounded p-0.5 text-xs bg-white border-blue-200">
                                  {CIA_LEVELS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span>{asset.i}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-bold">
                              {editMode ? (
                                <select value={asset.a} onChange={e => setAssetList(prev => prev.map(a => a.id === asset.id ? { ...a, a: Number(e.target.value) } : a))} className="w-full text-center border rounded p-0.5 text-xs bg-white border-blue-200">
                                  {CIA_LEVELS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span>{asset.a}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-mono font-bold text-slate-700 bg-slate-50">{total}</td>
                            <td className="p-2 text-center">
                              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm ${grade.style}`}>{grade.label}</span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {editMode && (
                  <div className="mt-2 text-right no-print">
                    <button onClick={addAssetRow} className="bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] px-3 py-1.5 rounded-lg font-bold shadow-md transition">
                      <svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg> 새 정보자산 등록
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* 2.2 Threat Analysis */}
            <div id="sec-2-2" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                2.2 잠재위험 분석
              </h3>
              <p className="text-xs text-slate-600 mb-3">
                잠재위험 분석은 자산이 보유한 취약점을 침해하여 조직에 정보 보안 문제를 유발하는 시나리오를 정의하고 분석하는 단계입니다.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-1.5">
                    <svg className="w-3.5 h-3.5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    고의적 위협
                  </h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed">사람에 의한 의도적 침해 활동 (외부 해커 침해, 자원 오남용, 핵심 데이터 도난, 물리적 단말 및 문서 탈취 등)</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-1.5">
                    <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4.5c-.77-.833-2.694-.833-3.464 0L3.34 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>
                    비고의적 위협
                  </h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed">내부 관리자의 인적 실수 또는 장애 (사용자 권한 오설정, 랜섬웨어 등 감염, 시스템 및 서비스 장애, 인프라 단절 등)</p>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
                  <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5 mb-1.5">
                    <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-4.5-7.2A3.5 3.5 0 005.5 10 4.5 4.5 0 003 15z" /></svg>
                    환경적 위협
                  </h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed">천재지변 등 외부 물리 요인 (서버실 화재, IDC 정전, 침수 피해, 물리 백업 전력 공급 차단 등)</p>
                </div>
              </div>
              <div className="bg-blue-50/50 border border-blue-100 p-3 rounded-xl">
                <h4 className="text-[10px] font-bold text-blue-800 mb-1.5">💡 잠재위험 발생빈도 및 위협 점수 기준</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[10px] text-slate-600">
                  <div><strong className="text-slate-800">상 (3점):</strong> 매주 1회 이상 높은 빈도로 예상되거나 벌금 및 과징금을 수반하는 강력한 컴플라이언스 훼손 위협</div>
                  <div><strong className="text-slate-800">중 (2점):</strong> 한 달에 1회 이상 발생하여 시스템 성능에 고부하가 생기거나 부분적 정보 훼손 위협</div>
                  <div><strong className="text-slate-800">하 (1점):</strong> 자연재해 수준의 이례적인 주기이거나 복원 절차가 단순하고 가벼운 취약 요소</div>
                </div>
              </div>
            </div>

            {/* 2.3 Control Analysis */}
            <div id="sec-2-3" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                2.3 기존 보호대책 분석 및 미흡 수준(취약점) 산출
              </h3>
              <p className="text-xs text-slate-600 mb-3">
                기존 보호대책의 완성도에 따라 잠재 위험의 발생 확률이 감소합니다. 각 위험 통제 항목별로 평가 값(<strong className="text-slate-800">1: 최우수, 0: 미구현</strong>)을 산정해 잔존 노출위험 계산에 사용합니다.
              </p>
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-[10px] space-y-1.5 max-w-lg">
                <div className="flex items-center gap-2"><span className="bg-emerald-500 text-white w-12 font-bold text-center py-0.5 rounded text-[9px]">Y (1.0)</span><span className="text-slate-600">취약점을 완전히 보완하는 기존 보안 대책이 올바르게 설계 및 실시간 운용 중임</span></div>
                <div className="flex items-center gap-2"><span className="bg-amber-500 text-white w-12 font-bold text-center py-0.5 rounded text-[9px]">P (0.5)</span><span className="text-slate-600">보안 기능이 기획 또는 구축 중이나, 완벽히 보편화되지 않아 잠재 우려가 남아있음</span></div>
                <div className="flex items-center gap-2"><span className="bg-red-500 text-white w-12 font-bold text-center py-0.5 rounded text-[9px]">N (0.0)</span><span className="text-slate-600">보안 대책이 전무하거나, 설계와 다른 치명적 예외 운영 등으로 통제할 수 없음</span></div>
              </div>
            </div>

            {/* 2.4 Risk Evaluation */}
            <div id="sec-2-4" className="mb-6">
              <h3 className="text-base font-bold text-slate-800 mb-2 flex items-center gap-2">
                <span className="w-1 h-3.5 bg-emerald-500 rounded-full"></span>
                2.4 위험도 평가 및 위험 허용 수준(DoA) 대응
              </h3>

              {/* RV Formula */}
              <div className="bg-slate-900 text-white p-5 rounded-2xl mb-5">
                <h4 className="text-[10px] font-bold uppercase text-emerald-500 mb-2 tracking-wider">
                  <svg className="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>
                  위험도(RV) 최종 계산식
                </h4>
                <div className="space-y-2 font-mono text-[11px]">
                  <div className="flex items-center gap-2 border-b border-slate-800 pb-1.5">
                    <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded text-[10px]">노출위험</span>
                    <span className="text-slate-100">ERV = (잠재위험 값 - (잠재위험 값 × 기존 보호대책 값)) × 2</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded text-[10px]">최종 위험도</span>
                    <span className="text-slate-100">RV = RV(C) + RV(I) + RV(A)</span>
                  </div>
                  <div className="text-[10px] text-slate-400 leading-normal pl-3 space-y-0.5">
                    <p>• RV(X) = ERV + 자산 중요도(X) + 자산등급 가중치 점수</p>
                    <p>• 자산등급 가중치 점수 ━ 1등급: 3점, 2등급: 2점, 3등급: 1점</p>
                  </div>
                </div>
              </div>

              {/* Risk Assessment Table */}
              <div className="mb-3">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-2">
                  <p className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    [첨부5] 위험평가 상세 결과표
                  </p>
                  <div className="bg-slate-100 text-slate-800 px-2 py-0.5 rounded-full text-[10px] font-bold no-print">
                    DoA 기준: <span className="text-red-600 font-extrabold">{globalData.doa}</span> 점 이하 수용
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-md">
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
                                <select value={risk.assetId} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, assetId: e.target.value } : r))} className="w-full p-0.5 text-xs border border-blue-200 rounded bg-white">
                                  {assetList.map(ast => <option key={ast.id} value={ast.id}>{ast.name}</option>)}
                                </select>
                              ) : <span>{getAssetName(risk.assetId)}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100 text-left text-slate-600">
                              {editMode ? (
                                <textarea value={risk.scenario} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, scenario: e.target.value } : r))} className="w-full p-0.5 text-xs border border-blue-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white" rows={2} />
                              ) : <span className="text-[10px]">{risk.scenario}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100">
                              {editMode ? (
                                <select value={risk.t} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, t: Number(e.target.value) } : r))} className="w-full text-center border rounded p-0.5 text-xs bg-white border-blue-200">
                                  {THREAT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : <span className="font-bold">{risk.t}</span>}
                            </td>
                            <td className="p-2 border-r border-slate-100">
                              {editMode ? (
                                <select value={risk.control} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, control: Number(e.target.value) } : r))} className="w-full text-center border rounded p-0.5 text-xs bg-white border-blue-200">
                                  {CONTROL_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                                </select>
                              ) : (
                                <span className={`font-bold ${risk.control === 1 ? 'text-emerald-600' : risk.control === 0 ? 'text-red-600' : 'text-amber-600'}`}>
                                  {risk.control === 1 ? 'Y (1.0)' : risk.control === 0 ? 'N (0.0)' : `P (${risk.control})`}
                                </span>
                              )}
                            </td>
                            <td className="p-2 border-r border-slate-100 font-mono font-bold text-slate-700 bg-slate-50">{erv}</td>
                            <td className="p-2 border-r border-slate-100 font-mono font-bold text-white bg-slate-800">{rv}</td>
                            <td className="p-2">
                              <div className="flex flex-col items-center gap-0.5">
                                <span className={`inline-block text-[9px] font-extrabold px-1.5 py-0.5 rounded-md ${rv > globalData.doa ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}`}>
                                  {rv > globalData.doa ? '⚠️ 위험 감소 대상' : '✅ 위험수용 허용'}
                                </span>
                                {editMode ? (
                                  <input type="text" value={risk.action} onChange={e => setRiskList(prev => prev.map(r => r.id === risk.id ? { ...r, action: e.target.value } : r))} className="w-full text-[9px] border border-blue-200 rounded px-0.5 bg-white" placeholder="조치 방안" />
                                ) : (
                                  <span className="text-[9px] text-slate-500 truncate max-w-[120px] block" title={risk.action}>{risk.action}</span>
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
                    <button onClick={addRiskRow} className="bg-amber-600 hover:bg-amber-700 text-white text-[10px] px-3 py-1.5 rounded-lg font-bold shadow-md transition">
                      <svg className="w-3 h-3 inline mr-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg> 새 위험 시나리오 추가
                    </button>
                  </div>
                )}
              </div>

              {/* Dashboard */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
                <div className="border border-slate-200 p-3 rounded-xl bg-slate-50">
                  <h4 className="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" /></svg>
                    위험 평가 현황
                  </h4>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-white p-2 rounded border border-slate-100">
                      <p className="text-[9px] text-slate-400">총 시나리오</p>
                      <p className="text-base font-black text-slate-700">{riskList.length}</p>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-100">
                      <p className="text-[9px] text-red-400">감소 조치 대상</p>
                      <p className="text-base font-black text-red-600">{getReductionCount()}</p>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-100">
                      <p className="text-[9px] text-emerald-400">수용 가능</p>
                      <p className="text-base font-black text-emerald-600">{riskList.length - getReductionCount()}</p>
                    </div>
                  </div>
                </div>
                <div className="border border-slate-200 p-3 rounded-xl bg-slate-50">
                  <h4 className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    위험처리 사후 절차 방침
                  </h4>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    위험 감소 대상(위험도 초과 자산)은 통제 설계 기준에 따라 보안 조치 이행 계획서를 수립하여 담당자 및 목표 일정을 배정해야 하며, 최종 잔존위험도가 본 <span className="font-bold text-slate-800">DoA 이하(≤ {globalData.doa})</span>로 수렴되는 것을 목표로 통제 검증을 진행해야 합니다.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* ══════ FOOTER ══════ */}
          <footer className="mt-12 border-t border-slate-200 pt-5 text-center text-[10px] text-slate-400">
            <p>© {globalData.company}. All Rights Reserved. 본 문서는 대외비 정보 자산으로 인가되지 않은 무단 복제 및 전재를 전면 금지합니다.</p>
            <p className="mt-1 font-mono">Printed by Risk Assessment System v2.0</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
