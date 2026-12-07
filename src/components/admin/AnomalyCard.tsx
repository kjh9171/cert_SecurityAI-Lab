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
    border: 'border-[#e5484d]/35',
    bg: 'bg-[#e5484d]/[0.05]',
    badge: 'border-[#e5484d]/40 text-[#f87171]',
    label: '치명',
  },
  high: {
    border: 'border-amber-500/30',
    bg: 'bg-amber-500/[0.04]',
    badge: 'border-amber-500/40 text-amber-400',
    label: '높음',
  },
  medium: {
    border: 'border-white/15',
    bg: 'bg-white/[0.02]',
    badge: 'border-white/20 text-white/60',
    label: '보통',
  },
  low: {
    border: 'border-white/[0.08]',
    bg: 'bg-transparent',
    badge: 'border-white/10 text-white/40',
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
            <span className={`border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${style.badge}`}>
              {style.label}
            </span>
            <AnomalyTypeBadge type={type} />
            {count && count > 0 && (
              <span className="font-mono text-[10px] text-white/30">{count}회</span>
            )}
          </div>
          <p className="text-sm font-medium text-[#ededef]">{title}</p>
          <p className="mt-1 text-xs leading-relaxed text-white/50">{description}</p>
          {samples && samples.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {samples.map((sample, si) => (
                <span key={si} className="border border-white/10 px-1.5 py-0.5 font-mono text-[9px] text-white/40">
                  {sample}
                </span>
              ))}
            </div>
          )}
        </div>
        {lastAt && (
          <span className="shrink-0 font-mono text-[10px] text-white/30">
            {new Date(lastAt).toLocaleString('ko-KR')}
          </span>
        )}
      </div>
    </div>
  );
}
