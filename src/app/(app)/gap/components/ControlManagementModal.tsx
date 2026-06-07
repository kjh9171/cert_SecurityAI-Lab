'use client';

import React, { useState, useMemo } from 'react';
import { X, Plus, Trash2, Search, Filter, AlertTriangle, CheckCircle, Edit3 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import type { ComplianceItem as BaseComplianceItem } from './types';

type ComplianceItem = BaseComplianceItem & { isCustom?: boolean };

interface ControlManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: ComplianceItem[];
  onAdd: (item: Omit<ComplianceItem, 'id' | 'order'>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  showToast: (message: string, type?: 'success' | 'warning' | 'danger') => void;
}

export function ControlManagementModal({
  isOpen, onClose, items, onAdd, onDelete, showToast
}: ControlManagementModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({
    code: '',
    domain: '',
    area: '',
    title: '',
    description: '',
    requirement: '',
    objective: '',
    keyChecks: '',
  });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const domains = useMemo(() => {
    const domainSet = new Set(items.map(i => i.domain));
    return Array.from(domainSet).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = searchTerm === '' || 
        item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDomain = domainFilter === 'all' || item.domain === domainFilter;
      return matchesSearch && matchesDomain;
    });
  }, [items, searchTerm, domainFilter]);

  const handleAdd = async () => {
    if (!form.code || !form.domain || !form.area || !form.title) {
      showToast('필수 항목을 모두 입력하세요.', 'warning');
      return;
    }

    const existingCode = items.find(i => i.code === form.code);
    if (existingCode) {
      showToast(`이미 존재하는 코드입니다: ${form.code}`, 'warning');
      return;
    }

    setSaving(true);
    try {
      await onAdd({
        code: form.code,
        domain: form.domain,
        area: form.area,
        title: form.title,
        description: form.description || null,
        requirement: form.requirement || null,
        objective: form.objective || null,
        keyChecks: form.keyChecks || null,
        gap: null,
        isCustom: true,
      });
      setForm({ code: '', domain: '', area: '', title: '', description: '', requirement: '', objective: '', keyChecks: '' });
      setShowAddForm(false);
      showToast('통제항목이 추가되었습니다.', 'success');
    } catch {
      showToast('추가 중 오류가 발생했습니다.', 'danger');
    }
    setSaving(false);
  };

  const handleDelete = async (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item?.isCustom) {
      showToast('기본 통제항목은 삭제할 수 없습니다.', 'warning');
      return;
    }

    if (!confirm(`"${item.title}" 항목을 삭제하시겠습니까?`)) return;

    setDeletingId(id);
    try {
      await onDelete(id);
      showToast('통제항목이 삭제되었습니다.', 'success');
    } catch {
      showToast('삭제 중 오류가 발생했습니다.', 'danger');
    }
    setDeletingId(null);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[--bg-surface] border border-[--border-default] rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-[--border-default] flex justify-between items-center">
          <h2 className="text-lg font-bold text-[--text-primary]">통제항목 관리</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="px-3 py-1.5 bg-[--accent-cyan]/20 text-[--accent-cyan] text-[10px] font-bold rounded-lg border border-[--accent-cyan]/30 hover:bg-[--accent-cyan]/30 transition flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              {showAddForm ? '취소' : '새 항목'}
            </button>
            <button onClick={onClose} className="text-[--text-muted] hover:text-[--text-primary]">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="p-4 border-b border-[--border-default] bg-[--bg-elevated]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">코드 *</label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                  placeholder="예: 1.1.1"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">영역 *</label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                  placeholder="예: 보안정책"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">타이틀 *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                  placeholder="통제항목 이름"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">도메인 *</label>
                <input
                  type="text"
                  value={form.domain}
                  onChange={(e) => setForm({ ...form, domain: e.target.value })}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                  placeholder="예: 1.관리체계"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">설명</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                  placeholder="통제항목에 대한 설명"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold text-[--text-muted] mb-1">요구사항</label>
                <textarea
                  value={form.requirement}
                  onChange={(e) => setForm({ ...form, requirement: e.target.value })}
                  rows={2}
                  className="w-full p-2 border border-[--border-default] rounded-lg bg-[--bg-surface] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
                  placeholder="이행 기준"
                />
              </div>
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button
                  variant="ghost"
                  onClick={() => setShowAddForm(false)}
                  className="text-xs"
                >
                  취소
                </Button>
                <Button
                  variant="primary"
                  onClick={handleAdd}
                  disabled={saving}
                  className="text-xs"
                >
                  {saving ? '저장 중...' : '추가'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="p-4 border-b border-[--border-default] flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[--text-muted]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-xs outline-none focus:border-[--accent-cyan]"
              placeholder="코드 또는 제목으로 검색"
            />
          </div>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className="px-3 py-2 border border-[--border-default] rounded-lg bg-[--bg-elevated] text-[--text-primary] text-xs outline-none"
          >
            <option value="all">전체 도메인</option>
            {domains.map(domain => (
              <option key={domain} value={domain}>{domain}</option>
            ))}
          </select>
          <span className="text-[10px] text-[--text-muted] self-center">{filteredItems.length}개 항목</span>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-[--text-muted] text-xs">
              <AlertTriangle className="w-12 h-12 mx-auto mb-2 text-slate-600" />
              <p>검색 결과가 없습니다.</p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="p-3 border border-[--border-default] rounded-lg hover:bg-[--bg-hover]/40 transition"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-[--accent-cyan]">{item.code}</span>
                      <span className="text-[10px] text-[--text-muted] bg-[--bg-elevated] px-2 py-0.5 rounded">{item.domain}</span>
                      <span className="text-[10px] text-[--text-muted]">{item.area}</span>
                      {item.isCustom && <Badge variant="medium">커스텀</Badge>}
                    </div>
                    <p className="text-sm text-[--text-primary] mt-1 truncate">{item.title}</p>
                    {item.description && (
                      <p className="text-[10px] text-[--text-muted] mt-1 line-clamp-2">{item.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    {item.isCustom && (
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition disabled:opacity-50"
                        title="항목 삭제"
                      >
                        {deletingId === item.id ? (
                          <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[--border-default] flex justify-between items-center">
          <span className="text-[10px] text-[--text-muted]">
            총 {items.length}개 항목 (기본: {items.filter(i => !i.isCustom).length}, 커스텀: {items.filter(i => i.isCustom).length})
          </span>
          <Button variant="ghost" onClick={onClose} className="text-xs">
            닫기
          </Button>
        </div>
      </div>
    </div>
  );
}
