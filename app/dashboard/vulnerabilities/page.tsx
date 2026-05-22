'use client'

import { ShieldAlert } from 'lucide-react'
import Link from 'next/link'

export default function VulnerabilitiesPage() {
  const vulnerabilities = [
    { title: 'CVE-2024-28901', severity: 'critical', cvss: 9.8 },
    { title: 'CVE-2023-28296', severity: 'critical', cvss: 9.1 },
    { title: 'CVE-2024-25710', severity: 'high', cvss: 7.5 },
    { title: 'CVE-2021-45046', severity: 'high', cvss: 10.0 },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <header className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <Link href="/dashboard" className="text-sm text-indigo-600 hover:text-indigo-700 font-medium mb-2 inline-block">
              ← 뒤로가기
            </Link>
            <h1 className="text-3xl font-bold text-slate-800 mb-2">취약점 목록</h1>
            <p className="text-slate-500">총 4 개 취약점 • 치명적: 2 | 높음: 2</p>
          </div>
          <button className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-all shadow-md">
            + 새 스캔 시작
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[1, 2].map((_, i) => (
          <div key={i} className="bg-red-50 rounded-2xl p-5 border-2 border-red-200">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-700">치명적</span>
              <ShieldAlert className="w-5 h-5 text-red-600" />
            </div>
            <p className="text-4xl font-bold text-red-600">2</p>
          </div>
        ))}
        {[1, 2].map((_, i) => (
          <div key={i + 3} className="bg-orange-50 rounded-2xl p-5 border-2 border-orange-200">
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold text-slate-700">높음</span>
              <ShieldAlert className="w-5 h-5 text-orange-600" />
            </div>
            <p className="text-4xl font-bold text-orange-600">2</p>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {vulnerabilities.map((vuln, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-sm border-2 border-slate-200 overflow-hidden hover:border-indigo-300 transition-all">
            <div className={`p-6 bg-gradient-to-r from-${vuln.severity === 'critical' ? 'red' : 'orange'}-50 to-${vuln.severity}-100`}>
              <h2 className="text-xl font-bold text-slate-800 mb-1">{vuln.title}</h2>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-${vuln.severity}-100 text-${vuln.severity}-700`}>
                CVSS: {vuln.cvss.toFixed(1)}
              </span>
            </div>
            <div className="p-6">
              <h3 className="text-sm font-semibold text-slate-700 mb-2 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-indigo-600" />
                위험 설명
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                {vuln.severity === 'critical' && '원격 코드 실행이 가능하여 전체 시스템 침해 위험이 있습니다.'}
                {vuln.severity === 'high' && '데이터 유출 및 서비스 마비 가능성이 있는 중대한 취약점입니다.'}
              </p>
            </div>
          </div>
        ))}
      </div>

      <footer className="mt-8 pt-6 border-t border-slate-200 text-center text-sm text-slate-500">
        총 4 개 취약점 • 2 개 치명적, 2 개 높음 위험
      </footer>
    </div>
  )
}
