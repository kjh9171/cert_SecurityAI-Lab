'use client';

import { useState, useEffect } from "react";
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

const ASSETS_DATA = [
  { id: 1, name: "prod-web-01", type: "linux" as const, os: "CentOS 7.9", ip: "192.168.1.100", lastScan: "2026-05-15", score: 58, status: "done" as const, critical: 3, high: 5, medium: 8, low: 4 },
  { id: 2, name: "prod-db-01", type: "linux" as const, os: "Ubuntu 22.04 LTS", ip: "192.168.1.101", lastScan: "2026-05-14", score: 72, status: "done" as const, critical: 1, high: 3, medium: 6, low: 7 },
  { id: 3, name: "win-ad-01", type: "windows" as const, os: "Windows Server 2019", ip: "192.168.1.50", lastScan: null, score: null, status: "pending" as const, critical: 0, high: 0, medium: 0, low: 0 },
];

const VULNS = [
  { id: "LNX-ACCT-001", category: "계정관리", severity: "CRITICAL" as const, item: "root 계정 비밀번호 복잡성 미흡", isms: "2.2.1", status: "미조치" as const, fix: "minlen=8, ucredit=-1 설정" },
  { id: "LNX-NET-003", category: "네트워크", severity: "CRITICAL" as const, item: "SSH root 로그인 허용", isms: "2.4.2", status: "미조치" as const, fix: "PermitRootLogin no 설정" },
  { id: "LNX-ACCT-004", category: "계정관리", severity: "CRITICAL" as const, item: "패스워드 최대 사용기간 미설정", isms: "2.2.1", status: "미조치" as const, fix: "PASS_MAX_DAYS 90 설정" },
  { id: "LNX-SERV-001", category: "서비스", severity: "HIGH" as const, item: "불필요 서비스 실행 (telnet·ftp)", isms: "4.1.1", status: "미조치" as const, fix: "systemctl disable telnet vsftpd" },
  { id: "LNX-ACCT-003", category: "계정관리", severity: "HIGH" as const, item: "계정 잠금 정책 미설정", isms: "2.1.1", status: "미조치" as const, fix: "pam_faillock 모듈 설정" },
  { id: "LNX-LOG-002", category: "로그관리", severity: "MEDIUM" as const, item: "감사 로그(auditd) 미설정", isms: "2.9.1", status: "미조치" as const, fix: "auditd 서비스 활성화 및 규칙 설정" },
  { id: "LNX-FILE-001", category: "파일권한", severity: "MEDIUM" as const, item: "/etc/shadow 권한 과다 (644)", isms: "3.1.1", status: "조치완료" as const, fix: "chmod 000 /etc/shadow" },
  { id: "LNX-NET-001", category: "네트워크", severity: "MEDIUM" as const, item: "방화벽 기본 차단 정책 미설정", isms: "2.4.1", status: "미조치" as const, fix: "iptables -P INPUT DROP" },
  { id: "LNX-SERV-003", category: "서비스", severity: "LOW" as const, item: "HTTP 서버 버전 정보 노출", isms: "4.1.2", status: "조치완료" as const, fix: "ServerTokens Prod 설정" },
  { id: "LNX-LOG-001", category: "로그관리", severity: "LOW" as const, item: "로그 보존 기간 미흡 (7일)", isms: "2.9.1", status: "미조치" as const, fix: "logrotate 보존기간 90일로 변경" },
];

const CAT_DATA = [
  { name: "계정관리", CRITICAL: 2, HIGH: 1, MEDIUM: 0, LOW: 0 },
  { name: "네트워크", CRITICAL: 1, HIGH: 0, MEDIUM: 1, LOW: 0 },
  { name: "서비스", CRITICAL: 0, HIGH: 1, MEDIUM: 0, LOW: 1 },
  { name: "로그관리", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 1 },
  { name: "파일권한", CRITICAL: 0, HIGH: 0, MEDIUM: 1, LOW: 0 },
];

const SEV_DATA = [
  { name: "치명", value: 3, color: "#E24B4A" },
  { name: "높음", value: 5, color: "#EF9F27" },
  { name: "보통", value: 8, color: "#378ADD" },
  { name: "낮음", value: 4, color: "#639922" },
];

const ISMS_SUMMARY = [
  { control: "2.1.1", title: "정책의 유지관리", total: 3, pass: 1 },
  { control: "2.2.1", title: "주요 직무자 지정", total: 4, pass: 0 },
  { control: "2.4.1", title: "네트워크 접근", total: 4, pass: 2 },
  { control: "2.4.2", title: "원격접근 통제", total: 3, pass: 0 },
  { control: "2.9.1", title: "로그 및 접속기록 관리", total: 5, pass: 2 },
  { control: "3.1.1", title: "개인정보 수집 제한", total: 2, pass: 2 },
  { control: "4.1.1", title: "공개서버 보안", total: 3, pass: 1 },
  { control: "4.1.2", title: "전자거래 보안", total: 2, pass: 1 },
];

