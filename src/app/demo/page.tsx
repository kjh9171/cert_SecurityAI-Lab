'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Shield, Server, Activity, FileText, Download, Upload,
  CheckCircle, AlertCircle, ChevronRight,
  Copy, BarChart2, List,
  ChevronDown, ChevronUp, Check, Home,
  LayoutDashboard,
} from 'lucide-react';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';

const SEV = {
  CRITICAL: { label: '치명', color: '#E24B4A', light: '#FCEBEB', dark: '#A32D2D' },
  HIGH: { label: '높음', color: '#EF9F27', light: '#FAEEDA', dark: '#854F0B' },
  MEDIUM: { label: '보통', color: '#378ADD', light: '#E6F1FB', dark: '#185FA5' },
  LOW: { label: '낮음', color: '#639922', light: '#EAF3DE', dark: '#3B6D11' },
};

const GAP_COLORS = { YES: '#10B981', PARTIAL: '#F59E0B', NO: '#EF4444', NA: '#9CA3AF' };

const DEMO_ASSETS = [
  { id: 'demo-1', name: 'prod-web-01', type: 'linux', os: 'CentOS 7.9', ip: '192.168.1.100', lastScan: '2026-05-15', score: 58, status: 'done', critical: 3, high: 5, medium: 8, low: 4 },
  { id: 'demo-2', name: 'prod-db-01', type: 'linux', os: 'Ubuntu 22.04 LTS', ip: '192.168.1.101', lastScan: '2026-05-14', score: 72, status: 'done', critical: 1, high: 3, medium: 6, low: 7 },
  { id: 'demo-3', name: 'win-ad-01', type: 'windows', os: 'Windows Server 2019', ip: '192.168.1.50', lastScan: null, score: null, status: 'pending', critical: 0, high: 0, medium: 0, low: 0 },
];

const DEMO_VULNS = [
  { id: 'LNX-ACCT-001', category: '계정관리', severity: 'CRITICAL', item: 'root 계정 비밀번호 복잡성 미흡', isms: '2.2.1', status: '미조치', fix: 'minlen=8, ucredit=-1 설정' },
  { id: 'LNX-NET-003', category: '네트워크', severity: 'CRITICAL', item: 'SSH root 로그인 허용', isms: '2.4.2', status: '미조치', fix: 'PermitRootLogin no 설정' },
  { id: 'LNX-ACCT-004', category: '계정관리', severity: 'CRITICAL', item: '패스워드 최대 사용기간 미설정', isms: '2.2.1', status: '미조치', fix: 'PASS_MAX_DAYS 90 설정' },
  { id: 'LNX-SERV-001', category: '서비스', severity: 'HIGH', item: '불필요 서비스 실행 (telnet·ftp)', isms: '4.1.1', status: '미조치', fix: 'systemctl disable telnet vsftpd' },
  { id: 'LNX-ACCT-003', category: '계정관리', severity: 'HIGH', item: '계정 잠금 정책 미설정', isms: '2.1.1', status: '미조치', fix: 'pam_faillock 모듈 설정' },
  { id: 'LNX-LOG-002', category: '로그관리', severity: 'MEDIUM', item: '감사 로그(auditd) 미설정', isms: '2.9.1', status: '미조치', fix: 'auditd 서비스 활성화 및 규칙 설정' },
  { id: 'LNX-FILE-001', category: '파일권한', severity: 'MEDIUM', item: '/etc/shadow 권한 과다 (644)', isms: '3.1.1', status: '조치완료', fix: 'chmod 000 /etc/shadow' },
  { id: 'LNX-NET-001', category: '네트워크', severity: 'MEDIUM', item: '방화벽 기본 차단 정책 미설정', isms: '2.4.1', status: '미조치', fix: 'iptables -P INPUT DROP' },
  { id: 'LNX-SERV-003', category: '서비스', severity: 'LOW', item: 'HTTP 서버 버전 정보 노출', isms: '4.1.2', status: '조치완료', fix: 'ServerTokens Prod 설정' },
  { id: 'LNX-LOG-001', category: '로그관리', severity: 'LOW', item: '로그 보존 기간 미흡 (7일)', isms: '2.9.1', status: '미조치', fix: 'logrotate 보존기간 90일로 변경' },
];

