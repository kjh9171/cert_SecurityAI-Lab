'use client';

export function AuthBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute inset-0 bg-[#09090b]" />
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '96px 96px',
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-white/10" />
      <div className="absolute inset-y-0 left-[12%] hidden w-px bg-white/[0.06] md:block" />
      <div className="absolute inset-y-0 right-[12%] hidden w-px bg-white/[0.06] md:block" />
    </div>
  );
}
