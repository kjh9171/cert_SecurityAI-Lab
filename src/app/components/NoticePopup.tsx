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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/[0.5]">
      <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl w-[90%] max-w-2xl p-6">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-xl font-bold text-white">{activeNotice.title}</h2>
          <button
            onClick={() => handleDismiss(false)}
            className="text-slate-400 hover:text-cyan-400 transition-colors"
          >
            ×
          </button>
        </div>
        <p className="text-slate-500 text-xs mb-2">
          {new Date(activeNotice.createdAt || '').toLocaleDateString('ko-KR')}
        </p>
        <div className="mb-4">
          <NoticeHtmlContent html={activeNotice.content} />
        </div>
        <div className="flex items-center space-x-3">
          <label className="flex items-center space-x-2 text-slate-400 text-sm cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 text-cyan-600 bg-gray-700 border-gray-600 rounded focus:ring-cyan-500"
              onChange={e => {}}
            />
            <span>오늘 하루 보지 않기</span>
          </label>
          <button
            onClick={() => handleDismiss(true)}
            className="mt-2 flex w-full items-center justify-between p-2 text-left text-sm font-medium text-slate-400 bg-transparent border-0 hover:text-cyan-400 transition-colors focus:outline-none ml-4"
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