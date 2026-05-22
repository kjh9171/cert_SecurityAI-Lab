'use client'

import { useState } from 'react'
import { Calendar, Clock, PlayCircle, Settings } from 'lucide-react'

interface ScanLogProps {
  date: string
  status: 'completed' | 'failed' | 'running'
  duration?: string
  findings?: number
}

interface TimelineItemProps {
  item: ScanLogProps
  index: number
}

export default function ScanTimeline() {
  const scans = [
    {
      date: '2024-11-25',
      status: 'completed' as const,
      duration: '18 분 32 초',
      findings: 46
    },
    {
      date: '2024-11-18',
      status: 'completed' as const,
      duration: '17 분 45 초',
      findings: 42
    },
    {
      date: '2024-11-11',
      status: 'completed' as const,
      duration: '16 분 28 초',
      findings: 44
    },
    {
      date: '2024-11-04',
      status: 'completed' as const,
      duration: '19 분 12 초',
      findings: 51
    },
    {
      date: '2024-10-28',
      status: 'completed' as const,
      duration: '18 분 55 초',
      findings: 48
    }
  ]

  const [showSettings, setShowSettings] = useState(false)

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-slate-700 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-indigo-600" />
          스캔 타임라인
        </h3>
        
        <button
          onClick={() => setShowSettings(!showSettings)}
          className={`p-2 rounded-lg transition-all duration-200 ${
            showSettings 
              ? 'bg-indigo-100 text-indigo-700' 
              : 'hover:bg-slate-100 text-slate-500'
          }`}
        >
          <Settings className="w-5 h-5" />
        </button>
      </div>

      {showSettings && (
        <div className="mb-4 p-4 bg-indigo-50 rounded-xl border border-indigo-100">
          <h4 className="text-sm font-semibold text-indigo-900 mb-2">스캔 설정</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-indigo-800">정기 스캔 주기</span>
              <span className="font-medium text-indigo-700">매주 월요일 02:00</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-indigo-800">다음 스캔 예정일</span>
              <span className="font-medium text-indigo-700">2024 년 12 월 2 일 02:00</span>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-indigo-200/50 mt-2">
              <span className="text-indigo-800">수동 스캔 시작</span>
              <button className="px-3 py-1 bg-indigo-600 text-white text-xs font-medium rounded hover:bg-indigo-700 transition-colors">
                즉시 스캔
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {scans.map((scan, index) => (
          <div 
            key={index}
            className={`flex items-center justify-between p-3 rounded-lg border transition-all duration-200 ${
              scan.status === 'completed'
                ? 'bg-slate-50 border-slate-200 hover:border-indigo-300 hover:bg-slate-100'
                : ''
            }`}
          >
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${
                scan.status === 'completed' ? 'bg-emerald-100 text-emerald-600' : ''
              }`}>
                <PlayCircle className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-700">{scan.date}</p>
                <p className="text-xs text-slate-500">
                  {scan.findings}개 취약점 발견 • {scan.duration} 소요
                </p>
              </div>
            </div>

            <button className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-600 transition-colors">
              리포트 다운로드
            </button>
          </div>
        ))}

        <div className="p-3 bg-indigo-50 rounded-xl border border-indigo-100 mt-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-indigo-900">다음 예약 스캔</p>
              <p className="text-xs text-indigo-700 mt-1">2024 년 12 월 2 일 02:00 자동 실행</p>
            </div>
            <button className="px-3 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg hover:bg-indigo-700 transition-colors">
              수정
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
