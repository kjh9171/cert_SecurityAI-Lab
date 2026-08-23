'use client';

export function AuthBackground() {
  return (
    <div aria-hidden className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
      <div className="absolute inset-0 bg-[#080B11]" />
      <div
        className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-indigo-600/15 blur-[110px]"
        style={{ animation: 'blob-drift 18s ease-in-out infinite' }}
      />
      <div
        className="absolute top-1/3 -right-32 w-[520px] h-[520px] rounded-full bg-cyan-500/12 blur-[120px]"
        style={{ animation: 'blob-drift 22s ease-in-out infinite reverse' }}
      />
      <div
        className="absolute -bottom-20 left-1/4 w-[420px] h-[420px] rounded-full bg-blue-600/12 blur-[100px]"
        style={{ animation: 'blob-drift 26s ease-in-out infinite', animationDelay: '-8s' }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_40%,rgba(8,11,17,0.7)_100%)]" />
    </div>
  );
}
