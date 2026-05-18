'use client';

import { useState } from 'react';
import { Server, AlertCircle } from 'lucide-react';
import { ASSETS_DATA, SCRIPTS, getMockDataStatus } from '@/data/mock-data';

interface StepAssetSelectionProps {
  onSelect: (assetId: string) => void;
}

export default function StepAssetSelection({ onSelect }: StepAssetSelectionProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-4">진단 대상 자산 선택</h2>
      <p className="text-sm text-slate-400 mb-6">
        진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
      </p>

      {/* 자산 목록 */}
      <div className="space-y-3">
        {ASSETS_DATA.map((a) => (
          <button
            key={a.id}
            onClick={() => onSelect(a.id)}
            className="w-full flex items-center gap-4 p-4 rounded-lg border border-slate-700 bg-slate-800/30 hover:border-cyan-700 transition-colors text-left"
          >
            <div 
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                a.type === 'linux' ? 'bg-emerald-900/30' : 
                a.type === 'windows' ? 'bg-blue-900/30' : 'bg-amber-900/30'
              }`}
            >
              <Server className="h-5 w-5 text-cyan-400" />
            </div>
            
            <div className="flex-1">
              <p className="font-medium text-white">{a.name}</p>
              <p className="text-sm text-slate-500">
                {a.os} · {a.ip}
              </p>
            </div>

            {/* 상태 표시 */}
            {a.status === 'done' ? (
              <span 
                className="text-xs px-2 py-1 rounded bg-slate-700 text-slate-400"
                style={{ background: '#334155', color: '#94a3b8' }}
              >
                최근: {new Date(a.lastScan!).toLocaleDateString('ko-KR')}
              </span>
            ) : (
              <span 
                className="text-xs px-2 py-1 rounded bg-red-900/50 text-red-400"
                style={{ backgroundColor: 'rgba(220, 38, 38, 0.2)', color: '#f87171' }}
              >
                미진단
              </span>
            )}

            <div className="text-slate-500">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </div>
          </button>
        ))}
      </div>

      {/* 자산 통계 */}
      <div 
        className="mt-6 p-4 rounded-lg"
        style={{ background: '#1E293B' }}
      >
        <p className="text-sm text-slate-400">
          총 {getMockDataStatus().assets}개 자산 등록됨 (Linux: {getMockDataStatus().linux}, Windows: {getMockDataStatus().windows})
        </p>
      </div>
    </div>
  );
}
