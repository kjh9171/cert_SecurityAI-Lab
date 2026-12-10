'use client';
import { useState, useEffect } from 'react';

/**
 * Shared component for rendering notice HTML content with DOMPurify XSS sanitization.
 * Renders immediately (SSR-safe) then sanitizes client-side via dynamic import.
 */
export function NoticeHtmlContent({ html }: { html: string }) {
  const [safeHtml, setSafeHtml] = useState('');

  useEffect(() => {
    let cancelled = false;
    import('dompurify').then((m) => {
      if (!cancelled) {
        setSafeHtml(m.default.sanitize(html));
      }
    }).catch(() => {
      // DOMPurify 로드 실패 시 태그를 제거한 텍스트만 노출한다 (fail-safe)
      if (!cancelled) {
        setSafeHtml(html.replace(/<[^>]*>/g, ''));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [html]);

  return (
    <div
      className="break-keep leading-relaxed text-[#666666] [&_a]:text-[#1a1a1a] [&_a]:underline [&_a]:hover:text-[#03c75a]/70 [&_h1]:text-xl [&_h1]:font-medium [&_h1]:text-[#1a1a1a] [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-[#1a1a1a] [&_h3]:text-base [&_h3]:font-medium [&_h3]:text-[#1a1a1a] [&_strong]:text-[#1a1a1a] [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
