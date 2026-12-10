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
  'ISMS-P': 'bg-[#03c75a]',
  'ISO 27001': 'bg-[#2563eb]',
};

export function ComplianceProgress({ items }: { items: ComplianceItem[] }) {
  if (!items || items.length === 0) {
    return (
      <div className="border border-[#e5e7eb] bg-white p-6">
        <h3 className="mb-4 text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">컴플라이언스 준수 현황</h3>
        <p className="text-sm text-[#7d7d7d]">컴플라이언스 데이터가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="border border-[#e5e7eb] bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">컴플라이언스 준수 현황</h3>
        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#888888]">ISMS-P · ISO 27001</span>
      </div>
      <div className="space-y-5">
        {items.map((item) => {
          const fill = standardColors[item.standard] || 'bg-[#cccccc]';
          const isComplete = item.progress >= 100;
          return (
            <div key={item.standard}>
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-[#1a1a1a]">{item.standard}</span>
                  <span className="border border-[#e5e7eb] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[#737373]">
                    {item.category}
                  </span>
                </div>
                <span className={`font-mono text-sm ${isComplete ? 'text-emerald-600' : 'text-[#555555]'}`}>
                  {item.completedItems}/{item.totalItems}
                </span>
              </div>
              <div className="relative h-1.5 w-full overflow-hidden bg-[#ececec]">
                <div
                  className={`h-full ${fill} transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]`}
                  style={{ width: `${item.progress}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#888888]">
                <span>준수율 {item.progress}%</span>
                {!isComplete && (
                  <span className="text-amber-600/80">잔여 {item.totalItems - item.completedItems}개 항목</span>
                )}
                {isComplete && <span className="text-emerald-600">전체 준수 완료 ✓</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
