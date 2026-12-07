'use client';

import React from 'react';
import Link from '@/lib/router-link';
import { ArrowRight } from 'lucide-react';

type Tone = 'cyan' | 'blue' | 'green' | 'amber' | 'purple' | 'rose';

const toneStyles: Record<Tone, string> = {
  cyan: 'text-white/55 group-hover:text-white',
  blue: 'text-white/55 group-hover:text-white',
  green: 'text-emerald-400/80 group-hover:text-emerald-400',
  amber: 'text-amber-400/80 group-hover:text-amber-400',
  purple: 'text-white/55 group-hover:text-white',
  rose: 'text-rose-400/80 group-hover:text-rose-400',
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
 * 다음 작업으로 이동하는 실행 타일. 헤어라인 + 플랫 서피스.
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
        <span className={`shrink-0 transition-colors duration-300 ${toneStyles[tone]}`}>{icon}</span>
        {badge && (
          <span className="border border-white/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-white/50">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-5">
        <div className="flex items-center gap-1.5">
          <p className="text-[13px] font-medium text-white/80 transition-colors group-hover:text-white">
            {title}
          </p>
          <ArrowRight className="h-3 w-3 text-white/25 transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-white/70" />
        </div>
        {description && (
          <p className="mt-1.5 text-[11px] leading-relaxed text-white/30">{description}</p>
        )}
      </div>
    </>
  );

  const base =
    'group relative w-full border border-white/[0.08] bg-[#111114] p-4 text-left transition-colors duration-300 hover:border-white/25';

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
