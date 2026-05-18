'use client';

import { useState } from "react";
import {
  LayoutDashboard, Users, Server, Activity, FileText,
  CheckCircle, AlertCircle, AlertTriangle, Info, ChevronRight,
  Shield, TrendingUp, DollarSign, BarChart2, List, Map as MapIcon,
  ClipboardCheck, Clock,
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

const PLAN_DATA = [
  { name: "FREE", users: 124, color: "#94A3B8" },
  { name: "STANDARD", users: 38, color: "#06B6D4" },
  { name: "PREMIUM", users: 12, color: "#8B5CF6" },
];

const MONTHLY_DIAG = [
  { month: "1월", diagnoses: 45 },
  { month: "2월", diagnoses: 62 },
  { month: "3월", diagnoses: 78 },
  { month: "4월", diagnoses: 95 },
  { month: "5월", diagnoses: 134 },
  { month: "6월", diagnoses: 156 },
];

const RECENT_USERS = [
  { id: "U001", name: "김철수", email: "kim@company.kr", plan: "PREMIUM", joined: "2026-05-10", diagnoses: 12, status: "active" },
  { id: "U002", name: "이영희", email: "lee@startup.io", plan: "STANDARD", joined: "2026-05-08", diagnoses: 5, status: "active" },
  { id: "U003", name: "박민수", email: "park@enterprise.com", plan: "FREE", joined: "2026-05-07", diagnoses: 1, status: "inactive" },
  { id: "U004", name: "정수진", email: "jung@tech.kr", plan: "STANDARD", joined: "2026-05-05", diagnoses: 8, status: "active" },
  { id: "U005", name: "최동훈", email: "choi@secure.io", plan: "PREMIUM", joined: "2026-05-03", diagnoses: 23, status: "active" },
];

const RECENT_ACTIVITIES = [
  { id: 1, user: "김철수", action: "서버 진단 완료", asset: "prod-web-01", time: "10분 전", type: "diagnosis" },
  { id: 2, user: "이영희", action: "STANDARD 플랜 구독", asset: "-", time: "1시간 전", type: "payment" },
  { id: 3, user: "박민수", action: "새 자산 등록", asset: "staging-db-02", time: "2시간 전", type: "asset" },
  { id: 4, user: "정수진", action: "보고서 PDF 다운로드", asset: "prod-api-03", time: "3시간 전", type: "report" },
  { id: 5, user: "최동훈", action: "Gap Analysis 실행", asset: "전체 자산", time: "5시간 전", type: "gap" },
];

const SYSTEM_STATS = [
  { label: "총 가입 사용자", value: "174", sub: "전월 대비 +18%", color: "var(--color-text-primary)", icon: Users },
  { label: "활성 구독", value: "50", sub: "STANDARD 38 · PREMIUM 12", color: "var(--color-text-success)", icon: CheckCircle },
  { label: "월간 진단 횟수", value: "156", sub: "전월 대비 +23%", color: "var(--color-text-info)", icon: Activity },
  { label: "월간 수익 (MRR)", value: "$8,602", sub: "₩11,870,000", color: "var(--color-text-warning)", icon: DollarSign },
];

function scoreColor(score: number | null) {
  if (!score) return "#94A3B8";
  if (score < 60) return "#E24B4A";
  if (score < 75) return "#EF9F27";
  return "#639922";
}

export default function AdminDashboardPage() {
  const [page, setPage] = useState("dashboard");

  return (
    <div>
      {/* 상단 헤더 */}
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">관리자 대시보드</h1>
          <span className="text-xs bg-gray-200 text-gray-700 px-2 py-0.5 rounded font-medium">관리자 전용</span>
        </div>
        <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-3 py-1 rounded-full shadow-sm">Premium</span>
      </div>

      {/* 네비게이션 탭 */}
      <div className="flex gap-2 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        {[
          { id: "dashboard", label: "종합 현황", Icon: LayoutDashboard },
          { id: "users", label: "사용자 관리", Icon: Users },
          { id: "activities", label: "활동 로그", Icon: Clock },
          { id: "stats", label: "통계", Icon: BarChart2 },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setPage(id)}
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

      {page === "dashboard" && <AdminOverview />}
      {page === "users" && <UserManagement />}
      {page === "activities" && <ActivityLog />}
      {page === "stats" && <SystemStats />}
    </div>
  );
}

