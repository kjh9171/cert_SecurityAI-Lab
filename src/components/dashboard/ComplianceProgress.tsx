'use client';

import React from 'react';

interface ComplianceItem {
  standard: string;
  category: string;
  progress: number;
  totalItems: number;
  completedItems: number;
}

const standardColors: Record<string, string> = {
  'ISMS-P': 'from-cyan-500 to-blue-600',
  'ISO 27001': 'from-violet-500 to-purple-600',
};

export function ComplianceProgress({ items }: { items: ComplianceItem[] }) {
  if (!items || items.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <h3 className="text-lg font-bold text-white mb-4">컴플라이언스 준수 현황</h3>
        <p className="text-slate-500 text-sm">컴플라이언스 데이터가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">컴플라이언스 준수 현황</h3>
        <span className="text-xs text-slate-500">ISMS-P · ISO 27001</span>
      </div>
      <div className="space-y-5">
        {items.map((item) => {
          const gradient = standardColors[item.standard] || 'from-slate-500 to-slate-600';
          const isComplete = item.progress >= 100;
          return (
            <div key={item.standard}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">{item.standard}</span>
                  <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full">
                    {item.category}
                  </span>
                </div>
                <span className={`text-sm font-bold ${isComplete ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {item.completedItems}/{item.totalItems}
                </span>
              </div>
              <div className="relative w-full h-3 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-700 ease-out`}
                  style={{ width: `${item.progress}%` }}
                />
                {item.progress > 0 && item.progress < 100 && (
                  <div
                    className="absolute inset-y-0 right-0 w-1 bg-white/30 animate-pulse rounded-full"
                    style={{ right: `${100 - item.progress}%` }}
                  />
                )}
              </div>
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>준수율 {item.progress}%</span>
                {!isComplete && (
                  <span className="text-amber-400">잔여 {item.totalItems - item.completedItems}개 항목</span>
                )}
                {isComplete && <span className="text-emerald-400">전체 준수 완료 ✓</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
