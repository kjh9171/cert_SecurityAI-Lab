'use client';

import { AnomalyTypeBadge } from './AnomalyTypeBadge';

export interface AnomalyCardProps {
  id?: string;
  type: string;
  title: string;
  description: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  count?: number;
  samples?: string[];
  lastAt?: string;
}

const SEVERITY_STYLES: Record<string, { border: string; bg: string; badge: string; label: string }> = {
  critical: {
    border: 'border-[#dc2626]/35',
    bg: 'bg-[#dc2626]/[0.05]',
    badge: 'border-[#dc2626]/40 text-[#dc2626]',
    label: '치명',
  },
  high: {
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/[0.04]',
    badge: 'border-amber-500/40 text-amber-600',
    label: '높음',
  },
  medium: {
    border: 'border-[#d9dde3]',
    bg: 'bg-[#fafafa]',
    badge: 'border-[#d1d5db] text-[#555555]',
    label: '보통',
  },
  low: {
    border: 'border-[#e2e8f0]',
    bg: 'bg-transparent',
    badge: 'border-[#e2e8f0] text-[#737373]',
    label: '낮음',
  },
};

export function AnomalyCard({ type, title, description, severity, count, samples, lastAt }: AnomalyCardProps) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.medium;

  return (
    <div className={`break-keep border p-4 ${style.border} ${style.bg}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2">
            <span className={`border px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] ${style.badge}`}>
              {style.label}
            </span>
            <AnomalyTypeBadge type={type} />
            {count && count > 0 && (
              <span className="font-mono text-[12px] text-[#888888]">{count}회</span>
            )}
          </div>
          <p className="text-sm font-medium text-[#1a1a1a]">{title}</p>
          <p className="mt-1 text-xs leading-relaxed text-[#666666]">{description}</p>
          {samples && samples.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {samples.map((sample, si) => (
                <span key={si} className="border border-[#e2e8f0] px-1.5 py-0.5 font-mono text-[12px] text-[#737373]">
                  {sample}
                </span>
              ))}
            </div>
          )}
        </div>
        {lastAt && (
          <span className="shrink-0 font-mono text-[12px] text-[#888888]">
            {new Date(lastAt).toLocaleString('ko-KR')}
          </span>
        )}
      </div>
    </div>
  );
}
