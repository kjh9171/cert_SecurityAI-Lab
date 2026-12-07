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
    return 'text-[#f87171]';
  };

  const getScoreBorder = (score: number) => {
    if (score >= 80) return 'border-emerald-500/30';
    if (score >= 60) return 'border-amber-500/30';
    return 'border-[#e5484d]/30';
  };

  return (
    <Card variant="elevated" className={`break-keep ${className}`}>
      <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center border bg-transparent ${getScoreBorder(score)}`}
          >
            <span className={`text-3xl font-medium tracking-[-0.03em] ${getScoreColor(score)}`}>
              {score}
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">점수</span>
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-medium tracking-[-0.02em] text-[#ededef]">{label}</h3>
            <p className="mt-1 text-xs leading-relaxed text-white/45">
              평가 완료: <strong className="font-medium text-[#ededef]">{assessed}</strong> / {total}개
              {notAssessed > 0 && (
                <span className="ml-2 text-white/30">(미평가 {notAssessed}개)</span>
              )}
            </p>
          </div>
        </div>

        {showBreakdown && (
          <div className="flex flex-wrap items-center gap-2 md:ml-auto">
            <div className="flex items-center gap-1.5 border border-white/[0.08] px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-emerald-400">이행: {compliant}</span>
            </div>
            <div className="flex items-center gap-1.5 border border-white/[0.08] px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-amber-400">부분: {partial}</span>
            </div>
            <div className="flex items-center gap-1.5 border border-white/[0.08] px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#f87171]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#f87171]">미이행: {nonCompliant}</span>
            </div>
            <div className="flex items-center gap-1.5 border border-white/[0.08] px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-white/30" />
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/45">해당없음: {na}</span>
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
            stroke="rgba(255,255,255,0.08)"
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
            <span className="text-2xl font-medium tracking-[-0.03em]" style={{ color }}>
              {score}%
            </span>
            <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-white/35">{label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
