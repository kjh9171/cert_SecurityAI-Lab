'use client';

import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

interface SummaryData {
  totals: {
    scans: number;
    assets: number;
    avgScore: number | null;
    latestScore: number | null;
    latestScanAt: string | null;
  };
  severity: { critical: number; high: number; medium: number; low: number };
  trend: Array<{ month: string; scans: number; avgScore: number }>;
  worstAssets: Array<{
    assetId: string;
    name: string;
    score: number;
    critical: number;
    high: number;
    scannedAt: string;
  }>;
}

const scoreTone = (score: number | null) => {
  if (score == null) return 'text-muted';
  if (score >= 80) return 'text-emerald-600/90';
  if (score >= 60) return 'text-amber-600/90';
  return 'text-secondary';
};

export function ScanSummary() {
  const [data, setData] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/scan/summary');
        if (res.ok) {
          const json = await res.json();
          if (!cancelled) setData(json);
        }
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="border border-default bg-white p-6">
        <div className="mb-4 h-3 w-32 skeleton" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-16 skeleton" />
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.totals.scans === 0) return null;

  const severityRows = [
    { label: '위험', value: data.severity.critical, className: 'text-secondary' },
    { label: '높음', value: data.severity.high, className: 'text-amber-600/90' },
    { label: '보통', value: data.severity.medium, className: 'text-secondary' },
    { label: '낮음', value: data.severity.low, className: 'text-emerald-600/90' },
  ];

  const statCards = [
    { label: '평균 점수', value: data.totals.avgScore, tone: scoreTone(data.totals.avgScore) },
    { label: '최근 점수', value: data.totals.latestScore, tone: scoreTone(data.totals.latestScore) },
    { label: '총 진단', value: data.totals.scans, tone: 'text-secondary' },
    { label: '등록 자산', value: data.totals.assets, tone: 'text-secondary' },
  ];

  return (
    <section className="space-y-5 border border-default bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-default pb-3">
        <h2 className="font-mono text-[12px] uppercase tracking-[0.12em] text-secondary">전체 진단 요약</h2>
        {data.totals.latestScanAt && (
          <span className="font-mono text-[12px] text-muted">
            최근 진단:{' '}
            {new Date(data.totals.latestScanAt).toLocaleDateString('ko-KR')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {statCards.map(card => (
          <div
            key={card.label}
            className="border border-default p-3 text-center"
          >
            <p className={`text-[1.1rem] font-medium leading-none ${card.tone}`}>{card.value ?? '-'}</p>
            <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.06em] text-muted">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {severityRows.map(row => (
          <div
            key={row.label}
            className="flex items-center justify-between border border-default p-3"
          >
            <span className="font-mono text-[12px] uppercase tracking-[0.06em] text-muted">{row.label}</span>
            <span className={`text-[13px] font-medium ${row.className}`}>{row.value}</span>
          </div>
        ))}
      </div>

      <div>
        <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.1em] text-muted">월별 평균 점수 추이 (최근 6개월)</p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.trend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-hover)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={{ stroke: 'var(--border-default)' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'var(--bg-surface)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 2,
                  fontSize: 11,
                  color: 'var(--text-primary)',
                }}
                formatter={(value: unknown) => [`${String(value)}점`, '평균 점수']}
              />
              <Bar dataKey="avgScore" fill="var(--accent-cyan)" radius={0} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {data.worstAssets.length > 0 && (
        <div>
          <p className="mb-2 font-mono text-[12px] uppercase tracking-[0.1em] text-muted">점검이 시급한 자산</p>
          <div className="space-y-2">
            {data.worstAssets.map(asset => (
              <div
                key={asset.assetId}
                className="flex items-center justify-between gap-3 border border-default px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`w-9 font-mono text-[12px] ${scoreTone(asset.score)}`}>
                    {asset.score}
                  </span>
                  <span className="truncate text-[12px] text-secondary">{asset.name}</span>
                </div>
                <div className="flex shrink-0 items-center gap-2 font-mono text-[12px] uppercase tracking-[0.06em]">
                  {asset.critical > 0 && (
                    <span className="text-secondary">위험 {asset.critical}</span>
                  )}
                  {asset.high > 0 && (
                    <span className="text-amber-600/90">높음 {asset.high}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
