'use client';

import { useState } from 'react';
import { Server, Plus, Edit, Trash2, Activity, CheckCircle, AlertCircle, Search, X, AlertTriangle } from 'lucide-react';

export default function AdminAssetsPage() {
  const [assets, setAssets] = useState([
    { id: '1', userId: 'user@example.com', name: 'prod-web-01', type: 'LINUX', os: 'CentOS 7.9', ip: '192.168.1.100', status: 'completed', lastScan: '2026-05-15', score: 58, critical: 3, high: 5, medium: 8, low: 4, diagnosisCount: 3, maxDiagnosisCount: 10 },
    { id: '2', userId: 'user@example.com', name: 'prod-db-01', type: 'LINUX', os: 'Ubuntu 22.04 LTS', ip: '192.168.1.101', status: 'completed', lastScan: '2026-05-14', score: 72, critical: 1, high: 3, medium: 6, low: 7, diagnosisCount: 2, maxDiagnosisCount: 10 },
    { id: '3', userId: 'user@example.com', name: 'win-ad-01', type: 'WINDOWS', os: 'Windows Server 2019', ip: '192.168.1.50', status: 'pending', lastScan: null, score: null, critical: 0, high: 0, medium: 0, low: 0, diagnosisCount: 0, maxDiagnosisCount: 3 },
    { id: '4', userId: 'admin@example.com', name: 'backup-server-01', type: 'LINUX', os: 'CentOS 8.1', ip: '192.168.1.200', status: 'completed', lastScan: '2026-05-10', score: 81, critical: 0, high: 2, medium: 4, low: 3, diagnosisCount: 1, maxDiagnosisCount: 10 },
    { id: '5', userId: 'test@example.com', name: 'app-server-02', type: 'LINUX', os: 'Ubuntu 20.04 LTS', ip: '192.168.1.150', status: 'completed', lastScan: '2026-05-12', score: 65, critical: 2, high: 4, medium: 5, low: 6, diagnosisCount: 2, maxDiagnosisCount: 3 },
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  const filteredAssets = assets.filter(asset => {
    if (searchQuery && !asset.name.toLowerCase().includes(searchQuery.toLowerCase()) && !asset.ip.includes(searchQuery)) return false;
    if (filterType !== 'ALL' && asset.type !== filterType) return false;
    if (filterStatus !== 'ALL' && asset.status !== filterStatus) return false;
    return true;
  });

  const totalAssets = assets.length;
  const completedAssets = assets.filter(a => a.status === 'completed').length;
  const pendingAssets = assets.filter(a => a.status === 'pending').length;
  const avgScore = assets.filter(a => a.score !== null).length > 0
    ? Math.round(assets.filter(a => a.score !== null).reduce((sum, a) => sum + (a.score || 0), 0) / assets.filter(a => a.score !== null).length)
    : 0;

  const handleDelete = (id: string) => {
    if (confirm('정말 삭제하시겠습니까?')) {
      setAssets(prev => prev.filter(a => a.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">자산 관리</h1>
            <p className="mt-1 text-sm text-gray-500">등록 자산 정보 관리 및 진단 횟수 할당</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 rounded-lg text-indigo-700 font-medium text-sm hover:bg-indigo-100 transition-colors">
            <Plus size={16} /> 자산 추가
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* KPI 요약 */}
        <section className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">총 자산 수</div>
            <div className="text-3xl font-bold text-gray-700">{totalAssets}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">진단 완료</div>
            <div className="text-3xl font-bold text-green-600">{completedAssets}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">미진단</div>
            <div className="text-3xl font-bold text-yellow-600">{pendingAssets}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">평균 보안 점수</div>
            <div className={`text-3xl font-bold ${avgScore >= 70 ? 'text-green-600' : avgScore >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>{avgScore}점</div>
          </div>
        </section>

        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="자산명 또는 IP 검색..."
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
            <option value="completed">진단완료</option>
            <option value="pending">미진단</option>
            <option value="failed">진단실패</option>
          </select>
        </section>

        {/* 자산 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">자산명</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">소유자</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">유형</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-32">OS</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-32">IP 주소</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">상태</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-16">점수</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-16">치명</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-16">높음</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-24">진단 횟수</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-28">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssets.map((asset) => (
                  <tr key={asset.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 font-medium text-xs">{asset.name}</td>
                    <td className="px-3 py-3 text-xs text-gray-500">{asset.userId}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium ${
                        asset.type === 'LINUX' ? 'bg-teal-50 text-teal-700' :
                        asset.type === 'WINDOWS' ? 'bg-blue-50 text-blue-700' :
                        'bg-orange-50 text-orange-700'
                      }`}>
                        <Server size={12} /> {asset.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-500">{asset.os}</td>
                    <td className="px-3 py-3 text-xs font-mono text-gray-500">{asset.ip}</td>
                    <td className="px-3 py-3 text-center">
                      {asset.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : asset.status === 'pending' ? (
                        <span className="inline-flex items-center gap-1.5 bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs">
                          <AlertCircle size={12} /> 미진단
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-700 px-2 py-1 rounded text-xs">
                          <AlertTriangle size={12} /> 실패
                        </span>
                      )}
                    </td>
                    <td className={`px-3 py-3 text-right font-semibold text-xs ${
                      asset.score !== null ? (asset.score >= 70 ? 'text-green-600' : asset.score >= 50 ? 'text-yellow-600' : 'text-red-600') : 'text-gray-400'
                    }`}>
                      {asset.score !== null ? `${asset.score}점` : '-'}
                    </td>
                    <td className={`px-3 py-3 text-center font-medium text-xs ${asset.critical > 0 ? 'text-red-600' : 'text-gray-400'}`}>{asset.critical}</td>
                    <td className="px-3 py-3 text-center font-medium text-yellow-600 text-xs">{asset.high}</td>
                    <td className="px-3 py-3 text-right text-xs font-medium">{asset.diagnosisCount}/{asset.maxDiagnosisCount}</td>
                    <td className="px-3 py-3 text-center">
                      <div className="flex gap-1 justify-center">
                        <button title="상세 보기" className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors text-gray-600">
                          <Activity size={14} />
                        </button>
                        <button title="편집" className="p-1 bg-indigo-50 rounded hover:bg-indigo-100 transition-colors text-indigo-700">
                          <Edit size={14} />
                        </button>
                        <button onClick={() => handleDelete(asset.id)} title="삭제" className="p-1 bg-red-50 rounded hover:bg-red-100 transition-colors text-red-600">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-gray-500">총 {filteredAssets.length}개 표시</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white cursor-not-allowed text-gray-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>
      </main>

      {/* 추가 자산 모달 */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-[420px] max-w-[90%]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">새 자산 등록</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-gray-100 rounded"><X size={18} /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">자산명</label>
                <input type="text" placeholder="예: prod-web-02" className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">IP 주소</label>
                <input type="text" placeholder="예: 192.168.1.xxx" className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">자산 유형</label>
                <select className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
                  <option>LINUX 서버</option>
                  <option>WINDOWS 서버</option>
                  <option>네트워크 장비</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 bg-gray-100 rounded-lg text-sm text-gray-600 hover:bg-gray-200 transition-colors">취소</button>
              <button onClick={() => setShowAddModal(false)} className="flex-1 py-2 bg-indigo-600 rounded-lg text-sm font-medium text-white hover:bg-indigo-700 transition-colors">등록</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
