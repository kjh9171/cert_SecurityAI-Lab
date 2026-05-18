'use client';

import { useState, useEffect } from "react";
import {
  Server, Activity, FileText, Download, Upload,
  CheckCircle, AlertCircle, AlertTriangle, Info, ChevronRight,
  Shield, Plus, Copy, BarChart2, List, Map as MapIcon,
  RefreshCw, XCircle,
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

export default function UserDashboardPage() {
  const [step, setStep] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<any>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(timer);
          setAnalyzing(false);
          setStep(4);
          return 100;
        }
        return p + 2;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [analyzing]);

  const startDiagnosis = (asset: any) => {
    setSelectedAsset(asset);
    setStep(1);
    setProgress(0);
    setShowReport(false);
  };

  const handleUpload = () => {
    setStep(3);
    setProgress(0);
    setAnalyzing(true);
  };

  const resetDiagnosis = () => {
    setStep(0);
    setSelectedAsset(null);
    setProgress(0);
    setShowReport(false);
  };

  if (showReport) {
    return <ReportPage onBack={() => setShowReport(false)} />;
  }

  return (
    <div>
      {/* 헤더 */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">서버 진단</h1>
        <p className="mt-1 text-sm text-slate-400">자산 선택 → 스크립트 다운로드 → 결과 업로드 → AI 분석 → 보고서</p>
      </div>

      {/* 진행 단계 표시 바 */}
      <div className="flex items-start mb-8">
        {["자산 선택", "스크립트 다운로드", "결과 업로드", "AI 분석", "완료"].map((s, i) => (
          <div key={i} className="flex items-center flex-1">
            <div className="flex flex-col items-center gap-1">
              <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                i < step ? "bg-cyan-600 border-cyan-500" : i === step ? "border-cyan-500 bg-slate-800" : "border-slate-700 bg-slate-800"
              }`}>
                {i < step ? (
                  <CheckCircle className="w-4 h-4 text-white" />
                ) : (
                  <span className={`text-xs font-medium ${i === step ? "text-cyan-400" : "text-slate-500"}`}>
                    {i + 1}
                  </span>
                )}
              </div>
              <span className={`text-[10px] text-center whitespace-nowrap ${i <= step ? "text-cyan-400 font-medium" : "text-slate-500"}`}>
                {s}
              </span>
            </div>
            {i < 4 && (
              <div className={`flex-1 h-0.5 mx-2 mb-5 ${i < step ? "bg-cyan-600" : "bg-slate-700"}`} />
            )}
          </div>
        ))}
      </div>

      {/* 단계별 콘텐츠 */}
      {step === 0 && (
        <DiagStep0
          onSelect={(a: any) => { setSelectedAsset(a); setStep(1); }}
        />
      )}
      {step === 1 && selectedAsset && (
        <DiagStep1
          asset={selectedAsset}
          onNext={() => setStep(2)}
        />
      )}
      {step === 2 && selectedAsset && (
        <DiagStep2
          asset={selectedAsset}
          onUpload={handleUpload}
        />
      )}
      {step === 3 && (
        <DiagStep3 progress={progress} />
      )}
      {step === 4 && selectedAsset && (
        <DiagStep4
          asset={selectedAsset}
          onViewReport={() => setShowReport(true)}
          onNewDiagnosis={resetDiagnosis}
        />
      )}
    </div>
  );
}

/* ── Step 0: 자산 선택 ── */
function DiagStep0({ onSelect }: { onSelect: (a: any) => void }) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-6">
      <div className="font-medium mb-1 text-white text-lg">진단 대상 자산 선택</div>
      <div className="text-sm text-slate-400 mb-5">진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.</div>
      {ASSETS_DATA.map((a) => (
        <button
          key={a.id}
          onClick={() => onSelect(a)}
          className="flex items-center gap-3 w-full p-4 rounded-lg border border-slate-700/50 bg-transparent hover:border-slate-600 hover:bg-slate-700/20 cursor-pointer text-left mb-2 transition-colors"
        >
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
            a.type === "linux" ? "bg-emerald-900/30 text-emerald-400" :
            a.type === "windows" ? "bg-blue-900/30 text-blue-400" :
            "bg-amber-900/30 text-amber-400"
          }`}>
            <Server className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="font-medium text-sm text-white">{a.name}</div>
            <div className="text-xs text-slate-400">{a.os} · {a.ip}</div>
          </div>
          {a.status === "done" ? (
            <div className="text-right">
              <div className="text-sm font-medium" style={{ color: scoreColor(a.score) }}>{a.score}점</div>
              <span className="text-[10px] text-slate-500">최근: {a.lastScan}</span>
            </div>
          ) : (
            <span className="text-[10px] px-2 py-1 bg-yellow-900/30 text-yellow-400 rounded-full">미진단</span>
          )}
          <ChevronRight className="w-4 h-4 text-slate-500" />
        </button>
      ))}
    </div>
  );
}

