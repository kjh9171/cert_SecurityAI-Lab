// Dashboard skeleton loading screen — shown immediately during page/js bundle load
export default function DashboardLoading() {
  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header skeleton */}
        <header className="border-b border-gray-800 pb-6">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-slate-700 animate-pulse" />
            <div className="h-3 w-44 bg-slate-800 rounded animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="h-8 w-36 bg-slate-800 rounded-lg animate-pulse" />
            <div className="h-5 w-56 bg-slate-800/50 rounded animate-pulse" />
          </div>
        </header>

        {/* Row 1: Score + Severity Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Score ring card */}
          <div className="bg-[#111827] rounded-2xl p-5 border border-gray-800">
            <div className="h-3 w-28 bg-slate-800 rounded animate-pulse mb-4" />
            <div className="flex items-center justify-between">
              <div className="space-y-3">
                <div className="h-10 w-24 bg-slate-800 rounded animate-pulse" />
                <div className="h-8 w-32 bg-slate-800/50 rounded animate-pulse" />
              </div>
              <div className="w-28 h-28 rounded-full bg-slate-800 animate-pulse" />
            </div>
          </div>

          {/* Severity cards */}
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-slate-800/40 border border-slate-700/40 rounded-2xl p-4">
                <div className="h-3 w-12 bg-slate-700 rounded animate-pulse mb-3" />
                <div className="h-8 w-16 bg-slate-700 rounded animate-pulse mb-3" />
                <div className="h-3 w-full bg-slate-700/50 rounded animate-pulse" />
              </div>
            ))}
          </div>
        </div>

        {/* Row 2: Trend + Gap Analysis */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 bg-[#111827] rounded-2xl p-5 border border-gray-800">
            <div className="h-3 w-32 bg-slate-800 rounded animate-pulse mb-4" />
            {[...Array(6)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 mb-3">
                <div className="h-3 w-10 bg-slate-800 rounded animate-pulse" />
                <div className="flex-1 h-5 bg-slate-800 rounded-md animate-pulse" />
                <div className="h-3 w-8 bg-slate-800 rounded animate-pulse" />
              </div>
            ))}
          </div>
          <div className="lg:col-span-7 bg-[#111827] rounded-2xl p-5 border border-gray-800">
            <div className="h-3 w-44 bg-slate-800 rounded animate-pulse mb-4" />
            <div className="h-4 w-full bg-slate-800 rounded animate-pulse mb-6" />
            <div className="flex items-center gap-6 mb-4">
              <div className="w-24 h-24 rounded-full bg-slate-800 animate-pulse" />
              <div className="flex-1 grid grid-cols-2 gap-2">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-16 bg-slate-800 rounded-lg animate-pulse" />
                ))}
              </div>
            </div>
            <div className="h-24 bg-slate-800 rounded-xl animate-pulse" />
          </div>
        </div>

        {/* Row 3: Asset Health + Compliance + Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="bg-[#111827] rounded-2xl p-5 border border-gray-800">
              <div className="h-3 w-24 bg-slate-800 rounded animate-pulse mb-4" />
              {[...Array(3)].map((_, j) => (
                <div key={j} className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 bg-slate-800 rounded-lg animate-pulse" />
                  <div className="flex-1 space-y-1">
                    <div className="h-3 w-3/4 bg-slate-800 rounded animate-pulse" />
                    <div className="h-2 w-1/2 bg-slate-800/50 rounded animate-pulse" />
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
