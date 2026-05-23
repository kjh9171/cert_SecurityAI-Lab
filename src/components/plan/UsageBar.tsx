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
    <div className="p-4 bg-[#0b1220] rounded-xl border border-slate-700 shadow-md">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-sm font-semibold text-white">{label}</h3>
        <span className="text-xs text-slate-400">
          {used} / {max}
        </span>
      </div>

      <div className="w-full bg-slate-700 rounded-full h-2.5 overflow-hidden">
        <div 
          className={`h-full rounded-full transition-all duration-500 ${isAtLimit ? 'bg-red-500' : 'bg-cyan-500'}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="text-[10px] text-slate-500 mt-1">
        {isAtLimit ? '🚨 한도 초과' : `${Math.round(percentage)}% 사용 중`}
      </p>

      {isAtLimit && (
        <div className="mt-3 p-2 bg-red-900/30 border border-red-700/50 rounded-lg">
          <p className="text-[10px] text-red-300 text-center">
            더 많은 기능을 사용하려면{' '}
            <a href="/pricing-comparison" className="text-cyan-400 font-bold hover:underline">플랜 업그레이드</a>
          </p>
        </div>
      )}
    </div>
  );
}
