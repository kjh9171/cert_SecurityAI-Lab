// Dashboard skeleton loading screen — shown immediately during page/js bundle load
export default function DashboardLoading() {
  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1500px] space-y-6">
        {/* Header skeleton */}
        <header className="space-y-4 border-b border-white/[0.08] pb-6">
          <div className="h-2.5 w-44 skeleton" />
          <div className="flex flex-wrap items-center gap-3">
            <div className="h-7 w-36 skeleton" />
            <div className="h-4 w-56 skeleton" />
          </div>
        </header>

        {/* Row 1: Score + Severity Cards */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Score card */}
          <div className="border border-white/[0.08] bg-[#111114] p-5">
            <div className="mb-4 h-2.5 w-28 skeleton" />
            <div className="flex items-center justify-between gap-4">
              <div className="space-y-3">
                <div className="h-9 w-24 skeleton" />
                <div className="h-6 w-32 skeleton" />
              </div>
              <div className="h-24 w-24 shrink-0 skeleton" />
            </div>
          </div>

          {/* Severity cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="border border-white/[0.08] bg-[#111114] p-4">
                <div className="mb-3 h-2.5 w-12 skeleton" />
                <div className="mb-3 h-7 w-16 skeleton" />
                <div className="h-2.5 w-full skeleton" />
              </div>
            ))}
          </div>
        </div>

        {/* Row 2: Trend + Gap Analysis */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="border border-white/[0.08] bg-[#111114] p-5 lg:col-span-5">
            <div className="mb-4 h-2.5 w-32 skeleton" />
            {[...Array(6)].map((_, i) => (
              <div key={i} className="mb-3 flex items-center gap-3">
                <div className="h-2.5 w-10 skeleton" />
                <div className="h-4 flex-1 skeleton" />
                <div className="h-2.5 w-8 skeleton" />
              </div>
            ))}
          </div>
          <div className="border border-white/[0.08] bg-[#111114] p-5 lg:col-span-7">
            <div className="mb-4 h-2.5 w-44 skeleton" />
            <div className="mb-6 h-3 w-full skeleton" />
            <div className="mb-4 flex items-center gap-6">
              <div className="h-20 w-20 shrink-0 skeleton" />
              <div className="grid flex-1 grid-cols-2 gap-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-14 skeleton" />
                ))}
              </div>
            </div>
            <div className="h-20 skeleton" />
          </div>
        </div>

        {/* Row 3: Asset Health + Compliance + Timeline */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="border border-white/[0.08] bg-[#111114] p-5">
              <div className="mb-4 h-2.5 w-24 skeleton" />
              {[...Array(3)].map((_, j) => (
                <div key={j} className="mb-3 flex items-center gap-3">
                  <div className="h-7 w-7 shrink-0 skeleton" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-3/4 skeleton" />
                    <div className="h-2 w-1/2 skeleton" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
