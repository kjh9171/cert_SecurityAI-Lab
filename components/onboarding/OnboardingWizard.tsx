'use client'

import { useState } from 'react'
import { Shield, Settings, CheckCircle, ArrowRight } from 'lucide-react'

export default function OnboardingWizard() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
      <header className="mb-8 text-center max-w-2xl mx-auto">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-2xl mb-4 shadow-lg">
          <Shield className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-3xl font-bold text-slate-800 mb-3">CERT SecuAudit 2.0</h1>
        <p className="text-lg text-slate-600">보안 자동 진단 플랫폼</p>
        <p className="text-sm text-slate-500 mt-2">SMB 와 스타트업의 보안을 위한 최고의 솔루션</p>
      </header>

      <main className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 mb-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-600" />
            설정 시작
          </h3>

          <div className="space-y-6">
            <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="p-3 bg-indigo-100 rounded-lg text-indigo-700">
                <Shield className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h4 className="font-semibold text-slate-800 mb-2">보안 정책 설정</h4>
                <p className="text-sm text-slate-600 mb-3">조직의 보안 요구사항에 맞는 정책을 선택하세요.</p>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border-2 border-indigo-200 rounded-lg cursor-pointer hover:bg-indigo-50 transition-colors bg-indigo-50">
                    <input type="radio" name="policy" defaultChecked />
                    <span className="text-sm font-medium text-slate-700">기본 정책 (권장)</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
              <p className="text-sm text-emerald-800 leading-relaxed">
                ✅ 자동화 보안 스캔으로 조직의 취약점을 1 분 만에 파악하세요!
              </p>
            </div>

            <button 
              onClick={() => window.location.href = '/dashboard'}
              className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-indigo-800 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              대시보드로 이동 → <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <footer className="mt-12 text-center text-sm text-slate-500 max-w-4xl mx-auto">
          <p>© 2024 CERT Security Lab • 주서트</p>
          <p className="mt-1">보안 자동 진단 플랫폼</p>
        </footer>
      </main>
    </div>
  )
}
