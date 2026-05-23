'use client';

import React from 'react';
import Link from 'next/link';

export interface ActivityEvent {
  id: string;
  type: string;
  action: string;
  target?: string;
  createdAt: string;
}

const typeConfig: Record<string, { icon: string; color: string }> = {
  LOGIN: { icon: '🔑', color: 'text-med' },
  LOGOUT: { icon: '🚪', color: 'text-t1' },
  ASSET_CREATE: { icon: '🖥️', color: 'text-safe' },
  ASSET_UPDATE: { icon: '⚙️', color: 'text-med' },
  ASSET_DELETE: { icon: '🗑️', color: 'text-crit' },
  SCAN_UPLOAD: { icon: '📤', color: 'text-acc' },
  SCAN_ANALYZE: { icon: '🤖', color: 'text-high' },
  REPORT_VIEW: { icon: '📄', color: 'text-low' },
  GAP_UPDATE: { icon: '📊', color: 'text-med' },
  MANUAL_UPDATE: { icon: '📝', color: 'text-med' },
  INQUIRY_CREATE: { icon: '💬', color: 'text-safe' },
  ADMIN_ACTION: { icon: '⚡', color: 'text-crit' },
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
      <div className="bg-card border border-b rounded-xl p-5">
        <h3 className="text-sm font-bold text-t0 mb-3">최근 활동</h3>
        <p className="text-xs text-t2 text-center py-6">아직 활동 기록이 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="bg-card border border-b rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-bold text-t0">최근 활동</h3>
        <Link href="/admin/logs" className="text-[10px] text-acc hover:text-crit">
          전체 보기 →
        </Link>
      </div>
      <div className="space-y-0">
        {events.slice(0, 10).map((event, idx) => {
          const config = typeConfig[event.type] || { icon: '📌', color: 'text-t2' };
          const isLast = idx === Math.min(events.length, 10) - 1;
          return (
            <div key={event.id} className="flex gap-3 relative pb-3">
              {!isLast && (
                <div className="absolute left-[11px] top-5 bottom-0 w-px bg-b" />
              )}
              <div className="flex-shrink-0 w-6 h-6 rounded-full bg-b flex items-center justify-center text-xs z-10">
                {config.icon}
              </div>
              <div className="flex-1 min-w-0 pt-0.5">
                <p className="text-xs text-t1 leading-snug">
                  {event.action}
                  {event.target && (
                    <span className="text-acc ml-1">{event.target}</span>
                  )}
                </p>
                <span className="text-[10px] text-t2">{getRelativeTime(event.createdAt)}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