const ISMS_CONTROLS = [
  { domain: "1. 관리체계 수립 및 운영", groups: [
    { group: "1.1. 관리체계 기반 마련", items: [
      { id: "1.1.1", title: "경영진의 참여", detail: "최고경영자는 정보보호 및 개인정보보호 관리체계의 수립과 운영활동 전반에 경영진의 참여와 의사결정을 통하여 그 활동을 이행하고, 독려할 수 있도록 적극적으로 참여하여야 한다." },
      { id: "1.1.2", title: "최고책임자의 지정", detail: "최고경영자는 정보보호 업무를 총괄하는 정보보호 최고책임자와 개인정보보호 업무를 총괄하는 개인정보보호 최고책임자를 예산·인력 등 자원을 할당할 수 있는 임원급으로 지정하여야 한다." },
      { id: "1.1.3", title: "조직 구성", detail: "최고경영자는 정보보호와 개인정보보호의 효과적 구현을 위한 실무조직, 조직 전반에 걸친 정보보호와 개인정보보호 관련 의사소통 및 효율적 추진을 위한 협의체 등을 구성하고 운영하여야 한다." },
      { id: "1.1.4", title: "범위 설정", detail: "조직의 핵심 서비스와 개인정보 처리 현황 등을 고려하여 관리체계 범위를 설정하고, 관련된 서비스를 비롯하여 개인정보 처리 업무와 조직, 자산, 물리적 위치 등을 문서화하여야 한다." },
      { id: "1.1.5", title: "정책 수립", detail: "정보보호와 개인정보보호 정책 및 시행문서를 수립·정비하고, 이때 조직의 정보보호와 개인정보보호 활동 전반을 위한 방향과 목적을 제시하여야 한다." },
      { id: "1.1.6", title: "자원 할당", detail: "최고경영자는 정보보호와 개인정보보호 분야별 전문성을 갖춘 인력을 확보하고, 관련 예산 확보 및 효과적 집행을 위하여 최소 필요한 자원을 할당하여야 한다." },
    ]},
    { group: "1.2. 위험 관리", items: [
      { id: "1.2.1", title: "정보자산 식별", detail: "조직의 업무특성에 따라 정보자산 분류기준을 수립하여 관리체계 범위 내 모든 정보자산을 식별·분류하고, 중요도를 산정한 후 그 목록을 최신으로 관리하여야 한다." },
      { id: "1.2.2", title: "현황 및 흐름분석", detail: "관리체계 전 영역에 대한 정보서비스 및 개인정보 처리 현황을 분석하고 업무 절차와 흐름을 파악하여 문서화하여야 한다." },
      { id: "1.2.3", title: "위험 평가", detail: "조직의 대내외 환경분석을 통해 유형별 위험분석을 수집하고 조직에 적합한 위험 평가 방법을 선정하여 관리체계 전 영역에 대한 위험을 주기적으로 평가하여야 한다." },
      { id: "1.2.4", title: "보호대책 선정", detail: "위험 평가 결과에 따라 식별된 위험을 처리하기 위하여 조직에 적합한 보호대책을 선정하고, 보호대책의 우선순위와 일정·담당자 등을 포함한 이행계획을 수립하여야 한다." },
    ]},
    { group: "1.3. 관리체계 운영", items: [
      { id: "1.3.1", title: "보호대책 구현", detail: "선정한 보호대책은 이행계획에 따라 효과적으로 구현하고, 경영진은 이행결과의 정확성과 효과성 여부를 확인하여야 한다." },
      { id: "1.3.2", title: "보호대책 공유", detail: "보호대책의 실제 운영 또는 시행할 부서 및 담당자를 파악하여 관련 내용을 공유하고 교육하여야 한다." },
      { id: "1.3.3", title: "운영현황 관리", detail: "조직이 수립한 관리체계에 따라 상시적 또는 정기적으로 수행하여야 하는 운영활동 및 수행 주기·담당자 등을 파악하여 일정별로 관리하여야 한다." },
    ]},
    { group: "1.4. 관리체계 점검 및 개선", items: [
      { id: "1.4.1", title: "법적 요구사항 준수 검토", detail: "조직이 준수하여야 할 정보보호 및 개인정보보호 관련 법적 요구사항을 주기적으로 파악하여 규정에 반영하고, 준수 여부를 지속적으로 검토하여야 한다." },
      { id: "1.4.2", title: "관리체계 점검", detail: "관리체계가 내부 정책 및 법적 요구사항에 따라 효과적으로 운영되고 있는지 독립된 부서 또는 외부 전문가에 의한 정기적 점검을 수행하여야 한다." },
      { id: "1.4.3", title: "관리체계 개선", detail: "법적 요구사항 준수도 및 관리체계 점검을 통해 식별된 관리체계상의 문제점에 대한 근본적인 원인을 분석하고 재발 방지 대책을 수립·이행하여야 한다." },
    ]},
  ]},
  { domain: "2. 보호대책 요구사항", groups: [
    { group: "2.1. 정책, 조직, 자산 관리", items: [
      { id: "2.1.1", title: "정책의 유지관리", detail: "정보보호 및 개인정보보호 관련 정책과 시행문서는 법령 및 규제, 상위 조직 및 관련 기관 정책과의 연계성을 고려하여 주기적으로 검토하고 필요시 개정하여야 한다." },
      { id: "2.1.2", title: "조직의 유지관리", detail: "조직의 각 구성원에게 정보보호 및 개인정보보호 관련 역할 및 책임을 할당하고, 그 활동을 평가할 수 있는 체계를 마련하여야 한다." },
      { id: "2.1.3", title: "정보자산 관리", detail: "정보자산의 용도와 중요도에 따른 취급 절차 및 보호대책을 수립·이행하고, 자산별 책임소재를 명확히 정의하여야 한다." },
    ]},
    { group: "2.2. 인적 보안", items: [
      { id: "2.2.1", title: "주요 직무자 지정 및 관리", detail: "개인정보 및 중요정보의 취급이나 주요 시스템 접근 등 주요 직무의 기준과 관련 직무자를 지정하여 최소한의 접근 권한만을 부여하고 별도로 관리하여야 한다." },
      { id: "2.2.2", title: "직무 분리", detail: "권한 오남용 등으로 인한 잠재적인 피해 예방을 위하여 직무 분리 기준을 수립하고 적용하여야 한다." },
      { id: "2.2.3", title: "보안 서약", detail: "정보자산을 취급하거나 접근권한이 부여된 임직원·임시직원·외부자 등이 내부 보안정책 준수 및 적절한 정보자산 보호를 위한 서약을 이행하여야 한다." },
      { id: "2.2.4", title: "인식제고 및 교육훈련", detail: "임직원 및 외부자가 조직의 관리체계 정책을 이해하고 준수할 수 있도록 연간 인식 제고 및 교육훈련 계획을 수립하고 교육을 실시하여야 한다." },
      { id: "2.2.5", title: "퇴직 및 직무변경 관리", detail: "퇴직 및 직무변경 시 이사·정보보호·개인정보보호·IT 등 관련 부서별 이해관계자가 참여하는 절차를 수립하여 접근권한 회수, 계정 삭제, 보안 서약서 징구 등을 이행하여야 한다." },
    ]},
    { group: "2.3. 외부자 보안", items: [
      { id: "2.3.1", title: "외부자 현황 관리", detail: "업무의 일부 또는 전부를 외부에 위탁하거나 외부 시설 및 서비스를 이용하는 경우 그 현황을 파악하고 위탁 업무의 성격에 따른 보안 위험을 평가하여야 한다." },
      { id: "2.3.2", title: "외부자 계약 시 보안", detail: "외부 서비스를 이용하거나 외부자에게 업무를 위탁하는 경우 정보보호 및 개인정보보호 요구사항을 계약서에 반영하고 이행 여부를 확인하여야 한다." },
      { id: "2.3.3", title: "외부자 보안 이행 관리", detail: "외부자가 계약서에서 요구한 보안 요구사항에 따라 업무를 수행하는지 여부를 주기적으로 점검하고 미흡한 사항은 개선을 요구하여야 한다." },
      { id: "2.3.4", title: "외부자 계약 변경 및 만료", detail: "외부자 업무 범위의 변경, 계약 만료 및 그에 따른 담당자 변경 시 정보 유출 또는 침해 사고를 예방할 수 있도록 관련 자산 및 계정 정보 등을 회수·삭제하여야 한다." },
    ]},
    { group: "2.4. 물리 보안", items: [
      { id: "2.4.1", title: "보호구역 지정", detail: "물리적 보호가 필요한 전산실, 통신실, 보안구역 등을 보호구역으로 지정하고 중요도와 특성을 고려하여 보호구역의 범위와 보안 수준을 설정하여야 한다." },
      { id: "2.4.2", title: "출입통제", detail: "보호구역은 인가된 사람만이 출입할 수 있도록 출입통제 절차를 수립하고 출입 이력을 주기적으로 검토하여야 한다." },
      { id: "2.4.3", title: "정보시스템 보호", detail: "정보시스템은 환경적 위협과 유해요소, 비인가 접근 등으로부터 보호하기 위하여 물리적 보호대책을 마련하여야 한다." },
    ]},
  ]},
];

