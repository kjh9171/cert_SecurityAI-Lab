'use client';

import { useState } from 'react';
import { Server, AlertCircle, Filter } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS, getMockDataStatus } from '@/data/mock-data';

interface StepAssetSelectionProps {
  onSelect: (assetId: string) => void;
}

type AssetFilter = 'all' | 'linux' | 'windows' | 'network' | 'pending' | 'completed';

export default function StepAssetSelection({ onSelect }: StepAssetSelectionProps) {
  const [filter, setFilter] = useState<AssetFilter>('all');

  const filteredAssets = ASSETS_DATA.filter((a) => {
    if (filter === 'all') return true;
    if (filter === 'pending') return a.status === 'pending';
    if (filter === 'completed') return a.status === 'done';
    return a.type === filter;
  });

  const filterButtons: { id: AssetFilter; label: string; count: number }[] = [
    { id: 'all', label: '전체', count: ASSETS_DATA.length },
    { id: 'linux', label: 'Linux', count: getMockDataStatus().linux },
    { id: 'windows', label: 'Windows', count: getMockDataStatus().windows },
    { id: 'network', label: 'Network', count: getMockDataStatus().network },
    { id: 'pending', label: '미진단', count: ASSETS_DATA.filter(a => a.status === 'pending').length },
  ];

  const typeStyle = {
    linux:   { bg: 'bg-emerald-900/30', color: 'text-emerald-400', label: 'Linux' },
    windows: { bg: 'bg-blue-900/30', color: 'text-blue-400', label: 'Windows' },
    network: { bg: 'bg-amber-900/30', color: 'text-amber-400', label: 'Network' },
  };

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-4">진단 대상 자산 선택</h2>
      <p className="text-sm text-slate-400 mb-6">
        진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
      </p>

      {/* 필터 버튼 */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {filterButtons.map((btn) => (
          <button
            key={btn.id}
            onClick={() => setFilter(btn.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              filter === btn.id
                ? 'bg-cyan-900/30 text-cyan-400 border border-cyan-700'
                : 'bg-slate-800/50 text-slate-400 border border-slate-700 hover:border-slate-600'
            }`}
          >
            {btn.label}
            <span className={`px-1.5 py-0.5 rounded text-xs ${
              filter === btn.id ? 'bg-cyan-800/50' : 'bg-slate-700'
            }`}>
              {btn.count}
            </span>
          </button>
        ))}
      </div>

      {/* 자산 목록 */}
      <div className="space-y-3">
        {filteredAssets.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            <Server className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>해당 필터에 해당하는 자산이 없습니다</p>
          </div>
        ) : (
          filteredAssets.map((a) => {
            const style = typeStyle[a.type as keyof typeof typeStyle];
            const script = SCRIPTS[a.type as keyof typeof SCRIPTS];
            
            return (
              <button
                key={a.id}
                onClick={() => onSelect(a.id)}
                className="w-full flex items-center gap-4 p-4 rounded-lg border border-slate-700 bg-slate-800/30 hover:border-cyan-700 transition-colors text-left"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${style.bg}`}>
                  <Server className={`h-5 w-5 ${style.color}`} />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium text-white">{a.name}</p>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${style.bg} ${style.color}`}>
                      {style.label}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">
                    {a.os} · {a.ip}
                  </p>
                </div>

                {/* 상태 표시 */}
                <div className="flex flex-col items-end gap-1">
                  {a.status === 'done' ? (
                    <>
                      <span className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-400">
                        최근: {new Date(a.lastScan!).toLocaleDateString('ko-KR')}
                      </span>
                      <span className="text-xs text-cyan-400 font-medium">
                        {a.score}점
                      </span>
                    </>
                  ) : (
                    <span className="text-xs px-2 py-1 rounded bg-red-900/50 text-red-400 flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      미진단
                    </span>
                  )}
                </div>

                <div className="text-slate-500">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* 자산 통계 */}
      <div 
        className="mt-6 p-4 rounded-lg"
        style={{ background: '#1E293B' }}
      >
        <p className="text-sm text-slate-400">
          총 {getMockDataStatus().assets}개 자산 등록됨 (Linux: {getMockDataStatus().linux}, Windows: {getMockDataStatus().windows}, Network: {getMockDataStatus().network})
        </p>
      </div>
    </div>
  );
}
