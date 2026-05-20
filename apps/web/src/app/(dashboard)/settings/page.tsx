'use client'

import { useState } from 'react'

export default function SettingsPage() {
  const [tab, setTab] = useState('organization')
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">설정</h1>

      {saved && <div className="bg-green-50 text-green-700 p-3 rounded-lg">저장되었습니다.</div>}

      <div className="flex gap-2">
        {[
          { id: 'organization', label: '조직 관리' },
          { id: 'security', label: '보안 설정' },
          { id: 'notification', label: '알림 설정' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === t.id ? 'bg-cyan-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm">
        {tab === 'organization' && (
          <div className="space-y-4 max-w-lg">
            <div>
              <label className="block text-sm font-medium mb-1">조직명</label>
              <input type="text" className="w-full h-11 px-4 border rounded-lg focus:border-cyan-500 outline-none" placeholder="회사명" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">산업군</label>
              <input type="text" className="w-full h-11 px-4 border rounded-lg focus:border-cyan-500 outline-none" placeholder="IT/SW, 제조, 금융 등" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">직원 수</label>
              <input type="number" className="w-full h-11 px-4 border rounded-lg focus:border-cyan-500 outline-none" placeholder="35" />
            </div>
            <button onClick={handleSave} className="h-11 px-8 bg-cyan-500 text-white rounded-lg font-medium hover:bg-cyan-400 transition">저장</button>
          </div>
        )}
        {tab === 'security' && (
          <div className="space-y-4 max-w-lg">
            <div className="flex items-center justify-between py-3 border-b">
              <div><div className="font-medium">2단계 인증 (2FA)</div><div className="text-sm text-gray-500">로그인 시 OTP 추가 인증</div></div>
              <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" className="sr-only peer" /><div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div></label>
            </div>
            <div className="flex items-center justify-between py-3 border-b">
              <div><div className="font-medium">API 키 관리</div><div className="text-sm text-gray-500">REST API 접근 키</div></div>
              <button className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200 transition">생성</button>
            </div>
            <div className="flex items-center justify-between py-3">
              <div><div className="font-medium">IP 화이트리스트</div><div className="text-sm text-gray-500">허용된 IP에서만 접근</div></div>
              <button className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200 transition">설정</button>
            </div>
          </div>
        )}
        {tab === 'notification' && (
          <div className="space-y-4 max-w-lg">
            <div className="flex items-center justify-between py-3 border-b">
              <div><div className="font-medium">이메일 알림</div><div className="text-sm text-gray-500">진단 완료, 신규 취약점</div></div>
              <label className="relative inline-flex items-center cursor-pointer"><input type="checkbox" className="sr-only peer" defaultChecked /><div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-500"></div></label>
            </div>
            <div className="flex items-center justify-between py-3">
              <div><div className="font-medium">Slack 알림</div><div className="text-sm text-gray-500">Slack 웹훅 연동</div></div>
              <button className="px-4 py-2 bg-gray-100 rounded-lg text-sm hover:bg-gray-200 transition">연동</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