function buildInitialOpState(): Record<string, { status: string; opDetail: string; relDoc: string; evidence: string }> {
  const state: Record<string, { status: string; opDetail: string; relDoc: string; evidence: string }> = {};
  ISMS_CONTROLS.forEach((domain) => {
    domain.groups.forEach((group) => {
      group.items.forEach((item) => {
        state[item.id] = { status: "", opDetail: "", relDoc: "", evidence: "" };
      });
    });
  });
  Object.assign(state, {
    "1.1.1": { status: "Y", opDetail: "정보보호 위원회를 분기 1회 개최하여 경영진이 의사결정에 직접 참여하고 있음.", relDoc: "정보보호 관리체계 운영 지침 3.1절", evidence: "정보보호위원회 회의록 2026-Q1" },
    "1.1.2": { status: "Y", opDetail: "CTO를 CISO로, 법무팀장을 CPO로 지정.", relDoc: "정보보호 정책서 2.1절", evidence: "CISO 지정 공문" },
    "1.1.5": { status: "Y", opDetail: "정보보호 정책서 및 개인정보처리방침 수립.", relDoc: "정보보호 정책서 v2.1", evidence: "정책 배포 메일" },
    "1.2.1": { status: "Y", opDetail: "정보자산 분류기준 수립 및 목록 관리.", relDoc: "정보자산 관리 절차서", evidence: "정보자산 목록 v2026.1" },
    "1.2.3": { status: "Y", opDetail: "연 1회 위험 평가 수행 (ISRAM 방법론).", relDoc: "위험평가 절차서", evidence: "2026년 위험평가 결과보고서" },
    "2.1.1": { status: "Y", opDetail: "정보보호 정책 연 1회 이상 검토.", relDoc: "정책 검토 절차서 1.2절", evidence: "정책 검토 회의록" },
    "2.2.1": { status: "Y", opDetail: "주요 직무자 지정 및 접근권한 최소화.", relDoc: "접근통제 정책 2.3절", evidence: "주요직무자 현황표" },
    "2.2.3": { status: "Y", opDetail: "임직원 전원 보안 서약서 징구.", relDoc: "보안서약서 양식 v1.1", evidence: "보안서약서 수령 목록" },
    "2.4.1": { status: "Y", opDetail: "전산실을 보호구역으로 지정.", relDoc: "물리보안 정책 3.1절", evidence: "보호구역 지정 현황도" },
  });
  return state;
}

function scoreColor(score: number | null) {
  if (!score) return "#9ca3af";
  if (score < 60) return "#E24B4A";
  if (score < 75) return "#EF9F27";
  return "#639922";
}

const ADMIN_USERS = [
  { id: 1, name: "김철수", email: "kim@company.com", role: "ADMIN", plan: "PREMIUM", assets: 5, lastLogin: "2026-05-19", status: "active" },
  { id: 2, name: "이영희", email: "lee@company.com", role: "USER", plan: "STANDARD", assets: 3, lastLogin: "2026-05-18", status: "active" },
  { id: 3, name: "박민수", email: "park@startup.io", role: "USER", plan: "FREE", assets: 1, lastLogin: "2026-05-15", status: "active" },
  { id: 4, name: "최지현", email: "choi@enterprise.kr", role: "USER", plan: "PREMIUM", assets: 12, lastLogin: "2026-05-17", status: "suspended" },
  { id: 5, name: "정우진", email: "jung@techcorp.com", role: "USER", plan: "STANDARD", assets: 4, lastLogin: "2026-05-10", status: "active" },
];

const ADMIN_DIAGNOSES = [
  { id: 1, user: "김철수", asset: "prod-web-01", type: "Linux", date: "2026-05-19", score: 58, critical: 3, status: "completed" },
  { id: 2, user: "이영희", asset: "prod-db-01", type: "Linux", date: "2026-05-18", score: 72, critical: 1, status: "completed" },
  { id: 3, user: "박민수", asset: "staging-01", type: "Linux", date: "2026-05-17", score: 85, critical: 0, status: "completed" },
  { id: 4, user: "김철수", asset: "win-ad-01", type: "Windows", date: "2026-05-16", score: null, critical: 0, status: "pending" },
  { id: 5, user: "정우진", asset: "api-server", type: "Linux", date: "2026-05-15", score: 64, critical: 2, status: "completed" },
];

const MONTHLY_TREND = [
  { month: "1월", users: 12, diagnoses: 28, assets: 35 },
  { month: "2월", users: 18, diagnoses: 42, assets: 48 },
  { month: "3월", users: 25, diagnoses: 67, assets: 62 },
  { month: "4월", users: 38, diagnoses: 89, assets: 78 },
  { month: "5월", users: 52, diagnoses: 124, assets: 95 },
];

