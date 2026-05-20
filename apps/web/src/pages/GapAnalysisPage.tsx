import React, { useState, useEffect, useMemo } from 'react';
import { gap as gapApi } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line } from 'recharts';

const GAP_COLORS = { YES: '#10B981', PARTIAL: '#F59E0B', NO: '#EF4444', NA: '#9CA3AF' };
const GAP_BG: Record<string, string> = { 
  YES: 'bg-emerald-100 text-emerald-700 border-emerald-200', 
  PARTIAL: 'bg-amber-100 text-amber-700 border-amber-200', 
  NO: 'bg-red-100 text-red-700 border-red-200', 
  NA: 'bg-gray-100 text-gray-600 border-gray-200' 
};
const GAP_LABEL: Record<string, string> = { YES: '이행', PARTIAL: '부분이행', NO: '미이행', NA: '해당없음' };

export default function GapAnalysisPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'summary' | 'detail' | 'comparison'>('summary');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [comparisonData, setComparisonData] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState<string | null>(null);
  const years = [new Date().getFullYear() - 2, new Date().getFullYear() - 1, new Date().getFullYear()];

  useEffect(() => {
    setLoading(true);
    Promise.all([
      gapApi.items(selectedYear),
      gapApi.comparison()
    ]).then(([data, comp]) => {
      setItems(data);
      setComparisonData(comp || []);
    }).catch(console.error).finally(() => setLoading(false));
  }, [selectedYear]);

  const updateStatus = async (id: string, gap_status: string) => {
    setSavingId(id);
    try {
      await gapApi.update(id, { gap_status });
      setItems(prev => prev.map(i => i.id === id ? { ...i, gap_status } : i));
      setShowSuccess(id);
      setTimeout(() => setShowSuccess(null), 2000);
    } catch (e) { console.error(e); }
    setSavingId(null);
  };

  const updateField = async (id: string, field: string, value: string) => {
    setSavingId(id);
    try {
      await gapApi.update(id, { [field]: value });
      setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i));
      setShowSuccess(id);
      setTimeout(() => setShowSuccess(null), 2000);
    } catch (e) { console.error(e); }
    setSavingId(null);
  };

  const domainData = useMemo(() => {
    const domains = [...new Set(items.map(i => i.domain))];
    return domains.map(domain => {
      const domainItems = items.filter(i => i.domain === domain);
      const total = domainItems.length;
      const yes = domainItems.filter(i => i.gap_status === 'YES').length;
      const partial = domainItems.filter(i => i.gap_status === 'PARTIAL').length;
      const no = domainItems.filter(i => i.gap_status === 'NO').length;
      const na = domainItems.filter(i => i.gap_status === 'NA').length;
      const valid = total - na > 0 ? total - na : total;
      const score = valid > 0 ? Math.round(((yes + partial * 0.5) / valid) * 100) : 0;
      return { domainName: domain, shortName: domain.split('. ')[1] || domain, total, yes, partial, no, na, score: Math.min(score, 100) };
    });
  }, [items]);

  const totalStats = useMemo(() => {
    const yes = domainData.reduce((a, c) => a + c.yes, 0);
    const partial = domainData.reduce((a, c) => a + c.partial, 0);
    const no = domainData.reduce((a, c) => a + c.no, 0);
    const totalValid = domainData.reduce((a, c) => a + (c.total - c.na), 0);
    const score = totalValid > 0 ? Math.round(((yes + partial * 0.5) / totalValid) * 100) : 0;
    return { score: Math.min(score, 100), yes, partial, no, total: items.length };
  }, [domainData, items]);

  const scoreColor = (s: number) => s < 60 ? '#EF4444' : s < 80 ? '#F59E0B' : '#10B981';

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
      result = result.filter(i => (i.gap_status || 'NO') === filterStatus);
    }
    return result;
  }, [items, search, filterStatus]);

  if (loading) return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 gap-4">{Array(4).fill(0).map((_, i) => <div key={i} className="h-24 bg-gray-200 rounded-xl animate-pulse" />)}</div>
      <div className="h-64 bg-gray-200 rounded-xl animate-pulse" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 갭 분석</h1>
          <p className="text-sm text-gray-500">인증 기준 대비 통제 격차 분석 및 개선 계획 관리</p>
        </div>
        <div className="flex items-center gap-3">
          {/* 연도 선택 */}
          <div className="flex bg-slate-100 p-1 rounded-xl">
            {years.map(y => (
              <button key={y} onClick={() => setSelectedYear(y)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${selectedYear === y ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                {y}년
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 탭 */}
      <div className="flex gap-2 bg-white border border-gray-200 p-1 rounded-xl w-fit">
        {[
          { id: 'summary', label: '📊 갭 분석 요약' },
          { id: 'detail', label: '📋 갭 상세 결과' },
          { id: 'comparison', label: '📈 연도별 비교' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === t.id ? 'bg-slate-800 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* 검색 (상세 탭에서만) */}
      {tab === 'detail' && (
        <div className="relative">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
          </svg>
          <input 
            type="text" 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            placeholder="통제항목 검색..." 
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none text-sm"
          />
        </div>
      )}

      {/* 요약 탭 */}
      {tab === 'summary' && (
        <div className="space-y-6">
          {/* 종합 점수 카드 */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div className="w-28 h-28 rounded-full flex flex-col items-center justify-center shrink-0" style={{ border: `6px solid ${scoreColor(totalStats.score)}` }}>
              <span className="text-4xl font-extrabold" style={{ color: scoreColor(totalStats.score) }}>{totalStats.score}</span>
              <span className="text-xs text-gray-400 font-semibold">점</span>
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-gray-900 mb-2">종합 준수 점수 ({selectedYear}년)</h3>
              <p className="text-sm text-gray-500 mb-4">ISMS-P {totalStats.total}개 통제항목 기반 갭 평가 점수입니다.</p>
              <div className="flex gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 text-sm bg-emerald-50 text-emerald-700 font-medium px-3 py-1.5 rounded-lg border border-emerald-100">
                  ✅ 이행 완료: {totalStats.yes}건
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm bg-amber-50 text-amber-700 font-medium px-3 py-1.5 rounded-lg border border-amber-100">
                  ⚠️ 부분 이행: {totalStats.partial}건
                </span>
                <span className="inline-flex items-center gap-1.5 text-sm bg-red-50 text-red-700 font-medium px-3 py-1.5 rounded-lg border border-red-100">
                  ❌ 미이행: {totalStats.no}건
                </span>
              </div>
            </div>
          </div>

          {/* 도메인별 табли */}
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-gray-100">
              <h3 className="font-bold text-gray-900">도메인별 갭 분석</h3>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-gray-500 font-semibold border-b">
                  <th className="p-4 text-left">도메인</th>
                  <th className="p-4 text-center">전체</th>
                  <th className="p-4 text-center text-emerald-600">이행</th>
                  <th className="p-4 text-center text-amber-500">부분</th>
                  <th className="p-4 text-center text-red-500">미이행</th>
                  <th className="p-4 text-center text-gray-400">N/A</th>
                  <th className="p-4 text-center">점수</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {domainData.map(row => (
                  <tr key={row.domainName} className="hover:bg-slate-50/40">
                    <td className="p-4 font-semibold text-gray-800">{row.shortName}</td>
                    <td className="p-4 text-center text-gray-500">{row.total}</td>
                    <td className="p-4 text-center font-bold text-emerald-600">{row.yes}</td>
                    <td className="p-4 text-center font-bold text-amber-500">{row.partial}</td>
                    <td className="p-4 text-center font-bold text-red-500">{row.no}</td>
                    <td className="p-4 text-center text-gray-400">{row.na}</td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center justify-center w-12 h-7 rounded-lg font-bold text-sm ${row.score >= 80 ? 'bg-emerald-100 text-emerald-700' : row.score >= 60 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                        {row.score}점
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 차트 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
              <h4 className="text-sm font-bold text-gray-900 mb-4">도메인별 통제 현황</h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={domainData} margin={{ top: 10, right: 10, left: -25, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="shortName" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Legend iconSize={8} />
                    <Bar dataKey="yes" stackId="gap" fill={GAP_COLORS.YES} name="이행" />
                    <Bar dataKey="partial" stackId="gap" fill={GAP_COLORS.PARTIAL} name="부분이행" />
                    <Bar dataKey="no" stackId="gap" fill={GAP_COLORS.NO} name="미이행" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
              <h4 className="text-sm font-bold text-gray-900 mb-4">영역별 이행 점수</h4>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="65%" data={domainData}>
                    <PolarGrid stroke="rgba(0,0,0,0.08)" />
                    <PolarAngleAxis dataKey="shortName" tick={{ fontSize: 9, fontWeight: 600 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 8 }} />
                    <Radar name="이행 점수" dataKey="score" stroke="#3B82F6" fill="#DBEAFE" fillOpacity={0.6} />
                    <Tooltip formatter={(v: number) => [`${v}점`, '달성도']} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 상세 탭 */}
      {tab === 'detail' && (
        <div className="space-y-4">
          {/* 필터 */}
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setFilterStatus('all')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filterStatus === 'all' ? 'bg-slate-800 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>전체</button>
            <button onClick={() => setFilterStatus('YES')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filterStatus === 'YES' ? 'bg-emerald-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>이행</button>
            <button onClick={() => setFilterStatus('PARTIAL')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filterStatus === 'PARTIAL' ? 'bg-amber-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>부분이행</button>
            <button onClick={() => setFilterStatus('NO')} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filterStatus === 'NO' ? 'bg-red-500 text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>미이행</button>
          </div>

          {[...new Set(filteredItems.map(i => i.domain))].map(domain => (
            <div key={domain} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-slate-100 font-bold text-gray-800 text-sm border-b flex items-center justify-between">
                <span>{domain}</span>
                <span className="text-xs text-gray-500 font-normal">{filteredItems.filter(i => i.domain === domain).length}개</span>
              </div>
              {filteredItems.filter(i => i.domain === domain).map((item) => {
                const gapStatus = item.gap_status || 'NO';
                const isExpanded = expanded === item.id;
                const isSaving = savingId === item.id;
                const isSuccess = showSuccess === item.id;
                return (
                  <div key={item.id} className={`border-b border-gray-100 last:border-0 ${gapStatus === 'NO' ? 'bg-red-50/30' : ''}`}>
                    <div onClick={() => setExpanded(isExpanded ? null : item.id)}
                      className="px-5 py-4 flex items-center justify-between cursor-pointer hover:bg-slate-50/40 transition">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`font-mono font-bold w-12 shrink-0 ${gapStatus === 'NO' ? 'text-red-600' : 'text-blue-600'}`}>{item.control_id}</span>
                        <div className="min-w-0">
                          <span className="font-semibold text-gray-900">{item.title}</span>
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-1">{item.detail}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {isSuccess && <span className="text-xs text-emerald-600 font-medium">✓</span>}
                        {item.op_status && (
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${item.op_status === 'Y' ? 'bg-emerald-100 text-emerald-700' : item.op_status === 'N' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                            운영: {item.op_status === 'Y' ? '이행' : item.op_status === 'N' ? '미이행' : 'N/A'}
                          </span>
                        )}
                        <span className={`text-xs px-3 py-1.5 rounded-full font-medium border ${GAP_BG[gapStatus] || ''}`}>
                          {GAP_LABEL[gapStatus] || gapStatus}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-2 bg-slate-50/40 border-t border-slate-100 space-y-4">
                        <div className="p-4 bg-white border border-gray-100 rounded-lg text-sm text-gray-600 leading-relaxed">{item.detail}</div>
                        
                        <div className="flex gap-2">
                          {['YES', 'PARTIAL', 'NO', 'NA'].map(st => (
                            <button key={st} onClick={() => updateStatus(item.id, st)}
                              disabled={isSaving}
                              className={`px-4 py-2 border rounded-lg text-sm font-medium transition ${
                                gapStatus === st
                                  ? st === 'YES' ? 'bg-emerald-500 text-white border-emerald-500' : st === 'PARTIAL' ? 'bg-amber-500 text-white border-amber-500' : st === 'NO' ? 'bg-red-500 text-white border-red-500' : 'bg-gray-500 text-white border-gray-500'
                                  : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                              } ${isSaving ? 'opacity-50' : ''}`}>{GAP_LABEL[st] || st}</button>
                          ))}
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-2">🔍 갭 도출 사유 (현황 및 문제점)</label>
                            <textarea value={item.gap_finding || ''} onChange={e => updateField(item.id, 'gap_finding', e.target.value)}
                              disabled={isSaving}
                              rows={3} className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50"
                              placeholder="현재 보안 현황 및 발견된 문제점을 상세히 기술하세요." />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-2">📝 Action Plan (개선 계획)</label>
                            <textarea value={item.gap_action || ''} onChange={e => updateField(item.id, 'gap_action', e.target.value)}
                              disabled={isSaving}
                              rows={3} className="w-full p-3 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none disabled:opacity-50"
                              placeholder="해결 방안, 일정, 담당자 등 개선 조치 계획을 작성하세요." />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* 비교 탭 */}
      {tab === 'comparison' && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 mb-4">연도별 준수 점수 추이</h3>
            {comparisonData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData.map(d => ({ ...d, year: String(d.year) }))} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: number) => [`${v}점`, '']} />
                    <Legend />
                    <Line type="monotone" dataKey="avg_score" stroke="#3B82F6" strokeWidth={3} name="평균 준수 점수" dot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-gray-400">
                <p>비교 데이터가 없습니다</p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparisonData.map((d: any) => (
              <div key={d.year} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
                <p className="text-sm text-gray-500 font-medium">{d.year}년</p>
                <p className="text-4xl font-bold mt-2" style={{ color: scoreColor(Number(d.avg_score)) }}>{d.avg_score}점</p>
                <p className="text-xs text-gray-400 mt-2">준수: {d.compliant_count}/{d.total_count}</p>
                <div className="mt-4 bg-gray-100 rounded-full h-2.5">
                  <div className="h-2.5 rounded-full transition-all" style={{ width: `${(d.compliant_count / d.total_count) * 100}%`, backgroundColor: scoreColor(Number(d.avg_score)) }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}