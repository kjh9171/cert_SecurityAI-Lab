'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import {
  BarChart, Bar, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts';
import {
  Shield, CheckCircle, AlertCircle, AlertTriangle, Download, RefreshCw,
  ChevronDown, ChevronRight, Search, Filter, FileText
} from 'lucide-react';
import { GAP_SUMMARY, GAP_ITEMS, BAR_CHART_DATA, RADAR_CHART_DATA, GAP_TOTAL_STATS } from '@/data/gap-data';
import { GapAnalysisItem, EvaluationType } from '@/types';
import { hasFeature, canUseFeature } from '@/lib/plan-features';

export default function GapAnalysisPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'summary' | 'details'>('summary');
  const [activeStandard, setActiveStandard] = useState<'ISMS' | 'ISMS-P' | 'ISMS&ISMS-P'>('ISMS-P');
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(new Set());
  const [filterEval, setFilterEval] = useState<EvaluationType | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{ currentStatus: string; remediation: string }>({ currentStatus: '', remediation: '' });

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center bg-gray-50"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" /></div>;
  }

  if (!session) {
    router.push('/login');
    return null;
  }

  const planType = (session.user as any)?.planType || 'FREE';
  const featureCheck = canUseFeature(planType, 'gapAnalysis');
  if (!featureCheck.allowed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white rounded-xl p-8 shadow-sm max-w-md text-center">
          <Shield className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">플랜 업그레이드 필요</h2>
          <p className="text-sm text-gray-500 mb-4">{featureCheck.upgradeMessage}</p>
          <button onClick={() => router.push('/pricing')} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">업그레이드</button>
        </div>
      </div>
    );
  }

  const totalStats = GAP_TOTAL_STATS;
  const filteredItems = GAP_ITEMS.filter((item) => {
    if (filterEval !== 'ALL' && item.evaluation !== filterEval) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return item.controlName.toLowerCase().includes(q) || item.currentStatus.toLowerCase().includes(q) || item.interviewees.some(i => i.toLowerCase().includes(q));
    }
    return true;
  });

  const groupedItems = filteredItems.reduce<Record<string, GapAnalysisItem[]>>((acc, item) => {
    const key = `${item.domainCode}-${item.domainName}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});

  const toggleDomain = (key: string) => {
    setExpandedDomains(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const startEdit = (item: GapAnalysisItem) => {
    setEditingItem(item.id);
    setEditValues({ currentStatus: item.currentStatus, remediation: item.remediation });
  };

  const saveEdit = () => {
    setEditingItem(null);
  };

  const tabs = [
    { id: 'ISMS' as const, label: 'ISMS' },
    { id: 'ISMS-P' as const, label: 'ISMS-P ★' },
    { id: 'ISMS&ISMS-P' as const, label: 'ISMS&ISMS-P' },
  ];

  const evalColors: Record<EvaluationType, { bg: string; text: string; label: string }> = {
    Y: { bg: '#F0FDF4', text: '#059669', label: '충족' },
    P: { bg: '#FEF3C7', text: '#D97706', label: '부분충족' },
    N: { bg: '#FEF2F2', text: '#DC2626', label: '미충족' },
    NA: { bg: '#F3F4F6', text: '#6B7280', label: '해당없음' },
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Gap 분석</h1>
            <p className="mt-1 text-sm text-gray-500">ISMS 인증기준 대비 Gap 분석 결과</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex gap-2 bg-gray-100 p-1 rounded-lg">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveStandard(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeStandard === tab.id ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-medium hover:bg-indigo-100">
              <Download size={16} /> Excel
            </button>
          </div>
        </div>
      </header>

      {/* 탭 네비게이션 */}
      <div className="max-w-[1400px] mx-auto px-6 pt-4">
        <div className="flex gap-2 bg-gray-100 p-1 rounded-lg inline-flex">
          <button onClick={() => setActiveTab('summary')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'summary' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
            분석 요약
          </button>
          <button onClick={() => setActiveTab('details')} className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'details' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'}`}>
            분석 결과
          </button>
        </div>
      </div>

      <main className="p-6 max-w-[1400px] mx-auto">
        {activeTab === 'summary' && (
          <>
            {/* KPI 카드 */}
            <section className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <div className="text-xs text-gray-500 mb-1">전체 통제항목</div>
                <div className="text-3xl font-bold text-gray-700">{totalStats.totalItems}</div>
              </div>
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <div className="text-xs text-gray-500 mb-1">충족 (Y)</div>
                <div className="text-3xl font-bold text-green-600">{totalStats.yes}</div>
                <div className="text-xs text-green-600 mt-1">{Math.round((totalStats.yes / totalStats.totalItems) * 100)}%</div>
              </div>
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <div className="text-xs text-gray-500 mb-1">부분충족 (P)</div>
                <div className="text-3xl font-bold text-yellow-600">{totalStats.partial}</div>
              </div>
              <div className="bg-white rounded-xl p-5 shadow-sm">
                <div className="text-xs text-gray-500 mb-1">전체 점수</div>
                <div className={`text-3xl font-bold ${totalStats.score >= 90 ? 'text-green-600' : totalStats.score >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>{totalStats.score}점</div>
              </div>
            </section>

            {/* 차트 영역 */}
            <div className="grid grid-cols-2 gap-6 mb-6">
              <section className="bg-white rounded-xl p-5 shadow-sm">
                <h3 className="text-sm font-semibold mb-4 text-gray-700">영역별 점수 (Bar Chart)</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={BAR_CHART_DATA} margin={{ top: 10, right: 10, left: -20, bottom: 40 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-45} textAnchor="end" height={60} />
                    <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="score" name="점수" radius={[4, 4, 0, 0]} barSize={40}>
                      {BAR_CHART_DATA.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </section>

              <section className="bg-white rounded-xl p-5 shadow-sm">
                <h3 className="text-sm font-semibold mb-4 text-gray-700">보안 성숙도 (Radar Chart)</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={RADAR_CHART_DATA}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar name="성숙도" dataKey="A" stroke="#6366F1" fill="#6366F1" fillOpacity={0.3} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </section>
            </div>

            {/* 전체 요약 표 */}
            <section className="bg-white rounded-xl p-5 shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-sm font-semibold text-gray-700">전체 요약 표</h3>
                <button className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-md text-xs font-medium hover:bg-indigo-100">
                  <RefreshCw size={14} /> 새로고침
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="bg-gray-50 border-b-2 border-gray-200">
                      <th className="px-3 py-3 text-left text-gray-500 font-medium">분야</th>
                      <th className="px-3 py-3 text-left text-gray-500 font-medium">영역</th>
                      <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">항목수</th>
                      <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">Yes</th>
                      <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">Partial</th>
                      <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">No</th>
                      <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">NA</th>
                      <th className="px-3 py-3 text-right text-gray-500 font-medium w-20">점수</th>
                    </tr>
                  </thead>
                  <tbody>
                    {GAP_SUMMARY.map((row, idx) => (
                      <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
                        <td className="px-3 py-3 text-xs">{row.domain}</td>
                        <td className="px-3 py-3 font-medium text-xs">{row.area}</td>
                        <td className="px-3 py-3 text-center">{row.totalItems}</td>
                        <td className="px-3 py-3 text-center"><span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-50 text-green-700">{row.yes}</span></td>
                        <td className="px-3 py-3 text-center">{row.partial > 0 ? <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-50 text-yellow-700">{row.partial}</span> : '-'}</td>
                        <td className="px-3 py-3 text-center">{row.no > 0 ? <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-50 text-red-700">{row.no}</span> : '-'}</td>
                        <td className="px-3 py-3 text-center">{row.na > 0 ? <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">{row.na}</span> : '-'}</td>
                        <td className={`px-3 py-3 text-right font-semibold ${row.score >= 90 ? 'text-green-600' : row.score >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>{row.score}점</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {activeTab === 'details' && (
          <>
            {/* 필터 toolbar */}
            <section className="bg-white rounded-xl p-4 shadow-sm mb-6">
              <div className="flex gap-3 items-center">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="항목명, 현황, 인터뷰 대상 검색..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-gray-400" />
                  <select
                    value={filterEval}
                    onChange={e => setFilterEval(e.target.value as EvaluationType | 'ALL')}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    <option value="ALL">전체</option>
                    <option value="Y">충족 (Y)</option>
                    <option value="P">부분충족 (P)</option>
                    <option value="N">미충족 (N)</option>
                    <option value="NA">해당없음 (NA)</option>
                  </select>
                </div>
                <span className="text-xs text-gray-500">{filteredItems.length}개 항목</span>
              </div>
            </section>

            {/* 아코디언 상세 테이블 */}
            <div className="flex flex-col gap-4">
              {Object.entries(groupedItems).map(([domainKey, items]) => {
                const isExpanded = expandedDomains.has(domainKey);
                const domainName = domainKey.split('-').slice(1).join('-');
                return (
                  <div key={domainKey} className="bg-white rounded-xl shadow-sm overflow-hidden">
                    <button
                      onClick={() => toggleDomain(domainKey)}
                      className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
                        <span className="font-semibold text-sm">{domainName}</span>
                        <span className="text-xs text-gray-500">({items.length}개)</span>
                      </div>
                      <div className="flex gap-2">
                        {(['Y', 'P', 'N', 'NA'] as EvaluationType[]).map(ev => {
                          const count = items.filter(i => i.evaluation === ev).length;
                          if (count === 0) return null;
                          return <span key={ev} className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: evalColors[ev].bg, color: evalColors[ev].text }}>{ev}:{count}</span>;
                        })}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-gray-100">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm border-collapse">
                            <thead>
                              <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="px-3 py-3 text-left text-gray-500 font-medium w-24">통제항목</th>
                                <th className="px-3 py-3 text-left text-gray-500 font-medium">통제명</th>
                                <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">평가</th>
                                <th className="px-3 py-3 text-left text-gray-500 font-medium w-48">현황 및 문제점</th>
                                <th className="px-3 py-3 text-left text-gray-500 font-medium w-48">개선방안</th>
                                <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">점수</th>
                                <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">작업</th>
                              </tr>
                            </thead>
                            <tbody>
                              {items.map(item => (
                                <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                                  <td className="px-3 py-3 font-mono text-xs">{item.controlCode}</td>
                                  <td className="px-3 py-3">
                                    <div className="font-medium text-xs">{item.controlName}</div>
                                    {item.virtualAsset && <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-purple-50 text-purple-700 mt-1">가상자산</span>}
                                  </td>
                                  <td className="px-3 py-3 text-center">
                                    <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium" style={{ background: evalColors[item.evaluation].bg, color: evalColors[item.evaluation].text }}>
                                      {evalColors[item.evaluation].label}
                                    </span>
                                  </td>
                                  <td className="px-3 py-3 text-xs text-gray-600 max-w-[200px] truncate" title={item.currentStatus}>{item.currentStatus || '-'}</td>
                                  <td className="px-3 py-3 text-xs text-gray-600 max-w-[200px] truncate" title={item.remediation}>{item.remediation || '-'}</td>
                                  <td className={`px-3 py-3 text-center font-semibold text-xs ${item.score >= 80 ? 'text-green-600' : item.score >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>{item.score}점</td>
                                  <td className="px-3 py-3 text-center">
                                    <button onClick={() => startEdit(item)} className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">편집</button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 편집 모달 */}
            {editingItem && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl p-6 w-[600px] max-w-[90%] max-h-[80vh] overflow-y-auto">
                  <h3 className="text-lg font-semibold mb-4">항목 편집</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">현황 및 문제점</label>
                      <textarea
                        value={editValues.currentStatus}
                        onChange={e => setEditValues({ ...editValues, currentStatus: e.target.value })}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-500 mb-1">개선방안</label>
                      <textarea
                        value={editValues.remediation}
                        onChange={e => setEditValues({ ...editValues, remediation: e.target.value })}
                        rows={4}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 mt-5">
                    <button onClick={() => setEditingItem(null)} className="flex-1 py-2 bg-gray-100 rounded-lg text-sm text-gray-600 hover:bg-gray-200">취소</button>
                    <button onClick={saveEdit} className="flex-1 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">저장</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
