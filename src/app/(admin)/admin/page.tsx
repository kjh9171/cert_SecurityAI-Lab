'use client';

import { useState, useEffect } from "react";
import {
  LayoutDashboard, Server, Activity, FileText, Download, Upload,
  CheckCircle, AlertCircle, AlertTriangle, Info, ChevronRight,
  Shield, Plus, Terminal, Copy, BarChart2, List, Map as MapIcon,
  RefreshCw, XCircle, ClipboardCheck,
} from "lucide-react";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

const SEV = {
  CRITICAL: { label: "치명",  color: "#E24B4A", light: "#FCEBEB", dark: "#A32D2D", Icon: AlertCircle   },
  HIGH:     { label: "높음",  color: "#EF9F27", light: "#FAEEDA", dark: "#854F0B", Icon: AlertTriangle },
  MEDIUM:   { label: "보통",  color: "#378ADD", light: "#E6F1FB", dark: "#185FA5", Icon: Info           },
  LOW:      { label: "낮음",  color: "#639922", light: "#EAF3DE", dark: "#3B6D11", Icon: Info           },
};

const SCRIPTS: Record<string, { file: string; scp: (ip: string) => string; cmd: string; items: number; output: string; lang: string }> = {
  linux: {
    file:    "certlab_linux_audit_v2.3.sh",
    scp:     (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`,
    cmd:     "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh",
    items:   647,
    output:  "certlab_audit_result.json",
    lang:    "bash",
  },
  windows: {
    file:    "certlab_windows_audit_v2.1.ps1",
    scp:     (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`,
    cmd:     "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1",
    items:   421,
    output:  "certlab_audit_result.json",
    lang:    "powershell",
  },
  network: {
    file:    "certlab_network_audit_v1.5.sh",
    scp:     (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`,
    cmd:     "cd /tmp && bash certlab_network_audit_v1.5.sh",
    items:   203,
    output:  "certlab_audit_result.json",
    lang:    "bash",
  },
};

const ASSETS_DATA = [
  { id: 1, name: "prod-web-01",  type: "linux",   os: "CentOS 7.9",          ip: "192.168.1.100", lastScan: "2026-05-15", score: 58,   status: "done",    critical: 3, high: 5, medium: 8, low: 4 },
  { id: 2, name: "prod-db-01",   type: "linux",   os: "Ubuntu 22.04 LTS",    ip: "192.168.1.101", lastScan: "2026-05-14", score: 72,   status: "done",    critical: 1, high: 3, medium: 6, low: 7 },
  { id: 3, name: "win-ad-01",    type: "windows", os: "Windows Server 2019", ip: "192.168.1.50",  lastScan: null,         score: null, status: "pending", critical: 0, high: 0, medium: 0, low: 0 },
];

const VULNS = [
  { id: "LNX-ACCT-001", category: "계정관리", severity: "CRITICAL", item: "root 계정 비밀번호 복잡성 미흡",   isms: "2.2.1", status: "미조치",  fix: "minlen=8, ucredit=-1 설정"           },
  { id: "LNX-NET-003",  category: "네트워크", severity: "CRITICAL", item: "SSH root 로그인 허용",             isms: "2.4.2", status: "미조치",  fix: "PermitRootLogin no 설정"             },
  { id: "LNX-ACCT-004", category: "계정관리", severity: "CRITICAL", item: "패스워드 최대 사용기간 미설정",    isms: "2.2.1", status: "미조치",  fix: "PASS_MAX_DAYS 90 설정"               },
  { id: "LNX-SERV-001", category: "서비스",   severity: "HIGH",     item: "불필요 서비스 실행 (telnet·ftp)", isms: "4.1.1", status: "미조치",  fix: "systemctl disable telnet vsftpd"    },
  { id: "LNX-ACCT-003", category: "계정관리", severity: "HIGH",     item: "계정 잠금 정책 미설정",            isms: "2.1.1", status: "미조치",  fix: "pam_faillock 모듈 설정"              },
  { id: "LNX-LOG-002",  category: "로그관리", severity: "MEDIUM",   item: "감사 로그(auditd) 미설정",         isms: "2.9.1", status: "미조치",  fix: "auditd 서비스 활성화 및 규칙 설정"   },
  { id: "LNX-FILE-001", category: "파일권한", severity: "MEDIUM",   item: "/etc/shadow 권한 과다 (644)",       isms: "3.1.1", status: "조치완료", fix: "chmod 000 /etc/shadow"              },
  { id: "LNX-NET-001",  category: "네트워크", severity: "MEDIUM",   item: "방화벽 기본 차단 정책 미설정",     isms: "2.4.1", status: "미조치",  fix: "iptables -P INPUT DROP"             },
  { id: "LNX-SERV-003", category: "서비스",   severity: "LOW",      item: "HTTP 서버 버전 정보 노출",          isms: "4.1.2", status: "조치완료", fix: "ServerTokens Prod 설정"             },
  { id: "LNX-LOG-001",  category: "로그관리", severity: "LOW",      item: "로그 보존 기간 설정 미흡 (7일)",   isms: "2.9.1", status: "미조치",  fix: "logrotate 보존기간 90일로 변경"      },
];

const CAT_DATA = [
  { name: "계정관리", CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
  { name: "네트워크", CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
  { name: "서비스",   CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
  { name: "로그관리", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
  { name: "파일권한", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

const SEV_DATA = [
  { name: "치명",  value: 3,  color: "#E24B4A" },
  { name: "높음",  value: 5,  color: "#EF9F27" },
  { name: "보통",  value: 8,  color: "#378ADD" },
  { name: "낮음",  value: 4,  color: "#639922" },
];

const ISMS_DATA = [
  { control: "2.1.1", title: "정책의 유지관리",      total: 3, pass: 1 },
  { control: "2.2.1", title: "주요 직무자 지정",      total: 4, pass: 0 },
  { control: "2.4.1", title: "네트워크 접근",          total: 4, pass: 2 },
  { control: "2.4.2", title: "원격접근 통제",          total: 3, pass: 0 },
  { control: "2.9.1", title: "로그 및 접속기록 관리", total: 5, pass: 2 },
  { control: "3.1.1", title: "개인정보 수집 제한",     total: 2, pass: 2 },
  { control: "4.1.1", title: "공개서버 보안",          total: 3, pass: 1 },
  { control: "4.1.2", title: "전자거래 보안",          total: 2, pass: 1 },
];

function scoreColor(score: number | null) {
  if (!score) return "#94A3B8";
  if (score < 60) return "#E24B4A";
  if (score < 75) return "#EF9F27";
  return "#639922";
}

function SevBadges({ a }: { a: { critical: number; high: number; medium: number } }) {
  return (
    <div className="flex gap-1">
      {a.critical > 0 && (
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-50 text-red-700 font-medium">
          C:{a.critical}
        </span>
      )}
      {a.high > 0 && (
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 font-medium">
          H:{a.high}
        </span>
      )}
      {a.medium > 0 && (
        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
          M:{a.medium}
        </span>
      )}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [page, setPage] = useState("dashboard");
  const [diagStep, setDiagStep] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setAnalyzing(false);
          setDiagStep(4);
          return 100;
        }
        return p + 2;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [analyzing]);

  const startDiagnosis = (asset: any) => {
    setSelectedAsset(asset);
    setDiagStep(1);
    setPage("diagnosis");
    setProgress(0);
  };

  const handleUpload = () => {
    setDiagStep(3);
    setProgress(0);
    setAnalyzing(true);
  };

  return (
    <div>
      {/* 상단 헤더 */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">종합 현황 대시보드</h1>
          <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded font-medium">관리자 전용</span>
        </div>
        <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">Premium</span>
      </div>

      {/* 네비게이션 탭 (내부 페이지 전환용) */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {[
          { id: "dashboard", label: "대시보드", Icon: LayoutDashboard },
          { id: "assets", label: "자산 관리", Icon: Server },
          { id: "diagnosis", label: "서버 진단", Icon: Activity },
          { id: "report", label: "보고서", Icon: FileText },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => { setPage(id); if (id === "diagnosis") setDiagStep(0); }}
            className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
              page === id
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {page === "dashboard" && <DashboardPage startDiagnosis={startDiagnosis} setPage={setPage} />}
      {page === "assets" && <AssetsPage startDiagnosis={startDiagnosis} />}
      {page === "diagnosis" && (
        <DiagnosisPage
          step={diagStep}
          setStep={setDiagStep}
          asset={selectedAsset}
          setAsset={setSelectedAsset}
          onUpload={handleUpload}
          analyzing={analyzing}
          progress={progress}
          setPage={setPage}
        />
      )}
      {page === "report" && <ReportPage />}
    </div>
  );
}

function DashboardPage({ startDiagnosis, setPage }: { startDiagnosis: (a: any) => void; setPage: (p: string) => void }) {
  const kpis = [
    { label: "총 등록 자산",     value: "3",   sub: "서버 3대",        color: "text-gray-900"  },
    { label: "당월 수행 진단",   value: "5",   sub: "전월 대비 +2",    color: "text-green-600"  },
    { label: "취약점 미조치",    value: "18",  sub: "치명 3건 포함",   color: "text-red-600"   },
    { label: "ISMS-P 준수율",    value: "62%", sub: "전월 대비 +4%",   color: "text-amber-600"  },
  ];

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {kpis.map((k) => (
          <div key={k.label} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <p className="text-xs font-medium text-gray-400 mb-1">{k.label}</p>
            <p className={`text-3xl font-bold ${k.color}`}>
              {k.value}
              <span className="text-xs font-normal text-gray-400 ml-1">{k.sub}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-base font-bold text-gray-900">최근 자산 진단 내역</h2>
          <button onClick={() => setPage("assets")} className="text-xs font-semibold text-indigo-600 hover:underline">
            자산 관리 메뉴로 이동
          </button>
        </div>

        <div className="divide-y divide-gray-100">
          {ASSETS_DATA.map((a) => (
            <div key={a.id} className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 rounded-lg text-gray-500"><Server className="w-5 h-5" /></div>
                <div>
                  <p className="text-sm font-semibold text-gray-900">{a.name}</p>
                  <p className="text-xs text-gray-400">{a.os} · {a.ip}</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                {a.status === "done" ? (
                  <>
                    <div className="flex gap-2 text-xs font-bold">
                      <span className="text-gray-900 font-extrabold mr-2 text-sm">{a.score}점</span>
                      <span className="bg-red-50 text-red-600 px-2 py-0.5 rounded">치명:{a.critical}</span>
                      <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded">위험:{a.high}</span>
                      <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded">보통:{a.medium}</span>
                    </div>
                    <button className="text-xs font-medium text-gray-500 hover:text-indigo-600 border border-gray-200 px-3 py-1.5 rounded-md hover:bg-gray-50">
                      진단 상세
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => startDiagnosis(a)}
                    className="text-xs font-medium bg-indigo-600 text-white px-4 py-1.5 rounded-md hover:bg-indigo-700 transition-colors"
                  >
                    진단 시작
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <button
          onClick={() => setPage("assets")}
          className="flex items-center justify-center gap-2 p-4 bg-white border border-dashed border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-indigo-600 transition-colors shadow-sm"
        >
          <Plus className="w-5 h-5" />
          <span>신규 인프라 자산 등록</span>
        </button>
        <button
          onClick={() => setPage("diagnosis")}
          className="flex items-center justify-center gap-2 p-4 bg-white border border-dashed border-gray-300 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-indigo-600 transition-colors shadow-sm"
        >
          <Activity className="w-5 h-5" />
          <span>보안 진단 즉시 실행</span>
        </button>
      </div>
    </div>
  );
}

function AssetsPage({ startDiagnosis }: { startDiagnosis: (a: any) => void }) {
  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-gray-900">자산 관리</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-indigo-200 rounded-md bg-indigo-50 text-indigo-700 font-medium text-xs hover:bg-indigo-100 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> 자산 추가
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {ASSETS_DATA.map((a) => (
          <AssetCard key={a.id} asset={a} onStart={startDiagnosis} />
        ))}
      </div>

      {showAddModal && <AddAssetModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}

function AssetCard({ asset, onStart }: { asset: any; onStart: (a: any) => void }) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const script = SCRIPTS[asset.type];

  const typeStyleMap: Record<string, { bg: string; color: string; label: string }> = {
    linux:   { bg: "bg-emerald-50", color: "text-emerald-700", label: "Linux" },
    windows: { bg: "bg-blue-50", color: "text-blue-700", label: "Windows" },
    network: { bg: "bg-amber-50", color: "text-amber-700", label: "Network" },
  };
  const typeStyle = typeStyleMap[asset.type] || typeStyleMap.linux;

  const handleCopy = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-3">
        <div className={`w-9 h-9 rounded-lg ${typeStyle.bg} flex items-center justify-center flex-shrink-0`}>
          <Server className={`w-4 h-4 ${typeStyle.color}`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-gray-900">{asset.name}</span>
            <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${typeStyle.bg} ${typeStyle.color} font-medium`}>
              {typeStyle.label}
            </span>
          </div>
          <div className="text-xs text-gray-500">{asset.os} · {asset.ip}</div>
        </div>

        <div className="flex items-center gap-2">
          {asset.status === "done" && (
            <div className="font-medium" style={{ color: scoreColor(asset.score), fontSize: "14px" }}>
              {asset.score}점
            </div>
          )}

          <button
            onClick={() => setScriptOpen(!scriptOpen)}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md border transition-colors ${
              scriptOpen
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-gray-200 text-gray-500 hover:bg-gray-50"
            }`}
          >
            <Download className="w-3 h-3" /> 스크립트
          </button>

          <button
            onClick={() => onStart(asset)}
            className={`text-xs px-2.5 py-1 rounded-md border font-medium transition-colors ${
              asset.status === "pending"
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-gray-200 text-gray-500 hover:bg-gray-50"
            }`}
          >
            {asset.status === "pending" ? "진단 시작" : "재진단"}
          </button>
        </div>
      </div>

      {scriptOpen && (
        <div className="mt-3 p-3 bg-gray-50 rounded-lg text-sm">
          <div className="flex items-center gap-2 mb-2">
            <StepCircle n="1" />
            <div className="flex-1">
              <div className="text-xs text-gray-500 mb-1">스크립트 파일 다운로드</div>
              <div className="flex items-center gap-2 px-2 py-1.5 bg-white border border-gray-200 rounded-md font-mono text-xs">
                <span className="flex-1">{script.file}</span>
                <Download className="w-3 h-3 text-indigo-600 cursor-pointer" />
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 mb-2">
            <StepCircle n="2" />
            <div className="flex-1">
              <div className="text-xs text-gray-500 mb-1">{asset.type === "linux" ? "SCP로 서버에 전송" : "서버에 파일 복사"}</div>
              <div className="relative font-mono p-2 bg-gray-900 text-emerald-400 rounded-md text-xs word-break-all">
                {script.scp(asset.ip)}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2 mb-2">
            <StepCircle n="3" />
            <div className="flex-1">
              <div className="text-xs text-gray-500 mb-1">스크립트 실행</div>
              <div className="relative font-mono p-2 pr-8 bg-gray-900 text-blue-400 rounded-md text-xs word-break-all">
                {script.cmd}
                <button onClick={handleCopy} className="absolute right-2 top-2 text-gray-400 hover:text-emerald-400">
                  {copied ? <CheckCircle className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <CheckCircle className="w-3 h-3 text-green-600 flex-shrink-0" />
            {script.items}개 항목 점검 완료 시 {script.output} 생성 → 위 "진단 시작"에서 업로드
          </div>
        </div>
      )}

      {asset.status === "done" && !scriptOpen && (
        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
          <SevBadges a={asset} />
          <span className="text-[10px] text-gray-400 ml-auto">최근 진단: {asset.lastScan}</span>
        </div>
      )}
    </div>
  );
}

function StepCircle({ n }: { n: string }) {
  return (
    <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-medium flex-shrink-0 mt-0.5">
      {n}
    </div>
  );
}

function AddAssetModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/35 flex items-center justify-center z-50">
      <div className="bg-white border border-gray-200 rounded-xl p-5 w-72">
        <div className="font-medium mb-4 text-gray-900">새 자산 등록</div>
        {[
          { label: "자산명", placeholder: "prod-web-02" },
          { label: "IP 주소", placeholder: "192.168.1.xxx" },
        ].map((f) => (
          <div key={f.label} className="mb-3">
            <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
            <input
              placeholder={f.placeholder}
              className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        ))}
        <div className="mb-4">
          <label className="block text-xs text-gray-500 mb-1">자산 유형</label>
          <select className="w-full border border-gray-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="linux">Linux 서버</option>
            <option value="windows">Windows 서버</option>
            <option value="network">네트워크 장비</option>
          </select>
        </div>
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 px-3 py-2 border border-gray-200 rounded-md text-sm hover:bg-gray-50 transition-colors">
            취소
          </button>
          <button onClick={onClose} className="flex-1 px-3 py-2 border border-indigo-200 rounded-md bg-indigo-50 text-indigo-700 text-sm font-medium hover:bg-indigo-100 transition-colors">
            등록
          </button>
        </div>
      </div>
    </div>
  );
}

function DiagnosisPage({ step, setStep, asset, setAsset, onUpload, analyzing, progress, setPage }: any) {
  const STEPS = ["자산 선택", "스크립트 다운로드", "결과 업로드", "AI 분석", "완료"];

  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-6">서버 진단</h2>

      <div className="flex items-start mb-6">
        {STEPS.map((s, i) => (
          <div key={i} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center ${
                i < step ? "bg-indigo-100 border-indigo-300" : i === step ? "border-indigo-500" : "border-gray-200"
              }`}>
                {i < step ? (
                  <CheckCircle className="w-3.5 h-3.5 text-indigo-600" />
                ) : (
                  <span className={`text-xs font-medium ${i === step ? "text-indigo-600" : "text-gray-400"}`}>
                    {i + 1}
                  </span>
                )}
              </div>
              <span className={`text-[9px] text-center whitespace-nowrap ${i <= step ? "text-indigo-600 font-medium" : "text-gray-400"}`}>
                {s}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-1 mb-4 ${i < step ? "bg-indigo-300" : "bg-gray-200"}`} />
            )}
          </div>
        ))}
      </div>

      {step === 0 && <DiagStep0 onSelect={(a: any) => { setAsset(a); setStep(1); }} />}
      {step === 1 && asset && <DiagStep1 asset={asset} onNext={() => setStep(2)} />}
      {step === 2 && asset && <DiagStep2 asset={asset} onUpload={onUpload} />}
      {step === 3 && <DiagStep3 progress={progress} />}
      {step === 4 && <DiagStep4 asset={asset} setPage={setPage} />}
    </div>
  );
}

function DiagStep0({ onSelect }: { onSelect: (a: any) => void }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="font-medium mb-1 text-gray-900">진단 대상 자산 선택</div>
      <div className="text-xs text-gray-500 mb-4">진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.</div>
      {ASSETS_DATA.map((a) => (
        <button
          key={a.id}
          onClick={() => onSelect(a)}
          className="flex items-center gap-3 px-3 py-2.5 border border-gray-200 rounded-lg bg-transparent hover:bg-gray-50 w-full mb-2 text-left transition-colors"
        >
          <Server className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <div className="flex-1">
            <div className="font-medium text-sm text-gray-900">{a.name}</div>
            <div className="text-xs text-gray-500">{a.os} · {a.ip}</div>
          </div>
          {a.status === "done" ? (
            <span className="text-[10px] text-gray-400">최근: {a.lastScan}</span>
          ) : (
            <span className="text-[10px] px-1.5 py-0.5 bg-amber-50 text-amber-700 rounded">미진단</span>
          )}
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>
      ))}
    </div>
  );
}

function DiagStep1({ asset, onNext }: { asset: any; onNext: () => void }) {
  const script = SCRIPTS[asset.type];
  const [copied, setCopied] = useState("");

  const handleCopy = (id: string) => {
    setCopied(id);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="font-medium mb-1 text-gray-900">
        스크립트 다운로드 — <span className="text-indigo-600">{asset.name}</span>
      </div>
      <div className="text-xs text-gray-500 mb-5">
        {asset.type === "linux" ? "Linux 서버용" : "Windows Server용"} 진단 스크립트 · {script.items}개 항목
      </div>

      <GuideStep num="1" title="스크립트 파일 다운로드">
        <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-md font-mono text-xs">
          <span className="flex-1">{script.file}</span>
          <button className="flex items-center gap-1 text-[10px] px-2 py-0.5 border border-indigo-200 rounded bg-indigo-50 text-indigo-700 font-medium">
            <Download className="w-2.5 h-2.5" /> 다운로드
          </button>
        </div>
      </GuideStep>

      <GuideStep num="2" title={asset.type === "linux" ? "서버에 SCP 전송" : "서버에 파일 복사"}>
        <CodeBlock color="text-emerald-400" cmd={script.scp(asset.ip)} id="scp" copied={copied} onCopy={handleCopy} />
      </GuideStep>

      <GuideStep num="3" title="스크립트 실행 (관리자 권한)">
        <CodeBlock color="text-blue-400" cmd={script.cmd} id="run" copied={copied} onCopy={handleCopy} />
      </GuideStep>

      <GuideStep num="4" title="결과 파일 확인">
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <CheckCircle className="w-3 h-3 text-green-600 flex-shrink-0" />
          실행 완료 후 <code className="font-mono bg-gray-100 px-1 py-0.5 rounded">{script.output}</code> 파일이 생성됩니다
        </div>
      </GuideStep>

      <button
        onClick={onNext}
        className="mt-4 w-full py-2.5 border border-indigo-200 rounded-md bg-indigo-50 text-indigo-700 font-medium text-sm flex items-center justify-center gap-1.5 hover:bg-indigo-100 transition-colors"
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동 <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function GuideStep({ num, title, children }: { num: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-medium flex-shrink-0 mt-0.5">
        {num}
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium mb-1.5 text-gray-900">{title}</div>
        {children}
      </div>
    </div>
  );
}

function CodeBlock({ color, cmd, id, copied, onCopy }: { color: string; cmd: string; id: string; copied: string; onCopy: (id: string) => void }) {
  return (
    <div className={`relative font-mono p-2 pr-8 bg-gray-900 ${color} rounded-md text-xs word-break-all`}>
      {cmd}
      <button
        onClick={() => onCopy(id)}
        className="absolute right-2 top-2 border-none bg-none cursor-pointer p-0"
      >
        {copied === id ? <CheckCircle className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      </button>
    </div>
  );
}

function DiagStep2({ asset, onUpload }: { asset: any; onUpload: () => void }) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<{ name: string } | null>(null);
  const script = SCRIPTS[asset.type];

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files[0];
    setFile({ name: dropped?.name || script.output });
  };

  const handleClick = () => {
    if (!file) setFile({ name: script.output });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5">
      <div className="font-medium mb-1 text-gray-900">결과 파일 업로드</div>
      <div className="text-xs text-gray-500 mb-4">
        스크립트 실행 후 생성된 <code className="font-mono bg-gray-100 px-1 py-0.5 rounded">{script.output}</code> 파일을 업로드하세요
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`border rounded-xl p-7 text-center cursor-pointer mb-3 transition-colors ${
          dragging ? "border-indigo-400 bg-indigo-50" : "border-dashed border-gray-300 hover:bg-gray-50"
        }`}
      >
        {file ? (
          <div>
            <CheckCircle className="w-7 h-7 text-green-600 mx-auto mb-2" />
            <div className="font-medium text-sm text-gray-900 mb-0.5">{file.name}</div>
            <div className="text-xs text-gray-500">파일이 선택되었습니다</div>
          </div>
        ) : (
          <div>
            <Upload className="w-7 h-7 text-gray-400 mx-auto mb-2" />
            <div className="font-medium text-sm text-gray-900 mb-1">파일을 드래그하거나 클릭하여 선택</div>
            <div className="text-xs text-gray-500">지원 형식: .json · 최대 100MB</div>
          </div>
        )}
      </div>

      <div className="flex gap-1.5 text-xs text-gray-500 bg-gray-50 p-2.5 rounded-md mb-4">
        <Info className="w-3 h-3 text-indigo-600 flex-shrink-0 mt-0.5" />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      <button
        onClick={onUpload}
        disabled={!file}
        className={`w-full py-2.5 rounded-md font-medium text-sm transition-colors ${
          file
            ? "border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
        }`}
      >
        AI 분석 시작
      </button>
    </div>
  );
}

function DiagStep3({ progress }: { progress: number }) {
  const phaseMsg = (() => {
    if (progress < 20) return "파일 파싱 및 데이터 검증 중...";
    if (progress < 40) return `${SCRIPTS.linux.items}개 항목 취약점 분류 중...`;
    if (progress < 60) return "KISA 기술적 취약점 가이드 매핑 중...";
    if (progress < 80) return "ISMS-P 통제항목 연계 분석 중...";
    return "AI 분석 보고서 생성 중...";
  })();

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
      <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center mx-auto mb-4">
        <Activity className="w-5 h-5 text-indigo-600" />
      </div>
      <div className="font-medium text-lg text-gray-900 mb-1">AI 분석 진행 중</div>
      <div className="text-sm text-gray-500 mb-6">{phaseMsg}</div>

      <div className="bg-gray-100 rounded-sm h-1.5 max-w-sm mx-auto overflow-hidden mb-2">
        <div
          className="h-full bg-indigo-500 rounded-sm transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-sm text-gray-400">{Math.round(progress)}%</div>
    </div>
  );
}

function DiagStep4({ asset, setPage }: { asset: any; setPage: (p: string) => void }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-8 text-center">
      <CheckCircle className="w-10 h-10 text-green-600 mx-auto mb-3" />
      <div className="font-medium text-lg text-gray-900 mb-1.5">분석 완료</div>
      <div className="text-sm text-gray-500 mb-5">
        {asset?.name || "prod-web-01"} · 20개 항목 점검 완료 · 보안 점수{" "}
        <strong className="text-red-600">58점</strong>
      </div>

      <div className="flex justify-center gap-2 mb-6">
        {[["치명", 3, "bg-red-50 text-red-700"], ["높음", 5, "bg-amber-50 text-amber-700"], ["보통", 8, "bg-blue-50 text-blue-700"], ["낮음", 4, "bg-green-50 text-green-700"]].map(
          ([l, v, cls]) => (
            <div key={l as string} className={`px-3 py-2 rounded-md ${cls} text-center`}>
              <div className="font-medium text-lg">{v}</div>
              <div className="text-[10px]">{l}</div>
            </div>
          )
        )}
      </div>

      <button
        onClick={() => setPage("report")}
        className="px-6 py-2.5 border border-indigo-200 rounded-md bg-indigo-50 text-indigo-700 font-medium text-sm inline-flex items-center gap-1.5 hover:bg-indigo-100 transition-colors"
      >
        <FileText className="w-4 h-4" /> 상세 보고서 보기
      </button>
    </div>
  );
}

function ReportPage() {
  const [tab, setTab] = useState("summary");

  const TABS = [
    { id: "summary", label: "총평",           Icon: Shield    },
    { id: "detail",  label: "상세 분석",      Icon: List      },
    { id: "matrix",  label: "매트릭스·차트",   Icon: BarChart2 },
    { id: "isms",    label: "ISMS-P 매핑",     Icon: MapIcon   },
  ];

  return (
    <div>
      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4 flex justify-between items-start">
        <div>
          <div className="text-[10px] text-gray-400 mb-1">CERT Security Lab · 기술적 취약점 분석 보고서</div>
          <h2 className="font-medium text-base text-gray-900 mb-0.5">prod-web-01 취약점 진단 결과</h2>
          <div className="text-xs text-gray-500">진단일: 2026-05-15 · OS: CentOS 7.9 · IP: 192.168.1.100 · KISA 취약점 가이드 v5.0</div>
        </div>
        <button className="flex items-center gap-1 px-2.5 py-1.5 border border-gray-200 rounded-md text-xs hover:bg-gray-50 transition-colors">
          <Download className="w-3 h-3" /> PDF
        </button>
      </div>

      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit mb-4">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              tab === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            <Icon className="w-3 h-3" /> {label}
          </button>
        ))}
      </div>

      {tab === "summary" && <TabSummary />}
      {tab === "detail"  && <TabDetail />}
      {tab === "matrix"  && <TabMatrix />}
      {tab === "isms"    && <TabISMS />}
    </div>
  );
}

function TabSummary() {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * (58 / 100);
  const offset = circumference * 0.25;

  return (
    <div className="flex flex-col gap-3">
      <div className="bg-white border border-gray-200 rounded-xl p-5 flex gap-4 items-center">
        <svg width="86" height="86" viewBox="0 0 86 86" className="flex-shrink-0">
          <circle cx="43" cy="43" r={radius} fill="none" stroke="#FCEBEB" strokeWidth="8" />
          <circle
            cx="43" cy="43" r={radius}
            fill="none" stroke="#E24B4A" strokeWidth="8"
            strokeDasharray={`${filled} ${circumference - filled}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform="rotate(-90 43 43)"
          />
          <text x="43" y="46" textAnchor="middle" style={{ fontSize: "19px", fontWeight: 500, fill: "#E24B4A" }}>58</text>
          <text x="43" y="57" textAnchor="middle" style={{ fontSize: "9px", fill: "#888" }}>/ 100</text>
        </svg>

        <div className="flex-1">
          <div className="font-medium text-base mb-1 text-gray-900">
            보안 등급: <span className="text-red-600">위험 (D)</span>
          </div>
          <div className="text-xs text-gray-500 leading-relaxed mb-2.5">
            전체 20개 항목 중 16개에서 취약점 발견. 치명 3건에 대한 즉각적인 조치가 필요합니다.
          </div>
          <div className="flex gap-2">
            {[["치명", 3, "bg-red-50 text-red-700"], ["높음", 5, "bg-amber-50 text-amber-700"], ["보통", 8, "bg-blue-50 text-blue-700"], ["낮음", 4, "bg-green-50 text-green-700"]].map(
              ([l, v, cls]) => (
                <div key={l as string} className={`px-2.5 py-1 rounded-md ${cls} text-center`}>
                  <div className="font-medium text-base">{v}</div>
                  <div className="text-[9px]">{l}</div>
                </div>
              )
            )}
          </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex items-center gap-1.5 font-medium mb-2.5 text-sm text-gray-900">
          <Shield className="w-3.5 h-3.5 text-indigo-600" /> AI 종합 분석 총평
        </div>
        <div className="text-xs text-gray-500 leading-relaxed">
          본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다.
          특히 SSH root 로그인 허용 및 패스워드 복잡성 미설정은 외부 공격자의 시스템 장악으로 이어질 수 있어
          최우선 조치가 필요합니다. 불필요 서비스(telnet·ftp) 활성화로 인한 인증 정보 평문 전송 위험도 확인되었으며,
          감사 로그 체계가 미흡하여 침해사고 발생 시 사후 추적이 어려운 상태입니다.
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="font-medium mb-2.5 text-sm text-gray-900">즉시 조치 필요 — 치명 항목</div>
        {VULNS.filter((v) => v.severity === "CRITICAL").map((v) => (
          <div key={v.id} className="flex gap-2.5 py-2 border-t border-gray-100 items-start">
            <AlertCircle className="w-3.5 h-3.5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-medium text-gray-900">{v.item}</div>
              <div className="text-[10px] text-gray-400 mt-0.5 font-mono">
                {v.id} · ISMS-P {v.isms} · {v.fix}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TabDetail() {
  const [filter, setFilter] = useState("ALL");
  const filtered = filter === "ALL" ? VULNS : VULNS.filter((v) => v.severity === filter);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex gap-1.5 mb-3 flex-wrap">
        {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              filter === s
                ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                : "border-gray-200 text-gray-500 hover:bg-gray-50"
            }`}
          >
            {s === "ALL" ? `전체 (${VULNS.length})` : `${SEV[s as keyof typeof SEV]?.label} (${VULNS.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>

      {filtered.map((v) => {
        const s = SEV[v.severity];
        return (
          <div key={v.id} className="flex gap-2.5 py-2.5 border-t border-gray-100 items-start">
            <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[9px] font-medium ${
              v.severity === "CRITICAL" ? "bg-red-50 text-red-600" :
              v.severity === "HIGH" ? "bg-amber-50 text-amber-600" :
              v.severity === "MEDIUM" ? "bg-blue-50 text-blue-600" :
              "bg-green-50 text-green-600"
            }`}>
              {s.label}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 mb-0.5">{v.item}</div>
              <div className="flex gap-1.5 text-xs text-gray-500 flex-wrap items-center">
                <span className="font-mono">{v.id}</span>
                <span>·</span>
                <span>{v.category}</span>
                <span>·</span>
                <span>ISMS-P {v.isms}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                  v.status === "조치완료" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
                }`}>
                  {v.status}
                </span>
              </div>
              <div className="text-[10px] text-gray-400 font-mono mt-0.5">→ {v.fix}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TabMatrix() {
  return (
    <div className="flex flex-col gap-3">
      <div className="bg-white border border-gray-200 rounded-xl p-4">
        <div className="font-medium mb-2.5 text-sm text-gray-900">카테고리별 취약점 분포</div>
        <div className="flex gap-2.5 mb-2 flex-wrap">
          {[["치명", "#E24B4A"], ["높음", "#EF9F27"], ["보통", "#378ADD"], ["낮음", "#639922"]].map(([l, c]) => (
            <span key={l} className="flex items-center gap-1 text-xs text-gray-500">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: c }} />
              {l}
            </span>
          ))}
        </div>
        <div className="w-full h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CAT_DATA} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: "12px" }} />
              <Bar dataKey="CRITICAL" stackId="a" fill="#E24B4A" name="치명" />
              <Bar dataKey="HIGH"     stackId="a" fill="#EF9F27" name="높음" />
              <Bar dataKey="MEDIUM"   stackId="a" fill="#378ADD" name="보통" />
              <Bar dataKey="LOW"      stackId="a" fill="#639922" name="낮음" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-4 flex gap-4 items-center">
        <div className="w-36 h-36 flex-shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={SEV_DATA}
                cx="50%" cy="50%"
                innerRadius={38} outerRadius={62}
                dataKey="value"
                paddingAngle={2}
              >
                {SEV_DATA.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: "11px" }} formatter={(v, n) => [`${v}건`, n]} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="flex-1">
          <div className="font-medium mb-2.5 text-sm text-gray-900">심각도별 분포 (총 20건)</div>
          {SEV_DATA.map((d) => (
            <div key={d.name} className="flex items-center gap-2 mb-1.5">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
              <span className="text-xs min-w-[32px]">{d.name}</span>
              <div className="flex-1 h-1.5 bg-gray-100 rounded-sm overflow-hidden">
                <div className="h-full rounded-sm" style={{ width: `${(d.value / 20) * 100}%`, background: d.color }} />
              </div>
              <span className="text-xs text-gray-500 min-w-[30px]">{d.value}건</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabISMS() {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="font-medium mb-1 text-sm text-gray-900">ISMS-P 통제항목 준수 현황</div>
      <div className="text-xs text-gray-500 mb-4">진단 결과 자동 매핑 · 총 8개 통제항목</div>

      {ISMS_DATA.map((r) => {
        const rate = Math.round((r.pass / r.total) * 100);
        const barColor = rate === 100 ? "#639922" : rate >= 50 ? "#EF9F27" : "#E24B4A";

        return (
          <div key={r.control} className="flex items-center gap-2.5 py-2 border-t border-gray-100">
            <div className="min-w-[42px] font-mono text-xs font-medium text-indigo-600">
              {r.control}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-gray-900 mb-1">{r.title}</div>
              <div className="h-1 bg-gray-100 rounded-sm overflow-hidden">
                <div className="h-full rounded-sm" style={{ width: `${rate}%`, background: barColor }} />
              </div>
            </div>
            <div className="min-w-[64px] text-right text-sm">
              <span className="font-medium" style={{ color: barColor }}>{rate}%</span>
              <span className="text-gray-400 ml-1 text-xs">{r.pass}/{r.total}</span>
            </div>
          </div>
        );
      })}

      <div className="mt-3 px-3 py-2.5 bg-gray-50 rounded-md flex justify-between items-center">
        <span className="font-medium text-sm text-gray-900">전체 ISMS-P 준수율</span>
        <div>
          <span className="font-medium text-lg text-amber-600">62%</span>
          <span className="text-xs text-gray-400 ml-1.5">9/26 통과</span>
        </div>
      </div>
    </div>
  );
}
