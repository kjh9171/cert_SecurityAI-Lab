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

  const configs: Record<SaveStatus, { icon: React.ReactNode; color: string; label: string; bg: string }> = {
    idle: {
      icon: <Save className="w-4 h-4" />,
      color: 'text-[--text-muted]',
      label: '대기 중',
      bg: 'bg-[--bg-elevated]',
    },
    saving: {
      icon: <Loader2 className="w-4 h-4 animate-spin" />,
      color: 'text-[--accent-cyan]',
      label: '저장 중...',
      bg: 'bg-[--accent-cyan]/10 border-[--accent-cyan]/30',
    },
    saved: {
      icon: <Check className="w-4 h-4" />,
      color: 'text-emerald-400',
      label: lastSaved ? `저장됨 (${formatTime(lastSaved)})` : '저장 완료',
      bg: 'bg-emerald-500/10 border-emerald-500/30',
    },
    error: {
      icon: <AlertCircle className="w-4 h-4" />,
      color: 'text-red-400',
      label: '저장 실패',
      bg: 'bg-red-500/10 border-red-500/30',
    },
    unsaved: {
      icon: <AlertCircle className="w-4 h-4" />,
      color: 'text-amber-400',
      label: '미저장 변경사항 있음',
      bg: 'bg-amber-500/10 border-amber-500/30',
    },
  };

  const config = configs[status];

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all duration-300 ${config.bg} ${className}`}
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
        <label className="inline-flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="w-4 h-4 accent-[--accent-cyan] border-[--border-default] bg-[--bg-surface] rounded"
          />
          <span className="text-xs text-[--text-secondary]">자동 저장</span>
        </label>
      )}
    </div>
  );
}