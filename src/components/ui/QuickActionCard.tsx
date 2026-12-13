'use client';

import React from 'react';
import Link from '@/lib/router-link';
import { ArrowRight } from 'lucide-react';

type Tone = 'cyan' | 'blue' | 'green' | 'amber' | 'purple' | 'rose';

const toneStyles: Record<Tone, string> = {
  cyan: 'text-[#5f5f5f] group-hover:text-[#10b981]',
  blue: 'text-[#5f5f5f] group-hover:text-[#10b981]',
  green: 'text-emerald-600/80 group-hover:text-emerald-600',
  amber: 'text-amber-600/80 group-hover:text-amber-600',
  purple: 'text-[#5f5f5f] group-hover:text-[#10b981]',
  rose: 'text-rose-600/80 group-hover:text-rose-600',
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
          <span className="border border-[#d9dde3] px-1.5 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#666666]">
            {badge}
          </span>
        )}
      </div>

      <div className="mt-5">
        <div className="flex items-center gap-1.5">
          <p className="text-[13px] font-medium text-[#3a3a3a] transition-colors group-hover:text-[#10b981]">
            {title}
          </p>
          <ArrowRight className="h-3 w-3 text-[#929292] transition-all duration-300 group-hover:translate-x-0.5 group-hover:text-[#10b981]/70" />
        </div>
        {description && (
          <p className="mt-1.5 text-[12px] leading-relaxed text-[#888888]">{description}</p>
        )}
      </div>
    </>
  );

  const base =
    'group relative w-full border border-[#e2e8f0] bg-white p-4 text-left transition-colors duration-300 hover:border-[#10b981]/50';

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
