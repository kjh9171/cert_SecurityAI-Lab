'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import { Award, Target, CheckCircle, AlertTriangle, XCircle, Slash } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { RingChart, CompliancePieChart } from './Charts';
import type { ComplianceItem, GapSummary } from './types';

interface SummaryTabProps {
  summary: GapSummary;
  items: ComplianceItem[];
  year: number;
  availableYears?: number[];
}

interface YearAreaScore {
  area: string;
  fullArea: string;
  score: number;
}

const YEAR_COLORS = ['#00D4FF', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

export function SummaryTab({ summary, items, year, availableYears = [] }: SummaryTabProps) {
  const [multiYearData, setMultiYearData] = useState<Record<number, YearAreaScore[]>>({});
  const [loadingYears, setLoadingYears] = useState(false);

  const computeAreaScores = useCallback((areaItems: ComplianceItem[]): YearAreaScore[] => {
    const areaMap: Record<string, ComplianceItem[]> = {};
    areaItems.forEach(item => {
      const key = `${item.domain} > ${item.area}`;
      if (!areaMap[key]) areaMap[key] = [];
      areaMap[key].push(item);
    });
    return Object.entries(areaMap).map(([areaKey, group]) => {
      const y = group.filter(i => i.gap?.status === 'Y').length;
      const p = group.filter(i => i.gap?.status === 'P').length;
      const na = group.filter(i => i.gap?.status === 'NA').length;
      const total = group.length;
      const valid = total - na > 0 ? total - na : total;
      const score = valid > 0 ? Math.round(((y * 1.0 + p * 0.5) / valid) * 100) : 0;
      return { area: areaKey, fullArea: areaKey, score };
    });
  }, []);

  const currentYearScores = useMemo(() => computeAreaScores(items), [items, computeAreaScores]);

  useEffect(() => {
    if (availableYears.length <= 1) return;
    const otherYears = availableYears.filter(y => y !== year);
    if (otherYears.length === 0) return;

    setLoadingYears(true);
    Promise.all(
      otherYears.map(async (y) => {
        try {
          const res = await fetch(`/api/unified-view?year=${y}`, { cache: 'no-store' });
          if (!res.ok) return [y, [] as YearAreaScore[]] as const;
          const data = await res.json();
          const detailItems: ComplianceItem[] = data.gapDetail || [];
          return [y, computeAreaScores(detailItems)] as const;
        } catch {
          return [y, [] as YearAreaScore[]] as const;
        }
      })
    ).then(results => {
      const map: Record<number, YearAreaScore[]> = {};
      results.forEach(([y, scores]) => { map[y] = scores; });
      setMultiYearData(map);
      setLoadingYears(false);
    });
  }, [availableYears, year, computeAreaScores]);

  const radarData = useMemo(() => {
    const allAreas = new Set<string>();
    currentYearScores.forEach(s => allAreas.add(s.area));
    Object.values(multiYearData).forEach(scores => scores.forEach(s => allAreas.add(s.area)));

    return Array.from(allAreas).map(area => {
      const entry: Record<string, string | number> = { area };
      entry[String(year)] = currentYearScores.find(s => s.area === area)?.score ?? 0;
      Object.entries(multiYearData).forEach(([y, scores]) => {
        entry[y] = scores.find(s => s.area === area)?.score ?? 0;
      });
      return entry;
    });
  }, [currentYearScores, multiYearData, year]);

  const radarKeys = useMemo(() => {
    return [String(year), ...Object.keys(multiYearData).filter(k => Number(k) !== year)];
  }, [year, multiYearData]);

  const domainScores = useMemo(() => {
    const domainMap: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      if (!domainMap[item.domain]) domainMap[item.domain] = [];
      domainMap[item.domain].push(item);
    });
    return Object.entries(domainMap).map(([domain, domainItems]) => {
      const y = domainItems.filter(i => i.gap?.status === 'Y').length;
      const p = domainItems.filter(i => i.gap?.status === 'P').length;
      const na = domainItems.filter(i => i.gap?.status === 'NA').length;
      const total = domainItems.length - na;
      const score = total > 0 ? Math.round(((y + p * 0.5) / total) * 100) : 0;
      return { domain: domain.substring(0, 8), score, fullMark: 100 };
    });
  }, [items]);

  const pieData = useMemo(() => [
    { name: '이행(Y)', value: summary.compliant, color: '#10B981' },
    { name: '부분이행(P)', value: summary.partial, color: '#EAB308' },
    { name: '미이행(N)', value: summary.nonCompliant, color: '#EF4444' },
    { name: '해당없음(NA)', value: summary.na, color: '#9CA3AF' },
    { name: '미평가', value: summary.notAssessed, color: '#D1D5DB' },
  ].filter(d => d.value > 0), [summary]);

  const groupedByDomain = useMemo(() => {
    const groups: Record<string, Record<string, ComplianceItem[]>> = {};
    items.forEach(item => {
      if (!groups[item.domain]) groups[item.domain] = {};
      if (!groups[item.domain][item.area]) groups[item.domain][item.area] = [];
      groups[item.domain][item.area].push(item);
    });
    return groups;
  }, [items]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Compliance Score Card */}
      <Card className="flex flex-col md:flex-row items-center gap-6">
        <div className="shrink-0">
          <RingChart complianceRate={summary.complianceRate} size={140} strokeWidth={14} />
        </div>

        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[--accent-cyan]" />
            <h3 className="font-bold text-[--text-primary] text-lg">종합 컴플라이언스 이행 스코어</h3>
          </div>
          <p className="text-xs text-[--text-secondary] leading-relaxed">
            미이행 상태의 통제 약점은 <strong className="text-[--accent-red]">{summary.nonCompliant}건</strong>이며,
            부분 이행 상태에서 이행 완료로 전이가 필요한 마일스톤은 <strong className="text-[--accent-yellow]">{summary.partial}건</strong>입니다.
            {summary.notAssessed > 0 && (
              <> 미평가 상태의 항목은 <strong className="text-[--accent-cyan]">{summary.notAssessed}건</strong>입니다.</>
            )}
          </p>
          <div className="flex gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[10px] bg-[--accent-green]/10 text-[--accent-green] font-semibold px-2 py-1 rounded border border-[--accent-green]/30">
              <CheckCircle className="w-3 h-3" /> 이행 완료: {summary.compliant}건
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] bg-[--accent-yellow]/10 text-[--accent-yellow] font-semibold px-2 py-1 rounded border border-[--accent-yellow]/30">
              <AlertTriangle className="w-3 h-3" /> 부분 이행: {summary.partial}건
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] bg-[--accent-red]/10 text-[--accent-red] font-semibold px-2 py-1 rounded border border-[--accent-red]/30">
              <XCircle className="w-3 h-3" /> 미이행: {summary.nonCompliant}건
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] bg-slate-500/10 text-slate-400 font-semibold px-2 py-1 rounded border border-slate-500/30">
              <Slash className="w-3 h-3" /> 해당없음: {summary.na}건
            </span>
            {summary.notAssessed > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] bg-cyan-500/10 text-cyan-400 font-semibold px-2 py-1 rounded border border-cyan-500/30">
                미평가: {summary.notAssessed}건
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-medium text-[--text-secondary] uppercase tracking-wider">상태 분포</h3>
          </div>
          <div className="flex items-center gap-6">
            <div className="shrink-0">
              <CompliancePieChart data={pieData} size={180} />
            </div>
            <div className="flex-1 space-y-2">
              {pieData.map(d => (
                <div key={d.name} className="flex items-center gap-2 text-xs">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
                  <span className="text-slate-400 flex-1">{d.name}</span>
                  <span className="text-white font-bold">{d.value}건</span>
                  <span className="text-slate-500">
                    ({summary.total > 0 ? Math.round((d.value / summary.total) * 100) : 0}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-4 h-4 text-cyan-400" />
            <h3 className="text-sm font-medium text-[--text-secondary] uppercase tracking-wider">도메인별 준수율 달성도</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={domainScores}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(31,41,55,0.5)" />
              <XAxis dataKey="domain" fontSize={10} tick={{ fill: 'var(--text-secondary)' }} />
              <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-secondary)' }} fontSize={10} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '8px',
                  color: 'var(--text-primary)',
                }}
              />
              <Bar
                dataKey="score"
                fill="var(--accent-cyan)"
                radius={[4, 4, 0, 0]}
                maxBarSize={60}
                label={{ position: 'top', fontSize: 10, fill: 'var(--accent-cyan)' }}
              />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Radar Chart */}
      {domainScores.length > 2 && (
        <Card>
          <h3 className="text-sm font-medium mb-4 text-[--text-secondary] uppercase tracking-wider">도메인별 레이더 분석</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={domainScores}>
              <PolarGrid />
              <PolarAngleAxis dataKey="domain" fontSize={10} />
              <PolarRadiusAxis domain={[0, 100]} />
              <Radar name="준수율" dataKey="score" stroke="var(--accent-cyan)" fill="var(--accent-cyan)" fillOpacity={0.3} />
              <Legend />
            </RadarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* 통제항목별 준수달성도 - 방사형 차트 (연도별 비교) */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[--accent-cyan]" />
              <h3 className="text-sm font-medium text-[--text-secondary] uppercase tracking-wider">통제항목별 준수달성도 (영역별 연도 비교)</h3>
            </div>
            {loadingYears && <span className="text-[10px] text-[--text-muted] animate-pulse">연도 데이터 로딩...</span>}
          </div>
          {radarData.length > 0 ? (
            <ResponsiveContainer width="100%" height={Math.max(450, radarData.length * 30)}>
              <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                <PolarGrid />
                <PolarAngleAxis dataKey="area" fontSize={9} tick={{ fill: 'var(--text-secondary)' }} />
                <PolarRadiusAxis domain={[0, 100]} fontSize={9} tickCount={5} />
                {radarKeys.map((key, i) => (
                  <Radar
                    key={key}
                    name={`${key}년`}
                    dataKey={key}
                    stroke={YEAR_COLORS[i % YEAR_COLORS.length]}
                    fill={YEAR_COLORS[i % YEAR_COLORS.length]}
                    fillOpacity={0.35}
                    strokeWidth={2}
                    strokeOpacity={0.9}
                  />
                ))}
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="bg-[--bg-surface] border border-[--border-default] rounded-lg p-3 text-xs shadow-xl">
                        <p className="font-bold text-[--text-primary] mb-1">{payload[0]?.payload?.area}</p>
                        {payload.map((p, i) => (
                          <p key={i} style={{ color: p.color }}>{p.name}: {p.value}점</p>
                        ))}
                      </div>
                    );
                  }}
                />
                <Legend />
              </RadarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-xs text-[--text-muted] text-center py-8">표시할 데이터가 없습니다.</p>
          )}
      </Card>

      {/* Summary Table */}
      <Card>
        <h3 className="font-bold text-[--text-primary] text-lg mb-4">ISMS 인증기준 대비 Gap 분석 요약 표</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[--bg-elevated] text-[--text-muted] font-bold border-b border-[--border-default]">
                <th className="p-3">통제 도메인</th>
                <th className="p-3">영역</th>
                <th className="p-3">총 항목 수</th>
                <th className="p-3 text-[--accent-green]">Y (이행)</th>
                <th className="p-3 text-[--accent-yellow]">P (부분결여)</th>
                <th className="p-3 text-[--accent-red]">N (미이행)</th>
                <th className="p-3">NA (해당없음)</th>
                <th className="p-3 font-bold">종합 점수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[--border-default]">
              {Object.entries(groupedByDomain).map(([domain, areas]) =>
                Object.entries(areas).map(([area, areaItems]) => {
                  const y = areaItems.filter(i => i.gap?.status === 'Y').length;
                  const p = areaItems.filter(i => i.gap?.status === 'P').length;
                  const n = areaItems.filter(i => i.gap?.status === 'N').length;
                  const na = areaItems.filter(i => i.gap?.status === 'NA').length;
                  const total = areaItems.length;
                  const valid = total - na > 0 ? total - na : total;
                  const score = valid > 0 ? Math.round(((y * 1.0 + p * 0.5) / valid) * 100) : 0;
                  return (
                    <tr key={`${domain}-${area}`} className="hover:bg-[--bg-hover]/40 transition">
                      <td className="p-3 font-semibold text-[--text-primary]">{domain}</td>
                      <td className="p-3 text-[--text-secondary]">{area}</td>
                      <td className="p-3 text-[--text-primary] font-bold">{total}</td>
                      <td className="p-3 text-[--accent-green] font-bold">{y}</td>
                      <td className="p-3 text-[--accent-yellow] font-bold">{p}</td>
                      <td className="p-3 text-[--accent-red] font-bold">{n}</td>
                      <td className="p-3 text-[--text-muted]">{na}</td>
                      <td className="p-3">
                        <span
                          className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{
                            color: score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444',
                            backgroundColor: score >= 80 ? 'rgba(16,185,129,0.1)' : score >= 60 ? 'rgba(245,158,11,0.1)' : 'rgba(239,68,68,0.1)',
                          }}
                        >
                          {score}점
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Compliance Readiness */}
      <Card>
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-medium text-[--text-primary]">인증 준비도</h3>
          <span className="text-2xl font-bold text-[--accent-cyan]">{summary.complianceRate}%</span>
        </div>
        <ProgressBar progress={summary.complianceRate} label="충족률" variant="success" />
        <div className="mt-3 text-xs text-[--text-secondary]">
          미평가 항목: {summary.notAssessed}개
        </div>
      </Card>
    </div>
  );
}
