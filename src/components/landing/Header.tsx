'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Wordmark from './Wordmark';
import { headerCopy, navigation } from '@/data/siteContent';
import { openContactDrawer } from '@/lib/contact-events';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const menuButton = menuButtonRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    // The overlay becomes visible this frame; focus after the browser has
    // applied the visibility change, otherwise focus() is silently ignored.
    const focusTimer = window.setTimeout(() => closeButtonRef.current?.focus(), 80);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !menuRef.current) return;

      const focusable = menuRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', onKey);

    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      menuButton?.focus();
    };
  }, [menuOpen]);

  const handleContact = useCallback(() => {
    setMenuOpen(false);
    openContactDrawer();
  }, []);

  return (
    <header className="lp-header" data-scrolled={scrolled}>
      <div className="lp-shell flex h-[72px] items-center justify-between gap-6">
        <a
          href="#top"
          aria-label="CERT SecurityAI Lab 홈"
          className="text-[var(--lp-fg)] transition-opacity duration-300 hover:opacity-70"
        >
          <Wordmark />
        </a>

        <nav aria-label="주요 섹션" className="hidden items-center gap-9 lg:flex">
          {navigation.map((item) =>
            item.action === 'contact' ? (
              <button
                key={item.label}
                type="button"
                onClick={handleContact}
                className="lp-underline text-[12px] uppercase tracking-[0.12em] text-white/60 transition-colors duration-300 hover:text-white"
              >
                {item.label}
              </button>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="lp-underline text-[12px] uppercase tracking-[0.12em] text-white/60 transition-colors duration-300 hover:text-white"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        <div className="hidden items-center gap-7 lg:flex">
          <a
            href={headerCopy.accessHref}
            className="lp-underline text-[12px] text-white/55 transition-colors duration-300 hover:text-white"
          >
            {headerCopy.login}
          </a>
          <button type="button" onClick={handleContact} className="lp-btn group py-3 text-[12px]">
            <span>{headerCopy.cta}</span>
            <span aria-hidden className="lp-arrow text-[13px] leading-none">
              →
            </span>
          </button>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          className="lp-mono text-[11px] text-white/70 transition-colors hover:text-white lg:hidden"
        >
          {headerCopy.menu}
        </button>
      </div>

      {/* Mobile menu: full-bleed, typographic, no cards. */}
      <div
        ref={menuRef}
        id="landing-mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="모바일 메뉴"
        aria-hidden={!menuOpen}
        className={`fixed inset-0 z-[60] bg-[#09090b] transition-[opacity,visibility] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden ${
          menuOpen ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        <div className="lp-shell flex h-[72px] items-center justify-between">
          <Wordmark />
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setMenuOpen(false)}
            className="lp-mono text-[11px] text-white/70 transition-colors hover:text-white"
          >
            {headerCopy.close} ×
          </button>
        </div>

        <nav aria-label="모바일 메뉴" className="lp-shell mt-10 flex flex-col">
          {navigation.map((item, index) => {
            const rowClass =
              'group flex items-baseline justify-between border-t border-white/10 py-6 text-left text-[clamp(1.75rem,8vw,2.5rem)] font-medium tracking-[-0.03em] text-[var(--lp-fg)]';
            const inner = (
              <>
                <span className="lp-keep">{item.label}</span>
                <span className="lp-index">{String(index + 1).padStart(2, '0')}</span>
              </>
            );
            return item.action === 'contact' ? (
              <button key={item.label} type="button" onClick={handleContact} className={rowClass}>
                {inner}
              </button>
            ) : (
              <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)} className={rowClass}>
                {inner}
              </a>
            );
          })}
        </nav>

        <div className="lp-shell mt-12 flex items-center justify-between border-t border-white/10 pt-6">
          <a
            href={headerCopy.accessHref}
            onClick={() => setMenuOpen(false)}
            className="lp-mono text-white/60 transition-colors hover:text-white"
          >
            {headerCopy.login}
          </a>
          <button
            type="button"
            onClick={handleContact}
            className="lp-mono text-white/60 transition-colors hover:text-white"
          >
            {headerCopy.cta} →
          </button>
        </div>
      </div>
    </header>
  );
}
