'use client';

import { useState } from 'react';
import { Activity, Search, Filter, Eye, AlertTriangle, CheckCircle, XCircle, ShieldAlert, Download } from 'lucide-react';

export default function AdminLogsPage() {
  const [filterLevel, setFilterLevel] = useState('ALL');
  const [filterType, setFilterType] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const logs = [
    { id: '1', userId: 'user@example.com', userName: '홍길동', actionType: 'LOGIN', targetResource: '/api/auth/login', ipAddress: '192.168.1.50', statusCode: 200, timestamp: '2026-05-19 14:30:25', level: 'INFO', type: 'USER' },
    { id: '2', userId: 'user@example.com', userName: '홍길동', actionType: 'REPORT_DOWNLOAD', targetResource: '/api/reports/download', ipAddress: '192.168.1.50', statusCode: 200, timestamp: '2026-05-19 14:25:10', level: 'INFO', type: 'USER' },
    { id: '3', userId: 'user@example.com', userName: '홍길동', actionType: 'DIAGNOSIS_RUN', targetResource: '/api/diagnoses/run', ipAddress: '192.168.1.50', statusCode: 200, timestamp: '2026-05-19 14:20:00', level: 'INFO', type: 'USER' },
    { id: '4', userId: 'admin@example.com', userName: '이관리', actionType: 'USER_APPROVE', targetResource: '/api/users/approve', ipAddress: '192.168.1.100', statusCode: 200, timestamp: '2026-05-19 13:45:30', level: 'INFO', type: 'USER' },
    { id: '5', userId: 'user@example.com', userName: '홍길동', actionType: 'LOGIN_FAILED', targetResource: '/api/auth/login', ipAddress: '203.45.67.89', statusCode: 401, timestamp: '2026-05-19 12:30:22', level: 'WARNING', type: 'SECURITY' },
    { id: '6', userId: null, userName: null, actionType: 'SYSTEM_BACKUP', targetResource: '/api/system/backup', ipAddress: '127.0.0.1', statusCode: 200, timestamp: '2026-05-19 03:00:00', level: 'INFO', type: 'SYSTEM' },
    { id: '7', userId: null, userName: null, actionType: 'SYSTEM_HEALTH_CHECK', targetResource: '/api/system/health', ipAddress: '127.0.0.1', statusCode: 200, timestamp: '2026-05-19 02:00:00', level: 'INFO', type: 'SYSTEM' },
    { id: '8', userId: 'user@example.com', userName: '홍길동', actionType: 'GAP_ANALYSIS_RUN', targetResource: '/api/gap-analysis/run', ipAddress: '192.168.1.50', statusCode: 200, timestamp: '2026-05-18 16:45:30', level: 'INFO', type: 'USER' },
    { id: '9', userId: 'user@example.com', userName: '홍길동', actionType: 'LOGIN_FAILED', targetResource: '/api/auth/login', ipAddress: '112.34.56.78', statusCode: 401, timestamp: '2026-05-18 15:20:10', level: 'WARNING', type: 'SECURITY' },
    { id: '10', userId: 'test@example.com', userName: '김테스트', actionType: 'ASSET_CREATE', targetResource: '/api/assets', ipAddress: '192.168.1.75', statusCode: 201, timestamp: '2026-05-18 14:10:05', level: 'INFO', type: 'USER' },
  ];

  const filteredLogs = logs.filter(log => {
    if (filterLevel !== 'ALL' && log.level !== filterLevel) return false;
    if (filterType !== 'ALL' && log.type !== filterType) return false;
    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      return log.userId?.toLowerCase().includes(searchLower) ||
             log.userName?.toLowerCase().includes(searchLower) ||
             log.actionType.toLowerCase().includes(searchLower) ||
             log.ipAddress?.includes(searchTerm);
    }
    return true;
  });

  const totalLogs = logs.length;
  const infoLogs = logs.filter(l => l.level === 'INFO').length;
  const warningLogs = logs.filter(l => l.level === 'WARNING').length;
  const errorLogs = logs.filter(l => l.level === 'ERROR' || l.level === 'CRITICAL').length;

  const suspiciousLogs = logs.filter(l => l.level === 'WARNING');

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      {/* 헤더 */}
      <header className="bg-white border-b border-gray-200 px-6 py-5">
        <div className="flex justify-between items-center max-w-[1400px] mx-auto">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">로그 관리</h1>
            <p className="mt-1 text-sm text-gray-500">이용자 행위 및 시스템 로그 감사 추적</p>
          </div>
          <button className="flex items-center gap-2 px-5 py-2.5 bg-indigo-50 rounded-lg text-indigo-700 font-medium text-sm hover:bg-indigo-100 transition-colors">
            <Download size={16} /> 로그 내보내기
          </button>
        </div>
      </header>

      <main className="p-6 max-w-[1400px] mx-auto">
        {/* KPI 요약 */}
        <section className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">총 로그 수</div>
            <div className="text-3xl font-bold text-gray-700">{totalLogs}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">INFO</div>
            <div className="text-3xl font-bold text-gray-600">{infoLogs}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">WARNING</div>
            <div className="text-3xl font-bold text-yellow-600">{warningLogs}</div>
          </div>
          <div className="bg-white rounded-xl p-5 shadow-sm">
            <div className="text-xs text-gray-500 mb-1">ERROR/CRITICAL</div>
            <div className="text-3xl font-bold text-red-600">{errorLogs}</div>
          </div>
        </section>

        {/* 필터 */}
        <section className="flex gap-3 mb-5 flex-wrap">
          <div className="relative flex-1 min-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="사용자, 행위, IP 주소로 검색..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <select value={filterLevel} onChange={e => setFilterLevel(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">전체 레벨</option>
            <option value="INFO">INFO</option>
            <option value="WARNING">WARNING</option>
            <option value="ERROR">ERROR</option>
            <option value="CRITICAL">CRITICAL</option>
          </select>
          <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20">
            <option value="ALL">모든 로그</option>
            <option value="USER">이용자 행위</option>
            <option value="SYSTEM">시스템 로그</option>
            <option value="SECURITY">보안 로그</option>
          </select>
        </section>

        {/* 로그 목록 */}
        <section className="bg-white rounded-xl p-5 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b-2 border-gray-200">
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-12">번호</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-40">사용자</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-48">행위</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-64">자원/목표</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">상태</th>
                  <th className="px-3 py-3 text-left text-gray-500 font-medium w-32">IP 주소</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-20">타입</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-20">레벨</th>
                  <th className="px-3 py-3 text-right text-gray-500 font-medium w-36">일시</th>
                  <th className="px-3 py-3 text-center text-gray-500 font-medium w-16">작업</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => (
                  <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-3 py-3 text-center text-xs text-gray-400">{index + 1}</td>
                    <td className="px-3 py-3">
                      {log.userId ? (
                        <div className="text-xs">
                          <div className="font-medium">{log.userName || log.userId}</div>
                          <div className="text-[10px] text-gray-400">{log.userId}</div>
                        </div>
                      ) : <span className="text-xs text-gray-400">시스템</span>}
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-block bg-gray-100 px-2 py-1 rounded text-[10px] font-medium">{log.actionType}</span>
                    </td>
                    <td className="px-3 py-3 text-xs font-mono text-gray-500">{log.targetResource || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      {log.statusCode >= 400 ? (
                        <span className="inline-flex items-center gap-1.5 bg-red-50 text-red-600 px-2 py-1 rounded text-xs">
                          <XCircle size={12} /> {log.statusCode}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 px-2 py-1 rounded text-xs">
                          <CheckCircle size={12} /> {log.statusCode}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3 text-xs font-mono text-gray-500">{log.ipAddress || '-'}</td>
                    <td className="px-3 py-3 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${
                        log.type === 'SECURITY' ? 'bg-red-50 text-red-700' :
                        log.type === 'SYSTEM' ? 'bg-blue-50 text-blue-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {log.type}
                      </span>
                    </td>
                    <td className={`px-3 py-3 text-right font-medium text-xs ${
                      log.level === 'WARNING' ? 'text-yellow-600' :
                      log.level === 'ERROR' || log.level === 'CRITICAL' ? 'text-red-600' :
                      'text-gray-500'
                    }`}>
                      {log.level}
                    </td>
                    <td className="px-3 py-3 text-right text-xs text-gray-500">{log.timestamp}</td>
                    <td className="px-3 py-3 text-center">
                      <button title="상세 보기" className="p-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors text-gray-600">
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4">
            <span className="text-sm text-gray-500">총 {filteredLogs.length}건 표시</span>
            <div className="flex gap-1">
              <button disabled className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-white cursor-not-allowed text-gray-400">&lt; 이전</button>
              <button className="px-3 py-1.5 border border-gray-300 rounded-md text-sm bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition-colors">다음 &gt;</button>
            </div>
          </div>
        </section>

        {/* 이상 로그 경고 */}
        {suspiciousLogs.length > 0 && (
          <section className="bg-yellow-50 rounded-xl p-5 border-2 border-yellow-200 mt-6">
            <div className="flex items-center gap-3 mb-3">
              <ShieldAlert className="w-5 h-5 text-yellow-700" />
              <h3 className="text-sm font-semibold text-yellow-800">이상 로그 발견 ({suspiciousLogs.length}건)</h3>
            </div>
            <div className="space-y-2">
              {suspiciousLogs.map(log => (
                <div key={log.id} className="flex items-center gap-3 text-xs text-yellow-800 p-2 bg-yellow-100/50 rounded">
                  <AlertTriangle size={14} className="flex-shrink-0" />
                  <span className="font-medium">[{log.actionType}]</span>
                  <span>{log.userName || '시스템'} - {log.targetResource}</span>
                  <span className="ml-auto font-mono">{log.ipAddress}</span>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
