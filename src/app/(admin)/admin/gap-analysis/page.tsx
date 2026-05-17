'use client';

import { useEffect, useState } from 'react';
import { Search, RefreshCw, FileText, Eye, Trash2, Plus, Edit3, X, ChevronDown, ChevronUp } from 'lucide-react';

interface GapAnalysisItem {
  id: string;
  userId: string;
  year: number;
  controlArea: string;
  controlItem: string;
  controlPurpose: string;
  virtualAsset: string | null;
  mainCheckItems: string;
  evaluation: string | null;
  currentStatus: string | null;
  assessment: string | null;
  score: number | null;
  improvementPlan: string | null;
  relatedEvidence: string | null;
  interviewTarget: string | null;
  createdAt: string;
}

interface GapReport {
  id: string;
  userId: string;
  year: number;
  title: string | null;
  summary: string | null;
  items: any;
  overallScore: number | null;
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

const ADMIN_GAP_ITEMS: GapAnalysisItem[] = [
  {
    id: 'admin-gap-1', userId: 'admin-user-1', year: 2026, controlArea: '관리체계', controlItem: 'A.5 경영진의 참여', controlPurpose: '경영진이 정보보호에 대한 리더십을 발휘하고 책임을 져야 함', virtualAsset: null, mainCheckItems: '정책 수립 및 승인, 조직 구조 설정', evaluation: '미평가', currentStatus: null, assessment: null, score: null, improvementPlan: null, relatedEvidence: null, interviewTarget: null, createdAt: new Date().toISOString(),
  },
  {
    id: 'admin-gap-2', userId: 'admin-user-1', year: 2026, controlArea: '보호대책', controlItem: 'B.3 접근 통제', controlPurpose: '정보자산에 대한 접근을 통제하여 무단 접근을 방지해야 함', virtualAsset: null, mainCheckItems: '접근 제어 목록 관리', evaluation: '미평가', currentStatus: null, assessment: null, score: null, improvementPlan: null, relatedEvidence: null, interviewTarget: null, createdAt: new Date().toISOString(),
  },
];

export default function AdminGapAnalysisPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [gapReports, setGapReports] = useState<GapReport[]>([]);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userGapItems, setUserGapItems] = useState<GapAnalysisItem[]>([]);
  const [year, setYear] = useState(2026);
  const [editingItem, setEditingItem] = useState<GapAnalysisItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchUserGapItems(selectedUser);
    }
  }, [selectedUser, year]);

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

  const fetchUserGapItems = async (userId: string) => {
    try {
      const res = await fetch(`/api/gap-analysis?year=${year}`);
      if (res.ok) {
        const data = await res.json();
        setUserGapItems(data.items || []);
      }
    } catch (err) {
      console.error('Failed to fetch gap items:', err);
    }
  };

  const handleSaveGapItem = async () => {
    if (!editingItem) return;
    try {
      const res = await fetch(`/api/gap-analysis?id=${editingItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editingItem }),
      });
      if (res.ok) {
        alert('갭 분석 항목이 저장되었습니다.');
        setEditingItem(null);
        fetchUserGapItems(selectedUser!);
      } else {
        const data = await res.json();
        alert(data.error || '저장 실패');
      }
    } catch (err) {
      console.error('Save failed:', err);
      alert('저장 중 오류 발생');
    }
  };

  const handleDeleteGapItem = async (id: string) => {
    if (!confirm('정말로 이 항목을 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/gap-analysis?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        alert('삭제되었습니다.');
        fetchUserGapItems(selectedUser!);
      } else {
        const data = await res.json();
        alert(data.error || '삭제 실패');
      }
    } catch (err) {
      console.error('Delete failed:', err);
      alert('삭제 중 오류 발생');
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileText className="h-8 w-8 text-cyan-500" />
            Gap Analysis & 운영명세서 관리
          </h1>
          <p className="text-slate-400 mt-1">이용자별 갭분석 및 운영명서수를 관리하세요</p>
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
                <div className="flex items-center gap-3">
                  <select
                    value={selectedUser === user.id ? '' : year}
                    onChange={(e) => {
                      const newYear = parseInt(e.target.value);
                      setSelectedUser(user.id);
                      setYear(newYear);
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-800 text-white px-3 py-2"
                  >
                    {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}년</option>)}
                  </select>
                  <button
                    onClick={() => setSelectedUser(user.id)}
                    className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                  >
                    <Eye className="h-4 w-4" /> 갭분석 관리
                  </button>
                </div>
              </div>

              <div className="p-4">
                <h3 className="text-sm font-medium text-slate-400 mb-3">운영명세서 현황</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {[
                    { field: '1.관리체계 수립 및 운영', item: '1.1 관리체계 기반 마련', detail: '1.1.1 경영진의 참여' },
                    { field: '1.관리체계 수립 및 운영', item: '1.2 위험 관리', detail: '1.2.1 정보자산 식별' },
                    { field: '2.보호대책 요구사항', item: '2.1 접근 통제', detail: '2.1.1 접근 제어 목록' },
                    { field: '3.개인정보 처리단계별 요구사항', item: '3.1 개인정보 수집', detail: '3.1.1 수집 목적 명시' },
                  ].map((stmt) => (
                    <div key={stmt.field} className="bg-slate-800/30 rounded-lg p-4 border border-slate-700">
                      <div className="text-xs text-slate-500 mb-1">{stmt.field}</div>
                      <div className="font-medium text-white mb-1">{stmt.item}</div>
                      <div className="text-sm text-slate-400">{stmt.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}

          {users.filter(u => !searchTerm || u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase()))).length === 0 && (
            <div className="p-8 text-center text-slate-500">검색 결과가 없습니다.</div>
          )}
        </div>
      )}

      {selectedUser && userGapItems.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-white">{users.find(u => u.id === selectedUser)?.name || selectedUser}님의 Gap Analysis</h2>
                <p className="text-sm text-slate-400">{year}년</p>
              </div>
              <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-slate-800 rounded text-slate-400">✕</button>
            </div>

            <div className="space-y-4">
              {userGapItems.map((item) => (
                <div key={item.id} className="bg-slate-800/50 rounded-lg p-4 border border-slate-700">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-white">{item.controlArea} - {item.controlItem}</h3>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setEditingItem(item)} className="p-1 hover:bg-cyan-900/50 rounded text-cyan-400" title="편집">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDeleteGapItem(item.id)} className="p-1 hover:bg-red-900/50 rounded text-red-400" title="삭제">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div><span className="text-slate-500">통제 목적:</span><span className="text-white ml-2">{item.controlPurpose}</span></div>
                    <div><span className="text-slate-500">주요 확인사항:</span><span className="text-white ml-2 line-clamp-2">{item.mainCheckItems}</span></div>
                    <div><span className="text-slate-500">평가:</span><span className={`ml-2 ${item.assessment === 'Compliant' ? 'text-green-400' : item.assessment === 'Non-Compliant' ? 'text-red-400' : 'text-slate-400'}`}>{item.assessment || '-'}</span></div>
                    <div><span className="text-slate-500">현황 및 문제점:</span><span className="text-white ml-2 line-clamp-1">{item.currentStatus || '-'}</span></div>
                    <div><span className="text-slate-500">개선 방안:</span><span className="text-white ml-2 line-clamp-2">{item.improvementPlan || '-'}</span></div>
                  </div>
                </div>
              ))}
              {userGapItems.length === 0 && (
                <div className="text-center py-8 text-slate-500">갭 분석 항목이 없습니다.</div>
              )}
            </div>

            {/* Add/Edit Modal */}
            {editingItem && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
                <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-bold text-white">{editingItem.controlArea} - {editingItem.controlItem} 편집</h3>
                    <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white">✕</button>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">통제 목적</label>
                      <input type="text" value={editingItem.controlPurpose} onChange={e => setEditingItem({ ...editingItem, controlPurpose: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">주요 확인사항</label>
                      <textarea value={editingItem.mainCheckItems} onChange={e => setEditingItem({ ...editingItem, mainCheckItems: e.target.value })} rows={3} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">평가</label>
                      <select value={editingItem.assessment || ''} onChange={e => setEditingItem({ ...editingItem, assessment: e.target.value })} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white">
                        <option value="">선택</option>
                        <option value="Compliant">준수 (Compliant)</option>
                        <option value="Non-Compliant">비준수 (Non-Compliant)</option>
                        <option value="N/A">해당없음 (N/A)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">현황 및 문제점</label>
                      <textarea value={editingItem.currentStatus || ''} onChange={e => setEditingItem({ ...editingItem, currentStatus: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-400 mb-1">개선 방안</label>
                      <textarea value={editingItem.improvementPlan || ''} onChange={e => setEditingItem({ ...editingItem, improvementPlan: e.target.value })} rows={2} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white" />
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end gap-3">
                    <button onClick={() => setEditingItem(null)} className="px-4 py-2 rounded-lg border border-slate-700 text-sm font-medium text-slate-400 hover:text-white">취소</button>
                    <button onClick={handleSaveGapItem} className="px-6 py-2 rounded-lg bg-cyan-600 text-sm font-medium text-white hover:bg-cyan-500">저장</button>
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
