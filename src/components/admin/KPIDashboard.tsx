'use client';

// ============================================================
// KPI Widget Types
// ============================================================
interface KPIWidgetProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  subMetrics?: { label: string; value: string | number; color?: string }[];
}

interface KPIDashboardProps {
  stats: {
    totalUsers: number;
    freeUsers: number;
    proUsers: number;
    enterpriseUsers: number;
    mrr: number;
    totalScans: number;
    avgScore?: number;
    critical?: number;
    high?: number;
    medium?: number;
    low?: number;
    pendingInquiries: number;
    answeredToday?: number;
    avgResponseTime?: string;
    activityCount24h?: number;
    activeSessions?: number;
  };
}

// ============================================================
// Individual KPI Widget Component
// ============================================================
function KPIWidget({ title, value, icon, color, bgColor, subMetrics }: KPIWidgetProps) {
  return (
    <div className={`relative overflow-hidden rounded-xl ${bgColor} border border-slate-700/50 p-5 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-${color}/10`}>
      {/* Background Glow */}
      <div className={`absolute -top-8 -right-8 w-24 h-24 rounded-full bg-${color}/10 blur-2xl`} />
      
      {/* Content */}
      <div className="relative">
        <div className="flex items-start justify-between mb-4">
          <div className={`p-2.5 rounded-xl bg-${color}/10 border border-${color}/20`}>
            <span className={`text-${color}`}>{icon}</span>
          </div>
        </div>
        
        <div className="space-y-1">
          <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">{title}</p>
          <p className={`text-2xl font-bold text-${color}`}>{value}</p>
        </div>

        {/* Sub Metrics */}
        {subMetrics && subMetrics.length > 0 && (
          <div className="mt-4 pt-3 border-t border-slate-700/50 space-y-1.5">
            {subMetrics.map((metric, idx) => (
              <div key={idx} className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">{metric.label}</span>
                <span className={`font-medium ${metric.color || 'text-slate-300'}`}>{metric.value}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Main KPI Dashboard Component
// ============================================================
export default function KPIDashboard({ stats }: KPIDashboardProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      {/* 1. 회원 현황 */}
      <KPIWidget
        title="회원 현황"
        value={stats.totalUsers.toLocaleString()}
        color="cyan"
        bgColor="bg-gradient-to-br from-slate-800 to-slate-900"
        icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
          </svg>
        }
        subMetrics={[
          { label: 'FREE', value: stats.freeUsers, color: 'text-slate-300' },
          { label: 'PRO', value: stats.proUsers, color: 'text-emerald-400' },
          { label: 'ENTERPRISE', value: stats.enterpriseUsers, color: 'text-amber-400' },
        ]}
      />

      {/* 2. 월간 매출 (MRR) */}
      <KPIWidget
        title="월간 매출 (MRR)"
        value={`₩${stats.mrr.toLocaleString()}`}
        color="emerald"
        bgColor="bg-gradient-to-br from-slate-800 to-slate-900"
        icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        }
        subMetrics={[
          { label: 'Pro 구독', value: stats.proUsers, color: 'text-emerald-400' },
          { label: 'Enterprise 구독', value: stats.enterpriseUsers, color: 'text-amber-400' },
        ]}
      />

      {/* 3. 보안 진단 현황 */}
      <KPIWidget
        title="보안 진단 현황"
        value={stats.totalScans.toLocaleString()}
        color="amber"
        bgColor="bg-gradient-to-br from-slate-800 to-slate-900"
        icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
          </svg>
        }
        subMetrics={[
          { label: '평균 점수', value: stats.avgScore ? `${stats.avgScore}점` : '-', color: 'text-cyan-400' },
          { label: 'Critical', value: stats.critical || 0, color: 'text-rose-400' },
          { label: 'High', value: stats.high || 0, color: 'text-amber-400' },
        ]}
      />

      {/* 4. 고객 문의 현황 */}
      <KPIWidget
        title="고객 문의 현황"
        value={stats.pendingInquiries}
        color="rose"
        bgColor="bg-gradient-to-br from-slate-800 to-slate-900"
        icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
          </svg>
        }
        subMetrics={[
          { label: '대기 중', value: `${stats.pendingInquiries}건`, color: 'text-amber-400' },
          { label: '평균 응답', value: stats.avgResponseTime || '-', color: 'text-slate-300' },
        ]}
      />

      {/* 5. 시스템 가동률 */}
      <KPIWidget
        title="시스템 가동률"
        value="정상"
        color="purple"
        bgColor="bg-gradient-to-br from-slate-800 to-slate-900"
        icon={
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21.75 17.25v-.228a4.5 4.5 0 00-.12-1.03l-2.268-9.64a3.375 3.375 0 00-3.285-2.602H7.923a3.375 3.375 0 00-3.285 2.602l-2.268 9.64a4.5 4.5 0 00-.12 1.03v.228m19.5 0a3 3 0 01-3 3H5.25a3 3 0 01-3-3m19.5 0a3 3 0 00-3-3H5.25a3 3 0 00-3 3m16.5 0h.008v.008h-.008v-.008zm-3 0h.008v.008h-.008v-.008z" />
          </svg>
        }
        subMetrics={[
          { label: '24h 활동', value: `${stats.activityCount24h || 0}건`, color: 'text-purple-400' },
          { label: '활성 세션', value: stats.activeSessions || 0, color: 'text-slate-300' },
        ]}
      />
    </div>
  );
}