/* ── Step 1: 스크립트 다운로드 ── */
function DiagStep1({ asset, onNext }: { asset: any; onNext: () => void }) {
  const script = SCRIPTS[asset.type];
  const [copied, setCopied] = useState("");

  const handleCopy = (id: string) => {
    setCopied(id);
    setTimeout(() => setCopied(""), 1500);
  };

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-6">
      <div className="font-medium mb-1 text-white text-lg">
        스크립트 다운로드 — <span className="text-cyan-400">{asset.name}</span>
      </div>
      <div className="text-sm text-slate-400 mb-6">
        {asset.type === "linux" ? "Linux 서버용" : asset.type === "windows" ? "Windows Server용" : "Network 장비용"} 진단 스크립트 · {script.items}개 항목
      </div>

      <GuideStep num="1" title="스크립트 파일 다운로드">
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-900/50 rounded-md font-mono text-sm">
          <span className="flex-1 text-cyan-400">{script.file}</span>
          <button className="flex items-center gap-1 text-[10px] px-2 py-1 border border-cyan-700 rounded bg-cyan-900/30 text-cyan-400 font-medium">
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
        <div className="flex items-center gap-1.5 text-sm text-slate-400">
          <CheckCircle className="w-3.5 h-3.5 text-green-400 flex-shrink-0" />
          실행 완료 후 <code className="font-mono bg-slate-900/50 px-1.5 py-0.5 rounded text-cyan-400">{script.output}</code> 파일이 생성됩니다
        </div>
      </GuideStep>

      <button
        onClick={onNext}
        className="mt-5 w-full py-3 border border-cyan-700 rounded-md bg-cyan-900/30 text-cyan-400 font-medium text-sm flex items-center justify-center gap-1.5 hover:bg-cyan-900/50 transition-colors"
      >
        스크립트 실행 완료 · 결과 파일 업로드로 이동 <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function GuideStep({ num, title, children }: { num: string; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 mb-4">
      <div className="w-6 h-6 rounded-full bg-cyan-900/30 text-cyan-400 flex items-center justify-center text-[10px] font-medium flex-shrink-0 mt-0.5">
        {num}
      </div>
      <div className="flex-1">
        <div className="text-sm font-medium mb-1.5 text-white">{title}</div>
        {children}
      </div>
    </div>
  );
}

function CodeBlock({ color, cmd, id, copied, onCopy }: { color: string; cmd: string; id: string; copied: string; onCopy: (id: string) => void }) {
  return (
    <div className={`relative font-mono p-3 pr-10 bg-slate-950 ${color} rounded-md text-sm word-break-all`}>
      {cmd}
      <button
        onClick={() => onCopy(id)}
        className="absolute right-3 top-3 border-none bg-none cursor-pointer p-0"
      >
        {copied === id ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

/* ── Step 2: 결과 파일 업로드 ── */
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
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-6">
      <div className="font-medium mb-1 text-white text-lg">결과 파일 업로드</div>
      <div className="text-sm text-slate-400 mb-5">
        스크립트 실행 후 생성된 <code className="font-mono bg-slate-900/50 px-1.5 py-0.5 rounded text-cyan-400">{script.output}</code> 파일을 업로드하세요
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer mb-4 transition-colors ${
          dragging ? "border-cyan-500 bg-cyan-900/10" : "border-slate-700 hover:border-slate-600"
        }`}
      >
        {file ? (
          <div>
            <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
            <div className="font-medium text-base text-white mb-1">{file.name}</div>
            <div className="text-sm text-slate-400">파일이 선택되었습니다</div>
          </div>
        ) : (
          <div>
            <Upload className="w-8 h-8 text-slate-500 mx-auto mb-2" />
            <div className="font-medium text-base text-white mb-1">파일을 드래그하거나 클릭하여 선택</div>
            <div className="text-sm text-slate-500">지원 형식: .json, .log, .txt · 최대 20MB</div>
          </div>
        )}
      </div>

      <div className="flex gap-1.5 text-sm text-slate-400 bg-slate-900/30 p-3 rounded-md mb-5">
        <Info className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
        업로드된 파일은 분석 완료 즉시 파기됩니다. 전송은 TLS 1.3으로 암호화됩니다.
      </div>

      <button
        onClick={onUpload}
        disabled={!file}
        className={`w-full py-3 rounded-md font-medium text-sm transition-colors ${
          file
            ? "border border-cyan-700 bg-cyan-900/30 text-cyan-400 hover:bg-cyan-900/50"
            : "bg-slate-800 text-slate-600 cursor-not-allowed"
        }`}
      >
        AI 분석 시작
      </button>
    </div>
  );
}

/* ── Step 3: AI 분석 진행 ── */
function DiagStep3({ progress }: { progress: number }) {
  const phaseMsg = (() => {
    if (progress < 20) return "파일 파싱 및 데이터 검증 중...";
    if (progress < 40) return `${SCRIPTS.linux.items}개 항목 취약점 분류 중...`;
    if (progress < 60) return "KISA 기술적 취약점 가이드 매핑 중...";
    if (progress < 80) return "ISMS-P 통제항목 연계 분석 중...";
    return "AI 분석 보고서 생성 중...";
  })();

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-12 text-center">
      <div className="w-14 h-14 rounded-full bg-cyan-900/30 flex items-center justify-center mx-auto mb-5">
        <Activity className="w-6 h-6 text-cyan-400 animate-pulse" />
      </div>
      <div className="font-medium text-xl text-white mb-1">AI 분석 진행 중</div>
      <div className="text-sm text-slate-400 mb-8">{phaseMsg}</div>

      <div className="h-2 rounded-full bg-slate-800 overflow-hidden max-w-sm mx-auto mb-2">
        <div
          className="h-full bg-cyan-500 rounded-full transition-all duration-100"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-sm text-slate-500">{Math.round(progress)}%</div>
    </div>
  );
}

/* ── Step 4: 완료 ── */
function DiagStep4({ asset, onViewReport, onNewDiagnosis }: { asset: any; onViewReport: () => void; onNewDiagnosis: () => void }) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-10 text-center">
      <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-4" />
      <div className="font-medium text-xl text-white mb-1.5">분석 완료</div>
      <div className="text-sm text-slate-400 mb-6">
        {asset?.name || "자산"} · {SCRIPTS[asset?.type]?.items || 0}개 항목 점검 완료 · 보안 점수{" "}
        <strong className="text-red-400">{asset?.score || 58}점</strong>
      </div>

      <div className="flex justify-center gap-3 mb-8">
        {[["치명", asset?.critical || 3, "bg-red-900/30 text-red-400"], ["높음", asset?.high || 5, "bg-amber-900/30 text-amber-400"], ["보통", asset?.medium || 8, "bg-blue-900/30 text-blue-400"], ["낮음", asset?.low || 4, "bg-green-900/30 text-green-400"]].map(
          ([l, v, cls]) => (
            <div key={l as string} className={`px-4 py-3 rounded-lg ${cls} text-center`}>
              <div className="font-medium text-xl">{v}</div>
              <div className="text-[10px]">{l}</div>
            </div>
          )
        )}
      </div>

      <div className="flex gap-3 justify-center">
        <button
          onClick={onViewReport}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-cyan-700 bg-cyan-900/30 text-cyan-400 font-medium text-sm hover:bg-cyan-900/50 transition-colors"
        >
          <FileText className="w-4 h-4" /> 상세 보고서 보기
        </button>
        <button
          onClick={onNewDiagnosis}
          className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-slate-700 text-slate-400 text-sm hover:bg-slate-800/50 transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> 새 진단
        </button>
      </div>
    </div>
  );
}

/* ── 보고서 페이지 ── */
function ReportPage({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState("summary");

  const TABS = [
    { id: "summary", label: "총평",           Icon: Shield    },
    { id: "detail",  label: "상세 분석",      Icon: List      },
    { id: "matrix",  label: "매트릭스·차트",   Icon: BarChart2 },
    { id: "isms",    label: "ISMS-P 매핑",     Icon: MapIcon   },
  ];

  return (
    <div>
      {/* 보고서 메타 헤더 */}
      <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-5 mb-4 flex justify-between items-start">
        <div>
          <p className="text-[10px] text-slate-500 mb-1">CERT Security Lab · 기술적 취약점 분석 보고서</p>
          <h2 className="text-lg font-medium text-white mb-1">prod-web-01 취약점 진단 결과</h2>
          <p className="text-[11px] text-slate-500">진단일: 2026-05-15 · OS: CentOS 7.9 · IP: 192.168.1.100</p>
        </div>
        <button onClick={onBack} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs transition-colors">
          ← 뒤로
        </button>
      </div>

      {/* 탭 네비게이션 */}
      <div className="flex gap-1 bg-slate-800/50 p-1.5 rounded-xl w-fit mb-4">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === id ? "bg-slate-900 text-white" : "text-slate-400 hover:text-white"
            }`}>
            <Icon className="h-3 w-3" /> {label}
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
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-5 flex gap-4 items-center">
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
          <div className="font-medium text-base mb-1 text-white">
            보안 등급: <span className="text-red-400">위험 (D)</span>
          </div>
          <div className="text-xs text-slate-400 leading-relaxed mb-2.5">
            전체 20개 항목 중 16개에서 취약점 발견. 치명 3건에 대한 즉각적인 조치가 필요합니다.
          </div>
          <div className="flex gap-2">
            {[["치명", 3, "bg-red-900/30 text-red-400"], ["높음", 5, "bg-amber-900/30 text-amber-400"], ["보통", 8, "bg-blue-900/30 text-blue-400"], ["낮음", 4, "bg-green-900/30 text-green-400"]].map(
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

      <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-4">
        <div className="flex items-center gap-1.5 font-medium mb-2.5 text-sm text-white">
          <Shield className="w-3.5 h-3.5 text-cyan-400" /> AI 종합 분석 총평
        </div>
        <div className="text-sm text-slate-400 leading-relaxed">
          본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다.
          특히 SSH root 로그인 허용 및 패스워드 복잡성 미설정은 외부 공격자의 시스템 장악으로 이어질 수 있어
          최우선 조치가 필요합니다.
        </div>
      </div>

      <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-4">
        <div className="font-medium mb-2.5 text-sm text-white">즉시 조치 필요 — 치명 항목</div>
        {VULNS.filter((v) => v.severity === "CRITICAL").map((v) => (
          <div key={v.id} className="flex gap-2.5 py-2 border-t border-slate-800/50 items-start">
            <AlertCircle className="w-3.5 h-3.5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-medium text-white">{v.item}</div>
              <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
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
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-5">
      <div className="flex gap-1.5 mb-3 flex-wrap">
        {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              filter === s
                ? "border-cyan-700 bg-cyan-900/30 text-cyan-400"
                : "border-slate-700 text-slate-400 hover:bg-slate-700/50"
            }`}>
            {s === "ALL" ? `전체 (${VULNS.length})` : `${SEV[s as keyof typeof SEV]?.label} (${VULNS.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>

      {filtered.map((v) => {
        const s = SEV[v.severity];
        return (
          <div key={v.id} className="flex gap-2.5 py-2.5 border-t border-slate-800/50 items-start">
            <span className={`flex-shrink-0 px-1.5 py-0.5 rounded text-[9px] font-medium ${
              v.severity === "CRITICAL" ? "bg-red-900/30 text-red-400" :
              v.severity === "HIGH" ? "bg-amber-900/30 text-amber-400" :
              v.severity === "MEDIUM" ? "bg-blue-900/30 text-blue-400" :
              "bg-green-900/30 text-green-400"
            }`}>
              {s.label}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white mb-0.5">{v.item}</div>
              <div className="flex gap-1.5 text-xs text-slate-400 flex-wrap items-center">
                <span className="font-mono">{v.id}</span>
                <span>·</span>
                <span>{v.category}</span>
                <span>·</span>
                <span>ISMS-P {v.isms}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                  v.status === "조치완료" ? "bg-green-900/30 text-green-400" : "bg-red-900/30 text-red-400"
                }`}>
                  {v.status}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono mt-0.5">→ {v.fix}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function TabMatrix() {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-5">
        <div className="font-medium mb-2.5 text-sm text-white">카테고리별 취약점 분포</div>
        <div className="flex gap-2.5 mb-2 flex-wrap">
          {[["치명", "#E24B4A"], ["높음", "#EF9F27"], ["보통", "#378ADD"], ["낮음", "#639922"]].map(([l, c]) => (
            <span key={l} className="flex items-center gap-1 text-xs text-slate-400">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: c }} />
              {l}
            </span>
          ))}
        </div>
        <div className="w-full h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CAT_DATA} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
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

      <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-5 flex gap-4 items-center">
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
          <div className="font-medium mb-2.5 text-sm text-white">심각도별 분포 (총 20건)</div>
          {SEV_DATA.map((d) => (
            <div key={d.name} className="flex items-center gap-2 mb-1.5">
              <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: d.color }} />
              <span className="text-xs min-w-[32px] text-slate-300">{d.name}</span>
              <div className="flex-1 h-1.5 bg-slate-800 rounded-sm overflow-hidden">
                <div className="h-full rounded-sm" style={{ width: `${(d.value / 20) * 100}%`, background: d.color }} />
              </div>
              <span className="text-xs text-slate-400 min-w-[30px]">{d.value}건</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabISMS() {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/30 p-5">
      <div className="font-medium mb-1 text-sm text-white">ISMS-P 통제항목 준수 현황</div>
      <div className="text-xs text-slate-500 mb-4">진단 결과 자동 매핑 · 총 8개 통제항목</div>

      {ISMS_DATA.map((r) => {
        const rate = Math.round((r.pass / r.total) * 100);
        const barColor = rate === 100 ? "#639922" : rate >= 50 ? "#EF9F27" : "#E24B4A";

        return (
          <div key={r.control} className="flex items-center gap-2.5 py-2 border-t border-slate-800/50">
            <div className="min-w-[42px] font-mono text-xs font-medium text-cyan-400">
              {r.control}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-slate-300 mb-1">{r.title}</div>
              <div className="h-1 bg-slate-800 rounded-sm overflow-hidden">
                <div className="h-full rounded-sm" style={{ width: `${rate}%`, background: barColor }} />
              </div>
            </div>
            <div className="min-w-[64px] text-right text-sm">
              <span className="font-medium" style={{ color: barColor }}>{rate}%</span>
              <span className="text-slate-500 ml-1 text-xs">{r.pass}/{r.total}</span>
            </div>
          </div>
        );
      })}

      <div className="mt-3 px-3 py-2.5 bg-slate-800/50 rounded-md flex justify-between items-center">
        <span className="font-medium text-sm text-white">전체 ISMS-P 준수율</span>
        <div>
          <span className="font-medium text-lg text-amber-400">62%</span>
          <span className="text-xs text-slate-500 ml-1.5">9/26 통과</span>
        </div>
      </div>
    </div>
  );
}
