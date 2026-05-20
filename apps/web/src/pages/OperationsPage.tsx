import React, { useState, useEffect, useMemo } from 'react';
import { gap as gapApi, operations as opsApi } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#10B981', '#F59E0B', '#EF4444', '#9CA3AF'];

export default function OperationsPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState<string | null>(null);
  const years = [new Date().getFullYear() - 2, new Date().getFullYear() - 1, new Date().getFullYear()];

  useEffect(() => {
    setLoading(true);
    gapApi.items(selectedYear).then(data => setItems(data)).catch(console.error).finally(() => setLoading(false));
  }, [selectedYear]);

  const saveOp = async (item: any, field: string, value: string) => {
    setSavingId(item.id);
    try {
      await opsApi.save({ item_id: item.id, [field]: value });
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, [field]: value } : i));
      setShowSuccess(item.id);
      setTimeout(() => setShowSuccess(null), 2000);
    } catch (e) { console.error(e); }
    setSavingId(null);
  };

  const domains = [...new Set(items.map(i => i.domain))];

  const stats = useMemo(() => {
    const total = items.length;
    const y = items.filter(i => i.op_status === 'Y').length;
    const n = items.filter(i => i.op_status === 'N').length;
    const na = items.filter(i => i.op_status === 'NA' || !i.op_status).length;
    const rate = total > 0 ? Math.round((y / (total - na || 1)) * 100) : 0;
    return { total, y, n, na, rate };
  }, [items]);

  const domainStats = domains.map(domain => {
    const domainItems = items.filter(i => i.domain === domain);
    const total = domainItems.length;
    const yes = domainItems.filter(i => i.op_status === 'Y').length;
    const no = domainItems.filter(i => i.op_status === 'N').length;
    const na = domainItems.filter(i => i.op_status === 'NA' || !i.op_status).length;
    const rate = (total - na) > 0 ? Math.round((yes / (total - na)) * 100) : 0;
    return { domain, shortName: domain.split('. ')[1] || domain, total, yes, no, na, rate };
  });

  const pieData = [
    { name: '이행', value: stats.y, color: '#10B981' },
    { name: '미이행', value: stats.n, color: '#EF4444' },
    { name: '해당없음', value: stats.na, color: '#9CA3AF' },
  ];

  const filteredItems = useMemo(() => {
    let result = items;
    if (search) {
      result = result.filter(i => 
        i.title?.toLowerCase().includes(search.toLowerCase()) || 
        i.control_id?.includes(search) ||
        i.detail?.toLowerCase().includes(search.toLowerCase())
      );
    }
    if (filterStatus !== 'all') {
      if (filterStatus === 'Y') result = result.filter(i => i.op_status === 'Y');
      else if (filterStatus === 'N') result = result.filter(i => i.op_status === 'N');
      else if (filterStatus === 'NA') result = result.filter(i => i.op_status === 'NA' || !i.op_status);
    }
    return result;
  }, [items, search, filterStatus]);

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
          <p className="text-sm text-gray-500">통제항목별 이행 현황 및 증적 자료 관리 (총 {stats.total}개)</p>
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

      {/* 통계 요약 */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 mb-1">총 항목</p>
          <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-emerald-600 mb-1">이행 완료</p>
          <p className="text-2xl font-bold text-emerald-600">{stats.y}</p>
        </div>
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-red-600 mb-1">미이행</p>
          <p className="text-2xl font-bold text-red-600">{stats.n}</p>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-gray-500 mb-1">해당없음</p>
          <p className="text-2xl font-bold text-gray-600">{stats.na}</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 shadow-sm">
          <p className="text-xs text-blue-600 mb-1">이행률</p>
          <p className="text-2xl font-bold text-blue-600">{stats.rate}%</p>
        </div>
      </div>

      {/* 차트 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-4">이행 현황 (Pie)</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({name, value}) => `${name}: ${value}`}>
                  {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-gray-900 mb-4">도메인별 이행률</h3>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={domainStats} layout="vertical" margin={{ left: 80 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" domain={[0, 100]} />
                <YAxis type="category" dataKey="shortName" width={80} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="rate" fill="#3B82F6" name="이행률 %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 검색 + 필터 */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input 
            type="text" 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            placeholder="통제항목, 제목, 상세 검색..." 
            className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
          />
        </div>
        <select 
          value={filterStatus} 
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
        >
          <option value="all">전체 상태</option>
          <option value="Y">이행</option>
          <option value="N">미이행</option>
          <option value="NA">해당없음</option>
        </select>
      </div>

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
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{domainItems.length}개</span>
                <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                  {Math.round(domainItems.filter(i => i.op_status === 'Y').length / (domainItems.filter(i => i.op_status !== 'NA' && i.op_status).length || 1) * 100)}%
                </span>
              </div>
            </div>
            
            {domainItems.map((item) => {
              const expanded = expandedId === item.id;
              const config = statusConfig[item.op_status] || { bg: 'bg-gray-50', text: 'text-gray-500', border: 'border-gray-200', label: '미기재' };
              const isSaving = savingId === item.id;
              const isSuccess = showSuccess === item.id;
              
              return (
                <div key={item.id} className="border-b border-gray-100 last:border-0">
                  <div onClick={() => setExpandedId(expanded ? null : item.id)}
                    className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-slate-50/50 transition">
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono text-sm font-bold text-blue-600 w-14 shrink-0">{item.control_id}</span>
                      <span className="font-medium text-gray-900 truncate">{item.title}</span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {isSuccess && <span className="text-xs text-emerald-600 font-medium">✓ 저장됨</span>}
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
                        {item.group_name && <p className="text-xs text-gray-400 mt-2">분류: {item.group_name}</p>}
                      </div>
                      
                      {/* 상태 선택 */}
                      <div className="flex flex-wrap gap-2">
                        {(['Y', 'N', 'NA'] as const).map(st => {
                          const s = statusConfig[st];
                          return (
                            <button key={st}
                              onClick={() => saveOp(item, 'status', st)}
                              disabled={isSaving}
                              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                                item.op_status === st
                                  ? `${s.bg} ${s.text} border ${s.border}`
                                  : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                              } ${isSaving ? 'opacity-50' : ''}`}>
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
                            disabled={isSaving}
                            placeholder="현재 운영하는 방식, 절차, 시스템을 상세히 기술하세요..." rows={3}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:opacity-50" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">📄 참조 문서</label>
                          <textarea value={item.rel_doc || ''} onChange={e => saveOp(item, 'rel_doc', e.target.value)}
                            disabled={isSaving}
                            placeholder="보안 정책, 운영 절차서, 매뉴얼 등 참조 문서명" rows={3}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:opacity-50" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-gray-500 mb-2">📎 증적 자료</label>
                          <textarea value={item.evidence || ''} onChange={e => saveOp(item, 'evidence', e.target.value)}
                            disabled={isSaving}
                            placeholder="스크린샷, 로그, 설정 파일, 인증서 등 증적" rows={3}
                            className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none disabled:opacity-50" />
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
          <p className="text-gray-500 font-medium">검색 결과가 없습니다</p>
        </div>
      )}
    </div>
  );
}