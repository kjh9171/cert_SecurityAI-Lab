'use client';

import React from 'react';
import Link from '@/lib/router-link';
import { AssetTimeline } from '@/types/dashboard';

interface AssetOverviewProps {
  assets: AssetTimeline[];
}

const assetTypeIcons: Record<string, string> = {
  SERVER: '🖥️',
  NETWORK: '🌐',
  DATABASE: '🗄️',
  WEB: '🌍',
  CLOUD: '☁️',
  ENDPOINT: '💻',
};

function getStatusBadge(asset: AssetTimeline) {
  if (!asset.latestScan) {
    return { label: '미스캔', color: 'text-[#7d7d7d]', bg: 'border border-[#e2e8f0]' };
  }
  const score = asset.latestScan.score;
  if (score >= 80) return { label: '양호', color: 'text-emerald-600', bg: 'border border-emerald-500/30' };
  if (score >= 50) return { label: '보통', color: 'text-amber-600', bg: 'border border-amber-500/30' };
  return { label: '취약', color: 'text-[#dc2626]', bg: 'border border-[#dc2626]/40' };
}

export function AssetOverview({ assets }: AssetOverviewProps) {
  if (!assets || assets.length === 0) {
    return (
      <div className="border border-[#e2e8f0] bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">
            자산 현황
            <span className="ml-2 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-[#888888]">({assets.length}개)</span>
          </h3>
          <Link href="/assets/new" className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d] transition-colors duration-300 hover:text-[#10b981]">
            + 자산 등록
          </Link>
        </div>
        <p className="py-6 text-center text-sm text-[#888888]">등록된 자산이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="border border-[#e2e8f0] bg-white p-6">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-medium tracking-[-0.01em] text-[#1a1a1a]">
          자산 현황
          <span className="ml-2 font-mono text-[10px] font-normal uppercase tracking-[0.08em] text-[#888888]">({assets.length}개)</span>
        </h3>
        <Link href="/assets" className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d] transition-colors duration-300 hover:text-[#10b981]">
          전체 보기 →
        </Link>
      </div>
      <div className="space-y-3">
        {assets.map((asset) => {
          const badge = getStatusBadge(asset);
          const issues = asset.latestScan;
          return (
            <div
              key={asset.id}
              className="border border-[#e2e8f0] p-4 transition-colors duration-300 hover:border-[#10b981]/50"
            >
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-base opacity-60 grayscale">{assetTypeIcons[asset.type] || '📦'}</span>
                  <div>
                    <span className="text-sm font-medium text-[#1a1a1a]">{asset.name}</span>
                    <span className="ml-2 font-mono text-[10px] text-[#888888]">{asset.address}</span>
                  </div>
                </div>
                <span className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] ${badge.bg} ${badge.color}`}>
                  {badge.label}
                </span>
              </div>
              {issues && (
                <div className="flex items-center gap-3 text-xs text-[#737373]">
                  <span>점수: <span className="font-mono text-[#4a4a4a]">{issues.score}</span></span>
                  <div className="flex items-center gap-1.5">
                    {issues.critical > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
                        <span className="text-[#dc2626]">{issues.critical}</span>
                      </span>
                    )}
                    {issues.high > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        <span className="text-amber-600">{issues.high}</span>
                      </span>
                    )}
                    {issues.medium > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#acacac]" />
                        <span className="text-[#555555]">{issues.medium}</span>
                      </span>
                    )}
                  </div>
                  <span className="ml-auto font-mono text-[10px] text-[#929292]">
                    {issues.timestamp ? new Date(issues.timestamp).toLocaleDateString('ko-KR') : '-'}
                  </span>
                </div>
              )}
              {!issues && (
                <div className="text-xs text-[#888888]">스캔 기록 없음</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
