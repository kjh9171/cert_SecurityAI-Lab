'use client';
import { useState, useEffect, useMemo } from 'react';
import { Card } from '@/app/(app)/ui/Card';
import { Button } from '@/app/(app)/ui/Button';
import { Badge } from '@/app/(app)/ui/Badge';
import { ProgressBar } from '@/app/(app)/ui/ProgressBar';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';

interface GapData {
  id: string;
  year: number;
  status: string;
  operationStatus: string | null;
  certType: string | null;
  operationDetail: string | null;
  relatedDocs: string | null;
  evidenceRecords: string | null;
  evidence: string | null;
  assessment: string | null;
  remediation: string | null;
  relatedEvidence: string | null;
  interviewee: string | null;
  score: number;
  managerName: string | null;
  reviewDate: string | null;
  createdAt: string;
  updatedAt: string;
}

interface CompareGap {
  year: number;
  status: string;
  operationStatus: string | null;
  score: number;
}

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  description: string | null;
  requirement: string | null;
  order: number;
  gap: GapData | null;
  compareGap: CompareGap | null;
}

interface Summary {
  year: number;
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  complianceRate: number;
  years: number[];
}

export default function GapAnalysis() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('summary');
  const [activeDomain, setActiveDomain] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ status: 'Y', evidence: '', assessment: '', remediation: '', operationStatus: '', certType: '', operationDetail: '', relatedDocs: '', evidenceRecords: '', managerName: '' });
  const [saving, setSaving] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [year, setYear] = useState(new Date().getFullYear());
  const [compareYear, setCompareYear] = useState<number | null>(null);
  const [availableYears, setAvailableYears] = useState<number[]>([year]);
  const [creatingManual, setCreatingManual] = useState(false);
  const [creatingYear, setCreatingYear] = useState(false);

  const handleCreateManualFromGap = async () => {
    setCreatingManual(true);
    try {
      const nonCompliantItems = items.filter(i => i.gap?.status === 'N' || i.gap?.status === 'P');
      const sections = [
        { sectionTitle: 'Gap 분석 개요', content: `${year}년 ISMS-P Gap 분석 결과\n전체: ${summary?.total || 0}항목\n준수율: ${summary?.complianceRate || 0}%` },
        { sectionTitle: '미이행 항목', content: nonCompliantItems.length > 0 ? nonCompliantItems.map(i => `[${i.code}] ${i.title} - 상태: ${i.gap?.status === 'N' ? '미이행' : '부분이행'}`).join('\n') : '없음' },
        { sectionTitle: '개선 계획', content: nonCompliantItems.map(i => i.gap?.remediation || `${i.title}: 개선 필요`).join('\n\n') },
        { sectionTitle: '이행 현황', content: `이행: ${summary?.compliant || 0}항목\n부분이행: ${summary?.partial || 0}항목\n미이행: ${summary?.nonCompliant || 0}항목` },
      ];
      await fetch('/api/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${year}년 ISMS-P Gap 분석 운영명세서`,
          content: JSON.stringify(sections),
          version: '1.0',
          status: 'draft',
          domain: 'Gap 분석',
        }),
      });
      window.location.href = '/manual';
    } catch { /* ignore */ }
    setCreatingManual(false);
  };

  const handleCreateYear = async () => {
    const nextYear = new Date().getFullYear() + 1;
    const targetYear = window.prompt(`추가할 연도를 입력하세요 (최대: ${nextYear}년)`, String(nextYear));
    if (!targetYear) return;

    const yearNum = parseInt(targetYear);
    if (isNaN(yearNum) || yearNum < 2020 || yearNum > nextYear) {
      alert(`${2020} ~ ${nextYear} 사이의 연도를 입력해주세요.`);
      return;
    }

    setCreatingYear(true);
    try {
      const res = await fetch('/api/gap/create-year', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year: yearNum }),
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        setYear(yearNum);
        loadData();
      } else {
        alert(data.message || '연도 생성에 실패했습니다.');
      }
    } catch {
      alert('연도 생성 중 오류가 발생했습니다.');
    }
    setCreatingYear(false);
  };

  useEffect(() => { loadData(); }, [year, compareYear]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ year: String(year) });
      if (compareYear) params.set('compareYear', String(compareYear));

      const [itemsRes, summaryRes] = await Promise.all([
        fetch(`/api/gap?${params}`),
        fetch(`/api/gap/summary?${params}`),
      ]);
      if (itemsRes.ok) {
        const data = await itemsRes.json();
        setItems(data.items);
      }
      if (summaryRes.ok) {
        const data = await summaryRes.json();
        setSummary(data);
        if (data.years?.length > 0) {
          setAvailableYears(data.years);
        }
      }
    } catch { /* silently fail */ }
    setLoading(false);
  };

  const handleEdit = (item: ComplianceItem) => {
    const g = item.gap;
    setEditingId(item.id);
    setEditForm({
      status: g?.status || 'Y',
      evidence: g?.evidence || '',
      assessment: g?.assessment || '',
      remediation: g?.remediation || '',
      operationStatus: g?.operationStatus || '',
      certType: g?.certType || '',
      operationDetail: g?.operationDetail || '',
      relatedDocs: g?.relatedDocs || '',
      evidenceRecords: g?.evidenceRecords || '',
      managerName: g?.managerName || '',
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
          year,
          status: editForm.status,
          operationStatus: editForm.operationStatus || null,
          certType: editForm.certType || null,
          operationDetail: editForm.operationDetail || null,
          relatedDocs: editForm.relatedDocs || null,
          evidenceRecords: editForm.evidenceRecords || null,
          evidence: editForm.evidence || null,
          assessment: editForm.assessment || null,
          remediation: editForm.remediation || null,
          managerName: editForm.managerName || null,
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
        <p className="text-text-secondary">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-4 border-[--border-default]">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">ISMS-P Gap 분석</h1>
          <p className="text-sm text-text-secondary mt-1">
            인증 기준 대비 격차를 분석하고 이행 상태를 관리하세요.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* 운영명세서 생성 */}
          <Button
            variant="outline"
            className="text-xs"
            isLoading={creatingManual}
            onClick={handleCreateManualFromGap}
          >
            📋 운영명세서 생성
          </Button>
          {/* 연도 선택 */}
          <div className="flex items-center gap-2">
            <label className="text-xs text-[--text-secondary] font-medium">연도</label>
            <select
              value={year}
              onChange={(e) => { setYear(parseInt(e.target.value)); setEditingId(null); }}
              className="bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg px-3 py-1.5 text-xs font-medium outline-none focus:border-[--accent-cyan]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y} className="bg-[--bg-elevated]">{y}년</option>
              ))}
              {!availableYears.includes(year) && (
                <option value={year} className="bg-[--bg-elevated]">{year}년</option>
              )}
            </select>
            <button
              onClick={handleCreateYear}
              disabled={creatingYear}
              className="px-2.5 py-1.5 text-[10px] font-bold bg-[--accent-cyan]/10 text-[--accent-cyan] border border-[--accent-cyan]/30 rounded-lg hover:bg-[--accent-cyan]/20 transition disabled:opacity-50"
            >
              {creatingYear ? '생성 중...' : '+ 연도 추가'}
            </button>
          </div>
          {/* 비교 연도 토글 */}
          {availableYears.length > 1 && (
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={compareYear !== null}
                  onChange={(e) => {
                    if (e.target.checked) {
                      const prevYears = availableYears.filter(y => y !== year);
                      setCompareYear(prevYears[0] || null);
                    } else {
                      setCompareYear(null);
                    }
                  }}
                  className="accent-[--accent-cyan]"
                />
                <span className="text-xs text-[--text-secondary]">전년비교</span>
              </label>
              {compareYear !== null && (
                <select
                  value={compareYear}
                  onChange={(e) => setCompareYear(parseInt(e.target.value))}
                  className="bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg px-2 py-1.5 text-xs outline-none focus:border-[--accent-cyan]"
                >
                  {availableYears.filter(y => y !== year).map((y) => (
                    <option key={y} value={y} className="bg-[--bg-elevated]">{y}년</option>
                  ))}
                </select>
              )}
            </div>
          )}
          <div className="flex bg-[--bg-elevated] p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'summary' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 분석 요약
            </button>
            <button
              onClick={() => setActiveTab('detail')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition ${activeTab === 'detail' ? 'bg-[--bg-surface] text-[--text-primary] shadow-sm' : 'text-[--text-secondary]'}`}
            >
              Gap 상세 결과
            </button>
          </div>
        </div>
      </div>

      {/* 요약 탭 */}
      {activeTab === 'summary' && summary && (
        <div className="space-y-6">
          {/* 종합 점수 카드 */}
          <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-center gap-6">
            <div
              className="w-24 h-24 rounded-full flex flex-col items-center justify-center shrink-0"
              style={{ border: `4px solid ${summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444'}` }}
            >
              <span className="text-3xl font-extrabold" style={{ color: summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444' }}>
                {summary.complianceRate}
              </span>
              <span className="text-[10px] text-[--text-muted] font-semibold uppercase">준수점수</span>
            </div>
            <div className="space-y-2 flex-1">
              <h3 className="text-base font-bold text-[--text-primary]">종합 컴플라이언스 이행 스코어</h3>
              <p className="text-xs text-[--text-secondary] leading-relaxed">
                미이행 상태의 통제 약점은 <strong className="text-[--accent-red] font-bold">{summary.nonCompliant}건</strong>이며,
                부분 이행 상태에서 이행 완료로 전이가 필요한 마일스톤은 <strong className="text-[--accent-yellow] font-bold">{summary.partial}건</strong>입니다.
              </p>
              <div className="flex gap-2 flex-wrap">
                <span className="text-[10px] bg-[--accent-green]/10 text-[--accent-green] font-semibold px-2 py-1 rounded border border-[--accent-green]/30">이행 완료: {summary.compliant}건</span>
                <span className="text-[10px] bg-[--accent-yellow]/10 text-[--accent-yellow] font-semibold px-2 py-1 rounded border border-[--accent-yellow]/30">부분 이행: {summary.partial}건</span>
                <span className="text-[10px] bg-[--accent-red]/10 text-[--accent-red] font-semibold px-2 py-1 rounded border border-[--accent-red]/30">미이행: {summary.nonCompliant}건</span>
                <span className="text-[10px] bg-[--bg-hover] text-[--text-secondary] font-semibold px-2 py-1 rounded border border-[--border-default]">해당없음: {summary.na}건</span>
              </div>
            </div>
          </div>

          {/* 차트 영역 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">상태 분포</h3>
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
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">도메인별 준수율</h3>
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
              <h3 className="text-sm font-medium mb-4 text-text-secondary uppercase tracking-wide">도메인별 레이더 분석</h3>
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
            <h3 className="text-sm font-bold text-text-primary mb-3">ISMS 인증기준 대비 Gap 분석 요약 표</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center">
                <thead>
                  <tr className="bg-[--bg-elevated] text-[--text-muted] font-semibold border-b border-[--border-default]">
                    <th className="p-3 text-left">도메인</th>
                    <th className="p-3">영역</th>
                    <th className="p-3">전체</th>
                    <th className="p-3 text-[--accent-green]">Y</th>
                    <th className="p-3 text-[--accent-yellow]">P</th>
                    <th className="p-3 text-[--accent-red]">N</th>
                    <th className="p-3 text-[--text-muted]">NA</th>
                    <th className="p-3 font-bold">점수</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[--border-default]">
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
                        <tr key={`${domain}-${area}`} className="hover:bg-[--bg-hover]/40">
                          <td className="p-3 text-left font-bold text-[--text-primary]">{domain}</td>
                          <td className="p-3 text-left text-[--text-secondary]">{area}</td>
                          <td className="p-3 font-medium text-[--text-primary]">{total}</td>
                          <td className="p-3 font-bold text-[--accent-green]">{y}</td>
                          <td className="p-3 font-bold text-[--accent-yellow]">{p}</td>
                          <td className="p-3 font-bold text-[--accent-red]">{n}</td>
                          <td className="p-3 text-[--text-muted]">{na}</td>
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
              <h3 className="font-medium text-text-primary">인증 준비도</h3>
              <span className="text-2xl font-bold text-brand-primary">{summary.complianceRate}%</span>
            </div>
            <ProgressBar progress={summary.complianceRate} label="충족률" />
            <div className="mt-3 text-sm text-text-secondary">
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
            <div key={domain} className="bg-[--bg-surface] border border-[--border-default] rounded-xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[--bg-elevated] font-bold text-[--text-primary] text-xs tracking-wider uppercase border-b border-[--border-default]">
                {domain}
              </div>
              {Object.entries(areas).map(([area, areaItems]) => (
                <div key={area} className="divide-y divide-[--border-default]">
                  <div className="px-5 py-2 bg-[--bg-hover] text-[10px] font-extrabold text-[--text-muted] uppercase tracking-widest">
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
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-[--bg-hover]/40 transition text-xs"
                        >
                          <div className="flex items-start gap-3">
                            <span className="font-mono font-bold text-[--text-muted] w-12 mt-0.5">{item.code}</span>
                            <div>
                              <span className="font-bold text-[--text-primary] block">{item.title}</span>
                              {item.description && (
                                <p className="text-[10px] text-[--text-muted] mt-0.5 line-clamp-1">{item.description}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                            {item.compareGap && (
                              <span className={`text-[10px] font-bold ${
                                (item.gap?.score || 0) > (item.compareGap.score || 0) ? 'text-[--accent-green]' :
                                (item.gap?.score || 0) < (item.compareGap.score || 0) ? 'text-[--accent-red]' : 'text-[--text-muted]'
                              }`}>
                                {(item.gap?.score || 0) > (item.compareGap.score || 0) ? '▲' :
                                 (item.gap?.score || 0) < (item.compareGap.score || 0) ? '▼' : '→'}
                              </span>
                            )}
                            {getStatusBadge(currentStatus)}
                            <span className="text-[--text-muted]">{isExp ? '▲' : '▼'}</span>
                          </div>
                        </div>

                        {isExp && (
                          <div className="px-5 pb-5 pt-2 bg-[--bg-hover]/40 border-t border-[--border-default] space-y-4 text-xs">
                            {isEditing ? (
                              <>
                                {/* 갭 분석 평가 */}
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-semibold text-[--text-muted]">평가:</span>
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
                                        editForm.status === opt.value ? opt.cls : 'bg-[--bg-elevated] text-[--text-secondary] border border-[--border-default]'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>

                                {/* 운영 정보 */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">운영여부</span>
                                    <select
                                      value={editForm.operationStatus}
                                      onChange={(e) => setEditForm({ ...editForm, operationStatus: e.target.value })}
                                      className="w-full bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg p-2.5 text-xs outline-none focus:border-[--accent-cyan]"
                                    >
                                      <option value="" className="bg-[--bg-elevated]">선택</option>
                                      <option value="운영중" className="bg-[--bg-elevated]">운영중</option>
                                      <option value="중단" className="bg-[--bg-elevated]">중단</option>
                                      <option value="계획없음" className="bg-[--bg-elevated]">계획없음</option>
                                      <option value="해당없음" className="bg-[--bg-elevated]">해당없음</option>
                                    </select>
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">인증구분</span>
                                    <input
                                      type="text"
                                      value={editForm.certType}
                                      onChange={(e) => setEditForm({ ...editForm, certType: e.target.value })}
                                      className="w-full bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg p-2.5 text-xs outline-none focus:border-[--accent-cyan]"
                                      placeholder="ISMS-P,ISO27001,GDPR (쉼표 구분)"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <span className="block text-[10px] font-bold text-[--text-muted] mb-1">운영현황</span>
                                  <textarea
                                    value={editForm.operationDetail}
                                    onChange={(e) => setEditForm({ ...editForm, operationDetail: e.target.value })}
                                    className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] outline-none focus:border-[--accent-cyan]"
                                    rows={2}
                                    placeholder="운영 현황을 상세히 기재하세요."
                                  />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">관련문서</span>
                                    <textarea
                                      value={editForm.relatedDocs}
                                      onChange={(e) => setEditForm({ ...editForm, relatedDocs: e.target.value })}
                                      className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] outline-none focus:border-[--accent-cyan] font-mono text-[10px]"
                                      rows={3}
                                      placeholder='[{"name":"정보보호 정책서", "url":"/docs/policy.pdf"}]'
                                    />
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">기록/증적자료</span>
                                    <textarea
                                      value={editForm.evidenceRecords}
                                      onChange={(e) => setEditForm({ ...editForm, evidenceRecords: e.target.value })}
                                      className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] outline-none focus:border-[--accent-cyan] font-mono text-[10px]"
                                      rows={3}
                                      placeholder='[{"name":"회의록", "desc":"2024년 정보보호위원회", "date":"2024-03-15"}]'
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">담당자</span>
                                    <input
                                      type="text"
                                      value={editForm.managerName}
                                      onChange={(e) => setEditForm({ ...editForm, managerName: e.target.value })}
                                      className="w-full bg-[--bg-elevated] text-[--text-primary] border border-[--border-default] rounded-lg p-2.5 text-xs outline-none focus:border-[--accent-cyan]"
                                      placeholder="담당자 이름"
                                    />
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">현황 및 문제점</span>
                                    <textarea
                                      value={editForm.evidence}
                                      onChange={(e) => setEditForm({ ...editForm, evidence: e.target.value })}
                                      className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] outline-none focus:border-[--accent-cyan]"
                                      rows={2}
                                      placeholder="현황 및 문제점을 기재하세요."
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">개선방안</span>
                                    <textarea
                                      value={editForm.remediation}
                                      onChange={(e) => setEditForm({ ...editForm, remediation: e.target.value })}
                                      className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] outline-none focus:border-[--accent-cyan]"
                                      rows={2}
                                      placeholder="개선 방안을 기재하세요."
                                    />
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-bold text-[--text-muted] mb-1">평가</span>
                                    <textarea
                                      value={editForm.assessment}
                                      onChange={(e) => setEditForm({ ...editForm, assessment: e.target.value })}
                                      className="w-full p-2.5 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] outline-none focus:border-[--accent-cyan]"
                                      rows={2}
                                      placeholder="종합 평가를 기재하세요."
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
                                  <div className="p-3 bg-[--bg-elevated] border border-[--border-default] rounded-lg text-[--text-secondary] leading-relaxed">
                                    {item.description}
                                  </div>
                                )}

                                {/* 운영 정보 표시 */}
                                {item.gap && (
                                  <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {item.gap.operationStatus && (
                                        <div>
                                          <span className="block text-[10px] font-bold text-[--text-muted] mb-1">운영여부</span>
                                          <div className="p-2 bg-[--bg-elevated] border border-[--border-default] rounded text-[--text-secondary]">{item.gap.operationStatus}</div>
                                        </div>
                                      )}
                                      {item.gap.certType && (
                                        <div>
                                          <span className="block text-[10px] font-bold text-[--text-muted] mb-1">인증구분</span>
                                          <div className="p-2 bg-[--bg-elevated] border border-[--border-default] rounded text-[--text-secondary]">{item.gap.certType}</div>
                                        </div>
                                      )}
                                    </div>
                                    {item.gap.operationDetail && (
                                      <div>
                                        <span className="block text-[10px] font-bold text-[--text-muted] mb-1">운영현황</span>
                                        <div className="p-2 bg-[--bg-elevated] border border-[--border-default] rounded text-[--text-secondary]">{item.gap.operationDetail}</div>
                                      </div>
                                    )}
                                    {item.gap.managerName && (
                                      <div>
                                        <span className="block text-[10px] font-bold text-[--text-muted] mb-1">담당자</span>
                                        <div className="p-2 bg-[--bg-elevated] border border-[--border-default] rounded text-[--text-secondary]">{item.gap.managerName}</div>
                                      </div>
                                    )}
                                  </>
                                )}

                                {item.compareGap && (
                                  <div className="p-3 bg-[--accent-cyan]/5 border border-[--accent-cyan]/20 rounded-lg">
                                    <span className="block text-[10px] font-bold text-[--accent-cyan] mb-1">📊 전년({item.compareGap.year}년) 대비</span>
                                    <div className="text-xs text-[--text-secondary]">
                                      평가: {item.compareGap.status || '미평가'}
                                      {item.compareGap.operationStatus && ` · 운영: ${item.compareGap.operationStatus}`}
                                      {item.gap && (
                                        <span className="ml-2">
                                          점수: {item.compareGap.score}점 → {item.gap.score}점
                                          <span className={item.gap.score > item.compareGap.score ? ' text-[--accent-green]' : item.gap.score < item.compareGap.score ? ' text-[--accent-red]' : ' text-[--text-muted]'}>
                                            ({item.gap.score > item.compareGap.score ? '▲' : item.gap.score < item.compareGap.score ? '▼' : '→'}{Math.abs(item.gap.score - item.compareGap.score)})
                                          </span>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}

                                {item.gap && (
                                  <>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      {item.gap.evidence && (
                                        <div>
                                          <span className="block text-[10px] font-bold text-[--text-muted] mb-1">현황 및 문제점</span>
                                          <div className="p-2 bg-[--bg-elevated] border border-[--border-default] rounded text-[--text-secondary]">{item.gap.evidence}</div>
                                        </div>
                                      )}
                                      {item.gap.remediation && (
                                        <div>
                                          <span className="block text-[10px] font-bold text-[--text-muted] mb-1">개선방안</span>
                                          <div className="p-2 bg-[--bg-elevated] border border-[--border-default] rounded text-[--text-secondary]">{item.gap.remediation}</div>
                                        </div>
                                      )}
                                    </div>
                                    {item.gap.relatedDocs && (() => {
                                      try {
                                        const docs = JSON.parse(item.gap.relatedDocs);
                                        return Array.isArray(docs) && docs.length > 0 ? (
                                          <div>
                                            <span className="block text-[10px] font-bold text-[--text-muted] mb-1">관련문서</span>
                                            <div className="space-y-1">
                                              {docs.map((d: {name?: string; url?: string}, i: number) => (
                                                <div key={i} className="p-1.5 bg-[--bg-elevated] border border-[--border-default] rounded text-xs text-[--text-secondary]">
                                                  {d.name || '문서'} {d.url ? <span className="text-[--accent-cyan]">{d.url}</span> : ''}
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        ) : null;
                                      } catch { return null; }
                                    })()}
                                    {item.gap.evidenceRecords && (() => {
                                      try {
                                        const records = JSON.parse(item.gap.evidenceRecords);
                                        return Array.isArray(records) && records.length > 0 ? (
                                          <div>
                                            <span className="block text-[10px] font-bold text-[--text-muted] mb-1">기록/증적자료</span>
                                            <div className="space-y-1">
                                              {records.map((r: {name?: string; desc?: string; date?: string}, i: number) => (
                                                <div key={i} className="p-1.5 bg-[--bg-elevated] border border-[--border-default] rounded text-xs text-[--text-secondary]">
                                                  {r.name}{r.desc ? `: ${r.desc}` : ''}{r.date ? ` (${r.date})` : ''}
                                                </div>
                                              ))}
                                            </div>
                                          </div>
                                        ) : null;
                                      } catch { return null; }
                                    })()}
                                  </>
                                )}
                                <div className="flex justify-end">
                                  <Button variant="outline" className="text-xs py-1 h-auto" onClick={() => handleEdit(item)}>운영 현황 입력</Button>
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
