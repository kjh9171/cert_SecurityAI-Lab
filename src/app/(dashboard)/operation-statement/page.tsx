'use client';
import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import {
  Shield, Target, CheckCircle, AlertTriangle, Activity, FileCheck, User,
  Clock, RefreshCw, Save, Loader2, Search, Edit3, FileText, X, ChevronDown, ChevronUp,
  BarChart3, PieChart, TrendingUp, ClipboardCheck, Download
} from 'lucide-react';

interface UserStatus {
  id: string; userId: string; controlId: string;
  status: string; evidence: string | null; note: string | null;
  reviewedAt: string | null;
}

interface ControlItem {
  id: string; categoryId: string; name: string; standard: string | null;
  description: string | null; order: number; isActive: boolean;
  userStatus: UserStatus | null;
}

interface Category {
  id: string; name: string; description: string | null;
  items: ControlItem[];
}

const STATUS_OPTIONS = ['수립', '문서화', '이행', '모니터링', '개선'];
const STATUS_COLORS: Record<string, string> = {
  수립: 'bg-blue-600 hover:bg-blue-500',
  문서화: 'bg-cyan-600 hover:bg-cyan-500',
  이행: 'bg-green-600 hover:bg-green-500',
  모니터링: 'bg-yellow-600 hover:bg-yellow-500',
  개선: 'bg-red-600 hover:bg-red-500',
};

const STATUS_LABELS: Record<string, string> = {
  수립: '수립',
  문서화: '문서화',
  이행: '이행',
  모니터링: '모니터링',
  개선: '개선',
};

