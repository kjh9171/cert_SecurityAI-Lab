'use client';
import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  description: string | null;
  requirement: string | null;
  order: number;
  gap: {
    id: string;
    status: string;
    evidence: string | null;
    assessment: string | null;
    remediation: string | null;
    score: number;
  } | null;
}

interface Summary {
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  complianceRate: number;
}

export default function GapAnalysis() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [activeDomain, setActiveDomain] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ status: 'Y', evidence: '', assessment: '', remediation: '' });
  const [saving, setSaving] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [itemsRes, summaryRes] = await Promise.all([
        fetch('/api/gap'),
        fetch('/api/gap/summary'),
      ]);
      if (itemsRes.ok) {
        const data = await itemsRes.json();
        setItems(data.items);
      }
      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(data);
      }
    } catch { /* silently fail */ }
    setLoading(false);
  };

  const handleEdit = (item: ComplianceItem) => {
    setEditingId(item.id);
    setEditForm({
      status: item.gap?.status || 'Y',
      evidence: item.gap?.evidence || '',
      assessment: item.gap?.assessment || '',
      remediation: item.gap?.remediation || '',
    });
  };

  const handleSave = async (itemId: string) => {
    setSaving(true);
    try {
      const res = await fetch('/api/gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complianceItemId: itemId,
          status: editForm.status,
          evidence: editForm.evidence || null,
          assessment: editForm.assessment || null,
          remediation: editForm.remediation || null,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        loadData();
      }
    } catch { /* silently fail */ }
    setSaving(false);
  };

  const domains = useMemo(() => {
    const domainSet = new Set(items.map((i) => i.domain));
    return ['all', ...Array.from(domainSet)];
  }, [items]);

  const filteredItems = activeDomain === 'all'
    ? items
    : items.filter((i) => i.domain === activeDomain);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, Record<string, ComplianceItem[]>> = {};
    filteredItems.forEach((item) => {
      if (!groups[item.domain]) groups[item.domain] = {};
      if (!groups[item.domain][item.area]) groups[item.domain][item.area] = [];
      groups[item.domain][item.area].push(item);
    });
    return groups;
  }, [filteredItems]);

  const domainScores = useMemo(() => {
    const scores: { domain: string; score: number; y: number; p: number; n: number; total: number }[] = [];
    const domainMap: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      if (!domainMap[item.domain]) domainMap[item.domain] = [];
      domainMap[item.domain].push(item);
    });
    Object.entries(domainMap).forEach(([domain, domainItems]) => {
      const y = domainItems.filter(i => i.gap?.status === 'Y').length;
      const p = domainItems.filter(i => i.gap?.status === 'P').length;
      const n = domainItems.filter(i => i.gap?.status === 'N').length;
      const na = domainItems.filter(i => i.gap?.status === 'NA').length;
      const total = domainItems.length - na;
      const score = total > 0 ? Math.round(((y + p * 0.5) / total) * 100) : 0;
      scores.push({ domain: domain.substring(0, 8), score, y, p, n, total });
    });
    return scores;
  }, [items]);

  const radarData = useMemo(() => {
    return domainScores.map(d => ({
      domain: d.domain,
      score: d.score,
      fullMark: 100,
    }));
  }, [domainScores]);

  const pieData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: '이행(Y)', value: summary.compliant, color: '#22C55E' },
      { name: '부분이행(P)', value: summary.partial, color: '#EAB308' },
      { name: '미이행(N)', value: summary.nonCompliant, color: '#DC2626' },
      { name: '해당없음(NA)', value: summary.na, color: '#9CA3AF' },
      { name: '미평가', value: summary.notAssessed, color: '#D1D5DB' },
    ].filter(d => d.value > 0);
  }, [summary]);

  const getStatusBadge = (status: string | null) => {
    if (!status) return <Badge level="neutral">미평가</Badge>;
    switch (status) {
      case 'Y': return <Badge level="low">이행(Y)</Badge>;
      case 'P': return <Badge level="medium">부분이행(P)</Badge>;
      case 'N': return <Badge level="critical">미이행(N)</Badge>;
      case 'NA': return <Badge level="neutral">해당없음(NA)</Badge>;
      default: return <Badge level="neutral">미평가</Badge>;
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-neutral-textSecondary">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center border-b pb-4 border-gray-200">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">ISMS-P Gap 분석</h1>
          <p className="text-sm text-neutral-textSecondary mt-1">
            인증 기준 대비 격차를 분석하고 이행 상태를 관리하세요.
          </p>
        </div>
        <div className="flex bg-gray-200 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'summary' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
          >
            Gap 분석 요약
          </button>
          <button
            onClick={() => setActiveTab('detail')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'detail' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
          >
            Gap 상세 결과
          </button>
        </div>
      </div>

      {/* 요약 탭 */}
      {activeTab === 'summary' && summary && (
        <div className="space-y-6">
          {/* 종합 점수 카드 */}
          <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div
              className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0"
              style={{ border: `4px solid ${summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444'}` }}
            >
              <span className="text-3xl font-extrabold" style={{ color: summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444' }}>
                {summary.complianceRate}
              </span>
              <span className="text-[10px] text-gray-400 font-semibold uppercase">준수점수</span>
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-gray-950">종합 컴플라이언스 이행 스코어</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                미이행 상태의 통제 약점은 <strong className="text-red-500 font-bold">{summary.nonCompliant}건</strong>이며,
                부분 이행 상태에서 이행 완료로 전이가 필요한 마일스톤은 <strong className="text-amber-500 font-bold">{summary.partial}건</strong>입니다.
              </p>
              <div className="flex gap-2 flex-wrap">
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-1 rounded border border-emerald-100">이행 완료: {summary.compliant}건</span>
                <span className="text-[10px] bg-amber-50 text-amber-700 font-semibold px-2 py-1 rounded border border-amber-100">부분 이행: {summary.partial}건</span>
                <span className="text-[10px] bg-red-50 text-red-700 font-semibold px-2 py-1 rounded border border-red-100">미이행: {summary.nonCompliant}건</span>
                <span className="text-[10px] bg-gray-50 text-gray-600 font-semibold px-2 py-1 rounded border border-gray-100">해당없음: {summary.na}건</span>
              </div>
            </div>
          </div>

          {/* 차트 영역 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">상태 분포</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">도메인별 준수율</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={domainScores}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="domain" fontSize={10} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="score" fill="#00B4D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* 레이더 차트 */}
          {radarData.length > 2 && (
            <Card>
              <h3 className="text-sm font-medium mb-4 text-neutral-textSecondary uppercase tracking-wide">도메인별 레이더 분석</h3>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="domain" fontSize={10} />
                  <PolarRadiusAxis domain={[0, 100]} />
                  <Radar name="준수율" dataKey="score" stroke="#00B4D8" fill="#00B4D8" fillOpacity={0.3} />
                  <Legend />
                </RadarChart>
              </ResponsiveContainer>
            </Card>
          )}

          {/* 요약 표 */}
          <Card>
            <h3 className="text-sm font-bold text-neutral-textPrimary mb-3">ISMS 인증기준 대비 Gap 분석 요약 표</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center">
                <thead>
                  <tr className="bg-gray-50 text-gray-400 font-semibold border-b">
                    <th className="p-3 text-left">도메인</th>
                    <th className="p-3">영역</th>
                    <th className="p-3">전체</th>
                    <th className="p-3 text-emerald-600">Y</th>
                    <th className="p-3 text-amber-500">P</th>
                    <th className="p-3 text-red-500">N</th>
                    <th className="p-3 text-gray-400">NA</th>
                    <th className="p-3 font-bold">점수</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {Object.entries(groupedByDomain).map(([domain, areas]) =>
                    Object.entries(areas).map(([area, areaItems]) => {
                      const y = areaItems.filter((i) => i.gap?.status === 'Y').length;
                      const p = areaItems.filter((i) => i.gap?.status === 'P').length;
                      const n = areaItems.filter((i) => i.gap?.status === 'N').length;
                      const na = areaItems.filter((i) => i.gap?.status === 'NA').length;
                      const total = areaItems.length;
                      const valid = total - na > 0 ? total - na : total;
                      const score = valid > 0 ? Math.round(((y * 1.0 + p * 0.5) / valid) * 100) : 0;
                      return (
                        <tr key={`${domain}-${area}`} className="hover:bg-gray-50/40">
                          <td className="p-3 text-left font-bold text-gray-800">{domain}</td>
                          <td className="p-3 text-left text-gray-600">{area}</td>
                          <td className="p-3 font-medium">{total}</td>
                          <td className="p-3 font-bold text-emerald-600">{y}</td>
                          <td className="p-3 font-bold text-amber-500">{p}</td>
                          <td className="p-3 font-bold text-red-500">{n}</td>
                          <td className="p-3 text-gray-400">{na}</td>
                          <td className="p-3 font-extrabold text-sm" style={{ color: score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444' }}>{Math.min(score, 100)}점</td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>

          <Card>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-medium text-neutral-textPrimary">인증 준비도</h3>
              <span className="text-2xl font-bold text-brand-primary">{summary.complianceRate}%</span>
            </div>
            <ProgressBar progress={summary.complianceRate} label="충족률" />
            <div className="mt-3 text-sm text-neutral-textSecondary">
              미평가 항목: {summary.notAssessed}개
            </div>
          </Card>
        </div>
      )}

      {/* 상세 결과 탭 */}
      {activeTab === 'detail' && (
        <div className="space-y-4">
          {/* 도메인 필터 */}
          <div className="flex gap-2 flex-wrap">
            {domains.map((d) => (
              <Button
                key={d}
                variant={activeDomain === d ? 'primary' : 'outline'}
                onClick={() => setActiveDomain(d)}
                className="text-xs"
              >
                {d === 'all' ? '전체' : d}
              </Button>
            ))}
          </div>

          {/* 도메인별 아코디언 */}
          {Object.entries(groupedByDomain).map(([domain, areas]) => (
            <div key={domain} className="bg-white border border-gray-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-gray-100 font-bold text-gray-800 text-xs tracking-wider uppercase border-b">
                {domain}
              </div>
              {Object.entries(areas).map(([area, areaItems]) => (
                <div key={area} className="divide-y">
                  <div className="px-5 py-2 bg-gray-50 text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">
                    {area} ({areaItems.length}개)
                  </div>
                  {areaItems.map((item) => {
                    const isExp = expandedItems[item.id];
                    const isEditing = editingId === item.id;
                    const currentStatus = item.gap?.status || '';
                    return (
                      <div key={item.id}>
                        <div
                          onClick={() => !isEditing && toggleExpand(item.id)}
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-gray-50/40 transition text-xs"
                        >
                          <div className="flex items-start gap-3">
                            <span className="font-mono font-bold text-slate-400 w-12 mt-0.5">{item.code}</span>
                            <div>
                              <span className="font-bold text-gray-900 block">{item.title}</span>
                              {item.description && (
                                <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-1">{item.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                            {getStatusBadge(currentStatus)}
                            <span className="text-gray-400">{isExp ? '▲' : '▼'}</span>
                          </div>
                        </div>

                        {isExp && (
                          <div className="px-5 pb-5 pt-2 bg-gray-50/40 border-t border-gray-100 space-y-4 text-xs">
                            {isEditing ? (
                              <>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-gray-400">평가:</span>
                                  {[
                                    { value: 'Y', label: '이행(Y)', cls: 'bg-emerald-500 text-white' },
                                    { value: 'P', label: '부분이행(P)', cls: 'bg-amber-500 text-white' },
                                    { value: 'N', label: '미이행(N)', cls: 'bg-red-500 text-white' },
                                    { value: 'NA', label: '해당없음', cls: 'bg-gray-500 text-white' },
                                  ].map((opt) => (
                                    <button
                                      key={opt.value}
                                      onClick={() => setEditForm({ ...editForm, status: opt.value })}
                                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition ${
                                        editForm.status === opt.value ? opt.cls : 'bg-white text-gray-500 border border-gray-300'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <span className="block text-[10px] font-bold text-gray-400 mb-1">현황 및 문제점</span>
                                    <textarea
                                      value={editForm.evidence}
                                      onChange={(e) => setEditForm({ ...editForm, evidence: e.target.value })}
                                      className="w-full p-2.5 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                                      rows={3}
                                      placeholder="현황 및 문제점을 기재하세요."
                                    />
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-bold text-gray-400 mb-1">개선방안</span>
                                    <textarea
                                      value={editForm.remediation}
                                      onChange={(e) => setEditForm({ ...editForm, remediation: e.target.value })}
                                      className="w-full p-2.5 border border-gray-200 rounded-lg bg-white outline-none focus:border-blue-400"
                                      rows={3}
                                      placeholder="개선 방안을 기재하세요."
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-2">
                                  <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => setEditingId(null)}>취소</Button>
                                  <Button variant="primary" className="text-xs py-1 h-auto" isLoading={saving} onClick={() => handleSave(item.id)}>저장</Button>
                                </div>
                              </>
                            ) : (
                              <>
                                {item.description && (
                                  <div className="p-3 bg-white border border-gray-100 rounded-lg text-gray-500 leading-relaxed">
                                    {item.description}
                                  </div>
                                )}
                                {item.gap && (
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {item.gap.evidence && (
                                      <div>
                                        <span className="block text-[10px] font-bold text-gray-400 mb-1">현황 및 문제점</span>
                                        <div className="p-2 bg-white border border-gray-100 rounded text-gray-600">{item.gap.evidence}</div>
                                      </div>
                                    )}
                                    {item.gap.remediation && (
                                      <div>
                                        <span className="block text-[10px] font-bold text-gray-400 mb-1">개선방안</span>
                                        <div className="p-2 bg-white border border-gray-100 rounded text-gray-600">{item.gap.remediation}</div>
                                      </div>
                                    )}
                                  </div>
                                )}
                                <div className="flex justify-end">
                                  <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => handleEdit(item)}>평가 수정</Button>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
