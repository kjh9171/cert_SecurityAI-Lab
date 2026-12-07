// src/components/landing/NoticePreview.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "@/lib/router-link";
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';

interface Notice {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export default function NoticePreview() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    fetch('/api/notices?limit=3')
      .then((r) => r.json())
      .then((data) => setNotices(Array.isArray(data) ? data : data.notices ?? []))
      .catch(() => {});
  }, []);

  if (notices.length === 0) return null;

  return (
    <>
      <section className="mb-10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-bold text-slate-500 tracking-widest uppercase flex items-center gap-2">
            {/* bell icon placeholder */}
            <span className="w-4 h-4 bg-slate-400 rounded" />
            공지사항
          </h2>
          <Link href="/notices" className="text-cyan-400 text-xs hover:text-cyan-300 transition-colors">
            전체 보기 →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {notices.map((notice) => (
            <div
              key={notice.id}
              onClick={() => {
                setSelectedNotice(notice);
                setIsModalOpen(true);
              }}
              className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-4 cursor-pointer hover:bg-white/[0.06] hover:border-white/[0.12] transition-all duration-200"
            >
              <p className="text-white font-semibold text-sm line-clamp-2">{notice.title}</p>
              <p className="text-slate-500 text-xs mt-2">
                {new Date(notice.createdAt).toLocaleDateString('ko-KR')}
              </p>
            </div>
          ))}
        </div>
      </section>

      {isModalOpen && selectedNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/[0.5]">
          <div className="bg-[#0F1629] border border-[rgba(0,212,255,0.12)] rounded-xl w-[90%] max-w-2xl p-6">
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-xl font-bold text-white">{selectedNotice.title}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-300 hover:text-cyan-400 transition-colors">
                ×
              </button>
            </div>
            <p className="text-slate-500 text-xs mb-2">
              {new Date(selectedNotice.createdAt).toLocaleDateString('ko-KR')}
            </p>
            <NoticeHtmlContent html={selectedNotice.content} />
          </div>
        </div>
      )}
    </>
  );
}
