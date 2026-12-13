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
    border: 'text-secondary/35',
    bg: 'text-secondary/[0.05]',
    badge: 'border-secondary/40 text-secondary',
    label: '치명',
  },
  high: {
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/[0.04]',
    badge: 'border-amber-500/40 text-amber-600',
    label: '높음',
  },
  medium: {
    border: 'border-hover',
    bg: 'bg-base',
    badge: 'border-hover text-secondary',
    label: '보통',
  },
  low: {
    border: 'border-default',
    bg: 'bg-transparent',
    badge: 'border-default text-secondary',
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
              <span className="font-mono text-[12px] text-muted">{count}회</span>
            )}
          </div>
          <p className="text-sm font-medium text-primary">{title}</p>
          <p className="mt-1 text-xs leading-relaxed text-secondary">{description}</p>
          {samples && samples.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {samples.map((sample, si) => (
                <span key={si} className="border border-default px-1.5 py-0.5 font-mono text-[12px] text-secondary">
                  {sample}
                </span>
              ))}
            </div>
          )}
        </div>
        {lastAt && (
          <span className="shrink-0 font-mono text-[12px] text-muted">
            {new Date(lastAt).toLocaleString('ko-KR')}
          </span>
        )}
      </div>
    </div>
  );
}
