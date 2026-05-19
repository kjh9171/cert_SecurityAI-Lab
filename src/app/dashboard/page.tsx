'use client';

import { useState, useEffect, useMemo } from "react";
import {
  LayoutDashboard, Server, Activity, FileText, Download, Upload,
  CheckCircle, AlertCircle, Info, ChevronRight,
  Shield, Plus, Copy, BarChart2, List, ClipboardList,
  ChevronDown, ChevronUp, FileDown, Users, Settings, LogOut,
  UserPlus, UserCheck, UserX, Search, Edit, TrendingUp,
  Crown, Lock, CreditCard, Star, Zap,
} from "lucide-react";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area,
} from "recharts";
import { signOut, useSession } from "next-auth/react";
import { PLAN_FEATURES, PLAN_LABELS, PLAN_PRICES, hasFeature, canUseFeature } from "@/lib/plan-features";
import type { PlanType } from "@/lib/plan-features";

const SEV = {
  CRITICAL: { label: "치명", color: "#E24B4A", light: "#FCEBEB", dark: "#A32D2D" },
  HIGH:     { label: "높음", color: "#EF9F27", light: "#FAEEDA", dark: "#854F0B" },
  MEDIUM:   { label: "보통", color: "#378ADD", light: "#E6F1FB", dark: "#185FA5" },
  LOW:      { label: "낮음", color: "#639922", light: "#EAF3DE", dark: "#3B6D11" },
};

const SCRIPTS = {
  linux:   { file: "certlab_linux_audit_v2.3.sh",    scp: (ip: string) => `scp certlab_linux_audit_v2.3.sh user@${ip}:/tmp/`, cmd: "cd /tmp && sudo bash certlab_linux_audit_v2.3.sh", items: 647, output: "certlab_audit_result.json" },
  windows: { file: "certlab_windows_audit_v2.1.ps1", scp: (ip: string) => `Copy-Item certlab_windows_audit_v2.1.ps1 \\\\${ip}\\C$\\temp\\`, cmd: "cd C:\\temp; Set-ExecutionPolicy Bypass -Scope Process; .\\certlab_windows_audit_v2.1.ps1", items: 421, output: "certlab_audit_result.json" },
  network: { file: "certlab_network_audit_v1.5.sh",  scp: (ip: string) => `scp certlab_network_audit_v1.5.sh admin@${ip}:/tmp/`, cmd: "cd /tmp && bash certlab_network_audit_v1.5.sh", items: 203, output: "certlab_audit_result.json" },
};

function scoreColor(score: number | null) {
  if (!score) return "#9ca3af";
  if (score < 60) return "#E24B4A";
  if (score < 75) return "#EF9F27";
  return "#639922";
}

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

  const userRole = (session?.user as any)?.role || 'USER';
  const userPlan = ((session?.user as any)?.plan || 'FREE') as PlanType;

  useEffect(() => {
    if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') setIsAdmin(true);
  }, [userRole]);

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
        return p + 2;
      });
    }, 60);
    return () => clearInterval(timer);
  }, [analyzing]);

  const startDiagnosis = (asset: Asset) => {
    setSelectedAsset(asset); setDiagStep(1); setPage("diagnosis"); setProgress(0);
  };
  const handleUpload = () => { setDiagStep(3); setProgress(0); setAnalyzing(true); };

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "var(--font-sans)", fontSize: "14px" }}>
      <Sidebar page={page} setPage={(p) => { setPage(p); if (p === "diagnosis") setDiagStep(0); }}
        isAdmin={isAdmin} setIsAdmin={setIsAdmin} userPlan={userPlan}
        userName={session?.user?.name || "사용자"} onLogout={() => signOut({ callbackUrl: '/' })} />
      <main style={{ flex: 1, background: "var(--color-background-tertiary)", padding: "24px", overflow: "auto", minWidth: 0 }}>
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
            {page === "report" && <ReportPage vulns={vulns} assets={assets} userPlan={userPlan} />}
            {page === "billing" && <BillingPage userPlan={userPlan} />}
          </>
        )}
      </main>
    </div>
  );
}


function Sidebar({ page, setPage, isAdmin, setIsAdmin, userPlan, userName, onLogout }: {
  page: string; setPage: (p: string) => void; isAdmin: boolean; setIsAdmin: (v: boolean) => void;
  userPlan: string; userName: string; onLogout: () => void;
}) {
  const USER_NAV = [
    { id: "dashboard", Icon: LayoutDashboard, label: "대시보드" },
    { id: "assets", Icon: Server, label: "자산 관리" },
    { id: "diagnosis", Icon: Activity, label: "서버 진단" },
    { id: "operations", Icon: ClipboardList, label: "운영명세서" },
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

  const planColor = userPlan === "PREMIUM" ? "#F59E0B" : userPlan === "STANDARD" ? "#3B82F6" : "#9CA3AF";
  const planBg = userPlan === "PREMIUM" ? "#FEF3C7" : userPlan === "STANDARD" ? "#DBEAFE" : "#F3F4F6";

  return (
    <nav style={{ width: "220px", flexShrink: 0, background: "var(--color-background-primary)",
      borderRight: "0.5px solid var(--color-border-tertiary)", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "16px 18px", borderBottom: "0.5px solid var(--color-border-tertiary)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <Shield size={20} style={{ color: "var(--color-text-info)", flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 600, fontSize: "15px" }}>CERT Security Lab</div>
            <div style={{ fontSize: "11px", color: "var(--color-text-tertiary)" }}>SecuAudit v2.0</div>
          </div>
        </div>
      </div>
      {NAV.map(({ id, Icon, label }) => {
        const active = page === id;
        return (
          <button key={id} onClick={() => setPage(id)}
            style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 18px",
              border: "none",
              borderLeft: `3px solid ${active ? "var(--color-border-info)" : "transparent"}`,
              background: active ? "var(--color-background-info)" : "transparent",
              color: active ? "var(--color-text-info)" : "var(--color-text-secondary)",
              cursor: "pointer", fontSize: "14px", fontWeight: active ? 600 : 400,
              width: "100%", textAlign: "left" }}>
            <Icon size={16} />{label}
          </button>
        );
      })}
      <div style={{ marginTop: "auto", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
        {isAdmin && (
          <button onClick={() => setIsAdmin(false)}
            style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 18px",
              border: "none", background: "transparent", color: "var(--color-text-secondary)",
              cursor: "pointer", fontSize: "13px", width: "100%", textAlign: "left" }}>
            <Shield size={16} />사용자 화면
          </button>
        )}
        <div style={{ padding: "14px 18px", fontSize: "13px", color: "var(--color-text-tertiary)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "50%",
              background: "var(--color-background-info)", display: "flex",
              alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontSize: "12px", color: "var(--color-text-info)", fontWeight: 600 }}>
                {userName.charAt(0)}
              </span>
            </div>
            <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--color-text-primary)" }}>
              {userName}
            </span>
          </div>
          <div style={{ display: "inline-block", padding: "3px 10px", borderRadius: "12px", background: planBg, color: planColor, fontSize: "12px", fontWeight: 600 }}>
            {userPlan === "PREMIUM" && <Crown size={12} style={{ display: "inline", verticalAlign: "middle", marginRight: 3 }} />}
            {PLAN_LABELS[userPlan as PlanType] || userPlan}
          </div>
        </div>
        <button onClick={onLogout}
          style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 18px",
            border: "none", borderTop: "0.5px solid var(--color-border-tertiary)",
            background: "transparent", color: "var(--color-text-secondary)",
            cursor: "pointer", fontSize: "13px", width: "100%", textAlign: "left" }}>
          <LogOut size={16} /> 로그아웃
        </button>
      </div>
    </nav>
  );
}

