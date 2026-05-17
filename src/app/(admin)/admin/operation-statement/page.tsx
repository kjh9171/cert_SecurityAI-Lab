'use client';

import { useEffect, useState } from 'react';
import { Search, RefreshCw, FileText, Edit3, Trash2, Plus, Eye, X } from 'lucide-react';

interface OperationStatement {
  id: string;
  userId: string;
  year: number;
  field: string;
  item: string;
  detail: string;
  description: string;
  operationStatus: string;
  certType: string;
  operationDetail: string | null;
  nonSelectReason: string | null;
  relatedDocs: string | null;
  evidenceRecord: string | null;
  createdAt: string;
  updatedAt: string;
}

interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
  planType: string;
  diagnosisCount: number;
  maxDiagnosisCount: number;
}

export default function AdminOperationStatementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [statements, setStatements] = useState<OperationStatement[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userStatements, setUserStatements] = useState<OperationStatement[]>([]);
  const [editingStatement, setEditingStatement] = useState<OperationStatement | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users');
      if (res.ok) {
        const data = await res.json();
        setUsers(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserStatements = async (userId: string) => {
    try {
      const res = await fetch(`/api/admin/operation-statements?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        setUserStatements(data.statements || []);
      }
    } catch (err) {
      console.error('Failed to fetch statements:', err);
    }
  };

  useEffect(() => {
    if (selectedUser) {
      fetchUserStatements(selectedUser);
    }
  }, [selectedUser]);

  const handleSaveStatement = async () => {
    if (!editingStatement) return;
    try {
      const res = await fetch(`/api/admin/operation-statements?id=${editingStatement.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editingStatement }),
      });
      if (res.ok) {
        alert('운영명세서 항목이 저장되었습니다.');
        setEditingStatement(null);
        fetchUserStatements(selectedUser!);
      } else {
        const data = await res.json();
        alert(data.error || '저장 실패');
      }
    } catch (err) {
      console.error('Save failed:', err);
      alert('저장 중 오류 발생');
    }
  };

  const handleDeleteStatement = async (id: string) => {
    if (!confirm('정말로 이 항목을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/operation-statements?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert('삭제되었습니다.');
        fetchUserStatements(selectedUser!);
      } else {
        const data = await res.json();
        alert(data.error || '삭제 실패');
      }
    } catch (err) {
      console.error('Delete failed:', err);
      alert('삭제 중 오류 발생');
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
        <div className="grid gap-4 md:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-800" />)}</div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileText className="h-8 w-8 text-cyan-500" />
            운영명세서 관리
          </h1>
          <p className="text-slate-400 mt-1">이용자별 운영명서수를 관리하세요</p>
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
        <div className="space-y-6">
          {users.filter(u => !searchTerm || u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase()))).map(user => (
            <div key={user.id} className="bg-slate-900/50 rounded-lg border border-slate-800 overflow-hidden">
              <div className="p-4 flex items-center justify-between bg-slate-800/50">
                <div>
                  <h2 className="text-xl font-bold text-white">{user.name || '미지정'}</h2>
                  <p className="text-sm text-slate-400">{user.email}</p>
                </div>
                <button
                  onClick={() => setSelectedUser(user.id)}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                  <Eye className="h-4 w-4" /> 운영명세서 관리
                </button>
              </div>

              <div className="p-4">
                <h3 className="text-sm font-medium text-slate-400 mb-3">등록된 항목 ({userStatements.length}개)</h3>
                {userStatements.length > 0 ? (
                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {userStatements.map(stmt => (
                      <div key={stmt.id} className="bg-slate-800/30 rounded-lg p-3 border border-slate-700">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="text-sm font-medium text-white">{stmt.field}</div>
                            <div className="text-xs text-slate-500">{stmt.item} - {stmt.detail}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 rounded text-xs font-medium ${stmt.operationStatus === 'Y' ? 'bg-green-900/50 text-green-400' : stmt.operationStatus === 'N' ? 'bg-red-900/50 text-red-400' : 'bg-yellow-900/50 text-yellow-400'}`}>
                              {stmt.certType}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500 border border-dashed border-slate-700 rounded-lg">등록된 항목이 없습니다</div>
                )}
              </div>
            </div>
          ))}

          {users.filter(u => !searchTerm || u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase()))).length === 0 && (
            <div className="p-8 text-center text-slate-500">검색 결과가 없습니다.</div>
          )}
        </div>
      )}

      {selectedUser && userStatements.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white">{users.find(u => u.id === selectedUser)?.name || selectedUser}님의 운영명세서</h2>
                <p className="text-sm text-slate-400">등록된 항목 편집 및 삭제</p>
              </div>
              <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-slate-800 rounded text-slate-400">✕</button>
            </div>

            <div className="space-y-4">
              {userStatements.map(stmt => (
                <div key={stmt.id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium text-white">{stmt.field}</h3>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setEditingStatement(stmt)} className="p-1 hover:bg-cyan-900/50 rounded text-cyan-400" title="편집">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteStatement(stmt.id)} className="p-1 hover:bg-red-900/50 rounded text-red-400" title="삭제">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div><span className="text-slate-500">항목:</span><span className="text-white ml-2">{stmt.item} ({stmt.detail})</span></div>
                    <div><span className="text-slate-500">설명:</span><span className="text-white ml-2 line-clamp-2">{stmt.description}</span></div>
                    <div><span className="text-slate-500">운영여부:</span><span className={`ml-2 ${stmt.operationStatus === 'Y' ? 'text-green-400' : stmt.operationStatus === 'N' ? 'text-red-400' : 'text-yellow-400'}`}>{stmt.operationStatus}</span></div>
                    <div><span className="text-slate-500">인증구분:</span><span className="text-white ml-2">{stmt.certType}</span></div>
                  </div>
                  {stmt.operationDetail && (
                    <div className="mt-3 p-3 bg-slate-800/30 rounded-lg">
                      <span className="text-slate-500 text-xs">운영현황:</span><span className="text-white text-xs ml-2 line-clamp-3">{stmt.operationDetail}</span>
                    </div>
                  )}
                </div>
              ))}
              {userStatements.length === 0 && (
                <div className="text-center py-8 text-slate-500">등록된 항목이 없습니다.</div>
              )}
            </div>

            {/* Edit Modal */}
            {editingStatement && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-white">{editingStatement.field} 편집</h3>
                    <button onClick={() => setEditingStatement(null)} className="text-slate-400 hover:text-white">✕</button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">항목</label>
                      <input type="text" value={editingStatement.item} onChange={e => setEditingStatement({ ...editingStatement, item: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">상세항목</label>
                      <input type="text" value={editingStatement.detail} onChange={e => setEditingStatement({ ...editingStatement, detail: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">설명</label>
                      <textarea value={editingStatement.description} onChange={e => setEditingStatement({ ...editingStatement, description: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">운영여부</label>
                      <select value={editingStatement.operationStatus} onChange={e => setEditingStatement({ ...editingStatement, operationStatus: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                        <option value="Y">운영 (Y)</option>
                        <option value="N">미운영 (N)</option>
                        <option value="NA">해당없음 (N/A)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">인증구분</label>
                      <select value={editingStatement.certType} onChange={e => setEditingStatement({ ...editingStatement, certType: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                        <option value="ISMS">ISMS</option>
                        <option value="ISMS-P">ISMS-P</option>
                        <option value="ISMS&ISMS-P">ISMS&ISMS-P</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">운영현황</label>
                      <textarea value={editingStatement.operationDetail || ''} onChange={e => setEditingStatement({ ...editingStatement, operationDetail: e.target.value })} rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button onClick={() => setEditingStatement(null)} className="px-4 py-2 rounded-lg border border-slate-700 text-sm font-medium text-slate-400 hover:text-white">취소</button>
                    <button onClick={handleSaveStatement} className="px-6 py-2 rounded-lg bg-cyan-600 text-sm font-medium text-white hover:bg-cyan-500">저장</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
