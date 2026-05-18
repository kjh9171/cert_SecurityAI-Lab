'use client';

import dynamic from 'next/dynamic';

const BarChart = dynamic(() => import('recharts').then(mod => mod.BarChart), { ssr: false });
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => mod.ResponsiveContainer), { ssr: false });
const Bar = dynamic(() => import('recharts').then(mod => mod.Bar), { ssr: false });
const CartesianGrid = dynamic(() => import('recharts').then(mod => mod.CartesianGrid), { ssr: false });
const XAxis = dynamic(() => import('recharts').then(mod => mod.XAxis), { ssr: false });
const YAxis = dynamic(() => import('recharts').then(mod => mod.YAxis), { ssr: false });
const Tooltip = dynamic(() => import('recharts').then(mod => mod.Tooltip), { ssr: false });
const PieChart = dynamic(() => import('recharts').then(mod => mod.PieChart), { ssr: false });
const Pie = dynamic(() => import('recharts').then(mod => mod.Pie), { ssr: false });

interface TabMatrixProps {
  categoryData: Array<{ name: string; CRITICAL?: number; HIGH?: number; MEDIUM?: number; LOW?: number }>;
  severityData: Array<{ name: string; value: number; color: string }>;
}

const DEFAULT_CAT_DATA = [
  { name: "계정관리", CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
  { name: "네트워크", CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
  { name: "서비스",   CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
  { name: "로그관리", CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
];

const DEFAULT_SEV_DATA = [
  { name: "치명", value: 0, color: "#E24B4A" },
  { name: "높음", value: 0, color: "#EF9F27" },
  { name: "보통", value: 0, color: "#378ADD" },
  { name: "낮음", value: 0, color: "#639922" },
];

export default function TabMatrix({ categoryData = [], severityData = [] }: TabMatrixProps) {
  const catData = categoryData.length > 0 ? categoryData : DEFAULT_CAT_DATA;
  const sevData = severityData.length > 0 ? severityData : DEFAULT_SEV_DATA;
  const totalSev = sevData.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-sm font-medium text-white mb-4">카테고리별 취약점 분포</h3>
        <div className="flex flex-wrap gap-3 mb-4">
          {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((level) => (
            <span key={level} className="flex items-center gap-1.5 text-xs text-slate-400">
              <div className="w-3 h-3 rounded-sm" style={{ background: ['#E24B4A', '#EF9F27', '#378ADD', '#639922'][['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].indexOf(level)] }} />
              {['치명', '높음', '보통', '낮음'][['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].indexOf(level)]}
            </span>
          ))}
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={catData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: '11px' }} />
              <Bar dataKey="CRITICAL" stackId="a" fill="#E24B4A" name="치명" />
              <Bar dataKey="HIGH" stackId="a" fill="#EF9F27" name="높음" />
              <Bar dataKey="MEDIUM" stackId="a" fill="#378ADD" name="보통" />
              <Bar dataKey="LOW" stackId="a" fill="#639922" name="낮음" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
        <h3 className="text-sm font-medium text-white mb-4">심각도별 분포 (총 {totalSev}건)</h3>
        {totalSev === 0 ? (
          <p className="text-center text-slate-500 py-8">데이터가 없습니다.</p>
        ) : (
          <div className="flex gap-6 items-center">
            <div className="w-36 h-36 flex-shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={sevData} cx="50%" cy="50%" innerRadius={38} outerRadius={62} dataKey="value" paddingAngle={2}>
                    {sevData.map((entry, i) => (
                      <circle key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1">
              {sevData.map((d) => (
                <div key={d.name} className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: d.color }} />
                  <span className="text-xs min-w-[40px]">{d.name}</span>
                  <div className="flex-1 h-2 bg-slate-800 rounded-sm overflow-hidden">
                    <div className="h-full rounded-sm" style={{ width: totalSev > 0 ? `${(d.value / totalSev) * 100}%` : '0%', background: d.color }} />
                  </div>
                  <span className="text-xs text-slate-400 min-w-[35px] text-right">{d.value}건</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