function DashboardPage({ assets, startDiagnosis, setPage, userPlan, loading }: { assets: Asset[]; startDiagnosis: (a: Asset) => void; setPage: (p: string) => void; userPlan: PlanType; loading: boolean }) {
  const totalCritical = assets.reduce((sum, a) => sum + a.critical, 0);
  const totalHigh = assets.reduce((sum, a) => sum + a.high, 0);
  const doneCount = assets.filter(a => a.status === "done").length;
  const kpis = [
    { label: "등록 자산", value: assets.length.toString(), sub: `서버 ${assets.length}대`, color: "var(--color-text-primary)" },
    { label: "진단 완료", value: doneCount.toString(), sub: `전체 ${assets.length}개 중`, color: "var(--color-text-success)" },
    { label: "미조치 취약점", value: (totalCritical + totalHigh).toString(), sub: `치명 ${totalCritical}건 포함`, color: "var(--color-text-danger)" },
    { label: "평균 보안점수", value: assets.filter(a => a.score).length > 0 ? Math.round(assets.filter(a => a.score).reduce((sum, a) => sum + (a.score || 0), 0) / assets.filter(a => a.score).length).toString() : "—", sub: assets.filter(a => a.score).length > 0 ? "진단 대상 기준" : "진단 대기 중", color: "var(--color-text-warning)" },
  ];
  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontWeight: 600, fontSize: "22px" }}>대시보드</h2>
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--color-text-tertiary)" }}>로딩 중...</div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "14px", marginBottom: "20px" }}>
            {kpis.map((k) => (
              <div key={k.label} style={{ background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", padding: "18px" }}>
                <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "6px" }}>{k.label}</div>
                <div style={{ fontSize: "28px", fontWeight: 600, color: k.color }}>{k.value}</div>
                <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginTop: "4px" }}>{k.sub}</div>
              </div>
            ))}
          </div>
          <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px", marginBottom: "16px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div style={{ fontWeight: 600, fontSize: "16px" }}>자산 진단 현황</div>
              <button onClick={() => setPage("assets")} style={{ fontSize: "13px", border: "none", background: "none", color: "var(--color-text-info)", cursor: "pointer" }}>전체 보기</button>
            </div>
            {assets.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px", color: "var(--color-text-tertiary)", fontSize: "14px" }}>
                등록된 자산이 없습니다. 자산을 추가하고 진단을 시작하세요.
              </div>
            ) : (
              assets.map((a) => (
                <div key={a.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                  <Server size={16} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "14px" }}>{a.name}</div>
                    <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{a.os} · {a.ip}</div>
                  </div>
                  {a.status === "done" ? (
                    <>
                      <div style={{ fontWeight: 600, color: scoreColor(a.score), fontSize: "18px", minWidth: "40px", textAlign: "right" }}>{a.score}</div>
                      <SevBadges a={a} />
                      <button onClick={() => startDiagnosis(a)} style={{ fontSize: "12px", padding: "4px 10px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer" }}>재진단</button>
                    </>
                  ) : (
                    <button onClick={() => startDiagnosis(a)} style={{ fontSize: "13px", padding: "5px 12px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600 }}>진단 시작</button>
                  )}
                </div>
              ))
            )}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
            <QuickCard Icon={Activity} title="서버 진단 시작" desc="스크립트 다운로드 → 업로드" onClick={() => setPage("diagnosis")} />
            <QuickCard Icon={ClipboardList} title="ISMS-P Gap 분석" desc="통제항목 대비 격차 분석" onClick={() => setPage("dashboard")} />
          </div>
        </>
      )}
    </div>
  );
}

function QuickCard({ Icon, title, desc, onClick }: { Icon: any; title: string; desc: string; onClick: () => void }) {
  return (
    <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: "14px", padding: "16px 18px", background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", cursor: "pointer", textAlign: "left", width: "100%" }}>
      <div style={{ padding: "10px", background: "var(--color-background-info)", borderRadius: "10px", color: "var(--color-text-info)", flexShrink: 0 }}><Icon size={18} /></div>
      <div>
        <div style={{ fontWeight: 600, fontSize: "14px", marginBottom: "3px" }}>{title}</div>
        <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{desc}</div>
      </div>
    </button>
  );
}

function SevBadges({ a }: { a: { critical: number; high: number; medium: number } }) {
  return (
    <div style={{ display: "flex", gap: "6px" }}>
      {a.critical > 0 && <span style={{ fontSize: "12px", padding: "2px 7px", borderRadius: "4px", background: "#FCEBEB", color: "#A32D2D", fontWeight: 600 }}>C:{a.critical}</span>}
      {a.high > 0 && <span style={{ fontSize: "12px", padding: "2px 7px", borderRadius: "4px", background: "#FAEEDA", color: "#854F0B", fontWeight: 600 }}>H:{a.high}</span>}
      {a.medium > 0 && <span style={{ fontSize: "12px", padding: "2px 7px", borderRadius: "4px", background: "#E6F1FB", color: "#185FA5", fontWeight: 600 }}>M:{a.medium}</span>}
    </div>
  );
}


