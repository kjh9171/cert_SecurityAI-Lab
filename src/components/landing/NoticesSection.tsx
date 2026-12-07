'use client';

import { useState, useEffect } from 'react';
import Link from '@/lib/router-link';
import { noticesCopy } from '@/data/siteContent';
import { NoticeHtmlContent } from '@/components/NoticeHtmlContent';

interface Notice {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

/**
 * Compact dispatch list: index column, title, date. Expanded content is
 * rendered through the existing sanitizing renderer, never raw.
 */
export default function NoticesSection() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetch('/api/notices?limit=3')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: Notice[] | { notices?: Notice[] }) => {
        if (cancelled) return;
        setNotices(Array.isArray(data) ? data : data.notices ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setNotices([]);
          setFailed(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="notices" className="border-t border-white/[0.08]">
      <div className="lp-shell py-20 md:py-28">
        <div className="mb-10 flex items-end justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="flex items-baseline gap-4">
            <span className="lp-label">{noticesCopy.index}</span>
            <h2 className="lp-keep text-[15px] font-medium tracking-[-0.01em] text-white/85">{noticesCopy.title}</h2>
          </div>
          <Link
            href="/notices"
            className="lp-underline lp-mono shrink-0 text-white/55 transition-colors duration-300 hover:text-white"
          >
            {noticesCopy.all} →
          </Link>
        </div>

        {loading ? (
          <ul aria-busy="true" aria-label="공지사항 로딩 중">
            {[0, 1, 2].map((row) => (
              <li key={row} className="flex items-center gap-6 border-b border-white/[0.06] py-5">
                <span className="lp-index w-6 text-white/55">--</span>
                <span className="h-3 w-2/3 animate-pulse bg-white/[0.06]" />
              </li>
            ))}
          </ul>
        ) : failed ? (
          <p className="lp-mono py-10 text-white/45">{noticesCopy.error}</p>
        ) : notices.length === 0 ? (
          <p className="lp-mono py-10 text-white/45">{noticesCopy.empty}</p>
        ) : (
          <ul>
            {notices.map((notice, index) => {
              const isOpen = openId === notice.id;
              const panelId = `notice-panel-${notice.id}`;
              return (
                <li key={notice.id} className="border-b border-white/[0.06]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenId(isOpen ? null : notice.id)}
                    className="group grid w-full grid-cols-[2rem_1fr_auto] items-baseline gap-4 py-5 text-left"
                  >
                    <span className="lp-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="lp-keep text-[14px] text-white/75 transition-colors duration-300 group-hover:text-white">
                      {notice.title}
                    </span>
                    <span className="flex items-baseline gap-5">
                      <span className="lp-mono hidden text-white/50 sm:inline">
                        {new Date(notice.createdAt).toLocaleDateString('ko-KR')}
                      </span>
                      <span
                        aria-hidden
                        className={`text-[11px] text-white/50 transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      >
                        ↓
                      </span>
                    </span>
                  </button>
                  <div id={panelId} className="lp-disclosure" data-open={isOpen}>
                    <div>
                      <div className="max-w-[70ch] pb-6 pl-12 text-[13px] leading-relaxed text-white/55 [&_a]:!text-white/80 [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:!text-white">
                        <NoticeHtmlContent html={notice.content} />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
