'use client';

import { useState, useEffect } from 'react';
import { Shield, Trash2, Plus, Minus, RefreshCw, Search, Eye } from 'lucide-react';

interface UserWithReports {
  id: string;
  name: string | null;
  email: string;
  role: string;
  planType: string;
  diagnosisCount: number;
  maxDiagnosisCount: number;
  reports: Array<{
    id: string;
    title: string | null;
    summary: string | null;
    findings: any;
    riskLevel: string | null;
    score: number | null;
    recommendations: string[];
    status: string;
    assetType: string | null;
    osType: string | null;
    originalFilename: string | null;
    fileName: string | null;
    filePath: string | null;
  }>;
}

export default function AdminDiagnosePage() {
  const [users, setUsers] = useState<UserWithReports[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserWithReports | null>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/diagnose');
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('사용자 로딩 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdjustDiagnose = async (userId: string, action: string) => {
    try {
      const res = await fetch('/api/admin/diagnose', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action }),
      });

      if (res.ok) {
        await fetchUsers();
        alert('진단 횟수가 조정되었습니다.');
      }
    } catch (error) {
      console.error('조정 실패:', error);
    }
  };

  const handleSetMaxDiagnose = async (userId: string, count: number) => {
    try {
      const res = await fetch('/api/admin/diagnose', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, action: 'set_max', maxDiagnosisCount: count }),
      });

      if (res.ok) {
        await fetchUsers();
        alert('최대 진단 횟수가 설정되었습니다.');
      }
    } catch (error) {
      console.error('설정 실패:', error);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm('정말로 이 진단 보고서를 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`/api/admin/diagnose/reports?id=${reportId}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        alert('진단 보고서가 삭제되었습니다.');
        
        if (selectedUser && selectedUser.reports) {
          const updatedReports = selectedUser.reports.filter(r => r.id !== reportId);
          setSelectedUser({ ...selectedUser, reports: updatedReports });
        }
        
        await fetchUsers();
      }
    } catch (error) {
      console.error('삭제 실패:', error);
    }
  };

  const handleViewFullReport = async (reportId: string) => {
    try {
      const res = await fetch(`/api/admin/diagnose/reports?id=${reportId}`);
      if (res.ok) {
        const data = await res.json();
        if (data && selectedUser) {
          const updatedUser = { ...selectedUser, reports: selectedUser.reports.map(r => 
            r.id === reportId ? { ...r, ...data } : r
          )};
          setSelectedUser(updatedUser);
        }
      }
    } catch (error) {
      console.error('상세 조회 실패:', error);
      alert('상세 결과를 불러올 수 없습니다');
    }
  };

  const filteredUsers = users.filter(user => 
    user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Shield className="h-8 w-8 text-cyan-500" />
            서버진단 관리
          </h1>
          <p className="text-slate-400 mt-1">사용자의 진단 내역을 관리하고 진단 횟수를 조정하세요</p>
        </div>
        <button onClick={fetchUsers} className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2">
          <RefreshCw className="h-4 w-4" /> 새로고침
        </button>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="이메일, 이름으로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white placeholder-slate-500"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-slate-400">로딩 중...</div>
      ) : (
        <div className="bg-slate-900/50 rounded-lg border border-slate-800 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-800/50">
              <tr>
                <th className="p-4 font-medium text-slate-300">사용자</th>
                <th className="p-4 font-medium text-slate-300">플랜</th>
                <th className="p-4 font-medium text-slate-300">진단 횟수</th>
                <th className="p-4 font-medium text-slate-300">최대 횟수</th>
                <th className="p-4 font-medium text-slate-300">남은 횟수</th>
                <th className="p-4 font-medium text-slate-300">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-800/30">
                  <td className="p-4">
                    <div className="font-medium text-white">{user.name || '미지정'}</div>
                    <div className="text-sm text-slate-400">{user.email}</div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      user.planType === 'PREMIUM' ? 'bg-purple-900/50 text-purple-400' :
                      user.planType === 'STANDARD' ? 'bg-blue-900/50 text-blue-400' :
                      'bg-slate-700 text-slate-400'
                    }`}>
                      {user.planType || 'FREE'}
                    </span>
                  </td>
                  <td className="p-4 text-lg font-bold text-white">{user.diagnosisCount || 0}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        defaultValue={user.maxDiagnosisCount || 1}
                        onChange={(e) => handleSetMaxDiagnose(user.id, parseInt(e.target.value))}
                        className="w-20 bg-slate-800 border border-slate-700 rounded px-2 py-1 text-white text-center"
                      />
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-lg font-bold ${
                      Math.max(0, (user.maxDiagnosisCount || 1) - (user.diagnosisCount || 0)) > 0 
                        ? 'text-green-400' : 'text-red-400'
                    }`}>
                      {Math.max(0, (user.maxDiagnosisCount || 1) - (user.diagnosisCount || 0))}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleAdjustDiagnose(user.id, 'increment')} className="p-2 hover:bg-green-900/50 rounded text-green-400" title="+1">
                        <Plus className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleAdjustDiagnose(user.id, 'decrement')} className="p-2 hover:bg-yellow-900/50 rounded text-yellow-400" title="-1">
                        <Minus className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleAdjustDiagnose(user.id, 'reset')} className="p-2 hover:bg-blue-900/50 rounded text-blue-400" title="초기화">
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button onClick={() => setSelectedUser(user)} className="p-2 hover:bg-slate-700 rounded text-slate-400" title="조회">
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredUsers.length === 0 && (
            <div className="p-8 text-center text-slate-500">검색 결과가 없습니다.</div>
          )}
        </div>
      )}

      {selectedUser && selectedUser.reports && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white">{selectedUser.name || '미지정'}님의 진단 내역</h2>
                <p className="text-sm text-slate-400">{selectedUser.email}</p>
              </div>
              <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-slate-800 rounded text-slate-400">✕</button>
            </div>

            <div className="space-y-4">
              {selectedUser.reports.map((report: any) => (
                <div key={report.id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-white">{report.title || '진단 보고서'}</h3>
                    <div className="flex items-center gap-2">
                      <button onClick={() => handleViewFullReport(report.id)} className="p-1 hover:bg-cyan-900/50 rounded text-cyan-400" title="전체 결과 보기">
                        <Eye className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteReport(report.id)} className="p-1 hover:bg-red-900/50 rounded text-red-400">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><span className="text-slate-500">자산:</span><span className="text-white ml-2">{report.assetType || '-'}</span></div>
                    <div><span className="text-slate-500">OS:</span><span className="text-white ml-2">{report.osType || '-'}</span></div>
                    <div><span className="text-slate-500">위험도:</span><span className={`ml-2 ${report.riskLevel === 'CRITICAL' ? 'text-red-400' : report.riskLevel === 'HIGH' ? 'text-orange-400' : 'text-green-400'}`}>{report.riskLevel || '-'}</span></div>
                    <div><span className="text-slate-500">점수:</span><span className="text-white ml-2">{report.score || '-'}</span></div>
                  </div>
                  <div className="mt-2 text-xs text-slate-500">{new Date(report.createdAt).toLocaleString('ko-KR')}</div>
                </div>
              ))}
              {selectedUser.reports.length === 0 && (
                <div className="text-center py-8 text-slate-500">진단 내역이 없습니다.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
