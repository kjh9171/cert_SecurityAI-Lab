'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

type Tone = 'cyan' | 'blue' | 'green' | 'amber' | 'purple' | 'rose';

const toneStyles: Record<Tone, string> = {
  cyan: 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400 group-hover:bg-cyan-500/15 group-hover:border-cyan-500/35',
  blue: 'bg-blue-500/10 border-blue-500/20 text-blue-400 group-hover:bg-blue-500/15 group-hover:border-blue-500/35',
  green: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 group-hover:bg-emerald-500/15 group-hover:border-emerald-500/35',
  amber: 'bg-amber-500/10 border-amber-500/20 text-amber-400 group-hover:bg-amber-500/15 group-hover:border-amber-500/35',
  purple: 'bg-purple-500/10 border-purple-500/20 text-purple-400 group-hover:bg-purple-500/15 group-hover:border-purple-500/35',
  rose: 'bg-rose-500/10 border-rose-500/20 text-rose-400 group-hover:bg-rose-500/15 group-hover:border-rose-500/35',
};

interface QuickActionCardProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  href?: string;
  onClick?: () => void;
  /** 우측 상단 배지 (예: "NEW", "PRO") */
  badge?: string;
  tone?: Tone;
  className?: string;
}

/**
 * 대시보드 등에서 다음 작업으로 빠르게 이동할 수 있는 실행 타일.
 */
export function QuickActionCard({
  icon,
  title,
  description,
  href,
  onClick,
  badge,
  tone = 'cyan',
  className = '',
}: QuickActionCardProps) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex items-center justify-center w-10 h-10 rounded-xl border transition-colors duration-200 shrink-0 ${toneStyles[tone]}`}
        >
          {icon}
        </span>
        {badge && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-300">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-4">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
            {title}
          </p>
          <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-cyan-400 group-hover:translate-x-0.5 transition-all" />
        </div>
        {description && (
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">{description}</p>
        )}
      </div>
    </>
  );

  const base =
    'group relative text-left w-full rounded-2xl border border-line bg-[#0D1321] p-4 transition-all duration-200 hover:border-cyan-500/30 hover:bg-surface-hover hover:-translate-y-0.5 hover:shadow-lift';

  if (href) {
    return (
      <Link href={href} className={`${base} ${className}`}>
        {inner}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={`${base} cursor-pointer ${className}`}>
      {inner}
    </button>
  );
}
