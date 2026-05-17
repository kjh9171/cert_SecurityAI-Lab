'use client';

import { useEffect, useState } from 'react';
import { Search, RefreshCw, FileText, Eye, Trash2, Edit3, X, BarChart3, CheckCircle, AlertCircle, ClipboardCheck } from 'lucide-react';

interface GapAnalysisItem {
  id: string;
  userId: string;
  year: number;
  controlArea: string;
  controlItem: string;
  controlPurpose: string;
  mainCheckItems: string;
  evaluation: string | null;
  currentStatus: string | null;
  assessment: string | null;
  score: number | null;
  improvementPlan: string | null;
  createdAt: string;
}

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
}

interface User {
  id: string;
  name: string | null;
  email: string;
  role: string;
  planType: string;
}

interface UserStatus {
  userId: string;
  gapCompleted: number;
  gapTotal: number;
  gapProgress: number;
  statementY: number;
  statementN: number;
  statementNA: number;
  statementTotal: number;
  overallScore: number | null;
}

const GAP_CATEGORIES = [
  { area: '1.관리체계 수립 및 운영', items: ['A.5 경영진의 참여', 'A.6信息安全组织', 'A.7人力资源管理', 'A.8资产管理'] },
  { area: '2.보호对策要求', items: ['B.1访问控制', 'B.2 cryptography', 'B.3物理安全', 'B.4操作安全'] },
  { area: '3.个人信息处理阶段要求', items: ['C.1个人信息的收集', 'C.2个人信息的利用', 'C.3个人信息的提供', 'C.4个人信息的管理'] },
];

const OPERATION_FIELDS = [
  { field: '1.관리체계 수립 및 운영', items: ['1.1 관리체계 기반 마련', '1.2 위험 관리', '1.3信息安全治理'] },
  { field: '2.보호对策要求', items: ['2.1 접근 통제', '2.2 암호화', '2.3 물리적 보안', '2.4 운영 보안'] },
  { field: '3.개인정보 처리단계별 요구사항', items: ['3.1 개인정보 수집', '3.2 개인정보 이용', '3.3 개인정보 제공', '3.4 개인정보 파기'] },
];

