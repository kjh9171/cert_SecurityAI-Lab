import React, { useState, useEffect } from 'react';
import { gap as gapApi, operations as opsApi } from '../services/api';

export default function OperationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [years] = useState<number[]>(() => {
    const y = new Date().getFullYear();
    return [y - 2, y - 1, y];
  });

  useEffect(() => {
    setLoading(true);
    gapApi.items(selectedYear).then(data => setItems(data)).catch(console.error).finally(() => setLoading(false));
  }, [selectedYear]);

  const saveOp = async (item: any, field: string, value: string) => {
    await opsApi.save({ item_id: item.id, ...item, [field]: value });
    setItems(prev => prev.map(i => i.id === item.id ? { ...i, [field]: value } : i));
  };

  const domains = [...new Set(items.map(i => i.domain))];

  const domainStats = domains.map(domain => {
    const domainItems = items.filter(i => i.domain === domain);
    const total = domainItems.length;
    const yes = domainItems.filter(i => i.op_status === 'Y').length;
    return { domain, total, yes, rate: total > 0 ? Math.round((yes / total) * 100) : 0 };
  });

  if (loading) return <div className="animate-pulse space-y-4">{Array(3).fill(0).map((_, i) => <div key={i} className="h-16 bg-gray-200 rounded-xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 운영명세서</h1>
          <p className="text-sm text-gray-500">통제항목별 이행 현황 및 증적 자료 관리</p>
        </div>
        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          {years.map(y => (
            <button key={y} onClick={() => setSelectedYear(y)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${selectedYear === y ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
              {y}년
            </button>
          ))}
        </div>
      </div>

      {domainStats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {domainStats.map(ds => (
            <div key={ds.domain} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500 truncate">{ds.domain}</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-bold text-gray-900">{ds.rate}%</span>
                <span className="text-xs text-gray-400">({ds.yes}/{ds.total})</span>
              </div>
              <div className="mt-2 bg-gray-100 rounded-full h-1.5">
                <div className="bg-emerald-500 h-1.5 rounded-full transition-all" style={{ width: `${ds.rate}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {domains.map(domain => {
        const domainItems = items.filter(i => i.domain === domain);
        return (
          <div key={domain} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-3 bg-slate-100 font-bold text-gray-800 text-xs tracking-wider uppercase border-b">
              {domain}
            </div>
            {domainItems.map((item) => {
              const expanded = expandedId === item.id;
              return (
                <div key={item.id} className="border-b border-gray-100 last:border-0">
                  <div onClick={() => setExpandedId(expanded ? null : item.id)}
                    className="px-5 py-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-50/30 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-blue-600 w-12">{item.control_id}</span>
                      <span className="font-bold text-gray-900">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] px-2 py-1 rounded-full font-bold border ${
                        item.op_status === 'Y' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        item.op_status === 'N' ? 'bg-red-50 text-red-700 border-red-200' :
                        item.op_status === 'NA' ? 'bg-gray-100 text-gray-600 border-gray-200' :
                        'bg-gray-50 text-gray-400 border-gray-200'
                      }`}>
                        {item.op_status || '미기재'}
                      </span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-gray-400 transition ${expanded ? 'rotate-180' : ''}`}>
                        <path d="m6 9 6 6 6-6"/>
                      </svg>
                    </div>
                  </div>

                  {expanded && (
                    <div className="px-5 pb-5 bg-slate-50/50 border-t border-gray-100 space-y-3 text-xs">
                      <div className="p-3 bg-white border border-gray-100 rounded-lg text-gray-600 leading-relaxed">{item.detail}</div>
                      <div className="flex gap-2">
                        {['Y', 'N', 'NA'].map(st => (
                          <button key={st}
                            onClick={() => saveOp(item, 'status', st)}
                            className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold transition ${
                              item.op_status === st
                                ? st === 'Y' ? 'bg-emerald-500 text-white border-emerald-500' : st === 'N' ? 'bg-red-500 text-white border-red-500' : 'bg-gray-500 text-white border-gray-500'
                                : 'bg-white text-gray-500 border-gray-300 hover:bg-gray-50'
                            }`}>{st === 'Y' ? '이행' : st === 'N' ? '미이행' : 'N/A'}</button>
                        ))}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-bold text-gray-400 mb-1">운영 현황</label>
                          <textarea value={item.op_detail || ''} onChange={e => saveOp(item, 'op_detail', e.target.value)}
                            placeholder="운영 내역을 입력하세요." rows={3}
                            className="w-full p-2 border border-gray-200 rounded-lg outline-none focus:border-blue-400" />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-400 mb-1">참조 문서</label>
                          <textarea value={item.rel_doc || ''} onChange={e => saveOp(item, 'rel_doc', e.target.value)}
                            placeholder="참조 정책 문서" rows={3}
                            className="w-full p-2 border border-gray-200 rounded-lg outline-none focus:border-blue-400" />
                        </div>
                        <div>
                          <label className="block font-bold text-gray-400 mb-1">증적 자료</label>
                          <textarea value={item.evidence || ''} onChange={e => saveOp(item, 'evidence', e.target.value)}
                            placeholder="증적 자료 목록" rows={3}
                            className="w-full p-2 border border-gray-200 rounded-lg outline-none focus:border-blue-400" />
                        </div>
                      </div>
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
}