const DEMO_CAT_DATA = [
  { name: '계정관리', CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
  { name: '네트워크', CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
  { name: '서비스', CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
  { name: '로그관리', CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
  { name: '파일권한', CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

const DEMO_SEV_DATA = [
  { name: '치명', value: 3, color: '#E24B4A' },
  { name: '높음', value: 5, color: '#EF9F27' },
  { name: '보통', value: 8, color: '#378ADD' },
  { name: '낮음', value: 4, color: '#639922' },
];

const DEMO_GAP_DATA = [
  { shortName: '관리체계 수립', yes: 8, partial: 3, no: 2, na: 1, score: 72 },
  { shortName: '보호대책 요구', yes: 12, partial: 5, no: 4, na: 2, score: 65 },
  { shortName: '기술적 보안', yes: 6, partial: 4, no: 3, na: 0, score: 58 },
];

function scoreColor(score: number | null) {
  if (!score) return '#9ca3af';
  if (score < 60) return '#EF4444';
  if (score < 80) return '#F59E0B';
  return '#10B981';
}

export default function DemoPage() {
  const [page, setPage] = useState('dashboard');
  const [diagStep, setDiagStep] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reportTab, setReportTab] = useState('summary');
  const [gapTab, setGapTab] = useState('summary');
  const [expandedAsset, setExpandedAsset] = useState<string | null>(null);

  const startDemoDiagnosis = () => { setDiagStep(1); setPage('diagnosis'); setProgress(0); };

  const handleDemoUpload = () => {
    setDiagStep(3); setProgress(0); setAnalyzing(true);
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(timer); setAnalyzing(false); setDiagStep(4); return 100; }
        return p + 5;
      });
    }, 100);
  };

  const NAV_ITEMS = [
    { id: 'dashboard', Icon: LayoutDashboard, label: '대시보드' },
    { id: 'assets', Icon: Server, label: '자산 관리' },
    { id: 'diagnosis', Icon: Activity, label: '서버 진단' },
    { id: 'report', Icon: FileText, label: '보고서' },
    { id: 'gapAnalysis', Icon: BarChart2, label: 'Gap 분석' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 antialiased font-sans">
      <div className="bg-amber-500 text-white text-center py-2 text-sm font-bold">
        🔒 데모 모드 — 모든 데이터는 샘플이며 실제 서비스와 독립되어 있습니다.
        <Link href="/" className="ml-3 underline hover:text-amber-100">← 랜딩페이지로 돌아가기</Link>
      </div>

      <header className="bg-slate-900 border-b border-slate-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg text-white"><Shield size={20} /></div>
          <div><div className="font-bold text-white text-sm tracking-wider">CERT SecuAudit</div><div className="text-xs text-slate-400">Demo Mode v2.0</div></div>
        </div>
        <Link href="/" className="flex items-center gap-1 text-sm text-slate-400 hover:text-white transition"><Home size={14} /> 홈으로</Link>
      </header>

      <div className="flex min-h-[calc(100vh-88px)]">
        <aside className="w-56 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 shrink-0">
          <nav className="flex-1 px-3 py-4 space-y-1">
            {NAV_ITEMS.map(({ id, Icon, label }) => {
              const active = page === id;
              return (
                <button key={id} onClick={() => { setPage(id); if (id === 'diagnosis') setDiagStep(0); }}
                  className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all ${active ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'hover:bg-slate-800 hover:text-slate-100'}`}>
                  <Icon size={18} /><span>{label}</span>
                  {id === 'gapAnalysis' && <span className="ml-auto text-[10px] bg-red-500 text-white font-semibold px-1.5 py-0.5 rounded-full animate-pulse">NEW</span>}
                </button>
              );
            })}
          </nav>
          <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-xs text-slate-400">
            <div className="flex justify-between"><span>플랜등급:</span><span className="text-amber-400 font-semibold">ENTERPRISE (데모)</span></div>
          </div>
        </aside>

        <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
          {page === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center"><div><h1 className="text-2xl font-bold text-gray-900">데모 대시보드</h1><p className="text-sm text-gray-500">인프라 취약점 진단 및 보안 현황 요약 (샘플 데이터)</p></div></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[{ label: '등록 인프라 자산', value: '3', sub: '서버 3대', color: 'text-slate-900' }, { label: '진단 완료', value: '2', sub: '전체 3개 중', color: 'text-emerald-600' }, { label: '잔여 조치 취약점', value: '20', sub: '치명 3건 포함', color: 'text-red-500' }, { label: '평균 보안점수', value: '65점', sub: '진단 대상 기준', color: 'text-amber-500' }].map((k, idx) => (
                  <div key={idx} className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-sm flex flex-col justify-between">
                    <span className="text-xs font-semibold text-gray-400 tracking-wider uppercase">{k.label}</span>
                    <div className="my-2"><span className={`text-3xl font-extrabold ${k.color}`}>{k.value}</span></div>
                    <span className="text-xs text-gray-400 font-medium">{k.sub}</span>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-6">
                <div className="flex justify-between items-center mb-4"><h2 className="text-base font-bold text-gray-900">인프라 시스템 진단 현황</h2><button onClick={() => setPage('assets')} className="text-xs text-blue-600 font-semibold hover:underline">자산 전체 관리 ➔</button></div>
                <div className="divide-y divide-gray-100">
                  {DEMO_ASSETS.map((a) => (
                    <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-slate-100 rounded-lg text-slate-600 mt-1"><Server size={18} /></div>
                        <div><div className="flex items-center gap-2"><span className="font-bold text-sm text-gray-900">{a.name}</span><span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold uppercase">{a.type}</span></div><div className="text-xs text-gray-500 mt-0.5">{a.os} • IP: {a.ip}</div></div>
                      </div>
                      <div className="flex items-center gap-4 self-end sm:self-auto">
                        {a.status === 'done' ? (<>
                          <div className="text-right"><div className="text-sm font-bold" style={{ color: scoreColor(a.score) }}>{a.score}점</div><div className="text-[10px] text-gray-400">보안 등급</div></div>
                          <div className="flex gap-1 shrink-0">{a.critical > 0 && <span className="text-[9px] font-bold bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded">C:{a.critical}</span>}{a.high > 0 && <span className="text-[9px] font-bold bg-amber-50 text-amber-600 border border-amber-100 px-1.5 py-0.5 rounded">H:{a.high}</span>}</div>
                        </>) : (<span className="text-xs text-amber-500 bg-amber-50 px-2 py-1 rounded border border-amber-200 font-medium">진단 이력 없음</span>)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div onClick={startDemoDiagnosis} className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-5 hover:border-blue-400 hover:shadow-md transition duration-200 cursor-pointer flex gap-4 items-start">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Activity size={22} /></div>
                  <div><h3 className="text-sm font-bold text-gray-900 mb-1">서버 진단 시작 (데모)</h3><p className="text-xs text-gray-500 leading-relaxed">스크립트 다운로드 → 업로드 → AI 분석 시뮬레이션</p></div>
                </div>
                <div onClick={() => setPage('report')} className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-5 hover:border-blue-400 hover:shadow-md transition duration-200 cursor-pointer flex gap-4 items-start">
                  <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><FileText size={22} /></div>
                  <div><h3 className="text-sm font-bold text-gray-900 mb-1">보고서 확인 (데모)</h3><p className="text-xs text-gray-500 leading-relaxed">진단 결과 보고서 및 ISMS-P 매핑 샘플</p></div>
                </div>
              </div>
            </div>
          )}

          {page === 'assets' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center"><div><h1 className="text-2xl font-bold text-gray-900">인프라 자산 관리</h1><p className="text-sm text-gray-500">진단 스크립트 실행 가이드 (데모)</p></div></div>
              <div className="grid grid-cols-1 gap-4">
                {DEMO_ASSETS.map((a) => {
                  const typeConfig = { linux: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', label: 'Linux' }, windows: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: 'Windows' }, network: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', label: 'Network' } }[a.type];
                  const expanded = expandedAsset === a.id;
                  return (
                    <div key={a.id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                      <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-xl border ${typeConfig.bg} ${typeConfig.text} ${typeConfig.border}`}><Server size={22} /></div>
                          <div><div className="flex items-center gap-2"><h3 className="font-bold text-gray-900 text-sm">{a.name}</h3><span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${typeConfig.bg} ${typeConfig.text} ${typeConfig.border}`}>{typeConfig.label}</span></div><p className="text-xs text-gray-500 mt-0.5">{a.os} • {a.ip}</p></div>
                        </div>
                        <div className="flex items-center gap-2 self-end md:self-auto">
                          {a.status === 'done' && <span className="text-xs font-bold mr-2" style={{ color: scoreColor(a.score) }}>{a.score}점</span>}
                          <button onClick={() => setExpandedAsset(expanded ? null : a.id)} className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-600 bg-white hover:bg-gray-50 transition"><Download size={13} /><span>스크립트 가이드</span>{expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                        </div>
                      </div>
                      {expanded && (
                        <div className="bg-gray-50 border-t border-gray-100 p-5 space-y-3 text-xs">
                          <h4 className="font-bold text-gray-900">수동 점검 스크립트 구동 시퀀스</h4>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5"><span className="text-[10px] text-blue-600 font-bold uppercase">Step 1. 스크립트 확보</span><div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded p-1.5 font-mono text-[10px]"><span>certlab_linux_audit_v2.3.sh</span><Download size={12} className="text-gray-400" /></div></div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5"><span className="text-[10px] text-emerald-600 font-bold uppercase">Step 2. 대상 서버 전송</span><div className="flex items-center justify-between bg-slate-900 text-emerald-400 rounded p-1.5 font-mono text-[10px]"><span className="truncate">scp certlab_linux_audit_v2.3.sh user@{a.ip}:/tmp/</span><Copy size={12} className="text-slate-400" /></div></div>
                            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5"><span className="text-[10px] text-indigo-600 font-bold uppercase">Step 3. 로컬 쉘 가동</span><div className="flex items-center justify-between bg-slate-900 text-indigo-300 rounded p-1.5 font-mono text-[10px]"><span className="truncate">cd /tmp && sudo bash certlab_linux_audit_v2.3.sh</span><Copy size={12} className="text-slate-400" /></div></div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {page === 'diagnosis' && (
            <div className="space-y-6">
              <div className="border-b border-gray-200 pb-4"><h1 className="text-2xl font-bold text-gray-900">서버 기술적 취약점 진단 (데모)</h1><p className="text-sm text-gray-500">KISA 표준 이행 분석 인프라 점검 프레임워크</p></div>
              <div className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
                {['대상 자산 선택', '실행 시퀀스 검증', '데이터 아카이브 업로드', 'AI 통제 매핑 분석', '조치 리포트 도출'].map((s, idx) => {
                  const isDone = idx < diagStep; const isActive = idx === diagStep;
                  return (<div key={idx} className="flex-1 flex items-center gap-2"><div className="flex flex-col items-center sm:flex-row gap-1.5"><div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${isDone ? 'bg-emerald-500 text-white' : isActive ? 'bg-blue-600 text-white ring-4 ring-blue-100' : 'bg-gray-100 text-gray-400'}`}>{isDone ? <Check size={12} /> : idx + 1}</div><span className={`text-[10px] font-bold ${isActive ? 'text-blue-600' : isDone ? 'text-emerald-600' : 'text-gray-400'} hidden lg:inline`}>{s}</span></div>{idx < 4 && <div className={`flex-1 h-0.5 ${idx < diagStep ? 'bg-emerald-400' : 'bg-gray-100'}`} />}</div>);
                })}
              </div>
              {diagStep === 0 && (<div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4"><div><h3 className="text-base font-bold text-gray-900">점검 대상 자산 지정</h3><p className="text-xs text-gray-500">진단을 시뮬레이션할 타겟 노드를 선택하세요.</p></div><div className="grid grid-cols-1 gap-2">{DEMO_ASSETS.map((a) => (<button key={a.id} onClick={() => setDiagStep(1)} className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-slate-50/50 transition text-left w-full"><div className="flex items-center gap-3"><Server size={18} className="text-gray-400" /><div><span className="text-sm font-bold text-gray-900">{a.name}</span><p className="text-[10px] text-gray-500">{a.os} • IP: {a.ip}</p></div></div><ChevronRight size={16} className="text-gray-400" /></button>))}</div></div>)}
              {diagStep === 1 && (<div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4"><div><h3 className="text-base font-bold text-gray-900">스크립트 기동 명세 검증</h3><p className="text-xs text-gray-500">자산 <strong>prod-web-01</strong> 기준 적합 파일 및 점검 실행 단계를 파악하십시오.</p></div><div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-slate-50/50"><div className="flex justify-between items-center text-xs"><span className="font-semibold text-gray-500">지정 파일:</span><span className="font-mono font-bold text-slate-800">certlab_linux_audit_v2.3.sh</span></div><div className="flex justify-between items-center text-xs"><span className="font-semibold text-gray-500">점검 대상 항목군:</span><span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-bold">647개 세부 기준 항목</span></div></div><button onClick={() => setDiagStep(2)} className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center justify-center gap-1"><span>실행 및 JSON 아카이브 전송 완료</span><ChevronRight size={14} /></button></div>)}
              {diagStep === 2 && (<div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4"><div><h3 className="text-base font-bold text-gray-900">진단 바이너리 전송</h3><p className="text-xs text-gray-500">결과 파일 인프라 덤프 <strong>certlab_audit_result.json</strong>을 마운트합니다.</p></div><div onClick={handleDemoUpload} className="border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition border-gray-300 hover:border-blue-400 hover:bg-slate-50/40 text-gray-500"><Upload size={32} className="mx-auto text-gray-400 mb-2" /><span className="text-xs font-bold block mb-1">점검 JSON 결과 드래그앤드롭</span><span className="text-[10px] text-gray-400 block">클릭하여 시뮬레이션 자동 마운트</span></div></div>)}
              {diagStep === 3 && (<div className="bg-white border border-gray-200 rounded-xl p-10 text-center shadow-sm space-y-4 max-w-md mx-auto"><div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto animate-spin"><Activity size={24} /></div><div><h3 className="text-sm font-bold text-gray-900">AI 통제 매핑 분석 중...</h3><p className="text-xs text-gray-400 mt-1">시스템 스캔 통제 시뮬레이션 진행도</p></div><div className="space-y-1"><div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden"><div className="bg-blue-600 h-1.5 rounded-full transition-all duration-75" style={{ width: `${progress}%` }} /></div><div className="text-[10px] font-mono text-gray-400 text-right">{progress}%</div></div></div>)}
              {diagStep === 4 && (<div className="bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm max-w-md mx-auto space-y-5"><div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto"><CheckCircle size={28} /></div><div><h3 className="text-base font-bold text-gray-900">AI 취약점 점검 및 통제 매핑 성공</h3><p className="text-xs text-gray-500 mt-1">대상 자산 <strong>prod-web-01</strong>에 대한 분석 리포트 가공이 완료되었습니다.</p></div><div className="bg-slate-50 border border-gray-200 rounded-xl p-4 grid grid-cols-4 gap-2"><div className="text-center"><div className="text-sm font-bold text-red-500">1건</div><span className="text-[9px] text-gray-400">치명</span></div><div className="text-center"><div className="text-sm font-bold text-amber-500">4건</div><span className="text-[9px] text-gray-400">높음</span></div><div className="text-center"><div className="text-sm font-bold text-blue-500">9건</div><span className="text-[9px] text-gray-400">보통</span></div><div className="text-center"><div className="text-sm font-bold text-emerald-600">6건</div><span className="text-[9px] text-gray-400">낮음</span></div></div><button onClick={() => setPage('report')} className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center justify-center gap-1.5"><FileText size={14} /><span>상세 보고서 보기</span></button></div>)}
            </div>
          )}

          {page === 'report' && (
            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex justify-between items-start gap-4"><div><span className="text-[10px] text-gray-400 font-bold tracking-wider uppercase block">SecuAudit 기술 취약점 보고서 (데모)</span><h1 className="text-xl font-bold text-gray-900 mt-1">prod-web-01 종합 진단 결과 분석</h1><p className="text-xs text-gray-500 mt-1">CentOS 7.9 • IP: 192.168.1.100 • 진단: 2026-05-15</p></div><button className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-600 bg-white hover:bg-gray-50 transition shadow-sm"><Download size={14} /><span>PDF 다운로드 (데모)</span></button></div>
              <div className="flex bg-slate-200/50 p-1 rounded-xl w-fit">
                {[{ id: 'summary', label: '총평', Icon: Shield }, { id: 'detail', label: '상세 분석', Icon: List }, { id: 'matrix', label: '매트릭스·차트', Icon: BarChart2 }].map(({ id, label, Icon }) => (
                  <button key={id} onClick={() => setReportTab(id)} className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${reportTab === id ? 'bg-white text-slate-950 shadow-xs font-bold' : 'text-gray-500 hover:text-slate-800'}`}><Icon size={13} /><span>{label}</span></button>
                ))}
              </div>
              {reportTab === 'summary' && (
                <div className="space-y-4">
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex items-center gap-6">
                    <svg width="86" height="86" viewBox="0 0 86 86" className="shrink-0">
                      <circle cx="43" cy="43" r="36" fill="none" stroke="#FEE2E2" strokeWidth="6" />
                      <circle cx="43" cy="43" r="36" fill="none" stroke="#EF4444" strokeWidth="6" strokeDasharray={`${2 * Math.PI * 36 * 0.58} ${2 * Math.PI * 36 * 0.42}`} strokeDashoffset={2 * Math.PI * 36 * 0.25} strokeLinecap="round" transform="rotate(-90 43 43)" />
                      <text x="43" y="48" textAnchor="middle" style={{ fill: '#EF4444', fontSize: '16px', fontWeight: 800 }}>58</text>
                    </svg>
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-gray-900">자가 보안 진단 등급: <span className="text-red-500 font-extrabold">위험(Grade D)</span></h4>
                      <p className="text-xs text-gray-500 leading-relaxed">식별 항목 20점 중 기술적 보안 권장 기준에 결합 통제가 다수 확인되었습니다.</p>
                      <div className="flex gap-2 flex-wrap">
                        {([['치명', 3, '#FCEBEB', '#A32D2D'], ['높음', 5, '#FAEEDA', '#854F0B'], ['보통', 8, '#E6F1FB', '#185FA5'], ['낮음', 4, '#EAF3DE', '#3B6D11']] as [string, number, string, string][]).map(([l, v, bg, c]) => (
                          <span key={l} className="text-[10px] font-semibold px-2 py-1 rounded border" style={{ background: bg, color: c }}>{l}: {v}건</span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider">최우선 조치 필요 치명 항목</h3>
                    <div className="divide-y divide-gray-100">
                      {DEMO_VULNS.filter(v => v.severity === 'CRITICAL').map(v => (
                        <div key={v.id} className="py-3 flex items-start gap-2 text-xs"><AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" /><div><span className="font-bold text-gray-900">{v.item}</span><p className="text-[10px] text-gray-400 mt-0.5">통제점: {v.isms} • 권고: {v.fix}</p></div></div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
              {reportTab === 'detail' && (
                <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden text-xs">
                  <div className="divide-y divide-gray-100">
                    {DEMO_VULNS.map((v) => (
                      <div key={v.id} className="p-4 flex items-start gap-3 hover:bg-slate-50/20 transition">
                        <span className="px-2 py-0.5 rounded text-[9px] font-bold block shrink-0 mt-0.5 uppercase" style={{ backgroundColor: SEV[v.severity].light, color: SEV[v.severity].color }}>{SEV[v.severity].label}</span>
                        <div className="space-y-1 flex-1"><div className="font-bold text-gray-900">{v.item}</div><div className="text-[10px] text-gray-400">구분: {v.category} • 매핑 통제점: {v.isms} • 권고 조치: <code className="font-mono bg-slate-100 p-0.5 rounded">{v.fix}</code></div></div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {reportTab === 'matrix' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"><h4 className="text-xs font-bold text-gray-900">진단 취약점 카테고리별 통계</h4><div className="h-48 text-xs"><ResponsiveContainer width="100%" height="100%"><BarChart data={DEMO_CAT_DATA} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="CRITICAL" fill="#E24B4A" name="치명" /><Bar dataKey="HIGH" fill="#EF9F27" name="높음" /></BarChart></ResponsiveContainer></div></div>
                  <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"><h4 className="text-xs font-bold text-gray-900">심각도 비율 구조</h4><div className="h-48 text-xs"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={DEMO_SEV_DATA} cx="50%" cy="50%" innerRadius={40} outerRadius={60} dataKey="value" paddingAngle={2}>{DEMO_SEV_DATA.map((e, idx) => <Cell key={idx} fill={e.color} />)}</Pie><Tooltip formatter={(v) => [`${v}건`, '건수']} /></PieChart></ResponsiveContainer></div></div>
                </div>
              )}
            </div>
          )}

          {page === 'gapAnalysis' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4"><div><h1 className="text-2xl font-bold text-gray-900">ISMS-P 대비 Gap 분석 (데모)</h1><p className="text-sm text-gray-500">인증 획득 기준 통제 격차 수립 및 대응 계획(Action Plan) 추적 대장</p></div><div className="flex bg-slate-200/80 p-1 rounded-xl self-start sm:self-auto"><button onClick={() => setGapTab('summary')} className={`px-4 py-2 rounded-lg text-xs font-bold transition ${gapTab === 'summary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Gap 분석 요약</button><button onClick={() => setGapTab('detail')} className={`px-4 py-2 rounded-lg text-xs font-bold transition ${gapTab === 'detail' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>Gap 상세 결과</button></div></div>
              {gapTab === 'summary' && (
                <div className="space-y-6">
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
                    <div className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0" style={{ border: `4px solid ${scoreColor(65)}` }}><span className="text-3xl font-extrabold" style={{ color: scoreColor(65) }}>65</span><span className="text-[10px] text-gray-400 font-semibold uppercase">준수점수</span></div>
                    <div className="space-y-2"><h3 className="text-base font-bold text-gray-950">종합 컴플라이언스 이행 스코어 (데모)</h3><p className="text-xs text-gray-500 leading-relaxed">샘플 데이터 기반 정량 가중 스코어입니다.</p><div className="flex gap-2 flex-wrap"><span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-1 rounded border border-emerald-100">이행 완료: 26건</span><span className="text-[10px] bg-amber-50 text-amber-700 font-semibold px-2 py-1 rounded border border-amber-100">부분 이행: 12건</span><span className="text-[10px] bg-red-50 text-red-700 font-semibold px-2 py-1 rounded border border-red-100">미이행: 9건</span></div></div>
                  </div>
                  <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm overflow-x-auto">
                    <h3 className="text-sm font-bold text-gray-900 mb-3">■ ISMS 인증기준 대비 Gap 분석 요약 표</h3>
                    <table className="w-full text-xs text-center border-collapse"><thead><tr className="bg-slate-50 text-gray-400 font-semibold border-b border-gray-200"><th className="p-3 text-left">인증규격 평가 도메인</th><th className="p-3">이행</th><th className="p-3 text-amber-500">부분</th><th className="p-3 text-red-500">미이행</th><th className="p-3 font-bold">이행 점수</th></tr></thead><tbody className="divide-y divide-gray-100">{DEMO_GAP_DATA.map((row, idx) => (<tr key={idx} className="hover:bg-slate-50/40 transition"><td className="p-3 text-left font-bold text-gray-800">{row.shortName}</td><td className="p-3 font-bold text-emerald-600 bg-emerald-50/10">{row.yes}</td><td className="p-3 font-bold text-amber-500 bg-amber-50/10">{row.partial}</td><td className="p-3 font-bold text-red-500 bg-red-50/10">{row.no}</td><td className="p-3 font-extrabold text-sm" style={{ color: scoreColor(row.score) }}>{row.score}점</td></tr>))}</tbody></table>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"><h4 className="text-xs font-bold text-gray-900">도메인별 통제상태 적층형 분산</h4><div className="h-64 w-full text-xs"><ResponsiveContainer width="100%" height="100%"><BarChart data={DEMO_GAP_DATA} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}><CartesianGrid strokeDasharray="3 3" opacity={0.3} /><XAxis dataKey="shortName" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Legend iconSize={8} /><Bar dataKey="yes" stackId="gap" fill={GAP_COLORS.YES} name="이행" /><Bar dataKey="partial" stackId="gap" fill={GAP_COLORS.PARTIAL} name="부분이행" /><Bar dataKey="no" stackId="gap" fill={GAP_COLORS.NO} name="미이행" /></BarChart></ResponsiveContainer></div></div>
                    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4"><h4 className="text-xs font-bold text-gray-900">다차원 정보보호 영역 스코어 분포</h4><div className="h-64 w-full text-xs"><ResponsiveContainer width="100%" height="100%"><RadarChart cx="50%" cy="50%" outerRadius="70%" data={DEMO_GAP_DATA}><PolarGrid stroke="rgba(0,0,0,0.08)" /><PolarAngleAxis dataKey="shortName" tick={{ fontSize: 9, fontWeight: 600 }} /><PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 8 }} /><Radar name="이행 수준" dataKey="score" stroke="#3B82F6" fill="#DBEAFE" fillOpacity={0.6} /><Tooltip formatter={(v) => [`${v}점`, '달성도']} /></RadarChart></ResponsiveContainer></div></div>
                  </div>
                </div>
              )}
              {gapTab === 'detail' && (
                <div className="p-8 bg-white border border-gray-200 rounded-xl text-center"><BarChart2 size={48} className="mx-auto text-gray-300 mb-4" /><p className="text-base font-semibold text-gray-700">Gap 상세 결과는 실제 서비스 가입 후 확인 가능합니다.</p><p className="text-sm text-gray-400 mt-1">데모에서는 요약 탭의 샘플 차트와 표를 확인하실 수 있습니다.</p><Link href="/register" className="inline-flex items-center gap-2 mt-4 bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-2 rounded-lg font-medium transition">무료로 시작하기 <ChevronRight size={14} /></Link></div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
