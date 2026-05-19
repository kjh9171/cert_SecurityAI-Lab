// ============================================================
// 관리자 자산 관리 페이지
// 자산 CRUD, 진단 횟수 할당, 플랜별 진단 제한 설정
// ============================================================

'use client';

import { useState } from 'react';
import { Server, Plus, Edit, Trash2, Activity, CheckCircle, AlertCircle } from 'lucide-react';

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState([
    { id: 1, name: 'prod-web-01', type: 'LINUX', os: 'CentOS 7.9', ip: '192.168.1.100', status: 'диагностирован', lastScan: '2026-05-15', score: 58, critical: 3, high: 5, diagnosisCount: 3, maxDiagnosisCount: 10 },
    { id: 2, name: 'prod-db-01', type: 'LINUX', os: 'Ubuntu 22.04 LTS', ip: '192.168.1.101', status: 'диагностирован', lastScan: '2026-05-14', score: 72, critical: 1, high: 3, diagnosisCount: 2, maxDiagnosisCount: 10 },
    { id: 3, name: 'win-ad-01', type: 'WINDOWS', os: 'Windows Server 2019', ip: '192.168.1.50', status: '미진단', lastScan: null, score: null, critical: 0, high: 0, diagnosisCount: 0, maxDiagnosisCount: 3 },
    { id: 4, name: 'backup-server-01', type: 'LINUX', os: 'CentOS 8.1', ip: '192.168.1.200', status: 'диагностирован', lastScan: '2026-05-10', score: 81, critical: 0, high: 2, diagnosisCount: 1, maxDiagnosisCount: 10 },
    { id: 5, name: 'app-server-02', type: 'LINUX', os: 'Ubuntu 20.04 LTS', ip: '192.168.1.150', status: 'диагностирован', lastScan: '2026-05-12', score: 65, critical: 2, high: 4, diagnosisCount: 2, maxDiagnosisCount: 3 },
  ]);

  const [showAddModal, setShowAddModal] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">자산 관리</h1>
            <p className="mt-1 text-sm text-slate-500">등록 자산 정보 관리 및 진단 횟수 할당</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-5 py-2.5 bg-sky-50 rounded-lg text-blue-700 font-medium text-sm hover:bg-sky-100 transition-colors">
            <Plus size={16} /> 자산 추가
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <input type="text" placeholder='자산명 검색...' className="flex-1 min-w-[200px] px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>LINUX</option>
            <option>WINDOWS</option>
          </select>
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>диагностирован</option>
            <option>미진단</option>
          </select>
        </section>

        {/* 자산 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-slate-200">
                  <th className="px-3 py-3 text-left text-slate-500 font-medium">자산명</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[100px]">유형</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[150px]">OS</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[140px]">IP 주소</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[80px]">상태</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[80px]">점수</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[100px]">치명</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[100px]">높음</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[100px]">진단 횟수</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[140px]">작업</th>
                </tr>
              </thead>
              <tbody>
                {assets.map((asset) => (
                  <tr key={asset.id} className="border-b border-slate-100">
                    <td className="px-3 py-3 font-medium">{asset.name}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium ${asset.type === 'LINUX' ? 'bg-teal-50 text-teal-700' : 'bg-blue-50 text-blue-700'}`}>
                        <Server size={12} /> {asset.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-500">{asset.os}</td>
                    <td className="px-3 py-3 text-xs font-mono text-slate-500">{asset.ip}</td>
                    <td className="px-3 py-3 text-center">
                      {asset.status === 'диагностирован' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">
                            <AlertCircle size={12} /> 미진단
                          </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right font-medium">
                      {asset.score !== null ? `${asset.score}점` : '-'}
                    </td>
                    <td className={`px-3 py-3 text-center font-medium ${asset.critical > 0 ? 'text-red-600 font-medium' : 'text-slate-400 font-normal'}`}>{asset.critical}</td>
                    <td className="px-3 py-3 text-center font-medium text-yellow-600">{asset.high}</td>
                    <td className="px-3 py-3 text-right font-medium">
                      {asset.diagnosisCount}/{asset.maxDiagnosisCount}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex gap-1">
                        <button title="상세 보기" className="p-1 bg-slate-100 rounded hover:bg-slate-200 transition-colors text-lg">👁️</button>
                        <button title="재진단" className={`p-1 rounded transition-colors text-lg ${asset.diagnosisCount < asset.maxDiagnosisCount ? 'bg-sky-50 text-blue-700 hover:bg-sky-100 cursor-pointer' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}>🔄</button>
                        <button title="삭제" className="p-1 bg-red-50 rounded hover:bg-red-100 transition-colors text-lg">🗑️</button>
                      </div>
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
          <KPICard label='총 자산 수' value={assets.length.toString()} color='#378ADD' />
          <KPICard label='диагностирован자산' value={(assets.filter((a) => a.status === 'диагностирован').length).toString()} color='#639922' />
          <KPICard label='미진단 자산' value={(assets.filter((a) => a.status !== 'диагностирован').length).toString()} color='#EF9F27' />
          <KPICard label='평균 보안 점수' value={`${Math.round(assets.filter((a) => a.score !== null).reduce((sum, a) => sum + a.score, 0) / assets.filter((a) => a.score !== null).length)}점`} color='#378ADD' />
        </section>
      </main>

      {/* 추가 자산 모달 (데모) */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000]">
          <div className="bg-white rounded-xl p-6 w-[420px] max-w-[90%]">
            <h3 className="text-lg font-semibold mb-4">새 자산 등록</h3>
            <div className="mb-4">
              <label className="block text-xs text-slate-500 mb-1 font-medium">자산명</label>
              <input type="text" placeholder="예: prod-web-02" className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-500 mb-1 font-medium">IP 주소</label>
              <input type="text" placeholder="예: 192.168.1.xxx" className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
            </div>
            <div className="mb-4">
              <label className="block text-xs text-slate-500 mb-1 font-medium">자산 유형</label>
              <select className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20">
                <option>LINUX 서버</option>
                <option>WINDOWS 서버</option>
              </select>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 bg-slate-100 rounded-lg text-sm text-slate-600 cursor-pointer hover:bg-slate-200 transition-colors">취소</button>
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 bg-sky-50 rounded-lg text-sm font-medium text-blue-700 cursor-pointer hover:bg-sky-100 transition-colors">등록</button>
            </div>
          </div>
        </div>
      )}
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
