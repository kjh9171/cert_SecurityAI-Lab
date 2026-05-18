'use client';

import { Server, ChevronRight } from 'lucide-react';
import { ASSETS_DATA, scoreColor } from '@/data/mock-data';
import { useMockDataVisible } from '@/lib/mock-data-context';
import type { AssetType } from '@/types/diagnose';

interface StepAssetSelectionProps {
  onSelect: (assetId: string) => void;
}

const typeMap: Record<string, AssetType> = {
  linux: 'SERVER_UNIX',
  windows: 'SERVER_WINDOWS',
  network: 'NETWORK_DEVICE',
};

export default function StepAssetSelection({ onSelect }: StepAssetSelectionProps) {
  const { visible } = useMockDataVisible();

  if (!visible) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6 text-center">
        <p className="text-sm text-slate-400">등록된 자산이 없습니다. 관리자가 Mock 데이터를 비활성화했습니다.</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-6">
      <h2 className="text-lg font-semibold text-white mb-1">진단 대상 자산 선택</h2>
      <p className="text-sm text-slate-400 mb-6">
        진단할 서버를 선택하세요. 자산 유형에 맞는 스크립트를 자동으로 안내합니다.
      </p>
      {ASSETS_DATA.map((a) => (
        <button
          key={a.id}
          onClick={() => onSelect(a.id)}
          className="w-full flex items-center gap-3 p-4 rounded-lg border border-slate-700 bg-transparent cursor-pointer mb-2 text-left hover:border-cyan-700 transition-colors"
        >
          <Server size={14} className="text-slate-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <div className="font-medium text-sm text-white">{a.name}</div>
            <div className="text-xs text-slate-500">{a.os} · {a.ip}</div>
          </div>
          {a.status === 'done' ? (
            <span className="text-xs text-slate-500">최근: {new Date(a.lastScan!).toLocaleDateString('ko-KR')}</span>
          ) : (
            <span className="text-xs px-2 py-0.5 rounded bg-red-900/50 text-red-400">미진단</span>
          )}
          <ChevronRight size={13} className="text-slate-500" />
        </button>
      ))}
    </div>
  );
}
