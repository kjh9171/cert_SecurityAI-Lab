import React, { useState, useEffect, useMemo } from 'react';
import { gap as gapApi } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line } from 'recharts';

const GAP_COLORS = { YES: '#10B981', PARTIAL: '#F59E0B', NO: '#EF4444', NA: '#9CA3AF' };
const GAP_BG: Record<string, string> = { YES: 'bg-emerald-100 text-emerald-700 border-emerald-200', PARTIAL: 'bg-amber-100 text-amber-700 border-amber-200', NO: 'bg-red-100 text-red-700 border-red-200', NA: 'bg-gray-100 text-gray-600 border-gray-200' };
const GAP_LABEL: Record<string, string> = { YES: '이행', PARTIAL: '부분이행', NO: '미이행', NA: '해당없음' };

export default function GapAnalysisPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('summary');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [comparisonData, setComparisonData] = useState<any[]>([]);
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
    await gapApi.update(id, { gap_status });
    setItems(prev => prev.map(i => i.id === id ? { ...i, gap_status } : i));
  };

  const updateField = async (id: string, field: string, value: string) => {
    await gapApi.update(id, { [field]: value });
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: value } : i));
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

  if (loading) return <div className="animate-pulse space-y-4">{Array(3).fill(0).map((_, i) => <div key={i} className="h-20 bg-gray-200 rounded-xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">ISMS-P 갭 분석</h1>
          <p className="text-sm text-gray-500">인증 기준 대비 통제 격차 분석 및 Action Plan 관리</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-200/80 p-1 rounded-xl self-start">
            <button onClick={() => setTab('summary')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${tab === 'summary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
              갭 분석 요약
            </button>
            <button onClick={() => setTab('detail')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${tab === 'detail' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
              갭 상세 결과
            </button>
            <button onClick={() => setTab('comparison')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${tab === 'comparison' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
              연도별 비교
            </button>
          </div>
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

      {tab === 'summary' && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0" style={{ border: `4px solid ${scoreColor(totalStats.score)}` }}>
              <span className="text-3xl font-extrabold" style={{ color: scoreColor(totalStats.score) }}>{totalStats.score}</span>
              <span className="text-[10px] text-gray-400 font-semibold uppercase">준수점수</span>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-bold text-gray-950">종합 준수 점수 ({selectedYear}년)</h3>
              <p className="text-xs text-gray-500">ISMS-P {totalStats.total}개 통제항목 기반 갭 평가 점수입니다.</p>
              <div className="flex gap-2 flex-wrap">
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-1 rounded border border-emerald-100">이행 완료: {totalStats.yes}건</span>
                <span className="text-[10px] bg-amber-50 text-amber-700 font-semibold px-2 py-1 rounded border border-amber-100">부분 이행: {totalStats.partial}건</span>
                <span className="text-[10px] bg-red-50 text-red-700 font-semibold px-2 py-1 rounded border border-red-100">미이행: {totalStats.no}건</span>
              </div>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm overflow-x-auto">
            <h3 className="text-sm font-bold text-gray-900 mb-3">도메인별 갭 분석 요약</h3>
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr className="bg-slate-50 text-gray-500 font-semibold border-b">
                  <th className="p-3 text-left">도메인</th><th className="p-3">전체</th><th className="p-3 text-emerald-600">이행</th><th className="p-3 text-amber-500">부분</th><th className="p-3 text-red-500">미이행</th><th className="p-3 text-gray-400">N/A</th><th className="p-3">점수</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {domainData.map(row => (
                  <tr key={row.domainName} className="hover:bg-slate-50/40">
                    <td className="p-3 text-left font-bold text-gray-800">{row.domainName}</td>
                    <td className="p-3 text-gray-500">{row.total}</td>
                    <td className="p-3 font-bold text-emerald-600">{row.yes}</td>
                    <td className="p-3 font-bold text-amber-500">{row.partial}</td>
                    <td className="p-3 font-bold text-red-500">{row.no}</td>
                    <td className="p-3 text-gray-400">{row.na}</td>
                    <td className="p-3 font-extrabold" style={{ color: scoreColor(row.score) }}>{row.score}점</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm">
              <h4 className="text-xs font-bold text-gray-900 mb-4">도메인별 통제 현황 (적층형)</h4>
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
              <h4 className="text-xs font-bold text-gray-900 mb-4">영역별 이행 점수 (방사형)</h4>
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

      {tab === 'detail' && (
        <div className="space-y-4">
          <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl text-xs text-blue-800 flex gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-blue-500 shrink-0 mt-0.5">
              <circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>
            </svg>
            <p>평가 상태 변경 시 요약 탭의 차트가 <strong>실시간 재계산</strong>되며, 운영명세서와 연동됩니다.</p>
          </div>

          {[...new Set(items.map(i => i.domain))].map(domain => (
            <div key={domain} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <div className="px-5 py-3.5 bg-slate-100 font-bold text-gray-800 text-xs tracking-wider uppercase border-b">{domain}</div>
              {items.filter(i => i.domain === domain).map((item) => {
                const gapStatus = item.gap_status || 'NO';
                const isExpanded = expanded === item.id;
                return (
                  <div key={item.id} className="border-b border-gray-100 last:border-0">
                    <div onClick={() => setExpanded(isExpanded ? null : item.id)}
                      className="px-5 py-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-50/40 text-xs">
                      <div className="flex items-start gap-3">
                        <span className="font-mono font-bold text-slate-400 w-10 mt-0.5">{item.control_id}</span>
                        <div>
                          <span className="font-bold text-gray-900">{item.title}</span>
                          <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-1">{item.detail}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.op_status && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${item.op_status === 'Y' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : item.op_status === 'N' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                            운영: {item.op_status}
                          </span>
                        )}
                        <span className={`text-[10px] px-2.5 py-1 rounded-full border font-bold uppercase whitespace-nowrap ${GAP_BG[gapStatus] || ''}`}>
                          {GAP_LABEL[gapStatus] || gapStatus}
                        </span>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-2 bg-slate-50/40 border-t border-slate-100 space-y-4 text-xs">
                        <div className="p-3 bg-white border border-gray-100 rounded-lg text-gray-500 leading-relaxed">{item.detail}</div>
                        <div className="flex gap-2 flex-wrap">
                          {['YES', 'PARTIAL', 'NO', 'NA'].map(st => (
                            <button key={st} onClick={() => updateStatus(item.id, st)}
                              className={`px-3 py-1.5 border rounded-lg text-[10px] font-bold transition ${
                                gapStatus === st
                                  ? st === 'YES' ? 'bg-emerald-500 text-white border-emerald-500' : st === 'PARTIAL' ? 'bg-amber-500 text-white border-amber-500' : st === 'NO' ? 'bg-red-500 text-white border-red-500' : 'bg-gray-500 text-white border-gray-500'
                                  : 'bg-white text-gray-500 border-gray-300 hover:bg-gray-50'
                              }`}>{GAP_LABEL[st] || st}</button>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block font-bold text-gray-400 mb-1">갭 도출 사유</label>
                            <textarea value={item.gap_finding || ''} onChange={e => updateField(item.id, 'gap_finding', e.target.value)}
                              rows={3} className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:border-blue-400"
                              placeholder="현황 및 문제점을 기재하세요." />
                          </div>
                          <div>
                            <label className="block font-bold text-gray-400 mb-1">Action Plan</label>
                            <textarea value={item.gap_action || ''} onChange={e => updateField(item.id, 'gap_action', e.target.value)}
                              rows={3} className="w-full p-2.5 border border-gray-200 rounded-lg outline-none focus:border-blue-400"
                              placeholder="개선 조치 계획을 작성하세요." />
                          </div>
                        </div>
                        {item.op_status && (
                          <div className="p-3 bg-gray-50 border border-gray-100 rounded-lg">
                            <span className="font-bold text-gray-400">연동 운영명세서 상태: </span>
                            <span className={`ml-1 text-[10px] px-2 py-0.5 rounded-full font-bold ${item.op_status === 'Y' ? 'bg-emerald-50 text-emerald-700' : item.op_status === 'N' ? 'bg-red-50 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                              {item.op_status === 'Y' ? '이행' : item.op_status === 'N' ? '미이행' : '해당없음'}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {tab === 'comparison' && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 mb-4">연도별 갭 분석 비교</h3>
            {comparisonData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparisonData.map(d => ({ ...d, year: String(d.year) }))} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis dataKey="year" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v: number) => [`${v}`, '']} />
                    <Legend />
                    <Line type="monotone" dataKey="avg_score" stroke="#3B82F6" strokeWidth={2} name="평균 준수 점수" dot={{ r: 5 }} />
                    <Line type="monotone" dataKey="compliant_count" stroke="#10B981" strokeWidth={2} name="준수 통제항목" dot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-gray-400 text-center py-8">비교 데이터가 없습니다. 각 연도별 데이터를 저장해주세요.</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparisonData.map((d: any) => (
              <div key={d.year} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm text-center">
                <p className="text-xs text-gray-500">{d.year}년</p>
                <p className="text-3xl font-bold mt-1" style={{ color: scoreColor(Number(d.avg_score)) }}>{d.avg_score}점</p>
                <p className="text-xs text-gray-400 mt-1">준수: {d.compliant_count}/{d.total_count}</p>
                <div className="mt-3 bg-gray-100 rounded-full h-2">
                  <div className="h-2 rounded-full transition-all" style={{ width: `${(d.compliant_count / d.total_count) * 100}%`, backgroundColor: scoreColor(Number(d.avg_score)) }} />
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-3 bg-slate-100 font-bold text-gray-800 text-xs border-b">통제항목별 연도 비교</div>
            <table className="w-full text-xs">
              <thead><tr className="bg-slate-50 text-gray-500 font-semibold border-b"><th className="p-3 text-left">통제항목</th><th className="p-3">도메인</th><th className="p-3">{years[0]}년</th><th className="p-3">{years[1]}년</th><th className="p-3">{years[2]}년</th><th className="p-3">추세</th></tr></thead>
              <tbody className="divide-y divide-gray-100">
                {items.filter((_, i) => i < 10).map(item => {
                  const statuses = years.map(y => {
                    const saved = JSON.parse(localStorage.getItem(`gap_${item.id}_${y}`) || 'null');
                    return saved || item.gap_status;
                  });
                  const trend = statuses[2] === 'YES' ? 'up' : statuses[2] === 'PARTIAL' ? 'neutral' : 'down';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/40">
                      <td className="p-3 font-bold text-gray-900">{item.control_id} {item.title}</td>
                      <td className="p-3 text-gray-500">{item.domain.split('. ')[0]}</td>
                      {statuses.map((s, i) => (
                        <td key={i} className="p-3 text-center">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${GAP_BG[s as string] || 'bg-gray-100 text-gray-400'}`}>{GAP_LABEL[s as string] || '-'}</span>
                        </td>
                      ))}
                      <td className="p-3 text-center">
                        <span className={`text-sm ${trend === 'up' ? 'text-emerald-500' : trend === 'down' ? 'text-red-500' : 'text-amber-500'}`}>
                          {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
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
  );
}