export default function App() {
  const { data: session } = useSession();
  const [page, setPage] = useState("dashboard");
  const [isAdmin, setIsAdmin] = useState(false);
  const [diagStep, setDiagStep] = useState(0);
  const [selectedAsset, setSelectedAsset] = useState<typeof ASSETS_DATA[0] | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [opState, setOpState] = useState(() => buildInitialOpState());

  const userRole = (session?.user as any)?.role || 'USER';
  const userPlan = ((session?.user as any)?.plan || 'FREE') as PlanType;

  useEffect(() => { if (userRole === 'ADMIN' || userRole === 'SUPER_ADMIN') setIsAdmin(true); }, [userRole]);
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

  const updateOp = (id: string, field: string, value: string) => {
    setOpState((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };
  const startDiagnosis = (asset: typeof ASSETS_DATA[0]) => {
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
            {page === "admin-dashboard" && <AdminDashboardPage />}
            {page === "admin-users" && <AdminUsersPage />}
            {page === "admin-diagnoses" && <AdminDiagnosesPage />}
            {page === "admin-settings" && <AdminSettingsPage />}
          </>
        ) : (
          <>
            {page === "dashboard" && <DashboardPage startDiagnosis={startDiagnosis} setPage={setPage} userPlan={userPlan} />}
            {page === "assets" && <AssetsPage startDiagnosis={startDiagnosis} userPlan={userPlan} />}
            {page === "diagnosis" && (
              <DiagnosisPage step={diagStep} setStep={setDiagStep} asset={selectedAsset}
                setAsset={setSelectedAsset} onUpload={handleUpload} analyzing={analyzing}
                progress={progress} setPage={setPage} userPlan={userPlan} />
            )}
            {page === "operations" && <OperationsPage opState={opState} updateOp={updateOp} userPlan={userPlan} />}
            {page === "report" && <ReportPage userPlan={userPlan} />}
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

function DashboardPage({ startDiagnosis, setPage, userPlan }: { startDiagnosis: (a: typeof ASSETS_DATA[0]) => void; setPage: (p: string) => void; userPlan: PlanType }) {
  const kpis = [
    { label: "등록 자산", value: "3", sub: "서버 3대", color: "var(--color-text-primary)" },
    { label: "이번 달 진단", value: "5", sub: "전월 대비 +2", color: "var(--color-text-success)" },
    { label: "미조치 취약점", value: "18", sub: "치명 3건 포함", color: "var(--color-text-danger)" },
    { label: "ISMS-P 준수율", value: "62%", sub: "전월 대비 +4%", color: "var(--color-text-warning)" },
  ];
  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontWeight: 600, fontSize: "22px" }}>대시보드</h2>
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
        {ASSETS_DATA.map((a) => (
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
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
        <QuickCard Icon={Activity} title="서버 진단 시작" desc="스크립트 다운로드 → 업로드" onClick={() => setPage("diagnosis")} />
        <QuickCard Icon={ClipboardList} title="운영명세서 작성" desc="ISMS-P 통제항목 온라인 입력" onClick={() => hasFeature(userPlan, "operationStatement") ? setPage("operations") : alert("운영명세서는 Standard 플랜 이상에서 사용 가능합니다.")} />
      </div>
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


function AssetsPage({ startDiagnosis, userPlan }: { startDiagnosis: (a: typeof ASSETS_DATA[0]) => void; userPlan: PlanType }) {
  const [showAdd, setShowAdd] = useState(false);
  const canAdd = PLAN_FEATURES[userPlan].maxAssets === Infinity || ASSETS_DATA.length < PLAN_FEATURES[userPlan].maxAssets;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: "22px" }}>자산 관리</h2>
        <button onClick={() => canAdd ? setShowAdd(true) : alert(`자산 추가 한도(${PLAN_FEATURES[userPlan].maxAssets}개)에 도달했습니다.`)}
          style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "14px" }}>
          <Plus size={15} /> 자산 추가
        </button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {ASSETS_DATA.map((a) => <AssetCard key={a.id} asset={a} onStart={startDiagnosis} />)}
      </div>
      {showAdd && <AddAssetModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}

function AssetCard({ asset, onStart }: { asset: typeof ASSETS_DATA[0]; onStart: (a: typeof ASSETS_DATA[0]) => void }) {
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

function AddAssetModal({ onClose }: { onClose: () => void }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200 }}>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "24px", width: "340px" }}>
        <div style={{ fontWeight: 600, fontSize: "16px", marginBottom: "16px" }}>새 자산 등록</div>
        {[{ label: "자산명", ph: "prod-web-02" }, { label: "IP 주소", ph: "192.168.1.xxx" }].map((f) => (
          <div key={f.label} style={{ marginBottom: "12px" }}>
            <label style={{ display: "block", fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "5px" }}>{f.label}</label>
            <input placeholder={f.ph} style={{ width: "100%", boxSizing: "border-box", fontSize: "14px", padding: "8px" }} />
          </div>
        ))}
        <div style={{ marginBottom: "16px" }}>
          <label style={{ display: "block", fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "5px" }}>자산 유형</label>
          <select style={{ width: "100%", fontSize: "14px", padding: "8px" }}><option>Linux 서버</option><option>Windows 서버</option><option>네트워크 장비</option></select>
        </div>
        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={onClose} style={{ flex: 1, padding: "10px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", fontSize: "14px" }}>취소</button>
          <button onClick={onClose} style={{ flex: 1, padding: "10px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "14px" }}>등록</button>
        </div>
      </div>
    </div>
  );
}


function DiagnosisPage({ step, setStep, asset, setAsset, onUpload, analyzing, progress, setPage, userPlan }: {
  step: number; setStep: (s: number) => void; asset: typeof ASSETS_DATA[0] | null;
  setAsset: (a: typeof ASSETS_DATA[0] | null) => void; onUpload: () => void;
  analyzing: boolean; progress: number; setPage: (p: string) => void; userPlan: PlanType;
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
      {step === 0 && <DiagStep0 onSelect={(a) => { setAsset(a); setStep(1); }} />}
      {step === 1 && asset && <DiagStep1 asset={asset} onNext={() => setStep(2)} />}
      {step === 2 && asset && <DiagStep2 asset={asset} onUpload={onUpload} />}
      {step === 3 && <DiagStep3 progress={progress} />}
      {step === 4 && <DiagStep4 asset={asset} setPage={setPage} userPlan={userPlan} />}
    </div>
  );
}

function DiagStep0({ onSelect }: { onSelect: (a: typeof ASSETS_DATA[0]) => void }) {
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "22px" }}>
      <div style={{ fontWeight: 600, fontSize: "16px", marginBottom: "6px" }}>진단 대상 자산 선택</div>
      <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "16px" }}>자산 유형에 맞는 스크립트를 자동으로 안내합니다.</div>
      {ASSETS_DATA.map((a) => (
        <button key={a.id} onClick={() => onSelect(a)} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", width: "100%", marginBottom: "8px", textAlign: "left" }}>
          <Server size={16} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: "14px" }}>{a.name}</div>
            <div style={{ fontSize: "12px", color: "var(--color-text-secondary)" }}>{a.os} · {a.ip}</div>
          </div>
          {a.status === "done" ? <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>최근: {a.lastScan}</span> : <span style={{ fontSize: "12px", padding: "2px 8px", background: "var(--color-background-warning)", color: "var(--color-text-warning)", borderRadius: "4px" }}>미진단</span>}
          <ChevronRight size={15} style={{ color: "var(--color-text-tertiary)" }} />
        </button>
      ))}
    </div>
  );
}

