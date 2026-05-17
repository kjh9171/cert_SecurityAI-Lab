'use client';

import { useState, useEffect } from 'react';
import { Shield, Edit2, Trash2, Save, X, Eye, Clock } from 'lucide-react';

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPolicy, setEditingPolicy] = useState<any | null>(null);
  const [viewingPolicy, setViewingPolicy] = useState<any | null>(null);

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      const res = await fetch('/api/policies');
      const data = await res.json();
      setPolicies(data);
    } catch (error) {
      console.error('정책 로딩 실패:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!editingPolicy) return;

    try {
      const res = await fetch(`/api/policies/${editingPolicy.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editingPolicy.content,
          title: editingPolicy.title,
          isActive: editingPolicy.isActive,
          publishStartAt: editingPolicy.publishStartAt,
          publishEndAt: editingPolicy.publishEndAt,
        }),
      });

      if (res.ok) {
        await fetchPolicies();
        setEditingPolicy(null);
        alert('정책이 업데이트되었습니다.');
      } else {
        alert('업데이트 실패');
      }
    } catch (error) {
      console.error('업데이트 오류:', error);
      alert('서버 오류 발생');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말로 이 정책을 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`/api/policies/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await fetchPolicies();
        alert('정책이 삭제되었습니다.');
      } else {
        alert('삭제 실패');
      }
    } catch (error) {
      console.error('삭제 오류:', error);
      alert('서버 오류 발생');
    }
  };

  const handleView = (policy: any) => {
    setViewingPolicy(policy);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Shield className="h-8 w-8 text-cyan-500" />
            정책 관리
          </h1>
          <p className="text-slate-400 mt-1">개인정보처리방침 및 이용약관을 관리하세요</p>
        </div>
        <button
          onClick={() => {
            setEditingPolicy({
              id: '',
              title: '',
              type: 'PRIVACY_POLICY',
              content: '',
              isActive: false,
            });
          }}
          className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Edit2 className="h-4 w-4" /> 정책 추가
        </button>
      </div>

      {/* Policies List */}
      {loading ? (
        <div className="text-slate-400">로딩 중...</div>
      ) : (
        <div className="bg-slate-900/50 rounded-lg border border-slate-800 overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-800/50">
              <tr>
                <th className="p-4 font-medium text-slate-300">타입</th>
                <th className="p-4 font-medium text-slate-300">제목</th>
                <th className="p-4 font-medium text-slate-300">상태</th>
                <th className="p-4 font-medium text-slate-300">게시 기간</th>
                <th className="p-4 font-medium text-slate-300">버전</th>
                <th className="p-4 font-medium text-slate-300">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {policies.map((policy) => (
                <tr key={policy.id} className="hover:bg-slate-800/30">
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      policy.type === 'PRIVACY_POLICY' 
                        ? 'bg-blue-900/50 text-blue-400' 
                        : 'bg-green-900/50 text-green-400'
                    }`}>
                      {policy.type === 'PRIVACY_POLICY' ? '개인정보처리방침' : '이용약관'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="font-medium text-white">{policy.title}</div>
                    <div className="text-xs text-slate-500 mt-1 truncate max-w-md">
                      {policy.content?.substring(0, 80)}...
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      policy.isActive 
                        ? 'bg-green-900/50 text-green-400' 
                        : 'bg-slate-700 text-slate-400'
                    }`}>
                      {policy.isActive ? '활성화' : '비활성화'}
                    </span>
                  </td>
                  <td className="p-4 text-slate-400">
                    {policy.publishStartAt && policy.publishEndAt ? (
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span className="text-xs">
                          {new Date(policy.publishStartAt).toLocaleDateString()} ~ 
                          {new Date(policy.publishEndAt).toLocaleDateString()}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">-</span>
                    )}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleView(policy)}
                        className="p-2 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                        title="조회"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setEditingPolicy(policy)}
                        className="p-2 hover:bg-slate-700 rounded text-slate-400 hover:text-white"
                        title="수정"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(policy.id)}
                        className="p-2 hover:bg-red-900/50 rounded text-slate-400 hover:text-red-400"
                        title="삭제"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {policies.length === 0 && (
            <div className="p-8 text-center text-slate-500">
              등록된 정책이 없습니다. "정책 추가" 버튼을 클릭하세요.
            </div>
          )}
        </div>
      )}

      {/* Modal for Edit */}
      {editingPolicy && (
        <PolicyEditorModal
          policy={editingPolicy}
          onSave={handleSave}
          onCancel={() => setEditingPolicy(null)}
        />
      )}

      {/* Modal for View */}
      {viewingPolicy && (
        <PolicyViewerModal
          policy={viewingPolicy}
          onClose={() => setViewingPolicy(null)}
        />
      )}
    </div>
  );
}

