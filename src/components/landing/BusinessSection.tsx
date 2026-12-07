import { manifestoCopy } from '@/data/siteContent';

/**
 * Asymmetric manifesto: a large English statement on a 4-column field,
 * the Korean narrative on a 6-column field, aligned to the baseline grid.
 */
export default function BusinessSection() {
  const manifestoWords = manifestoCopy.english.split(' ');

  return (
    <section id="vision" className="border-t border-white/[0.08]">
      <div className="lp-shell py-20 md:py-32">
        <div className="mb-14 flex items-center justify-between border-b border-white/[0.08] pb-4 md:mb-20">
          <span className="lp-label">{manifestoCopy.index}</span>
          <span className="lp-label">{manifestoCopy.label}</span>
        </div>

        <div className="grid gap-12 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-4">
            <p className="text-[clamp(1.75rem,3.6vw,3rem)] font-medium leading-[1.18] tracking-[-0.03em] text-[var(--lp-fg)]">
              {manifestoWords.slice(0, -1).join(' ')}{' '}
              <span className="text-white/50">{manifestoWords[manifestoWords.length - 1]}</span>
            </p>
          </div>

          <div className="md:col-span-6 md:col-start-7 lg:col-span-6 lg:col-start-7">
            <p className="lp-body lp-keep">{manifestoCopy.body}</p>
            <p className="lp-label mt-8 text-white/50">{manifestoCopy.footnote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
