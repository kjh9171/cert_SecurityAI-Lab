import { Shield, FileCheck } from 'lucide-react'

interface ComplianceCardProps {
  name: string
  progress: number
  status: 'in-progress' | 'completed'
  nextAudit?: string
}

export default function ComplianceCards({ name, progress, status, nextAudit }: ComplianceCardProps) {
  const getStatusColor = (): string => {
    if (status === 'completed') return 'bg-emerald-500'
    if (progress >= 80) return 'bg-indigo-500'
    if (progress >= 50) return 'bg-yellow-500'
    return 'bg-slate-300'
  }

  const getProgressColor = (): string => {
    if (status === 'completed') return 'bg-emerald-500'
    if (progress >= 80) return 'bg-indigo-500'
    if (progress >= 50) return 'bg-yellow-500'
    return 'bg-slate-300'
  }

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-200 hover:border-indigo-300 transition-all duration-200">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {status === 'completed' ? (
            <FileCheck className="w-5 h-5 text-emerald-600" />
          ) : (
            <Shield className="w-5 h-5 text-indigo-600" />
          )}
          <span className="text-sm font-semibold text-slate-700">{name}</span>
        </div>

        {nextAudit && (
          <span className="text-xs text-slate-500">다음 감사: {nextAudit}</span>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-600">준수 상태</span>
          <span className={`font-semibold ${
            progress >= 90 ? 'text-emerald-600' :
            progress >= 70 ? 'text-indigo-600' :
            progress >= 50 ? 'text-yellow-600' : 'text-slate-600'
          }`}>
            {progress}%
          </span>
        </div>

        <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
          <div 
            className={`h-2 rounded-full transition-all duration-500 ${getProgressColor()}`}
            style={{ width: `${progress}%` }}
          />
        </div>

        {status === 'completed' && (
          <div className="mt-3 p-2 bg-emerald-50 rounded-lg border border-emerald-100">
            <p className="text-xs text-emerald-700 leading-relaxed">
              ✅ 인증 유지 중 • 다음 재인증: {nextAudit}
            </p>
          </div>
        )}

        {status === 'in-progress' && (
          <div className="mt-3 p-2 bg-indigo-50 rounded-lg border border-indigo-100">
            <p className="text-xs text-indigo-700 leading-relaxed">
              📋 진행 중 • 목표: {progress >= 80 ? '인증 획득' : '80% 달성'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
