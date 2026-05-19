// ============================================================
// 관리자 로그관리 페이지 (활용자 행위/이상로그)
// 활동 로그, 시스템 로그, 보안 로그 관리
// ============================================================

'use client';

import { useState } from 'react';
import { Activity, Search, Filter, Eye, AlertTriangle } from 'lucide-react';

export default function AdminLogsPage() {
  const [filter, setFilter] = useState('ALL'); // ALL | USER | SYSTEM | SECURITY
  const [searchTerm, setSearchTerm] = useState('');

  // Mock 로그 데이터 (실제에서는 DB 에서 조회)
  const logs = [
    { id: '1', userId: 'user@example.com', userName: '홍길동', actionType: 'OperationSpec_Write', targetResource: '/api/operations/update', ipAddress: '192.168.1.50', method: 'POST', statusCode: 200, timestamp: '2026-05-19 14:30:25', level: 'INFO' },
    { id: '2', userId: 'user@example.com', userName: '홍길동', actionType: 'Report_Download', targetResource: '/api/reports/download', ipAddress: '192.168.1.50', method: 'GET', statusCode: 200, timestamp: '2026-05-19 14:25:10', level: 'INFO' },
    { id: '3', userId: 'user@example.com', userName: '홍길동', actionType: 'Diagnosis_Run', targetResource: '/api/diagnoses/run', ipAddress: '192.168.1.50', method: 'POST', statusCode: 200, timestamp: '2026-05-19 14:20:00', level: 'INFO' },
    { id: '4', userId: 'admin@example.com', userName: '이관리', actionType: 'User_Approve', targetResource: '/api/users/approve', ipAddress: '192.168.1.100', method: 'POST', statusCode: 200, timestamp: '2026-05-19 13:45:30', level: 'INFO' },
    { id: '5', userId: 'user@example.com', userName: '홍길동', actionType: 'Login', targetResource: '/api/auth/login', ipAddress: '192.168.1.50', method: 'POST', statusCode: 200, timestamp: '2026-05-19 13:00:15', level: 'INFO' },
    { id: '6', userId: 'user@example.com', userName: '홍길동', actionType: 'Login_Failed', targetResource: '/api/auth/login', ipAddress: '203.45.67.89', method: 'POST', statusCode: 401, timestamp: '2026-05-19 12:30:22', level: 'WARNING' },
    { id: '7', userId: null, userName: null, actionType: 'System_Backup', targetResource: '/api/system/backup', ipAddress: '127.0.0.1', method: 'POST', statusCode: 200, timestamp: '2026-05-19 03:00:00', level: 'INFO' },
    { id: '8', userId: null, userName: null, actionType: 'System_Check', targetResource: '/api/system/health', ipAddress: '127.0.0.1', method: 'GET', statusCode: 200, timestamp: '2026-05-19 02:00:00', level: 'INFO' },
    { id: '9', userId: 'user@example.com', userName: '홍길동', actionType: 'Gap_Analysis_Run', targetResource: '/api/gap-analysis/run', ipAddress: '192.168.1.50', method: 'POST', statusCode: 200, timestamp: '2026-05-18 16:45:30', level: 'INFO' },
    { id: '10', userId: 'user@example.com', userName: '홍길동', actionType: 'Login_Failed', targetResource: '/api/auth/login', ipAddress: '112.34.56.78', method: 'POST', statusCode: 401, timestamp: '2026-05-18 15:20:10', level: 'WARNING' },
  ];

  const filteredLogs = logs.filter(log => {
    if (filter !== 'ALL' && log.level.toLowerCase() !== filter.toLowerCase()) return false;
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return log.userId?.toLowerCase().includes(searchLower) || 
             log.userName?.toLowerCase().includes(searchLower) ||
             log.actionType.toLowerCase().includes(searchLower) ||
             log.ipAddress?.includes(searchTerm);
    }
    return true;
  });

  const getLevelColor = (level: string) => {
    if (level === 'INFO') return '#6B7280';
    if (level === 'WARNING') return '#EF9F27';
    if (level === 'ERROR' || level === 'CRITICAL') return '#DC2626';
    return '#6B7280';
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-slate-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold">로그 관리</h1>
            <p className="mt-1 text-sm text-slate-500">이용자 행위 및 시스템 로그 감사 추적</p>
          </div>
          <button className="px-5 py-2.5 bg-sky-50 rounded-lg text-blue-700 font-medium text-sm hover:bg-sky-100 transition-colors">📄 로그 내보내기</button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-[300px]">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input 
              type="text" 
              placeholder='사용자, 행위, IP 주소로 검색...' 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-10 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          
          <select 
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="ALL">전체</option>
            <option value="INFO">INFO</option>
            <option value="WARNING">WARNING</option>
            <option value="ERROR">ERROR</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>

          <select 
            onChange={(e) => setFilter(e.target.value)}
            className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="ALL">모든 로그</option>
            <option value="USER">이용자 행위</option>
            <option value="SYSTEM">시스템 로그</option>
            <option value="SECURITY">보안 로그</option>
          </select>
        </section>

        {/* 로그 목록 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-slate-700">로그 목록 ({filteredLogs.length}건)</h3>
            <div className="flex gap-2">
              <button onClick={() => setFilter('ALL')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === 'ALL' ? 'bg-sky-50 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>전체</button>
              <button onClick={() => setFilter('USER')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === 'USER' ? 'bg-sky-50 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>이용자</button>
              <button onClick={() => setFilter('SYSTEM')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === 'SYSTEM' ? 'bg-sky-50 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>시스템</button>
              <button onClick={() => setFilter('SECURITY')} className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${filter === 'SECURITY' ? 'bg-sky-50 text-blue-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>보안</button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b-2 border-slate-200">
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[40px]">번호</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[200px]">사용자</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[250px]">행위</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[300px]">자원/목표</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[100px]">상태</th>
                  <th className="px-3 py-3 text-left text-slate-500 font-medium w-[140px]">IP 주소</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[130px]">로그 레벨</th>
                  <th className="px-3 py-3 text-right text-slate-500 font-medium w-[160px]">일시</th>
                  <th className="px-3 py-3 text-center text-slate-500 font-medium w-[80px]">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => (
                  <tr key={log.id} className="border-b border-slate-100">
                    <td className="px-3 py-3 text-center text-xs text-slate-400">{index + 1}</td>
                    <td className="px-3 py-3">
                      {log.userId ? (
                        <div className="text-xs">
                          <div className="font-medium">{log.userName || log.userId}</div>
                          <div className="text-[11px] text-slate-400">{log.userId}</div>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-block bg-slate-100 px-2 py-1 rounded text-[11px]">{log.actionType}</span>
                    </td>
                    <td className="px-3 py-3 text-xs font-mono">{log.targetResource || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      {log.statusCode >= 400 ? (
                        <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 px-2 py-1 rounded text-xs">
                          <AlertTriangle size={12} /> {log.statusCode}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> {log.statusCode}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs font-mono">{log.ipAddress || '-'}</td>
                    <td className={`px-3 py-3 text-right font-medium ${getLevelColor(log.level)}`}>{log.level}</td>
                    <td className="px-3 py-3 text-right text-xs text-slate-500">{log.timestamp}</td>
                    <td className="px-3 py-3 text-center">
                      <button title="상세 보기" className="p-1 bg-slate-100 rounded hover:bg-slate-200 transition-colors text-lg">👁️</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 페이지네이션 */}
          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-slate-500">총 {filteredLogs.length}件中 보기</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-white cursor-not-allowed text-slate-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-slate-300 rounded-md text-sm bg-sky-50 text-blue-700 hover:bg-sky-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>

        {/* KPI 요약 */}
        <section className="grid grid-cols-[repeat(4,1fr)] gap-4 mt-6">
          <KPICard label='총 로그 수' value={logs.length.toString()} color='#378ADD' />
          <KPICard label='INFO' value={(logs.filter((l) => l.level === 'INFO').length).toString()} color='#6B7280' />
          <KPICard label='WARNING' value={(logs.filter((l) => l.level === 'WARNING').length).toString()} color='#EF9F27' />
          <KPICard label='ERROR/CRITICAL' value={(logs.filter((l) => ['ERROR', 'CRITICAL'].includes(l.level)).length).toString()} color='#DC2626' />
        </section>

        {/* 이상 로그 경고 */}
        {logs.some((log) => log.level === 'WARNING' || log.level === 'ERROR') && (
          <section className="bg-yellow-50 rounded-xl p-5 border-2 border-yellow-200 mt-6">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle size={20} className="text-yellow-700" />
              <h3 className="text-sm font-semibold text-yellow-800">이상 로그 발견</h3>
            </div>
            <p className="text-xs text-yellow-800">
              {logs.filter((log) => log.level === 'WARNING' || log.level === 'ERROR').map((log) => (
                <span key={log.id} className="inline mb-1 mr-3">
                  [{log.actionType}] {log.userId ? log.userName : '시스템'} - {log.targetResource} (HTTP {log.statusCode})
                </span>
              ))}
            </p>
          </section>
        )}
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

function CheckCircle({ ...props }: any) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="16" 
      height="16" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
      {...props}
    >
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
  );
}
