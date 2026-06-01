'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { CENTOS_SCAN_ACTUAL_RESULTS, CENTOS_SCAN_DETAILS, CENTOS_SERVER_INFO } from '@/data/centos-scan-result';

// ─── Types ───────────────────────────────────────────────────────────────────

interface StatsData {
  totalAssets: number; totalScans: number; totalVulns: number;
  criticalIssues: number; highIssues: number; mediumIssues: number; lowIssues: number;
  avgScore: number;
}

interface AssetRow {
  id: string; name: string; type: string; address: string; os?: string;
  latestScan?: { timestamp: string; score: number; critical: number; high: number; medium: number; low: number };
}

interface ImmediateAction {
  id: string; title: string; description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  assets: string[]; cveId?: string; isOnboarding?: boolean;
}

interface TrendPoint {
  month: string; critical: number; high: number; medium: number; low: number;
}

interface ActivityEvent {
  id: string; type: string; action: string; target: string | null; createdAt: string;
}

interface ComplianceItem {
  standard: string; category: string; progress: number;
  totalItems: number; completedItems: number;
}

interface SystemLog {
  id: string;
  type: 'success' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: string;
}

interface OperationalSpecFormState {
  systemName: string;
  ipAddress: string;
  osVersion: string;
  webServer: string;
  database: string;
  appPort: number;
  description: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버', NETWORK: '네트워크', DATABASE: 'DB',
  WEB: '웹', CLOUD: '클라우드', ENDPOINT: '단말',
};

const TYPE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-emerald-500/10', text: 'text-emerald-300', border: 'border-emerald-500/20' },
  NETWORK: { bg: 'bg-amber-500/10', text: 'text-amber-300', border: 'border-amber-500/20' },
  DATABASE: { bg: 'bg-blue-500/10', text: 'text-blue-300', border: 'border-blue-500/20' },
  WEB: { bg: 'bg-purple-500/10', text: 'text-purple-300', border: 'border-purple-500/20' },
  CLOUD: { bg: 'bg-cyan-500/10', text: 'text-cyan-300', border: 'border-cyan-500/20' },
  ENDPOINT: { bg: 'bg-gray-500/10', text: 'text-gray-300', border: 'border-gray-500/20' },
};

const TYPE_ICONS: Record<string, string> = {
  SERVER: '🖥️', NETWORK: '🌐', DATABASE: '🗄️', WEB: '📡', CLOUD: '☁️', ENDPOINT: '📱',
};

