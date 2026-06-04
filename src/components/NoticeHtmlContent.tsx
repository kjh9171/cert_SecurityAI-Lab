'use client';
import { useState, useEffect } from 'react';

/**
 * Shared component for rendering notice HTML content with DOMPurify XSS sanitization.
 * Renders immediately (SSR-safe) then sanitizes client-side via dynamic import.
 */
export function NoticeHtmlContent({ html }: { html: string }) {
  const [safeHtml, setSafeHtml] = useState(html);

  useEffect(() => {
    let cancelled = false;
    import('dompurify').then((m) => {
      if (!cancelled) {
        setSafeHtml(m.default.sanitize(html));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [html]);

  return (
    <div
      className="text-slate-300 leading-relaxed [&_a]:text-cyan-400 [&_a]:underline [&_a]:hover:text-cyan-300 [&_h1]:text-white [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-white [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-white [&_h3]:text-base [&_h3]:font-bold [&_strong]:text-white [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mb-1"
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
