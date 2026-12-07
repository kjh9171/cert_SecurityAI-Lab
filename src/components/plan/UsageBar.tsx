"use client";

import React from 'react';

interface UsageBarProps {
  used: number;
  max: number;
  label: string;
}

export function UsageBar({ used, max, label }: UsageBarProps) {
  const percentage = Math.min(100, (used / max) * 100);
  const isAtLimit = used >= max;

  return (
    <div className="border border-white/[0.08] bg-[#111114] p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-medium text-[#ededef]">{label}</h3>
        <span className="font-mono text-[10px] text-white/35">
          {used} / {max}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden bg-white/10">
        <div 
          className={`h-full transition-[width] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isAtLimit ? 'bg-[#e5484d]' : 'bg-white/70'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.08em] text-white/25">
        {isAtLimit ? '한도 초과' : `${Math.round(percentage)}% 사용 중`}
      </p>

      {isAtLimit && (
        <div className="mt-3 border border-[#e5484d]/30 p-2">
          <p className="text-center text-[10px] text-[#f87171]">
            더 많은 기능을 사용하려면{' '}
             <a href="/pricing" className="font-medium text-white underline transition-colors duration-300 hover:text-white/70">플랜 업그레이드</a>
          </p>
        </div>
      )}
    </div>
  );
}