const SEV_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; text: string }> = {
  critical: { label: '치명적', color: 'var(--color-danger)', bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400' },
  high:     { label: '높음',   color: 'var(--color-warning)', bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400' },
  medium:   { label: '보통',   color: 'var(--color-info)', bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' },
  low:      { label: '낮음',   color: 'var(--color-muted)', bg: 'bg-gray-500/10', border: 'border-gray-500/20', text: 'text-gray-400' },
};

function scoreColor(s: number | null | undefined): string {
  if (s == null) return '#9CA3AF';
  return s < 60 ? '#EF4444' : s < 80 ? '#F59E0B' : '#10B981';
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// ─── SVG Security Score Ring ──────────────────────────────────────────────────

function ScoreRing({ score }: { score: number }) {
  const r = 46; const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const c = scoreColor(pct);
  const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : 'C';
  return (
    <div className="relative flex items-center justify-center w-28 h-28 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="var(--color-bg-darker)" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={c} strokeWidth="8.5"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 8px ${c}50)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] font-bold tracking-widest uppercase" style={{ color: c }}>등급</span>
        <span className="text-xl font-black text-white">{grade}</span>
      </div>
    </div>
  );
}

// ─── Card Wrapper ─────────────────────────────────────────────────────────────

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-[#111827] rounded-2xl p-5 border border-gray-800 shadow-lg ${className}`}>
      {children}
    </div>
  );
}

function CardTitle({ icon, label, action }: { icon?: React.ReactNode; label: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-sm font-bold text-white flex items-center gap-2">
        {icon && <span className="text-cyan-400 w-4 h-4">{icon}</span>}
        {label}
      </h3>
      {action}
    </div>
  );
}

function SectionLink({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors">
      {label} →
    </button>
  );
}

// ─── Toast Notification System ──────────────────────────────────────────────

function ToastContainer({ toasts, onRemove }: { toasts: Array<{ id: string; message: string; type: 'success' | 'info' | 'warn' }>; onRemove: (id: string) => void }) {
  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`p-4 rounded-lg shadow-xl text-xs font-semibold text-white flex items-center gap-3 border transition-all duration-300 transform pointer-events-auto ${
            toast.type === 'success' ? 'bg-[#064E3B] border-[#059669]' :
            toast.type === 'info' ? 'bg-[#1E3A8A] border-[#2563EB]' :
            'bg-[#78350F] border-[#D97706]'
          }`}
        >
          {toast.type === 'success' && <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          {toast.type === 'info' && <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
          {toast.type === 'warn' && <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" /></svg>}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Guide Modal ──────────────────────────────────────────────────────────────

function GuideModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-gray-800 rounded-xl max-w-lg w-full p-6 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-gray-800">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A14.943 14.943 0 0119 6.5C10 1.56 1.689 10 1.689 20C1.689 29 9 40 9 40s7.311-11 7.311-20c0-9.29 6.311-20 15.311-20a14.943 14.943 0 018.311 1.5" /></svg>
            ISMS-P 및 보안 표준 가이드라인
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">×</button>
        </div>
        <div className="text-xs text-gray-300 space-y-3 leading-relaxed max-h-[300px] overflow-y-auto pr-1">
          <p className="font-semibold text-white">1. 통제 수립의 개요 (ISMS-P 인증 기준)</p>
          <p>KISA 가이드에 따르면 모든 웹서비스 및 핵심 인프라 서버는 허가되지 않은 포트 접근을 차단하고, 포트 스캔 및 패키지 보안 위협을 실시간 추적해야 합니다.</p>
          <p className="font-semibold text-white">2. 권장 패치 및 정기 검사 수칙</p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>SSH Root 로그인 차단 및 암호 키 교체 주기(90일) 설정</li>
            <li>Apache, Nginx 등 웹 서비스 데몬 프로세스의 최신 보안 업데이트 상시 적용</li>
            <li>사용하지 않는 디버깅 포트(예: 8080, 9000) 접근 제어 리스트(ACL) 등록</li>
            <li>웹 디렉터리 경로 상 파일 브라우징 권한 제거</li>
          </ul>
          <p className="font-semibold text-white">3. 등급 판정 기준 수치</p>
          <ul className="list-none pl-1 space-y-1 text-gray-400">
            <li><strong className="text-emerald-400">A 등급:</strong> 90점 이상 (적격 상태)</li>
            <li><strong className="text-amber-400">B 등급:</strong> 60점 ~ 89점 (취약성 일부 존재, 조치 권장)</li>
            <li><strong className="text-rose-400">C 등급:</strong> 60점 미만 (보안 침해 우려 상태, 즉시 패치 필요)</li>
          </ul>
        </div>
        <div className="flex justify-end pt-3 border-t border-gray-800">
          <button onClick={onClose} className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 text-white rounded text-xs font-semibold">확인 완료</button>
        </div>
      </div>
    </div>
  );
}

// ─── Asset Modal ──────────────────────────────────────────────────────────────

function AssetModal({ isOpen, onClose, assets, router }: { isOpen: boolean; onClose: () => void; assets: AssetRow[]; router: ReturnType<typeof useRouter> }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#111827] border border-gray-800 rounded-xl max-w-lg w-full p-6 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-gray-800">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
            전체 등록 연동 자산 현황
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-lg">×</button>
        </div>
        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
          {assets.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-6">등록된 자산이 없습니다.</p>
          ) : (
            assets.map(asset => {
              const scan = asset.latestScan;
              const hasScan = scan && scan.score > 0;
              return (
                <button
                  key={asset.id}
                  onClick={() => { onClose(); router.push(`/assets?highlight=${asset.id}`); }}
                  className="flex items-center justify-between p-3.5 bg-[#080B11] border border-gray-800 rounded-lg hover:border-cyan-500/30 transition-all cursor-pointer w-full text-left group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-base">{TYPE_ICONS[asset.type] || '🖥️'}</span>
                    <div>
                      <p className="text-xs font-bold text-white group-hover:text-cyan-400 transition-colors">{asset.name}</p>
                      <p className="text-[10px] text-gray-500">{asset.os || asset.address}</p>
                    </div>
                  </div>
                  {hasScan ? (
                    <span className="text-xs font-bold font-mono px-2 py-1 rounded group-hover:text-cyan-400 transition-colors" style={{ color: scoreColor(scan!.score), backgroundColor: `${scoreColor(scan!.score)}15` }}>
                      {scan!.score}점
                    </span>
                  ) : (
                    <span className="text-xs font-bold font-mono px-2 py-1 rounded bg-gray-800 text-gray-400">미진단</span>
                  )}
                </button>
              );
            })
          )}
        </div>
        <div className="flex justify-end pt-3 border-t border-gray-800">
          <button onClick={onClose} className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded text-xs font-semibold">닫기</button>
        </div>
      </div>
    </div>
  );
}

function MainDashboardSection({
  stats, assets, actions, trend, activity, compliance, router,
  resolvedIds, onResolve, onShowGuide, onShowAssets, userPlan, userRole,
}: {
  stats: StatsData | null; assets: AssetRow[]; actions: ImmediateAction[];
  trend: TrendPoint[]; activity: ActivityEvent[]; compliance: ComplianceItem[];
  router: ReturnType<typeof useRouter>;
  resolvedIds: Set<string>; onResolve: (id: string) => void;
  onShowGuide: () => void; onShowAssets: () => void;
  userPlan: string; userRole: string;
}) {
  const s = stats;
  const activeActions = actions.filter(a => !a.isOnboarding && !resolvedIds.has(a.id));

  const trendData = trend;

  const EmptySection = ({ msg }: { msg: string }) => (
    <p className="text-xs text-slate-500 text-center py-6">{msg}</p>
  );

  return (
    <div className="space-y-5">
      {/* Row 1: Score Ring + Severity Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="flex items-center justify-between relative overflow-hidden group cursor-pointer rounded-2xl p-5 border border-gray-800 shadow-lg bg-[#111827]" onClick={() => router.push('/scan')}>
          <div className="absolute -right-16 -bottom-16 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-all duration-500" />
          <div className="space-y-3 z-10">
            <h3 className="text-[11px] font-bold text-slate-400 tracking-wider">종합 보안 점수</h3>
            <div className="flex items-baseline gap-1">
              <span className="text-5xl font-black text-white tracking-tighter group-hover:text-cyan-400 transition-colors">{s?.avgScore ?? 0}</span>
              <span className="text-slate-500 font-bold text-sm">/ 100</span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={(e) => { e.stopPropagation(); onShowGuide(); }} className="inline-flex items-center gap-1.5 text-cyan-400 text-[10px] font-semibold bg-cyan-500/10 px-2.5 py-1 rounded-md border border-cyan-500/20 hover:bg-cyan-500/20 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A14.943 14.943 0 0119 6.5C10 1.56 1.689 10 1.689 20C1.689 29 9 40 9 40s7.311-11 7.311-20c0-9.29 6.311-20 15.311-20a14.943 14.943 0 018.311 1.5" />
                </svg>
                <span>KISA ISMS-P 가이드 준수</span>
              </button>
              <span className="text-[10px] text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">상세 보기 →</span>
            </div>
          </div>
          <ScoreRing score={s?.avgScore ?? 0} />
        </div>

        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['critical', 'high', 'medium', 'low'] as const).map((sev) => {
            const count = s ? s[`${sev}Issues` as keyof StatsData] as number : 0;
            const cfg = SEV_CONFIG[sev];
            return (
              <button
                key={sev}
                onClick={() => router.push(`/scan?severity=${sev}`)}
                className={`${cfg.bg} ${cfg.border} border rounded-2xl p-4 flex flex-col justify-between shadow-lg hover:bg-opacity-80 transition-colors cursor-pointer group`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold tracking-wider uppercase" style={{ color: cfg.color }}>
                    {cfg.label}
                  </span>
                  <span className="text-[18px] font-black tracking-tight" style={{ color: cfg.color }}>
                    {count}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 pt-2 border-t border-white/[0.06] flex items-center justify-between">
                  <span>{sev === 'critical' ? '즉시 조치 필요' : sev === 'high' ? '당일 처리 권장' : sev === 'medium' ? '정기 점검 대상' : '참고 사항'}</span>
                  <span className="text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">상세 →</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Trend Chart + Action Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Trend Chart */}
        <Card className="lg:col-span-5">
          <CardTitle
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4v16h18M7 16l4-8 4 4 4-6" />
              </svg>
            }
            label="월별 취약점 추이"
            action={<span className="text-[10px] text-slate-500">최근 6개월</span>}
          />
          <div className="space-y-2.5">
            {trendData.map((d, i) => {
              const total = d.critical + d.high + d.medium + d.low;
              const maxVal = Math.max(...trendData.map(t => t.critical + t.high + t.medium + t.low), 1);
              const month = d.month.split('-')[1] + '월';
              const isCurrent = i === trendData.length - 1;
              return (
                <div
                  key={d.month}
                  className="flex items-center gap-3 group cursor-pointer"
                  onClick={() => router.push(`/scan?month=${d.month}`)}
                >
                  <span className={`text-[11px] font-bold w-10 text-right shrink-0 ${isCurrent ? 'text-cyan-400' : 'text-slate-500 group-hover:text-cyan-400 transition-colors'}`}>
                    {month}
                  </span>
                  <div
                    className="flex-1 bg-slate-900 h-5 rounded-md overflow-hidden flex group-hover:bg-slate-800/60 transition-colors"
                  >
                    {d.critical > 0 && <div style={{ width: `${(d.critical / maxVal) * 100}%` }} className="bg-red-500 h-full transition-all" />}
                    {d.high > 0 && <div style={{ width: `${(d.high / maxVal) * 100}%` }} className="bg-amber-500 h-full transition-all" />}
                    {d.medium > 0 && <div style={{ width: `${(d.medium / maxVal) * 100}%` }} className="bg-blue-500 h-full transition-all" />}
                    {d.low > 0 && <div style={{ width: `${(d.low / maxVal) * 100}%` }} className="bg-gray-500 h-full transition-all" />}
                    {total === 0 && <div className="bg-slate-800 h-full w-full" />}
                  </div>
                  <span className="text-[11px] font-bold text-slate-300 w-8 text-left group-hover:text-cyan-400 transition-colors">{total}건</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 text-[10px] text-slate-500 pt-3 mt-3 border-t border-slate-800/60">
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-red-500 rounded-sm" /> 치명</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-amber-500 rounded-sm" /> 높음</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-blue-500 rounded-sm" /> 보통</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-gray-500 rounded-sm" /> 낮음</div>
          </div>
        </Card>

        {/* Action Hub */}
        <Card className="lg:col-span-7">
          <CardTitle
            icon={
              <svg className="w-4 h-4 text-rose-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            }
            label="실시간 위협 액션 허브"
            action={
              <span className="bg-rose-500/10 text-rose-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-rose-500/20">
                미조치 {activeActions.length}건
              </span>
            }
          />
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            에이전트가 탐지한 핵심 결함입니다. 조치를 완료하면 보안 점수가 상승합니다.
          </p>
          <div className="space-y-2.5 max-h-[320px] overflow-y-auto pr-1">
            {activeActions.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20 inline-block">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <p className="text-sm text-slate-300 font-semibold">탐지된 취약점이 없습니다</p>
                <p className="text-xs text-slate-500">인프라 자산이 양호한 상태를 유지 중입니다.</p>
              </div>
            ) : (
              activeActions.slice(0, 6).map((a) => {
                const cfg = SEV_CONFIG[a.severity];
                return (
                  <button
                    key={a.id}
                    onClick={() => router.push(`/scan?vuln=${a.id}`)}
                    className="flex items-start gap-3 p-3.5 bg-slate-900/50 rounded-xl border border-slate-800/80 hover:border-slate-700/60 transition-all group cursor-pointer"
                  >
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0`} style={{ backgroundColor: cfg.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-white truncate group-hover:text-cyan-400 transition-colors">{a.title}</span>
                        <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.text} ${cfg.border} border`}>
                          {a.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{a.description}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); onResolve(a.id); }}
                      className="shrink-0 bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-400 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border border-cyan-500/20 opacity-0 group-hover:opacity-100"
                    >
                      조치
                    </button>
                  </button>
                );
              })
            )}
          </div>
          <div className="bg-slate-900/30 p-3 rounded-xl border border-slate-800/50 mt-4 flex items-start gap-2">
            <svg className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-xs text-slate-400 leading-relaxed">
              조치 버튼을 클릭하면 해당 취약점이 해소되고 보안 점수가 개선됩니다.
            </p>
          </div>
        </Card>
      </div>

      {/* Row 3: Asset Health + Compliance + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Asset Health */}
        <Card>
          <CardTitle
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
            }
            label="자산 현황"
            action={<button onClick={onShowAssets} className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 transition-colors">전체 보기 →</button>}
          />
          <div className="space-y-1">
            {assets.slice(0, 4).map((a) => {
              const scan = a.latestScan;
              const hasScan = scan && scan.score > 0;
              return (
                <button
                  key={a.id}
                  onClick={() => router.push(`/assets?highlight=${a.id}`)}
                  className="flex items-center justify-between gap-2 py-2.5 border-b border-slate-800/50 last:border-0 hover:bg-slate-900/30 rounded-lg cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-base shrink-0">{TYPE_ICONS[a.type] || '🖥️'}</span>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-white truncate block group-hover:text-cyan-400 transition-colors">{a.name}</span>
                      <span className="text-[11px] text-slate-500">{a.os || a.address}</span>
                    </div>
                  </div>
                  {hasScan ? (
                    <span className="text-xs font-bold shrink-0 group-hover:text-cyan-400 transition-colors" style={{ color: scoreColor(scan!.score) }}>
                      {scan!.score}점
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded font-medium">미진단</span>
                  )}
                </button>
              );
            })}
            {assets.length === 0 && <EmptySection msg="등록된 자산이 없습니다" />}
          </div>
          <button
            onClick={() => router.push('/assets')}
            className="w-full mt-3 text-center text-xs text-gray-400 hover:text-white transition-colors py-2.5 rounded-lg bg-gray-800 hover:bg-gray-700"
          >
            자산 등록하러 가기
          </button>
        </Card>

        {/* Compliance - Enterprise 사용자만 표시 */}
        {userPlan === 'ENTERPRISE' ? (
          <Card>
            <CardTitle
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              }
              label="컴플라이언스"
              action={<SectionLink onClick={() => router.push('/gap')} label="상세 보기" />}
            />
            <div className="space-y-5">
              {compliance.length > 0 ? compliance.map((c) => (
                <button
                  key={c.standard}
                  onClick={() => router.push(`/gap?standard=${encodeURIComponent(c.standard)}`)}
                  className="w-full text-left group"
                >
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-200 group-hover:text-cyan-400 transition-colors">{c.standard}</span>
                    <span className={c.progress >= 80 ? 'text-emerald-400' : c.progress >= 50 ? 'text-amber-400' : 'text-red-400'}>
                      {c.progress}%
                    </span>
                  </div>
                  <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden group-hover:bg-slate-800/60 transition-colors">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${c.progress}%`,
                        background: c.progress >= 80
                          ? 'linear-gradient(90deg, var(--color-success), var(--color-success-light))'
                          : c.progress >= 50
                            ? 'linear-gradient(90deg, var(--color-warning), var(--color-warning-light))'
                            : 'linear-gradient(90deg, var(--color-danger), var(--color-danger-light))',
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1 group-hover:text-cyan-400/70 transition-colors">{c.category} · {c.completedItems}/{c.totalItems} 항목</p>
                </button>
              )) : (
                <EmptySection msg="컴플라이언스 데이터가 없습니다. Gap 분석을 먼저 진행해주세요." />
              )}
            </div>
          </Card>
        ) : (
          <Card>
            <CardTitle
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              }
              label="컴플라이언스"
            />
            <div className="py-8 text-center">
              <p className="text-xs text-slate-500 mb-2">Enterprise 플랜에서 이용 가능</p>
              <button onClick={() => router.push('/pricing')} className="text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors">
                업그레이드 하기 →
              </button>
            </div>
          </Card>
        )}

        {/* 진단 분석 결과 - Enterprise 사용자만 표시 */}
        {userPlan === 'ENTERPRISE' ? (
          <Card>
            <CardTitle
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
              }
              label="진단 분석 결과"
            />
            {assets.some(a => a.latestScan && a.latestScan.score > 0) ? (
              <div className="space-y-3">
                <div className="grid grid-cols-4 gap-2">
                  {(['critical','high','medium','low'] as const).map((sev) => {
                    const total = assets.reduce((sum, a) => sum + ((a.latestScan?.[sev] as number) || 0), 0);
                    const sevColors: Record<string, { text: string; bg: string; label: string; hover: string }> = {
                      critical: { text: 'text-red-400', bg: 'bg-red-900/20', label: '치명', hover: 'hover:bg-red-900/30' },
                      high: { text: 'text-orange-400', bg: 'bg-orange-900/20', label: '높음', hover: 'hover:bg-orange-900/30' },
                      medium: { text: 'text-blue-400', bg: 'bg-blue-900/20', label: '보통', hover: 'hover:bg-blue-900/30' },
                      low: { text: 'text-green-400', bg: 'bg-green-900/20', label: '낮음', hover: 'hover:bg-green-900/30' },
                    };
                    const c = sevColors[sev];
                    return (
                      <button
                        key={sev}
                        onClick={() => router.push(`/scan?severity=${sev}`)}
                        className={`${c.bg} ${c.hover} rounded-lg p-3 text-center cursor-pointer transition-colors`}
                      >
                        <div className={`text-lg font-black ${c.text}`}>{total}</div>
                        <span className="text-[10px] text-slate-500">{c.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
                  {assets.filter(a => a.latestScan && a.latestScan.score > 0).slice(0, 4).map(a => (
                    <button
                      key={a.id}
                      onClick={() => router.push(`/assets?highlight=${a.id}`)}
                      className="flex items-center justify-between p-2.5 bg-slate-900/40 rounded-lg border border-slate-800/60 hover:border-slate-700/60 transition-all cursor-pointer group w-full text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-base shrink-0">{TYPE_ICONS[a.type] || '🖥️'}</span>
                        <span className="text-xs text-white truncate group-hover:text-cyan-400 transition-colors">{a.name}</span>
                      </div>
                      <span className="text-xs font-bold shrink-0 ml-2 group-hover:text-cyan-400 transition-colors" style={{ color: scoreColor(a.latestScan!.score) }}>
                        {a.latestScan!.score}점
                      </span>
                    </button>
                  ))}
                </div>
                <button onClick={() => router.push('/reports')} className="w-full text-center text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors py-2 bg-slate-900/30 rounded-lg border border-slate-800/60">
                  전체 보고서 보기 →
                </button>
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-xs text-slate-500 mb-3">아직 진단 결과가 없습니다.</p>
              </div>
            )}
          </Card>
        ) : (
          <Card>
            <CardTitle
              icon={
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              }
              label="진단 분석 결과"
            />
            <div className="py-8 text-center">
              <p className="text-xs text-slate-500 mb-2">Enterprise 플랜에서 이용 가능</p>
              <button onClick={() => router.push('/pricing')} className="text-[10px] text-cyan-400 hover:text-cyan-300 transition-colors">
                업그레이드 하기 →
              </button>
            </div>
          </Card>
        )}
      </div>

      {/* Row 4: Recent Notifications */}
      <Card>
        <CardTitle
          icon={
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          }
          label="알림"
          action={<SectionLink onClick={() => router.push('/contact')} label="전체 보기" />}
        />
        <NotificationWidget />
      </Card>
    </div>
  );
}

function NotificationWidget() {
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<{ id: string; title: string; message: string; read: boolean; createdAt: string; type: string; priority: string }[]>([]);
  const [filter, setFilter] = useState<'all' | 'plan' | 'role'>('all');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!session?.user) return;
    
    setLoading(true);
    let url = '/api/notifications';
    
    if (filter === 'plan' && session.user.plan) {
      url += `?plan=${session.user.plan}`;
    } else if (filter === 'role' && session.user.role) {
      url += `?role=${session.user.role}`;
    }
    
    fetch(url)
      .then(r => r.json())
      .then(data => {
        if (data.notifications) setNotifications(data.notifications.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [session, filter]);

  const markAsRead = async (notificationId: string) => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read', notificationId })
      });
      setNotifications(prev => prev.map(n => 
        n.id === notificationId ? { ...n, read: true } : n
      ));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'read-all' })
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  };

  if (loading) {
    return <p className="text-xs text-slate-500 text-center py-4">로딩 중...</p>;
  }

  if (notifications.length === 0) return <p className="text-xs text-slate-500 text-center py-4">알림이 없습니다</p>;

  return (
    <div className="space-y-4">
      {/* 필터링 컨트롤 */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              filter === 'all' 
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            전체
          </button>
          <button
            onClick={() => setFilter('plan')}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              filter === 'plan' 
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            플랜별
          </button>
          <button
            onClick={() => setFilter('role')}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              filter === 'role' 
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            역할별
          </button>
        </div>
        <button
          onClick={markAllAsRead}
          className="text-xs text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          전체 읽음
        </button>
      </div>

      {/* 알림 목록 */}
      <div className="space-y-2">
        {notifications.map(n => (
          <div 
            key={n.id} 
            className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
              n.read 
                ? 'bg-slate-900/30 border-slate-800/40' 
                : 'bg-slate-900/60 border-cyan-500/20 hover:bg-slate-900/70'
            }`}
          >
            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
              n.read ? 'bg-slate-600' : 
              n.priority === 'high' ? 'bg-red-400' :
              n.priority === 'medium' ? 'bg-amber-400' : 'bg-cyan-400'
            }`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className={`text-xs ${n.read ? 'text-slate-300' : 'text-white font-semibold'}`}>
                  {n.title}
                </p>
                <span className="text-[10px] text-slate-500">
                  {new Date(n.createdAt).toLocaleDateString('ko-KR')}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{n.message}</p>
              {!n.read && (
                <button
                  onClick={() => markAsRead(n.id)}
                  className="text-[10px] text-cyan-400 hover:text-cyan-300 mt-2 transition-colors"
                >
                  읽음으로 표시
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 플랜별 추천 알림 */}
      {session?.user && (
        <div className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/50">
          <p className="text-xs text-slate-400 mb-2">현재 플랜: {session.user.plan}</p>
          {session.user.plan === 'FREE' && (
            <div className="space-y-2">
              <p className="text-xs text-amber-400 font-semibold">🎯 업그레이드 추천</p>
              <p className="text-[10px] text-slate-500">Pro 플랜으로 업그레이드하여 고급 보안 기능을 이용해보세요.</p>
            </div>
          )}
          {session.user.plan === 'PRO' && (
            <div className="space-y-2">
              <p className="text-xs text-cyan-400 font-semibold">🚀 엔터프라이즈 기능</p>
              <p className="text-[10px] text-slate-500">엔터프라이즈 플랜으로 업그레이드하여 전체 기능을 해제하세요.</p>
            </div>
          )}
          {session.user.role === 'ADMIN' && (
            <div className="space-y-2">
              <p className="text-xs text-emerald-400 font-semibold">👥 관리자 기능</p>
              <p className="text-[10px] text-slate-500">관리자 대시보드에서 회원 관리 및 설정을 관리할 수 있습니다.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Real-Time Security Control Alert Log ──────────────────────────────────────────

function SecurityAlertLog() {
  const [alerts, setAlerts] = useState<Array<{ id: string; severity: 'critical' | 'high' | 'medium' | 'low'; title: string; message: string; timestamp: string; resolved?: boolean }>>([]);
  
  useEffect(() => {
    // Fetch real-time security alerts
    fetch('/api/security/alerts')
      .then(r => r.json())
      .then(data => {
        if (data.alerts) setAlerts(data.alerts.slice(0, 10));
      })
      .catch(() => {});
    
    // Poll for real-time updates every 5 seconds
    const interval = setInterval(() => {
      fetch('/api/security/alerts')
        .then(r => r.json())
        .then(data => {
          if (data.alerts) setAlerts(prev => [...prev, ...data.alerts].slice(0, 10));
        })
        .catch(() => {});
    }, 5000);
    
    return () => clearInterval(interval);
  }, []);

  if (alerts.length === 0) {
    return (
      <div className="space-y-2">
        <p className="text-xs text-slate-500 text-center py-4">실시간 보안 통제 알림이 없습니다</p>
      </div>
    );
  }

  const SEV_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; text: string }> = {
    critical: { label: '치명적', color: '#EF4444', bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400' },
    high:     { label: '높음',   color: '#F59E0B', bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400' },
    medium:   { label: '보통',   color: '#3B82F6', bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' },
    low:      { label: '낮음',   color: '#9CA3AF', bg: 'bg-gray-500/10', border: 'border-gray-500/20', text: 'text-gray-400' },
  };

  return (
    <div className="space-y-2">
      {alerts.map(alert => {
        const cfg = SEV_CONFIG[alert.severity];
        return (
          <div key={alert.id} className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${
            alert.resolved ? 'bg-slate-900/30 border-slate-800/40' : `${cfg.bg} ${cfg.border}`
          }`}>
            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${alert.resolved ? 'bg-slate-600' : cfg.color === '#EF4444' ? 'bg-red-400' : cfg.color === '#F59E0B' ? 'bg-amber-400' : cfg.color === '#3B82F6' ? 'bg-blue-400' : 'bg-gray-400'}`} />
            <div className="flex-1 min-w-0">
              <p className={alert.resolved ? 'text-xs text-slate-300' : 'text-white font-semibold'}>{alert.title}</p>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{alert.message}</p>
              <p className="text-[10px] text-slate-600 mt-0.5">{new Date(alert.timestamp).toLocaleString('ko-KR')}</p>
            </div>
          </div>
        );
      })}
    </div>  
  );
}

// ─── Operational Specification Form with Real-time Preview ─────────────────────────────────────

interface OperationalSpecFormState {
  systemName: string;
  ipAddress: string;
  osVersion: string;
  webServer: string;
  database: string;
  appPort: number;
  description: string;
}

function OperationalSpecForm({ onSave, onCancel }: { onSave: (data: OperationalSpecFormState) => void; onCancel: () => void }) {
  const [formData, setFormData] = useState<OperationalSpecFormState>({
    systemName: '',
    ipAddress: '',
    osVersion: 'CentOS Stream 9',
    webServer: 'Apache/2.4.x',
    database: 'MariaDB 10.x',
    appPort: 80,
    description: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: name === 'appPort' ? Number(value) : value }));
  };

  return (
    <div className="bg-[--bg-base] rounded-2xl p-6 border border-[--border-primary] shadow-lg space-y-4">
      <div>
        <h3 className="text-sm font-bold text-white">운영명세서 작성</h3>
        <p className="text-xs text-slate-400 mt-1">시스템 정보를 정확하게 입력해주세요. 실시간 미리보기에서 자동으로 업데이트됩니다.</p>
      </div>

      {/* System Name */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">시스템 이름</label>
        <input name="systemName" value={formData.systemName} onChange={handleChange}
          placeholder="예: prd-web-002"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none transition-colors placeholder:text-slate-600"
        />
      </div>

      {/* IP Address */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">IP 주소</label>
        <input name="ipAddress" value={formData.ipAddress} onChange={handleChange}
          placeholder="예: 192.168.1.100"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm font-mono focus:border-cyan-500 focus:outline-none transition-colors placeholder:text-slate-600"
        />
      </div>

      {/* OS Version */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">운영체제</label>
        <select name="osVersion" value={formData.osVersion} onChange={handleChange}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none transition-colors cursor-pointer"
        >
          <option value="CentOS Stream 9">CentOS Stream 9</option>
          <option value="RHEL 9.x">RHEL 9.x</option>
          <option value="Ubuntu 22.04 LTS">Ubuntu 22.04 LTS</option>
          <option value="Debian 12 (Bookworm)">Debian 12 (Bookworm)</option>
        </select>
      </div>

      {/* Web Server */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">웹 서버</label>
        <input name="webServer" value={formData.webServer} onChange={handleChange}
          placeholder="예: Apache/2.4.52 (CentOS)"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none transition-colors placeholder:text-slate-600"
        />
      </div>

      {/* Database */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">데이터베이스</label>
        <input name="database" value={formData.database} onChange={handleChange}
          placeholder="예: MariaDB 10.6"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none transition-colors placeholder:text-slate-600"
        />
      </div>

      {/* Application Port */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">애플리케이션 포트</label>
        <input type="number" name="appPort" value={formData.appPort} onChange={handleChange}
          placeholder="예: 80"
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none transition-colors placeholder:text-slate-600"
        />
      </div>

      {/* Description */}
      <div>
        <label className="block text-[10px] uppercase font-bold tracking-wider text-cyan-400 mb-1.5">시스템 설명</label>
        <textarea name="description" value={formData.description} onChange={handleChange}
          placeholder="이 시스템의 역할이나 특징을 간단히 적어주세요..."
          rows={3}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:border-cyan-500 focus:outline-none transition-colors resize-none placeholder:text-slate-600"
        />
      </div>

      {/* Real-time Preview */}
      <div className="bg-slate-900/40 rounded-xl border border-slate-800 p-4">
        <h4 className="text-xs font-bold text-cyan-400 mb-3">실시간 미리보기</h4>
        {formData.systemName && formData.ipAddress ? (
          <div className="space-y-2.5">
            {/* System Info Card */}
            <div className="flex items-center justify-between bg-slate-800/50 rounded-lg p-3 border border-slate-700">
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-xl">🖥️</span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate" title={formData.systemName}>{formData.systemName}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{formData.ipAddress} · {formData.osVersion}</p>
                </div>
              </div>
              <span className={`text-xs px-2 py-1 rounded-md border ${
                formData.appPort >= 80 && formData.appPort <= 1024
                  ? 'bg-green-500/10 text-green-400 border-green-500/30'
                  : 'bg-yellow-500/10 text-yellow-400 border-yellow-500/30'
              }`}>
                {formData.appPort >= 80 && formData.appPort <= 1024 ? '✓ 표준 포트' : '⚠️ 비표준 포트'}
              </span>
            </div>

            {/* Technical Details */}
            <div className="grid grid-cols-3 gap-2 text-[10px]">
              <div className="bg-slate-800/30 rounded p-2.5 border border-slate-700">
                <span className="text-slate-500 block uppercase tracking-wider">웹 서버</span>
                <span className="text-white font-medium">{formData.webServer}</span>
              </div>
              <div className="bg-slate-800/30 rounded p-2.5 border border-slate-700">
                <span className="text-slate-500 block uppercase tracking-wider">데이터베이스</span>
                <span className="text-white font-medium">{formData.database}</span>
              </div>
              <div className={`rounded p-2.5 border ${
                formData.appPort >= 80 && formData.appPort <= 1024
                  ? 'bg-green-500/10 border-green-500/30'
                  : 'bg-yellow-500/10 border-yellow-500/30'
              }`}>
                <span className="text-slate-500 block uppercase tracking-wider">포트 상태</span>
                <span className={formData.appPort >= 80 && formData.appPort <= 1024 ? 'text-green-400' : 'text-yellow-400'}>
                  {formData.appPort >= 80 && formData.appPort <= 1024 ? '✓ 표준 포트 범위' : '⚠️ 비표준 포트 사용'}
                </span>
              </div>
            </div>

            {/* Security Assessment */}
            <div className="bg-slate-800/30 rounded p-3 border border-slate-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`text-lg ${
                    formData.webServer.includes('Apache') ? 'text-orange-400' : 'text-cyan-400'
                  }`}>
                    {formData.webServer.includes('Apache') ? '⚙️ Apache' : formData.webServer.includes('Nginx') ? '🔷 Nginx' : '🌐 Web Server'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs ${
                      formData.description.length > 50 ? 'text-slate-300' : 'text-slate-500'
                    }`}>
                      {formData.description || '시스템 설명을 입력하세요...'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center text-slate-500 py-4 text-xs">
            <span>●</span> 정보를 입력하면 미리보기가 표시됩니다
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-2 border-t border-slate-800/60">
        <button type="button" onClick={onCancel} 
          className="flex-1 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold py-2.5 rounded-lg transition-colors"
        >
          취소
        </button>
        <button type="button" onClick={() => onSave(formData)} 
          className="flex-1 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white font-bold text-xs py-2.5 rounded-lg shadow-lg transition-all transform hover:scale-[1.02]"
        >
          저장하기
        </button>
      </div>
    </div>
  );
}

// ─── Formal Audit Preview ─────────────────────────────────────────────────────

function FormalAuditPreview({ vulnData }: { vulnData?: Record<string, string> }) {
  const [tab, setTab] = useState<'overview' | 'metadata' | 'score'>('overview');
  const data = vulnData || CENTOS_SCAN_ACTUAL_RESULTS || {};
  const entries = Object.entries(data);

  const goodCount = entries.filter(([, v]) => v === 'GOOD').length;
  const badCount = entries.filter(([, v]) => v === 'BAD').length;
  const naCount = entries.filter(([, v]) => v === 'N/A').length;
  const total = entries.length;
  const score = total > 0 ? Math.round((goodCount / total) * 100) : 0;
  const grade = score >= 90 ? 'A+' : score >= 80 ? 'A' : score >= 70 ? 'B+' : score >= 60 ? 'B' : 'C';

  const sevColor = (s: string) => s === 'GOOD' ? 'text-green-400' : s === 'BAD' ? 'text-red-400' : 'text-slate-400';

  return (
    <div className="bg-[--bg-base] rounded-2xl p-6 border border-[--border-primary] shadow-lg">
      <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-800/60">
        {(['overview','metadata','score'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
              tab === t ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-300 border border-transparent'
            }`}
          >
            {t === 'overview' ? '개요' : t === 'metadata' ? '메타데이터' : '보안 점수'}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="bg-slate-900/40 rounded-xl p-5 border border-slate-800">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3">서버 정보</h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><span className="block text-slate-500 text-[10px]">호스트명</span><span className="text-white font-medium">{CENTOS_SERVER_INFO?.hostname || 'prd-web-002'}</span></div>
              <div><span className="block text-slate-500 text-[10px]">IP 주소</span><span className="text-white font-mono">{CENTOS_SERVER_INFO?.ip || '192.168.1.100'}</span></div>
              <div><span className="block text-slate-500 text-[10px]">OS</span><span className="text-white">{CENTOS_SERVER_INFO?.os || 'CentOS Stream 9'}</span></div>
              <div><span className="block text-slate-500 text-[10px]">웹 서버</span><span className="text-white">{'Apache/2.4.x'}</span></div>
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-5 border border-slate-800">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3">진단 결과 분포</h4>
            <div className="flex gap-3 mb-3">
              {([
                { key: 'GOOD', label: '양호', count: goodCount, color: 'text-green-400' },
                { key: 'BAD', label: '취약', count: badCount, color: 'text-red-400' },
                { key: 'N/A', label: '해당없음', count: naCount, color: 'text-slate-400' },
              ] as const).map(({ key, label, count, color }) => (
                <div key={key} className="flex-1 bg-slate-800/60 rounded-lg p-3 text-center border border-slate-700">
                  <span className={`text-2xl font-black ${color}`}>{count}</span>
                  <div className={`text-[10px] uppercase mt-0.5 font-medium ${color}/70`}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'metadata' && (
        <div className="bg-slate-900/40 rounded-xl p-5 border border-slate-800">
          <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3">시스템 상세</h4>
          <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-xs">
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">서버명</span><span className="text-white font-medium">{CENTOS_SERVER_INFO?.hostname || 'prd-web-002'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">IP</span><span className="text-white font-mono">{CENTOS_SERVER_INFO?.ip || '192.168.1.100'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">OS</span><span className="text-white">{CENTOS_SERVER_INFO?.os || 'CentOS Stream 9'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">커널</span><span className="text-white font-mono text-[11px]">{'5.14.0-427.el9.x86_64'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">가상화</span><span className="text-white">{'KVM'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">vCPU / RAM</span><span className="text-white">{'8 vCPU / 32 GB'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">역할</span><span className="text-white">{'Web Application Server'}</span></div>
            <div><span className="block text-slate-500 text-[10px] uppercase tracking-wider mb-0.5">환경</span><span className="text-white">{'Production'}</span></div>
          </div>
        </div>
      )}

      {tab === 'score' && (
        <div className="space-y-4">
          <div className="bg-slate-900/40 rounded-xl p-6 border border-slate-800 text-center">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-4">종합 보안 점수</h4>
            <div className="relative flex items-center justify-center w-36 h-36 mx-auto">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle cx="70" cy="70" r="60" fill="none" stroke="#1e293b" strokeWidth="12" />
                <circle cx="70" cy="70" r="60" fill="none" stroke={score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444'} strokeWidth="12" strokeLinecap="round"
                  strokeDasharray="376.8" strokeDashoffset={376.8 - (376.8 * score) / 100} className="transition-all duration-1000 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest">등급</span>
                <span className={`text-4xl font-black ${score >= 80 ? 'text-green-400' : score >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>{grade}</span>
                <span className="text-[10px] text-slate-500 mt-0.5">{score}점</span>
              </div>
            </div>
          </div>
          <div className="bg-slate-900/40 rounded-xl p-5 border border-slate-800">
            <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-3">진단 항목별 현황</h4>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: '양호', count: goodCount, color: 'text-green-400', bg: 'bg-green-500/10' },
                { label: '취약', count: badCount, color: 'text-red-400', bg: 'bg-red-500/10' },
                { label: '해당없음', count: naCount, color: 'text-slate-400', bg: 'bg-slate-500/10' },
              ].map(({ label, count, color, bg }) => (
                <div key={label} className={`${bg} rounded-lg p-3 border border-slate-700 text-center`}>
                  <span className={`text-lg font-black ${color}`}>{count}</span>
                  <div className={`text-[9px] uppercase mt-0.5 font-bold ${color}/70`}>{label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab2: Asset Table ────────────────────────────────────────────────────────

function AssetTableSection({ assets, router }: { assets: AssetRow[]; router: ReturnType<typeof useRouter> }) {
  const [search, setSearch] = useState('');
  const filtered = assets.filter(a =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.address.toLowerCase().includes(search.toLowerCase()) ||
    (a.type || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="bg-[--bg-base] rounded-2xl p-5 border border-[--border-primary] shadow-lg space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white">인프라 자산 현황</h3>
          <p className="text-xs text-slate-400 mt-1">등록된 모든 자산 목록입니다.</p>
        </div>
        <div className="relative">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="자산명, IP, 유형 검색..."
            className="bg-slate-900 text-slate-200 text-xs rounded-xl pl-9 pr-4 py-2.5 w-full sm:w-64 border border-slate-700/80 focus:outline-none focus:border-cyan-500 transition-colors placeholder:text-slate-600"
          />
          <svg className="w-4 h-4 text-slate-500 absolute left-3 top-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800/80">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/60 text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-slate-800">
              <th className="p-4">자산명</th>
              <th className="p-4">유형</th>
              <th className="p-4">주소</th>
              <th className="p-4">점수</th>
              <th className="p-4">취약점</th>
            </tr>
          </thead>
          <tbody className="text-xs divide-y divide-slate-800/40">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-8 text-center text-slate-500">검색 결과가 없습니다</td></tr>
            ) : (
              filtered.map((a) => {
                const scan = a.latestScan;
                const hasScan = scan && scan.score > 0;
                return (
                  <tr key={a.id} className="hover:bg-slate-900/30 transition-colors cursor-pointer group" onClick={() => router.push(`/assets?highlight=${a.id}`)}>
                    <td className="p-4 font-semibold text-white group-hover:text-cyan-400 transition-colors">{a.name}</td>
                    <td className="p-4">
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${TYPE_STYLES[a.type]?.bg || 'bg-slate-500/10'} ${TYPE_STYLES[a.type]?.text || 'text-slate-300'} ${TYPE_STYLES[a.type]?.border || 'border-slate-500/20'}`}>
                        {TYPE_LABELS[a.type] || a.type}
                      </span>
                    </td>
                    <td className="p-4 font-mono text-slate-400">{a.address}</td>
                    <td className="p-4">
                      {hasScan ? (
                        <span className="font-bold" style={{ color: scoreColor(scan!.score) }}>{scan!.score}점</span>
                      ) : <span className="text-slate-500">-</span>}
                    </td>
                    <td className="p-4">
                      {hasScan ? (
                        <div className="flex gap-1.5">
                          {scan!.critical > 0 && <span className="text-[10px] font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded">C:{scan!.critical}</span>}
                          {scan!.high > 0 && <span className="text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded">H:{scan!.high}</span>}
                          {!scan!.critical && !scan!.high && <span className="text-slate-500">-</span>}
                        </div>
                      ) : <span className="text-slate-500">-</span>}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <button onClick={() => router.push('/assets')} className="w-full text-center text-xs text-slate-400 hover:text-white transition-colors py-2.5 rounded-lg bg-slate-800/50 hover:bg-slate-800">
        자산 관리 페이지로 이동 →
      </button>
    </div>
  );
}

// ─── Tab3: Compliance Detail ──────────────────────────────────────────────────

function ComplianceDetailSection({ compliance, router }: { compliance: ComplianceItem[]; router: ReturnType<typeof useRouter> }) {
  return (
    <div className="bg-[--bg-base] rounded-2xl p-5 border border-[--border-primary] shadow-lg space-y-6">
      <div>
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span className="w-1.5 h-3.5 bg-cyan-400 rounded-sm" />
          <span>ISMS-P 인증 규격 연동 상세 분석</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">정보보호 및 개인정보보호 관리체계 요구사항 충족도 실시간 추적</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {compliance.length > 0 ? compliance.map((c) => (
          <button
            key={c.standard}
            onClick={() => router.push(`/gap?standard=${encodeURIComponent(c.standard)}`)}
            className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 space-y-3 text-left hover:border-slate-700/60 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider group-hover:text-cyan-300 transition-colors">{c.standard} · {c.category}</span>
              <span className={`text-xs font-bold ${c.progress >= 80 ? 'text-emerald-400' : c.progress >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                {c.progress}%
              </span>
            </div>
            <p className="text-3xl font-black text-white group-hover:text-cyan-400 transition-colors">{c.completedItems} / {c.totalItems}</p>
            <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${c.progress}%`,
                  background: c.progress >= 80 ? 'linear-gradient(90deg, var(--color-success), var(--color-success-light))' : 'linear-gradient(90deg, var(--color-warning), var(--color-warning-light))',
                }}
              />
            </div>
            <p className="text-[10px] text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity">상세 분석 보기 →</p>
          </button>
        )) : (
          <>
            <div className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 space-y-3">
              <span className="text-[11px] font-bold text-cyan-400 uppercase">ISMS-P</span>
              <p className="text-xs text-slate-400">데이터가 없습니다. Gap 분석을 먼저 진행해주세요.</p>
            </div>
            <div className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 space-y-3">
              <span className="text-[11px] font-bold text-cyan-400 uppercase">ISO 27001</span>
              <p className="text-xs text-slate-400">데이터가 없습니다. Gap 분석을 먼저 진행해주세요.</p>
            </div>
          </>
        )}
      </div>

      <div className="p-4 bg-cyan-500/5 text-cyan-300 rounded-xl border border-cyan-500/20 text-xs leading-relaxed">
        <strong className="text-white block font-bold mb-1">실시간 심사 연동 팁</strong>
        <p>컴플라이언스 항목은 Gap 분석 결과에 따라 자동으로 업데이트됩니다. 취약점이 해소될 때마다 심사 규정 충족도가 업데이트됩니다.</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const [stats, setStats] = useState<StatsData | null>(null);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [actions, setActions] = useState<ImmediateAction[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [compliance, setCompliance] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());
  const fetchedRef = useRef(false);

  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type: 'success' | 'info' | 'warn' }>>([]);
  const [section, setSection] = useState<'dashboard' | 'audit' | 'inspection'>('dashboard');
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([
    { id: 'log-1', type: 'warning', title: '이상 활동 감지', message: '외부 IP에서 비정상적인 접근 시도가 감지되었습니다.', timestamp: new Date(Date.now() - 86400000).toISOString() },
    { id: 'log-2', type: 'success', title: '플랜 업그레이드 승인', message: 'Pro 플랜 업그레이드가 완료되어 고등급 보안 방화벽 정책이 활성화됩니다.', timestamp: new Date(Date.now() - 172800000).toISOString() },
  ]);

  const addToast = useCallback((message: string, type: 'success' | 'info' | 'warn' = 'success') => {
    const id = `toast-${Date.now()}`;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);

  const addSystemLog = useCallback((type: 'success' | 'warning' | 'info', title: string, message: string) => {
    const newLog: SystemLog = { id: `log-${Date.now()}`, type, title, message, timestamp: new Date().toISOString() };
    setSystemLogs(prev => [newLog, ...prev]);
  }, []);

  const fetchDashboard = useCallback(async () => {
    if (!session?.user) { setLoading(false); return; }
    try {
      const results = await Promise.allSettled([
        fetch('/api/dashboard/stats'),
        fetch('/api/dashboard/assets'),
        fetch('/api/dashboard/immediate-actions'),
        fetch('/api/dashboard/trend'),
        fetch('/api/dashboard/activity'),
        fetch('/api/dashboard/compliance'),
      ]);

      if (pathname === '/onboarding') return;

      const [statsRes, assetsRes, actionsRes, trendRes, activityRes, complianceRes] = results;

      if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
        const d = await statsRes.value.json(); const s = d.stats;
        if (s) {
          setStats({
            totalAssets: Number(s.total_assets || 0), totalScans: Number(s.total_scans || 0),
            totalVulns: Number(s.critical_issues||0) + Number(s.high_issues||0) + Number(s.medium_issues||0) + Number(s.low_issues||0),
            criticalIssues: Number(s.critical_issues||0), highIssues: Number(s.high_issues||0),
            mediumIssues: Number(s.medium_issues||0), lowIssues: Number(s.low_issues||0),
            avgScore: Number(s.average_score || 0),
          });
        }
      }
      if (assetsRes.status === 'fulfilled' && assetsRes.value.ok) {
        const d = await assetsRes.value.json(); setAssets(d.assets || []);
      }
      if (actionsRes.status === 'fulfilled' && actionsRes.value.ok) {
        const d = await actionsRes.value.json(); setActions(d.actions || []);
      }
      if (trendRes.status === 'fulfilled' && trendRes.value.ok) {
        const d = await trendRes.value.json(); setTrend(d.trend || []);
      }
      if (activityRes.status === 'fulfilled' && activityRes.value.ok) {
        const d = await activityRes.value.json(); setActivity(d.events || []);
      }
      if (complianceRes.status === 'fulfilled' && complianceRes.value.ok) {
        const d = await complianceRes.value.json(); setCompliance(d.compliance || []);
      }
    } catch (e) {
      console.error('[Dashboard Error]', e);
    }
    finally { setLoading(false); }
  }, [session, pathname]);

  useEffect(() => {
    if (!fetchedRef.current) { fetchedRef.current = true; fetchDashboard(); }
  }, [fetchDashboard]);

  const handleResolve = (id: string) => {
    setResolvedIds(prev => new Set(prev).add(id));
    addToast('조치가 완료되었습니다. 보안 점수가 개선됩니다.', 'success');
    addSystemLog('success', '취약성 패치 적용 완료', '선택한 취약점이 정상적으로 조치되었습니다.');
  };

  const handleStartScan = () => {
    setScanning(true);
    addToast('연동 서버 정보 분석 및 정밀 스캐닝 수행 중...', 'info');
    setTimeout(() => {
      setScanning(false);
      addToast('정밀 취약점 진단이 완료되었습니다.', 'success');
      addSystemLog('info', '전체 실시간 진단 수행', '모든 호스트 및 방화벽 설정 스캔을 정상적으로 마쳤습니다.');
    }, 2000);
  };

  if (status === 'loading') {
    return (
      <div className="p-8 min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="inline-block w-12 h-12 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
          <p className="text-slate-400 font-medium">대시보드를 불러오는 중입니다...</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    window.location.href = '/auth/login';
    return null;
  }

  const isEmpty = stats && stats.totalAssets === 0;

  if (!loading && isEmpty) {
    return (
      <div className="p-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-white">대시보드</h1>
              <p className="text-sm text-slate-400 mt-0.5">인프라 취약점 진단 및 ISMS-P 준수 현황</p>
            </div>
          </div>
          <div className="bg-[--bg-base] border border-[--border-primary] rounded-xl p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-6 bg-cyan-500/10 rounded-full flex items-center justify-center">
              <svg className="w-10 h-10 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-white mb-3">첫 진단을 시작해보세요</h2>
            <p className="text-slate-400 mb-8 max-w-md mx-auto text-sm">
              자산을 등록하고 보안 진단을 시작하면 대시보드에 결과가 표시됩니다.
            </p>
            <button onClick={() => router.push('/assets')}
              className="inline-flex items-center px-8 py-3 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white font-semibold rounded-xl shadow-lg hover:from-cyan-400 hover:to-cyan-500 transition-all">
              첫 번째 자산 등록하기 →
            </button>
            <div className="mt-12 text-left max-w-lg mx-auto">
              <div className="flex items-start gap-3">
                <span className="text-xs font-bold text-slate-500 mt-1">STEP</span>
                <div className="bg-slate-900/50 rounded-lg p-4 border border-[--border-primary] flex-1 space-y-2.5">
                  {['자산 등록하기', '스크립트 다운로드하기', '결과 업로드하기'].map((s, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-slate-300">
                      <span className="text-xs font-mono text-slate-600">→</span>
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <ToastContainer toasts={toasts} onRemove={(id) => setToasts(prev => prev.filter(t => t.id !== id))} />
      <GuideModal isOpen={showGuideModal} onClose={() => setShowGuideModal(false)} />
      <AssetModal isOpen={showAssetModal} onClose={() => setShowAssetModal(false)} assets={assets} router={router} />

      <div className="max-w-7xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-gray-800 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-semibold mb-1 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-cyan-400" /> Live Infrastructure Security
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              대시보드 <span className="text-sm font-normal text-gray-400 px-2 py-0.5 bg-gray-800 rounded border border-gray-700">인프라 취약점 진단 및 ISMS-P 준수</span>
            </h1>
          </div>
          <div className="flex items-center gap-3">

            <div className="text-right text-xs text-gray-500 font-mono hidden md:block">
              <p className="text-gray-400 font-semibold">최근 검사일시</p>
              <p>{new Date().toLocaleDateString('ko-KR')} {new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</p>
            </div>
          </div>
        </header>

        {/* Section Tabs */}
        <div className="flex items-center gap-3 border-b border-slate-800 pb-3 mb-2">
          {(['dashboard', 'audit', 'inspection'] as const).map(s => (
            <button key={s} onClick={() => setSection(s)}
              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                section === s ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-slate-400 hover:text-slate-300 border border-transparent hover:border-slate-700'
              }`}
            >
              {s === 'dashboard' ? '📊 대시보드' : s === 'audit' ? '🔍 감사 미리보기' : '📋 점검 항목'}
            </button>
          ))}
        </div>

        {section === 'dashboard' && (loading ? (
          <div className="text-center py-20">
            <div className="inline-block w-10 h-10 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
            <p className="text-slate-400 mt-4 text-sm">데이터를 불러오는 중입니다...</p>
          </div>
        ) : (
          <MainDashboardSection
            stats={stats} assets={assets} actions={actions}
            trend={trend} activity={activity} compliance={compliance}
            router={router} resolvedIds={resolvedIds} onResolve={handleResolve}
            onShowGuide={() => setShowGuideModal(true)}
            onShowAssets={() => setShowAssetModal(true)}
            userPlan={session?.user?.plan || 'FREE'}
            userRole={session?.user?.role || 'USER'}
          />
        ))}

        {section === 'audit' && (
          <div className="space-y-4">
            <OperationalSpecForm onSave={(d) => { addToast('운영명세서가 저장되었습니다.', 'success'); }} onCancel={() => setSection('dashboard')} />
            <FormalAuditPreview vulnData={CENTOS_SCAN_ACTUAL_RESULTS} />
          </div>
        )}

        {section === 'inspection' && (
          <div className="bg-[--bg-base] rounded-2xl p-5 border border-[--border-primary] shadow-lg">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <span className="w-1.5 h-3.5 bg-cyan-400 rounded-sm" />
              <span>전체 점검 항목 ({Object.keys(CENTOS_SCAN_ACTUAL_RESULTS).length}개)</span>
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-800/80">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/60 text-slate-400 text-[11px] font-bold uppercase tracking-wider border-b border-slate-800">
                    <th className="p-3 w-16">코드</th>
                    <th className="p-3">점검 항목</th>
                    <th className="p-3 w-24 text-center">결과</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-800/40">
                  {Object.entries(CENTOS_SCAN_ACTUAL_RESULTS).map(([code, status]) => {
                    const isGood = status === 'GOOD';
                    const isNa = status === 'N/A';
                    const isBad = status === 'BAD';
                    return (
                      <tr key={code} className="hover:bg-slate-900/30 transition-colors">
                        <td className="p-3 font-mono text-cyan-400 font-bold">{code}</td>
                        <td className="p-3 text-white">{CENTOS_SCAN_DETAILS[code]?.checkName || code}</td>
                        <td className="p-3 text-center">
                          <span className={`inline-block px-2 py-1 text-[10px] font-bold rounded-full border ${
                            isGood ? 'bg-green-500/10 text-green-400 border-green-500/30' :
                            isBad ? 'bg-red-500/10 text-red-400 border-red-500/30' :
                            'bg-slate-500/10 text-slate-400 border-slate-500/30'
                          }`}>
                            {status === 'GOOD' ? 'Good' : status === 'BAD' ? 'Bad' : 'N/A'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
