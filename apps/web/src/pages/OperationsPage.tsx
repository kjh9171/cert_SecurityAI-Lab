import React, { useState, useEffect } from 'react';
import { gap as gapApi, operations as opsApi } from '../services/api';

export default function OperationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [search, setSearch] = useState('');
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

  const filteredItems = search 
    ? items.filter(i => i.title?.toLowerCase().includes(search.toLowerCase()) || i.control_id?.includes(search))
    : items;

  const statusConfig: Record<string, { bg: string; text: string; border: string; label: string }> = {
    'Y': { bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200', label: '이행' },
    'N': { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-200', label: '미이행' },
    'NA': { bg: 'bg-gray-100', text: 'text-gray-600', border: 'border-gray-200', label: '해당없음' },
  };

  if (loading) return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-gray-200 rounded-xl animate-pulse" />)}</div>
      <div className="space-y-3">{Array(3).fill(0).map((_, i) => <div key={i} className="h-16 bg-gray-200 rounded-xl animate-pulse" />)}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 운영명세서</h1>
          <p className="text-sm text-gray-500">통제항목별 이행 현황 및 증적 자료 관리</p>
        </div>
        
        {/* 연도 선택 */}
        <div className="flex items-center gap-2 bg-white border border-gray-200 p-1 rounded-xl">
          {years.map(y => (
            <button key={y} onClick={() => setSelectedYear(y)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                selectedYear === y ? 'bg-slate-800 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}>
              {y}년
            </button>
          ))}
        </div>
      </div>

      {/* 검색 */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
        </svg>
        <input 
          type="text" 
          value={search} 
          onChange={(e) => setSearch(e.target.value)}
          placeholder="통제항목 검색..." 
          className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
        />
      </div>

      {/* 도메인별 통계 */}
      {domainStats.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {domainStats.map(ds => (
            <div key={ds.domain} className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
              <p className="text-xs text-gray-500 truncate mb-2">{ds.domain.split('. ')[1] || ds.domain}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-gray-900">{ds.rate}%</span>
                <span className="text-xs text-gray-400">({ds.yes}/{ds.total})</span>
              </div>
              <div className="mt-2 bg-gray-100 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all ${ds.rate >= 80 ? 'bg-emerald-500' : ds.rate >= 50 ? 'bg-amber-500' : 'bg-red-500'}`} 
                  style={{ width: `${ds.rate}%` }} 
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 도메인별 운영명세서 */}
      {domains.map(domain => {
        const domainItems = filteredItems.filter(i => i.domain === domain);
        if (search && domainItems.length === 0) return null;
        
        return (
          <div key={domain} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-4 bg-slate-50 border-b border-gray-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-8 bg-blue-500 rounded-full"></div>
                <h3 className="font-bold text-gray-800 text-sm">{domain}</h3>
              </div>
              <span className="text-xs text-gray-500">{domainItems.length}개 통제항목</span>
            </div>
            
            {domainItems.map((item) => {
              const expanded = expandedId === item.id;
              const config = statusConfig[item.op_status] || { bg: 'bg-gray-50', text: 'text-gray-500', border: 'border-gray-200', label: '미기재' };
              
              return (
                <div key={item.id} className="border-b border-gray-100 last:border-0">
                  <div onClick={() => setExpandedId(expanded ? null : item.id)}
                    className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition">
                    <div className="flex items-center gap-4">
                      <span className="font-mono text-sm font-bold text-blue-600 w-14">{item.control_id}</span>
                      <span className="font-medium text-gray-900">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs px-3 py-1.5 rounded-full font-medium border ${config.bg} ${config.text} ${config.border}`}>
                        {config.label}
                      </span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={`text-gray-400 transition ${expanded ? 'rotate-180' : ''}`}>
                        <path d="m6 9 6 6 6-6"/>
                      </svg>
                    </div>
                  </div>

                  {expanded && (
                    <div className="px-5 pb-5 bg-slate-50/50 border-t border-gray-100 space-y-4">
                      <div className="p-4 bg-white border border-gray-100 rounded-lg">
                        <p className="text-sm text-gray-600 leading-relaxed">{item.detail}</p>
                      </div>
                      
                      {/* 상태 선택 */}
                      <div className="flex gap-2">
                        {(['Y', 'N', 'NA'] as const).map(st => {
                          const s = statusConfig[st];
                          return (
                            <button key={st}
                              onClick={() => saveOp(item, 'status', st)}
                              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                                item.op_status === st
                                  ? `${s.bg} ${s.text} border ${s.border}`
                                  : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                              }`}>
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                      
                      {/* 상세 입력 */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">📝 운영 현황</label>
                          <textarea value={item.op_detail || ''} onChange={e => saveOp(item, 'op_detail', e.target.value)}
                            placeholder="운영 내역을 입력하세요..." rows={3}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">📄 참조 문서</label>
                          <textarea value={item.rel_doc || ''} onChange={e => saveOp(item, 'rel_doc', e.target.value)}
                            placeholder="참조 정책 문서" rows={3}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">📎 증적 자료</label>
                          <textarea value={item.evidence || ''} onChange={e => saveOp(item, 'evidence', e.target.value)}
                            placeholder="증적 자료 목록" rows={3}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none" />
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

      {filteredItems.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
            </svg>
          </div>
          <p className="text-gray-500 font-medium">데이터가 없습니다</p>
        </div>
      )}
    </div>
  );
}