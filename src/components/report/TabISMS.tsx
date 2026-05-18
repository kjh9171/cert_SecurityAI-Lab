'use client';

import { Map as MapIcon } from 'lucide-react';
import { ISMS_DATA, SEV } from '@/data/mock-data';

interface TabISMSProps {
  ismpData: Array<{ control: string; title: string; total: number; pass: number }>;
}

export default function TabISMS({ ismpData }: TabISMSProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h3 className="text-sm font-medium text-white mb-2">ISMS-P 통제항목 준수 현황</h3>
      <p className="text-xs text-slate-500 mb-6">진단 결과 자동 매핑 · 총 8 개 통제항목</p>

      {/* 통제항목 목록 */}
      {ismpData.map((r) => {
        const rate = Math.round((r.pass / r.total) * 100);
        const barColor = rate === 100 ? '#639922' : rate >= 50 ? '#EF9F27' : '#E24B4A';

        return (
          <div 
            key={r.control}
            className="flex items-center gap-3 p-3 rounded-lg border transition-colors"
            style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
          >
            {/* 통제항목 번호 */}
            <div 
              className="min-w-[42px] font-mono text-xs font-medium flex-shrink-0"
              style={{ fontFamily: 'monospace' }}
            >
              {r.control}
            </div>

            {/* 제목 + 진행 바 */}
            <div className="flex-1 min-w-0">
              <p className="text-sm mb-2">{r.title}</p>
              
              {/* 준수율 프로그레스 바 */}
              <div 
                className="h-2 bg-slate-800 rounded-sm overflow-hidden"
                style={{ background: '#1e293b', height: '4px' }}
              >
                <div 
                  className="h-full rounded-sm transition-all duration-500"
                  style={{ width: `${rate}%`, background: barColor, height: '100%' }}
                />
              </div>
            </div>

            {/* 준수율 + 통과/전체 수 */}
            <div className="min-w-[64px] text-right text-sm">
              <span style={{ color: barColor, fontWeight: 500 }}>{rate}%</span>
              <span 
                className="ml-1.5 text-slate-500"
                style={{ color: '#64748b' }}
              >
                {r.pass}/{r.total}
              </span>
            </div>
          </div>
        );
      })}

      {/* 전체 준수율 합산 */}
      <div 
        className="mt-4 p-3 rounded-lg bg-slate-800/50 flex justify-between items-center"
        style={{ background: 'rgba(30, 41, 59, 0.5)' }}
      >
        <span className="text-sm font-medium">전체 ISMS-P 준수율</span>
        <div>
          <span 
            className="font-bold"
            style={{ fontSize: '18px', color: '#EF9F27' }}
          >
            62%
          </span>
          <span 
            className="ml-2 text-xs text-slate-500"
            style={{ color: '#64748b' }}
          >
            9/26 통과
          </span>
        </div>
      </div>
    </div>
  );
}
