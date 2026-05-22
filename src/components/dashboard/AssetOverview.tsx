'use client';

import React from 'react';
import Link from 'next/link';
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
    return { label: '미스캔', color: 'text-slate-400', bg: 'bg-slate-800' };
  }
  const score = asset.latestScan.score;
  if (score >= 80) return { label: '양호', color: 'text-emerald-400', bg: 'bg-emerald-500/10' };
  if (score >= 50) return { label: '보통', color: 'text-yellow-400', bg: 'bg-yellow-500/10' };
  return { label: '취약', color: 'text-red-400', bg: 'bg-red-500/10' };
}

function getSeverityDot(count: number, colorClass: string) {
  if (count <= 0) return null;
  return (
    <span className={`w-1.5 h-1.5 rounded-full ${colorClass}`} />
  );
}

export function AssetOverview({ assets }: AssetOverviewProps) {
  if (!assets || assets.length === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white">자산 현황</h3>
          <Link href="/assets/new" className="text-xs text-brand-accent hover:text-brand-accent/80">
            + 자산 등록
          </Link>
        </div>
        <p className="text-slate-500 text-sm text-center py-6">등록된 자산이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          자산 현황
          <span className="ml-2 text-sm font-normal text-slate-400">({assets.length}개)</span>
        </h3>
        <Link href="/assets" className="text-xs text-brand-accent hover:text-brand-accent/80">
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
              className="bg-slate-950/50 border border-slate-800 rounded-lg p-4 hover:border-slate-700 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{assetTypeIcons[asset.type] || '📦'}</span>
                  <div>
                    <span className="text-sm font-semibold text-white">{asset.name}</span>
                    <span className="text-xs text-slate-500 ml-2">{asset.address}</span>
                  </div>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.bg} ${badge.color}`}>
                  {badge.label}
                </span>
              </div>
              {issues && (
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span>점수: <span className="font-mono text-white">{issues.score}</span></span>
                  <div className="flex items-center gap-1.5">
                    {issues.critical > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        <span className="text-red-400">{issues.critical}</span>
                      </span>
                    )}
                    {issues.high > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
                        <span className="text-orange-400">{issues.high}</span>
                      </span>
                    )}
                    {issues.medium > 0 && (
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-yellow-500" />
                        <span className="text-yellow-400">{issues.medium}</span>
                      </span>
                    )}
                  </div>
                  <span className="ml-auto">
                    {issues.timestamp ? new Date(issues.timestamp).toLocaleDateString('ko-KR') : '-'}
                  </span>
                </div>
              )}
              {!issues && (
                <div className="text-xs text-slate-600">스캔 기록 없음</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
