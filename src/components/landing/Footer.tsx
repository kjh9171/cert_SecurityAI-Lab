'use client';

import Link from '@/lib/router-link';
import Wordmark from './Wordmark';
import { ctaCopy, footerCopy, type FooterLink } from '@/data/siteContent';
import { openContactDrawer } from '@/lib/contact-events';

function FooterLinkRow({ link }: { link: FooterLink }) {
  const className = 'text-[12px] text-white/55 transition-colors duration-300 hover:text-white';

  if (link.action === 'contact') {
    return (
      <button type="button" onClick={openContactDrawer} className={`${className} text-left`}>
        {link.label}
      </button>
    );
  }

  if (link.href?.startsWith('mailto:')) {
    return (
      <a href={link.href} className={className}>
        {link.label}
      </a>
    );
  }

  if (link.href?.startsWith('#')) {
    return (
      <a href={link.href} className={className}>
        {link.label}
      </a>
    );
  }

  return (
    <Link href={link.href ?? '/'} className={className}>
      {link.label}
    </Link>
  );
}

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer id="contact" className="scroll-mt-[72px]">
      {/* Closing statement on paper: the one tonal inversion of the page. */}
      <div className="lp-paper">
        <div className="lp-shell py-20 md:py-28">
          <div className="flex items-center justify-between border-b border-black/15 pb-4">
            <span className="lp-label text-black/60">(CONTACT)</span>
            <span className="lp-label text-black/60">OPEN FOR PROPOSALS</span>
          </div>

          <div className="mt-12 grid gap-10 md:mt-16 md:grid-cols-12 md:items-end">
            <h2 className="text-[clamp(2.75rem,7vw,6.5rem)] font-medium leading-[0.95] tracking-[-0.045em] text-[var(--lp-ink)] md:col-span-8">
              Trust,
              <br />
              documented.
            </h2>

            <div className="md:col-span-4">
              <p className="lp-keep text-[15px] leading-relaxed text-black/60">{ctaCopy.korean}</p>
              <button
                type="button"
                onClick={openContactDrawer}
                className="group mt-8 inline-flex items-center gap-3 border-b border-black/30 pb-2 text-[13px] font-medium text-[var(--lp-ink)] transition-colors duration-300 hover:border-black"
              >
                {ctaCopy.button}
                <span aria-hidden className="lp-arrow text-[14px] leading-none">→</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="lp-shell pt-14 md:pt-20">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <Wordmark />
            <p className="lp-keep mt-5 max-w-[30ch] text-[12px] leading-relaxed text-white/50">
              {footerCopy.statement}
            </p>
            <a
              href={`mailto:${ctaCopy.email}`}
              className="lp-underline mt-8 inline-block text-[12px] text-white/50 transition-colors hover:text-white"
            >
              {ctaCopy.email}
            </a>
            <p className="lp-mono mt-4 text-white/55">{footerCopy.hours}</p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 md:col-span-7">
            {footerCopy.columns.map((column) => (
              <div key={column.title}>
                <h3 className="lp-label mb-4 text-white/50">{column.title}</h3>
                <ul className="space-y-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterLinkRow link={link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-white/[0.08] py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="lp-mono text-white/50">© {year} CERT SecurityAI Lab</p>
          <p className="lp-mono text-white/55">
            {footerCopy.meta} / {footerCopy.rights}
          </p>
        </div>
      </div>

      {/* Oversized, clipped wordmark: a sign-off, not a logo lockup. */}
      <div aria-hidden className="overflow-hidden pt-4">
        <div className="lp-shell">
          <span className="block translate-y-[18%] text-[clamp(6rem,22vw,20rem)] font-semibold leading-[0.72] tracking-[-0.07em] text-transparent [-webkit-text-stroke:1px_rgba(255,255,255,0.14)]">
            CERT
          </span>
        </div>
      </div>
    </footer>
  );
}
