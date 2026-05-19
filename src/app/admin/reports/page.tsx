// ============================================================
// 관리자 보고서관리 페이지
// 보고서 생성, 다운로드, 권한 관리, 템플릿 관리
// ============================================================

'use client';

import { useState } from 'react';
import { FileText, Download, Eye, Edit, Trash2, Plus, CheckCircle, Activity } from 'lucide-react';

export default function AdminReportsPage() {
  const [reports, setReports] = useState([
    { id: '1', userId: 'user@example.com', assetName: 'prod-web-01', title: 'prod-web-01 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-15 14:30', fileUrl: '/reports/report_20260515_prod-web-01.pdf' },
    { id: '2', userId: 'user@example.com', assetName: 'prod-db-01', title: 'prod-db-01 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-14 09:00', fileUrl: '/reports/report_20260514_prod-db-01.pdf' },
    { id: '3', userId: 'admin@example.com', assetName: null, title: 'ISMS Gap 분석 보고서 v2.0', type: 'GAP_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-13 16:45', fileUrl: '/reports/gap_20260513_ISMS-P.pdf' },
    { id: '4', userId: 'user@example.com', assetName: 'win-ad-01', title: 'win-ad-01 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'PENDING', createdAt: '2026-05-12 11:20', fileUrl: null },
    { id: '5', userId: 'test@example.com', assetName: 'app-server-02', title: 'app-server-02 취약점 진단 보고서', type: 'VULN_ANALYSIS', status: 'COMPLETED', createdAt: '2026-05-10 08:30', fileUrl: '/reports/report_20260510_app-server-02.pdf' },
  ]);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">보고서 관리</h1>
            <p className="mt-1 text-sm text-slate-500">진단 보고서 생성, 다운로드 및 권한 관리</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-green-50 rounded-lg text-green-700 font-medium text-sm hover:bg-green-100 transition-colors">
            <Plus size={16} /> 보고서 생성
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <input type="text" placeholder='보고서명 또는 자산명 검색...' className="flex-1 min-w-[200px] px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20" />
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>VULN_ANALYSIS</option>
            <option>GAP_ANALYSIS</option>
            <option>OPERATION_STATEMENT</option>
          </select>
          <select className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20">
            <option>전체</option>
            <option>COMPLETED</option>
            <option>PENDING</option>
          </select>
        </section>

        {/* 보고서 목록 테이블 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-slate-200">
                  <th className="px-3 py-3 text-center text-slate-400 font-medium w-[40px]">번호</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium">사용자</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[180px]">자산명</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[300px]">보고서명</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[130px]">유형</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[100px]">상태</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[140px]">생성일시</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[140px]">작업</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report, index) => (
                  <tr key={report.id} className="border-b border-slate-100">
                    <td className="px-3 py-3 text-center text-xs text-slate-400">{index + 1}</td>
                    <td className="px-3 py-3 text-xs text-slate-600">{report.userId}</td>
                    <td className="px-3 py-3 font-medium">{report.assetName || '-'}</td>
                    <td className="px-3 py-3">{report.title}</td>
                    <td className="px-3 py-3 text-center text-xs">{report.type}</td>
                    <td className="px-3 py-3 text-center">
                      {report.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> 완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs">
                            <Activity size={12} /> 생성 대기
                          </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right text-xs text-slate-500">{report.createdAt}</td>
                    <td className="px-3 py-3 text-center">
                      {report.status === 'COMPLETED' && (
                        <div className="flex gap-1 justify-center">
                          <button title="보기" className="p-1 bg-slate-100 rounded hover:bg-slate-200 transition-colors text-lg">👁️</button>
                          <button title="PDF 다운로드" className="p-1 bg-sky-50 rounded hover:bg-sky-100 transition-colors text-blue-700">📄</button>
                          <button title="Excel 다운로드" className="p-1 bg-green-50 rounded hover:bg-green-100 transition-colors text-green-600">📊</button>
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
          <KPICard label='총 보고서 수' value={reports.length.toString()} color='#378ADD' />
          <KPICard label='완료됨' value={(reports.filter((r) => r.status === 'COMPLETED').length).toString()} color='#639922' />
          <KPICard label='대기 중' value={(reports.filter((r) => r.status === 'PENDING').length).toString()} color='#EF9F27' />
          <KPICard label='PDF 보고서' value={reports.filter((r) => r.type === 'VULN_ANALYSIS').length.toString()} color='#378ADD' />
        </section>

        {/* 템플릿 관리 */}
        <section className="bg-white rounded-xl p-5 shadow-sm mt-6">
          <h3 className="text-sm font-semibold mb-4 text-slate-700">보고서 템플릿 관리</h3>
          <div className="grid grid-cols-[repeat(2,1fr)] gap-4">
            <TemplateCard name='기본 취약점 보고서' description='표준 진단 결과 포함 (취약점 목록، 심각도 분포, ASH 분석)' active={true} />
            <TemplateCard name='Gap 분석 보고서' description='ISMS/ISMS-P 준수 여부 및 개선 방안 제시' active={false} />
            <TemplateCard name='운영명세서 보고서' description='ISMS-P 운영명세서 현황 요약' active={false} />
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

function TemplateCard({ name, description, active }: any) {
  return (
    <div style={{ padding: '16px', background: active ? '#F0FDF4' : '#F9FAFB', borderRadius: '8px', border: `2px solid ${active ? '#A7F3D0' : '#E5E7EB'}` }}>
      <div style={{ fontWeight: '500', marginBottom: '4px', color: active ? '#166534' : '#6B7280' }}>{name}</div>
      <div style={{ fontSize: '12px', color: '#9CA3AF', lineHeight: '1.6' }}>{description}</div>
    </div>
  );
}
