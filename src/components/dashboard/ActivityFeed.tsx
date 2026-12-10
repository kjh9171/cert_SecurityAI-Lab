'use client';

import React from 'react';
import Link from '@/lib/router-link';

export interface ActivityEvent {
  id: string;
  type: string;
  action: string;
  target?: string;
  createdAt: string;
}

const typeConfig: Record<string, { dot: string }> = {
  LOGIN: { dot: 'bg-[#acacac]' },
  LOGOUT: { dot: 'bg-[#cccccc]' },
  ASSET_CREATE: { dot: 'bg-emerald-500/70' },
  ASSET_UPDATE: { dot: 'bg-amber-500/70' },
  ASSET_DELETE: { dot: 'bg-[#dc2626]' },
  SCAN_UPLOAD: { dot: 'bg-[#bcbcbc]' },
  SCAN_ANALYZE: { dot: 'bg-amber-500/70' },
  REPORT_VIEW: { dot: 'bg-[#cccccc]' },
  GAP_UPDATE: { dot: 'bg-[#bcbcbc]' },
  MANUAL_UPDATE: { dot: 'bg-[#bcbcbc]' },
  INQUIRY_CREATE: { dot: 'bg-emerald-500/70' },
  ADMIN_ACTION: { dot: 'bg-[#dc2626]' },
};

function getRelativeTime(isoString: string): string {
  const now = Date.now();
  const date = new Date(isoString).getTime();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return '방금 전';
  if (minutes < 60) return `${minutes}분 전`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}시간 전`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}일 전`;
  return new Date(isoString).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' });
}

export function ActivityFeed({ events }: { events: ActivityEvent[] }) {
  if (!events || events.length === 0) {
    return (
      <div className="border border-[#e2e8f0] bg-white p-5">
        <h3 className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">최근 활동</h3>
        <p className="py-6 text-center text-xs text-[#888888]">아직 활동 기록이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="border border-[#e2e8f0] bg-white p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#737373]">최근 활동</h3>
        <Link href="/admin/logs" className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#7d7d7d] transition-colors duration-300 hover:text-[#10b981]">
          전체 보기 →
        </Link>
      </div>
      <div className="space-y-0">
        {events.slice(0, 10).map((event, idx) => {
          const config = typeConfig[event.type] || { dot: 'bg-[#d4d4d4]' };
          const isLast = idx === Math.min(events.length, 10) - 1;
          return (
            <div key={event.id} className="relative flex gap-3 pb-3">
              {!isLast && (
                <div className="absolute bottom-0 left-3 top-4 w-px bg-[#ececec]" />
              )}
              <div className="z-10 flex h-6 w-6 flex-shrink-0 items-start justify-center pt-1">
                <span className={`h-1.5 w-1.5 ${config.dot}`} />
              </div>
              <div className="min-w-0 flex-1 pt-0.5">
                <p className="text-xs leading-snug text-[#555555]">
                  {event.action}
                  {event.target && (
                    <span className="ml-1 font-mono text-[#7d7d7d]">{event.target}</span>
                  )}
                </p>
                <span className="font-mono text-[10px] text-[#929292]">{getRelativeTime(event.createdAt)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
