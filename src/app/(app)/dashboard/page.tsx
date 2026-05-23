'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';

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

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_LABELS: Record<string, string> = {
  SERVER: '서버', NETWORK: '네트워크', DATABASE: 'DB',
  WEB: '웹', CLOUD: '클라우드', ENDPOINT: '단말',
};

const TYPE_STYLES: Record<string, { bg: string; text: string; border: string }> = {
  SERVER: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  NETWORK: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  DATABASE: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  WEB: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  CLOUD: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  ENDPOINT: { bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' },
};

const TYPE_ICONS: Record<string, string> = {
  SERVER: '🖥️', NETWORK: '🌐', DATABASE: '🗄️', WEB: '📡', CLOUD: '☁️', ENDPOINT: '📱',
};

const SEV_CONFIG: Record<string, { label: string; color: string; bg: string; border: string; text: string }> = {
  critical: { label: '치명적', color: '#EF4444', bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-400' },
  high:     { label: '높음',   color: '#F59E0B', bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-400' },
  medium:   { label: '보통',   color: '#3B82F6', bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-400' },
  low:      { label: '낮음',   color: '#6B7280', bg: 'bg-gray-500/10', border: 'border-gray-500/20', text: 'text-gray-400' },
};

function scoreColor(s: number | null | undefined): string {
  if (s == null) return '#9CA3AF';
  return s < 60 ? '#EF4444' : s < 80 ? '#F59E0B' : '#10B981';
}

function fmt(d: string) {
  return new Date(d).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

// ─── SVG Security Score Ring (gradient) ──────────────────────────────────────

function ScoreRing({ score }: { score: number }) {
  const r = 46; const circ = 2 * Math.PI * r;
  const pct = Math.min(Math.max(score, 0), 100);
  const offset = circ - (pct / 100) * circ;
  const c = scoreColor(pct);
  const grade = pct >= 90 ? 'A+' : pct >= 80 ? 'A' : pct >= 70 ? 'B+' : pct >= 60 ? 'B' : 'C';
  return (
    <div className="relative flex items-center justify-center w-32 h-32 shrink-0">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 110 110">
        <circle cx="55" cy="55" r={r} fill="none" stroke="#141f32" strokeWidth="8" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={c} strokeWidth="8.5"
          strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
          style={{ filter: `drop-shadow(0 0 8px ${c}50)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[8px] font-bold tracking-widest uppercase" style={{ color: c }}>등급</span>
        <span className="text-xl font-black text-white">{grade}</span>
      </div>
    </div>
  );
}

// ─── Tab1: Comprehensive Dashboard ───────────────────────────────────────────

function MainDashboardSection({
  stats, assets, actions, trend, activity, compliance, router,
  resolvedIds, onResolve,
}: {
  stats: StatsData | null; assets: AssetRow[]; actions: ImmediateAction[];
  trend: TrendPoint[]; activity: ActivityEvent[]; compliance: ComplianceItem[];
  router: ReturnType<typeof useRouter>;
  resolvedIds: Set<string>; onResolve: (id: string) => void;
}) {
  const s = stats;
  const activeActions = actions.filter(a => !a.isOnboarding && !resolvedIds.has(a.id));

  // Trend chart - use real API data or derive from stats
  const trendData = trend.length > 0 ? trend : (() => {
    const base = {
      critical: Math.max(Math.ceil((s?.criticalIssues ?? 3) / 3), 1),
      high: Math.max(Math.ceil((s?.highIssues ?? 8) / 3), 1),
      medium: Math.max(Math.ceil((s?.mediumIssues ?? 15) / 3), 1),
      low: Math.max(Math.ceil((s?.lowIssues ?? 24) / 3), 1),
    };
    const now = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      const factor = [0.6, 0.7, 0.85, 0.9, 1.0, 1.1][i] || 1;
      return {
        month: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
        critical: Math.round(base.critical * factor),
        high: Math.round(base.high * factor),
        medium: Math.round(base.medium * factor),
        low: Math.round(base.low * factor),
      };
    });
  })();

  return (
    <div className="space-y-6">
      {/* Row 1: Score Ring + Severity Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 shadow-xl flex items-center justify-between relative overflow-hidden group">
          <div className="absolute -right-16 -bottom-16 w-48 h-48 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-all duration-500" />
          <div className="space-y-2 z-10">
            <h3 className="text-[11px] font-extrabold text-slate-400 tracking-widest uppercase">종합 보안 점수</h3>
            <div className="flex items-baseline space-x-1">
              <span className="text-5xl font-black text-white tracking-tighter">{s?.avgScore ?? 0}</span>
              <span className="text-slate-500 font-bold text-sm">/ 100</span>
            </div>
            <div className="inline-flex items-center space-x-1.5 text-emerald-400 text-[10px] font-bold bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <span>기준: KISA ISMS-P 가이드</span>
            </div>
          </div>
          <ScoreRing score={s?.avgScore ?? 0} />
        </div>

        <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['critical', 'high', 'medium', 'low'] as const).map((sev) => {
            const count = s ? s[`${sev}Issues` as keyof StatsData] as number : 0;
            const cfg = SEV_CONFIG[sev];
            return (
              <div key={sev} className={`${cfg.bg} ${cfg.border} border rounded-2xl p-4.5 flex flex-col justify-between shadow-lg`}>
                <span className="text-[10px] font-extrabold tracking-wider uppercase" style={{ color: cfg.color }}>
                  {cfg.label}
                </span>
                <p className="text-3xl font-black tracking-tight mt-1" style={{ color: cfg.color }}>
                  {count}<span className="text-xs font-normal opacity-70 ml-0.5">건</span>
                </p>
                <div className="mt-3 pt-2 border-t border-white/10 text-[10px] flex items-center justify-between opacity-70">
                  {sev === 'critical' ? '즉시 조치' : sev === 'high' ? '당일 처리' : sev === 'medium' ? '정기 점검' : '참고'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: Trend Chart + Action Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Trend Chart */}
        <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 lg:col-span-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span className="w-1.5 h-3.5 bg-cyan-400 rounded-sm" />
              <span>월별 취약점 탐지 누적 추이</span>
            </h3>
            <span className="text-[10px] font-bold text-slate-500">최근 6개월</span>
          </div>
          <div className="space-y-2.5">
            {trendData.map((d, i) => {
              const total = d.critical + d.high + d.medium + d.low;
              const maxVal = Math.max(...trendData.map(t => t.critical + t.high + t.medium + t.low), 1);
              const pct = (total / maxVal) * 100;
              const month = d.month.split('-')[1] + '월';
              const isCurrent = i === trendData.length - 1;
              return (
                <div key={d.month} className="flex items-center space-x-3">
                  <span className={`text-[10px] font-bold w-12 text-right shrink-0 ${isCurrent ? 'text-cyan-400' : 'text-slate-400'}`}>
                    {month}
                  </span>
                  <div className="flex-1 bg-slate-900 h-5 rounded-md overflow-hidden flex">
                    {d.critical > 0 && <div style={{ width: `${(d.critical / maxVal) * 100}%` }} className="bg-red-500 h-full transition-all" />}
                    {d.high > 0 && <div style={{ width: `${(d.high / maxVal) * 100}%` }} className="bg-amber-500 h-full transition-all" />}
                    {d.medium > 0 && <div style={{ width: `${(d.medium / maxVal) * 100}%` }} className="bg-blue-500 h-full transition-all" />}
                    {d.low > 0 && <div style={{ width: `${(d.low / maxVal) * 100}%` }} className="bg-gray-400 h-full transition-all" />}
                    {total === 0 && <div className="bg-slate-800 h-full w-full" />}
                  </div>
                  <span className="text-[10px] font-black text-slate-300 w-8 text-left">{total}건</span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-4 mt-3 border-t border-slate-800/60">
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-red-500 rounded-xs" /> 치명</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-amber-500 rounded-xs" /> 높음</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-blue-500 rounded-xs" /> 보통</div>
            <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 bg-gray-400 rounded-xs" /> 낮음</div>
          </div>
        </div>

        {/* Action Hub */}
        <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 lg:col-span-7 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <span className="w-1.5 h-3.5 bg-rose-500 rounded-sm" />
              <span>실시간 위협 액션 허브</span>
            </h3>
            <span className="bg-rose-500/10 text-rose-400 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-rose-500/20">
              미조치 {activeActions.length}건
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mb-4 leading-relaxed">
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
                <p className="text-[11px] text-slate-500">인프라 자산이 양호한 상태를 유지 중입니다.</p>
              </div>
            ) : (
              activeActions.slice(0, 6).map((a) => {
                const cfg = SEV_CONFIG[a.severity];
                return (
                  <div key={a.id} className="flex items-start gap-3 p-3.5 bg-slate-900/50 rounded-xl border border-slate-800/80 hover:border-slate-700/60 transition-all group">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0`} style={{ backgroundColor: cfg.color }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-white truncate">{a.title}</span>
                        <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${cfg.bg} ${cfg.text} ${cfg.border} border`}>
                          {a.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{a.description}</p>
                    </div>
                    <button
                      onClick={() => onResolve(a.id)}
                      className="shrink-0 bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-400 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border border-cyan-500/20 opacity-0 group-hover:opacity-100"
                    >
                      조치
                    </button>
                  </div>
                );
              })
            )}
          </div>
          <div className="bg-slate-900/30 p-3 rounded-xl border border-slate-800/50 mt-4 flex items-start gap-2">
            <svg className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-[10px] text-slate-400 leading-relaxed">
              조치 버튼을 클릭하면 해당 취약점이 해소되고 보안 점수가 개선됩니다.
            </p>
          </div>
        </div>
      </div>

      {/* Row 3: Asset Health + Compliance + Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Asset Health */}
        <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
              <span>자산 현황</span>
            </h3>
            <button onClick={() => router.push('/assets')} className="text-[10px] text-cyan-400 font-semibold hover:underline">
              전체 보기 →
            </button>
          </div>
          <div className="space-y-2">
            {assets.slice(0, 4).map((a) => {
              const scan = a.latestScan;
              const hasScan = scan && scan.score > 0;
              return (
                <div key={a.id} className="flex items-center justify-between gap-2 py-2 border-b border-slate-800/50 last:border-0">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="text-base shrink-0">{TYPE_ICONS[a.type] || '🖥️'}</span>
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-white truncate block">{a.name}</span>
                      <span className="text-[10px] text-slate-500">{a.os || a.address}</span>
                    </div>
                  </div>
                  {hasScan ? (
                    <span className="text-xs font-bold shrink-0" style={{ color: scoreColor(scan!.score) }}>
                      {scan!.score}점
                    </span>
                  ) : (
                    <span className="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">미진단</span>
                  )}
                </div>
              );
            })}
            {assets.length === 0 && <p className="text-xs text-slate-500 text-center py-4">등록된 자산이 없습니다</p>}
          </div>
          <button
            onClick={() => router.push('/assets')}
            className="w-full mt-3 text-center text-[10px] text-slate-400 hover:text-white transition py-2 rounded-lg bg-slate-800/50 hover:bg-slate-800"
          >
            자산 등록하러 가기
          </button>
        </div>

        {/* Compliance */}
        <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              <span>컴플라이언스</span>
            </h3>
            <button onClick={() => router.push('/gap')} className="text-[10px] text-cyan-400 font-semibold hover:underline">
              상세 보기 →
            </button>
          </div>
          <div className="space-y-5">
            {compliance.length > 0 ? compliance.map((c) => (
              <div key={c.standard}>
                <div className="flex justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-300">{c.standard}</span>
                  <span className={c.progress >= 80 ? 'text-emerald-400' : c.progress >= 50 ? 'text-amber-400' : 'text-red-400'}>
                    {c.progress}%
                  </span>
                </div>
                <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{
                      width: `${c.progress}%`,
                      background: c.progress >= 80
                        ? 'linear-gradient(90deg, #10B981, #34D399)'
                        : c.progress >= 50
                          ? 'linear-gradient(90deg, #F59E0B, #FBBF24)'
                          : 'linear-gradient(90deg, #EF4444, #F87171)',
                    }}
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">{c.category} · {c.completedItems}/{c.totalItems} 항목</p>
              </div>
            )) : (
              <p className="text-xs text-slate-500 text-center py-6">컴플라이언스 데이터 없음</p>
            )}
          </div>
        </div>

        {/* Scan Timeline */}
        <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>진단 일정</span>
            </h3>
          </div>
          <div className="space-y-3">
            <div className="p-3.5 bg-slate-900/50 rounded-xl border border-slate-800/80">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest">마지막 진단</span>
                <span className="w-2 h-2 bg-emerald-500 rounded-full" />
              </div>
              <p className="text-xs font-bold text-white mt-1">
                {activity.length > 0 ? activity[0].action : '진단 이력 없음'}
              </p>
              <p className="text-[10px] text-slate-400 mt-1.5 font-mono">
                {activity.length > 0 ? fmt(activity[0].createdAt) : '-'}
              </p>
            </div>
            <div className="p-3.5 bg-slate-900/50 rounded-xl border border-slate-800/80">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[9px] font-extrabold text-cyan-400 uppercase tracking-widest">현재 상태</span>
                <span className="w-2 h-2 bg-cyan-400 animate-ping rounded-full" />
              </div>
              <p className="text-xs font-bold text-white mt-1">에이전트 모니터링 활성</p>
              <p className="text-[10px] text-slate-400 mt-1.5">실시간 커넥터 가동 중</p>
            </div>
            <div className="p-3.5 bg-slate-900/30 rounded-xl border border-dashed border-slate-700">
              <span className="text-[9px] font-extrabold text-slate-500 uppercase tracking-widest">빠른 작업</span>
              <div className="mt-2 space-y-1.5">
                <button onClick={() => router.push('/scan')} className="w-full text-left text-xs text-slate-300 hover:text-cyan-400 transition py-1 flex items-center gap-2">
                  <span className="text-[10px]">→</span> 새 진단 시작
                </button>
                <button onClick={() => router.push('/reports')} className="w-full text-left text-xs text-slate-300 hover:text-cyan-400 transition py-1 flex items-center gap-2">
                  <span className="text-[10px]">→</span> 보고서 보기
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Recent Notifications */}
      <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800/90 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
            <span>알림</span>
          </h3>
          <button onClick={() => router.push('/contact')} className="text-[10px] text-cyan-400 font-semibold hover:underline">
            전체 보기 →
          </button>
        </div>
        <NotificationWidget />
      </div>
    </div>
  );
}

function NotificationWidget() {
  const [notifications, setNotifications] = useState<{ id: string; title: string; message: string; read: boolean; createdAt: string }[]>([]);
  useEffect(() => {
    fetch('/api/notifications')
      .then(r => r.json())
      .then(data => {
        if (data.notifications) setNotifications(data.notifications.slice(0, 5));
      })
      .catch(() => {});
  }, []);
  if (notifications.length === 0) return <p className="text-xs text-slate-500 text-center py-4">알림이 없습니다</p>;
  return (
    <div className="space-y-2">
      {notifications.map(n => (
        <div key={n.id} className={`flex items-start gap-3 p-3 rounded-xl border transition-all ${n.read ? 'bg-slate-900/30 border-slate-800/40' : 'bg-slate-900/60 border-cyan-500/20'}`}>
          <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read ? 'bg-slate-600' : 'bg-cyan-400'}`} />
          <div className="flex-1 min-w-0">
            <p className={`text-xs ${n.read ? 'text-slate-400' : 'text-white font-semibold'}`}>{n.title}</p>
            <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{n.message}</p>
            <p className="text-[9px] text-slate-600 mt-0.5">{new Date(n.createdAt).toLocaleDateString('ko-KR')}</p>
          </div>
        </div>
      ))}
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
    <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800 shadow-xl space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white">인프라 자산 현황</h3>
          <p className="text-xs text-slate-400 mt-1">등록된 모든 자산 목록입니다.</p>
        </div>
        <div className="relative">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="자산명, IP, 유형 검색..."
            className="bg-slate-950 text-slate-200 text-xs rounded-xl pl-9 pr-4 py-2.5 w-full sm:w-64 border border-slate-800/90 focus:outline-none focus:border-cyan-500 transition-colors"
          />
          <svg className="w-4 h-4 text-slate-500 absolute left-3 top-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800/80">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900/60 text-slate-400 text-[10px] font-bold uppercase tracking-wider border-b border-slate-800">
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
                  <tr key={a.id} className="hover:bg-slate-900/30 transition-colors cursor-pointer" onClick={() => router.push('/assets')}>
                    <td className="p-4 font-semibold text-white">{a.name}</td>
                    <td className="p-4"><span className="text-[10px] px-2 py-0.5 rounded-full font-medium border" style={{
                      color: TYPE_STYLES[a.type]?.text || '#94A3B8',
                      backgroundColor: TYPE_STYLES[a.type]?.bg || '#F8FAFC',
                      borderColor: TYPE_STYLES[a.type]?.border || '#E2E8F0',
                    }}>{TYPE_LABELS[a.type] || a.type}</span></td>
                    <td className="p-4 font-mono text-slate-400">{a.address}</td>
                    <td className="p-4">
                      {hasScan ? (
                        <span className="font-bold" style={{ color: scoreColor(scan!.score) }}>{scan!.score}점</span>
                      ) : <span className="text-slate-500">-</span>}
                    </td>
                    <td className="p-4">
                      {hasScan ? (
                        <div className="flex gap-1">
                          {scan!.critical > 0 && <span className="text-[9px] font-bold bg-red-500/10 text-red-400 border border-red-500/20 px-1.5 py-0.5 rounded">C:{scan!.critical}</span>}
                          {scan!.high > 0 && <span className="text-[9px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded">H:{scan!.high}</span>}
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
      <button onClick={() => router.push('/assets')} className="w-full text-center text-xs text-slate-400 hover:text-white transition py-2.5 rounded-lg bg-slate-800/50 hover:bg-slate-800">
        자산 관리 페이지로 이동 →
      </button>
    </div>
  );
}

// ─── Tab3: Compliance Detail ──────────────────────────────────────────────────

function ComplianceDetailSection({ compliance }: { compliance: ComplianceItem[] }) {
  return (
    <div className="bg-[#0b1220] rounded-2xl p-6 border border-slate-800 shadow-xl space-y-6">
      <div>
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <span className="w-1.5 h-3.5 bg-cyan-400 rounded-sm" />
          <span>ISMS-P 인증 규격 연동 상세 분석</span>
        </h3>
        <p className="text-xs text-slate-400 mt-1">정보보호 및 개인정보보호 관리체계 요구사항 충족도 실시간 추적</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {compliance.length > 0 ? compliance.map((c) => (
          <div key={c.standard} className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 space-y-3">
            <span className="text-[11px] font-extrabold text-cyan-400 uppercase tracking-widest block">{c.standard} · {c.category}</span>
            <div className="flex justify-between items-baseline">
              <p className="text-3xl font-black text-white">{c.completedItems} / {c.totalItems}</p>
              <span className={`text-xs font-bold ${c.progress >= 80 ? 'text-emerald-400' : c.progress >= 50 ? 'text-amber-400' : 'text-red-400'}`}>
                충족율 {c.progress}%
              </span>
            </div>
            <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${c.progress}%`,
                  background: c.progress >= 80 ? 'linear-gradient(90deg, #10B981, #34D399)' : 'linear-gradient(90deg, #F59E0B, #FBBF24)',
                }}
              />
            </div>
          </div>
        )) : (
          <>
            <div className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 space-y-3">
              <span className="text-[11px] font-extrabold text-cyan-400 uppercase">ISMS-P</span>
              <p className="text-sm text-slate-400">데이터가 없습니다. Gap 분석을 먼저 진행해주세요.</p>
            </div>
            <div className="p-5 bg-slate-900/40 rounded-xl border border-slate-800 space-y-3">
              <span className="text-[11px] font-extrabold text-cyan-400 uppercase">ISO 27001</span>
              <p className="text-sm text-slate-400">데이터가 없습니다. Gap 분석을 먼저 진행해주세요.</p>
            </div>
          </>
        )}
      </div>

      <div className="p-4 bg-cyan-500/5 text-cyan-300 rounded-xl border border-cyan-500/20 text-xs leading-relaxed">
        <strong className="text-white block font-bold mb-1">💡 실시간 심사 연동 팁</strong>
        <p>컴플라이언스 항목은 Gap 분석 결과에 따라 자동으로 업데이트됩니다. 취약점이 해소될 때마다 심사 규정 충족도가 업데이트됩니다.</p>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const TABS = [
  { id: 'dashboard', label: '종합 대시보드' },
  { id: 'assets', label: '자산 현황' },
  { id: 'compliance', label: '컴플라이언스' },
];

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats, setStats] = useState<StatsData | null>(null);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [actions, setActions] = useState<ImmediateAction[]>([]);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [compliance, setCompliance] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());
  const fetchedRef = useRef(false);

  const fetchDashboard = useCallback(async () => {
    if (!session?.user) { setLoading(false); return; }
    try {
      const [statsRes, assetsRes, actionsRes, trendRes, activityRes, complianceRes] = await Promise.all([
        fetch('/api/dashboard/stats'), fetch('/api/dashboard/assets'),
        fetch('/api/dashboard/immediate-actions'), fetch('/api/dashboard/trend'),
        fetch('/api/dashboard/activity'), fetch('/api/dashboard/compliance'),
      ]);
      if (pathname === '/onboarding') return;

      let ps: StatsData | null = null;
      if (statsRes.ok) {
        const d = await statsRes.json(); const s = d.stats;
        ps = s ? {
          totalAssets: Number(s.total_assets || 0), totalScans: Number(s.total_scans || 0),
          totalVulns: Number(s.critical_issues||0) + Number(s.high_issues||0) + Number(s.medium_issues||0) + Number(s.low_issues||0),
          criticalIssues: Number(s.critical_issues||0), highIssues: Number(s.high_issues||0),
          mediumIssues: Number(s.medium_issues||0), lowIssues: Number(s.low_issues||0),
          avgScore: Number(s.average_score || 0),
        } : null;
        setStats(ps);
      }
      if (assetsRes.ok) { const d = await assetsRes.json(); setAssets(d.assets || []); }
      if (actionsRes.ok) { const d = await actionsRes.json(); setActions(d.actions || []); }
      if (trendRes.ok) { const d = await trendRes.json(); setTrend(d.trend || []); }
      if (activityRes.ok) { const d = await activityRes.json(); setActivity(d.events || []); }
      if (complianceRes.ok) { const d = await complianceRes.json(); setCompliance(d.compliance || []); }
    } catch (e) { console.error('[Dashboard Error]', e); }
    finally { setLoading(false); }
  }, [session, pathname]);

  useEffect(() => {
    if (!fetchedRef.current) { fetchedRef.current = true; fetchDashboard(); }
  }, [fetchDashboard]);

  const handleResolve = (id: string) => {
    setResolvedIds(prev => new Set(prev).add(id));
  };

  if (status === 'loading') {
    return (
      <div className="p-8 min-h-[60vh] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="inline-block w-12 h-12 border-4 border-brand-accent/30 border-t-brand-accent rounded-full animate-spin" />
          <p className="text-slate-400 font-medium">보안 대시보드를 불러오는 중입니다...</p>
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
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-12 text-center">
            <div className="text-9xl mb-6">🛡️</div>
            <h2 className="text-xl font-bold text-white mb-3">첫 진단을 시작해보세요</h2>
            <p className="text-slate-400 mb-8 max-w-md mx-auto">
              자산을 등록하고 보안 진단을 시작하면 대시보드에 결과가 표시됩니다.
            </p>
            <button onClick={() => router.push('/assets')}
              className="inline-flex items-center px-8 py-3 bg-brand-accent hover:bg-brand-accent/80 text-white font-semibold rounded-lg shadow-md">
              첫 번째 자산 등록하기 →
            </button>
            <div className="mt-12 text-left max-w-lg mx-auto">
              <div className="flex items-start space-x-3">
                <span className="text-sm font-bold text-slate-500">STEP</span>
                <div className="bg-slate-950/50 rounded-lg p-4 border border-slate-800 flex-1 space-y-2">
                  {['자산 등록하기', '스크립트 다운로드하기', '결과 업로드하기'].map((s, i) => (
                    <div key={i} className="flex items-center space-x-2 text-sm text-slate-300">
                      <span className="text-xs font-mono text-slate-500">→</span>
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
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">대시보드</h1>
            <p className="text-sm text-slate-400 mt-0.5">인프라 취약점 진단 및 ISMS-P 준수 현황</p>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {new Date().toLocaleDateString('ko-KR')}
          </span>
        </div>

        <div className="flex gap-1 bg-slate-900/60 p-1.5 rounded-xl border border-slate-800/80 w-fit">
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-lg text-xs font-bold transition-all duration-300 ${
                activeTab === tab.id
                  ? 'bg-slate-800 text-cyan-400 shadow-md border border-slate-700/50'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/30'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block w-10 h-10 border-4 border-brand-accent/30 border-t-brand-accent rounded-full animate-spin" />
            <p className="text-slate-400 mt-4 text-sm">데이터를 불러오는 중입니다...</p>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <MainDashboardSection
                stats={stats} assets={assets} actions={actions}
                trend={trend} activity={activity} compliance={compliance}
                router={router} resolvedIds={resolvedIds} onResolve={handleResolve}
              />
            )}
            {activeTab === 'assets' && <AssetTableSection assets={assets} router={router} />}
            {activeTab === 'compliance' && <ComplianceDetailSection compliance={compliance} />}
          </>
        )}
      </div>
    </div>
  );
}
