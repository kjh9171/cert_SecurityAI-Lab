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
    border: 'border-red-700/40',
    bg: 'bg-red-900/10',
    badge: 'bg-red-600/20 text-red-300',
    label: '치명',
  },
  high: {
    border: 'border-orange-700/40',
    bg: 'bg-orange-900/10',
    badge: 'bg-orange-600/20 text-orange-300',
    label: '높음',
  },
  medium: {
    border: 'border-yellow-700/40',
    bg: 'bg-yellow-900/10',
    badge: 'bg-yellow-600/20 text-yellow-300',
    label: '보통',
  },
  low: {
    border: 'border-green-700/40',
    bg: 'bg-green-900/10',
    badge: 'bg-green-600/20 text-green-300',
    label: '낮음',
  },
};

export function AnomalyCard({ type, title, description, severity, count, samples, lastAt }: AnomalyCardProps) {
  const style = SEVERITY_STYLES[severity] || SEVERITY_STYLES.medium;

  return (
    <div className={`border rounded-xl p-4 ${style.border} ${style.bg}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${style.badge}`}>
              {style.label}
            </span>
            <AnomalyTypeBadge type={type} />
            {count && count > 0 && (
              <span className="text-[10px] text-slate-500">{count}회</span>
            )}
          </div>
          <p className="text-sm font-bold text-white">{title}</p>
          <p className="text-xs text-slate-400 mt-1">{description}</p>
          {samples && samples.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {samples.map((sample, si) => (
                <span key={si} className="text-[9px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                  {sample}
                </span>
              ))}
            </div>
          )}
        </div>
        {lastAt && (
          <span className="text-[10px] text-slate-500 shrink-0">
            {new Date(lastAt).toLocaleString('ko-KR')}
          </span>
        )}
      </div>
    </div>
  );
}