function AssetsPage({ assets, startDiagnosis, userPlan, loading }: { assets: Asset[]; startDiagnosis: (a: Asset) => void; userPlan: PlanType; loading: boolean }) {
  const canAdd = PLAN_FEATURES[userPlan].maxAssets === Infinity || assets.length < PLAN_FEATURES[userPlan].maxAssets;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: "22px" }}>자산 관리</h2>
        <button onClick={() => canAdd ? alert("자산 추가 기능은 API 연동 후 활성화됩니다.") : alert(`자산 추가 한도(${PLAN_FEATURES[userPlan].maxAssets}개)에 도달했습니다.`)}
          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "14px" }}>
          <Plus size={15} /> 자산 추가
        </button>
      </div>
      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--color-text-tertiary)" }}>로딩 중...</div>
      ) : assets.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--color-text-tertiary)" }}>
          <Server size={48} style={{ margin: "0 auto 16px", display: "block", opacity: 0.3 }} />
          <p style={{ fontSize: "15px", marginBottom: "8px" }}>등록된 자산이 없습니다.</p>
          <p style={{ fontSize: "13px" }}>서버 진단을 시작하려면 자산을 등록하세요.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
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
  const typeStyle = { linux: { bg: "#E1F5EE", color: "#0F6E56", label: "Linux" }, windows: { bg: "#E6F1FB", color: "#185FA5", label: "Windows" }, network: { bg: "#FAEEDA", color: "#854F0B", label: "Network" } }[asset.type];
  const handleCopy = (id: string) => { setCopied(id); setTimeout(() => setCopied(""), 1500); };
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: typeStyle.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Server size={18} style={{ color: typeStyle.color }} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ fontWeight: 600, fontSize: "15px" }}>{asset.name}</span>
            <span style={{ fontSize: "11px", padding: "2px 7px", borderRadius: "12px", background: typeStyle.bg, color: typeStyle.color, fontWeight: 600 }}>{typeStyle.label}</span>
          </div>
          <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{asset.os} · {asset.ip}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {asset.status === "done" && <div style={{ fontWeight: 600, color: scoreColor(asset.score), fontSize: "16px" }}>{asset.score}점</div>}
          <button onClick={() => setScriptOpen(!scriptOpen)} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", padding: "5px 10px", border: `0.5px solid ${scriptOpen ? "var(--color-border-info)" : "var(--color-border-secondary)"}`, borderRadius: "var(--border-radius-md)", background: scriptOpen ? "var(--color-background-info)" : "transparent", color: scriptOpen ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer" }}>
            <Download size={13} /> 스크립트
          </button>
          <button onClick={() => onStart(asset)} style={{ fontSize: "13px", padding: "5px 12px", border: `0.5px solid ${asset.status === "pending" ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "var(--border-radius-md)", background: asset.status === "pending" ? "var(--color-background-info)" : "transparent", color: asset.status === "pending" ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontWeight: asset.status === "pending" ? 600 : 400 }}>
            {asset.status === "pending" ? "진단 시작" : "재진단"}
          </button>
        </div>
      </div>
      {scriptOpen && (
        <div style={{ marginTop: "14px", padding: "14px", background: "var(--color-background-tertiary)", borderRadius: "var(--border-radius-md)", fontSize: "14px" }}>
          <StepRow n="1" title="스크립트 다운로드">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "7px 10px", background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", fontFamily: "var(--font-mono)", fontSize: "13px" }}>
              <span style={{ flex: 1 }}>{script.file}</span>
              <Download size={14} style={{ color: "var(--color-text-info)", cursor: "pointer" }} />
            </div>
          </StepRow>
          <StepRow n="2" title="서버에 전송"><DarkCode color="#34d399" cmd={script.scp(asset.ip)} id="scp" copied={copied} onCopy={handleCopy} /></StepRow>
          <StepRow n="3" title="스크립트 실행 (관리자 권한)"><DarkCode color="#60a5fa" cmd={script.cmd} id="run" copied={copied} onCopy={handleCopy} /></StepRow>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--color-text-secondary)", fontSize: "12px" }}>
            <CheckCircle size={13} style={{ color: "var(--color-text-success)", flexShrink: 0 }} />
            {script.items}개 항목 점검 후 <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-primary)", padding: "2px 6px", borderRadius: "4px" }}>{script.output}</code> 생성
          </div>
        </div>
      )}
      {asset.status === "done" && !scriptOpen && (
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px", paddingTop: "10px", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
          <SevBadges a={asset} />
          <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginLeft: "auto" }}>최근 진단: {asset.lastScan}</span>
        </div>
      )}
    </div>
  );
}

function StepRow({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
      <div style={{ width: "22px", height: "22px", borderRadius: "50%", background: "var(--color-background-info)", color: "var(--color-text-info)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 600, flexShrink: 0, marginTop: "1px" }}>{n}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "5px" }}>{title}</div>
        {children}
      </div>
    </div>
  );
}

function DarkCode({ color, cmd, id, copied, onCopy }: { color: string; cmd: string; id: string; copied: string; onCopy: (id: string) => void }) {
  return (
    <div style={{ position: "relative", fontFamily: "var(--font-mono)", padding: "8px 32px 8px 10px", background: "#111827", color, borderRadius: "var(--border-radius-md)", fontSize: "13px", wordBreak: "break-all" }}>
      {cmd}
      <button onClick={() => onCopy(id)} style={{ position: "absolute", right: "8px", top: "8px", border: "none", background: "none", cursor: "pointer", color: copied === id ? "#34d399" : color, padding: 0 }}>
        {copied === id ? <CheckCircle size={14} /> : <Copy size={14} />}
      </button>
    </div>
  );
}


function DiagnosisPage({ step, setStep, asset, setAsset, onUpload, analyzing, progress, setPage, userPlan, assets }: {
  step: number; setStep: (s: number) => void; asset: Asset | null;
  setAsset: (a: Asset | null) => void; onUpload: () => void;
  analyzing: boolean; progress: number; setPage: (p: string) => void; userPlan: PlanType; assets: Asset[];
}) {
  const STEPS = ["자산 선택", "스크립트", "결과 업로드", "AI 분석", "완료"];
  return (
    <div>
      <h2 style={{ margin: "0 0 24px", fontWeight: 600, fontSize: "22px" }}>서버 진단</h2>
      <div style={{ display: "flex", alignItems: "flex-start", marginBottom: "28px" }}>
        {STEPS.map((s, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", flex: 1 }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "6px" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "50%",
                border: `2px solid ${i <= step ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`,
                background: i < step ? "var(--color-background-info)" : "var(--color-background-primary)",
                display: "flex", alignItems: "center", justifyContent: "center" }}>
                {i < step ? <CheckCircle size={15} style={{ color: "var(--color-text-info)" }} />
                  : <span style={{ fontSize: "13px", fontWeight: 600, color: i === step ? "var(--color-text-info)" : "var(--color-text-tertiary)" }}>{i + 1}</span>}
              </div>
              <span style={{ fontSize: "11px", color: i <= step ? "var(--color-text-info)" : "var(--color-text-tertiary)", fontWeight: i === step ? 600 : 400, textAlign: "center", whiteSpace: "nowrap" }}>{s}</span>
            </div>
            {i < STEPS.length - 1 && <div style={{ flex: 1, height: "2px", background: i < step ? "var(--color-border-info)" : "var(--color-border-tertiary)", margin: "0 6px", marginBottom: "22px" }} />}
          </div>
        ))}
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
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "22px" }}>
      <div style={{ fontWeight: 600, fontSize: "16px", marginBottom: "6px" }}>진단 대상 자산 선택</div>
      <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "16px" }}>자산 유형에 맞는 스크립트를 자동으로 안내합니다.</div>
      {assets.length === 0 ? (
        <div style={{ textAlign: "center", padding: "20px", color: "var(--color-text-tertiary)", fontSize: "14px" }}>
          등록된 자산이 없습니다.
        </div>
      ) : (
        assets.map((a) => (
        <button key={a.id} onClick={() => onSelect(a)} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", width: "100%", marginBottom: "8px", textAlign: "left" }}>
          <Server size={16} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: "14px" }}>{a.name}</div>
            <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{a.os} · {a.ip}</div>
          </div>
          {a.status === "done" ? <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>최근: {a.lastScan}</span> : <span style={{ fontSize: "12px", padding: "2px 8px", background: "var(--color-background-warning)", color: "var(--color-text-warning)", borderRadius: "4px" }}>미진단</span>}
          <ChevronRight size={15} style={{ color: "var(--color-text-tertiary)" }} />
        </button>
      )))}
    </div>
  );
}

function DiagStep1({ asset, onNext }: { asset: Asset; onNext: () => void }) {
  const script = SCRIPTS[asset.type];
  const [copied, setCopied] = useState("");
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "22px" }}>
      <div style={{ fontWeight: 600, fontSize: "16px", marginBottom: "4px" }}>스크립트 다운로드 — <span style={{ color: "var(--color-text-info)" }}>{asset.name}</span></div>
      <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "20px" }}>{asset.type === "linux" ? "Linux 서버용" : "Windows Server용"} · {script.items}개 항목</div>
      <StepRow n="1" title="스크립트 파일 다운로드">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px 12px", background: "var(--color-background-tertiary)", borderRadius: "var(--border-radius-md)", fontFamily: "var(--font-mono)", fontSize: "13px" }}>
          <span style={{ flex: 1 }}>{script.file}</span>
          <button style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", padding: "3px 8px", border: "0.5px solid var(--color-border-info)", borderRadius: "4px", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600 }}><Download size={12} /> 다운로드</button>
        </div>
      </StepRow>
      <StepRow n="2" title="서버에 전송"><DarkCode color="#34d399" cmd={script.scp(asset.ip)} id="scp" copied={copied} onCopy={(id) => { setCopied(id); setTimeout(() => setCopied(""), 1500); }} /></StepRow>
      <StepRow n="3" title="실행 (관리자 권한)"><DarkCode color="#60a5fa" cmd={script.cmd} id="run" copied={copied} onCopy={(id) => { setCopied(id); setTimeout(() => setCopied(""), 1500); }} /></StepRow>
      <StepRow n="4" title="결과 파일 확인">
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--color-text-secondary)" }}>
          <CheckCircle size={14} style={{ color: "var(--color-text-success)", flexShrink: 0 }} />
          <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-tertiary)", padding: "2px 6px", borderRadius: "4px" }}>{script.output}</code> 파일 생성 확인
        </div>
      </StepRow>
      <button onClick={onNext} style={{ marginTop: "16px", width: "100%", padding: "12px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "15px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
        실행 완료 · 결과 파일 업로드로 이동 <ChevronRight size={16} />
      </button>
    </div>
  );
}

function DiagStep2({ asset, onUpload }: { asset: Asset; onUpload: () => void }) {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<{ name: string } | null>(null);
  const script = SCRIPTS[asset.type];
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "22px" }}>
      <div style={{ fontWeight: 600, fontSize: "16px", marginBottom: "6px" }}>결과 파일 업로드</div>
      <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "18px" }}>스크립트 실행 후 생성된 <code style={{ fontFamily: "var(--font-mono)", background: "var(--color-background-tertiary)", padding: "2px 6px", borderRadius: "4px" }}>{script.output}</code> 파일을 업로드하세요</div>
      <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); setFile({ name: (e.dataTransfer.files[0] as any)?.name || script.output }); }} onClick={() => { if (!file) setFile({ name: script.output }); }} style={{ border: `2px dashed ${dragging ? "var(--color-border-info)" : "var(--color-border-secondary)"}`, borderRadius: "var(--border-radius-lg)", padding: "32px 18px", textAlign: "center", cursor: "pointer", background: dragging ? "var(--color-background-info)" : "transparent", marginBottom: "14px" }}>
        {file ? (
          <div><CheckCircle size={30} style={{ color: "var(--color-text-success)", margin: "0 auto 10px", display: "block" }} /><div style={{ fontWeight: 600, fontSize: "15px", marginBottom: "3px" }}>{file.name}</div><div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>파일 선택 완료</div></div>
        ) : (
          <div><Upload size={30} style={{ color: "var(--color-text-tertiary)", margin: "0 auto 10px", display: "block" }} /><div style={{ fontWeight: 600, fontSize: "15px", marginBottom: "6px" }}>파일을 드래그하거나 클릭하여 선택</div><div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>.json · 최대 100MB</div></div>
        )}
      </div>
      <div style={{ display: "flex", gap: "8px", fontSize: "13px", color: "var(--color-text-secondary)", background: "var(--color-background-secondary)", padding: "10px 12px", borderRadius: "var(--border-radius-md)", marginBottom: "16px" }}>
        <Info size={14} style={{ color: "var(--color-text-info)", flexShrink: 0, marginTop: "2px" }} />
        분석 완료 즉시 파기 · TLS 1.3 암호화 전송
      </div>
      <button onClick={onUpload} disabled={!file} style={{ width: "100%", padding: "12px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: file ? "var(--color-background-info)" : "var(--color-background-tertiary)", color: file ? "var(--color-text-info)" : "var(--color-text-tertiary)", cursor: file ? "pointer" : "not-allowed", fontWeight: 600, fontSize: "15px" }}>
        AI 분석 시작
      </button>
    </div>
  );
}

function DiagStep3({ progress }: { progress: number }) {
  const msg = progress < 20 ? "파일 파싱 및 데이터 검증 중..." : progress < 40 ? "647개 항목 취약점 분류 중..." : progress < 60 ? "KISA 기술적 취약점 가이드 매핑 중..." : progress < 80 ? "ISMS-P 통제항목 연계 분석 중..." : "AI 분석 보고서 생성 중...";
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "48px 24px", textAlign: "center" }}>
      <div style={{ width: "56px", height: "56px", borderRadius: "50%", background: "var(--color-background-info)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 18px" }}><Activity size={26} style={{ color: "var(--color-text-info)" }} /></div>
      <div style={{ fontWeight: 600, fontSize: "20px", marginBottom: "6px" }}>AI 분석 진행 중</div>
      <div style={{ fontSize: "14px", color: "var(--color-text-secondary)", marginBottom: "28px" }}>{msg}</div>
      <div style={{ background: "var(--color-background-secondary)", borderRadius: "6px", height: "8px", maxWidth: "420px", margin: "0 auto 10px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${progress}%`, background: "var(--color-background-info)", borderRadius: "6px", transition: "width 0.08s linear" }} />
      </div>
      <div style={{ fontSize: "14px", color: "var(--color-text-tertiary)" }}>{Math.round(progress)}%</div>
    </div>
  );
}

