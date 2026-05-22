'use client'

import { ShieldAlert, Server, Database, Globe, CheckCircle, Clock } from 'lucide-react'
import Link from 'next/link'

export default function VulnerabilitiesPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/dashboard" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium mb-2 inline-block">
              ← 뒤로가기
            </Link>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">취약점 목록</h1>
            <p className="text-slate-500">총 6 개 취약점 • 치명적: 2 | 높음: 2 | 보통: 2 | 낮음: 0</p>
          </div>

          <div className="flex items-center gap-4">
            <button className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:border-indigo-300 transition-all shadow-sm">
              📥 전체 리포트 다운로드
            </button>
            <button className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg text-sm font-semibold hover:from-indigo-700 hover:to-indigo-800 transition-all shadow-md">
              + 새 스캔 시작
            </button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {['critical', 'high', 'medium', 'low'].map((severity) => (
          <div key={severity} className={`bg-gradient-to-br from-${severity}-50 to-${severity}-100 rounded-2xl p-5 border-2 border-${severity}-200`}>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-700 capitalize">{severity} 위험도</span>
              {severity === 'critical' && <ShieldAlert className="w-5 h-5 text-red-600" />}
              {severity === 'high' && <ShieldAlert className="w-5 h-5 text-orange-600" />}
              {severity === 'medium' && <div className="w-5 h-5 rounded-full bg-yellow-500" />}
              {severity === 'low' && <CheckCircle className="w-5 h-5 text-blue-500" />}
            </div>
            <p className={`text-4xl font-bold text-${severity}-600`}>
              {severity === 'critical' ? 2 : severity === 'high' ? 2 : severity === 'medium' ? 2 : 0}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {[
          { title: 'CVE-2024-28901', severity: 'critical', cvss: 9.8, assets: ['webapp-prod-01.주서트.com'] },
          { title: 'CVE-2023-28296', severity: 'critical', cvss: 9.1, assets: ['db-primary.주서트.com'] },
          { title: 'CVE-2024-25710', severity: 'high', cvss: 7.5, assets: ['cdn-edge-01.주شرت.com'] },
          { title: 'CVE-2021-45046', severity: 'high', cvss: 10.0, assets: ['app-cluster-01.주شرت.com'] },
          { title: 'CVE-2024-12345', severity: 'medium', cvss: 6.1, assets: ['webapp-prod-01.주شرت.com'] },
          { title: 'CVE-2024-23456', severity: 'medium', cvss: 6.8, assets: ['db-primary.주شرت.com'] }
        ].map((vuln, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-sm border-2 border-slate-200 overflow-hidden hover:border-indigo-300 transition-all">
            <div className={`p-6 bg-gradient-to-r from-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-50 to-${vuln.severity}-100`}>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl bg-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-100 text-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-600`}>
                    {vuln.severity === 'critical' && <ShieldAlert className="w-5 h-5" />}
                    {vuln.severity === 'high' && <ShieldAlert className="w-5 h-5" />}
                    {vuln.severity === 'medium' && <div className="w-5 h-5 rounded-full" />}
                    {vuln.severity === 'low' && <CheckCircle className="w-5 h-5 text-blue-500" />}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-slate-800 mb-1">{vuln.title}</h2>
                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold bg-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-100 text-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-700`}>
                      CVSS: {vuln.cvss.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-indigo-600" />
                  위험 설명
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                  {vuln.severity === 'critical' && '원격 코드 실행이 가능하여 전체 시스템 침해 위험이 있습니다.'}
                  {vuln.severity === 'high' && '데이터 유출 및 서비스 마비 가능성이 있는 중대한 취약점입니다.'}
                  {vuln.severity === 'medium' && '보안 정책 위반 가능성이 있으며, 조치가 권장됩니다.'}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-700 mb-2">영향 자산</h3>
                <div className="flex flex-wrap gap-2">
                  {vuln.assets.map((asset, idx) => (
                    <span key={idx} className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border bg-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-50 text-${vuln.severity === 'critical' ? 'red' : vuln.severity === 'high' ? 'orange' : vuln.severity === 'medium' ? 'yellow' : 'blue'}-700`}>
                      {asset}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <footer className="mt-8 pt-6 border-t border-slate-200 text-center text-sm text-slate-500">
        총 6 개 취약점 • 2 개 치명적, 2 개 높음 위험
      </footer>
    </div>
  )
}
