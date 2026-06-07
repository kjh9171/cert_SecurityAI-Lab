'use client';

import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend, ComposedChart, Line } from 'recharts';
import { Award, Target } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { ComplianceItem, GapSummary } from './types';

interface SummaryTabProps {
  summary: GapSummary;
  items: ComplianceItem[];
  year: number;
}

export function SummaryTab({ summary, items, year }: SummaryTabProps) {
  if (!summary) return null;

  const domainScores = useMemo(() => {
    const domainMap: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      if (!domainMap[item.domain]) domainMap[item.domain] = [];
      domainMap[item.domain].push(item);
    });
    return Object.entries(domainMap).map(([domain, domainItems]) => {
      const y = domainItems.filter(i => i.gap?.status === 'Y').length;
      const p = domainItems.filter(i => i.gap?.status === 'P').length;
      const n = domainItems.filter(i => i.gap?.status === 'N').length;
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

  const areaScores = useMemo(() => {
    const areaMap: Record<string, ComplianceItem[]> = {};
    items.forEach(item => {
      const key = `${item.domain} > ${item.area}`;
      if (!areaMap[key]) areaMap[key] = [];
      areaMap[key].push(item);
    });
    return Object.entries(areaMap).map(([areaKey, areaItems]) => {
      const y = areaItems.filter(i => i.gap?.status === 'Y').length;
      const p = areaItems.filter(i => i.gap?.status === 'P').length;
      const n = areaItems.filter(i => i.gap?.status === 'N').length;
      const na = areaItems.filter(i => i.gap?.status === 'NA').length;
      const total = areaItems.length;
      const valid = total - na > 0 ? total - na : total;
      const score = valid > 0 ? Math.round(((y * 1.0 + p * 0.5) / valid) * 100) : 0;
      return {
        area: areaKey.length > 20 ? areaKey.substring(0, 18) + '...' : areaKey,
        fullArea: areaKey,
        total,
        y,
        p,
        n,
        na,
        score,
      };
    }).sort((a, b) => a.score - b.score);
  }, [items]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Compliance Score Card */}
      <Card className="flex flex-col md:flex-row items-center gap-6">
        <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" fill="transparent" stroke="var(--bg-elevated)" strokeWidth="10" />
            <circle
              cx="50" cy="50" r="40" fill="transparent"
              stroke={summary.complianceRate >= 80 ? '#10B981' : summary.complianceRate >= 60 ? '#F59E0B' : '#EF4444'}
              strokeWidth="10"
              strokeDasharray={`${2 * Math.PI * 40}`}
              strokeDashoffset={`${2 * Math.PI * 40 * (1 - summary.complianceRate / 100)}`}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
          </svg>
          <div className="absolute text-center">
            <span className="text-3xl font-extrabold text-[--text-primary]">{summary.complianceRate}</span>
            <span className="text-lg text-[--text-secondary] font-bold">%</span>
            <p className="text-[10px] text-[--accent-green] font-semibold uppercase">준수율 스코어</p>
          </div>
        </div>

        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-[--accent-cyan]" />
            <h3 className="font-bold text-[--text-primary] text-lg">종합 컴플라이언스 이행 스코어</h3>
          </div>
          <p className="text-xs text-[--text-secondary] leading-relaxed">
            미이행 상태의 통제 약점은 <strong className="text-[--accent-red]">{summary.nonCompliant}건</strong>이며,
            부분 이행 상태에서 이행 완료로 전이가 필요한 마일스톤은 <strong className="text-[--accent-yellow]">{summary.partial}건</strong>입니다.
          </p>
          <div className="flex gap-2 flex-wrap">
            <span className="text-[10px] bg-[--accent-green]/10 text-[--accent-green] font-semibold px-2 py-1 rounded border border-[--accent-green]/30">이행 완료: {summary.compliant}건</span>
            <span className="text-[10px] bg-[--accent-yellow]/10 text-[--accent-yellow] font-semibold px-2 py-1 rounded border border-[--accent-yellow]/30">부분 이행: {summary.partial}건</span>
            <span className="text-[10px] bg-[--accent-red]/10 text-[--accent-red] font-semibold px-2 py-1 rounded border border-[--accent-red]/30">미이행: {summary.nonCompliant}건</span>
            <span className="text-[10px] bg-[--bg-elevated] text-[--text-secondary] font-semibold px-2 py-1 rounded border border-[--border-default]">해당없음: {summary.na}건</span>
          </div>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-sm font-medium mb-4 text-[--text-secondary] uppercase tracking-wider">상태 분포</h3>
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
          <h3 className="text-sm font-medium mb-4 text-[--text-secondary] uppercase tracking-wider">도메인별 준수율 달성도</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={domainScores}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="domain" fontSize={10} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="score" fill="var(--accent-cyan)" radius={[4, 4, 0, 0]} />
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

      {/* 통제항목별 준수달성도 */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Target className="w-4 h-4 text-[--accent-cyan]" />
          <h3 className="text-sm font-medium text-[--text-secondary] uppercase tracking-wider">통제항목별 준수달성도 (영역)</h3>
        </div>
        <ResponsiveContainer width="100%" height={Math.max(300, areaScores.length * 32)}>
          <ComposedChart layout="vertical" data={areaScores} margin={{ left: 20, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis type="number" domain={[0, 100]} fontSize={10} />
            <YAxis dataKey="area" type="category" width={160} fontSize={9} tick={{ fill: 'var(--text-secondary)' }} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-[--bg-surface] border border-[--border-default] rounded-lg p-3 text-xs shadow-xl">
                    <p className="font-bold text-[--text-primary] mb-1">{d.fullArea}</p>
                    <p className="text-[--text-secondary]">총 {d.total}개 항목</p>
                    <p className="text-[--accent-green]">이행(Y): {d.y}건</p>
                    <p className="text-[--accent-yellow]">부분이행(P): {d.p}건</p>
                    <p className="text-[--accent-red]">미이행(N): {d.n}건</p>
                    <p className="text-[--text-muted]">해당없음(NA): {d.na}건</p>
                    <p className="font-bold mt-1" style={{ color: d.score >= 80 ? '#10B981' : d.score >= 60 ? '#F59E0B' : '#EF4444' }}>
                      점수: {d.score}점
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="score" radius={[0, 4, 4, 0]}>
              {areaScores.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.score >= 80 ? '#10B981' : entry.score >= 60 ? '#F59E0B' : '#EF4444'}
                />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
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
