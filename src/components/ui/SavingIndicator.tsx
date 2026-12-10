'use client';

import React from 'react';
import { Loader2, Check, AlertCircle, Save } from 'lucide-react';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'unsaved';

interface SavingIndicatorProps {
  status: SaveStatus;
  lastSaved?: Date | number;
  showLabel?: boolean;
  className?: string;
}

export function SavingIndicator({ status, lastSaved, showLabel = true, className = '' }: SavingIndicatorProps) {
  const formatTime = (date: Date | number) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);

    if (diffSecs < 60) return '방금 전';
    if (diffMins < 60) return `${diffMins}분 전`;
    return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  };

  const configs: Record<SaveStatus, { icon: React.ReactNode; color: string; label: string; border: string }> = {
    idle: {
      icon: <Save className="w-3.5 h-3.5" />,
      color: 'text-[#7d7d7d]',
      label: '대기 중',
      border: 'border-[#e5e7eb]',
    },
    saving: {
      icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
      color: 'text-[#4a4a4a]',
      label: '저장 중...',
      border: 'border-[#c8c8c8]',
    },
    saved: {
      icon: <Check className="w-3.5 h-3.5" />,
      color: 'text-emerald-600',
      label: lastSaved ? `저장됨 (${formatTime(lastSaved)})` : '저장 완료',
      border: 'border-emerald-500/30',
    },
    error: {
      icon: <AlertCircle className="w-3.5 h-3.5" />,
      color: 'text-[#dc2626]',
      label: '저장 실패',
      border: 'border-[#dc2626]/30',
    },
    unsaved: {
      icon: <AlertCircle className="w-3.5 h-3.5" />,
      color: 'text-amber-600',
      label: '미저장 변경사항 있음',
      border: 'border-amber-500/30',
    },
  };

  const config = configs[status];

  return (
    <div
      className={`inline-flex items-center gap-2 border bg-transparent px-3 py-1.5 break-keep transition-colors duration-300 ${config.border} ${className}`}
      role="status"
      aria-live="polite"
    >
      <span className={config.color}>{config.icon}</span>
      {showLabel && (
        <span className={`text-xs font-medium ${config.color}`}>{config.label}</span>
      )}
    </div>
  );
}

interface AutoSaveStatusProps {
  status: SaveStatus;
  lastSaved?: Date | number;
  isEnabled?: boolean;
  onToggle?: (enabled: boolean) => void;
  className?: string;
}

export function AutoSaveStatus({ status, lastSaved, isEnabled = true, onToggle, className = '' }: AutoSaveStatusProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <SavingIndicator status={status} lastSaved={lastSaved} showLabel={true} />
      {onToggle && (
        <label className="inline-flex cursor-pointer items-center gap-1.5">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-3.5 w-3.5 border border-[#d1d5db] bg-transparent accent-[#03c75a]"
          />
          <span className="text-xs text-[#6b6b6b]">자동 저장</span>
        </label>
      )}
    </div>
  );
}
