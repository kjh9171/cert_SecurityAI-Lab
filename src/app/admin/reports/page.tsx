'use client';

import { useState } from 'react';
import { FileText, Download, Eye, Edit, Trash2, Plus, CheckCircle, Activity, Search, AlertTriangle } from 'lucide-react';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([
    { id: '1', userId: 'user@example.com', assetName: 'prod-web-01', title: 'prod-web-01 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-15 14:30', fileUrl: '/reports/report_20260515_prod-web-01.pdf' },
    { id: '2', userId: 'user@example.com', assetName: 'prod-db-01', title: 'prod-db-01 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-14 09:00', fileUrl: '/reports/report_20260514_prod-db-01.pdf' },
    { id: '3', userId: 'admin@example.com', assetName: null, title: 'ISMS Gap 분석 보고서 v2.0', type: 'GAP_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-13 16:45', fileUrl: '/reports/gap_20260513_ISMS-P.pdf' },
    { id: '4', userId: 'user@example.com', assetName: 'win-ad-01', title: 'win-ad-01 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'PENDING', createdAt: '2026-05-12 11:20', fileUrl: null },
    { id: '5', userId: 'test@example.com', assetName: 'app-server-02', title: 'app-server-02 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-10 08:30', fileUrl: '/reports/report_20260510_app-server-02.pdf' },
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');

  const filteredReports = reports.filter(r => {
    if (searchQuery && !r.title.toLowerCase().includes(searchQuery.toLowerCase()) && !(r.assetName || '').toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (filterType !== 'ALL' && r.type !== filterType) return false;
    if (filterStatus !== 'ALL' && r.status !== filterStatus) return false;
    return true;
  });

  const totalReports = reports.length;
  const completedReports = reports.filter(r => r.status === 'COMPLETED').length;
  const pendingReports = reports.filter(r => r.status === 'PENDING').length;
  const vulnReports = reports.filter(r => r.type === 'VULN_ANALYSIS').length;

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">보고서 관리</h1>
            <p className="mt-1 text-sm text-gray-500">진단 보고서 생성, 다운로드 및 권한 관리</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 rounded-lg text-indigo-700 font-medium text-sm hover:bg-indigo-100 transition-colors">
            <Plus size={16} /> 보고서 생성
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* KPI 요약 */}
        <section className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">총 보고서 수</div>
            <div className="text-3xl font-bold text-gray-700">{totalReports}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">완료됨</div>
            <div className="text-3xl font-bold text-green-600">{completedReports}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">대기 중</div>
            <div className="text-3xl font-bold text-yellow-600">{pendingReports}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">취약점 보고서</div>
            <div className="text-3xl font-bold text-indigo-600">{vulnReports}</div>
          </div>
        </section>

        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="flex-1 relative min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="보고서명 또는 자산명 검색..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 유형</option>
            <option value="VULN_ANALYSIS">VULN_ANALYSIS</option>
            <option value="GAP_ANALYSIS">GAP_ANALYSIS</option>
            <option value="OPERATION_STATEMENT">OPERATION_STATEMENT</option>
          </select>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 상태</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="PENDING">PENDING</option>
          </select>
        </section>

        {/* 보고서 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-12">번호</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium">사용자</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-32">자산명</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-64">보고서명</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-32">유형</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-24">상태</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-32">생성일시</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-36">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredReports.map((report, index) => (
                  <tr key={report.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 text-center text-xs text-gray-400">{index + 1}</td>
                    <td className="px-3 py-3 text-xs text-gray-600">{report.userId}</td>
                    <td className="px-3 py-3 font-medium text-xs">{report.assetName || '-'}</td>
                    <td className="px-3 py-3 text-xs">{report.title}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        report.type === 'GAP_ANALYSIS' ? 'bg-purple-50 text-purple-700' :
                        report.type === 'OPERATION_STATEMENT' ? 'bg-orange-50 text-orange-700' :
                        'bg-blue-50 text-blue-700'
                      }`}>
                        {report.type}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {report.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-yellow-50 text-yellow-800 px-2 py-1 rounded text-xs">
                          <Activity size={12} /> 생성 대기
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right text-xs text-gray-500">{report.createdAt}</td>
                    <td className="px-3 py-3 text-center">
                      {report.status === 'COMPLETED' && (
                        <div className="flex gap-1 justify-center">
                          <button title="보기" className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors text-gray-600">
                            <Eye size={14} />
                          </button>
                          <button title="PDF 다운로드" className="p-1 bg-indigo-50 rounded hover:bg-indigo-100 transition-colors text-indigo-700">
                            <FileText size={14} />
                          </button>
                          <button title="Excel 다운로드" className="p-1 bg-green-50 rounded hover:bg-green-100 transition-colors text-green-600">
                            <Download size={14} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-gray-500">총 {filteredReports.length}건 표시</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white cursor-not-allowed text-gray-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>

        {/* 템플릿 관리 */}
        <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
          <h3 className="text-sm font-semibold mb-4 text-gray-700">보고서 템플릿 관리</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="p-4 bg-green-50 rounded-lg border-2 border-green-200">
              <div className="font-medium text-sm text-green-800 mb-1">기본 취약점 보고서</div>
              <div className="text-xs text-gray-600 leading-relaxed">표준 진단 결과 포함 (취약점 목록, 심각도 분포, ASH 분석)</div>
              <div className="mt-2 text-xs font-medium text-green-700">활성화됨</div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
              <div className="font-medium text-sm text-gray-700 mb-1">Gap 분석 보고서</div>
              <div className="text-xs text-gray-600 leading-relaxed">ISMS/ISMS-P 준수 여부 및 개선 방안 제시</div>
              <div className="mt-2 text-xs font-medium text-gray-500">비활성화</div>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
              <div className="font-medium text-sm text-gray-700 mb-1">운영명세서 보고서</div>
              <div className="text-xs text-gray-600 leading-relaxed">ISMS-P 운영명세서 현황 요약</div>
              <div className="mt-2 text-xs font-medium text-gray-500">비활성화</div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
