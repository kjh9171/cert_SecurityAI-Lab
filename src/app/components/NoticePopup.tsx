'use client';

import { useState, useEffect } from 'react';
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';

interface Notice {
  id: string;
  title: string;
  content: string;
  isPublished?: boolean;
  startDate?: string;
  endDate?: string;
  createdAt?: string;
}

export default function NoticePopup() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [activeNotice, setActiveNotice] = useState<Notice | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetch('/api/notices')
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => setNotices(data.notices || []))
      .catch(() => setNotices([]));
  }, []);

  useEffect(() => {
    if (notices.length === 0) {
      setActiveNotice(null);
      return;
    }

    const now = new Date();

    const active = notices.filter(notice => {
      const published = notice.isPublished ?? false;
      if (!published) return false;

      const start = notice.startDate ? new Date(notice.startDate) : null;
      const end = notice.endDate ? new Date(notice.endDate) : null;
      const started = !start || start <= now;
      const ended = !end || end >= now;
      return started && ended;
    });

    const sorted = active.sort((a, b) => {
      return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
    });

    setActiveNotice(sorted[0] || null);
  }, [notices]);

  useEffect(() => {
    if (!activeNotice) {
      setIsModalOpen(false);
      return;
    }

    const today = new Date().toDateString();
    const dismissedKey = `noticeDismissed_${activeNotice.id}_${today}`;
    const dismissed = localStorage.getItem(dismissedKey) === 'true';

    if (!dismissed) {
      setIsModalOpen(true);
    } else {
      setIsModalOpen(false);
    }
  }, [activeNotice]);

  const handleDismiss = (dontShowToday: boolean) => {
    setIsModalOpen(false);
    if (dontShowToday) {
      const today = new Date().toDateString();
      const key = `noticeDismissed_${activeNotice?.id}_${today}`;
      localStorage.setItem(key, 'true');
    }
  };

  if (!isModalOpen || !activeNotice) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-[90%] max-w-2xl border border-white/[0.18] bg-[#111114] p-6 break-keep">
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <h2 className="text-lg font-medium tracking-[-0.02em] text-[#ededef]">{activeNotice.title}</h2>
          <button
            onClick={() => handleDismiss(false)}
            className="shrink-0 font-mono text-lg leading-none text-white/30 transition-colors duration-300 hover:text-white"
          >
            ×
          </button>
        </div>
        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.08em] text-white/30">
          {new Date(activeNotice.createdAt || '').toLocaleDateString('ko-KR')}
        </p>
        <div className="mb-4 max-h-[60vh] overflow-y-auto text-sm leading-relaxed text-white/55">
          <NoticeHtmlContent html={activeNotice.content} />
        </div>
        <div className="flex flex-col gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-white/45">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 border border-white/20 bg-transparent accent-[#ededef]"
              onChange={() => {}}
            />
            <span>오늘 하루 보지 않기</span>
          </label>
          <button
            onClick={() => handleDismiss(true)}
            className="flex items-center justify-between gap-2 border border-white/20 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-white/50 transition-colors duration-300 hover:border-white hover:text-white focus:outline-none sm:ml-auto"
          >
            <span>닫기</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