// Policy Editor Modal Component
function PolicyEditorModal({
  policy,
  onSave,
  onCancel,
}: {
  policy: any;
  onSave: () => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState(policy);

  useEffect(() => {
    if (policy) {
      setFormData(policy);
    }
  }, [policy]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-xl border border-slate-700 bg-slate-900 p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">{policy.type === 'PRIVACY_POLICY' ? '개인정보처리방침' : '이용약관'} 수정</h2>
          <button onClick={onCancel} className="p-2 hover:bg-slate-800 rounded">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">제목</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">버전</label>
              <input
                type="number"
                value={formData.version || 1}
                onChange={(e) => setFormData({ ...formData, version: parseInt(e.target.value) })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">상태</label>
              <select
                value={formData.isActive ? 'active' : 'inactive'}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.value === 'active' })}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
              >
                <option value="active">활성화</option>
                <option value="inactive">비활성화</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">게시 시작일</label>
            <input
              type="datetime-local"
              value={formData.publishStartAt ? new Date(formData.publishStartAt).toISOString().slice(0, 16) : ''}
              onChange={(e) => setFormData({ ...formData, publishStartAt: e.target.value && new Date(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">게시 종료일</label>
            <input
              type="datetime-local"
              value={formData.publishEndAt ? new Date(formData.publishEndAt).toISOString().slice(0, 16) : ''}
              onChange={(e) => setFormData({ ...formData, publishEndAt: e.target.value && new Date(e.target.value) })}
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">내용</label>
            <textarea
              value={formData.content}
              onChange={(e) => setFormData({ ...formData, content: e.target.value })}
              rows={15}
              className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-white font-mono text-sm"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button onClick={onSave} className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white py-3 rounded-lg font-medium flex items-center justify-center gap-2">
              <Save className="h-4 w-4" /> 저장
            </button>
            <button onClick={onCancel} className="flex-1 border border-slate-600 hover:bg-slate-800 text-white py-3 rounded-lg font-medium">
              취소
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Policy Viewer Modal Component
function PolicyViewerModal({
  policy,
  onClose,
}: {
  policy: any;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(policy.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-white">{policy.type === 'PRIVACY_POLICY' ? '개인정보처리방침' : '이용약관'}</h2>
            <div className="text-sm text-slate-400 mt-1">
              {policy.title} | 버전 {policy.version}
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded">
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        <div className="mb-4 flex gap-3">
          <button
            onClick={handleCopy}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg flex items-center gap-2 text-sm"
          >
            {copied ? '복사 완료 ✓' : '내용 복사'}
          </button>
        </div>

        <div className="bg-slate-950 p-6 rounded-lg overflow-auto max-h-[60vh]">
          <pre className="text-sm text-slate-300 whitespace-pre-wrap font-mono">
            {policy.content}
          </pre>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-800 text-sm text-slate-500">
          <div><strong>게시 기간:</strong> {policy.publishStartAt ? new Date(policy.publishStartAt).toLocaleDateString() : '영구'} ~ {policy.publishEndAt ? new Date(policy.publishEndAt).toLocaleDateString() : '-'}</div>
          <div><strong>상태:</strong> {policy.isActive ? '활성화' : '비활성화'}</div>
        </div>
      </div>
    </div>
  );
}
