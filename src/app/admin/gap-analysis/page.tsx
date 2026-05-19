'use client';

import { useState } from 'react';
import { Activity, Plus, Play, FileCheck, CheckCircle, AlertCircle, Search, RefreshCw, BarChart3 } from 'lucide-react';

export default function GapAnalysisAdminPage() {
  const [gapAnalyses, setGapAnalyses] = useState([
    { id: '1', userId: 'user@example.com', assetId: 'prod-web-01', domain: 'ISMS-P', status: 'COMPLETED', progress: 100, score: 72, createdAt: '2026-05-15 14:30' },
    { id: '2', userId: 'user@example.com', assetId: 'prod-db-01', domain: 'ISMS-P', status: 'COMPLETED', progress: 100, score: 85, createdAt: '2026-05-14 09:00' },
    { id: '3', userId: 'user@example.com', assetId: null, domain: 'ISMS-P', status: 'IN_PROGRESS', progress: 65, score: null, createdAt: '2026-05-13 16:45' },
    { id: '4', userId: 'admin@example.com', assetId: 'win-ad-01', domain: 'ISMS&ISMS-P', status: 'PENDING', progress: 0, score: null, createdAt: '2026-05-12 11:20' },
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterDomain, setFilterDomain] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const runningTasks = [
    { id: 'task-1', domain: 'ISMS-P', progress: 45, status: '진행 중', message: '통제항목 평가 자동 분석 중...' },
    { id: 'task-2', domain: 'ISMS&ISMS-P', progress: 80, status: '진행 중', message: '개선 방안 제안 생성 중...' },
  ];

  const filteredAnalyses = gapAnalyses.filter(item => {
    if (searchQuery && !item.userId.toLowerCase().includes(searchQuery.toLowerCase()) && !(item.assetId || '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterDomain !== 'ALL' && item.domain !== filterDomain) return false;
    if (filterStatus !== 'ALL' && item.status !== filterStatus) return false;
    return true;
  });

  const totalAnalyses = gapAnalyses.length;
  const completedAnalyses = gapAnalyses.filter(i => i.status === 'COMPLETED').length;
  const inProgressAnalyses = gapAnalyses.filter(i => i.status === 'IN_PROGRESS').length;
  const avgScore = gapAnalyses.filter(i => i.score !== null).length > 0
    ? Math.round(gapAnalyses.filter(i => i.score !== null).reduce((sum, i) => sum + (i.score || 0), 0) / gapAnalyses.filter(i => i.score !== null).length)
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Gap 분석 관리</h1>
            <p className="mt-1 text-sm text-gray-500">ISMS Gap 분석 작업 생성 및 결과 관리</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 rounded-lg text-indigo-700 font-medium text-sm hover:bg-indigo-100 transition-colors">
            <Plus size={16} /> Gap 분석 생성
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 진행 중인 작업 */}
        {runningTasks.length > 0 && (
          <section className="bg-white rounded-xl p-5 shadow-sm mb-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-semibold text-gray-700">진행 중인 작업</h3>
              <button className="px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-md text-xs font-medium hover:bg-indigo-100">전체 보기</button>
            </div>
            <div className="flex flex-col gap-3">
              {runningTasks.map((task) => (
                <div key={task.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-sm">{task.domain}</span>
                    <span className="text-xs text-gray-500">{task.progress}%</span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden mb-2">
                    <div className="h-full rounded-full transition-all duration-500" style={{ width: `${task.progress}%`, background: task.progress > 80 ? '#10B981' : '#F59E0B' }} />
                  </div>
                  <div className="text-xs text-gray-500">{task.message}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* KPI 요약 */}
        <section className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">총 Gap 분석</div>
            <div className="text-3xl font-bold text-gray-700">{totalAnalyses}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">완료됨</div>
            <div className="text-3xl font-bold text-green-600">{completedAnalyses}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">진행 중</div>
            <div className="text-3xl font-bold text-yellow-600">{inProgressAnalyses}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">평균 점수</div>
            <div className={`text-3xl font-bold ${avgScore >= 80 ? 'text-green-600' : avgScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>{avgScore}점</div>
          </div>
        </section>

        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="사용자 또는 자산 검색..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <select value={filterDomain} onChange={e => setFilterDomain(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 도메인</option>
            <option value="ISMS">ISMS</option>
            <option value="ISMS-P">ISMS-P</option>
            <option value="ISMS&ISMS-P">ISMS&ISMS-P</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 상태</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="PENDING">PENDING</option>
          </select>
        </section>

        {/* Gap 분석 목록 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">사용자</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">자산</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-32">도메인</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">상태</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">진행도</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-16">점수</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-32">생성일시</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-28">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredAnalyses.map((item) => (
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 text-xs">{item.userId}</td>
                    <td className="px-3 py-3 text-xs">{item.assetId || '-'}</td>
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        item.domain === 'ISMS-P' ? 'bg-purple-50 text-purple-700' :
                        item.domain === 'ISMS&ISMS-P' ? 'bg-orange-50 text-orange-700' :
                        'bg-blue-50 text-blue-700'
                      }`}>
                        {item.domain}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {item.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : item.status === 'IN_PROGRESS' ? (
                        <span className="inline-flex items-center gap-1.5 bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs">
                          <Activity size={12} /> 진행 중
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">
                          <AlertCircle size={12} /> 대기
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${item.progress}%`, background: item.progress === 100 ? '#10B981' : '#6366F1' }} />
                        </div>
                        <span className="text-xs text-gray-500">{item.progress}%</span>
                      </div>
                    </td>
                    <td className={`px-3 py-3 text-right font-semibold text-xs ${item.score !== null ? (item.score >= 80 ? 'text-green-600' : item.score >= 60 ? 'text-yellow-600' : 'text-red-600') : 'text-gray-400'}`}>
                      {item.score !== null ? `${item.score}점` : '-'}
                    </td>
                    <td className="px-3 py-3 text-right text-xs text-gray-500">{item.createdAt}</td>
                    <td className="px-3 py-3 text-center">
                      {item.status === 'PENDING' && (
                        <button className="px-3 py-1 bg-green-50 text-green-700 rounded text-xs font-medium hover:bg-green-100">실행</button>
                      )}
                      {item.status === 'IN_PROGRESS' && (
                        <button className="px-3 py-1 bg-yellow-50 text-yellow-700 rounded text-xs font-medium hover:bg-yellow-100">정지</button>
                      )}
                      {item.status === 'COMPLETED' && (
                        <div className="flex gap-1 justify-center">
                          <a href="/gap-analysis" className="text-xs text-indigo-600 hover:text-indigo-800 font-medium">보기</a>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-gray-500">총 {filteredAnalyses.length}건 표시</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white cursor-not-allowed text-gray-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
