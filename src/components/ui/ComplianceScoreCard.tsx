'use client';

import React from 'react';
import { Card } from './Card';

interface ComplianceScoreCardProps {
  score: number;
  total: number;
  assessed: number;
  compliant: number;
  partial: number;
  nonCompliant: number;
  na: number;
  notAssessed: number;
  label?: string;
  showBreakdown?: boolean;
  className?: string;
}

export function ComplianceScoreCard({
  score,
  total,
  assessed,
  compliant,
  partial,
  nonCompliant,
  na,
  notAssessed,
  label = '종합 준수율',
  showBreakdown = true,
  className = '',
}: ComplianceScoreCardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-400';
    if (score >= 60) return 'text-amber-400';
    return 'text-red-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-emerald-500/10 border-emerald-500/30';
    if (score >= 60) return 'bg-amber-500/10 border-amber-500/30';
    return 'bg-red-500/10 border-red-500/30';
  };

  return (
    <Card variant="elevated" className={className}>
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div
            className={`w-20 h-20 rounded-2xl flex flex-col items-center justify-center shrink-0 border-4 ${getScoreBg(score)}`}
          >
            <span className={`text-3xl font-extrabold ${getScoreColor(score)}`}>
              {score}
            </span>
            <span className="text-[10px] text-[--text-muted] font-semibold uppercase">점수</span>
          </div>
          <div>
            <h3 className="font-bold text-[--text-primary] text-lg">{label}</h3>
            <p className="text-xs text-[--text-secondary] mt-0.5">
              평가 완료: <strong className="text-[--text-primary]">{assessed}</strong> / {total}개
              {notAssessed > 0 && (
                <span className="text-[--accent-cyan] ml-2">(미평가 {notAssessed}개)</span>
              )}
            </p>
          </div>
        </div>

        {showBreakdown && (
          <div className="flex flex-wrap items-center gap-2 md:ml-auto">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-xs font-semibold text-emerald-400">이행: {compliant}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="text-xs font-semibold text-amber-400">부분: {partial}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 border border-red-500/30 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              <span className="text-xs font-semibold text-red-400">미이행: {nonCompliant}</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-500/10 border border-slate-500/30 rounded-lg">
              <span className="w-2 h-2 rounded-full bg-slate-500" />
              <span className="text-xs font-semibold text-slate-400">해당없음: {na}</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}

interface ComplianceScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  label?: string;
  className?: string;
}

export function ComplianceScoreRing({
  score,
  size = 80,
  strokeWidth = 8,
  showLabel = true,
  label = '준수율',
  className = '',
}: ComplianceScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);

  const getColor = (score: number) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#F59E0B';
    return '#EF4444';
  };

  const color = getColor(score);

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg className="w-full h-full transform -rotate-90" viewBox={`0 0 ${size} ${size}`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="var(--border-default)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>
        {showLabel && (
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-2xl font-extrabold`} style={{ color }}>
              {score}%
            </span>
            <span className="text-[10px] text-[--text-muted] font-semibold uppercase">{label}</span>
          </div>
        )}
      </div>
    </div>
  );
}