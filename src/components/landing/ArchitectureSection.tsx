import { architectureCopy, architectureSteps } from '@/data/siteContent';

/**
 * Inverted editorial band. Numbered spec sheet instead of a step-card grid.
 */
export default function ArchitectureSection() {
  return (
    <section id="architecture" className="lp-paper">
      <div className="lp-shell py-20 md:py-32">
        <div className="mb-14 flex items-center justify-between border-b border-black/15 pb-4 md:mb-20">
          <span className="lp-label text-black/60">{architectureCopy.index}</span>
          <span className="lp-label text-black/60">{architectureCopy.label}</span>
        </div>

        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-7">
            <h2 className="lp-title lp-keep max-w-[16ch] text-[var(--lp-ink)]">{architectureCopy.title}</h2>
          </div>
          <div className="md:col-span-5 md:pt-2">
            <p className="lp-keep text-[15px] leading-[1.75] text-black/60 md:text-base">{architectureCopy.body}</p>
            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
              {architectureCopy.specs.map((spec) => (
                <li key={spec} className="lp-label text-black/60">
                  {spec}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <ol className="mt-16 grid grid-cols-1 border-t border-black/15 sm:grid-cols-2 md:mt-24 lg:grid-cols-3">
          {architectureSteps.map((step) => (
            <li
              key={step.index}
              className="group flex flex-col gap-3 border-b border-black/15 py-7 pr-6 transition-colors duration-300 sm:odd:border-r sm:odd:pr-8 sm:even:pl-8 lg:border-r lg:px-8 lg:first:pl-0 lg:[&:nth-child(3n)]:border-r-0 lg:[&:nth-child(3n)]:pr-0"
            >
              <div className="flex items-baseline justify-between">
                <span className="lp-index text-black/60">{step.index}</span>
                <span className="lp-label text-black/60">{step.english}</span>
              </div>
              <h3 className="lp-keep text-[17px] font-medium tracking-[-0.015em] text-[var(--lp-ink)]">
                {step.title}
              </h3>
              <p className="lp-keep max-w-[34ch] text-[13.5px] leading-relaxed text-black/60">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
