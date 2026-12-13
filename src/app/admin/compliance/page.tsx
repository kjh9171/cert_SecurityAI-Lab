'use client';
import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface ComplianceItem {
  id: string;
  code: string;
  domain: string;
  area: string;
  title: string;
  objective?: string;
  description?: string;
  requirement?: string;
  keyChecks?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

interface ComplianceStats {
  domainStats: Array<{ domain: string; _count: { id: number } }>;
  areaStats: Array<{ domain: string; area: string; _count: { id: number } }>;
  totalCount: number;
}

const FIELD_CLASS = 'border border-[#e2e8f0] bg-transparent px-3 py-2 text-[12px] text-[#1a1a1a] placeholder:text-[#9c9c9c] focus:border-[#10b981] focus:outline-none';

export default function ComplianceManagementPage() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [stats, setStats] = useState<ComplianceStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [domainFilter, setDomainFilter] = useState('');
  const [areaFilter, setAreaFilter] = useState('');
  const [editingItem, setEditingItem] = useState<ComplianceItem | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const allDomains = Array.from(new Set(items.map(item => item.domain)));
  const allAreas = Array.from(new Set(items.map(item => item.area)));

  useEffect(() => {
    loadData();
    loadStats();
    // loaders are re-created each render; this effect intentionally re-runs only on page/filter changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, domainFilter, areaFilter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '50',
      });
      
      if (searchTerm) params.append('search', searchTerm);
      if (domainFilter) params.append('domain', domainFilter);
      if (areaFilter) params.append('area', areaFilter);

      const res = await fetch(`/api/compliance?${params}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
        setTotalPages(data.pagination.totalPages);
      }
    } catch (error) {
      console.error('Failed to load compliance items:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await fetch('/api/compliance/stats');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.length === 0) return;
    
    if (!confirm(`${selectedItems.length}개의 항목을 삭제하시겠습니까?`)) return;
    
    try {
      const res = await fetch('/api/compliance/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedItems }),
      });
      
      if (res.ok) {
        setSelectedItems([]);
        loadData();
        loadStats();
      }
    } catch (error) {
      console.error('Bulk delete failed:', error);
    }
  };

  const handleEdit = (item: ComplianceItem) => {
    setEditingItem(item);
    setShowCreateForm(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('정말 이 항목을 삭제하시겠습니까?')) return;
    
    try {
      const res = await fetch(`/api/compliance?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        loadData();
        loadStats();
      }
    } catch (error) {
      console.error('Delete failed:', error);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedItems(prev => 
      prev.includes(id) 
        ? prev.filter(item => item !== id)
        : [...prev, id]
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">Admin / Compliance</p>
          <h1 className="mt-2 text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-[#1a1a1a]">ISMS 통제항목 관리</h1>
        </div>
        <Button 
          variant="primary" 
          onClick={() => setShowCreateForm(true)}
        >
          + 통제항목 추가
        </Button>
      </div>

      {/* 통계 */}
      {stats && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Card className="p-4">
            <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">전체 항목 수</p>
            <p className="mt-3 text-[1.75rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{stats.totalCount}</p>
          </Card>
          {stats.domainStats.slice(0, 2).map((stat, index) => (
          <Card key={index} className="p-4">
            <p className="break-keep font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">{stat.domain}</p>
            <p className="mt-3 text-[1.75rem] font-medium leading-none tracking-[-0.03em] text-[#1a1a1a]">{stat._count.id}</p>
            </Card>
          ))}
        </div>
      )}

      {/* 검색 및 필터 */}
      <Card>
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            placeholder="통제항목 검색..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={FIELD_CLASS}
          />
          <select 
            className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
          >
            <option value="">모든 도메인</option>
            {allDomains.map(domain => (
              <option key={domain} value={domain}>{domain}</option>
            ))}
          </select>
          <select 
            className={`${FIELD_CLASS} [&>option]:bg-white [&>option]:text-[#1a1a1a]`}
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
          >
            <option value="">모든 영역</option>
            {allAreas.map(area => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
          <Button onClick={loadData} variant="outline">검색</Button>
        </div>

        {selectedItems.length > 0 && (
          <div className="mb-4 flex items-center gap-2">
            <Button 
              variant="danger" 
              onClick={handleBulkDelete}
              size="sm"
            >
              {selectedItems.length}개 삭제
            </Button>
            <span className="text-[12px] text-[#888888]">아이템 선택됨</span>
          </div>
        )}
      </Card>

      {/* 테이블 */}
      <Card>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-[12px]">
            <thead className="border-b border-[#e2e8f0] font-mono text-[12px] uppercase tracking-[0.14em] text-[#7d7d7d]">
              <tr>
                <th className="px-3 py-2.5 font-normal"></th>
                <th className="px-3 py-2.5 font-normal">코드</th>
                <th className="px-3 py-2.5 font-normal">도메인</th>
                <th className="px-3 py-2.5 font-normal">영역</th>
                <th className="px-3 py-2.5 font-normal">제목</th>
                <th className="px-3 py-2.5 font-normal">순서</th>
                <th className="px-3 py-2.5 font-normal">생성일</th>
                <th className="px-3 py-2.5 font-normal">관리</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-b border-[#e2e8f0] transition-colors hover:bg-[#fafafa]">
                  <td className="px-3 py-2.5"><input type="checkbox" className="h-3.5 w-3.5 cursor-pointer accent-[#10b981]" checked={selectedItems.includes(item.id)} onChange={() => toggleSelect(item.id)} /></td>
                  <td className="px-3 py-2.5 font-mono text-[12px] text-[#4a4a4a]">{item.code}</td>
                  <td className="px-3 py-2.5"><span className="border border-[#d9dde3] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#666666]">{item.domain}</span></td>
                  <td className="px-3 py-2.5"><span className="border border-[#d9dde3] px-2 py-0.5 font-mono text-[12px] uppercase tracking-[0.08em] text-[#666666]">{item.area}</span></td>
                  <td className="break-keep px-3 py-2.5 font-medium text-[#1a1a1a]">{item.title}</td>
                  <td className="px-3 py-2.5 font-mono text-[12px] text-[#737373]">{item.order}</td>
                  <td className="px-3 py-2.5 text-[#737373]">{new Date(item.createdAt).toLocaleDateString('ko-KR')}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleEdit(item)}>수정</Button>
                      <Button variant="danger" size="sm" className="h-7 px-2 text-[12px]" onClick={() => handleDelete(item.id)}>삭제</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && (
            <div className="py-8 text-center font-mono text-[12px] uppercase tracking-[0.14em] text-[#888888]">로딩 중...</div>
          )}
          {items.length === 0 && !loading && (
            <div className="py-8 text-center text-[12px] text-[#888888]">통제항목이 없습니다.</div>
          )}
        </div>

        {/* 페이지네이션 */}
        {totalPages > 1 && (
          <div className="mt-4 flex flex-wrap justify-center gap-1">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
              <button
                key={page}
                className={`border px-3 py-1 font-mono text-[12px] transition-colors ${
                  currentPage === page 
                    ? 'border-[#10b981] bg-[#10b981] text-white'
                : 'border-[#d9dde3] bg-transparent text-[#737373] hover:border-[#10b981]/70 hover:text-[#10b981]'
            }`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* 생성/수정 폼 모달 */}
      {(showCreateForm || editingItem) && (
        <Card>
          <div className="space-y-4">
            <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-[#1a1a1a]">
              {showCreateForm ? '새 통제항목 생성' : '통제항목 수정'}
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <input
                type="text"
                placeholder="통제항목 코드"
                value={editingItem?.code || ''}
                onChange={(e) => editingItem && (editingItem.code = e.target.value)}
                className={FIELD_CLASS}
              />
              <input
                type="text"
                placeholder="도메인 (예: 관리체계)"
                value={editingItem?.domain || ''}
                onChange={(e) => editingItem && (editingItem.domain = e.target.value)}
                className={FIELD_CLASS}
              />
              <input
                type="text"
                placeholder="영역 (예: 계정 관리)"
                value={editingItem?.area || ''}
                onChange={(e) => editingItem && (editingItem.area = e.target.value)}
                className={FIELD_CLASS}
              />
              <input
                type="text"
                placeholder="제목"
                value={editingItem?.title || ''}
                onChange={(e) => editingItem && (editingItem.title = e.target.value)}
                className={FIELD_CLASS}
              />
              <input
                type="number"
                placeholder="순서"
                value={editingItem?.order || 0}
                onChange={(e) => editingItem && (editingItem.order = parseInt(e.target.value) || 0)}
                className={FIELD_CLASS}
              />
              <textarea
                placeholder="통제목적"
                value={editingItem?.objective || ''}
                onChange={(e) => editingItem && (editingItem.objective = e.target.value)}
                className={FIELD_CLASS}
                rows={2}
              />
              <textarea
                placeholder="상세 설명"
                value={editingItem?.description || ''}
                onChange={(e) => editingItem && (editingItem.description = e.target.value)}
                className={FIELD_CLASS}
                rows={3}
              />
              <textarea
                placeholder="요구사항"
                value={editingItem?.requirement || ''}
                onChange={(e) => editingItem && (editingItem.requirement = e.target.value)}
                className={FIELD_CLASS}
                rows={3}
              />
              <textarea
                placeholder="주요확인사항"
                value={editingItem?.keyChecks || ''}
                onChange={(e) => editingItem && (editingItem.keyChecks = e.target.value)}
                className={FIELD_CLASS}
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => {
                if (editingItem) {
                  // Handle save logic here
                  loadData();
                  setEditingItem(null);
                } else {
                  // Handle create logic here
                  loadData();
                  setShowCreateForm(false);
                }
              }}>
                저장
              </Button>
              <Button variant="outline" onClick={() => {
                setEditingItem(null);
                setShowCreateForm(false);
              }}>
                취소
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
