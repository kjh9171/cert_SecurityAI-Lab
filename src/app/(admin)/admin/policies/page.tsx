'use client';

import { useEffect, useState } from 'react';
import { 
  FileText, 
  ShieldCheck, 
  Plus, 
  Edit, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  Loader2, 
  Search,
  Calendar
} from 'lucide-react';

interface Policy {
  id: string;
  title: string;
  type: string;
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
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [form, setForm] = useState({
    title: '',
    type: 'TERMS',
    content: '',
    isActive: false,
    publishStartAt: '',
    publishEndAt: '',
  });

  useEffect(() => {
    fetchPolicies();
  }, []);

  const fetchPolicies = async () => {
    try {
      const res = await fetch('/api/admin/policies');
      if (res.ok) {
        const data = await res.json();
        setPolicies(data);
      }
    } catch (err) {
      console.error('Failed to fetch policies:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingPolicy(null);
    setForm({
      title: '',
      type: 'TERMS',
      content: '',
      isActive: false,
      publishStartAt: '',
      publishEndAt: '',
    });
    setShowModal(true);
  };

  const openEdit = (policy: Policy) => {
    setEditingPolicy(policy);
    setForm({
      title: policy.title,
      type: policy.type,
      content: policy.content,
      isActive: policy.isActive,
      publishStartAt: policy.publishStartAt ? new Date(policy.publishStartAt).toISOString().slice(0, 16) : '',
      publishEndAt: policy.publishEndAt ? new Date(policy.publishEndAt).toISOString().slice(0, 16) : '',
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editingPolicy) {
        const res = await fetch(`/api/admin/policies/${editingPolicy.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        if (res.ok) await fetchPolicies();
      } else {
        const res = await fetch('/api/admin/policies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(form),
        });
        if (res.ok) await fetchPolicies();
      }
      setShowModal(false);
    } catch (err) {
      console.error('Save failed:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      const res = await fetch(`/api/admin/policies/${id}`, { method: 'DELETE' });
      if (res.ok) await fetchPolicies();
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const getStatusBadge = (policy: Policy) => {
    const now = new Date();
    const start = policy.publishStartAt ? new Date(policy.publishStartAt) : null;
    const end = policy.publishEndAt ? new Date(policy.publishEndAt) : null;

    let isPublished = policy.isActive;
    if (start && start > now) isPublished = false;
    if (end && end < now) isPublished = false;

    if (isPublished) {
      return <span className="flex items-center gap-1 text-xs text-green-400 bg-green-900/20 px-2 py-0.5 rounded-full"><CheckCircle className="h-3 w-3" /> 게시중</span>;
    }
    return <span className="flex items-center gap-1 text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full"><XCircle className="h-3 w-3" /> 비게시</span>;
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin h-8 w-8 text-cyan-500" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">약관 및 정책 관리</h1>
          <p className="text-slate-400">서비스 이용약관 및 개인정보처리방침 버전을 관리합니다</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2 text-sm font-medium text-white hover:bg-cyan-500">
          <Plus className="h-4 w-4" /> 새 정책 추가
        </button>
      </div>

      <div className="grid gap-4">
        {policies.map((policy) => (
          <div key={policy.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 flex items-center justify-between transition-all hover:border-slate-700">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-slate-800 flex items-center justify-center">
                {policy.type === 'PRIVACY_POLICY' ? <ShieldCheck className="h-6 w-6 text-emerald-400" /> : <FileText className="h-6 w-6 text-blue-400" />}
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold text-white">{policy.title}</h3>
                  <span className="text-xs font-mono text-slate-500">v{policy.version}</span>
                  {getStatusBadge(policy)}
                </div>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {new Date(policy.createdAt).toLocaleDateString()}</span>
                  <span>유형: {policy.type === 'PRIVACY_POLICY' ? '개인정보처리방침' : '이용약관'}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => openEdit(policy)} className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700"><Edit className="h-4 w-4" /></button>
              <button onClick={() => handleDelete(policy.id)} className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-red-400 hover:bg-red-900/20"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
        {policies.length === 0 && (
          <div className="py-20 text-center text-slate-500 bg-slate-900/30 rounded-xl border border-dashed border-slate-800">등록된 정책이 없습니다.</div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-slate-900 p-6 max-h-[90vh] overflow-y-auto flex flex-col">
            <h2 className="text-xl font-bold text-white mb-6">{editingPolicy ? '정책 편집' : '새 정책 추가'}</h2>
            <div className="space-y-4 flex-1">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm text-slate-400">제목</label>
                  <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none" placeholder="예: 2024년 상반기 이용약관" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm text-slate-400">유형</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none">
                    <option value="TERMS">이용약관</option>
                    <option value="PRIVACY_POLICY">개인정보처리방침</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm text-slate-400">게시 시작일 (선택)</label>
                  <input type="datetime-local" value={form.publishStartAt} onChange={e => setForm(f => ({ ...f, publishStartAt: e.target.value }))} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none" />
                </div>
                <div className="space-y-1">
                  <label className="text-sm text-slate-400">게시 종료일 (선택)</label>
                  <input type="datetime-local" value={form.publishEndAt} onChange={e => setForm(f => ({ ...f, publishEndAt: e.target.value }))} className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none" />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input type="checkbox" id="isActive" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} className="rounded border-slate-700 bg-slate-800 text-cyan-600 focus:ring-cyan-500" />
                <label htmlFor="isActive" className="text-sm text-slate-300">즉시 활성화 (기존 동일 유형 정책은 비활성화됩니다)</label>
              </div>
              <div className="space-y-1 flex-1 flex flex-col">
                <label className="text-sm text-slate-400">내용 (Markdown 지원)</label>
                <textarea value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} className="flex-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:border-cyan-500 outline-none font-mono min-h-[300px]" placeholder="약관 내용을 입력하세요..." />
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button onClick={() => setShowModal(false)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-400 hover:text-white">취소</button>
              <button onClick={handleSave} disabled={saving || !form.title || !form.content} className="flex items-center gap-2 rounded-lg bg-cyan-600 px-6 py-2 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                저장 및 발행
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
