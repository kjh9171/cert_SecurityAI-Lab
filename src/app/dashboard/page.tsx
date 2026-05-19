'use client';

import { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Server, Activity, FileText, Download, Upload,
  CheckCircle, AlertCircle, AlertTriangle, Info, ChevronRight,
  Shield, Plus, Copy, BarChart2, List, Map as MapIcon,
  ClipboardList, ChevronDown, ChevronUp, Save, FileDown, Eye, Check,
  Users, Settings, LogOut, Search, Edit, TrendingUp,
  Crown, Lock, CreditCard, Star, Zap, UserPlus, UserCheck, UserX
} from "lucide-react";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from "recharts";
import { signOut, useSession } from "next-auth/react";
import { PLAN_FEATURES, PLAN_LABELS, hasFeature } from "@/lib/plan-features";
import type { PlanType } from "@/lib/plan-features";

// ─────────────────────────────────────────────
// 공통 상수
// ─────────────────────────────────────────────
const SEV = {
  CRITICAL: { label: "치명", color: "#E24B4A", light: "#FCEBEB", dark: "#A32D2D" },
  HIGH:     { label: "높음", color: "#EF9F27", light: "#FAEEDA", dark: "#854F0B" },
  MEDIUM:   { label: "보통", color: "#378ADD", light: "#E6F1FB", dark: "#185FA5" },
  LOW:      { label: "낮음", color: "#639922", light: "#EAF3DE", dark: "#3B6D11" },
};

const GAP_COLORS = {
  YES: "#10B981",
  PARTIAL: "#F59E0B",
  NO: "#EF4444",
  NA: "#9CA3AF"
};

