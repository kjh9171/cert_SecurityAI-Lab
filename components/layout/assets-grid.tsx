import { Shield, CheckCircle, Clock, AlertTriangle } from 'lucide-react'

interface AssetStatusProps {
  name: string
  type: string
  status: 'scanned' | 'new' | 'alert'
  lastScan: string
  nextScan?: string
  compliance: number
  issues?: number
}

const statusConfig = {
  scanned: { 
    color: 'bg-emerald-500', 
    text: 'text-emerald-600', 
    icon: CheckCircle, 
    label: '스캔 완료' 
  },
  new: { 
    color: 'bg-blue-500', 
    text: 'text-blue-600', 
    icon: Shield, 
    label: '새 자산' 
  },
  alert: { 
    color: 'bg-red-500', 
    text: 'text-red-600', 
    icon: AlertTriangle, 
    label: '주의 사항' 
  }
}

export default function AssetsGrid() {
  const assets = [
    {
      name: 'webapp-prod-01.주서트.com',
      type: 'Web Application',
      status: 'scanned' as const,
      lastScan: '2024-11-25 14:30',
      nextScan: '2024-12-02 02:00',
      compliance: 78,
      issues: 3
    },
    {
      name: 'db-primary.주서트.com',
      type: 'Database Server',
      status: 'scanned' as const,
      lastScan: '2024-11-25 14:30',
      nextScan: '2024-12-02 02:00',
      compliance: 82,
      issues: 2
    },
    {
      name: 'cdn-edge-01.주서트.com',
      type: 'Content Delivery Network',
      status: 'scanned' as const,
      lastScan: '2024-11-25 14:30',
      nextScan: '2024-12-02 02:00',
      compliance: 91,
      issues: 0
    },
    {
      name: 'app-cluster-01.주서트.com',
      type: 'Application Cluster',
      status: 'scanned' as const,
      lastScan: '2024-11-25 14:30',
      nextScan: '2024-12-02 02:00',
      compliance: 65,
      issues: 5
    },
    {
      name: 'worker-node-01.주서트.com',
      type: 'Background Worker',
      status: 'new' as const,
      lastScan: '미 스캔',
      nextScan: '-',
      compliance: 0,
      issues: 0
    }
  ]

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-700 mb-4 flex items-center gap-2">
        <Shield className="w-5 h-5 text-indigo-600" />
        자산 관리 (총 5 개)
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {assets.map((asset, index) => {
          const config = statusConfig[asset.status]
          const Icon = config.icon

          return (
            <div 
              key={index}
              className={`bg-white rounded-xl p-4 border-2 shadow-sm hover:shadow-md transition-all duration-200 ${
                asset.status === 'scanned' ? 'border-slate-200 hover:border-indigo-300' :
                asset.status === 'new' ? 'border-blue-300 bg-blue-50/50' :
                'border-red-300 bg-red-50/50'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-xs text-slate-500 mb-1">{asset.type}</p>
                  <h4 className={`text-sm font-semibold truncate ${
                    asset.status === 'scanned' ? 'text-slate-800' :
                    asset.status === 'new' ? 'text-blue-700' : 'text-red-700'
                  }`} title={asset.name}>
                    {asset.name}
                  </h4>
                </div>
                <div className={`p-2 rounded-lg ${
                  asset.status === 'scanned' ? 'bg-slate-100 text-slate-600' :
                  asset.status === 'new' ? 'bg-blue-200 text-blue-700' :
                  'bg-red-200 text-red-700'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">최종 스캔</span>
                  <span className={`font-medium ${
                    asset.lastScan === '미 스캔' ? 'text-slate-400' : 'text-slate-700'
                  }`}>
                    {asset.lastScan}
                  </span>
                </div>

                {asset.nextScan && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">다음 스캔</span>
                    <span className="font-medium text-indigo-600">{asset.nextScan}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">ISMS-P 진행률</span>
                    <span className="text-sm font-semibold text-indigo-600">{asset.compliance}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div 
                      className="bg-indigo-500 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${asset.compliance}%` }}
                    />
                  </div>
                </div>

                {asset.issues > 0 && (
                  <div className="flex items-center gap-1 text-xs text-red-600 pt-1">
                    <AlertTriangle className="w-3 h-3" />
                    <span>{asset.issues}个问题待解决</span>
                  </div>
                )}
              </div>

              {asset.status === 'new' && (
                <button className="mt-3 w-full py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition-colors">
                  스캔 시작
                </button>
              )}

              {asset.status === 'scanned' && (
                <a 
                  href={`/dashboard/assets/${asset.name.replace(/\./g, '_').replace(/-/g, '_')}`}
                  className="mt-3 block w-full py-1.5 bg-slate-100 text-slate-700 text-xs font-medium rounded-lg hover:bg-slate-200 transition-colors text-center"
                >
                  asset 상세 보기
                </a>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-100">
        <p className="text-xs text-emerald-800 leading-relaxed">
          ✅ 총 4 개 자산에서 스캔이 완료되었습니다. 다음 정기 스캔은 2024 년 12 월 2 일 예정입니다.
        </p>
      </div>
    </div>
  )
}
