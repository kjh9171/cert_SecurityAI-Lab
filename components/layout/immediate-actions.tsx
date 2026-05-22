import { ShieldAlert, Server, Database, Globe } from 'lucide-react'

const severityColors = {
  critical: 'bg-red-100 text-red-700 border-red-300',
  high: 'bg-orange-100 text-orange-700 border-orange-300',
  medium: 'bg-yellow-100 text-yellow-700 border-yellow-300'
}

export default function ImmediateActions() {
  const actions = [
    { title: 'Apache Struts 취약점 (RCE)', asset: 'webapp-prod-01.주شرات.com', risk: '원격 코드 실행 가능 - 전체 시스템 침해 위험', severity: 'critical' as const, cve: 'CVE-2024-28901' },
    { title: 'MySQL 인메모리 디스크 플러그인 취약점', asset: 'db-primary.주شرت.com', risk: 'SQL 인젝션 및 데이터 유출 위험', severity: 'critical' as const, cve: 'CVE-2023-28296' },
    { title: 'Nginx 버전 정보_disclosure', asset: 'cdn-edge-01.주شرت.com', risk: '버전 정보 노출로 타겟팅 공격 가능', severity: 'high' as const, cve: 'CVE-2024-25710' },
    { title: 'Log4j2 취약점 (JNDI 인젝션)', asset: 'app-cluster-01.주شرت.com', risk: '공격자가 서버 제어권 획득 가능', severity: 'high' as const, cve: 'CVE-2021-45046' }
  ]

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-semibold text-slate-700 mb-4 flex items-center gap-2">
        <ShieldAlert className="w-5 h-5 text-red-600" />
        즉시 조치 필요 항목 (Top 4)
      </h3>

      <div className="space-y-3">
        {actions.map((action, index) => {
          return (
            <div 
              key={index}
              className={`bg-gradient-to-r ${
                action.severity === 'critical' ? 'from-red-50 to-red-100' :
                'from-orange-50 to-orange-100'
              } rounded-xl p-4 border-l-4 ${
                action.severity === 'critical' ? 'border-red-500' :
                'border-orange-500'
              } shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer group`}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${
                  action.severity === 'critical' ? 'bg-red-100 text-red-600' :
                  'bg-orange-100 text-orange-600'
                }`}>
                  <ShieldAlert className="w-5 h-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-slate-800 mb-1 truncate" title={action.title}>
                    {action.title}
                  </h4>
                  {action.cve && (
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${severityColors[action.severity]}`}>
                      <ShieldAlert className="w-3 h-3" />
                      {action.cve}
                    </span>
                  )}

                  <p className="text-xs text-slate-600 mb-1 truncate" title={action.asset}>
                    📦 <span className="font-medium">{action.asset}</span>
                  </p>

                  <p className="text-xs text-slate-500 leading-relaxed">
                    ⚠️ {action.risk}
                  </p>

                  <div className="mt-3 flex items-center justify-between">
                    <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-semibold ${severityColors[action.severity]}`}>
                      <ShieldAlert className="w-3 h-3" />
                      {action.severity}
                    </span>

                    <a 
                      href={`/dashboard/vulnerabilities?cve=${action.cve || ''}`}
                      className="text-xs text-indigo-600 hover:text-indigo-700 font-medium flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                    >
                      자세히 보기 →
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 p-3 bg-indigo-50 rounded-xl border border-indigo-100">
        <p className="text-xs text-indigo-800 leading-relaxed">
          💡 <strong>우선순위:</strong> 치명적 취약점은 24 시간 내, 높음 취약점은 3 일 내 해결 권장합니다.
        </p>
      </div>
    </div>
  )
}
