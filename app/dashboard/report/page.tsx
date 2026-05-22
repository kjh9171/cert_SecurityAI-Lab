'use client'

export default function ReportPage() {
  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">보안 취약점 평가 리포트</h1>
        <p className="text-slate-600 mb-6">CERT Security Lab 에서 생성한 공식 리포트입니다.</p>
        
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-800 mb-1">리포트 번호</h3>
              <p className="text-slate-500">CERT-2024-11-25-001</p>
            </div>
            <div className="text-right">
              <h3 className="text-lg font-semibold text-slate-800 mb-1">발행일</h3>
              <p className="text-slate-500">{new Date().toLocaleDateString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="bg-emerald-50 rounded-lg p-3">
              <p className="text-sm text-emerald-700 font-medium mb-1">보안 점수</p>
              <p className="text-2xl font-bold text-emerald-600">72</p>
            </div>
            <div className="bg-indigo-50 rounded-lg p-3">
              <p className="text-sm text-indigo-700 font-medium mb-1">치명적 취약점</p>
              <p className="text-2xl font-bold text-indigo-600">2 개</p>
            </div>
            <div className="bg-orange-50 rounded-lg p-3">
              <p className="text-sm text-orange-700 font-medium mb-1">높은 위험도</p>
              <p className="text-2xl font-bold text-orange-600">2 개</p>
            </div>
          </div>
        </div>

        <button className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-lg font-semibold hover:from-indigo-700 hover:to-indigo-800 transition-all shadow-md">
          PDF 리포트 보기 →
        </button>

        <div className="mt-6 flex items-center justify-center gap-4 text-slate-500">
          <a href="/dashboard/vulnerabilities" className="hover:text-indigo-600 transition-colors">
            취약점 상세 보기 →
          </a>
          <a href="/dashboard" className="hover:text-indigo-600 transition-colors">
            대시보드 →
          </a>
        </div>
      </div>
    </div>
  )
}
