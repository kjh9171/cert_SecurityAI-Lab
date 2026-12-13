'use client';

import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar, CartesianGrid, XAxis, YAxis, Legend, Tooltip, ResponsiveContainer } from 'recharts';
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

const YEAR_COLORS = ['var(--accent-cyan)', 'var(--accent-blue)', 'var(--accent-yellow)', 'var(--accent-red)', 'var(--accent-purple)', 'var(--accent-cyan)'];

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
    { name: '이행(Y)', value: summary.compliant, color: 'var(--accent-cyan)' },
    { name: '부분이행(P)', value: summary.partial, color: 'var(--accent-yellow)' },
    { name: '미이행(N)', value: summary.nonCompliant, color: 'var(--accent-red)' },
    { name: '해당없음(NA)', value: summary.na, color: 'var(--text-muted)' },
    { name: '미평가', value: summary.notAssessed, color: 'var(--text-secondary)' },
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
    <div className="animate-fade-in space-y-6 break-keep">
      {/* Compliance Score Card */}
      <Card className="flex flex-col items-center gap-6 md:flex-row">
        <div className="shrink-0">
          <RingChart complianceRate={summary.complianceRate} size={140} strokeWidth={14} />
        </div>

        <div className="flex-1 space-y-3">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-secondary" />
            <h3 className="text-[15px] font-semibold tracking-tight text-primary">종합 컴플라이언스 이행 스코어</h3>
          </div>
          <p className="text-[12px] leading-relaxed text-secondary">
            미이행 상태의 통제 약점은 <strong className="font-semibold text-red-600">{summary.nonCompliant}건</strong>이며,
            부분 이행 상태에서 이행 완료로 전이가 필요한 마일스톤은 <strong className="font-semibold text-amber-600">{summary.partial}건</strong>입니다.
            {summary.notAssessed > 0 && (
              <> 미평가 상태의 항목은 <strong className="font-semibold text-secondary">{summary.notAssessed}건</strong>입니다.</>
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 border border-emerald-500/30 px-2 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-emerald-600">
              <CheckCircle className="h-3 w-3" /> 이행 완료: {summary.compliant}건
            </span>
            <span className="inline-flex items-center gap-1 border border-amber-500/30 px-2 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-amber-600">
              <AlertTriangle className="h-3 w-3" /> 부분 이행: {summary.partial}건
            </span>
            <span className="inline-flex items-center gap-1 border border-red-500/30 px-2 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-red-600">
              <XCircle className="h-3 w-3" /> 미이행: {summary.nonCompliant}건
            </span>
            <span className="inline-flex items-center gap-1 border border-hover px-2 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-secondary">
              <Slash className="h-3 w-3" /> 해당없음: {summary.na}건
            </span>
            {summary.notAssessed > 0 && (
              <span className="inline-flex items-center gap-1 border border-hover px-2 py-1 font-mono text-[12px] uppercase tracking-[0.08em] text-secondary">
                미평가: {summary.notAssessed}건
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <div className="mb-4 flex items-center gap-2">
            <CheckCircle className="h-4 w-4 text-secondary" />
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-safe">상태 분포</h3>
          </div>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="shrink-0">
              <CompliancePieChart data={pieData} size={180} />
            </div>
            <div className="flex-1 space-y-2">
              {pieData.map(d => (
                <div key={d.name} className="flex items-center gap-2 text-[12px]">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
                  <span className="flex-1 text-secondary">{d.name}</span>
                  <span className="tabular-nums text-primary">{d.value}건</span>
                  <span className="tabular-nums text-muted">
                    ({summary.total > 0 ? Math.round((d.value / summary.total) * 100) : 0}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card>
          <div className="mb-4 flex items-center gap-2">
            <Award className="h-4 w-4 text-secondary" />
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-safe">도메인별 준수율 달성도</h3>
          </div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={domainScores}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-hover)" />
              <XAxis dataKey="domain" fontSize={12} tick={{ fill: 'var(--text-muted)' }} axisLine={{ stroke: 'var(--border-default)' }} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-muted)' }} fontSize={12} axisLine={{ stroke: 'var(--border-default)' }} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: '2px',
                  color: 'var(--text-primary)',
                  fontSize: '11px',
                }}
              />
              <Bar
                dataKey="score"
                fill="rgba(3,199,90,0.75)"
                radius={[0, 0, 0, 0]}
                maxBarSize={60}
                label={{ position: 'top', fontSize: 10, fill: 'var(--text-muted)' }}
              />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Radar Chart */}
      {domainScores.length > 2 && (
        <Card>
          <h3 className="mb-4 font-mono text-[12px] uppercase tracking-[0.14em] text-safe">도메인별 레이더 분석</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={domainScores}>
              <PolarGrid stroke="var(--border-default)" />
              <PolarAngleAxis dataKey="domain" fontSize={12} tick={{ fill: 'var(--text-muted)' }} />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fill: 'var(--text-muted)' }} axisLine={false} />
              <Radar name="준수율" dataKey="score" stroke="var(--accent-cyan)" fill="var(--accent-cyan)" fillOpacity={0.15} />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--text-muted)' }} />
            </RadarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* 통제항목별 준수달성도 - 방사형 차트 (연도별 비교) */}
      <Card>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-secondary" />
            <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-safe">통제항목별 준수달성도 (영역별 연도 비교)</h3>
          </div>
          {loadingYears && <span className="animate-pulse font-mono text-[12px] uppercase tracking-[0.1em] text-muted">연도 데이터 로딩...</span>}
        </div>
        {radarData.length > 0 ? (
          <ResponsiveContainer width="100%" height={Math.max(450, radarData.length * 30)}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
              <PolarGrid stroke="var(--border-default)" />
              <PolarAngleAxis dataKey="area" fontSize={12} tick={{ fill: 'var(--text-muted)' }} />
              <PolarRadiusAxis domain={[0, 100]} fontSize={12} tickCount={5} tick={{ fill: 'var(--text-muted)' }} axisLine={false} />
              {radarKeys.map((key, i) => (
                <Radar
                  key={key}
                  name={`${key}년`}
                  dataKey={key}
                  stroke={YEAR_COLORS[i % YEAR_COLORS.length]}
                  fill={YEAR_COLORS[i % YEAR_COLORS.length]}
                  fillOpacity={0.12}
                  strokeWidth={1.5}
                  strokeOpacity={0.9}
                />
              ))}
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="border border-default bg-white p-3 text-[12px]">
                      <p className="mb-1 font-semibold text-primary">{payload[0]?.payload?.area}</p>
                      {payload.map((p, i) => (
                        <p key={i} style={{ color: p.color }}>{p.name}: {p.value}점</p>
                      ))}
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'var(--text-muted)' }} />
            </RadarChart>
          </ResponsiveContainer>
        ) : (
          <p className="py-8 text-center text-[12px] text-muted">표시할 데이터가 없습니다.</p>
        )}
      </Card>

      {/* Summary Table */}
      <Card>
        <h3 className="mb-4 text-[15px] font-semibold tracking-tight text-primary">ISMS 인증기준 대비 Gap 분석 요약 표</h3>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-default">
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">통제 도메인</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">영역</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">총 항목 수</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-emerald-600/70">Y (이행)</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-amber-600/70">P (부분결여)</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-red-600/70">N (미이행)</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">NA (해당없음)</th>
                <th className="p-3 font-mono text-[12px] font-normal uppercase tracking-[0.1em] text-safe">종합 점수</th>
              </tr>
            </thead>
            <tbody className="divide-y border-default">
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
                    <tr key={`${domain}-${area}`} className="transition-colors hover:bg-base">
                      <td className="p-3 font-semibold text-primary">{domain}</td>
                      <td className="p-3 text-secondary">{area}</td>
                      <td className="p-3 font-semibold tabular-nums text-primary">{total}</td>
                      <td className="p-3 font-semibold tabular-nums text-emerald-600">{y}</td>
                      <td className="p-3 font-semibold tabular-nums text-amber-600">{p}</td>
                      <td className="p-3 font-semibold tabular-nums text-red-600">{n}</td>
                      <td className="p-3 tabular-nums text-muted">{na}</td>
                      <td className="p-3">
                        <span
                          className="border px-2 py-0.5 font-mono text-[12px] tabular-nums"
                          style={{
                            color: score >= 80 ? 'var(--accent-cyan)' : score >= 60 ? 'var(--accent-yellow)' : 'var(--accent-red)',
                            borderColor: score >= 80 ? 'rgba(16,185,129,0.3)' : score >= 60 ? 'rgba(245,158,11,0.3)' : 'rgba(239,68,68,0.3)',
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
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="font-mono text-[12px] uppercase tracking-[0.14em] text-safe">인증 준비도</h3>
          <span className="text-xl font-semibold tabular-nums text-primary">{summary.complianceRate}%</span>
        </div>
        <ProgressBar progress={summary.complianceRate} label="충족률" variant="success" />
        <div className="mt-3 text-[12px] text-safe">
          미평가 항목: {summary.notAssessed}개
        </div>
      </Card>
    </div>
  );
}