const SCRIPTS = {
  linux:   { file: "certlab_linux_audit_v2.3.sh",   scp: (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`,            cmd: "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh",                                   items: 647, output: "certlab_audit_result.json" },
  windows: { file: "certlab_windows_audit_v2.1.ps1", scp: (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`,            cmd: "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1",               items: 421, output: "certlab_audit_result.json" },
  network: { file: "certlab_network_audit_v1.5.sh",  scp: (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`,                       cmd: "cd /tmp && bash certlab_network_audit_v1.5.sh",                                      items: 203, output: "certlab_audit_result.json" },
};

function scoreColor(score: number | null) {
  if (!score) return "#9ca3af";
  if (score < 60) return "#EF4444";
  if (score < 80) return "#F59E0B";
  return "#10B981";
}

function getSevColor(sev: string) {
  return SEV[sev as keyof typeof SEV]?.color || "#9CA3AF";
}

// ─────────────────────────────────────────────
// ISMS-P 통제항목 마스터 데이터
// ─────────────────────────────────────────────
const ISMS_CONTROLS = [
  {
    domain: "1. 관리체계 수립 및 운영",
    groups: [
      {
        group: "1.1. 관리체계 기반 마련",
        items: [
          { id: "1.1.1", title: "경영진의 참여",        detail: "최고경영자는 정보보호 및 개인정보보호 관리체계의 수립과 운영활동 전반에 경영진의 참여와 의사결정을 통하여 그 활동을 이행하고, 독려할 수 있도록 적극적으로 참여하여야 한다." },
          { id: "1.1.2", title: "최고책임자의 지정",    detail: "최고경영자는 정보보호 업무를 총괄하는 정보보호 최고책임자와 개인정보보호 업무를 총괄하는 개인정보보호 최고책임자를 예산·인력 등 자원을 할당할 수 있는 임원급으로 지정하여야 한다." },
          { id: "1.1.3", title: "조직 구성",            detail: "최고경영자는 정보보호와 개인정보보호의 효과적 구현을 위한 실무조직, 조직 전반에 걸친 정보보호와 개인정보보호 관련 의사소통 및 효율적 추진을 위한 협의체 등을 구성하고 운영하여야 한다." },
          { id: "1.1.4", title: "범위 설정",            detail: "조직의 핵심 서비스와 개인정보 처리 현황 등을 고려하여 관리체계 범위를 설정하고, 관련된 서비스를 비롯하여 개인정보 처리 업무와 조직, 자산, 물리적 위치 등을 문서화하여야 한다." },
          { id: "1.1.5", title: "정책 수립",            detail: "정보보호와 개인정보보호 정책 및 시행문서를 수립·정비하고, 이때 조직의 정보보호와 개인정보보호 활동 전반을 위한 방향과 목적을 제시하여야 한다." },
          { id: "1.1.6", title: "자원 할당",            detail: "최고경영자는 정보보호와 개인정보보호 분야별 전문성을 갖춘 인력을 확보하고, 관련 예산 확보 및 효과적 집행을 위하여 최소 필요한 자원을 할당하여야 한다." },
        ],
      },
      {
        group: "1.2. 위험 관리",
        items: [
          { id: "1.2.1", title: "정보자산 식별",   detail: "조직의 업무특성에 따라 정보자산 분류기준을 수립하여 관리체계 범위 내 모든 정보자산을 식별·분류하고, 중요도를 산정한 후 그 목록을 최신으로 관리하여야 한다." },
          { id: "1.2.2", title: "현황 및 흐름분석", detail: "관리체계 전 영역에 대한 정보서비스 및 개인정보 처리 현황을 분석하고 업무 절차와 흐름을 파악하여 문서화하여야 한다." },
          { id: "1.2.3", title: "위험 평가",        detail: "조직의 대내외 환경분석을 통해 유형별 위험분석을 수집하고 조직에 적합한 위험 평가 방법을 선정하여 관리체계 전 영역에 대한 위험을 주기적으로 평가하여야 한다." },
          { id: "1.2.4", title: "보호대책 선정",    detail: "위험 평가 결과에 따라 식별된 위험을 처리하기 위하여 조직에 적합한 보호대책을 선정하고, 보호대책의 우선순위와 일정·담당자 등을 포함한 이행계획을 수립하여야 한다." },
        ],
      },
      {
        group: "1.3. 관리체계 운영",
        items: [
          { id: "1.3.1", title: "보호대책 구현",    detail: "선정한 보호대책은 이행계획에 따라 효과적으로 구현하고, 경영진은 이행결과의 정확성과 효과성 여부를 확인하여야 한다." },
          { id: "1.3.2", title: "보호대책 공유",    detail: "보호대책의 실제 운영 또는 시행할 부서 및 담당자를 파악하여 관련 내용을 공유하고 교육하여야 한다." },
          { id: "1.3.3", title: "운영현황 관리",    detail: "조직이 수립한 관리체계에 따라 상시적 또는 정기적으로 수행하여야 하는 운영활동 및 수행 주기·담당자 등을 파악하여 일정별로 관리하여야 한다." },
        ],
      },
      {
        group: "1.4. 관리체계 점검 및 개선",
        items: [
          { id: "1.4.1", title: "법적 요구사항 준수 검토", detail: "조직이 준수하여야 할 정보보호 및 개인정보보호 관련 법적 요구사항을 주기적으로 파악하여 규정에 반영하고, 준수 여부를 지속적으로 검토하여야 한다." },
          { id: "1.4.2", title: "관리체계 점검",          detail: "관리체계가 내부 정책 및 법적 요구사항에 따라 효과적으로 운영되고 있는지 독립된 부서 또는 외부 전문가에 의한 정기적 점검을 수행하여야 한다." },
          { id: "1.4.3", title: "관리체계 개선",          detail: "법적 요구사항 준수도 및 관리체계 점검을 통해 식별된 관리체계상의 문제점에 대한 근본적인 원인을 분석하고 재발 방지 대책을 수립·이행하여야 한다." },
        ],
      },
    ],
  },
  {
    domain: "2. 보호대책 요구사항",
    groups: [
      {
        group: "2.1. 정책, 조직, 자산 관리",
        items: [
          { id: "2.1.1", title: "정책의 유지관리",   detail: "정보보호 및 개인정보보호 관련 정책과 시행문서는 법령 및 규제, 상위 조직 및 관련 기관 정책과의 연계성을 고려하여 주기적으로 검토하고 필요시 개정하여야 한다." },
          { id: "2.1.2", title: "조직의 유지관리",   detail: "조직의 각 구성원에게 정보보호 및 개인정보보호 관련 역할 및 책임을 할당하고, 그 활동을 평가할 수 있는 체계를 마련하여야 한다." },
          { id: "2.1.3", title: "정보자산 관리",     detail: "정보자산의 용도와 중요도에 따른 취급 절차 및 보호대책을 수립·이행하고, 자산별 책임소재를 명확히 정의하여야 한다." },
        ],
      },
      {
        group: "2.2. 인적 보안",
        items: [
          { id: "2.2.1", title: "주요 직무자 지정 및 관리", detail: "개인정보 및 중요정보의 취급이나 주요 시스템 접근 등 주요 직무의 기준과 관련 직무자를 지정하여 최소한의 접근 권한만을 부여하고 별도로 관리하여야 한다." },
          { id: "2.2.2", title: "직무 분리",                 detail: "권한 오남용 등으로 인한 잠재적인 피해 예방을 위하여 직무 분리 기준을 수립하고 적용하여야 한다." },
          { id: "2.2.3", title: "보안 서약",                 detail: "정보자산을 취급하거나 접근권한이 부여된 임직원·임시직원·외부자 등이 내부 보안정책 준수 및 적절한 정보자산 보호를 위한 서약을 이행하여야 한다." },
          { id: "2.2.4", title: "인식제고 및 교육훈련",     detail: "임직원 및 외부자가 조직의 관리체계 정책을 이해하고 준수할 수 있도록 연간 인식 제고 및 교육훈련 계획을 수립하고 교육을 실시하여야 한다." },
          { id: "2.2.5", title: "퇴직 및 직무변경 관리",   detail: "퇴직 및 직무변경 시 이사·정보보호·개인정보보호·IT 등 관련 부서별 이해관계자가 참여하는 절차를 수립하여 접근권한 회수, 계정 삭제, 보안 서약서 징구 등을 이행하여야 한다." },
        ],
      },
      {
        group: "2.3. 외부자 보안",
        items: [
          { id: "2.3.1", title: "외부자 현황 관리",          detail: "업무의 일부 또는 전부를 외부에 위탁하거나 외부 시설 및 서비스를 이용하는 경우 그 현황을 파악하고 위탁 업무의 성격에 따른 보안 위험을 평가하여야 한다." },
          { id: "2.3.2", title: "외부자 계약 시 보안",       detail: "외부 서비스를 이용하거나 외부자에게 업무를 위탁하는 경우 정보보호 및 개인정보보호 요구사항을 계약서에 반영하고 이행 여부를 확인하여야 한다." },
          { id: "2.3.3", title: "외부자 보안 이행 관리",     detail: "외부자가 계약서에서 요구한 보안 요구사항에 따라 업무를 수행하는지 여부를 주기적으로 점검하고 미흡한 사항은 개선을 요구하여야 한다." },
          { id: "2.3.4", title: "외부자 계약 변경 및 만료", detail: "외부자 업무 범위의 변경, 계약 만료 및 그에 따른 담당자 변경 시 정보 유출 또는 침해 사고를 예방할 수 있도록 관련 자산 및 계정 정보 등을 회수·삭제하여야 한다." },
        ],
      },
      {
        group: "2.4. 물리 보안",
        items: [
          { id: "2.4.1", title: "보호구역 지정",             detail: "물리적 보호가 필요한 전산실, 통신실, 보안구역 등을 보호구역으로 지정하고 중요도와 특성을 고려하여 보호구역의 범위와 보안 수준을 설정하여야 한다." },
          { id: "2.4.2", title: "출입통제",                   detail: "보호구역은 인가된 사람만이 출입할 수 있도록 출입통제 절차를 수립하고 출입 이력을 주기적으로 검토하여야 한다." },
          { id: "2.4.3", title: "정보시스템 보호",             detail: "정보시스템은 환경적 위협과 유해요소, 비인가 접근 등으로부터 보호하기 위하여 물리적 보호대책을 마련하여야 한다." },
        ],
      },
    ],
  },
];

// ─────────────────────────────────────────────
// 타입 정의
// ─────────────────────────────────────────────
interface Asset {
  id: string;
  name: string;
  type: "linux" | "windows" | "network";
  os: string;
  ip: string;
  lastScan: string | null;
  score: number | null;
  status: "done" | "pending";
  critical: number;
  high: number;
  medium: number;
  low: number;
}

interface Vuln {
  id: string;
  category: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  item: string;
  isms: string;
  status: "미조치" | "조치완료";
  fix: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "USER" | "SUPER_ADMIN";
  plan: string;
  assets: number;
  lastLogin: string | null;
  status: string;
}

interface AdminDiagnosis {
  id: string;
  user: string;
  asset: string;
  type: string;
  date: string;
  score: number | null;
  critical: number;
  status: string;
}

interface OpStateItem {
  status: string;
  opDetail: string;
  relDoc: string;
  evidence: string;
  gapStatus: string;
  gapFinding: string;
  gapAction: string;
}

function buildInitialOpState(): Record<string, OpStateItem> {
  const state: Record<string, OpStateItem> = {};
  ISMS_CONTROLS.forEach((domain) => {
    domain.groups.forEach((group) => {
      group.items.forEach((item) => {
        state[item.id] = {
          status: "",
          opDetail: "",
          relDoc: "",
          evidence: "",
          gapStatus: "NO",
          gapFinding: "",
          gapAction: ""
        };
      });
    });
  });
  return state;
}

// ─────────────────────────────────────────────
// 메인 앱
// ─────────────────────────────────────────────
export default function App() {
  const { data: session } = useSession();
  const [page, setPage] = useState("dashboard");
  const [isAdmin, setIsAdmin] = useState(false);
  const [diagStep, setDiagStep] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [vulns, setVulns] = useState<Vuln[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminDiagnoses, setAdminDiagnoses] = useState<AdminDiagnosis[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [opState, setOpState] = useState<Record<string, OpStateItem>>(() => buildInitialOpState());

  const userRole = (session?.user as any)?.role || 'USER';
  const userPlan = ((session?.user as any)?.plan || 'FREE') as PlanType;

  const updateOp = (id: string, field: keyof OpStateItem, value: string) => {
    setOpState((prev) => {
      const updated = { ...prev, [id]: { ...prev[id], [field]: value } };
      if (field === "status") {
        let matchingGapStatus = "NO";
        if (value === "Y") matchingGapStatus = "YES";
        if (value === "NA") matchingGapStatus = "NA";
        updated[id].gapStatus = matchingGapStatus;
      }
      return updated;
    });
  };

  useEffect(() => {
    if (!session?.user) return;
    const fetchData = async () => {
      try {
        if (isAdmin) {
          const [usersRes, statsRes] = await Promise.all([
            fetch('/api/admin/users'),
            fetch('/api/admin/stats'),
          ]);
          if (usersRes.ok) {
            const users = await usersRes.json();
            setAdminUsers(users.map((u: any) => ({
              id: u.id,
              name: u.name || u.email,
              email: u.email,
              role: u.role,
              plan: u.planType,
              assets: 0,
              lastLogin: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString().split('T')[0] : null,
              status: u.isActive ? 'active' : 'suspended',
            })));
          }
          if (statsRes.ok) {
            const s = await statsRes.json();
            setStats(s);
          }
        } else {
          const assetsRes = await fetch('/api/assets');
          if (assetsRes.ok) {
            const data = await assetsRes.json();
            setAssets(data.assets || []);
          }
        }
      } catch (e) {
        console.error('데이터 로딩 실패:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [session, isAdmin]);

  useEffect(() => {
    if (!analyzing) return;
    const timer = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) { clearInterval(timer); setAnalyzing(false); setDiagStep(4); return 100; }
        return p + 4;
      });
    }, 80);
    return () => clearInterval(timer);
  }, [analyzing]);

  const startDiagnosis = (asset: Asset) => {
    setSelectedAsset(asset); setDiagStep(1); setPage("diagnosis"); setProgress(0);
  };
  const handleUpload = () => { setDiagStep(3); setProgress(0); setAnalyzing(true); };

  return (
    <div className="flex min-h-screen bg-gray-50 text-gray-800 antialiased font-sans">
      <Sidebar page={page} setPage={(p) => { setPage(p); if (p === "diagnosis") setDiagStep(0); }}
        isAdmin={isAdmin} setIsAdmin={setIsAdmin} userRole={userRole} userPlan={userPlan}
        userName={session?.user?.name || "사용자"} onLogout={() => signOut({ callbackUrl: '/' })} />
      <main className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
        {isAdmin ? (
          <>
            {page === "admin-dashboard" && <AdminDashboardPage stats={stats} diagnoses={adminDiagnoses} />}
            {page === "admin-users" && <AdminUsersPage users={adminUsers} />}
            {page === "admin-diagnoses" && <AdminDiagnosesPage diagnoses={adminDiagnoses} />}
            {page === "admin-settings" && <AdminSettingsPage />}
          </>
        ) : (
          <>
            {page === "dashboard" && <DashboardPage assets={assets} startDiagnosis={startDiagnosis} setPage={setPage} userPlan={userPlan} loading={loading} />}
            {page === "assets" && <AssetsPage assets={assets} startDiagnosis={startDiagnosis} userPlan={userPlan} loading={loading} />}
            {page === "diagnosis" && (
              <DiagnosisPage step={diagStep} setStep={setDiagStep} asset={selectedAsset}
                setAsset={setSelectedAsset} onUpload={handleUpload} analyzing={analyzing}
                progress={progress} setPage={setPage} userPlan={userPlan} assets={assets} />
            )}
            {page === "operations" && <OperationsPage opState={opState} updateOp={updateOp} />}
            {page === "gapAnalysis" && <GapAnalysisPage opState={opState} updateOp={updateOp} />}
            {page === "report" && <ReportPage vulns={vulns} assets={assets} userPlan={userPlan} />}
            {page === "billing" && <BillingPage userPlan={userPlan} />}
          </>
        )}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────
// 사이드바
// ─────────────────────────────────────────────
function Sidebar({ page, setPage, isAdmin, setIsAdmin, userRole, userPlan, userName, onLogout }: {
  page: string; setPage: (p: string) => void; isAdmin: boolean; setIsAdmin: (v: boolean) => void;
  userRole: string; userPlan: string; userName: string; onLogout: () => void;
}) {
  const USER_NAV = [
    { id: "dashboard", Icon: LayoutDashboard, label: "대시보드" },
    { id: "assets", Icon: Server, label: "자산 관리" },
    { id: "diagnosis", Icon: Activity, label: "서버 진단" },
    { id: "operations", Icon: ClipboardList, label: "운영명세서" },
    { id: "gapAnalysis", Icon: BarChart2, label: "Gap 분석" },
    { id: "report", Icon: FileText, label: "보고서" },
    { id: "billing", Icon: CreditCard, label: "요금제" },
  ];
  const ADMIN_NAV = [
    { id: "admin-dashboard", Icon: LayoutDashboard, label: "관리 대시보드" },
    { id: "admin-users", Icon: Users, label: "사용자 관리" },
    { id: "admin-diagnoses", Icon: Activity, label: "진단 현황" },
    { id: "admin-settings", Icon: Settings, label: "시스템 설정" },
  ];
  const NAV = isAdmin ? ADMIN_NAV : USER_NAV;

  const planColor = userPlan === "PREMIUM" ? "text-amber-500" : userPlan === "STANDARD" ? "text-blue-500" : "text-gray-400";
  const planBg = userPlan === "PREMIUM" ? "bg-amber-50" : userPlan === "STANDARD" ? "bg-blue-50" : "bg-gray-100";

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col border-r border-slate-800 shrink-0">
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="p-2 bg-blue-600 rounded-lg text-white">
          <Shield size={20} />
        </div>
        <div>
          <div className="font-bold text-white text-sm tracking-wider">CERT SecuAudit</div>
          <div className="text-xs text-slate-400">Security Lab v2.0</div>
        </div>
      </div>
      
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV.map(({ id, Icon, label }) => {
          const active = page === id;
          return (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                active 
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" 
                  : "hover:bg-slate-800 hover:text-slate-100"
              }`}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === "gapAnalysis" && (
                <span className="ml-auto text-[10px] bg-red-500 text-white font-semibold px-1.5 py-0.5 rounded-full animate-pulse">
                  NEW
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 bg-slate-950/40 text-xs text-slate-400 space-y-1">
        {!isAdmin && (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') && (
          <button onClick={() => setIsAdmin(true)}
            className="flex items-center gap-2 w-full px-2 py-1.5 rounded hover:bg-slate-800 transition text-amber-400 font-semibold">
            <Shield size={14} />관리자 모드
          </button>
        )}
        {isAdmin && (
          <button onClick={() => setIsAdmin(false)}
            className="flex items-center gap-2 w-full px-2 py-1.5 rounded hover:bg-slate-800 transition text-slate-300">
            <Shield size={14} />사용자 화면
          </button>
        )}
        <div className="flex items-center gap-2 px-2">
          <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center">
            <span className="text-xs text-white font-semibold">{userName.charAt(0)}</span>
          </div>
          <span className="text-sm font-medium text-white">{userName}</span>
        </div>
        <div className="flex justify-between items-center px-2">
          <span className="text-[10px]">플랜등급:</span>
          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${planBg} ${planColor}`}>
            {userPlan === "PREMIUM" && <Crown size={10} className="inline mr-1" />}
            {PLAN_LABELS[userPlan as PlanType] || userPlan}
          </span>
        </div>
      </div>

      <button onClick={onLogout}
        className="flex items-center gap-3 px-4 py-3 border-t border-slate-800 text-sm text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition">
        <LogOut size={16} /> 로그아웃
      </button>
    </aside>
  );
}

// ─────────────────────────────────────────────
// 대시보드 페이지
// ─────────────────────────────────────────────
function DashboardPage({ assets, startDiagnosis, setPage, userPlan, loading }: { assets: Asset[]; startDiagnosis: (a: Asset) => void; setPage: (p: string) => void; userPlan: PlanType; loading: boolean }) {
  const totalCritical = assets.reduce((sum, a) => sum + a.critical, 0);
  const totalHigh = assets.reduce((sum, a) => sum + a.high, 0);
  const doneCount = assets.filter(a => a.status === "done").length;
  const scoredAssets = assets.filter(a => a.score !== null);
  const avgScore = scoredAssets.length > 0 ? Math.round(scoredAssets.reduce((sum, a) => sum + (a.score || 0), 0) / scoredAssets.length) : 0;

  const kpis = [
    { label: "등록 인프라 자산", value: assets.length.toString(), sub: `서버 ${assets.length}대`, color: "text-slate-900" },
    { label: "진단 완료", value: doneCount.toString(), sub: `전체 ${assets.length}개 중`, color: "text-emerald-600" },
    { label: "잔여 조치 취약점", value: (totalCritical + totalHigh).toString(), sub: `치명 ${totalCritical}건 포함`, color: "text-red-500" },
    { label: "평균 보안점수", value: scoredAssets.length > 0 ? `${avgScore}점` : "—", sub: scoredAssets.length > 0 ? "진단 대상 기준" : "진단 대기 중", color: "text-amber-500" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">대시보드</h1>
          <p className="text-sm text-gray-500">인프라 취약점 진단 및 보안 현황 요약</p>
        </div>
        <span className="text-xs text-gray-400 font-mono">데이터 기준일: {new Date().toISOString().split('T')[0]}</span>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-sm text-gray-500">로딩 중...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((k, idx) => (
              <div key={idx} className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-sm flex flex-col justify-between">
                <span className="text-xs font-semibold text-gray-400 tracking-wider uppercase">{k.label}</span>
                <div className="my-2">
                  <span className={`text-3xl font-extrabold ${k.color}`}>{k.value}</span>
                </div>
                <span className="text-xs text-gray-400 font-medium">{k.sub}</span>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-bold text-gray-900">인프라 시스템 진단 및 상태 점검</h2>
              <button onClick={() => setPage("assets")} className="text-xs text-blue-600 font-semibold hover:underline">자산 전체 관리 ➔</button>
            </div>
            {assets.length === 0 ? (
              <div className="text-center py-10">
                <Server size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="text-sm text-gray-500">등록된 자산이 없습니다.</p>
                <p className="text-xs text-gray-400 mt-1">자산을 추가하고 진단을 시작하세요.</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {assets.map((a) => (
                  <div key={a.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-slate-100 rounded-lg text-slate-600 mt-1">
                        <Server size={18} />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-gray-900">{a.name}</span>
                          <span className="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-semibold uppercase">{a.type}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">{a.os} • IP: {a.ip}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 self-end sm:self-auto">
                      {a.status === "done" ? (
                        <>
                          <div className="text-right">
                            <div className="text-sm font-bold" style={{ color: scoreColor(a.score) }}>{a.score}점</div>
                            <div className="text-[10px] text-gray-400">보안 등급</div>
                          </div>
                          <SevBadges a={a} />
                          <button 
                            onClick={() => startDiagnosis(a)} 
                            className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-semibold text-gray-600 bg-white hover:bg-gray-50 hover:text-gray-900 transition"
                          >
                            재진단
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-amber-500 bg-amber-50 px-2 py-1 rounded border border-amber-200 font-medium">진단 이력 없음</span>
                          <button 
                            onClick={() => startDiagnosis(a)} 
                            className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-semibold hover:bg-blue-700 shadow shadow-blue-600/10 transition"
                          >
                            진단 가동
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <QuickCard 
              Icon={Activity} 
              title="서버 진단 시작" 
              desc="스크립트 다운로드 → 업로드 → AI 분석" 
              onClick={() => setPage("diagnosis")} 
            />
            <QuickCard 
              Icon={ClipboardList} 
              title="ISMS-P 대비 Gap 관리 시스템" 
              desc="각 통제 영역별 요구사항 이행상태를 수립하여 보안 공백을 실시간 제어합니다." 
              onClick={() => setPage("gapAnalysis")} 
            />
          </div>
        </>
      )}
    </div>
  );
}

function QuickCard({ Icon, title, desc, onClick }: { Icon: any; title: string; desc: string; onClick: () => void }) {
  return (
    <div 
      onClick={onClick}
      className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-5 hover:border-blue-400 hover:shadow-md transition duration-200 cursor-pointer flex gap-4 items-start"
    >
      <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
        <Icon size={22} />
      </div>
      <div>
        <h3 className="text-sm font-bold text-gray-900 mb-1">{title}</h3>
        <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
      </div>
    </div>
  );
}

function SevBadges({ a }: { a: { critical: number; high: number; medium: number } }) {
  return (
    <div className="flex gap-1 shrink-0">
      {a.critical > 0 && <span className="text-[9px] font-bold bg-red-50 text-red-600 border border-red-100 px-1.5 py-0.5 rounded">C:{a.critical}</span>}
      {a.high > 0 && <span className="text-[9px] font-bold bg-amber-50 text-amber-600 border border-amber-100 px-1.5 py-0.5 rounded">H:{a.high}</span>}
      {a.medium > 0 && <span className="text-[9px] font-bold bg-blue-50 text-blue-600 border border-blue-100 px-1.5 py-0.5 rounded">M:{a.medium}</span>}
    </div>
  );
}

// ─────────────────────────────────────────────
// 자산 관리 페이지
// ─────────────────────────────────────────────
function AssetsPage({ assets, startDiagnosis, userPlan, loading }: { assets: Asset[]; startDiagnosis: (a: Asset) => void; userPlan: PlanType; loading: boolean }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">인프라 자산 관리</h1>
          <p className="text-sm text-gray-500">진단 스크립트 실행 및 통제 시스템 장치 명세 관리</p>
        </div>
        <button 
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow shadow-blue-600/10 transition"
        >
          <Plus size={14} /> 자산 등록
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-sm text-gray-500">로딩 중...</span>
        </div>
      ) : assets.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-16 text-center">
          <Server size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-base font-semibold text-gray-700">등록된 자산이 없습니다.</p>
          <p className="text-sm text-gray-400 mt-1">서버 진단을 시작하려면 자산을 등록하세요.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {assets.map((a) => <AssetCard key={a.id} asset={a} onStart={startDiagnosis} />)}
        </div>
      )}
    </div>
  );
}

function AssetCard({ asset, onStart }: { asset: Asset; onStart: (a: Asset) => void }) {
  const [scriptOpen, setScriptOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const script = SCRIPTS[asset.type];

  const typeConfig = {
    linux: { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200", label: "Linux" },
    windows: { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200", label: "Windows" },
    network: { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200", label: "Network" }
  }[asset.type];

  const handleCopy = (cmdText: string, id: string) => {
    navigator.clipboard.writeText(cmdText);
    setCopied(id);
    setTimeout(() => setCopied(""), 2000);
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden transition-all duration-200">
      <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-xl border ${typeConfig.bg} ${typeConfig.text} ${typeConfig.border}`}>
            <Server size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-gray-900 text-sm">{asset.name}</h3>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase border ${typeConfig.bg} ${typeConfig.text} ${typeConfig.border}`}>
                {typeConfig.label}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">{asset.os} • {asset.ip}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-auto">
          {asset.status === "done" && (
            <span className="text-xs font-bold mr-2" style={{ color: scoreColor(asset.score) }}>
              {asset.score}점
            </span>
          )}
          <button 
            onClick={() => setScriptOpen(!scriptOpen)}
            className={`flex items-center gap-1 px-3 py-1.5 border rounded-lg text-xs font-semibold transition ${
              scriptOpen 
                ? "bg-blue-50 text-blue-600 border-blue-200" 
                : "bg-white text-gray-600 border-gray-300 hover:text-gray-900 hover:bg-gray-50"
            }`}
          >
            <Download size={13} />
            <span>스크립트 실행 가이드</span>
          </button>
          <button 
            onClick={() => onStart(asset)}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold transition shadow-sm"
          >
            {asset.status === "pending" ? "진단 시작" : "재진단"}
          </button>
        </div>
      </div>

      {scriptOpen && (
        <div className="bg-gray-50 border-t border-gray-100 p-5 space-y-4 text-xs">
          <h4 className="font-bold text-gray-900 flex items-center gap-1.5">
            <Info size={14} className="text-blue-500" />
            <span>수동 점검 스크립트 구동 시퀀스</span>
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5 shadow-xs">
              <span className="text-[10px] text-blue-600 font-bold uppercase">Step 1. 스크립트 확보</span>
              <p className="text-gray-500 font-medium">점검 가이드 전용 파일을 로컬로 로드합니다.</p>
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded p-1.5 font-mono text-[10px]">
                <span>{script.file}</span>
                <Download size={12} className="text-gray-400 hover:text-gray-700 cursor-pointer" />
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5 shadow-xs">
              <span className="text-[10px] text-emerald-600 font-bold uppercase">Step 2. 대상 서버 전송</span>
              <p className="text-gray-500 font-medium">SCP 프로토콜을 이용해 시스템 임시 디렉토리로 배치합니다.</p>
              <div className="flex items-center justify-between bg-slate-900 text-emerald-400 rounded p-1.5 font-mono text-[10px] relative">
                <span className="truncate pr-4">{script.scp(asset.ip)}</span>
                <button 
                  onClick={() => handleCopy(script.scp(asset.ip), "scp")}
                  className="text-slate-400 hover:text-white absolute right-1.5"
                >
                  {copied === "scp" ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-3 space-y-1.5 shadow-xs">
              <span className="text-[10px] text-indigo-600 font-bold uppercase">Step 3. 로컬 쉘 가동</span>
              <p className="text-gray-500 font-medium">관리자 권한으로 자가 진단 바이너리를 구동합니다.</p>
              <div className="flex items-center justify-between bg-slate-900 text-indigo-300 rounded p-1.5 font-mono text-[10px] relative">
                <span className="truncate pr-4">{script.cmd}</span>
                <button 
                  onClick={() => handleCopy(script.cmd, "cmd")}
                  className="text-slate-400 hover:text-white absolute right-1.5"
                >
                  {copied === "cmd" ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-blue-50/60 border border-blue-100 rounded-lg p-3 text-blue-800">
            <CheckCircle size={14} className="text-blue-500 shrink-0" />
            <p className="text-[11px] leading-relaxed">
              스크립트 점검 완료 후 생성되는 <strong>{script.output}</strong> 파일을 <strong>서버 진단 결과 업로드</strong>에 반영하십시오.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 서버 진단 위저드
// ─────────────────────────────────────────────
function DiagnosisPage({ step, setStep, asset, setAsset, onUpload, analyzing, progress, setPage, userPlan, assets }: {
  step: number; setStep: (s: number) => void; asset: Asset | null;
  setAsset: (a: Asset | null) => void; onUpload: () => void;
  analyzing: boolean; progress: number; setPage: (p: string) => void; userPlan: PlanType; assets: Asset[];
}) {
  const STEPS = ["대상 자산 선택", "실행 시퀀스 검증", "데이터 아카이브 업로드", "AI 통제 매핑 분석", "조치 리포트 도출"];
  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">서버 기술적 취약점 진단</h1>
        <p className="text-sm text-gray-500">KISA 표준 이행 분석 인프라 점검 프레임워크</p>
      </div>

      <div className="flex items-center justify-between gap-2 bg-white border border-gray-200 rounded-xl p-4 shadow-xs">
        {STEPS.map((s, idx) => {
          const isDone = idx < step;
          const isActive = idx === step;
          return (
            <div key={idx} className="flex-1 flex items-center gap-2">
              <div className="flex flex-col items-center sm:flex-row gap-1.5">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                  isDone 
                    ? "bg-emerald-500 text-white" 
                    : isActive 
                      ? "bg-blue-600 text-white ring-4 ring-blue-100" 
                      : "bg-gray-100 text-gray-400"
                }`}>
                  {isDone ? <Check size={12} /> : idx + 1}
                </div>
                <span className={`text-[10px] font-bold ${isActive ? "text-blue-600" : isDone ? "text-emerald-600" : "text-gray-400"} hidden lg:inline`}>
                  {s}
                </span>
              </div>
              {idx < STEPS.length - 1 && <div className={`flex-1 h-0.5 ${idx < step ? "bg-emerald-400" : "bg-gray-100"}`} />}
            </div>
          );
        })}
      </div>

      {step === 0 && <DiagStep0 onSelect={(a) => { setAsset(a); setStep(1); }} assets={assets} />}
      {step === 1 && asset && <DiagStep1 asset={asset} onNext={() => setStep(2)} />}
      {step === 2 && asset && <DiagStep2 asset={asset} onUpload={onUpload} />}
      {step === 3 && <DiagStep3 progress={progress} />}
      {step === 4 && <DiagStep4 asset={asset} setPage={setPage} userPlan={userPlan} />}
    </div>
  );
}

function DiagStep0({ onSelect, assets }: { onSelect: (a: Asset) => void; assets: Asset[] }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900">점검 대상 자산 지정</h3>
        <p className="text-xs text-gray-500">진단을 시뮬레이션할 타겟 노드를 선택하세요.</p>
      </div>
      {assets.length === 0 ? (
        <div className="text-center py-8 text-gray-400 text-sm">등록된 자산이 없습니다.</div>
      ) : (
        <div className="grid grid-cols-1 gap-2">
          {assets.map((a) => (
            <button 
              key={a.id} 
              onClick={() => onSelect(a)}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-xl hover:border-blue-500 hover:bg-slate-50/50 transition text-left w-full"
            >
              <div className="flex items-center gap-3">
                <Server size={18} className="text-gray-400" />
                <div>
                  <span className="text-sm font-bold text-gray-900">{a.name}</span>
                  <p className="text-[10px] text-gray-500">{a.os} • IP: {a.ip}</p>
                </div>
              </div>
              <ChevronRight size={16} className="text-gray-400" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DiagStep1({ asset, onNext }: { asset: Asset; onNext: () => void }) {
  const script = SCRIPTS[asset.type];
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900">스크립트 기동 명세 검증</h3>
        <p className="text-xs text-gray-500">자산 <strong>{asset.name}</strong> 기준 적합 파일 및 점검 실행 단계를 파악하십시오.</p>
      </div>

      <div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-gray-500">지정 파일:</span>
          <span className="font-mono font-bold text-slate-800">{script.file}</span>
        </div>
        <div className="flex justify-between items-center text-xs">
          <span className="font-semibold text-gray-500">점검 대상 항목군:</span>
          <span className="bg-blue-50 text-blue-600 px-2 py-0.5 rounded font-bold">{script.items}개 세부 기준 항목</span>
        </div>
      </div>

      <button 
        onClick={onNext}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center justify-center gap-1"
      >
        <span>실행 및 JSON 아카이브 전송 완료</span>
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

function DiagStep2({ asset, onUpload }: { asset: Asset; onUpload: () => void }) {
  const script = SCRIPTS[asset.type];
  const [dummyFileLoaded, setDummyFileLoaded] = useState(false);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-4">
      <div>
        <h3 className="text-base font-bold text-gray-900">진단 바이너리 전송</h3>
        <p className="text-xs text-gray-500">결과 파일 인프라 덤프 <strong>{script.output}</strong>을 마운트합니다.</p>
      </div>

      <div 
        onClick={() => setDummyFileLoaded(true)}
        className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition ${
          dummyFileLoaded 
            ? "bg-emerald-50/50 border-emerald-400 text-emerald-800" 
            : "border-gray-300 hover:border-blue-400 hover:bg-slate-50/40 text-gray-500"
        }`}
      >
        <Upload size={32} className="mx-auto text-gray-400 mb-2" />
        <span className="text-xs font-bold block mb-1">
          {dummyFileLoaded ? `${script.output} 마운트 완료` : "점검 JSON 결과 드래그앤드롭"}
        </span>
        <span className="text-[10px] text-gray-400 block">
          {dummyFileLoaded ? "가상 파일 로드 성공. AI 분석 버튼을 활성화하십시오." : "또는 영역을 클릭하여 시뮬레이션 자동 마운트"}
        </span>
      </div>

      <button 
        onClick={onUpload}
        disabled={!dummyFileLoaded}
        className={`w-full py-2.5 text-xs font-bold rounded-lg shadow transition ${
          dummyFileLoaded 
            ? "bg-blue-600 hover:bg-blue-700 text-white" 
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
        }`}
      >
        AI 통제 및 취약성 매핑 시작
      </button>
    </div>
  );
}

function DiagStep3({ progress }: { progress: number }) {
  const message = useMemo(() => {
    if (progress < 25) return "점검 아카이브 파싱 및 정합성 검증 중...";
    if (progress < 50) return "KISA 기술적 가이드라인 제어 통제점 대조 중...";
    if (progress < 75) return "도출 약점 기반 취약항목 자동 등급화 분류 중...";
    return "종합 진단 보고서 데이터 파이프라인 마운팅 중...";
  }, [progress]);

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-10 text-center shadow-sm space-y-4 max-w-md mx-auto">
      <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto animate-spin">
        <Activity size={24} />
      </div>
      <div>
        <h3 className="text-sm font-bold text-gray-900">{message}</h3>
        <p className="text-xs text-gray-400 mt-1">시스템 스캔 통제 시뮬레이션 진행도</p>
      </div>

      <div className="space-y-1">
        <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
          <div className="bg-blue-600 h-1.5 rounded-full transition-all duration-75" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-[10px] font-mono text-gray-400 text-right">{progress}%</div>
      </div>
    </div>
  );
}

function DiagStep4({ asset, setPage, userPlan }: { asset: Asset | null; setPage: (p: string) => void; userPlan: PlanType }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-8 text-center shadow-sm max-w-md mx-auto space-y-5">
      <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto">
        <CheckCircle size={28} />
      </div>
      <div>
        <h3 className="text-base font-bold text-gray-900">AI 취약점 점검 및 통제 매핑 성공</h3>
        <p className="text-xs text-gray-500 mt-1">
          대상 자산 <strong>{asset?.name}</strong>에 대한 분석 리포트 가공이 완료되었습니다.
        </p>
      </div>

      <div className="bg-slate-50 border border-gray-200 rounded-xl p-4 grid grid-cols-4 gap-2">
        <div className="text-center">
          <div className="text-sm font-bold text-red-500">1건</div>
          <span className="text-[9px] text-gray-400">치명(Crit)</span>
        </div>
        <div className="text-center">
          <div className="text-sm font-bold text-amber-500">4건</div>
          <span className="text-[9px] text-gray-400">높음(High)</span>
        </div>
        <div className="text-center">
          <div className="text-sm font-bold text-blue-500">9건</div>
          <span className="text-[9px] text-gray-400">보통(Med)</span>
        </div>
        <div className="text-center">
          <div className="text-sm font-bold text-emerald-600">6건</div>
          <span className="text-[9px] text-gray-400">낮음(Low)</span>
        </div>
      </div>

      <button 
        onClick={() => setPage("report")}
        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-md transition flex items-center justify-center gap-1.5"
      >
        <FileText size={14} />
        <span>상세 보고서 보기</span>
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────
// 운영명세서 작성 페이지
// ─────────────────────────────────────────────
function OperationsPage({ opState, updateOp }: { opState: Record<string, OpStateItem>; updateOp: (id: string, field: keyof OpStateItem, value: string) => void }) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [savedId, setSavedId] = useState("");

  const toggleDomain = (domain: string) => setCollapsed((p) => ({ ...p, [domain]: !p[domain] }));
  const toggleItem = (id: string) => setExpanded((p) => ({ ...p, [id]: !p[id] }));
  const markSaved = (id: string) => { setSavedId(id); setTimeout(() => setSavedId(""), 1500); };

  const allItems = ISMS_CONTROLS.flatMap((d) => d.groups.flatMap((g) => g.items));
  const total = allItems.length;
  const countY = allItems.filter((i) => opState[i.id]?.status === "Y").length;
  const countN = allItems.filter((i) => opState[i.id]?.status === "N").length;
  const countNA = allItems.filter((i) => opState[i.id]?.status === "NA").length;
  const countEmpty = allItems.filter((i) => !opState[i.id]?.status).length;
  const done = allItems.filter((i) => opState[i.id]?.status && opState[i.id]?.opDetail).length;
  const rate = total > 0 ? Math.round((done / total) * 100) : 0;

  const visibleIds = useMemo(() => {
    return new Set(
      statusFilter === "ALL" ? allItems.map((i) => i.id)
      : statusFilter === "Y" ? allItems.filter((i) => opState[i.id]?.status === "Y").map((i) => i.id)
      : statusFilter === "N" ? allItems.filter((i) => opState[i.id]?.status === "N").map((i) => i.id)
      : statusFilter === "NA" ? allItems.filter((i) => opState[i.id]?.status === "NA").map((i) => i.id)
      : allItems.filter((i) => !opState[i.id]?.status).map((i) => i.id)
    );
  }, [statusFilter, opState, allItems]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 운영명세서</h1>
          <p className="text-sm text-gray-500">인증 준수용 세부 통제활동 기재 명세서 작성 대장</p>
        </div>
        <button className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-600 bg-white hover:bg-gray-50 transition shadow-sm">
          <FileDown size={14} />
          <span>Excel 내보내기</span>
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: "전체 통제항목", value: total, color: "text-slate-900", bg: "bg-white" },
          { label: "이행 (Y)", value: countY, color: "text-emerald-600", bg: "bg-emerald-50/40" },
          { label: "미이행 (N)", value: countN, color: "text-red-500", bg: "bg-red-50/40" },
          { label: "해당없음 (N/A)", value: countNA, color: "text-gray-600", bg: "bg-slate-50" },
          { label: "기재 완성률", value: `${rate}%`, color: "text-blue-600", bg: "bg-blue-50/20" }
        ].map((k, idx) => (
          <div key={idx} className={`rounded-xl p-4 border border-gray-200/80 shadow-xs ${k.bg}`}>
            <span className="text-[10px] font-bold text-gray-400 tracking-wider block uppercase">{k.label}</span>
            <span className={`text-xl font-extrabold block mt-1 ${k.color}`}>{k.value}</span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap text-xs bg-white border border-gray-200 rounded-xl p-3 shadow-xs">
        <span className="font-semibold text-gray-400">필터선택:</span>
        {[
          { id: "ALL",   label: `전체 (${total})` },
          { id: "Y",     label: `이행 (${countY})` },
          { id: "N",     label: `미이행 (${countN})` },
          { id: "NA",    label: `N/A (${countNA})` },
          { id: "EMPTY", label: `미기재 (${countEmpty})` },
        ].map((btn) => (
          <button
            key={btn.id}
            onClick={() => setStatusFilter(btn.id)}
            className={`px-3 py-1 rounded-full font-semibold transition ${
              statusFilter === btn.id 
                ? "bg-slate-900 text-white" 
                : "bg-slate-50 text-gray-500 hover:bg-gray-100"
            }`}
          >
            {btn.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {ISMS_CONTROLS.map((domain) => {
          const hasVisible = domain.groups.some((g) => g.items.some((i) => visibleIds.has(i.id)));
          if (!hasVisible) return null;
          const isDomainCollapsed = collapsed[domain.domain];
          
          return (
            <div key={domain.domain} className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
              <button 
                onClick={() => toggleDomain(domain.domain)}
                className="w-full flex items-center justify-between p-4 bg-slate-50 font-bold text-gray-800 text-xs tracking-wider uppercase border-b border-gray-200 text-left"
              >
                <span>{domain.domain}</span>
                {isDomainCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
              </button>

              {!isDomainCollapsed && domain.groups.map((group) => (
                <div key={group.group} className="divide-y divide-gray-100">
                  <div className="px-5 py-2.5 bg-slate-50/50 text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">{group.group}</div>
                  {group.items.map((item) => {
                    if (!visibleIds.has(item.id)) return null;
                    const op = opState[item.id] || { status: "", opDetail: "", relDoc: "", evidence: "", gapStatus: "NO", gapFinding: "", gapAction: "" };
                    const isExp = expanded[item.id];
                    return (
                      <div key={item.id} className="transition-all">
                        <div 
                          onClick={() => toggleItem(item.id)}
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/30 transition text-xs"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-blue-600 w-12">{item.id}</span>
                            <span className="font-bold text-gray-900">{item.title}</span>
                            {savedId === item.id && (
                              <span className="text-[9px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded border border-emerald-100 font-semibold animate-pulse">
                                자동 저장
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-4 self-end sm:self-auto">
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              {["Y", "N", "NA"].map((btnVal) => {
                                const active = op.status === btnVal;
                                const style = {
                                  Y: active ? "bg-emerald-500 text-white border-emerald-500" : "bg-white text-gray-500 hover:bg-gray-50",
                                  N: active ? "bg-red-500 text-white border-red-500" : "bg-white text-gray-500 hover:bg-gray-50",
                                  NA: active ? "bg-slate-500 text-white border-slate-500" : "bg-white text-gray-500 hover:bg-gray-50"
                                }[btnVal];
                                return (
                                  <button
                                    key={btnVal}
                                    onClick={() => { updateOp(item.id, "status", btnVal); markSaved(item.id); }}
                                    className={`w-10 py-1 border border-gray-300 rounded text-[10px] font-bold transition-all ${style}`}
                                  >
                                    {btnVal}
                                  </button>
                                );
                              })}
                            </div>
                            {isExp ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                          </div>
                        </div>

                        {isExp && (
                          <div className="px-5 pb-5 pt-1 border-t border-slate-100 bg-slate-50/50 space-y-3 text-xs">
                            <div className="p-3 bg-white border border-gray-100 rounded-lg text-gray-600 leading-relaxed shadow-xs">
                              {item.detail}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                              <div className="space-y-1">
                                <span className="block text-[10px] font-bold text-gray-400">③ 세부 통제활동 운영 현황 기재</span>
                                <textarea
                                  value={op.opDetail || ""}
                                  onChange={(e) => { updateOp(item.id, "opDetail", e.target.value); markSaved(item.id); }}
                                  placeholder="실제 운영 내역을 요약 작성하십시오."
                                  rows={3}
                                  className="w-full p-2 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="block text-[10px] font-bold text-gray-400">④ 참조 정책 문서 식별</span>
                                <textarea
                                  value={op.relDoc || ""}
                                  onChange={(e) => { updateOp(item.id, "relDoc", e.target.value); markSaved(item.id); }}
                                  placeholder="ex) 정보보호 관리 지침 v2.1"
                                  rows={3}
                                  className="w-full p-2 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                                />
                              </div>
                              <div className="space-y-1">
                                <span className="block text-[10px] font-bold text-gray-400">⑤ 증적 식별 자료 목록</span>
                                <textarea
                                  value={op.evidence || ""}
                                  onChange={(e) => { updateOp(item.id, "evidence", e.target.value); markSaved(item.id); }}
                                  placeholder="ex) 이사회 회의록 사본 등"
                                  rows={3}
                                  className="w-full p-2 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Gap 분석 페이지
// ─────────────────────────────────────────────
function GapAnalysisPage({ opState, updateOp }: { opState: Record<string, OpStateItem>; updateOp: (id: string, field: keyof OpStateItem, value: string) => void }) {
  const [activeTab, setActiveTab] = useState("summary");
  const [gapExpanded, setGapExpanded] = useState<Record<string, boolean>>({});

  const toggleGapItem = (id: string) => setGapExpanded((p) => ({ ...p, [id]: !p[id] }));

  const flatItems = ISMS_CONTROLS.flatMap((d) => d.groups.flatMap((g) => g.items));

  const gapReportData = useMemo(() => {
    return ISMS_CONTROLS.map((domain) => {
      const domainItems = domain.groups.flatMap((g) => g.items);
      const total = domainItems.length;
      
      const yes = domainItems.filter((i) => opState[i.id]?.gapStatus === "YES").length;
      const partial = domainItems.filter((i) => opState[i.id]?.gapStatus === "PARTIAL").length;
      const no = domainItems.filter((i) => opState[i.id]?.gapStatus === "NO").length;
      const na = domainItems.filter((i) => opState[i.id]?.gapStatus === "NA").length;

      const validDenominator = total - na > 0 ? total - na : total; 
      const calculatedScore = Math.round(((yes * 1.0 + partial * 0.5) / validDenominator) * 100);

      return {
        domainName: domain.domain,
        shortName: domain.domain.split(". ")[1],
        total, yes, partial, no, na,
        score: calculatedScore > 100 ? 100 : calculatedScore
      };
    });
  }, [opState]);

  const totalStats = useMemo(() => {
    const totalValid = gapReportData.reduce((acc, curr) => acc + (curr.total - curr.na), 0);
    const totalYes = gapReportData.reduce((acc, curr) => acc + curr.yes, 0);
    const totalPartial = gapReportData.reduce((acc, curr) => acc + curr.partial, 0);
    const totalScore = totalValid > 0 ? Math.round(((totalYes * 1.0 + totalPartial * 0.5) / totalValid) * 100) : 0;

    return {
      totalScore: totalScore > 100 ? 100 : totalScore,
      noCount: flatItems.filter(i => opState[i.id]?.gapStatus === "NO").length,
      partialCount: flatItems.filter(i => opState[i.id]?.gapStatus === "PARTIAL").length,
      yesCount: flatItems.filter(i => opState[i.id]?.gapStatus === "YES").length,
    };
  }, [gapReportData, opState, flatItems]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 대비 Gap 분석</h1>
          <p className="text-sm text-gray-500">인증 획득 기준 통제 격차 수립 및 대응 계획(Action Plan) 추적 대장</p>
        </div>
        
        <div className="flex bg-slate-200/80 p-1 rounded-xl self-start sm:self-auto">
          <button 
            onClick={() => setActiveTab("summary")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === "summary" 
                ? "bg-white text-slate-900 shadow-sm" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Gap 분석 요약
          </button>
          <button 
            onClick={() => setActiveTab("detail")}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === "detail" 
                ? "bg-white text-slate-900 shadow-sm" 
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Gap 상세 결과
          </button>
        </div>
      </div>

      {activeTab === "summary" && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0" style={{ border: `4px solid ${scoreColor(totalStats.totalScore)}` }}>
              <span className="text-3xl font-extrabold" style={{ color: scoreColor(totalStats.totalScore) }}>{totalStats.totalScore}</span>
              <span className="text-[10px] text-gray-400 font-semibold uppercase">준수점수</span>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-gray-950">종합 컴플라이언스 이행 스코어</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                운영 명세와 Gap 평가 기반 정량 가중 스코어를 산출합니다. 현재 미이행 상태의 통제 약점은 
                <strong className="text-red-500 font-bold ml-1">{totalStats.noCount}건</strong>이며, 부분 이행 상태에서 조속히 이행 완료로 전이가 필요한 마일스톤은 
                <strong className="text-amber-500 font-bold ml-1">{totalStats.partialCount}건</strong>입니다.
              </p>
              <div className="flex gap-2 flex-wrap">
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-1 rounded border border-emerald-100">이행 완료 (Yes): {totalStats.yesCount}건</span>
                <span className="text-[10px] bg-amber-50 text-amber-700 font-semibold px-2 py-1 rounded border border-amber-100">부분 이행: {totalStats.partialCount}건</span>
                <span className="text-[10px] bg-red-50 text-red-700 font-semibold px-2 py-1 rounded border border-red-100">미이행 (No): {totalStats.noCount}건</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-bold text-gray-900 mb-3">■ ISMS 인증기준 대비 Gap 분석 요약 표</h3>
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr className="bg-slate-50 text-gray-400 font-semibold border-b border-gray-200">
                  <th className="p-3 text-left">인증규격 평가 도메인</th>
                  <th className="p-3">전체 항목</th>
                  <th className="p-3 text-emerald-600">이행 완료 (Yes)</th>
                  <th className="p-3 text-amber-500">부분 이행</th>
                  <th className="p-3 text-red-500">미이행 (No)</th>
                  <th className="p-3 text-gray-400">N/A</th>
                  <th className="p-3 font-bold">도메인 이행 점수</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {gapReportData.map((row) => (
                  <tr key={row.domainName} className="hover:bg-slate-50/40 transition">
                    <td className="p-3 text-left font-bold text-gray-800">{row.domainName}</td>
                    <td className="p-3 font-medium text-gray-500">{row.total}</td>
                    <td className="p-3 font-bold text-emerald-600 bg-emerald-50/10">{row.yes}</td>
                    <td className="p-3 font-bold text-amber-500 bg-amber-50/10">{row.partial}</td>
                    <td className="p-3 font-bold text-red-500 bg-red-50/10">{row.no}</td>
                    <td className="p-3 text-gray-400">{row.na}</td>
                    <td className="p-3 font-extrabold text-sm" style={{ color: scoreColor(row.score) }}>{row.score}점</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-gray-900">도메인별 통제상태 적층형 분산 현황</h4>
              <div className="h-64 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={gapReportData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="shortName" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend iconSize={8} />
                    <Bar dataKey="yes" stackId="gap" fill={GAP_COLORS.YES} name="이행(Yes)" />
                    <Bar dataKey="partial" stackId="gap" fill={GAP_COLORS.PARTIAL} name="부분이행" />
                    <Bar dataKey="no" stackId="gap" fill={GAP_COLORS.NO} name="미이행(No)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
              <h4 className="text-xs font-bold text-gray-900">다차원 정보보호 영역 스코어 분포 (방사형 레이아웃)</h4>
              <div className="h-64 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={gapReportData}>
                    <PolarGrid stroke="rgba(0,0,0,0.08)" />
                    <PolarAngleAxis dataKey="shortName" tick={{ fontSize: 9, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 8 }} />
                    <Radar name="도메인 이행 수준" dataKey="score" stroke="#3B82F6" fill="#DBEAFE" fillOpacity={0.6} />
                    <Tooltip formatter={(v) => [`${v}점`, "달성도"]} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "detail" && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl text-xs text-blue-800 flex gap-2">
            <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              각 통제 기준을 확장하여 <strong>평가 상태를 수동 변경</strong>해 보십시오. 변경 즉시 <strong>'Gap 분석 요약' 탭의 요약 표와 그래프가 자동으로 실시간 동적 재계산</strong>됩니다. 인라인 조치 계획을 기재해 대장을 완성하십시오.
            </p>
          </div>

          {ISMS_CONTROLS.map((domain) => (
            <div key={domain.domain} className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-slate-100 font-bold text-gray-800 text-xs tracking-wider uppercase border-b border-gray-200">
                {domain.domain}
              </div>

              <div className="divide-y divide-gray-100">
                {domain.groups.flatMap(g => g.items).map((item) => {
                    const op = opState[item.id] ?? { status: "", opDetail: "", relDoc: "", evidence: "", gapStatus: "NO", gapFinding: "", gapAction: "" };
                  const isExp = gapExpanded[item.id];
                  const currentStatus = op.gapStatus || "NO";

                  const badgeConfig = {
                    YES: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", label: "이행 (Yes)" },
                    PARTIAL: { bg: "bg-amber-50", border: "border-amber-200", text: "text-amber-700", label: "부분 이행" },
                    NO: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700", label: "미이행 (No)" },
                    NA: { bg: "bg-slate-100", border: "border-slate-200", text: "text-slate-600", label: "해당없음" }
                  }[currentStatus];

                  return (
                    <div key={item.id} className="transition-all">
                      <div 
                        onClick={() => toggleGapItem(item.id)}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/40 transition text-xs"
                      >
                        <div className="flex items-start gap-3">
                          <span className="font-mono font-bold text-slate-400 w-10 mt-0.5">{item.id}</span>
                          <div>
                            <span className="font-bold text-gray-900 block">{item.title}</span>
                            <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-1">{item.detail}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                          <span className={`text-[10px] px-2.5 py-1 rounded-full border font-bold uppercase ${badgeConfig.bg} ${badgeConfig.border} ${badgeConfig.text}`}>
                            {badgeConfig.label}
                          </span>
                          {isExp ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                        </div>
                      </div>

                      {isExp && (
                        <div className="px-5 pb-5 pt-2 bg-slate-50/40 border-t border-slate-100 space-y-4 text-xs">
                          <div className="p-3 bg-white border border-gray-100 rounded-lg text-gray-500 leading-relaxed shadow-xs">
                            {item.detail}
                          </div>

                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-gray-400">평가 조정:</span>
                            {["YES", "PARTIAL", "NO", "NA"].map((st) => {
                              const selected = currentStatus === st;
                              const conf = {
                                YES: "bg-emerald-500 text-white border-emerald-500",
                                PARTIAL: "bg-amber-500 text-white border-amber-500",
                                NO: "bg-red-500 text-white border-red-500",
                                NA: "bg-slate-500 text-white border-slate-500"
                              }[st];
                              return (
                                <button
                                  key={st}
                                  onClick={() => updateOp(item.id, "gapStatus", st)}
                                  className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold transition-all ${
                                    selected ? conf : "bg-white text-gray-500 border-gray-300 hover:bg-gray-50"
                                  }`}
                                >
                                  {st === "YES" ? "이행(Yes)" : st === "PARTIAL" ? "부분이행" : st === "NO" ? "미이행(No)" : "해당없음"}
                                </button>
                              );
                            })}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <span className="block text-[10px] font-bold text-gray-400">■ 실무 현황 및 식별된 문제점 (Gap 도출 사유)</span>
                              <textarea
                                value={op.gapFinding || ""}
                                onChange={(e) => updateOp(item.id, "gapFinding", e.target.value)}
                                placeholder="현업의 규정 부재 및 자산 시스템 점검 결과 미달 사유를 기재하십시오."
                                rows={3}
                                className="w-full p-2.5 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                              />
                            </div>
                            <div className="space-y-1">
                              <span className="block text-[10px] font-bold text-gray-400">■ 개선 및 조치 계획 (Action Plan)</span>
                              <textarea
                                value={op.gapAction || ""}
                                onChange={(e) => updateOp(item.id, "gapAction", e.target.value)}
                                placeholder="완화 대책 수립 계획, 이행 완료 예정 주기, 담당 파트를 작성하십시오."
                                rows={3}
                                className="w-full p-2.5 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// 보고서 페이지
// ─────────────────────────────────────────────
function ReportPage({ vulns, assets, userPlan }: { vulns: Vuln[]; assets: Asset[]; userPlan: PlanType }) {
  const [tab, setTab] = useState("summary");
  const TABS = [
    { id: "summary", label: "총평", Icon: Shield },
    { id: "detail", label: "상세 분석", Icon: List },
    { id: "matrix", label: "매트릭스·차트", Icon: BarChart2 },
  ];
  const latestAsset = assets.find(a => a.status === "done");

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm flex justify-between items-start gap-4">
        <div>
          <span className="text-[10px] text-gray-400 font-bold tracking-wider uppercase block">SecuAudit 기술 취약점 보고서</span>
          <h1 className="text-xl font-bold text-gray-900 mt-1">{latestAsset ? `${latestAsset.name} 종합 진단 결과 분석` : "진단 결과 없음"}</h1>
          {latestAsset && (
            <p className="text-xs text-gray-500 mt-1">{latestAsset.os} • IP: {latestAsset.ip} • 진단: {latestAsset.lastScan}</p>
          )}
        </div>
        <button className="flex items-center gap-1 px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-bold text-gray-600 bg-white hover:bg-gray-50 transition shadow-sm">
          <Download size={14} />
          <span>PDF 다운로드</span>
        </button>
      </div>

      {!latestAsset ? (
        <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-16 text-center">
          <FileText size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-base font-semibold text-gray-700">진단 결과가 없습니다.</p>
          <p className="text-sm text-gray-400 mt-1">서버 진단을 완료하면 보고서가 생성됩니다.</p>
        </div>
      ) : (
        <>
          <div className="flex bg-slate-200/50 p-1 rounded-xl w-fit">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition ${
                  tab === id 
                    ? "bg-white text-slate-950 shadow-xs font-bold" 
                    : "text-gray-500 hover:text-slate-800"
                }`}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {tab === "summary" && <TabSummary vulns={vulns} asset={latestAsset} />}
          {tab === "detail" && <TabDetail vulns={vulns} />}
          {tab === "matrix" && <TabMatrix vulns={vulns} />}
        </>
      )}
    </div>
  );
}

function TabSummary({ vulns, asset }: { vulns: Vuln[]; asset: Asset }) {
  const score = asset.score || 0;
  const r = 36, c = 2 * Math.PI * r, filled = c * (score / 100);
  const critical = vulns.filter(v => v.severity === "CRITICAL");
  const high = vulns.filter(v => v.severity === "HIGH");
  const medium = vulns.filter(v => v.severity === "MEDIUM");
  const low = vulns.filter(v => v.severity === "LOW");
  const grade = score >= 90 ? "우수 (A)" : score >= 80 ? "양호 (B)" : score >= 70 ? "보통 (C)" : score >= 60 ? "주의 (D)" : "위험 (F)";
  const gradeColor = score >= 90 ? "#10B981" : score >= 80 ? "#378ADD" : score >= 70 ? "#F59E0B" : score >= 60 ? "#F59E0B" : "#EF4444";

  return (
    <div className="space-y-4">
      <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex items-center gap-6">
        <svg width="86" height="86" viewBox="0 0 86 86" className="shrink-0">
          <circle cx="43" cy="43" r={r} fill="none" stroke="#FEE2E2" strokeWidth="6" />
          <circle cx="43" cy="43" r={r} fill="none" stroke={gradeColor} strokeWidth="6" strokeDasharray={`${filled} ${c - filled}`} strokeDashoffset={c * 0.25} strokeLinecap="round" transform="rotate(-90 43 43)" />
          <text x="43" y="48" textAnchor="middle" className="text-xl font-extrabold" style={{ fill: gradeColor }}>{score}</text>
        </svg>
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-gray-900">자가 보안 진단 등급: <span style={{ color: gradeColor }}>{grade}</span></h4>
          <p className="text-xs text-gray-500 leading-relaxed">
            총 {vulns.length}개 취약점 발견. 치명 {critical.length}건 즉각 조치 필요.
          </p>
          <div className="flex gap-2 flex-wrap">
            {([["치명", critical.length, "#FCEBEB", "#A32D2D"], ["높음", high.length, "#FAEEDA", "#854F0B"], ["보통", medium.length, "#E6F1FB", "#185FA5"], ["낮음", low.length, "#EAF3DE", "#3B6D11"]] as [string, number, string, string][]).map(([l, v, bg, c]) => (
              <span key={l} className="text-[10px] font-semibold px-2 py-1 rounded border" style={{ background: bg, color: c }}>{l}: {v}건</span>
            ))}
          </div>
        </div>
      </div>

      {critical.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm space-y-3">
          <h3 className="text-xs font-bold text-red-500 uppercase tracking-wider">최우선 조치 필요 치명 항목</h3>
          <div className="divide-y divide-gray-100">
            {critical.map(v => (
              <div key={v.id} className="py-3 flex items-start gap-2 text-xs">
                <AlertCircle size={14} className="text-red-500 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-gray-900">{v.item}</span>
                  <p className="text-[10px] text-gray-400 mt-0.5">통제점: {v.isms} • 권고: {v.fix}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TabDetail({ vulns }: { vulns: Vuln[] }) {
  const [filter, setFilter] = useState("ALL");
  const filtered = filter === "ALL" ? vulns : vulns.filter((v) => v.severity === filter);

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden text-xs">
      <div className="p-4 border-b border-gray-100 flex gap-2 flex-wrap">
        {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1 rounded-full text-[10px] font-semibold transition ${
            filter === s ? "bg-slate-900 text-white" : "bg-slate-100 text-gray-500 hover:bg-gray-200"
          }`}>
            {s === "ALL" ? `전체 (${vulns.length})` : `${SEV[s as keyof typeof SEV]?.label} (${vulns.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-10 text-gray-400">표시할 취약점이 없습니다.</div>
      ) : (
        <div className="divide-y divide-gray-100">
          {filtered.map((v) => {
            const s = SEV[v.severity];
            return (
              <div key={v.id} className="p-4 flex items-start gap-3 hover:bg-slate-50/20 transition">
                <span className={`px-2 py-0.5 rounded text-[9px] font-bold block shrink-0 mt-0.5 uppercase`} style={{ backgroundColor: s.light, color: s.color }}>
                  {s.label}
                </span>
                <div className="space-y-1 flex-1">
                  <div className="font-bold text-gray-900">{v.item}</div>
                  <div className="text-[10px] text-gray-400">구분: {v.category} • 매핑 통제점: {v.isms} • 권고 조치: <code className="font-mono bg-slate-100 p-0.5 rounded">{v.fix}</code></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TabMatrix({ vulns }: { vulns: Vuln[] }) {
  const catData = useMemo(() => {
    const cats: Record<string, Record<string, number>> = {};
    vulns.forEach(v => {
      if (!cats[v.category]) cats[v.category] = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
      cats[v.category][v.severity] = (cats[v.category][v.severity] || 0) + 1;
    });
    return Object.entries(cats).map(([name, counts]) => ({ name, ...counts }));
  }, [vulns]);

  const sevCounts = useMemo(() => {
    const counts: Record<string, number> = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    vulns.forEach(v => { counts[v.severity] = (counts[v.severity] || 0) + 1; });
    return counts;
  }, [vulns]);

  if (vulns.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-16 text-center">
        <BarChart2 size={48} className="mx-auto text-gray-300 mb-4" />
        <p className="text-base font-semibold text-gray-700">차트 데이터가 없습니다.</p>
      </div>
    );
  }

  const sevData = [
    { name: "치명", value: sevCounts.CRITICAL, color: "#E24B4A" },
    { name: "높음", value: sevCounts.HIGH, color: "#EF9F27" },
    { name: "보통", value: sevCounts.MEDIUM, color: "#378ADD" },
    { name: "낮음", value: sevCounts.LOW, color: "#639922" },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
        <h4 className="text-xs font-bold text-gray-900">진단 취약점 카테고리별 통계</h4>
        <div className="h-48 text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={catData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="CRITICAL" fill="#E24B4A" name="치명" />
              <Bar dataKey="HIGH" fill="#EF9F27" name="높음" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
        <h4 className="text-xs font-bold text-gray-900">심각도 비율 구조</h4>
        <div className="h-48 text-xs">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={sevData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} dataKey="value" paddingAngle={2}>
                {sevData.map((e, idx) => <Cell key={idx} fill={e.color} />)}
              </Pie>
              <Tooltip formatter={(v) => [`${v}건`, "건수"]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 요금제 페이지
// ─────────────────────────────────────────────
function BillingPage({ userPlan }: { userPlan: PlanType }) {
  const plans = [
    { id: "FREE" as PlanType, name: "Free", price: "₩0", desc: "개인 사용자", features: ["진단 월 1회", "자산 최대 3개", "AI 분석", "PDF 다운로드"], icon: Shield, color: "#9CA3AF", bg: "#F3F4F6" },
    { id: "STANDARD" as PlanType, name: "Standard", price: "₩29,000/월", desc: "중소기업", features: ["진단 무제한", "자산 무제한", "AI 분석", "운영명세서", "Gap 분석", "고급 보고서"], icon: Star, color: "#3B82F6", bg: "#DBEAFE" },
    { id: "PREMIUM" as PlanType, name: "Premium", price: "₩79,000/월", desc: "대기업", features: ["모든 Standard 기능", "제로데이 스캔", "API 접근", "우선 지원", "전용 관리자"], icon: Crown, color: "#F59E0B", bg: "#FEF3C7" },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">요금제</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map((p) => {
          const isCurrent = userPlan === p.id;
          const Icon = p.icon;
          return (
            <div key={p.id} className={`bg-white rounded-xl border-2 ${isCurrent ? "border-blue-500 shadow-lg shadow-blue-500/10" : "border-gray-200"} p-6 relative`}>
              {isCurrent && <div className="absolute top-4 right-4 text-[10px] bg-blue-50 text-blue-600 font-semibold px-2 py-1 rounded-full">현재 플랜</div>}
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-lg" style={{ background: p.bg }}><Icon size={20} style={{ color: p.color }} /></div>
                <div>
                  <div className="font-bold text-gray-900">{p.name}</div>
                  <div className="text-xs text-gray-500">{p.desc}</div>
                </div>
              </div>
              <div className="text-2xl font-bold mb-4" style={{ color: p.color }}>{p.price}</div>
              <div className="space-y-2 mb-6">
                {p.features.map((f) => (
                  <div key={f} className="flex items-center gap-2 text-xs text-gray-600">
                    <CheckCircle size={12} style={{ color: p.color }} />{f}
                  </div>
                ))}
              </div>
              {!isCurrent && (
                <button className="w-full py-2 text-sm font-semibold rounded-lg transition" style={{ border: `1px solid ${p.color}`, background: p.bg, color: p.color }}>
                  {userPlan === "FREE" && p.id === "STANDARD" ? "업그레이드" : "변경"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
        <div className="font-bold text-gray-900 mb-3 flex items-center gap-2"><CreditCard size={16} className="text-blue-500" /> 결제 내역</div>
        <div className="text-sm text-gray-500">결제 내역이 없습니다.</div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// 관리자 페이지
// ─────────────────────────────────────────────
function AdminDashboardPage({ stats, diagnoses }: { stats: any; diagnoses: AdminDiagnosis[] }) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">관리 대시보드</h1>
      {stats ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "총 사용자", value: stats.totalUsers?.toString() || "0", sub: `활성 ${stats.activeUsers || 0}`, color: "text-slate-900", icon: Users },
            { label: "통제항목", value: stats.controls?.total?.toString() || "0", sub: `이행률 ${stats.controls?.avgImplRate || 0}%`, color: "text-blue-600", icon: Server },
            { label: "진단 보고서", value: stats.totalReports?.toString() || "0", sub: `대기 ${stats.pendingPayments || 0}`, color: "text-emerald-600", icon: Activity },
            { label: "수익 (누적)", value: `₩${(stats.totalRevenue || 0).toLocaleString()}`, sub: "승인 결제 기준", color: "text-amber-500", icon: TrendingUp },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-xl p-5 border border-gray-200/80 shadow-sm">
              <div className="flex items-center gap-2 mb-2">
                <div className="p-2 bg-blue-50 rounded-lg"><s.icon size={16} className="text-blue-600" /></div>
                <span className="text-xs text-gray-500">{s.label}</span>
              </div>
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <div className="text-xs text-gray-400 mt-1">{s.sub}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-sm text-gray-500">로딩 중...</span>
        </div>
      )}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-6">
        <h2 className="text-base font-bold text-gray-900 mb-4">최근 진단 내역</h2>
        {diagnoses.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">진단 내역이 없습니다.</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {diagnoses.slice(0, 5).map((d) => (
              <div key={d.id} className="py-3 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                  <span className="text-xs text-blue-600 font-semibold">{d.user.charAt(0)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900">{d.asset}</div>
                  <div className="text-xs text-gray-500">{d.user} • {d.type} • {d.date}</div>
                </div>
                {d.score !== null ? (
                  <span className="text-sm font-bold" style={{ color: scoreColor(d.score) }}>{d.score}점</span>
                ) : (
                  <span className="text-[10px] bg-amber-50 text-amber-600 px-2 py-1 rounded border border-amber-200 font-medium">대기중</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function AdminUsersPage({ users }: { users: AdminUser[] }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const filtered = users.filter((u) => {
    if (search && !u.name.includes(search) && !u.email.includes(search)) return false;
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">사용자 관리</h1>
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="이름 또는 이메일 검색..." className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500" />
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          {["ALL", "ADMIN", "USER"].map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)} className={`px-3 py-1.5 rounded text-xs font-semibold transition ${roleFilter === r ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}>
              {r === "ALL" ? "전체" : r}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-10 text-gray-400">사용자가 없습니다.</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="grid grid-cols-6 gap-4 px-5 py-3 bg-slate-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-200">
            <span>이름</span><span>이메일</span><span>역할</span><span>플랜</span><span>최근접속</span><span>상태</span>
          </div>
          <div className="divide-y divide-gray-100">
            {filtered.map((u) => (
              <div key={u.id} className="grid grid-cols-6 gap-4 px-5 py-3 text-xs items-center hover:bg-slate-50/30 transition">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center ${u.status === "suspended" ? "bg-red-50" : "bg-blue-50"}`}>
                    <span className={`text-[10px] font-semibold ${u.status === "suspended" ? "text-red-600" : "text-blue-600"}`}>{u.name.charAt(0)}</span>
                  </div>
                  <span className="font-semibold text-gray-900">{u.name}</span>
                </div>
                <span className="text-gray-500">{u.email}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${u.role === "ADMIN" ? "bg-red-50 text-red-600" : "bg-slate-100 text-gray-600"}`}>{u.role}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${u.plan === "PREMIUM" ? "bg-amber-50 text-amber-600" : u.plan === "STANDARD" ? "bg-blue-50 text-blue-600" : "bg-gray-100 text-gray-500"}`}>{u.plan}</span>
                <span className="text-gray-400">{u.lastLogin || "—"}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${u.status === "active" ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
                  {u.status === "active" ? "활성" : "정지"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminDiagnosesPage({ diagnoses }: { diagnoses: AdminDiagnosis[] }) {
  const [filter, setFilter] = useState("ALL");
  const filtered = filter === "ALL" ? diagnoses : diagnoses.filter((d) => d.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">진단 현황</h1>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          {["ALL", "completed", "pending"].map((s) => (
            <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 rounded text-xs font-semibold transition ${filter === s ? "bg-white text-gray-900 shadow-sm" : "text-gray-500"}`}>
              {s === "ALL" ? "전체" : s === "completed" ? "완료" : "대기중"}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-10 text-gray-400">진단 내역이 없습니다.</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="grid grid-cols-5 gap-4 px-5 py-3 bg-slate-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider border-b border-gray-200">
            <span>사용자</span><span>자산</span><span>유형</span><span>진단일</span><span>상태</span>
          </div>
          <div className="divide-y divide-gray-100">
            {filtered.map((d) => (
              <div key={d.id} className="grid grid-cols-5 gap-4 px-5 py-3 text-xs items-center hover:bg-slate-50/30 transition">
                <span className="font-semibold text-gray-900">{d.user}</span>
                <span className="font-mono text-gray-700">{d.asset}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${d.type === "Linux" ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"}`}>{d.type}</span>
                <span className="text-gray-500">{d.date}</span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${d.status === "completed" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
                  {d.status === "completed" ? "완료" : "대기중"}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminSettingsPage() {
  const [saved, setSaved] = useState(false);
  const handleSave = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">시스템 설정</h1>
      <div className="space-y-4">
        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><Settings size={16} className="text-blue-500" /> 일반 설정</h3>
          <div className="space-y-3 max-w-md">
            {[
              { label: "서비스 이름", value: "CERT Security Lab · SecuAudit", type: "text" },
              { label: "관리자 이메일", value: "admin@certlab.kr", type: "email" },
              { label: "최대 업로드 크기 (MB)", value: "100", type: "number" },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-xs text-gray-500 font-semibold mb-1">{f.label}</label>
                <input defaultValue={f.value} type={f.type} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:border-blue-500" />
              </div>
            ))}
          </div>
        </div>
        <button onClick={handleSave} className={`px-6 py-2.5 text-sm font-semibold rounded-lg transition ${saved ? "bg-emerald-500 text-white" : "bg-blue-600 hover:bg-blue-700 text-white"}`}>
          {saved ? "저장 완료!" : "설정 저장"}
        </button>
      </div>
    </div>
  );
}