function DiagStep4({ asset, setPage, userPlan }: { asset: Asset | null; setPage: (p: string) => void; userPlan: PlanType }) {
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "36px 24px", textAlign: "center" }}>
      <CheckCircle size={44} style={{ color: "var(--color-text-success)", margin: "0 auto 14px", display: "block" }} />
      <div style={{ fontWeight: 600, fontSize: "20px", marginBottom: "8px" }}>분석 완료</div>
      <div style={{ fontSize: "14px", color: "var(--color-text-secondary)", marginBottom: "24px" }}>{asset?.name || "prod-web-01"} · 보안 점수 <strong style={{ color: "#E24B4A" }}>58점</strong></div>
      <div style={{ display: "flex", justifyContent: "center", gap: "10px", marginBottom: "28px" }}>
        {([["치명", 3, "#FCEBEB", "#A32D2D"], ["높음", 5, "#FAEEDA", "#854F0B"], ["보통", 8, "#E6F1FB", "#185FA5"], ["낮음", 4, "#EAF3DE", "#3B6D11"]] as [string, number, string, string][]).map(([l, v, bg, c]) => (
          <div key={l} style={{ padding: "8px 14px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
            <div style={{ fontWeight: 600, color: c, fontSize: "18px" }}>{v}</div>
            <div style={{ fontSize: "12px", color: c }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: "12px" }}>
        <button onClick={() => setPage("report")} style={{ padding: "12px 28px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "16px", display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <FileText size={16} /> 상세 보고서 보기
        </button>
        {hasFeature(userPlan, "pdfDownload") && (
          <button style={{ padding: "12px 28px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", color: "var(--color-text-secondary)", cursor: "pointer", fontWeight: 600, fontSize: "16px", display: "inline-flex", alignItems: "center", gap: "8px" }}>
            <Download size={16} /> PDF 다운로드
          </button>
        )}
      </div>
    </div>
  );
}


function ReportPage({ vulns, assets, userPlan }: { vulns: Vuln[]; assets: Asset[]; userPlan: PlanType }) {
  const [tab, setTab] = useState("summary");
  const TABS = [
    { id: "summary", label: "총평", Icon: Shield },
    { id: "detail", label: "상세 분석", Icon: List },
    { id: "matrix", label: "매트릭스·차트", Icon: BarChart2 },
  ];
  const latestAsset = assets.find(a => a.status === "done");
  return (
    <div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 22px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginBottom: "4px" }}>CERT Security Lab · 기술적 취약점 분석 보고서</div>
          <h2 style={{ margin: "0 0 4px", fontWeight: 600, fontSize: "20px" }}>
            {latestAsset ? `${latestAsset.name} 취약점 진단 결과` : "진단 결과 없음"}
          </h2>
          {latestAsset && (
            <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>진단일: {latestAsset.lastScan} · {latestAsset.os} · {latestAsset.ip}</div>
          )}
        </div>
        <button style={{ display: "flex", alignItems: "center", gap: "5px", padding: "7px 12px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", fontSize: "13px" }}><Download size={14} /> PDF</button>
      </div>
      {!latestAsset ? (
        <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--color-text-tertiary)" }}>
          <FileText size={48} style={{ margin: "0 auto 16px", display: "block", opacity: 0.3 }} />
          <p style={{ fontSize: "15px", marginBottom: "8px" }}>진단 결과가 없습니다.</p>
          <p style={{ fontSize: "13px" }}>서버 진단을 완료하면 보고서가 생성됩니다.</p>
        </div>
      ) : (
        <>
          <div style={{ display: "flex", gap: "3px", background: "var(--color-background-secondary)", padding: "5px", borderRadius: "var(--border-radius-lg)", width: "fit-content", marginBottom: "16px" }}>
            {TABS.map(({ id, label, Icon }) => (
              <button key={id} onClick={() => setTab(id)} style={{ display: "flex", alignItems: "center", gap: "5px", padding: "8px 13px", border: "none", borderRadius: "var(--border-radius-md)", background: tab === id ? "var(--color-background-primary)" : "transparent", color: tab === id ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "14px", fontWeight: tab === id ? 600 : 400 }}>
                <Icon size={14} /> {label}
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
  const gradeColor = score >= 90 ? "#639922" : score >= 80 ? "#378ADD" : score >= 70 ? "#EF9F27" : score >= 60 ? "#EF9F27" : "#E24B4A";
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "22px", display: "flex", gap: "18px", alignItems: "center" }}>
        <svg width="96" height="96" viewBox="0 0 86 86" style={{ flexShrink: 0 }}>
          <circle cx="43" cy="43" r={r} fill="none" stroke="#FCEBEB" strokeWidth="8" />
          <circle cx="43" cy="43" r={r} fill="none" stroke={gradeColor} strokeWidth="8" strokeDasharray={`${filled} ${c - filled}`} strokeDashoffset={c * 0.25} strokeLinecap="round" transform="rotate(-90 43 43)" />
          <text x="43" y="46" textAnchor="middle" style={{ fontSize: "20px", fontWeight: 600, fill: gradeColor }}>{score}</text>
          <text x="43" y="57" textAnchor="middle" style={{ fontSize: "10px", fill: "#888" }}>/ 100</text>
        </svg>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: "18px", marginBottom: "6px" }}>보안 등급: <span style={{ color: gradeColor }}>{grade}</span></div>
          <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", lineHeight: "1.7", marginBottom: "12px" }}>
            총 {vulns.length}개 취약점 발견. 치명 {critical.length}건 즉각 조치 필요.
          </div>
          <div style={{ display: "flex", gap: "8px" }}>
            {([["치명", critical.length, "#FCEBEB", "#A32D2D"], ["높음", high.length, "#FAEEDA", "#854F0B"], ["보통", medium.length, "#E6F1FB", "#185FA5"], ["낮음", low.length, "#EAF3DE", "#3B6D11"]] as [string, number, string, string][]).map(([l, v, bg, c]) => (
              <div key={l} style={{ padding: "5px 12px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
                <div style={{ fontWeight: 600, color: c, fontSize: "16px" }}>{v}</div>
                <div style={{ fontSize: "11px", color: c }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {vulns.length > 0 && (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
          <div style={{ fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}>즉시 조치 필요 — 치명 항목</div>
          {critical.map((v) => (
            <div key={v.id} style={{ display: "flex", gap: "12px", padding: "10px 0", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "flex-start" }}>
              <AlertCircle size={15} style={{ color: "#E24B4A", flexShrink: 0, marginTop: "3px" }} />
              <div>
                <div style={{ fontSize: "14px", fontWeight: 600 }}>{v.item}</div>
                <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginTop: "3px", fontFamily: "var(--font-mono)" }}>{v.id} · ISMS-P {v.isms} · {v.fix}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TabDetail({ vulns }: { vulns: Vuln[] }) {
  const [filter, setFilter] = useState("ALL");
  const filtered = filter === "ALL" ? vulns : vulns.filter((v) => v.severity === filter);
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
      <div style={{ display: "flex", gap: "6px", marginBottom: "14px", flexWrap: "wrap" }}>
        {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} style={{ padding: "4px 12px", border: `0.5px solid ${filter === s ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "20px", background: filter === s ? "var(--color-background-info)" : "transparent", color: filter === s ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "13px", fontWeight: filter === s ? 600 : 400 }}>
            {s === "ALL" ? `전체 (${vulns.length})` : `${SEV[s as keyof typeof SEV]?.label} (${vulns.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "30px", color: "var(--color-text-tertiary)" }}>표시할 취약점이 없습니다.</div>
      ) : (
        filtered.map((v) => {
          const s = SEV[v.severity];
          return (
            <div key={v.id} style={{ display: "flex", gap: "12px", padding: "11px 0", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "flex-start" }}>
              <span style={{ flexShrink: 0, padding: "3px 8px", borderRadius: "4px", background: s.light, color: s.color, fontSize: "11px", fontWeight: 600, minWidth: "32px", textAlign: "center", marginTop: "2px" }}>{s.label}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "14px", fontWeight: 600, marginBottom: "3px" }}>{v.item}</div>
                <div style={{ display: "flex", gap: "8px", fontSize: "12px", color: "var(--color-text-secondary)", flexWrap: "wrap" }}>
                  <span style={{ fontFamily: "var(--font-mono)" }}>{v.id}</span><span>·</span><span>{v.category}</span><span>·</span><span>ISMS-P {v.isms}</span>
                  <span style={{ padding: "1px 6px", borderRadius: "4px", background: v.status === "조치완료" ? "#EAF3DE" : "#FCEBEB", color: v.status === "조치완료" ? "#3B6D11" : "#A32D2D" }}>{v.status}</span>
                </div>
                <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", fontFamily: "var(--font-mono)", marginTop: "3px" }}>→ {v.fix}</div>
              </div>
            </div>
          );
        })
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
      <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--color-text-tertiary)" }}>
        <BarChart2 size={48} style={{ margin: "0 auto 16px", display: "block", opacity: 0.3 }} />
        <p style={{ fontSize: "15px" }}>차트 데이터가 없습니다.</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
        <div style={{ fontWeight: 600, marginBottom: "10px", fontSize: "15px" }}>카테고리별 취약점 분포</div>
        <div style={{ display: "flex", gap: "12px", marginBottom: "10px", flexWrap: "wrap" }}>
          {[["치명", "#E24B4A"], ["높음", "#EF9F27"], ["보통", "#378ADD"], ["낮음", "#639922"]].map(([l, c]) => (
            <span key={l as string} style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "13px", color: "var(--color-text-secondary)" }}>
              <span style={{ width: "11px", height: "11px", borderRadius: "3px", background: c, display: "inline-block" }} />{l}
            </span>
          ))}
        </div>
        {catData.length > 0 && (
          <div style={{ width: "100%", height: "200px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ fontSize: "13px" }} />
                <Bar dataKey="CRITICAL" stackId="a" fill="#E24B4A" name="치명" />
                <Bar dataKey="HIGH" stackId="a" fill="#EF9F27" name="높음" />
                <Bar dataKey="MEDIUM" stackId="a" fill="#378ADD" name="보통" />
                <Bar dataKey="LOW" stackId="a" fill="#639922" name="낮음" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px", display: "flex", gap: "18px", alignItems: "center" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}>심각도별 분포 (총 {vulns.length}건)</div>
          {[["치명", sevCounts.CRITICAL, "#E24B4A"], ["높음", sevCounts.HIGH, "#EF9F27"], ["보통", sevCounts.MEDIUM, "#378ADD"], ["낮음", sevCounts.LOW, "#639922"]].map(([name, value, color]) => (
            <div key={name as string} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: color, flexShrink: 0 }} />
              <span style={{ fontSize: "13px", minWidth: "36px" }}>{name}</span>
              <div style={{ flex: 1, height: "6px", background: "var(--color-background-secondary)", borderRadius: "3px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${vulns.length > 0 ? ((value as number) / vulns.length) * 100 : 0}%`, background: color, borderRadius: "3px" }} />
              </div>
              <span style={{ fontSize: "13px", color: "var(--color-text-secondary)", minWidth: "30px" }}>{value}건</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


function BillingPage({ userPlan }: { userPlan: PlanType }) {
  const plans: { id: PlanType; name: string; price: string; desc: string; features: string[]; icon: any; color: string; bg: string }[] = [
    { id: "FREE", name: "Free", price: "₩0", desc: "개인 사용자", features: ["진단 월 1회", "자산 최대 3개", "AI 분석", "PDF 다운로드"], icon: Shield, color: "#9CA3AF", bg: "#F3F4F6" },
    { id: "STANDARD", name: "Standard", price: "₩29,000/월", desc: "중소기업", features: ["진단 무제한", "자산 무제한", "AI 분석", "운영명세서", "Gap 분석", "고급 보고서"], icon: Star, color: "#3B82F6", bg: "#DBEAFE" },
    { id: "PREMIUM", name: "Premium", price: "₩79,000/월", desc: "대기업", features: ["모든 Standard 기능", "제로데이 스캔", "API 접근", "우선 지원", "전용 관리자"], icon: Crown, color: "#F59E0B", bg: "#FEF3C7" },
  ];

  return (
    <div>
      <h2 style={{ margin: "0 0 24px", fontWeight: 600, fontSize: "22px" }}>요금제</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "16px", marginBottom: "24px" }}>
        {plans.map((p) => {
          const isCurrent = userPlan === p.id;
          const Icon = p.icon;
          return (
            <div key={p.id} style={{ background: "var(--color-background-primary)", border: `2px solid ${isCurrent ? p.color : "var(--color-border-tertiary)"}`, borderRadius: "var(--border-radius-lg)", padding: "24px", position: "relative" }}>
              {isCurrent && <div style={{ position: "absolute", top: "12px", right: "12px", padding: "3px 10px", borderRadius: "12px", background: p.bg, color: p.color, fontSize: "12px", fontWeight: 600 }}>현재 플랜</div>}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                <div style={{ padding: "8px", background: p.bg, borderRadius: "10px" }}><Icon size={20} style={{ color: p.color }} /></div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "18px" }}>{p.name}</div>
                  <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{p.desc}</div>
                </div>
              </div>
              <div style={{ fontSize: "28px", fontWeight: 600, color: p.color, marginBottom: "16px" }}>{p.price}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "20px" }}>
                {p.features.map((f) => (
                  <div key={f} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "var(--color-text-secondary)" }}>
                    <CheckCircle size={14} style={{ color: p.color, flexShrink: 0 }} />{f}
                  </div>
                ))}
              </div>
              {!isCurrent && (
                <button style={{ width: "100%", padding: "10px", border: `0.5px solid ${p.color}`, borderRadius: "var(--border-radius-md)", background: p.bg, color: p.color, cursor: "pointer", fontWeight: 600, fontSize: "15px" }}>
                  {userPlan === "FREE" && p.id === "STANDARD" ? "업그레이드" : "변경"}
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "20px" }}>
        <div style={{ fontWeight: 600, fontSize: "16px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}><CreditCard size={16} style={{ color: "var(--color-text-info)" }} /> 결제 내역</div>
        <div style={{ fontSize: "14px", color: "var(--color-text-secondary)" }}>결제 내역이 없습니다.</div>
      </div>
    </div>
  );
}

function AdminDashboardPage({ stats, diagnoses }: { stats: any; diagnoses: AdminDiagnosis[] }) {
  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontWeight: 600, fontSize: "22px" }}>관리 대시보드</h2>
      {stats ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "12px", marginBottom: "18px" }}>
          {[
            { label: "총 사용자", value: stats.totalUsers?.toString() || "0", sub: `활성 ${stats.activeUsers || 0}`, color: "var(--color-text-primary)", icon: Users },
            { label: "통제항목", value: stats.controls?.total?.toString() || "0", sub: `이행률 ${stats.controls?.avgImplRate || 0}%`, color: "var(--color-text-info)", icon: Server },
            { label: "진단 보고서", value: stats.totalReports?.toString() || "0", sub: `대기 ${stats.pendingPayments || 0}`, color: "var(--color-text-success)", icon: Activity },
            { label: "수익 (누적)", value: `₩${(stats.totalRevenue || 0).toLocaleString()}`, sub: "승인 결제 기준", color: "var(--color-text-warning)", icon: TrendingUp },
          ].map((s) => (
            <div key={s.label} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", padding: "18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                <div style={{ padding: "8px", background: "var(--color-background-info)", borderRadius: "8px" }}><s.icon size={16} style={{ color: "var(--color-text-info)" }} /></div>
                <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{s.label}</div>
              </div>
              <div style={{ fontSize: "26px", fontWeight: 600, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginTop: "4px" }}>{s.sub}</div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--color-text-tertiary)" }}>로딩 중...</div>
      )}
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px", marginTop: "14px" }}>
        <div style={{ fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}>최근 진단 내역</div>
        {diagnoses.length === 0 ? (
          <div style={{ textAlign: "center", padding: "20px", color: "var(--color-text-tertiary)" }}>진단 내역이 없습니다.</div>
        ) : (
          diagnoses.slice(0, 5).map((d) => (
            <div key={d.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "var(--color-background-info)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <span style={{ fontSize: "13px", color: "var(--color-text-info)", fontWeight: 600 }}>{d.user.charAt(0)}</span>
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: "14px" }}>{d.asset}</div>
                <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{d.user} · {d.type} · {d.date}</div>
              </div>
              {d.score !== null ? (
                <div style={{ fontWeight: 600, color: scoreColor(d.score), fontSize: "16px" }}>{d.score}점</div>
              ) : (
                <span style={{ fontSize: "12px", padding: "3px 8px", background: "var(--color-background-warning)", color: "var(--color-text-warning)", borderRadius: "4px" }}>대기중</span>
              )}
            </div>
          ))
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
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: "22px" }}>사용자 관리</h2>
      </div>
      <div style={{ display: "flex", gap: "10px", marginBottom: "16px" }}>
        <div style={{ flex: 1, position: "relative" }}>
          <Search size={16} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--color-text-tertiary)" }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="이름 또는 이메일 검색..." style={{ width: "100%", paddingLeft: "32px", boxSizing: "border-box", fontSize: "14px", padding: "10px 10px 10px 32px" }} />
        </div>
        <div style={{ display: "flex", gap: "3px", background: "var(--color-background-secondary)", padding: "3px", borderRadius: "var(--border-radius-md)" }}>
          {["ALL", "ADMIN", "USER"].map((r) => (
            <button key={r} onClick={() => setRoleFilter(r)} style={{ padding: "5px 12px", border: "none", borderRadius: "var(--border-radius-md)", background: roleFilter === r ? "var(--color-background-primary)" : "transparent", color: roleFilter === r ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "13px", fontWeight: roleFilter === r ? 600 : 400 }}>
              {r === "ALL" ? "전체" : r}
            </button>
          ))}
        </div>
      </div>
      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", color: "var(--color-text-tertiary)" }}>사용자가 없습니다.</div>
      ) : (
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr 80px 80px 90px 70px", gap: "0 10px", padding: "10px 16px", background: "var(--color-background-secondary)", fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600 }}>
            <span>이름</span><span>이메일</span><span>역할</span><span>플랜</span><span>최근접속</span><span>상태</span>
          </div>
          {filtered.map((u) => (
            <div key={u.id} style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr 80px 80px 90px 70px", gap: "0 10px", padding: "12px 16px", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: u.status === "suspended" ? "#FCEBEB" : "var(--color-background-info)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span style={{ fontSize: "12px", color: u.status === "suspended" ? "#A32D2D" : "var(--color-text-info)", fontWeight: 600 }}>{u.name.charAt(0)}</span>
                </div>
                <span style={{ fontWeight: 600, fontSize: "14px" }}>{u.name}</span>
              </div>
              <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{u.email}</span>
              <span style={{ fontSize: "12px", padding: "2px 6px", borderRadius: "4px", background: u.role === "ADMIN" ? "#FCEBEB" : "var(--color-background-secondary)", color: u.role === "ADMIN" ? "#A32D2D" : "var(--color-text-secondary)", fontWeight: 600, textAlign: "center" }}>{u.role}</span>
              <span style={{ fontSize: "12px", padding: "2px 6px", borderRadius: "4px", background: u.plan === "PREMIUM" ? "#FAEEDA" : u.plan === "STANDARD" ? "#E6F1FB" : "var(--color-background-secondary)", color: u.plan === "PREMIUM" ? "#854F0B" : u.plan === "STANDARD" ? "#185FA5" : "var(--color-text-tertiary)", fontWeight: 600, textAlign: "center" }}>{u.plan}</span>
              <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>{u.lastLogin || "—"}</span>
              <span style={{ fontSize: "12px", padding: "2px 6px", borderRadius: "4px", background: u.status === "active" ? "#EAF3DE" : "#FCEBEB", color: u.status === "active" ? "#3B6D11" : "#A32D2D", fontWeight: 600, textAlign: "center" }}>
                {u.status === "active" ? "활성" : "정지"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminDiagnosesPage({ diagnoses }: { diagnoses: AdminDiagnosis[] }) {
  const [filter, setFilter] = useState("ALL");
  const filtered = filter === "ALL" ? diagnoses : diagnoses.filter((d) => d.status === filter);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: "22px" }}>진단 현황</h2>
        <div style={{ display: "flex", gap: "3px", background: "var(--color-background-secondary)", padding: "3px", borderRadius: "var(--border-radius-md)" }}>
          {["ALL", "completed", "pending"].map((s) => (
            <button key={s} onClick={() => setFilter(s)} style={{ padding: "5px 12px", border: "none", borderRadius: "var(--border-radius-md)", background: filter === s ? "var(--color-background-primary)" : "transparent", color: filter === s ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "13px", fontWeight: filter === s ? 600 : 400 }}>
              {s === "ALL" ? "전체" : s === "completed" ? "완료" : "대기중"}
            </button>
          ))}
        </div>
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "44px 1fr 1fr 80px 90px 60px 80px", gap: "0 10px", padding: "10px 16px", background: "var(--color-background-secondary)", fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600 }}>
          <span>ID</span><span>사용자</span><span>자산</span><span>유형</span><span>진단일</span><span>점수</span><span>상태</span>
        </div>
        {filtered.map((d) => (
          <div key={d.id} style={{ display: "grid", gridTemplateColumns: "44px 1fr 1fr 80px 90px 60px 80px", gap: "0 10px", padding: "12px 16px", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "center" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--color-text-tertiary)" }}>{d.id}</span>
            <span style={{ fontWeight: 600, fontSize: "14px" }}>{d.user}</span>
            <span style={{ fontSize: "14px", fontFamily: "var(--font-mono)" }}>{d.asset}</span>
            <span style={{ fontSize: "12px", padding: "2px 6px", borderRadius: "4px", background: d.type === "Linux" ? "#E1F5EE" : "#E6F1FB", color: d.type === "Linux" ? "#0F6E56" : "#185FA5", fontWeight: 600, textAlign: "center" }}>{d.type}</span>
            <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>{d.date}</span>
            {d.score !== null ? (
              <span style={{ fontWeight: 600, color: scoreColor(d.score), fontSize: "15px" }}>{d.score}</span>
            ) : (
              <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>—</span>
            )}
            <span style={{ fontSize: "12px", padding: "3px 8px", borderRadius: "4px", background: d.status === "completed" ? "#EAF3DE" : "#FAEEDA", color: d.status === "completed" ? "#3B6D11" : "#854F0B", fontWeight: 600, textAlign: "center" }}>
              {d.status === "completed" ? "완료" : "대기중"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminSettingsPage() {
  const [saved, setSaved] = useState(false);
  const handleSave = () => { setSaved(true); setTimeout(() => setSaved(false), 2000); };
  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontWeight: 600, fontSize: "22px" }}>시스템 설정</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "20px" }}>
          <div style={{ fontWeight: 600, marginBottom: "14px", fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}><Settings size={16} style={{ color: "var(--color-text-info)" }} /> 일반 설정</div>
          {[
            { label: "서비스 이름", value: "CERT Security Lab · SecuAudit", type: "text" },
            { label: "관리자 이메일", value: "admin@certlab.kr", type: "email" },
            { label: "최대 업로드 크기 (MB)", value: "100", type: "number" },
          ].map((f) => (
            <div key={f.label} style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "5px" }}>{f.label}</label>
              <input defaultValue={f.value} type={f.type} style={{ width: "100%", maxWidth: "440px", boxSizing: "border-box", fontSize: "14px", padding: "8px" }} />
            </div>
          ))}
        </div>
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "20px" }}>
          <div style={{ fontWeight: 600, marginBottom: "14px", fontSize: "16px", display: "flex", alignItems: "center", gap: "8px" }}><TrendingUp size={16} style={{ color: "var(--color-text-warning)" }} /> 플랜 설정</div>
          {[
            { label: "FREE 진단 제한", value: "1" },
            { label: "STANDARD 진단 제한", value: "무제한" },
            { label: "PREMIUM 진단 제한", value: "무제한" },
          ].map((f) => (
            <div key={f.label} style={{ marginBottom: "12px" }}>
              <label style={{ display: "block", fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "5px" }}>{f.label}</label>
              <input defaultValue={f.value} style={{ width: "100%", maxWidth: "440px", boxSizing: "border-box", fontSize: "14px", padding: "8px" }} />
            </div>
          ))}
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={handleSave} style={{ padding: "10px 24px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: saved ? "#639922" : "var(--color-background-info)", color: saved ? "#fff" : "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "15px" }}>
            {saved ? "저장 완료!" : "설정 저장"}
          </button>
        </div>
      </div>
    </div>
  );
}
