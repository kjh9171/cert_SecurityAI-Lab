// ============================================================
// 관리자 진단 관리 페이지
// 진단 결과 목록, 재진단 트리거, 취약점 통계 관리
// ============================================================

'use client';

import { useState } from 'react';
import { Activity, Play, RefreshCw, FileText, AlertCircle, CheckCircle, Plus } from 'lucide-react';

export default function AdminDiagnosesPage() {
  const [diagnoses, setDiagnoses] = useState([
    { id: '1', userId: 'user@example.com', assetName: 'prod-web-01', type: 'LINUX', status: 'COMPLETED', score: 58, critical: 3, high: 5, medium: 8, low: 4, diagnosisDate: '2026-05-15 14:30', filePath: '/uploads/certlab_audit_result.json' },
    { id: '2', userId: 'user@example.com', assetName: 'prod-db-01', type: 'LINUX', status: 'COMPLETED', score: 72, critical: 1, high: 3, medium: 6, low: 7, diagnosisDate: '2026-05-14 09:00', filePath: '/uploads/certlab_audit_result.json' },
    { id: '3', userId: 'user@example.com', assetName: 'win-ad-01', type: 'WINDOWS', status: 'PENDING', score: null, critical: 0, high: 0, medium: 0, low: 0, diagnosisDate: null, filePath: null },
    { id: '4', userId: 'admin@example.com', assetName: 'backup-server-01', type: 'LINUX', status: 'COMPLETED', score: 81, critical: 0, high: 2, medium: 4, low: 3, diagnosisDate: '2026-05-10 11:20', filePath: '/uploads/certlab_audit_result.json' },
    { id: '5', userId: 'test@example.com', assetName: 'app-server-02', type: 'LINUX', status: 'COMPLETED', score: 65, critical: 2, high: 4, medium: 5, low: 6, diagnosisDate: '2026-05-12 16:45', filePath: '/uploads/certlab_audit_result.json' },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">진단 관리</h1>
            <p className="mt-1 text-sm text-slate-500">자산 진단 결과 조회 및 재진단 트리거</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-sky-50 rounded-lg text-blue-700 font-medium text-sm hover:bg-sky-100 transition-colors">
            <Plus size={16} /> 진단 배치 시작
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <input type="text" placeholder='자산명 또는 사용자 검색...' className="flex-1 min-w-[200px] px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>LINUX</option>
            <option>WINDOWS</option>
          </select>
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>COMPLETED</option>
            <option>PENDING</option>
            <option>FAILED</option>
          </select>
        </section>

        {/* 진단 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-slate-200">
                  <th className="px-3 py-3 text-left text-slate-500 font-medium">사용자</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium">자산명</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[90px]">유형</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[80px]">상태</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[70px]">점수</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[70px]">치명</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[70px]">높음</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[130px]">진단일시</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[140px]">작업</th>
                </tr>
              </thead>
              <tbody>
                {diagnoses.map((diag) => (
                  <tr key={diag.id} className="border-b border-slate-100">
                    <td className="px-3 py-3 text-xs text-slate-500">{diag.userId}</td>
                    <td className="px-3 py-3 font-medium">{diag.assetName}</td>
                    <td className="px-3 py-3 text-center text-xs">{diag.type}</td>
                    <td className="px-3 py-3 text-center">
                      {diag.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">
                            <Activity size={12} /> 대기
                          </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-medium">{diag.score !== null ? `${diag.score}점` : '-'}</td>
                    <td className="px-3 py-3 text-center">{diag.critical}</td>
                    <td className="px-3 py-3 text-center">{diag.high}</td>
                    <td className="px-3 py-3 text-right text-xs text-slate-500">{diag.diagnosisDate || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      {diag.status === 'COMPLETED' && (
                        <div className="flex gap-1">
                          <button title="상세 보기" className="p-1 bg-slate-100 rounded hover:bg-slate-200 transition-colors text-lg">👁️</button>
                          <button title="보고서 다운로드" className="p-1 bg-sky-50 rounded hover:bg-sky-100 transition-colors text-blue-700">📄</button>
                          <button title="Gap 분석 생성" className="p-1 bg-purple-50 rounded hover:bg-purple-100 transition-colors text-purple-600">🔍</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 페이지네이션 */}
          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-slate-500">총 5件中 보기</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-white cursor-not-allowed text-slate-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-sky-50 text-blue-700 hover:bg-sky-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>

        {/* KPI 요약 */}
        <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mt-6">
          <KPICard label='총 진단 횟수' value={diagnoses.length.toString()} color='#378ADD' />
          <KPICard label='완료됨' value={(diagnoses.filter((d) => d.status === 'COMPLETED').length).toString()} color='#639922' />
          <KPICard label='대기 중' value={(diagnoses.filter((d) => d.status === 'PENDING').length).toString()} color='#EF9F27' />
          <KPICard label='평균 점수' value={`${Math.round(diagnoses.filter((d) => d.score !== null).reduce((sum, d) => sum + d.score, 0) / diagnoses.filter((d) => d.score !== null).length)}점`} color='#378ADD' />
        </section>

        {/* 취약점 통계 */}
        <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
          <h3 className="text-sm font-semibold mb-4 text-slate-700">취약점 통계 (완료된 진단 기준)</h3>
          <div className="grid grid-cols-[repeat(4,1fr)] gap-4">
            <StatCard label='치명' value={diagnoses.reduce((sum, d) => sum + d.critical, 0)} color='#E24B4A' />
            <StatCard label='높음' value={diagnoses.reduce((sum, d) => sum + d.high, 0)} color='#EF9F27' />
            <StatCard label='보통' value={diagnoses.reduce((sum, d) => sum + d.medium, 0)} color='#378ADD' />
            <StatCard label='낮음' value={diagnoses.reduce((sum, d) => sum + d.low, 0)} color='#639922' />
          </div>
        </section>
      </main>
    </div>
  );
}

function KPICard({ label, value, color }: any) {
  return (
    <div style={{ background: '#fff', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <div style={{ fontSize: '12px', color: '#6B7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: '700', color: color, marginBottom: '4px' }}>{value}</div>
    </div>
  );
}

function StatCard({ label, value, color }: any) {
  return (
    <div style={{ padding: '16px', background: `${color}10`, borderRadius: '8px', border: `2px solid ${color}`, textAlign: 'center' }}>
      <div style={{ fontSize: '12px', fontWeight: '500', color: '#6B7280', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '32px', fontWeight: '700', color: color }}>{value}</div>
    </div>
  );
}
