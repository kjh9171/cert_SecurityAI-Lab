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
      <div className="grid animate-pulse grid-cols-5 gap-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 border border-white/[0.08] bg-[#111114]" />
        ))}
      </div>
    );
  }

  const items = [
    { label: '전체', value: total, color: 'text-[#ededef]' },
    { label: '치명', value: critical, color: 'text-[#f87171]' },
    { label: '높음', value: high, color: 'text-amber-400' },
    { label: '보통', value: medium, color: 'text-white/60' },
    { label: '낮음', value: low, color: 'text-white/35' },
  ];

  return (
    <div className="grid grid-cols-5 gap-3">
      {items.map((item) => (
        <div key={item.label} className="border border-white/[0.08] bg-[#111114] p-3 text-center">
          <p className={`font-mono text-2xl font-medium tracking-[-0.02em] ${item.color}`}>{item.value}</p>
          <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.12em] text-white/30">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