function DiagStep1({ asset, onNext }: { asset: typeof ASSETS_DATA[0]; onNext: () => void }) {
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

function DiagStep2({ asset, onUpload }: { asset: typeof ASSETS_DATA[0]; onUpload: () => void }) {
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

function DiagStep4({ asset, setPage, userPlan }: { asset: typeof ASSETS_DATA[0] | null; setPage: (p: string) => void; userPlan: PlanType }) {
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


function OperationsPage({ opState, updateOp, userPlan }: {
  opState: Record<string, { status: string; opDetail: string; relDoc: string; evidence: string }>;
  updateOp: (id: string, field: string, value: string) => void; userPlan: PlanType;
}) {
  if (!hasFeature(userPlan, "operationStatement")) {
    return (
      <div style={{ textAlign: "center", padding: "60px 20px" }}>
        <Lock size={48} style={{ color: "var(--color-text-tertiary)", margin: "0 auto 16px", display: "block" }} />
        <h2 style={{ fontWeight: 600, fontSize: "22px", marginBottom: "8px" }}>운영명세서</h2>
        <p style={{ fontSize: "15px", color: "var(--color-text-secondary)", marginBottom: "20px" }}>운영명세서는 Standard 플랜 이상에서 사용 가능합니다.</p>
        <button onClick={() => alert("요금제 페이지로 이동")} style={{ padding: "10px 24px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "15px" }}>요금제 보기</button>
      </div>
    );
  }

  const [certTab, setCertTab] = useState("ISMS-P");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [savedId, setSavedId] = useState("");
  const markSaved = (id: string) => { setSavedId(id); setTimeout(() => setSavedId(""), 2000); };

  const allItems = ISMS_CONTROLS.flatMap((d) => d.groups.flatMap((g) => g.items));
  const total = allItems.length;
  const countY = allItems.filter((i) => opState[i.id]?.status === "Y").length;
  const countN = allItems.filter((i) => opState[i.id]?.status === "N").length;
  const countNA = allItems.filter((i) => opState[i.id]?.status === "NA").length;
  const countEmpty = allItems.filter((i) => !opState[i.id]?.status).length;
  const done = allItems.filter((i) => opState[i.id]?.status && opState[i.id]?.opDetail).length;
  const rate = Math.round((done / total) * 100);

  const visibleIds = new Set(
    statusFilter === "ALL" ? allItems.map((i) => i.id)
    : statusFilter === "Y" ? allItems.filter((i) => opState[i.id]?.status === "Y").map((i) => i.id)
    : statusFilter === "N" ? allItems.filter((i) => opState[i.id]?.status === "N").map((i) => i.id)
    : statusFilter === "NA" ? allItems.filter((i) => opState[i.id]?.status === "NA").map((i) => i.id)
    : allItems.filter((i) => !opState[i.id]?.status).map((i) => i.id)
  );

  const toggleDomain = (domain: string) => setCollapsed((p) => ({ ...p, [domain]: !p[domain] }));
  const toggleItem = (id: string) => setExpanded((p) => ({ ...p, [id]: !p[id] }));

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
        <div>
          <h2 style={{ margin: "0 0 4px", fontWeight: 600, fontSize: "22px" }}>운영명세서</h2>
          <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>ISMS 정보보호 및 개인정보보호 관리체계 운영명세서</div>
        </div>
        <button style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", fontSize: "14px" }}>
          <FileDown size={15} /> Excel 내보내기
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: "10px", marginBottom: "16px" }}>
        {[
          { label: "전체 항목", value: total, color: "var(--color-text-primary)", bg: "var(--color-background-secondary)" },
          { label: "운영 (Y)", value: countY, color: "#3B6D11", bg: "#EAF3DE" },
          { label: "미운영 (N)", value: countN, color: "#A32D2D", bg: "#FCEBEB" },
          { label: "해당없음", value: countNA, color: "#854F0B", bg: "#FAEEDA" },
          { label: "미입력", value: countEmpty, color: "#5F5E5A", bg: "var(--color-background-secondary)" },
          { label: "완성률", value: `${rate}%`, color: rate >= 70 ? "#3B6D11" : rate >= 40 ? "#854F0B" : "#A32D2D", bg: "var(--color-background-secondary)" },
        ].map((k) => (
          <div key={k.label} style={{ background: k.bg, borderRadius: "var(--border-radius-md)", padding: "12px 12px 10px" }}>
            <div style={{ fontSize: "12px", color: "var(--color-text-secondary)", marginBottom: "4px" }}>{k.label}</div>
            <div style={{ fontWeight: 600, fontSize: "22px", color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "12px 16px", marginBottom: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
          <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>운영현황 입력 완성률 ({done}/{total})</span>
          <span style={{ fontSize: "13px", fontWeight: 600, color: rate >= 70 ? "#3B6D11" : "#854F0B" }}>{rate}%</span>
        </div>
        <div style={{ height: "8px", background: "var(--color-background-secondary)", borderRadius: "4px", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${rate}%`, background: rate >= 70 ? "#639922" : "#EF9F27", borderRadius: "4px", transition: "width 0.3s" }} />
        </div>
      </div>

      <div style={{ display: "flex", gap: "3px", background: "var(--color-background-secondary)", padding: "4px", borderRadius: "var(--border-radius-lg)", width: "fit-content", marginBottom: "12px" }}>
        {["ISMS", "ISMS-P", "ISMS&ISMS-P"].map((t) => (
          <button key={t} onClick={() => setCertTab(t)} style={{ padding: "6px 14px", border: "none", borderRadius: "var(--border-radius-md)", background: certTab === t ? "var(--color-background-primary)" : "transparent", color: certTab === t ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "14px", fontWeight: certTab === t ? 600 : 400 }}>
            {t}{certTab === t && t === "ISMS-P" && " ★"}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
        <span style={{ fontSize: "13px", color: "var(--color-text-secondary)", flexShrink: 0 }}>운영여부 필터:</span>
        {[
          { id: "ALL", label: `전체 (${total})` },
          { id: "Y", label: `Y (${countY})` },
          { id: "N", label: `N (${countN})` },
          { id: "NA", label: `N/A (${countNA})` },
          { id: "EMPTY", label: `미입력 (${countEmpty})` },
        ].map(({ id, label }) => (
          <button key={id} onClick={() => setStatusFilter(id)} style={{ padding: "3px 10px", border: `0.5px solid ${statusFilter === id ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "20px", background: statusFilter === id ? "var(--color-background-info)" : "transparent", color: statusFilter === id ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "12px", fontWeight: statusFilter === id ? 600 : 400 }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "60px 1fr 100px 60px 24px", gap: "0 10px", padding: "8px 14px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", marginBottom: "8px" }}>
        <span style={{ fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600 }}>항목번호</span>
        <span style={{ fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600 }}>항목명</span>
        <span style={{ fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600, textAlign: "center" }}>① 운영여부</span>
        <span style={{ fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600, textAlign: "center" }}>완성도</span>
        <span />
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {ISMS_CONTROLS.map((domain) => {
          const hasVisible = domain.groups.some((g) => g.items.some((i) => visibleIds.has(i.id)));
          if (!hasVisible) return null;
          const isDomainCollapsed = collapsed[domain.domain];
          return (
            <div key={domain.domain} style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
              <button onClick={() => toggleDomain(domain.domain)} style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "12px 16px", border: "none", background: "var(--color-background-secondary)", cursor: "pointer", textAlign: "left" }}>
                {isDomainCollapsed ? <ChevronRight size={15} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} /> : <ChevronDown size={15} style={{ color: "var(--color-text-secondary)", flexShrink: 0 }} />}
                <span style={{ fontWeight: 600, fontSize: "14px" }}>{domain.domain}</span>
                <div style={{ display: "flex", gap: "5px", marginLeft: "auto" }}>
                  {(["Y", "N", "NA"] as const).map((s) => {
                    const cnt = domain.groups.flatMap((g) => g.items).filter((i) => opState[i.id]?.status === s).length;
                    if (cnt === 0) return null;
                    const sc: Record<string, [string, string]> = { Y: ["#EAF3DE", "#3B6D11"], N: ["#FCEBEB", "#A32D2D"], NA: ["#FAEEDA", "#854F0B"] };
                    return <span key={s} style={{ fontSize: "11px", padding: "2px 6px", borderRadius: "10px", background: sc[s][0], color: sc[s][1] }}>{s}:{cnt}</span>;
                  })}
                </div>
              </button>
              {!isDomainCollapsed && domain.groups.map((group) => {
                const groupVisible = group.items.some((i) => visibleIds.has(i.id));
                if (!groupVisible) return null;
                return (
                  <div key={group.group}>
                    <div style={{ padding: "8px 16px 8px 32px", borderTop: "0.5px solid var(--color-border-tertiary)", fontSize: "13px", color: "var(--color-text-secondary)", fontWeight: 600, background: "var(--color-background-tertiary)" }}>
                      {group.group}
                    </div>
                    {group.items.map((item) => {
                      if (!visibleIds.has(item.id)) return null;
                      const op = opState[item.id] || { status: "", opDetail: "", relDoc: "", evidence: "" };
                      const isExp = expanded[item.id];
                      const dots = [!!op.opDetail, !!op.relDoc, !!op.evidence];
                      return (
                        <div key={item.id} style={{ borderTop: "0.5px solid var(--color-border-tertiary)" }}>
                          <div onClick={() => toggleItem(item.id)} style={{ display: "grid", gridTemplateColumns: "60px 1fr 100px 60px 24px", gap: "0 10px", alignItems: "center", padding: "10px 16px", cursor: "pointer", background: isExp ? "var(--color-background-info)" : "transparent" }}>
                            <span style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--color-text-info)", fontWeight: 600 }}>{item.id}</span>
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", minWidth: 0 }}>
                              <span style={{ fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</span>
                              {savedId === item.id && <span style={{ fontSize: "11px", color: "var(--color-text-success)", flexShrink: 0 }}>저장됨</span>}
                            </div>
                            <div onClick={(e) => e.stopPropagation()} style={{ display: "flex", gap: "3px" }}>
                              {[["Y", "운영", "#EAF3DE", "#3B6D11", "#639922"], ["N", "미운영", "#FCEBEB", "#A32D2D", "#E24B4A"], ["NA", "해당없음", "#FAEEDA", "#854F0B", "#EF9F27"]].map(([val, tip, bg, fc, ac]) => (
                                <button key={val} title={tip} onClick={() => { updateOp(item.id, "status", op.status === val ? "" : val); markSaved(item.id); }}
                                  style={{ flex: 1, padding: "3px 0", border: `1.5px solid ${op.status === val ? ac : "var(--color-border-tertiary)"}`, borderRadius: "4px", background: op.status === val ? bg : "transparent", color: op.status === val ? fc : "var(--color-text-tertiary)", cursor: "pointer", fontSize: "12px", fontWeight: op.status === val ? 600 : 400 }}>
                                  {val === "NA" ? "N/A" : val}
                                </button>
                              ))}
                            </div>
                            <div style={{ display: "flex", justifyContent: "center", gap: "4px" }}>
                              {dots.map((filled, di) => (
                                <div key={di} style={{ width: "8px", height: "8px", borderRadius: "50%", background: filled ? "#639922" : "var(--color-border-tertiary)" }} />
                              ))}
                            </div>
                            {isExp ? <ChevronUp size={14} style={{ color: "var(--color-text-secondary)" }} /> : <ChevronDown size={14} style={{ color: "var(--color-text-tertiary)" }} />}
                          </div>
                          {isExp && (
                            <div style={{ padding: "0 16px 16px 16px", background: "var(--color-background-tertiary)" }}>
                              <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", lineHeight: "1.8", padding: "10px 12px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", marginBottom: "12px", borderLeft: "3px solid var(--color-border-info)" }}>
                                {item.detail}
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                                <span style={{ fontSize: "12px", color: "var(--color-text-secondary)", minWidth: "90px", fontWeight: 600 }}>② 인증구분</span>
                                <span style={{ fontSize: "13px", padding: "2px 8px", borderRadius: "4px", background: "#E6F1FB", color: "#185FA5" }}>ISMS-P</span>
                              </div>
                              <OpField label="③ 운영현황 (또는 미선택사유)" placeholder="인증기준에 따라 실제 운영하고 있는 내용을 상세히 기재하세요." value={op.opDetail || ""} onChange={(v) => { updateOp(item.id, "opDetail", v); markSaved(item.id); }} multiline required missing={!op.opDetail} />
                              <OpField label="④ 관련문서 (정책, 지침 등)" placeholder="ex) 정보보호 정책서 3.2절" value={op.relDoc || ""} onChange={(v) => { updateOp(item.id, "relDoc", v); markSaved(item.id); }} />
                              <OpField label="⑤ 기록 (증적자료)" placeholder="ex) 운영위원회 회의록 2026-Q1" value={op.evidence || ""} onChange={(v) => { updateOp(item.id, "evidence", v); markSaved(item.id); }} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function OpField({ label, placeholder, value, onChange, multiline = false, required = false, missing = false }: {
  label: string; placeholder: string; value: string; onChange: (v: string) => void;
  multiline?: boolean; required?: boolean; missing?: boolean;
}) {
  return (
    <div style={{ marginBottom: "10px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "4px" }}>
        <label style={{ fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600 }}>{label}</label>
        {required && missing && <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#E24B4A", display: "inline-block" }} title="입력 필요" />}
      </div>
      {multiline ? (
        <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={3}
          style={{ width: "100%", boxSizing: "border-box", resize: "vertical", border: `0.5px solid ${missing && required ? "#E24B4A" : "var(--color-border-secondary)"}`, borderRadius: "var(--border-radius-md)", padding: "8px 10px", fontSize: "14px", fontFamily: "var(--font-sans)", lineHeight: "1.7", background: "var(--color-background-primary)", color: "var(--color-text-primary)" }} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          style={{ width: "100%", boxSizing: "border-box", fontSize: "14px", padding: "8px 10px" }} />
      )}
    </div>
  );
}


function ReportPage({ userPlan }: { userPlan: PlanType }) {
  const [tab, setTab] = useState("summary");
  const TABS = [
    { id: "summary", label: "총평", Icon: Shield },
    { id: "detail", label: "상세 분석", Icon: List },
    { id: "matrix", label: "매트릭스·차트", Icon: BarChart2 },
    { id: "isms", label: "ISMS-P 매핑", Icon: ClipboardList },
  ];
  return (
    <div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 22px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginBottom: "4px" }}>CERT Security Lab · 기술적 취약점 분석 보고서</div>
          <h2 style={{ margin: "0 0 4px", fontWeight: 600, fontSize: "20px" }}>prod-web-01 취약점 진단 결과</h2>
          <div style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>진단일: 2026-05-15 · CentOS 7.9 · 192.168.1.100</div>
        </div>
        <button style={{ display: "flex", alignItems: "center", gap: "5px", padding: "7px 12px", border: "0.5px solid var(--color-border-secondary)", borderRadius: "var(--border-radius-md)", background: "transparent", cursor: "pointer", fontSize: "13px" }}><Download size={14} /> PDF</button>
      </div>
      <div style={{ display: "flex", gap: "3px", background: "var(--color-background-secondary)", padding: "5px", borderRadius: "var(--border-radius-lg)", width: "fit-content", marginBottom: "16px" }}>
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} onClick={() => setTab(id)} style={{ display: "flex", alignItems: "center", gap: "5px", padding: "8px 13px", border: "none", borderRadius: "var(--border-radius-md)", background: tab === id ? "var(--color-background-primary)" : "transparent", color: tab === id ? "var(--color-text-primary)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "14px", fontWeight: tab === id ? 600 : 400 }}>
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>
      {tab === "summary" && <TabSummary />}
      {tab === "detail" && <TabDetail />}
      {tab === "matrix" && <TabMatrix />}
      {tab === "isms" && <TabISMS />}
    </div>
  );
}

function TabSummary() {
  const r = 36, c = 2 * Math.PI * r, filled = c * 0.58;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "22px", display: "flex", gap: "18px", alignItems: "center" }}>
        <svg width="96" height="96" viewBox="0 0 86 86" style={{ flexShrink: 0 }}>
          <circle cx="43" cy="43" r={r} fill="none" stroke="#FCEBEB" strokeWidth="8" />
          <circle cx="43" cy="43" r={r} fill="none" stroke="#E24B4A" strokeWidth="8" strokeDasharray={`${filled} ${c - filled}`} strokeDashoffset={c * 0.25} strokeLinecap="round" transform="rotate(-90 43 43)" />
          <text x="43" y="46" textAnchor="middle" style={{ fontSize: "20px", fontWeight: 600, fill: "#E24B4A" }}>58</text>
          <text x="43" y="57" textAnchor="middle" style={{ fontSize: "10px", fill: "#888" }}>/ 100</text>
        </svg>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, fontSize: "18px", marginBottom: "6px" }}>보안 등급: <span style={{ color: "#E24B4A" }}>위험 (D)</span></div>
          <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", lineHeight: "1.7", marginBottom: "12px" }}>20개 항목 중 16개 취약점 발견. 치명 3건 즉각 조치 필요.</div>
          <div style={{ display: "flex", gap: "8px" }}>
            {([["치명", 3, "#FCEBEB", "#A32D2D"], ["높음", 5, "#FAEEDA", "#854F0B"], ["보통", 8, "#E6F1FB", "#185FA5"], ["낮음", 4, "#EAF3DE", "#3B6D11"]] as [string, number, string, string][]).map(([l, v, bg, c]) => (
              <div key={l} style={{ padding: "5px 12px", borderRadius: "var(--border-radius-md)", background: bg, textAlign: "center" }}>
                <div style={{ fontWeight: 600, color: c, fontSize: "16px" }}>{v}</div>
                <div style={{ fontSize: "11px", color: c }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}><Shield size={15} style={{ color: "var(--color-text-info)" }} /> AI 종합 분석 총평</div>
        <div style={{ fontSize: "14px", color: "var(--color-text-secondary)", lineHeight: "1.8" }}>본 시스템은 계정 관리 및 네트워크 접근 통제 영역에서 치명적 수준의 취약점이 다수 확인되었습니다. 특히 SSH root 로그인 허용 및 패스워드 복잡성 미설정은 외부 공격자의 시스템 장악으로 이어질 수 있어 최우선 조치가 필요합니다.</div>
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
        <div style={{ fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}>즉시 조치 필요 — 치명 항목</div>
        {VULNS.filter((v) => v.severity === "CRITICAL").map((v) => (
          <div key={v.id} style={{ display: "flex", gap: "12px", padding: "10px 0", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "flex-start" }}>
            <AlertCircle size={15} style={{ color: "#E24B4A", flexShrink: 0, marginTop: "3px" }} />
            <div>
              <div style={{ fontSize: "14px", fontWeight: 600 }}>{v.item}</div>
              <div style={{ fontSize: "12px", color: "var(--color-text-tertiary)", marginTop: "3px", fontFamily: "var(--font-mono)" }}>{v.id} · ISMS-P {v.isms} · {v.fix}</div>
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
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
      <div style={{ display: "flex", gap: "6px", marginBottom: "14px", flexWrap: "wrap" }}>
        {["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} style={{ padding: "4px 12px", border: `0.5px solid ${filter === s ? "var(--color-border-info)" : "var(--color-border-tertiary)"}`, borderRadius: "20px", background: filter === s ? "var(--color-background-info)" : "transparent", color: filter === s ? "var(--color-text-info)" : "var(--color-text-secondary)", cursor: "pointer", fontSize: "13px", fontWeight: filter === s ? 600 : 400 }}>
            {s === "ALL" ? `전체 (${VULNS.length})` : `${SEV[s as keyof typeof SEV]?.label} (${VULNS.filter((v) => v.severity === s).length})`}
          </button>
        ))}
      </div>
      {filtered.map((v) => {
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
      })}
    </div>
  );
}

function TabMatrix() {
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
        <div style={{ width: "100%", height: "200px" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={CAT_DATA} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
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
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px", display: "flex", gap: "18px", alignItems: "center" }}>
        <div style={{ width: "160px", height: "160px", flexShrink: 0 }}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={SEV_DATA} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="value" paddingAngle={2}>
                {SEV_DATA.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: "12px" }} formatter={(v: number, n: string) => [`${v}건`, n]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}>심각도별 분포 (총 20건)</div>
          {SEV_DATA.map((d) => (
            <div key={d.name} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: d.color, flexShrink: 0 }} />
              <span style={{ fontSize: "13px", minWidth: "36px" }}>{d.name}</span>
              <div style={{ flex: 1, height: "6px", background: "var(--color-background-secondary)", borderRadius: "3px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${(d.value / 20) * 100}%`, background: d.color, borderRadius: "3px" }} />
              </div>
              <span style={{ fontSize: "13px", color: "var(--color-text-secondary)", minWidth: "30px" }}>{d.value}건</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabISMS() {
  return (
    <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px 20px" }}>
      <div style={{ fontWeight: 600, marginBottom: "6px", fontSize: "15px" }}>ISMS-P 통제항목 준수 현황</div>
      <div style={{ fontSize: "13px", color: "var(--color-text-secondary)", marginBottom: "16px" }}>진단 결과 자동 매핑 · 8개 통제항목</div>
      {ISMS_SUMMARY.map((r) => {
        const rate = Math.round((r.pass / r.total) * 100);
        const barColor = rate === 100 ? "#639922" : rate >= 50 ? "#EF9F27" : "#E24B4A";
        return (
          <div key={r.control} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 0", borderTop: "0.5px solid var(--color-border-tertiary)" }}>
            <div style={{ minWidth: "48px", fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: 600, color: "var(--color-text-info)" }}>{r.control}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "14px", marginBottom: "5px" }}>{r.title}</div>
              <div style={{ height: "5px", background: "var(--color-background-secondary)", borderRadius: "3px", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${rate}%`, background: barColor, borderRadius: "3px" }} />
              </div>
            </div>
            <div style={{ minWidth: "72px", textAlign: "right", fontSize: "14px" }}>
              <span style={{ color: barColor, fontWeight: 600 }}>{rate}%</span>
              <span style={{ color: "var(--color-text-tertiary)", marginLeft: "5px" }}>{r.pass}/{r.total}</span>
            </div>
          </div>
        );
      })}
      <div style={{ marginTop: "14px", padding: "12px 14px", background: "var(--color-background-secondary)", borderRadius: "var(--border-radius-md)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontWeight: 600, fontSize: "15px" }}>전체 ISMS-P 준수율</span>
        <div>
          <span style={{ fontWeight: 600, fontSize: "20px", color: "#EF9F27" }}>62%</span>
          <span style={{ fontSize: "13px", color: "var(--color-text-tertiary)", marginLeft: "8px" }}>9/26 통과</span>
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

function AdminDashboardPage() {
  const stats = [
    { label: "총 사용자", value: "156", sub: "전월 대비 +23", color: "var(--color-text-primary)", icon: Users },
    { label: "총 자산", value: "423", sub: "활성 389", color: "var(--color-text-info)", icon: Server },
    { label: "총 진단", value: "1,247", sub: "이번 달 124", color: "var(--color-text-success)", icon: Activity },
    { label: "수익 (월)", value: "₩2.4M", sub: "전월 대비 +18%", color: "var(--color-text-warning)", icon: TrendingUp },
  ];
  return (
    <div>
      <h2 style={{ margin: "0 0 20px", fontWeight: 600, fontSize: "22px" }}>관리 대시보드</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "12px", marginBottom: "18px" }}>
        {stats.map((s) => (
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
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px" }}>
          <div style={{ fontWeight: 600, marginBottom: "14px", fontSize: "15px" }}>월간 성장 추이</div>
          <div style={{ width: "100%", height: "220px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={MONTHLY_TREND}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ fontSize: "13px" }} />
                <Area type="monotone" dataKey="users" stroke="#378ADD" fill="#E6F1FB" name="사용자" />
                <Area type="monotone" dataKey="diagnoses" stroke="#639922" fill="#EAF3DE" name="진단" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px" }}>
          <div style={{ fontWeight: 600, marginBottom: "14px", fontSize: "15px" }}>플랜별 분포</div>
          <div style={{ width: "100%", height: "220px" }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ name: "FREE", value: 78 }, { name: "STANDARD", value: 52 }, { name: "PREMIUM", value: 26 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip contentStyle={{ fontSize: "13px" }} />
                <Bar dataKey="value" fill="#378ADD" name="사용자" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", padding: "18px", marginTop: "14px" }}>
        <div style={{ fontWeight: 600, marginBottom: "12px", fontSize: "15px" }}>최근 진단 내역</div>
        {ADMIN_DIAGNOSES.slice(0, 5).map((d) => (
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
        ))}
      </div>
    </div>
  );
}

function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const filtered = ADMIN_USERS.filter((u) => {
    if (search && !u.name.includes(search) && !u.email.includes(search)) return false;
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    return true;
  });
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: "22px" }}>사용자 관리</h2>
        <button style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", border: "0.5px solid var(--color-border-info)", borderRadius: "var(--border-radius-md)", background: "var(--color-background-info)", color: "var(--color-text-info)", cursor: "pointer", fontWeight: 600, fontSize: "14px" }}>
          <UserPlus size={15} /> 사용자 추가
        </button>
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
      <div style={{ background: "var(--color-background-primary)", border: "0.5px solid var(--color-border-tertiary)", borderRadius: "var(--border-radius-lg)", overflow: "hidden" }}>
        <div style={{ display: "grid", gridTemplateColumns: "44px 1fr 1.3fr 80px 80px 50px 90px 70px", gap: "0 10px", padding: "10px 16px", background: "var(--color-background-secondary)", fontSize: "12px", color: "var(--color-text-secondary)", fontWeight: 600 }}>
          <span>ID</span><span>이름</span><span>이메일</span><span>역할</span><span>플랜</span><span>자산</span><span>최근접속</span><span>작업</span>
        </div>
        {filtered.map((u) => (
          <div key={u.id} style={{ display: "grid", gridTemplateColumns: "44px 1fr 1.3fr 80px 80px 50px 90px 70px", gap: "0 10px", padding: "12px 16px", borderTop: "0.5px solid var(--color-border-tertiary)", alignItems: "center" }}>
            <span style={{ fontFamily: "var(--font-mono)", fontSize: "13px", color: "var(--color-text-tertiary)" }}>{u.id}</span>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: u.status === "suspended" ? "#FCEBEB" : "var(--color-background-info)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <span style={{ fontSize: "12px", color: u.status === "suspended" ? "#A32D2D" : "var(--color-text-info)", fontWeight: 600 }}>{u.name.charAt(0)}</span>
              </div>
              <span style={{ fontWeight: 600, fontSize: "14px" }}>{u.name}</span>
            </div>
            <span style={{ fontSize: "13px", color: "var(--color-text-secondary)" }}>{u.email}</span>
            <span style={{ fontSize: "12px", padding: "2px 6px", borderRadius: "4px", background: u.role === "ADMIN" ? "#FCEBEB" : "var(--color-background-secondary)", color: u.role === "ADMIN" ? "#A32D2D" : "var(--color-text-secondary)", fontWeight: 600, textAlign: "center" }}>{u.role}</span>
            <span style={{ fontSize: "12px", padding: "2px 6px", borderRadius: "4px", background: u.plan === "PREMIUM" ? "#FAEEDA" : u.plan === "STANDARD" ? "#E6F1FB" : "var(--color-background-secondary)", color: u.plan === "PREMIUM" ? "#854F0B" : u.plan === "STANDARD" ? "#185FA5" : "var(--color-text-tertiary)", fontWeight: 600, textAlign: "center" }}>{u.plan}</span>
            <span style={{ fontSize: "13px", textAlign: "center" }}>{u.assets}</span>
            <span style={{ fontSize: "12px", color: "var(--color-text-tertiary)" }}>{u.lastLogin}</span>
            <div style={{ display: "flex", gap: "5px" }}>
              <button style={{ padding: "3px", border: "none", background: "none", cursor: "pointer", color: "var(--color-text-secondary)" }}><Edit size={14} /></button>
              <button style={{ padding: "3px", border: "none", background: "none", cursor: "pointer", color: u.status === "suspended" ? "#639922" : "#E24B4A" }}>
                {u.status === "suspended" ? <UserCheck size={14} /> : <UserX size={14} />}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminDiagnosesPage() {
  const [filter, setFilter] = useState("ALL");
  const filtered = filter === "ALL" ? ADMIN_DIAGNOSES : ADMIN_DIAGNOSES.filter((d) => d.status === filter);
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
