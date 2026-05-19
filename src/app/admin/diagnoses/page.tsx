'use client';

import { useState } from 'react';
import { Activity, Play, RefreshCw, FileText, AlertCircle, CheckCircle, Plus, Search, AlertTriangle } from 'lucide-react';

export default function AdminDiagnosesPage() {
  const [diagnoses, setDiagnoses] = useState([
    { id: '1', userId: 'user@example.com', assetName: 'prod-web-01', type: 'LINUX', status: 'COMPLETED', score: 58, critical: 3, high: 5, medium: 8, low: 4, diagnosisDate: '2026-05-15 14:30', filePath: '/uploads/certlab_audit_result.json' },
    { id: '2', userId: 'user@example.com', assetName: 'prod-db-01', type: 'LINUX', status: 'COMPLETED', score: 72, critical: 1, high: 3, medium: 6, low: 7, diagnosisDate: '2026-05-14 09:00', filePath: '/uploads/certlab_audit_result.json' },
    { id: '3', userId: 'user@example.com', assetName: 'win-ad-01', type: 'WINDOWS', status: 'PENDING', score: null, critical: 0, high: 0, medium: 0, low: 0, diagnosisDate: null, filePath: null },
    { id: '4', userId: 'admin@example.com', assetName: 'backup-server-01', type: 'LINUX', status: 'COMPLETED', score: 81, critical: 0, high: 2, medium: 4, low: 3, diagnosisDate: '2026-05-10 11:20', filePath: '/uploads/certlab_audit_result.json' },
    { id: '5', userId: 'test@example.com', assetName: 'app-server-02', type: 'LINUX', status: 'COMPLETED', score: 65, critical: 2, high: 4, medium: 5, low: 6, diagnosisDate: '2026-05-12 16:45', filePath: '/uploads/certlab_audit_result.json' },
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const filteredDiagnoses = diagnoses.filter(d => {
    if (searchQuery && !d.assetName.toLowerCase().includes(searchQuery.toLowerCase()) && !d.userId.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterType !== 'ALL' && d.type !== filterType) return false;
    if (filterStatus !== 'ALL' && d.status !== filterStatus) return false;
    return true;
  });

  const totalDiagnoses = diagnoses.length;
  const completedDiagnoses = diagnoses.filter(d => d.status === 'COMPLETED').length;
  const pendingDiagnoses = diagnoses.filter(d => d.status === 'PENDING').length;
  const avgScore = diagnoses.filter(d => d.score !== null).length > 0
    ? Math.round(diagnoses.filter(d => d.score !== null).reduce((sum, d) => sum + (d.score || 0), 0) / diagnoses.filter(d => d.score !== null).length)
    : 0;

  const totalCritical = diagnoses.reduce((sum, d) => sum + d.critical, 0);
  const totalHigh = diagnoses.reduce((sum, d) => sum + d.high, 0);
  const totalMedium = diagnoses.reduce((sum, d) => sum + d.medium, 0);
  const totalLow = diagnoses.reduce((sum, d) => sum + d.low, 0);

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">진단 관리</h1>
            <p className="mt-1 text-sm text-gray-500">자산 진단 결과 조회 및 재진단 트리거</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 rounded-lg text-indigo-700 font-medium text-sm hover:bg-indigo-100 transition-colors">
            <Plus size={16} /> 진단 배치 시작
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* KPI 요약 */}
        <section className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">총 진단 횟수</div>
            <div className="text-3xl font-bold text-gray-700">{totalDiagnoses}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">완료됨</div>
            <div className="text-3xl font-bold text-green-600">{completedDiagnoses}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">대기 중</div>
            <div className="text-3xl font-bold text-yellow-600">{pendingDiagnoses}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">평균 점수</div>
            <div className={`text-3xl font-bold ${avgScore >= 70 ? 'text-green-600' : avgScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>{avgScore}점</div>
          </div>
        </section>

        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="자산명 또는 사용자 검색..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 유형</option>
            <option value="LINUX">LINUX</option>
            <option value="WINDOWS">WINDOWS</option>
            <option value="NETWORK">NETWORK</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 상태</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="PENDING">PENDING</option>
            <option value="FAILED">FAILED</option>
          </select>
        </section>

        {/* 진단 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">사용자</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">자산명</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">유형</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">상태</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-16">점수</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-16">치명</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-16">높음</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-32">진단일시</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-36">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredDiagnoses.map((diag) => (
                  <tr key={diag.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 text-xs text-gray-500">{diag.userId}</td>
                    <td className="px-3 py-3 font-medium text-xs">{diag.assetName}</td>
                    <td className="px-3 py-3 text-center text-xs">{diag.type}</td>
                    <td className="px-3 py-3 text-center">
                      {diag.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : diag.status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1.5 bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs">
                          <Activity size={12} /> 대기
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 px-2 py-1 rounded text-xs">
                          <AlertTriangle size={12} /> 실패
                        </span>
                      )}
                    </td>
                    <td className={`px-3 py-3 text-right font-semibold text-xs ${diag.score !== null ? (diag.score >= 70 ? 'text-green-600' : diag.score >= 50 ? 'text-yellow-600' : 'text-red-600') : 'text-gray-400'}`}>
                      {diag.score !== null ? `${diag.score}점` : '-'}
                    </td>
                    <td className={`px-3 py-3 text-center text-xs font-medium ${diag.critical > 0 ? 'text-red-600' : 'text-gray-400'}`}>{diag.critical}</td>
                    <td className="px-3 py-3 text-center text-yellow-600 text-xs">{diag.high}</td>
                    <td className="px-3 py-3 text-right text-xs text-gray-500">{diag.diagnosisDate || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      {diag.status === 'COMPLETED' && (
                        <div className="flex gap-1 justify-center">
                          <button title="상세 보기" className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors text-gray-600">
                            <Activity size={14} />
                          </button>
                          <button title="보고서 다운로드" className="p-1 bg-indigo-50 rounded hover:bg-indigo-100 transition-colors text-indigo-700">
                            <FileText size={14} />
                          </button>
                          <button title="Gap 분석 생성" className="p-1 bg-purple-50 rounded hover:bg-purple-100 transition-colors text-purple-600">
                            <RefreshCw size={14} />
                          </button>
                        </div>
                      )}
                      {diag.status === 'PENDING' && (
                        <button title="진단 시작" className="p-1 bg-green-50 rounded hover:bg-green-100 transition-colors text-green-600">
                          <Play size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-gray-500">총 {filteredDiagnoses.length}건 표시</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white cursor-not-allowed text-gray-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>

        {/* 취약점 통계 */}
        <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
          <h3 className="text-sm font-semibold mb-4 text-gray-700">취약점 통계 (완료된 진단 기준)</h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="p-4 bg-red-50 rounded-lg border-2 border-red-200 text-center">
              <div className="text-xs font-medium text-gray-600 mb-1">치명</div>
              <div className="text-3xl font-bold text-red-600">{totalCritical}</div>
            </div>
            <div className="p-4 bg-yellow-50 rounded-lg border-2 border-yellow-200 text-center">
              <div className="text-xs font-medium text-gray-600 mb-1">높음</div>
              <div className="text-3xl font-bold text-yellow-600">{totalHigh}</div>
            </div>
            <div className="p-4 bg-blue-50 rounded-lg border-2 border-blue-200 text-center">
              <div className="text-xs font-medium text-gray-600 mb-1">보통</div>
              <div className="text-3xl font-bold text-blue-600">{totalMedium}</div>
            </div>
            <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200 text-center">
              <div className="text-xs font-medium text-gray-600 mb-1">낮음</div>
              <div className="text-3xl font-bold text-green-600">{totalLow}</div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
