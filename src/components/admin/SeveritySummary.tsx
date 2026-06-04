'use client';

export interface SeveritySummaryProps {
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  isLoading?: boolean;
}

export function SeveritySummary({ total, critical, high, medium, low, isLoading }: SeveritySummaryProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-5 gap-3 animate-pulse">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 bg-slate-800 border border-slate-700 rounded-xl" />
        ))}
      </div>
    );
  }

  const items = [
    { label: '전체', value: total, color: 'text-white', bg: 'bg-slate-800 border-slate-700' },
    { label: '치명', value: critical, color: 'text-red-400', bg: 'bg-red-900/20 border-red-700/30' },
    { label: '높음', value: high, color: 'text-orange-400', bg: 'bg-orange-900/20 border-orange-700/30' },
    { label: '보통', value: medium, color: 'text-yellow-400', bg: 'bg-yellow-900/20 border-yellow-700/30' },
    { label: '낮음', value: low, color: 'text-green-400', bg: 'bg-green-900/20 border-green-700/30' },
  ];

  return (
    <div className="grid grid-cols-5 gap-3">
      {items.map((item) => (
        <div key={item.label} className={`text-center p-3 rounded-xl border ${item.bg}`}>
          <p className={`text-2xl font-bold ${item.color}`}>{item.value}</p>
          <p className="text-[10px] text-slate-400">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
