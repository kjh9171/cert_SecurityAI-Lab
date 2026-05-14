'use client';
import { useEffect, useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  LineChart, Line,
} from 'recharts';
import {
  LayoutDashboard, FilePlus, History, Save, Target, TrendingUp, AlertTriangle,
  CheckCircle2, Calendar, ChevronRight, Trash2, BarChart3, RadarIcon, Activity,
  ArrowUpRight, ArrowDownRight, Minus, Shield,
} from 'lucide-react';

interface ControlItem {
  id: string; name: string; standard: string | null; order: number;
}

interface Category {
  id: string; name: string; items: ControlItem[];
}

interface GapItem {
  controlId: string; controlName: string; standard: string;
  current: number; target: number; categoryId: string; categoryName: string;
}

interface GapReport {
  id: string; year: number; title: string; summary: string;
  items: GapItem[]; overallScore: number; createdAt: string;
}

export default function GapAnalysisPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [reports, setReports] = useState<GapReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [categories, setCategories] = useState<Category[]>([]);
  const [gapItems, setGapItems] = useState<GapItem[]>([]);
  const [summary, setSummary] = useState('');

  useEffect(() => {
    Promise.all([fetchReports(), fetchControls()]);
  }, []);

  useEffect(() => {
    const existing = reports.find(r => r.year === selectedYear);
    if (existing) {
      setGapItems(existing.items);
      setSummary(existing.summary || '');
    } else if (categories.length > 0) {
      setGapItems(categories.flatMap(cat =>
        cat.items.map(item => ({
          controlId: item.id,
          controlName: item.name,
          standard: item.standard || cat.name,
          current: 0,
          target: 70,
          categoryId: cat.id,
          categoryName: cat.name,
        }))
      ));
      setSummary('');
    }
  }, [selectedYear, reports, categories]);

  const fetchReports = async () => {
    try {
      const res = await fetch('/api/gap-reports');
      if (res.ok) { const data = await res.json(); setReports(data.reports || []); }
    } catch (err) { console.error(err); }
  };

  const fetchControls = async () => {
    try {
      const res = await fetch('/api/controls');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleItemChange = (controlId: string, field: 'current' | 'target', value: number) => {
    setGapItems(prev => prev.map(item =>
      item.controlId === controlId ? { ...item, [field]: value } : item
    ));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/gap-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: selectedYear,
          title: `${selectedYear}년 ISMS-P 갭 분석 보고서`,
          items: gapItems,
          summary,
        }),
      });
      if (res.ok) { await fetchReports(); setActiveTab('dashboard'); }
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return;
    try { const res = await fetch(`/api/gap-reports/${id}`, { method: 'DELETE' }); if (res.ok) fetchReports(); }
    catch { }
  };

  if (loading) return (
    <div className="space-y-6">
      <div className="h-8 w-64 animate-pulse rounded bg-slate-800" />
      <div className="grid gap-6 md:grid-cols-3">{[...Array(3)].map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-800" />)}</div>
      <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">ISMS-P 갭 분석</h1>
          <p className="mt-1 text-slate-400">48개 ISMS-P 통제항목에 대한 현재 상태와 목표 상태의 차이를 분석합니다</p>
        </div>
      </div>

      <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/50 p-1 w-fit">
        <TabBtn active={activeTab === 'dashboard'} icon={<LayoutDashboard size={16} />} label="대시보드" onClick={() => setActiveTab('dashboard')} />
        <TabBtn active={activeTab === 'new'} icon={<FilePlus size={16} />} label="갭 분석 작성" onClick={() => setActiveTab('new')} />
        <TabBtn active={activeTab === 'history'} icon={<History size={16} />} label="분석 이력" onClick={() => setActiveTab('history')} />
      </div>

      {activeTab === 'dashboard' && <DashboardView reports={reports} />}

      {activeTab === 'new' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Calendar className="h-5 w-5 text-cyan-400" />
              <select value={selectedYear} onChange={e => setSelectedYear(parseInt(e.target.value))}
                className="rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-lg font-bold text-white focus:border-cyan-500 focus:outline-none">
                {Array.from({ length: 5 }, (_, i) => {
                  const y = new Date().getFullYear() - 2 + i;
                  return <option key={y} value={y}>{y}년</option>;
                })}
              </select>
              <span className="text-sm text-slate-500">
                {reports.find(r => r.year === selectedYear) ? '📝 수정 모드' : '✨ 신규 작성'}
              </span>
            </div>
            <button onClick={handleSave} disabled={saving}
              className="flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-medium text-white hover:bg-cyan-500 disabled:opacity-50 transition">
              <Save className="h-4 w-4" />{saving ? '저장 중...' : '보고서 저장'}
            </button>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
            <div className="grid grid-cols-[1fr_120px_200px_200px] gap-px bg-slate-800">
              <div className="bg-slate-900/50 px-4 py-3 text-xs font-medium text-slate-400 uppercase">통제항목</div>
              <div className="bg-slate-900/50 px-4 py-3 text-xs font-medium text-slate-400 uppercase text-center">기준</div>
              <div className="bg-slate-900/50 px-4 py-3 text-xs font-medium text-slate-400 uppercase text-center">현재 수준</div>
              <div className="bg-slate-900/50 px-4 py-3 text-xs font-medium text-slate-400 uppercase text-center">목표 수준</div>
            </div>
            <div className="divide-y divide-slate-800 max-h-[600px] overflow-y-auto">
              {gapItems.map(item => (
                <div key={item.controlId} className="grid grid-cols-[1fr_120px_200px_200px] gap-px bg-slate-800">
                  <div className="bg-slate-900/30 px-4 py-3">
                    <p className="font-medium text-white text-sm">{item.controlName}</p>
                    <p className="text-xs text-slate-500">{item.categoryName}</p>
                  </div>
                  <div className="bg-slate-900/30 px-4 py-3 flex items-center justify-center">
                    <span className="text-xs text-slate-400">{item.standard}</span>
                  </div>
                  <div className="bg-slate-900/30 px-4 py-3 flex flex-col items-center justify-center gap-1">
                    <input type="range" min="0" max="100" step="5" value={item.current}
                      onChange={e => handleItemChange(item.controlId, 'current', parseInt(e.target.value))}
                      className="w-full accent-cyan-500" />
                    <span className={`text-sm font-bold ${item.current < 30 ? 'text-red-400' : item.current < 60 ? 'text-yellow-400' : 'text-green-400'}`}>
                      {item.current}%
                    </span>
                  </div>
                  <div className="bg-slate-900/30 px-4 py-3 flex flex-col items-center justify-center gap-1">
                    <input type="range" min="0" max="100" step="5" value={item.target}
                      onChange={e => handleItemChange(item.controlId, 'target', parseInt(e.target.value))}
                      className="w-full accent-cyan-500" />
                    <span className="text-sm font-bold text-cyan-400">{item.target}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
            <label className="block text-sm font-medium text-slate-400 mb-2">종합 요약</label>
            <textarea value={summary} onChange={e => setSummary(e.target.value)}
              placeholder="ISMS-P 갭 분석 종합 소견을 작성하세요..."
              className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none resize-none"
              rows={3} />
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-16 text-center">
              <History className="h-12 w-12 mx-auto mb-4 text-slate-600" />
              <p className="text-slate-400">아직 저장된 갭 분석 보고서가 없습니다</p>
              <button onClick={() => setActiveTab('new')}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-6 py-3 font-medium text-white hover:bg-cyan-500 transition">
                <FilePlus className="h-4 w-4" />첫 분석 작성하기
              </button>
            </div>
          ) : (
            reports.map(report => {
              const avgCurrent = Math.round(report.items.reduce((a, i) => a + i.current, 0) / report.items.length);
              const avgTarget = Math.round(report.items.reduce((a, i) => a + i.target, 0) / report.items.length);
              const gap = avgTarget - avgCurrent;
              return (
                <div key={report.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 hover:border-slate-700 transition group">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-800">
                        <span className="text-xl font-bold text-cyan-400">{report.year}</span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-white">{report.title}</h3>
                        <p className="text-sm text-slate-500">
                          {new Date(report.createdAt).toLocaleDateString('ko-KR')} • 평균: {avgCurrent}% → {avgTarget}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <p className="text-xs text-slate-500 mb-1">갭 차이</p>
                        <p className={`text-xl font-bold ${gap > 0 ? 'text-cyan-400' : 'text-slate-400'}`}>{gap > 0 ? '+' : ''}{gap}%</p>
                      </div>
                      <button onClick={() => handleDelete(report.id)}
                        className="rounded-lg p-2 text-slate-600 hover:text-red-400 hover:bg-slate-800 transition opacity-0 group-hover:opacity-100">
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <ChevronRight className="h-5 w-5 text-slate-600" />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function TabBtn({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition ${active ? 'bg-cyan-600/20 text-cyan-400' : 'text-slate-400 hover:text-white'}`}>
      {icon}{label}
    </button>
  );
}

function DashboardView({ reports }: { reports: GapReport[] }) {
  if (reports.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 py-24 text-center">
        <Target className="h-16 w-16 mx-auto mb-4 text-slate-700" />
        <h2 className="text-xl font-bold text-white mb-2">아직 분석 데이터가 없습니다</h2>
        <p className="text-slate-400 mb-6">첫 번째 ISMS-P 갭 분석 보고서를 작성하세요</p>
      </div>
    );
  }

  const latest = reports[0];
  const prev = reports[1] || null;
  const avgCurrent = Math.round(latest.items.reduce((a, i) => a + i.current, 0) / latest.items.length);
  const avgTarget = Math.round(latest.items.reduce((a, i) => a + i.target, 0) / latest.items.length);
  const avgPrev = prev ? Math.round(prev.items.reduce((a, i) => a + i.current, 0) / prev.items.length) : null;

  const catScores = latest.items.reduce((acc, item) => {
    if (!acc[item.categoryName]) acc[item.categoryName] = { 현재합: 0, 목표합: 0, 개수: 0, standards: new Set() };
    acc[item.categoryName].현재합 += item.current;
    acc[item.categoryName].목표합 += item.target;
    acc[item.categoryName].개수 += 1;
    if (item.standard) acc[item.categoryName].standards.add(item.standard);
    return acc;
  }, {} as Record<string, { 현재합: number; 목표합: number; 개수: number; standards: Set<string> }>);

  const chartData = Object.entries(catScores).map(([name, data]) => ({
    name, 현재: Math.round(data.현재합 / data.개수), 목표: Math.round(data.목표합 / data.개수),
  })).sort((a, b) => b.목표 - a.목표);

  const radarData = Object.entries(catScores).map(([name, data]) => ({
    category: name, 현재: Math.round(data.현재합 / data.개수), 목표: Math.round(data.목표합 / data.개수),
  }));

  const lineData = reports.slice().reverse().map(r => ({
    year: `${r.year}`,
    점수: Math.round(r.items.reduce((a, i) => a + i.current, 0) / r.items.length),
    목표: Math.round(r.items.reduce((a, i) => a + i.target, 0) / r.items.length),
  }));

  const weakAreas = Object.entries(catScores)
    .filter(([_, data]) => (data.현재합 / data.개수) < 40)
    .map(([name, data]) => ({ name, score: Math.round(data.현재합 / data.개수) }));

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-4">
        <SummaryCard title="현재 평균" value={`${avgCurrent}%`} icon={<Activity className="h-4 w-4" />} color="text-yellow-400"
          trend={avgPrev !== null ? (avgCurrent - avgPrev > 0 ? 'up' : avgCurrent - avgPrev < 0 ? 'down' : 'same') : undefined}
          trendLabel={avgPrev !== null ? `${avgCurrent - avgPrev > 0 ? '+' : ''}${avgCurrent - avgPrev}%` : undefined} />
        <SummaryCard title="목표 평균" value={`${avgTarget}%`} icon={<Target className="h-4 w-4" />} color="text-cyan-400" />
        <SummaryCard title="갭 차이" value={`${avgTarget - avgCurrent}%`} icon={<TrendingUp className="h-4 w-4" />}
          color={avgTarget - avgCurrent > 30 ? 'text-red-400' : avgTarget - avgCurrent > 10 ? 'text-yellow-400' : 'text-green-400'} />
        <SummaryCard title="분석 연도" value={`${reports.length}개년`} icon={<BarChart3 className="h-4 w-4" />} color="text-slate-300" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><BarChart3 className="h-4 w-4 text-cyan-400" />영역별 현재 vs 목표</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 100, right: 20, top: 10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} width={90} />
                <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                <Bar dataKey="현재" fill="#F59E0B" radius={[0, 4, 4, 0]} name="현재" />
                <Bar dataKey="목표" fill="#06B6D4" radius={[0, 4, 4, 0]} name="목표" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><RadarIcon className="h-4 w-4 text-cyan-400" />종합 성숙도</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="category" tick={{ fill: '#94A3B8', fontSize: 10 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
                <Radar name="현재" dataKey="현재" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.2} />
                <Radar name="목표" dataKey="목표" stroke="#06B6D4" fill="#06B6D4" fillOpacity={0.2} />
                <Legend wrapperStyle={{ color: '#94A3B8' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {lineData.length > 1 && (
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
          <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-cyan-400" />성장 추이</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 10, right: 30, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="year" tick={{ fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748B' }} />
                <Tooltip contentStyle={{ background: '#1E293B', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                <Line type="monotone" dataKey="점수" stroke="#F59E0B" strokeWidth={2} dot={{ fill: '#F59E0B' }} name="현재" />
                <Line type="monotone" dataKey="목표" stroke="#06B6D4" strokeWidth={2} strokeDasharray="5 5" dot={{ fill: '#06B6D4' }} name="목표" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/50 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800"><h3 className="text-sm font-semibold text-white">영역별 상세 현황</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-800/30">
                <th className="px-5 py-3 text-left text-xs font-medium text-slate-400 uppercase">영역</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">현재</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">목표</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">갭</th>
                <th className="px-5 py-3 text-center text-xs font-medium text-slate-400 uppercase">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {Object.entries(catScores).map(([name, data]) => {
                const avgC = Math.round(data.현재합 / data.개수);
                const avgT = Math.round(data.목표합 / data.개수);
                const gap = avgT - avgC;
                return (
                  <tr key={name} className="hover:bg-slate-800/20">
                    <td className="px-5 py-4"><span className="font-medium text-white text-sm">{name}</span></td>
                    <td className="px-5 py-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <div className="h-1.5 w-16 rounded-full bg-slate-700 overflow-hidden">
                          <div className={`h-full rounded-full ${avgC < 30 ? 'bg-red-500' : avgC < 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                            style={{ width: `${avgC}%` }} />
                        </div>
                        <span className="text-sm font-bold text-white w-10">{avgC}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-center text-sm font-bold text-cyan-400">{avgT}%</td>
                    <td className="px-5 py-4 text-center"><span className={`text-sm font-bold ${gap > 30 ? 'text-red-400' : gap > 10 ? 'text-yellow-400' : 'text-green-400'}`}>{gap}%</span></td>
                    <td className="px-5 py-4 text-center">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${avgC >= 70 ? 'bg-green-900/30 text-green-400' : avgC >= 40 ? 'bg-yellow-900/30 text-yellow-400' : 'bg-red-900/30 text-red-400'}`}>
                        {avgC >= 70 ? '양호' : avgC >= 40 ? '보통' : '미흡'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {weakAreas.length > 0 && (
        <div className="rounded-xl border border-red-900/30 bg-red-900/10 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-red-400 mt-0.5 shrink-0" />
            <div>
              <h3 className="font-semibold text-red-400 mb-2">집중 보완 필요 영역</h3>
              <div className="flex flex-wrap gap-2">
                {weakAreas.map(wa => (
                  <span key={wa.name} className="inline-flex items-center gap-1 rounded-full bg-red-900/20 px-3 py-1 text-sm text-red-300">
                    {wa.name} ({wa.score}%)
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon, color, trend, trendLabel }: {
  title: string; value: string; icon: React.ReactNode; color: string;
  trend?: 'up' | 'down' | 'same'; trendLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        <span className="text-slate-500">{icon}</span>
      </div>
      <div className="flex items-end justify-between">
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
        {trend && (
          <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${trend === 'up' ? 'text-green-400' : trend === 'down' ? 'text-red-400' : 'text-slate-500'}`}>
            {trend === 'up' ? <ArrowUpRight className="h-3 w-3" /> : trend === 'down' ? <ArrowDownRight className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
            {trendLabel}
          </span>
        )}
      </div>
    </div>
  );
}
