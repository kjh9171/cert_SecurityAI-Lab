'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, ChevronRight } from 'lucide-react';

interface Notice {
  id: string;
  title: string;
  createdAt: string;
}

export default function NoticeTicker() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const fetchNotices = async () => {
      try {
        const res = await fetch('/api/public/notices');
        if (res.ok) {
          const data = await res.json();
          setNotices(data);
        }
      } catch (err) {
        console.error('Failed to fetch ticker notices:', err);
      }
    };
    fetchNotices();
  }, []);

  useEffect(() => {
    if (notices.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % notices.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [notices]);

  if (notices.length === 0) return null;

  return (
    <div className="bg-cyan-950/40 border-b border-cyan-800/30">
      <div className="container mx-auto px-4 h-10 flex items-center justify-between overflow-hidden">
        <div className="flex items-center gap-3 flex-1">
          <div className="flex items-center gap-1 text-cyan-400 font-bold text-xs uppercase tracking-wider shrink-0">
            <Bell className="h-3 w-3" />
            <span>Notice</span>
          </div>
          <div className="relative h-6 flex-1 overflow-hidden">
            {notices.map((notice, idx) => (
              <Link
                key={notice.id}
                href={`/boards/${notice.id}`}
                className={`absolute inset-0 flex items-center text-sm text-slate-100 hover:text-white transition-all duration-500 transform ${
                  idx === currentIndex ? 'translate-y-0 opacity-100' : 'translate-y-8 opacity-0'
                }`}
              >
                <span className="truncate">{notice.title}</span>
                <span className="ml-2 text-[10px] text-slate-200 shrink-0">
                  {new Date(notice.createdAt).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        </div>
        <Link 
          href="/boards" 
          className="text-xs text-slate-200 hover:text-cyan-400 font-medium flex items-center gap-1 shrink-0 ml-4 transition-colors"
        >
          전체보기 <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}
