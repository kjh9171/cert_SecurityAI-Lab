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
  if (score == null) return 'text-slate-400';
  if (score >= 80) return 'text-green-400';
  if (score >= 60) return 'text-amber-400';
  return 'text-red-400';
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
      <div className="bg-bg-elevated border border-slate-700/50 rounded-xl p-6 animate-pulse">
        <div className="h-4 w-32 bg-slate-800 rounded mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-16 bg-slate-800/60 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!data || data.totals.scans === 0) return null;

  const severityRows = [
    { label: '위험', value: data.severity.critical, className: 'text-red-400' },
    { label: '높음', value: data.severity.high, className: 'text-orange-400' },
    { label: '보통', value: data.severity.medium, className: 'text-blue-400' },
    { label: '낮음', value: data.severity.low, className: 'text-slate-300' },
  ];

  const statCards = [
    { label: '평균 점수', value: data.totals.avgScore, tone: scoreTone(data.totals.avgScore) },
    { label: '최근 점수', value: data.totals.latestScore, tone: scoreTone(data.totals.latestScore) },
    { label: '총 진단', value: data.totals.scans, tone: 'text-cyan-400' },
    { label: '등록 자산', value: data.totals.assets, tone: 'text-text-primary' },
  ];

  return (
    <section className="bg-bg-elevated border border-slate-700/50 rounded-xl p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text-primary">전체 진단 요약</h2>
        {data.totals.latestScanAt && (
          <span className="text-[10px] text-text-secondary">
            최근 진단:{' '}
            {new Date(data.totals.latestScanAt).toLocaleDateString('ko-KR')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {statCards.map(card => (
          <div
            key={card.label}
            className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center"
          >
            <p className={`text-xl font-bold ${card.tone}`}>{card.value ?? '-'}</p>
            <p className="text-[10px] text-text-secondary mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {severityRows.map(row => (
          <div
            key={row.label}
            className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 flex items-center justify-between"
          >
            <span className="text-xs text-text-secondary">{row.label}</span>
            <span className={`text-lg font-bold ${row.className}`}>{row.value}</span>
          </div>
        ))}
      </div>

      <div>
        <p className="text-xs font-semibold text-text-secondary mb-2">월별 평균 점수 추이 (최근 6개월)</p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.trend} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={{ stroke: '#334155' }}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: 8,
                  fontSize: 12,
                  color: '#e2e8f0',
                }}
                formatter={(value: unknown) => [`${String(value)}점`, '평균 점수']}
              />
              <Bar dataKey="avgScore" fill="#06B6D4" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {data.worstAssets.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-text-secondary mb-2">점검이 시급한 자산</p>
          <div className="space-y-2">
            {data.worstAssets.map(asset => (
              <div
                key={asset.assetId}
                className="flex items-center justify-between bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`text-sm font-bold w-9 ${scoreTone(asset.score)}`}>
                    {asset.score}
                  </span>
                  <span className="text-sm text-text-primary truncate">{asset.name}</span>
                </div>
                <div className="flex items-center gap-2 text-xs shrink-0">
                  {asset.critical > 0 && (
                    <span className="text-red-400 font-bold">위험 {asset.critical}</span>
                  )}
                  {asset.high > 0 && (
                    <span className="text-orange-400 font-bold">높음 {asset.high}</span>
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