export default function AdminGapAnalysisPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [userStatuses, setUserStatuses] = useState<Map<string, UserStatus>>(new Map());
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [userGapItems, setUserGapItems] = useState<GapAnalysisItem[]>([]);
  const [userStatements, setUserStatements] = useState<OperationStatement[]>([]);
  const [year, setYear] = useState(2026);
  const [editingItem, setEditingItem] = useState<GapAnalysisItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'gap' | 'statement'>('overview');

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUser) {
      fetchUserGapItems(selectedUser);
      fetchUserStatements(selectedUser);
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
      }
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  const calculateUserStatus = (userId: string): UserStatus => {
    const gapCompleted = userGapItems.filter(i => i.assessment && i.assessment !== 'N/A').length;
    const totalGapItems = GAP_CATEGORIES.reduce((sum, cat) => sum + cat.items.length, 0);
    const yCount = userStatements.filter(s => s.operationStatus === 'Y').length;
    const nCount = userStatements.filter(s => s.operationStatus === 'N').length;
    const naCount = userStatements.filter(s => s.operationStatus === 'NA').length;
    const totalStatements = OPERATION_FIELDS.reduce((sum, field) => sum + field.items.length, 0);
    
    return {
      userId,
      gapCompleted,
      gapTotal: totalGapItems,
      gapProgress: totalGapItems > 0 ? Math.round((gapCompleted / totalGapItems) * 100) : 0,
      statementY: yCount,
      statementN: nCount,
      statementNA: naCount,
      statementTotal: totalStatements,
      overallScore: null,
    };
  };

  const handleSelectUser = (userId: string) => {
    setSelectedUser(userId);
    setActiveTab('overview');
  };

  if (loading) {
    return <div className="p-6 text-center text-slate-400">로딩 중...</div>;
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <BarChart3 className="h-8 w-8 text-cyan-500" />
            ISMS-P 인증 준비 관리
          </h1>
          <p className="text-slate-400 mt-1">사용자들의 갭분석 및 운영명세서 현황을 모니터링하고 관리하세요</p>
        </div>
        <button onClick={fetchUsers} className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2">
          <RefreshCw className="h-4 w-4" /> 새로고침
        </button>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
          <input
            type="text"
            placeholder="이메일, 이름으로 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-white placeholder-slate-500"
          />
        </div>
        <select
          value={year}
          onChange={(e) => setYear(parseInt(e.target.value))}
          className="rounded-lg border border-slate-700 bg-slate-800 text-white px-3 py-2 ml-4"
        >
          {[2024, 2025, 2026, 2027].map(y => <option key={y} value={y}>{y}년</option>)}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-3 mb-6">
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-900/30">
              <FileText className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">총 사용자</p>
              <p className="text-xl font-bold text-white">{users.length}명</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-900/30">
              <CheckCircle className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">갭분석 완료</p>
              <p className="text-xl font-bold text-white">{userGapItems.filter(i => i.assessment === 'Compliant').length}건</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-900/30">
              <ClipboardCheck className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-slate-400">운영명세서 완료</p>
              <p className="text-xl font-bold text-white">{userStatements.filter(s => s.operationStatus === 'Y').length}건</p>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {users.filter(u => !searchTerm || u.email?.toLowerCase().includes(searchTerm.toLowerCase()) || (u.name && u.name.toLowerCase().includes(searchTerm.toLowerCase()))).map(user => {
          const status = calculateUserStatus(user.id);
          return (
            <div key={user.id} className="bg-slate-900/50 rounded-lg border border-slate-800 overflow-hidden">
              <div className="p-4 flex items-center justify-between bg-slate-800/50">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-cyan-900/50 flex items-center justify-center">
                    <span className="text-cyan-400 font-medium">{user.name?.[0] || user.email[0]}</span>
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">{user.name || '미지정'}</h2>
                    <p className="text-sm text-slate-400">{user.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleSelectUser(user.id)}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
                >
                  <Eye className="h-4 w-4" /> 상세 보기
                </button>
              </div>
              <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">갭분석 진행률</div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                      <div className="h-full bg-cyan-500" style={{ width: `${status.gapProgress}%` }} />
                    </div>
                    <span className="text-sm font-medium text-white">{status.gapProgress}%</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{status.gapCompleted}/{status.gapTotal} 항목</div>
                </div>
                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">운영 (Y)</div>
                  <p className="text-xl font-bold text-green-400">{status.statementY}</p>
                  <div className="text-xs text-slate-500 mt-1">/{status.statementTotal} 항목</div>
                </div>
                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">미운영 (N)</div>
                  <p className="text-xl font-bold text-red-400">{status.statementN}</p>
                </div>
                <div className="bg-slate-800/30 rounded-lg p-3">
                  <div className="text-xs text-slate-500 mb-1">해당없음 (N/A)</div>
                  <p className="text-xl font-bold text-slate-400">{status.statementNA}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-slate-900 p-4 border-b border-slate-700 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">{users.find(u => u.id === selectedUser)?.name || selectedUser}님의 ISMS-P 현황</h2>
                <p className="text-sm text-slate-400">{year}년</p>
              </div>
              <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-slate-800 rounded text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4">
              <div className="flex gap-2 mb-6">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`px-4 py-2 rounded-lg ${activeTab === 'overview' ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                >
                  개요
                </button>
                <button
                  onClick={() => setActiveTab('gap')}
                  className={`px-4 py-2 rounded-lg ${activeTab === 'gap' ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                >
                  갭분석
                </button>
                <button
                  onClick={() => setActiveTab('statement')}
                  className={`px-4 py-2 rounded-lg ${activeTab === 'statement' ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
                >
                  운영명세서
                </button>
              </div>

              {activeTab === 'overview' && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="bg-slate-800/30 rounded-lg p-4">
                    <h3 className="font-medium text-white mb-3 flex items-center gap-2">
                      <FileText className="h-4 w-4 text-cyan-400" />
                      갭분석 현황
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">완료</span>
                        <span className="text-green-400">{userGapItems.filter(i => i.assessment === 'Compliant').length}건</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">미준수</span>
                        <span className="text-red-400">{userGapItems.filter(i => i.assessment === 'Non-Compliant').length}건</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">해당없음</span>
                        <span className="text-slate-300">{userGapItems.filter(i => i.assessment === 'N/A').length}건</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-slate-800/30 rounded-lg p-4">
                    <h3 className="font-medium text-white mb-3 flex items-center gap-2">
                      <ClipboardCheck className="h-4 w-4 text-cyan-400" />
                      운영명세서 현황
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">운영 (Y)</span>
                        <span className="text-green-400">{userStatements.filter(s => s.operationStatus === 'Y').length}건</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">미운영 (N)</span>
                        <span className="text-red-400">{userStatements.filter(s => s.operationStatus === 'N').length}건</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-400">해당없음 (N/A)</span>
                        <span className="text-slate-300">{userStatements.filter(s => s.operationStatus === 'NA').length}건</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'gap' && (
                <div className="space-y-4">
                  {userGapItems.length > 0 ? (
                    userGapItems.map((item) => (
                      <div key={item.id} className="bg-slate-800/30 rounded-lg p-4 border border-slate-700">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-medium text-white">{item.controlArea} - {item.controlItem}</h3>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            item.assessment === 'Compliant' ? 'bg-green-900/50 text-green-400' :
                            item.assessment === 'Non-Compliant' ? 'bg-red-900/50 text-red-400' :
                            'bg-slate-700 text-slate-400'
                          }`}>
                            {item.assessment || '미평가'}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400 mb-2">{item.controlPurpose}</p>
                        <div className="flex gap-2">
                          <button onClick={() => setEditingItem(item)} className="p-1 hover:bg-cyan-900/50 rounded text-cyan-400">
                            <Edit3 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">갭 분석 항목이 없습니다</div>
                  )}
                </div>
              )}

              {activeTab === 'statement' && (
                <div className="space-y-4">
                  {userStatements.length > 0 ? (
                    userStatements.map((stmt) => (
                      <div key={stmt.id} className="bg-slate-800/30 rounded-lg p-4 border border-slate-700">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-medium text-white">{stmt.field}</h3>
                          <span className={`px-2 py-1 rounded text-xs font-medium ${
                            stmt.operationStatus === 'Y' ? 'bg-green-900/50 text-green-400' :
                            stmt.operationStatus === 'N' ? 'bg-red-900/50 text-red-400' :
                            'bg-yellow-900/50 text-yellow-400'
                          }`}>
                            {stmt.operationStatus}
                          </span>
                        </div>
                        <p className="text-sm text-slate-400">{stmt.item} - {stmt.detail}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">운영명세서 항목이 없습니다</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white">{editingItem.controlArea} - {editingItem.controlItem} 편집</h3>
              <button onClick={() => setEditingItem(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <div className="space-y-4">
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
  );
}