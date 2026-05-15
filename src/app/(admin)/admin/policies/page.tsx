'use client';

import { useEffect, useState } from 'react';
import {
  FileText,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  Calendar,
  Loader2,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface Policy {
  id: string;
  title: string;
  type: 'TERMS' | 'PRIVACY_POLICY';
  content: string;
  version: number;
  isActive: boolean;
  publishStartAt: string | null;
  publishEndAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function PoliciesPage() {
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'TERMS' | 'PRIVACY_POLICY'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editPolicy, setEditPolicy] = useState<Policy | null>(null);
  const [expandedVersions, setExpandedVersions] = useState<Record<string, boolean>>({});

  const [formTitle, setFormTitle] = useState('');
  const [formType, setFormType] = useState<'TERMS' | 'PRIVACY_POLICY'>('TERMS');
  const [formContent, setFormContent] = useState('');
  const [formIsActive, setFormIsActive] = useState(false);
  const [formPublishStartAt, setFormPublishStartAt] = useState('');
  const [formPublishEndAt, setFormPublishEndAt] = useState('');
  const [saving, setSaving] = useState(false);

  const tabs = [
    { id: 'all' as const, label: '전체' },
    { id: 'TERMS' as const, label: '이용약관' },
    { id: 'PRIVACY_POLICY' as const, label: '개인정보처리방침' },
  ];

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      const res = await fetch('/api/admin/policies');
      if (res.ok) {
        const data = await res.json();
        setPolicies(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch policies:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredPolicies = policies.filter(p => {
    if (activeTab === 'all') return true;
    return p.type === activeTab;
  });

  const groupedByType = filteredPolicies.reduce<Record<string, Policy[]>>((acc, policy) => {
    if (!acc[policy.type]) acc[policy.type] = [];
    acc[policy.type].push(policy);
    return acc;
  }, {});

  const resetForm = () => {
    setFormTitle('');
    setFormType('TERMS');
    setFormContent('');
    setFormIsActive(false);
    setFormPublishStartAt('');
    setFormPublishEndAt('');
  };

  const openCreateModal = (type?: 'TERMS' | 'PRIVACY_POLICY') => {
    resetForm();
    if (type) setFormType(type);
    setShowCreateModal(true);
  };

  const openEditModal = (policy: Policy) => {
    setEditPolicy(policy);
    setFormTitle(policy.title);
    setFormType(policy.type);
    setFormContent(policy.content);
    setFormIsActive(policy.isActive);
    setFormPublishStartAt(policy.publishStartAt ? policy.publishStartAt.slice(0, 16) : '');
    setFormPublishEndAt(policy.publishEndAt ? policy.publishEndAt.slice(0, 16) : '');
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditPolicy(null);
    resetForm();
  };

  const handleSave = async () => {
    if (!formTitle || !formContent) {
      alert('제목과 내용은 필수입니다.');
      return;
    }

    setSaving(true);
    try {
      const url = editPolicy
        ? `/api/admin/policies/${editPolicy.id}`
        : '/api/admin/policies';

      const method = editPolicy ? 'PUT' : 'POST';

      const body: Record<string, any> = {
        title: formTitle,
        type: formType,
        content: formContent,
        isActive: formIsActive,
      };

      if (formPublishStartAt) body.publishStartAt = new Date(formPublishStartAt).toISOString();
      if (formPublishEndAt) body.publishEndAt = new Date(formPublishEndAt).toISOString();

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        await fetchPolicies();
        closeModal();
      } else {
        const error = await res.json();
        alert(error.error || '저장 실패');
      }
    } catch (err) {
      console.error('Failed to save policy:', err);
      alert('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;

    try {
      const res = await fetch(`/api/admin/policies/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        await fetchPolicies();
      } else {
        const error = await res.json();
        alert(error.error || '삭제 실패');
      }
    } catch (err) {
      console.error('Failed to delete policy:', err);
      alert('삭제 중 오류가 발생했습니다.');
    }
  };

  const handleToggleActive = async (policy: Policy) => {
    try {
      const res = await fetch(`/api/admin/policies/${policy.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !policy.isActive }),
      });

      if (res.ok) {
        await fetchPolicies();
      }
    } catch (err) {
      console.error('Failed to toggle active:', err);
    }
  };

  const toggleVersions = (type: string) => {
    setExpandedVersions(prev => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isCurrentlyPublished = (policy: Policy) => {
    if (!policy.isActive) return false;
    const now = new Date();
    const start = policy.publishStartAt ? new Date(policy.publishStartAt) : null;
    const end = policy.publishEndAt ? new Date(policy.publishEndAt) : null;

    if (start && now < start) return false;
    if (end && now > end) return false;
    return true;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">정책 관리</h1>
          <p className="text-slate-400 mt-1">개인정보처리방침과 이용약관을 버전별로 관리합니다.</p>
        </div>
      </div>

      <div className="flex items-center gap-4 border-b border-slate-800">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-cyan-500 text-cyan-400'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="space-y-6">
        {Object.entries(groupedByType).map(([type, typePolicies]) => {
          const isExpanded = expandedVersions[type] ?? true;
          const typeLabel = type === 'TERMS' ? '이용약관' : '개인정보처리방침';
          const latestVersion = Math.max(...typePolicies.map(p => p.version));

          return (
            <div key={type} className="bg-slate-900/50 border border-slate-800 rounded-lg">
              <div className="flex items-center justify-between p-4 border-b border-slate-800">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-cyan-400" />
                  <h2 className="text-lg font-semibold text-white">{typeLabel}</h2>
                  <span className="text-xs bg-slate-800 text-slate-400 px-2 py-1 rounded">
                    v{latestVersion} (최신)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openCreateModal(type as 'TERMS' | 'PRIVACY_POLICY')}
                    className="flex items-center gap-2 px-3 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-sm rounded-lg transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    새 버전 생성
                  </button>
                  <button
                    onClick={() => toggleVersions(type)}
                    className="p-2 text-slate-400 hover:text-white transition-colors"
                  >
                    {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="divide-y divide-slate-800">
                  {typePolicies.map(policy => {
                    const published = isCurrentlyPublished(policy);

                    return (
                      <div key={policy.id} className="p-4 hover:bg-slate-800/30 transition-colors">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-sm font-medium text-white">{policy.title}</span>
                              <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded">
                                v{policy.version}
                              </span>
                              {policy.version === latestVersion && (
                                <span className="text-xs bg-cyan-900/50 text-cyan-400 px-2 py-0.5 rounded">
                                  최신
                                </span>
                              )}
                              {published ? (
                                <span className="flex items-center gap-1 text-xs text-green-400">
                                  <Eye className="h-3 w-3" />
                                  공개 중
                                </span>
                              ) : (
                                <span className="flex items-center gap-1 text-xs text-slate-500">
                                  <EyeOff className="h-3 w-3" />
                                  비공개
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-4 text-xs text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                생성: {formatDate(policy.createdAt)}
                              </span>
                              {policy.publishStartAt && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  공개시작: {formatDate(policy.publishStartAt)}
                                </span>
                              )}
                              {policy.publishEndAt && (
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  공개종료: {formatDate(policy.publishEndAt)}
                                </span>
                              )}
                            </div>

                            <div className="mt-2 text-sm text-slate-400 line-clamp-2">
                              {policy.content.slice(0, 150)}...
                            </div>
                          </div>

                          <div className="flex items-center gap-2 ml-4">
                            <button
                              onClick={() => handleToggleActive(policy)}
                              className={`p-2 rounded-lg transition-colors ${
                                policy.isActive
                                  ? 'bg-green-900/30 text-green-400 hover:bg-green-900/50'
                                  : 'bg-slate-800 text-slate-500 hover:bg-slate-700'
                              }`}
                              title={policy.isActive ? '비공개로 전환' : '공개로 전환'}
                            >
                              {policy.isActive ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                            </button>
                            <button
                              onClick={() => openEditModal(policy)}
                              className="p-2 bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                              title="수정"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(policy.id)}
                              className="p-2 bg-slate-800 text-red-400 hover:bg-red-900/30 rounded-lg transition-colors"
                              title="삭제"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {Object.keys(groupedByType).length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>아직 등록된 정책이 없습니다.</p>
            <button
              onClick={() => openCreateModal()}
              className="mt-4 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg transition-colors"
            >
              첫 정책 생성하기
            </button>
          </div>
        )}
      </div>

      {(showCreateModal || editPolicy) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white">
                {editPolicy ? '정책 수정' : '새 정책 버전 생성'}
              </h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-white">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">정책 타입</label>
                <select
                  value={formType}
                  onChange={e => setFormType(e.target.value as 'TERMS' | 'PRIVACY_POLICY')}
                  disabled={!!editPolicy}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white disabled:opacity-50"
                >
                  <option value="TERMS">이용약관</option>
                  <option value="PRIVACY_POLICY">개인정보처리방침</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">제목</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={e => setFormTitle(e.target.value)}
                  placeholder="예: 개인정보처리방침 v2"
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">내용</label>
                <textarea
                  value={formContent}
                  onChange={e => setFormContent(e.target.value)}
                  rows={12}
                  placeholder="정책 내용을 입력하세요..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white placeholder-slate-500 resize-y"
                />
              </div>

              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formIsActive}
                    onChange={e => setFormIsActive(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-800 text-cyan-500 focus:ring-cyan-500"
                  />
                  <span className="text-sm text-slate-300">즉시 공개</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">공개 시작일</label>
                  <input
                    type="datetime-local"
                    value={formPublishStartAt}
                    onChange={e => setFormPublishStartAt(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2">공개 종료일</label>
                  <input
                    type="datetime-local"
                    value={formPublishEndAt}
                    onChange={e => setFormPublishEndAt(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2.5 text-white"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-6 border-t border-slate-800">
              <button
                onClick={closeModal}
                className="px-4 py-2 text-slate-400 hover:text-white transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-lg transition-colors"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
