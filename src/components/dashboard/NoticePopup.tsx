'use client';

import { useEffect, useState } from 'react';
import { X, Bell, ExternalLink } from 'lucide-react';
import Link from 'next/link';

interface Notification {
  id: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export default function NoticePopup() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [currentNotice, setCurrentNotice] = useState<Notification | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        const unread = data.filter((n: Notification) => !n.isRead);
        setNotifications(unread);
        
        // 가장 최근의 미확인 공지사항 하나를 팝업으로 노출
        if (unread.length > 0) {
          setCurrentNotice(unread[0]);
          setIsVisible(true);
        }
      }
    } catch (err) {
      console.error('Failed to load notifications:', err);
    }
  };

  const handleClose = async () => {
    if (currentNotice) {
      // 읽음 처리
      await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: currentNotice.id }),
      });
    }
    setIsVisible(false);
  };

  if (!isVisible || !currentNotice) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl animate-in fade-in zoom-in duration-300">
        <div className="bg-cyan-600 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-white">
            <Bell className="h-5 w-5 animate-bounce" />
            <span className="font-bold">중요 공지사항</span>
          </div>
          <button onClick={handleClose} className="text-white/80 hover:text-white transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>
        
        <div className="p-6">
          <h3 className="text-lg font-bold text-white mb-2">{currentNotice.title}</h3>
          <p className="text-slate-400 text-sm leading-relaxed mb-6">
            {currentNotice.message}
          </p>
          
          <div className="flex flex-col gap-3">
            {currentNotice.link && (
              <Link 
                href={currentNotice.link}
                onClick={handleClose}
                className="flex items-center justify-center gap-2 w-full bg-slate-800 hover:bg-slate-700 text-white py-3 rounded-xl font-medium transition-all"
              >
                상세 보기 <ExternalLink className="h-4 w-4" />
              </Link>
            )}
            <button 
              onClick={handleClose}
              className="w-full text-slate-500 hover:text-slate-300 text-sm py-2 transition-colors"
            >
              다음에 확인하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
