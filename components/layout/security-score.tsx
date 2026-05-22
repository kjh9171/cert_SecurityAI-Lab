import { Shield, TrendingUp } from 'lucide-react'

interface SecurityScoreProps {
  score: number
  trend: number
  lastUpdated: string
}

export default function SecurityScore({ score, trend, lastUpdated }: SecurityScoreProps) {
  const getScoreColor = (s: number): string => {
    if (s >= 90) return 'text-emerald-500'
    if (s >= 75) return 'text-teal-500'
    if (s >= 60) return 'text-amber-500'
    return 'text-red-500'
  }

  const getScoreBg = (s: number): string => {
    if (s >= 90) return 'bg-emerald-500'
    if (s >= 75) return 'bg-teal-500'
    if (s >= 60) return 'bg-amber-500'
    return 'bg-red-500'
  }

  const getScoreRing = (s: number): string => {
    if (s >= 90) return 'stroke-emerald-500'
    if (s >= 75) return 'stroke-teal-500'
    if (s >= 60) return 'stroke-amber-500'
    return 'stroke-red-500'
  }

  const radius = 120
  const circumference = 2 * Math.PI * radius
  const progress = (score / 100) * circumference
  
  const trendColor = trend >= 0 ? 'text-emerald-500' : 'text-red-500'

  return (
    <div className="bg-white rounded-3xl shadow-sm border-2 border-slate-200 p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-700 flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            보안 점수
          </h2>
          <p className="text-sm text-slate-500 mt-1">종합 보안 상태</p>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-400">최종 업데이트</span>
          <p className="text-sm font-medium text-slate-600">{lastUpdated}</p>
        </div>
      </div>

      <div className="flex items-center gap-8">
        <div className="relative flex items-center justify-center">
          <svg width="240" height="240" className="transform -rotate-90">
            <circle
              cx="120"
              cy="120"
              r={radius}
              stroke="#f1f5f9"
              strokeWidth="20"
              fill="none"
            />
            <circle
              cx="120"
              cy="120"
              r={radius}
              className={`${getScoreRing(score)} transition-all duration-500 ease-out`}
              strokeWidth="20"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - progress}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className={`text-6xl font-bold ${getScoreColor(score)}`}>{score}</span>
            <span className="text-sm text-slate-400 mt-1">/100</span>
          </div>
        </div>

        <div className="flex-1 space-y-4">
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-600">전주 대비</span>
              <div className={`flex items-center gap-1 font-semibold ${trendColor}`}>
                {trend >= 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingUp className="w-4 h-4 rotate-180" />
                )}
                <span>{Math.abs(trend)}점</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-100">
              <p className="text-xs text-emerald-600 font-medium">강점</p>
              <p className="text-sm text-emerald-700 mt-1">취약점 해결률 85%</p>
            </div>
            <div className="bg-amber-50 rounded-lg p-3 border border-amber-100">
              <p className="text-xs text-amber-600 font-medium">개선 필요</p>
              <p className="text-sm text-amber-700 mt-1">치명적 취약점 3 개</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-sm">
        <span className="text-slate-500">보안 등급: <span className="font-semibold text-indigo-600">B+</span></span>
        <a 
          href="/dashboard/vulnerabilities" 
          className="text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1"
        >
          취약점 상세 보기 →
        </a>
      </div>
    </div>
  )
}
