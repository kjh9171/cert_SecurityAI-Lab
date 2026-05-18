'use client';

import { useEffect, useState } from 'react';
import { Map as MapIcon, Loader2 } from 'lucide-react';

export default function TabISMS() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch('/api/controls');
      if (res.ok) {
        const json = await res.json();
        const categories = json.categories || [];
        const items: any[] = [];
        categories.forEach((cat: any) => {
          (cat.items || []).forEach((item: any) => {
            items.push({
              control: item.id?.slice(0, 6) || cat.id?.slice(0, 6) || '-',
              title: item.name || item.description || cat.name,
              total: 1,
              pass: item.userStatus?.status === '이행' || item.userStatus?.status === '문서화' ? 1 : 0,
            });
          });
        });
        setData(items.length > 0 ? items : []);
      }
    } catch (err) {
      console.error('Failed to fetch controls:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center">
        <Loader2 className="h-8 w-8 text-cyan-500 animate-spin mx-auto mb-4" />
      </div>
    );
  }

  const totalPass = data.filter(d => d.pass > 0).length;
  const totalItems = data.length;
  const overallRate = totalItems > 0 ? Math.round((totalPass / totalItems) * 100) : 0;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h3 className="text-sm font-medium text-white mb-2">ISMS-P 통제항목 준수 현황</h3>
      <p className="text-xs text-slate-500 mb-6">진단 결과 자동 매핑 · 총 {totalItems}개 통제항목</p>

      {data.length === 0 ? (
        <p className="text-center text-slate-500 py-8">통제항목 데이터가 없습니다.</p>
      ) : (
        data.map((r, idx) => {
          const rate = Math.round((r.pass / r.total) * 100);
          const barColor = rate === 100 ? '#639922' : rate >= 50 ? '#EF9F27' : '#E24B4A';

          return (
            <div key={idx} className="flex items-center gap-3 p-3 rounded-lg border transition-colors" style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}>
              <div className="min-w-[42px] font-mono text-xs font-medium flex-shrink-0">
                {r.control}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm mb-2">{r.title}</p>
                <div className="h-2 bg-slate-800 rounded-sm overflow-hidden" style={{ background: '#1e293b', height: '4px' }}>
                  <div className="h-full rounded-sm transition-all duration-500" style={{ width: `${rate}%`, background: barColor, height: '100%' }} />
                </div>
              </div>
              <div className="min-w-[64px] text-right text-sm">
                <span style={{ color: barColor, fontWeight: 500 }}>{rate}%</span>
                <span className="ml-1.5 text-slate-500">{r.pass}/{r.total}</span>
              </div>
            </div>
          );
        })
      )}

      <div className="mt-4 p-3 rounded-lg bg-slate-800/50 flex justify-between items-center">
        <span className="text-sm font-medium">전체 ISMS-P 준수율</span>
        <div>
          <span className="font-bold" style={{ fontSize: '18px', color: '#EF9F27' }}>
            {overallRate}%
          </span>
          <span className="ml-2 text-xs text-slate-500">
            {totalPass}/{totalItems} 통과
          </span>
        </div>
      </div>
    </div>
  );
}
