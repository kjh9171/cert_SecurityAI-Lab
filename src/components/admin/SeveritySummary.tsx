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
          <div key={i} className="h-20 border border-default bg-white" />
        ))}
      </div>
    );
  }

  const items = [
    { label: '전체', value: total, color: 'text-primary' },
    { label: '치명', value: critical, color: 'text-secondary' },
    { label: '높음', value: high, color: 'text-amber-600' },
    { label: '보통', value: medium, color: 'text-secondary' },
    { label: '낮음', value: low, color: 'text-safe' },
  ];

  return (
    <div className="grid grid-cols-5 gap-3">
      {items.map((item) => (
        <div key={item.label} className="border border-default bg-white p-3 text-center">
          <p className={`font-mono text-2xl font-medium tracking-[-0.02em] ${item.color}`}>{item.value}</p>
          <p className="mt-1 font-mono text-[12px] uppercase tracking-[0.12em] text-muted">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
