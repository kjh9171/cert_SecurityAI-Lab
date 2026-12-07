'use client';

import { useState } from 'react';
import Link from '@/lib/router-link';
import { pillars, solutionsCopy } from '@/data/siteContent';

/**
 * One-open-at-a-time list on hairline rules. Hover only accents the row border
 * and nudges the arrow; nothing lifts, scales or glows.
 */
export default function SolutionsSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="solutions" className="border-t border-white/[0.08]">
      <div className="lp-shell py-20 md:py-32">
        <div className="mb-14 flex items-center justify-between border-b border-white/[0.08] pb-4 md:mb-20">
          <span className="lp-label">{solutionsCopy.index}</span>
          <span className="lp-label">{solutionsCopy.label}</span>
        </div>

        <div className="grid gap-10 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-7">
            <h2 className="lp-title lp-keep max-w-[18ch] text-[var(--lp-fg)]">{solutionsCopy.title}</h2>
          </div>
          <div className="md:col-span-5 md:pt-2">
            <p className="lp-body lp-keep text-[0.9375rem]">{solutionsCopy.body}</p>
          </div>
        </div>

        <div className="mt-16 md:mt-24">
          {pillars.map((pillar, index) => {
            const isOpen = openIndex === index;
            const panelId = `pillar-panel-${pillar.index}`;
            const buttonId = `pillar-button-${pillar.index}`;

            return (
              <div key={pillar.index} className="border-t border-white/[0.08] last:border-b">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className="group w-full py-7 text-left md:grid md:grid-cols-[3.5rem_9rem_1fr_auto] md:items-baseline md:gap-8 md:py-9"
                  >
                    <div className="flex items-baseline gap-4 md:contents">
                      <span className="lp-index shrink-0 md:col-start-1 md:row-start-1">{pillar.index}</span>

                      <span className="lp-label mr-auto text-white/50 md:col-start-2 md:row-start-1 md:mr-0 md:block">
                        {pillar.category}
                      </span>

                      <span
                        aria-hidden
                        className={`shrink-0 text-lg leading-none text-white/50 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:col-start-4 md:row-start-1 ${
                          isOpen ? 'rotate-180 text-white/70' : 'group-hover:translate-y-0.5 group-hover:text-white'
                        }`}
                      >
                        ↓
                      </span>
                    </div>

                    <span
                      className={`mt-3 block text-[clamp(1.25rem,2.4vw,1.75rem)] font-medium tracking-[-0.02em] transition-colors duration-300 md:col-start-3 md:row-start-1 md:mt-0 ${
                        isOpen ? 'text-[var(--lp-fg)]' : 'text-white/70 group-hover:text-[var(--lp-fg)]'
                      }`}
                    >
                      <span className="lp-keep">{pillar.title}</span>
                    </span>
                  </button>
                </h3>

                <div id={panelId} role="region" aria-labelledby={buttonId} className="lp-disclosure" data-open={isOpen}>
                  <div>
                    <div className="grid gap-6 pb-9 md:grid-cols-[3.5rem_9rem_1fr_auto] md:gap-8">
                      <span aria-hidden className="hidden md:block" />
                      <span aria-hidden className="hidden md:block" />
                      <div>
                        <p className="lp-keep max-w-[62ch] text-[15px] leading-relaxed text-[var(--lp-muted)]">
                          {pillar.summary}
                        </p>
                        <p className="lp-keep mt-3 max-w-[62ch] text-[13px] leading-relaxed text-white/50">
                          {pillar.detail}
                        </p>
                        <Link
                          href={pillar.href}
                          className="group mt-5 inline-flex items-center gap-2 border-b border-white/20 pb-1 text-[12px] text-white/60 transition-colors duration-300 hover:border-white/60 hover:text-white"
                        >
                          {solutionsCopy.viewMore}
                          <span aria-hidden className="lp-arrow">→</span>
                        </Link>
                      </div>
                      <span aria-hidden />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
