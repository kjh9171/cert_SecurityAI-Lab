import { AlertTriangle, ShieldAlert, Clock, CheckCircle } from 'lucide-react'

interface StatsCardProps {
  title: string
  count: number
  deadline?: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  icon: React.ReactNode
}

const severityConfig = {
  critical: { color: 'bg-red-50 text-red-600 border-red-200', badge: 'bg-red-100 text-red-700' },
  high: { color: 'bg-orange-50 text-orange-600 border-orange-200', badge: 'bg-orange-100 text-orange-700' },
  medium: { color: 'bg-yellow-50 text-yellow-600 border-yellow-200', badge: 'bg-yellow-100 text-yellow-700' },
  low: { color: 'bg-blue-50 text-blue-600 border-blue-200', badge: 'bg-blue-100 text-blue-700' }
}

export default function StatsCards({ title, count, deadline, severity, icon }: StatsCardProps) {
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200 hover:border-indigo-300 transition-all duration-200 hover:shadow-md cursor-pointer group">
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg ${severityConfig[severity].color}`}>
          {icon}
        </div>
        {deadline && (
          <span className={`px-2 py-1 rounded-full text-xs font-semibold ${severityConfig[severity].badge}`}>
            조치 기한: {deadline}
          </span>
        )}
      </div>
      
      <h3 className="text-sm font-medium text-slate-600 mb-1">{title}</h3>
      <p className={`text-3xl font-bold ${
        severity === 'critical' ? 'text-red-600' :
        severity === 'high' ? 'text-orange-600' :
        severity === 'medium' ? 'text-yellow-600' : 'text-blue-600'
      }`}>
        {count}
      </p>
      
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span className="flex items-center gap-1 group-hover:text-indigo-600 transition-colors">
          {severity === 'critical' && (
            <AlertTriangle className="w-3 h-3 text-red-500" />
          )}
          {severity === 'high' && (
            <ShieldAlert className="w-3 h-3 text-orange-500" />
          )}
          {severity === 'medium' && (
            <Clock className="w-3 h-3 text-yellow-500" />
          )}
          {severity === 'low' && (
            <CheckCircle className="w-3 h-3 text-blue-500" />
          )}
          {title.toLowerCase().includes('해결') ? '해결률 78%' : '대기 중'}
        </span>
        <span className="text-indigo-600 font-medium group-hover:translate-x-1 transition-transform">
          자세히 →
        </span>
      </div>
    </div>
  )
}
