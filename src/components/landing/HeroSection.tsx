import Link from '@/lib/router-link';
import { heroCopy } from '@/data/siteContent';

/**
 * Technical-drawing backdrop. Deliberately hand-composed: an offset circle,
 * a crosshair, tick marks and small annotations. No gradients, no glow.
 */
function HeroDiagram() {
  const ticks = Array.from({ length: 72 }, (_, index) => index);

  return (
    <svg
      aria-hidden
      viewBox="0 0 800 800"
      className="pointer-events-none absolute -right-[26%] top-[6%] hidden h-auto w-[min(92vw,900px)] text-white/50 md:block lg:-right-[16%]"
      fill="none"
    >
      <g stroke="currentColor" strokeWidth="1" opacity="0.55">
        <circle cx="400" cy="400" r="360" opacity="0.35" />
        <circle cx="400" cy="400" r="248" opacity="0.25" strokeDasharray="1 7" />
        <circle cx="400" cy="400" r="120" opacity="0.2" />
        <line x1="0" y1="400" x2="800" y2="400" opacity="0.18" />
        <line x1="400" y1="0" x2="400" y2="800" opacity="0.18" />
        {ticks.map((tick) => (
          <line
            key={tick}
            x1="400"
            y1="40"
            x2="400"
            y2={tick % 6 === 0 ? '22' : '30'}
            transform={`rotate(${tick * 5} 400 400)`}
          />
        ))}
      </g>

      <g stroke="currentColor" strokeWidth="1" opacity="0.45">
        <rect x="584" y="216" width="56" height="56" />
        <rect x="160" y="528" width="24" height="24" />
        <line x1="612" y1="192" x2="612" y2="216" />
        <line x1="612" y1="272" x2="612" y2="296" />
      </g>

      <g className="font-mono" fill="currentColor" fontSize="9" letterSpacing="2.4">
        <text x="602" y="204">NODE 01</text>
        <text x="70" y="120">FIG. 01</text>
        <text x="70" y="136" opacity="0.6">SIGNAL / SURFACE</text>
        <text x="632" y="348">SEC/TRACE</text>
        <text x="286" y="700">SCALE 1:100</text>
      </g>

      <g stroke="currentColor" strokeWidth="1" opacity="0.5">
        <line x1="200" y1="400" x2="220" y2="400" />
        <line x1="580" y1="400" x2="600" y2="400" />
        <line x1="400" y1="200" x2="400" y2="220" />
        <line x1="400" y1="580" x2="400" y2="600" />
      </g>
    </svg>
  );
}

export default function HeroSection() {
  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-[72px]">
      <HeroDiagram />

      <div className="lp-shell relative z-10 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] py-4">
          <span className="lp-label text-white/50">{heroCopy.meta.left}</span>
          <span className="lp-label hidden text-white/50 sm:block">{heroCopy.meta.right}</span>
        </div>

        <div className="flex flex-1 items-center py-16 md:py-24">
          <div className="w-full max-w-[1120px]">
            <p className="lp-mono mb-8 flex items-center gap-3 text-white/55 md:mb-10">
              <span aria-hidden className="inline-block h-[3px] w-[3px] bg-white/70" />
              {heroCopy.overline}
            </p>

            <h1 className="lp-display lp-keep text-[var(--lp-fg)]">
              {heroCopy.titleLines.map((line, index) => (
                <span key={line} className={`block ${index === 1 ? 'md:pl-[9vw]' : ''}`}>
                  {line}
                </span>
              ))}
            </h1>

            <div className="mt-10 flex flex-col gap-9 md:mt-14 md:flex-row md:items-end md:justify-between">
              <p className="lp-body lp-keep max-w-[540px]">{heroCopy.description}</p>

              <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                <Link
                  href={heroCopy.primaryCta.href}
                  className="group inline-flex items-center gap-3 border-b border-white/40 pb-2 text-[13px] font-medium text-white transition-colors duration-300 hover:border-white"
                >
                  {heroCopy.primaryCta.label}
                  <span aria-hidden className="lp-arrow text-[14px] leading-none">
                    →
                  </span>
                </Link>
                <Link
                  href={heroCopy.secondaryCta.href}
                  className="lp-underline text-[12px] uppercase tracking-[0.12em] text-white/50 transition-colors duration-300 hover:text-white"
                >
                  {heroCopy.secondaryCta.label} ↗
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.08]">
          <div className="grid grid-cols-2 md:grid-cols-4">
            {heroCopy.domains.map((domain, index) => (
              <div
                key={domain.index}
                className={[
                  'flex flex-col gap-2 py-6 md:py-8',
                  index % 2 === 1 ? 'border-l border-white/[0.08] pl-5 md:pl-6' : '',
                  index >= 2 ? 'border-t border-white/[0.08] md:border-t-0' : '',
                  index === 2 ? 'md:border-l md:pl-6' : '',
                  index === 1 ? 'md:border-l' : '',
                  index === 0 ? 'md:pl-0' : '',
                  index === 3 ? 'md:border-l' : '',
                ].join(' ')}
              >
                <span className="lp-index">{domain.index}</span>
                <span className="lp-keep text-[13px] text-white/85">{domain.ko}</span>
                <span className="lp-label text-white/50">{domain.en}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <span className="lp-vertical lp-label absolute right-5 top-1/2 hidden -translate-y-1/2 text-white/55 lg:block">
        {heroCopy.meta.side}
      </span>
    </section>
  );
}
