'use client';

import { useState } from 'react';
import { AlertCircle, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { ASSETS_DATA, SEV } from '@/data/mock-data';
import { useMockDataVisible } from '@/lib/mock-data-context';

interface TabDetailProps {
  assetId: string;
}

export default function TabDetail({ assetId }: TabDetailProps) {
  const [filter, setFilter] = useState<'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const { visible } = useMockDataVisible();
  
  const asset = visible ? ASSETS_DATA.find(a => a.id === assetId) : undefined;
  const vulnerabilities: any[] = asset?.vulnerabilities || [];

  // 필터링된 취약점
  const filteredVulns = filter === 'ALL' 
    ? vulnerabilities 
    : vulnerabilities.filter(v => v.severity === filter);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      {/* 필터 버튼 */}
      <div className="flex flex-wrap gap-2 mb-4">
        {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s as any)}
            className={`px-3 py-1.5 rounded-full text-xs transition-colors ${
              filter === s 
                ? 'bg-cyan-600 text-white' 
                : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
            }`}
          >
            {s === 'ALL' ? `전체` : SEV[s as keyof typeof SEV]?.label || s}
          </button>
        ))}
      </div>

      {/* 취약점 목록 */}
      <div className="space-y-3">
        {filteredVulns.map((v) => {
          const s = SEV[v.severity as keyof typeof SEV];
          
          return (
            <div 
              key={v.id}
              className="flex items-start gap-3 p-4 rounded-lg border transition-colors"
              style={{ borderColor: 'rgba(255, 255, 255, 0.1)' }}
            >
              {/* 심각도 레이블 */}
              <span 
                className="px-2 py-1 rounded text-xs font-medium flex-shrink-0 mt-1"
                style={{ 
                  backgroundColor: s?.light || '#334155', 
                  color: s?.dark || '#94a3b8' 
                }}
              >
                {s?.label || v.severity}
              </span>

              {/* 취약점 상세 */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white mb-2">{v.item}</p>
                
                <div className="flex flex-wrap gap-2 text-xs text-slate-500 mb-2">
                  <span style={{ fontFamily: 'monospace' }}>{v.id}</span>
                  <span>·</span>
                  <span>{v.category}</span>
                  <span>·</span>
                  <span>ISMS-P {v.isms}</span>
                  
                  {/* 상태 뱃지 */}
                  <span 
                    className={`px-1.5 py-0.5 rounded ${
                      v.status === '조치완료' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>

                {/* 조치 방법 */}
                <p className="text-xs text-slate-500 font-mono" style={{ fontFamily: 'monospace' }}>
                  → {v.fix}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {filteredVulns.length === 0 && (
        <p className="text-center text-slate-500 py-8">선택된 심각도의 취약점이 없습니다.</p>
      )}
    </div>
  );
}