/* ── 종합 현황 ── */
function AdminOverview() {
  return (
    <div>
      {/* KPI 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        {SYSTEM_STATS.map((k) => (
          <div key={k.label} className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <k.icon className="w-4 h-4 text-gray-400" />
              <p className="text-xs font-medium text-gray-400">{k.label}</p>
            </div>
            <p className={`text-3xl font-bold ${k.color}`}>
              {k.value}
              <span className="text-xs font-normal text-gray-400 ml-1">{k.sub}</span>
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* 플랜별 사용자 분포 */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">플랜별 사용자 분포</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={PLAN_DATA}
                  cx="50%" cy="50%"
                  innerRadius={50} outerRadius={80}
                  dataKey="users"
                  paddingAngle={4}
                >
                  {PLAN_DATA.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v, n) => [`${v}명`, n]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {PLAN_DATA.map(p => (
              <div key={p.name} className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
                {p.name} ({p.users}명)
              </div>
            ))}
          </div>
        </div>

        {/* 월간 진단 추이 */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h2 className="text-base font-bold text-gray-900 mb-4">월간 진단 추이</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_DIAG} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="diagnoses" fill="#4F46E5" name="진단 횟수" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 최근 활동 */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-base font-bold text-gray-900">최근 활동</h2>
          <button className="text-xs font-semibold text-indigo-600 hover:underline">
            전체 보기
          </button>
        </div>
        <div className="divide-y divide-gray-100">
          {RECENT_ACTIVITIES.map(a => (
            <div key={a.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  a.type === "diagnosis" ? "bg-cyan-50 text-cyan-600" :
                  a.type === "payment" ? "bg-green-50 text-green-600" :
                  a.type === "asset" ? "bg-blue-50 text-blue-600" :
                  a.type === "report" ? "bg-purple-50 text-purple-600" :
                  "bg-amber-50 text-amber-600"
                }`}>
                  {a.type === "diagnosis" ? <Activity className="w-4 h-4" /> :
                   a.type === "payment" ? <DollarSign className="w-4 h-4" /> :
                   a.type === "asset" ? <Server className="w-4 h-4" /> :
                   a.type === "report" ? <FileText className="w-4 h-4" /> :
                   <ClipboardCheck className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{a.user} · {a.action}</p>
                  <p className="text-xs text-gray-400">자산: {a.asset}</p>
                </div>
              </div>
              <span className="text-xs text-gray-400">{a.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 사용자 관리 ── */
function UserManagement() {
  const [searchTerm, setSearchTerm] = useState("");
  const [planFilter, setPlanFilter] = useState("all");

  const filtered = RECENT_USERS.filter(u => {
    const matchSearch = u.name.includes(searchTerm) || u.email.includes(searchTerm);
    const matchPlan = planFilter === "all" || u.plan === planFilter;
    return matchSearch && matchPlan;
  });

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-gray-900">사용자 관리</h2>
        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="사용자 검색..."
              className="w-56 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <select
            value={planFilter}
            onChange={e => setPlanFilter(e.target.value)}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">전체 플랜</option>
            <option value="FREE">FREE</option>
            <option value="STANDARD">STANDARD</option>
            <option value="PREMIUM">PREMIUM</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">사용자</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">플랜</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">가입일</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">진단 횟수</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">상태</th>
              <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">관리</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filtered.map(u => (
              <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{u.name}</p>
                    <p className="text-xs text-gray-400">{u.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    u.plan === "PREMIUM" ? "bg-purple-100 text-purple-700" :
                    u.plan === "STANDARD" ? "bg-cyan-100 text-cyan-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    {u.plan}
                  </span>
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">{u.joined}</td>
                <td className="px-4 py-3 text-sm text-gray-900 text-center font-medium">{u.diagnoses}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`inline-flex items-center gap-1 text-xs ${
                    u.status === "active" ? "text-green-600" : "text-gray-400"
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      u.status === "active" ? "bg-green-500" : "bg-gray-400"
                    }`} />
                    {u.status === "active" ? "활성" : "비활성"}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <button className="text-xs font-medium text-indigo-600 hover:text-indigo-800">
                    상세
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── 활동 로그 ── */
function ActivityLog() {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-6">활동 로그</h2>
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <div className="divide-y divide-gray-100">
          {RECENT_ACTIVITIES.map(a => (
            <div key={a.id} className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${
                  a.type === "diagnosis" ? "bg-cyan-50 text-cyan-600" :
                  a.type === "payment" ? "bg-green-50 text-green-600" :
                  a.type === "asset" ? "bg-blue-50 text-blue-600" :
                  a.type === "report" ? "bg-purple-50 text-purple-600" :
                  "bg-amber-50 text-amber-600"
                }`}>
                  {a.type === "diagnosis" ? <Activity className="w-4 h-4" /> :
                   a.type === "payment" ? <DollarSign className="w-4 h-4" /> :
                   a.type === "asset" ? <Server className="w-4 h-4" /> :
                   a.type === "report" ? <FileText className="w-4 h-4" /> :
                   <ClipboardCheck className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{a.user}</p>
                  <p className="text-xs text-gray-500">{a.action} · 자산: {a.asset}</p>
                </div>
              </div>
              <span className="text-xs text-gray-400">{a.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ── 통계 ── */
function SystemStats() {
  return (
    <div>
      <h2 className="text-lg font-semibold text-gray-900 mb-6">시스템 통계</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-base font-bold text-gray-900 mb-4">플랜별 사용자</h3>
          <div className="space-y-4">
            {PLAN_DATA.map(p => (
              <div key={p.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-900">{p.name}</span>
                  <span className="text-gray-500">{p.users}명</span>
                </div>
                <div className="h-2 rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${(p.users / 174) * 100}%`, background: p.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="text-base font-bold text-gray-900 mb-4">월간 진단 추이</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_DIAG} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="diagnoses" fill="#4F46E5" name="진단 횟수" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
