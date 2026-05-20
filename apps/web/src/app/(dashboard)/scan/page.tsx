'use client'

import { useState } from 'react'

export default function ScanPage() {
  const [target, setTarget] = useState('')
  const [scanType, setScanType] = useState('agentless')
  const [scanning, setScanning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<any[]>([])
  const [selectedVuln, setSelectedVuln] = useState<any>(null)

  const startScan = async () => {
    if (!target) return
    setScanning(true)
    setProgress(0)
    setResults([])

    const interval = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          clearInterval(interval)
          setScanning(false)
          setResults([
            { id: 1, cve: 'CVE-2024-1234', title: 'OpenSSL 취약점', severity: 'critical', cvss: 9.8, asset: target, status: 'open', description: 'OpenSSL의 원격 코드 실행 취약점', remediation: 'OpenSSL 3.0.12 이상으로 업데이트', ai_analysis: '이 취약점은 외부에서 악용 가능하며 즉각적인 패치가 필요합니다.' },
            { id: 2, cve: 'CVE-2024-5678', title: 'SSH 설정 오류', severity: 'high', cvss: 7.5, asset: target, status: 'open', description: 'Root 로그인 허용 설정', remediation: 'sshd_config에서 PermitRootLogin no 설정', ai_analysis: '무차별 대입 공격에 노출될 수 있습니다.' },
            { id: 3, cve: 'CVE-2024-9012', title: '불필요한 포트 개방', severity: 'medium', cvss: 5.3, asset: target, status: 'open', description: '23번 포트(Telnet) 개방', remediation: '불필요한 서비스 중지 및 방화벽 차단', ai_analysis: 'Telnet은 암호화되지 않아 도청 위험이 있습니다.' },
          ])
          return 100
        }
        return p + 2
      })
    }, 100)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">취약점 스캔</h1>

      {!scanning && results.length === 0 && (
        <div className="bg-white rounded-xl p-8 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">새 스캔 시작</h2>
          <div className="space-y-4 max-w-lg">
            <div>
              <label className="block text-sm font-medium mb-1">스캔 대상 (IP/도메인/URL)</label>
              <input type="text" value={target} onChange={e => setTarget(e.target.value)} placeholder="192.168.1.1 또는 example.com"
                className="w-full h-11 px-4 border rounded-lg focus:border-cyan-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">스캔 유형</label>
              <select value={scanType} onChange={e => setScanType(e.target.value)}
                className="w-full h-11 px-4 border rounded-lg focus:border-cyan-500 outline-none">
                <option value="agentless">에이전트리스 (클라우드)</option>
                <option value="agent">경량 에이전트 (온프레미스)</option>
              </select>
            </div>
            <button onClick={startScan} disabled={!target}
              className="h-11 px-8 bg-cyan-500 text-white rounded-lg font-semibold hover:bg-cyan-400 transition disabled:opacity-50">
              스캔 시작
            </button>
          </div>
        </div>
      )}

      {scanning && (
        <div className="bg-white rounded-xl p-8 shadow-sm text-center">
          <h2 className="text-lg font-semibold mb-4">스캔 진행 중</h2>
          <div className="w-full bg-gray-200 rounded-full h-4 max-w-md mx-auto">
            <div className="bg-cyan-500 h-4 rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-4 text-gray-500">{progress}% 완료 — 약 {Math.ceil((100 - progress) / 20)}분 남았어요</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {/* Summary Bar */}
            <div className="bg-white rounded-xl p-4 shadow-sm mb-4 flex gap-4">
              {[
                { label: '총 취약점', count: results.length, color: 'text-gray-800' },
                { label: 'Critical', count: results.filter(r => r.severity === 'critical').length, color: 'text-red-500' },
                { label: 'High', count: results.filter(r => r.severity === 'high').length, color: 'text-orange-500' },
                { label: 'Medium', count: results.filter(r => r.severity === 'medium').length, color: 'text-yellow-500' },
                { label: 'Low', count: results.filter(r => r.severity === 'low').length, color: 'text-green-500' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className={`text-2xl font-bold ${s.color}`}>{s.count}</div>
                  <div className="text-xs text-gray-500">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Vulnerability Table */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">심각도</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">CVE ID</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">취약점명</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">CVSS</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-500">상태</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map(v => (
                    <tr key={v.id} onClick={() => setSelectedVuln(v)} className="border-t cursor-pointer hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold text-white ${
                          v.severity === 'critical' ? 'bg-red-500' : v.severity === 'high' ? 'bg-orange-500' : v.severity === 'medium' ? 'bg-yellow-500' : 'bg-green-500'
                        }`}>{v.severity.toUpperCase()}</span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{v.cve}</td>
                      <td className="px-4 py-3">{v.title}</td>
                      <td className="px-4 py-3 font-bold">{v.cvss}</td>
                      <td className="px-4 py-3 text-gray-500">{v.status === 'open' ? '미처리' : v.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detail Drawer */}
          {selectedVuln && (
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-bold mb-4">{selectedVuln.title}</h3>
              <div className="space-y-4 text-sm">
                <div><span className="font-medium">CVE:</span> <code className="font-mono">{selectedVuln.cve}</code></div>
                <div><span className="font-medium">CVSS:</span> {selectedVuln.cvss}</div>
                <div><span className="font-medium">설명:</span> {selectedVuln.description}</div>
                <div><span className="font-medium">AI 영향 분석:</span> {selectedVuln.ai_analysis}</div>
                <div><span className="font-medium">조치 방법:</span> {selectedVuln.remediation}</div>
                <button className="w-full h-11 bg-cyan-500 text-white rounded-lg font-medium hover:bg-cyan-400 transition">조치 시작</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
