'use client';

import React, { useState, useMemo } from 'react';
import { X, Plus, Trash2, Search, AlertTriangle } from 'lucide-react';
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

const FIELD_CLASS =
  'w-full border border-white/[0.12] bg-transparent px-2 py-2 text-[11px] text-white/85 outline-none transition-colors placeholder:text-white/20 focus:border-white';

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

  // 도메인 목록 (동적)
  const domains = useMemo(() => {
    const domainSet = new Set(items.map(i => i.domain));
    return Array.from(domainSet).sort();
  }, [items]);

  // 필터링된 항목
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = searchTerm === '' || 
        item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDomain = domainFilter === 'all' || item.domain === domainFilter;
      return matchesSearch && matchesDomain;
    });
  }, [items, searchTerm, domainFilter]);

  // ============================================================
  // 추가 핸들러
  // ============================================================
  const handleAdd = async () => {
    // 필수 항목 유효성 검사
    if (!form.code || !form.domain || !form.area || !form.title) {
      showToast('필수 항목 (코드, 도메인, 영역, 제목) 을 모두 입력하세요.', 'warning');
      return;
    }

    // 중복 코드 체크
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
      
      // 폼 초기화 및 모달 닫기 (새 항목 자동 선택)
      setForm({ 
        code: form.code,  // 새 항목을 선택하기 위해 코드 유지
        domain: '', 
        area: '', 
        title: '', 
        description: '', 
        requirement: '', 
        objective: '', 
        keyChecks: '' 
      });
      setShowAddForm(false);
      
      showToast('통제항목이 추가되었습니다.', 'success');
    } catch {
      showToast('추가 중 오류가 발생했습니다.', 'danger');
    }
    setSaving(false);
  };

  // ============================================================
  // 삭제 핸들러
  // ============================================================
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

  // ============================================================
  // 도메인 선택 핸들러 (Select 컴포넌트용)
  // ============================================================
  const handleDomainSelect = (domain: string) => {
    setForm({ ...form, domain });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col border border-white/[0.08] bg-[#111114]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] p-4">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-white/85">
              <Plus className="h-4 w-4 text-white/40" />
              통제항목 관리
            </h2>
            <p className="mt-0.5 text-[11px] text-white/35">
              ISMS-P 기반 커스텀 통제항목을 추가하고 관리하세요.
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 text-white/35 transition-colors hover:bg-white/[0.04] hover:text-white"
            aria-label="모달 닫기"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Add Form */}
        {showAddForm && (
          <div className="border-b border-white/[0.08] bg-white/[0.02] p-4">
            <h3 className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-white/85">
              <Plus className="h-4 w-4 text-white/40" />
              새 통제항목 추가
            </h3>
            
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {/* Control ID */}
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  코드 <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className={FIELD_CLASS}
                  placeholder="예: CM-01, ACCESS-001"
                />
              </div>

              {/* Domain (Select) */}
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  도메인 <span className="text-red-400">*</span>
                </label>
                <select
                  value={form.domain}
                  onChange={(e) => handleDomainSelect(e.target.value)}
                  className={`${FIELD_CLASS} appearance-none [&>option]:bg-[#111114]`}
                >
                  <option value="">도메인을 선택하세요</option>
                  {domains.map(domain => (
                    <option key={domain} value={domain}>{domain}</option>
                  ))}
                </select>
              </div>

              {/* Area */}
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  영역 <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  className={FIELD_CLASS}
                  placeholder="예: 접근제어, 암호화, 인증"
                />
              </div>

              {/* Title */}
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  제목 <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={FIELD_CLASS}
                  placeholder="통제항목 이름"
                />
              </div>

              {/* Description */}
              <div className="md:col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  설명 (선택)
                </label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  rows={2}
                  className={`${FIELD_CLASS} resize-none`}
                  placeholder="통제항목에 대한 상세 설명"
                />
              </div>

              {/* Requirement */}
              <div className="md:col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  요구사항 (선택)
                </label>
                <textarea
                  value={form.requirement}
                  onChange={(e) => setForm({ ...form, requirement: e.target.value })}
                  rows={2}
                  className={`${FIELD_CLASS} resize-none`}
                  placeholder="이행 기준 또는 요구사항 내용"
                />
              </div>

              {/* Objective */}
              <div className="md:col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  목적 (선택)
                </label>
                <textarea
                  value={form.objective}
                  onChange={(e) => setForm({ ...form, objective: e.target.value })}
                  rows={2}
                  className={`${FIELD_CLASS} resize-none`}
                  placeholder="통제항목의 목적이나 기대효과"
                />
              </div>

              {/* Key Checks */}
              <div className="md:col-span-2">
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.1em] text-white/35">
                  주요 체크포인트 (선택)
                </label>
                <textarea
                  value={form.keyChecks}
                  onChange={(e) => setForm({ ...form, keyChecks: e.target.value })}
                  rows={2}
                  className={`${FIELD_CLASS} resize-none`}
                  placeholder="검증 시 확인해야 할 사항들 (줄바꿈으로 구분)"
                />
              </div>

              {/* Action Buttons */}
              <div className="mt-2 flex justify-end gap-2 border-t border-white/[0.08] pt-2 md:col-span-2">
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
                  className="px-4 text-xs"
                >
                  {saving ? '저장 중...' : '추가'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex flex-col gap-3 border-b border-white/[0.08] p-4 md:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/25" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${FIELD_CLASS} pl-10 pr-4`}
              placeholder="코드 또는 제목으로 검색"
            />
          </div>
          
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className={`${FIELD_CLASS} appearance-none px-3 md:w-auto [&>option]:bg-[#111114]`}
          >
            <option value="all">전체 도메인</option>
            {domains.map(domain => (
              <option key={domain} value={domain}>{domain}</option>
            ))}
          </select>
          
          <span className="flex items-center gap-1 self-center font-mono text-[10px] uppercase tracking-[0.08em] text-white/25">
            {filteredItems.length}개 항목
          </span>
        </div>

        {/* List */}
        <div className="flex-1 space-y-2 overflow-y-auto p-4">
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-white/30">
              <AlertTriangle className="mx-auto mb-2 h-10 w-10 text-white/20" />
              <p className="text-[12px]">검색 결과가 없습니다.</p>
            </div>
          ) : (
            filteredItems.map((item) => (
              <div
                key={item.id}
                className="group border border-white/[0.08] p-3 transition-colors hover:bg-white/[0.02]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-white/85">{item.code}</span>
                      <span className="border border-white/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-white/30">{item.domain}</span>
                      <span className="font-mono text-[10px] text-white/25">{item.area}</span>
                      {item.isCustom && <Badge variant="medium" size="sm">커스텀</Badge>}
                    </div>
                    <p className="mt-1 truncate text-[13px] font-medium text-white/70">{item.title}</p>
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-[10px] text-white/30">{item.description}</p>
                    )}
                  </div>
                  <div className="ml-2 flex items-center gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                    {item.isCustom && (
                      <button
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        className="p-1.5 text-red-400 transition-colors hover:bg-red-500/10 disabled:opacity-50"
                        title="항목 삭제"
                      >
                        {deletingId === item.id ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-400 border-t-transparent" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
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
        <div className="flex items-center justify-between border-t border-white/[0.08] p-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/25">
            총 {items.length}개 항목 
            (기본:{items.filter(i => !i.isCustom).length}, 커스텀:{items.filter(i => i.isCustom).length})
          </span>
          
          <div className="flex items-center gap-2">
            {!showAddForm && (
              <button
                onClick={() => setShowAddForm(true)}
                className="flex items-center gap-1 border border-white/[0.12] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-white/60 transition-colors duration-300 hover:border-white/35 hover:text-white"
              >
                <Plus className="h-3 w-3" />
                새 항목 추가
              </button>
            )}
            
            <Button 
              variant="ghost" 
              onClick={onClose} 
              className="text-xs"
            >
              닫기
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
