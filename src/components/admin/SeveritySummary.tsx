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
          <div key={i} className="h-20 border border-[#e2e8f0] bg-white" />
        ))}
      </div>
    );
  }

  const items = [
    { label: '전체', value: total, color: 'text-[#1a1a1a]' },
    { label: '치명', value: critical, color: 'text-[#dc2626]' },
    { label: '높음', value: high, color: 'text-amber-600' },
    { label: '보통', value: medium, color: 'text-[#555555]' },
    { label: '낮음', value: low, color: 'text-[#7d7d7d]' },
  ];

  return (
    <div className="grid grid-cols-5 gap-3">
      {items.map((item) => (
        <div key={item.label} className="border border-[#e2e8f0] bg-white p-3 text-center">
          <p className={`font-mono text-2xl font-medium tracking-[-0.02em] ${item.color}`}>{item.value}</p>
          <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.12em] text-[#888888]">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