export default function OperationStatementPage() {
  const { data: session } = useSession();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<{id: string; field: string} | null>(null);
  const [editValue, setEditValue] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => { fetchControls(); }, []);

  const fetchControls = async () => {
    try {
      const res = await fetch('/api/controls');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const updateStatus = useCallback(async (controlId: string, field: string, value: string) => {
    setSaving(controlId);
    try {
      const body: any = {};
      body[field] = value;
      await fetch(`/api/controls/${controlId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      fetchControls();
    } catch { }
    finally { setSaving(null); }
  }, []);

  const toggleCat = (catId: string) => {
    setExpandedCats(prev => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const openEdit = (itemId: string, field: string, currentValue: string) => {
    setEditingItem({ id: itemId, field });
    setEditValue(currentValue || '');
  };

  const saveEdit = async () => {
    if (!editingItem) return;
    await updateStatus(editingItem.id, editingItem.field, editValue);
    setEditingItem(null);
    setEditValue('');
  };

  const handleDownloadPDF = async () => {
    setDownloading(true);
    try {
      const res = await fetch('/api/documents/export-pdf');
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `운영명세서_${new Date().toISOString().split('T')[0]}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error('PDF 다운로드 실패:', err);
    } finally {
      setDownloading(false);
    }
  };

  const totalItems = categories.reduce((s, c) => s + c.items.length, 0);
  const totalImplemented = categories.reduce((s, c) =>
    s + c.items.filter(i => i.userStatus?.status === '이행' || i.userStatus?.status === '문서화').length, 0);
  const implRate = totalItems > 0 ? Math.round((totalImplemented / totalItems) * 100) : 0;

  const statusCounts = categories.reduce((acc, cat) => {
    cat.items.forEach(item => {
      const status = item.userStatus?.status || '수립';
      acc[status] = (acc[status] || 0) + 1;
    });
    return acc;
  }, {} as Record<string, number>);

  if (loading) return (
    <div className="space-y-6 p-6">
      <div className="h-8 w-48 animate-pulse rounded bg-slate-800" />
      <div className="grid gap-4 md:grid-cols-4">{[...Array(4)].map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-800" />)}</div>
      <div className="h-96 animate-pulse rounded-xl bg-slate-800" />
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <ClipboardCheck className="h-8 w-8 text-cyan-400" />
              운영명세서
            </h1>
            <p className="mt-2 text-slate-400">ISMS-P 통제항목 현황 및 이행 관리</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadPDF}
              disabled={downloading}
              className="flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-medium text-white hover:bg-cyan-500 disabled:opacity-50 transition"
            >
              {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
              {downloading ? '생성 중...' : 'PDF 다운로드'}
            </button>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input type="text" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                placeholder="통제항목 검색..."
                className="w-72 rounded-xl border border-slate-700 bg-slate-800/80 backdrop-blur py-3 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition-all" />
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/5 border border-cyan-500/30 p-5">
            <div className="absolute right-0 top-0 w-24 h-24 bg-cyan-500/10 rounded-full -translate-y-8 translate-x-8" />
            <div className="flex items-center gap-2 text-sm text-cyan-400 mb-3"><Target className="h-4 w-4" /> 전체 이행율</div>
            <p className="text-4xl font-bold text-white">{implRate}%</p>
            <div className="mt-3 h-2 rounded-full bg-slate-800">
              <div className={`h-2 rounded-full transition-all ${implRate >= 80 ? 'bg-gradient-to-r from-green-500 to-emerald-400' : implRate >= 50 ? 'bg-gradient-to-r from-yellow-500 to-orange-400' : 'bg-gradient-to-r from-red-500 to-pink-400'}`}
                style={{ width: `${implRate}%` }} />
            </div>
          </div>
          
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-500/20 to-green-600/5 border border-green-500/30 p-5">
            <div className="absolute right-0 top-0 w-24 h-24 bg-green-500/10 rounded-full -translate-y-8 translate-x-8" />
            <div className="flex items-center gap-2 text-sm text-green-400 mb-3"><FileCheck className="h-4 w-4" /> 이행 완료</div>
            <p className="text-4xl font-bold text-green-400">{totalImplemented}<span className="text-lg text-slate-500 ml-1">/{totalItems}</span></p>
            <p className="mt-2 text-xs text-slate-500">통제항목 완료</p>
          </div>
          
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-yellow-500/20 to-yellow-600/5 border border-yellow-500/30 p-5">
            <div className="absolute right-0 top-0 w-24 h-24 bg-yellow-500/10 rounded-full -translate-y-8 translate-x-8" />
            <div className="flex items-center gap-2 text-sm text-yellow-400 mb-3"><AlertTriangle className="h-4 w-4" /> 개선 필요</div>
            <p className="text-4xl font-bold text-yellow-400">{statusCounts['개선'] || 0}</p>
            <p className="mt-2 text-xs text-slate-500">개선 요청 항목</p>
          </div>
          
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-purple-500/20 to-purple-600/5 border border-purple-500/30 p-5">
            <div className="absolute right-0 top-0 w-24 h-24 bg-purple-500/10 rounded-full -translate-y-8 translate-x-8" />
            <div className="flex items-center gap-2 text-sm text-purple-400 mb-3"><Activity className="h-4 w-4" /> 진행 중</div>
            <p className="text-4xl font-bold text-purple-400">{(statusCounts['수립'] || 0) + (statusCounts['문서화'] || 0)}</p>
            <p className="mt-2 text-xs text-slate-500">진행 중인 항목</p>
          </div>
        </div>

        {/* Status Bar */}
        <div className="rounded-2xl border border-slate-700/50 bg-slate-800/30 backdrop-blur p-4">
          <div className="flex items-center gap-6">
            {STATUS_OPTIONS.map(status => (
              <div key={status} className="flex items-center gap-2">
                <span className={`w-3 h-3 rounded-full ${STATUS_COLORS[status].split(' ')[0]}`} />
                <span className="text-sm text-slate-400">{STATUS_LABELS[status]}</span>
                <span className="text-sm font-bold text-white">{statusCounts[status] || 0}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Categories */}
        <div className="space-y-4">
          {categories.map(cat => {
            const filtered = cat.items.filter(i =>
              i.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
              (i.standard || '').toLowerCase().includes(searchTerm.toLowerCase()));
            if (filtered.length === 0 && searchTerm) return null;
            const catImpl = cat.items.filter(i => i.userStatus?.status === '이행' || i.userStatus?.status === '문서화').length;
            const catRate = cat.items.length > 0 ? Math.round((catImpl / cat.items.length) * 100) : 0;
            const isExpanded = expandedCats.has(cat.id);

            return (
              <div key={cat.id} className="rounded-2xl border border-slate-700/50 bg-slate-800/30 backdrop-blur overflow-hidden">
                <button 
                  onClick={() => toggleCat(cat.id)}
                  className="w-full flex items-center justify-between p-5 hover:bg-slate-700/20 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      catRate >= 80 ? 'bg-green-500/20 text-green-400' :
                      catRate >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                      'bg-red-500/20 text-red-400'
                    }`}>
                      <Shield className="h-6 w-6" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-semibold text-white">{cat.name}</h3>
                      <p className="text-sm text-slate-500">{cat.description || `${cat.items.length}개 통제항목`}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-green-500" />
                        <span className="text-sm text-slate-400">{cat.items.filter(i => i.userStatus?.status === '이행').length}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-yellow-500" />
                        <span className="text-sm text-slate-400">{cat.items.filter(i => i.userStatus?.status === '모니터링').length}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-red-500" />
                        <span className="text-sm text-slate-400">{cat.items.filter(i => i.userStatus?.status === '개선').length}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-32">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">이행률</span>
                          <span className={`font-bold ${
                            catRate >= 80 ? 'text-green-400' :
                            catRate >= 50 ? 'text-yellow-400' :
                            'text-red-400'
                          }`}>{catRate}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-700">
                          <div className={`h-2 rounded-full transition-all ${
                            catRate >= 80 ? 'bg-green-500' :
                            catRate >= 50 ? 'bg-yellow-500' :
                            'bg-red-500'
                          }`} style={{ width: `${catRate}%` }} />
                        </div>
                      </div>
                      {isExpanded ? <ChevronUp className="h-5 w-5 text-slate-400" /> : <ChevronDown className="h-5 w-5 text-slate-400" />}
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-700/50">
                    <div className="grid grid-cols-12 gap-4 p-4 bg-slate-800/30 text-xs font-medium text-slate-500">
                      <div className="col-span-3">통제항목</div>
                      <div className="col-span-2">기준</div>
                      <div className="col-span-2">상태</div>
                      <div className="col-span-3">증적자료</div>
                      <div className="col-span-2">작업</div>
                    </div>
                    <div className="divide-y divide-slate-700/30">
                      {filtered.map(item => {
                        const us = item.userStatus;
                        return (
                          <div key={item.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-slate-700/10 transition-colors items-center">
                            <div className="col-span-3">
                              <span className="text-sm font-medium text-white">{item.name}</span>
                            </div>
                            <div className="col-span-2">
                              <span className="text-xs text-slate-500">{item.standard || '-'}</span>
                            </div>
                            <div className="col-span-2">
                              <select 
                                value={us?.status || '수립'}
                                onChange={e => updateStatus(item.id, 'status', e.target.value)}
                                className={`w-full rounded-lg py-1.5 px-3 text-xs font-medium text-white cursor-pointer ${STATUS_COLORS[us?.status || '수립']} focus:outline-none focus:ring-2 focus:ring-white/20`}
                              >
                                {STATUS_OPTIONS.map(opt => <option key={opt} value={opt}>{STATUS_LABELS[opt]}</option>)}
                              </select>
                            </div>
                            <div className="col-span-3">
                              {us?.evidence ? (
                                <div className="flex items-center gap-2">
                                  <FileCheck className="h-4 w-4 text-cyan-400" />
                                  <span className="text-xs text-slate-300 truncate">{us.evidence}</span>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-600">증적 없음</span>
                              )}
                            </div>
                            <div className="col-span-2 flex items-center gap-2">
                              <button 
                                onClick={() => openEdit(item.id, 'evidence', us?.evidence || '')}
                                className="p-2 rounded-lg text-slate-500 hover:bg-slate-700 hover:text-white transition-colors"
                                title="증적 편집"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button 
                                onClick={() => openEdit(item.id, 'note', us?.note || '')}
                                className="p-2 rounded-lg text-slate-500 hover:bg-slate-700 hover:text-cyan-400 transition-colors"
                                title="메모 편집"
                              >
                                <FileText className="h-4 w-4" />
                              </button>
                              {saving === item.id && <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Edit Modal */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">
              {editingItem.field === 'evidence' ? '증적 자료 편집' : '메모 편집'}
            </h3>
            <textarea
              value={editValue}
              onChange={e => setEditValue(e.target.value)}
              rows={4}
              className="w-full rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/20"
              placeholder={editingItem.field === 'evidence' ? '증적 자료명을 입력하세요' : '메모를 입력하세요'}
            />
            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setEditingItem(null)}
                className="px-4 py-2 rounded-xl border border-slate-700 text-sm font-medium text-slate-400 hover:text-white hover:border-slate-600 transition-colors"
              >
                취소
              </button>
              <button
                onClick={saveEdit}
                className="px-6 py-2 rounded-xl bg-cyan-600 text-sm font-medium text-white hover:bg-cyan-500 transition-colors"
              >
                저장
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
